require "bigdecimal"

module Expenses
  class AllocationCalculator
    class InvalidInputError < StandardError; end

    MAX_NUMERIC_VALUE = BigDecimal("99999999.9999")

    def initialize(building:, amount:, allocation_method:, allocation_config: {})
      @building = building
      @raw_amount = amount
      @allocation_method = allocation_method.to_s
      raw_config = if allocation_config.respond_to?(:to_unsafe_h)
                     allocation_config.to_unsafe_h
                   elsif allocation_config.respond_to?(:to_h)
                     allocation_config.to_h
                   else
                     {}
                   end
      @config = raw_config.deep_stringify_keys
    end

    def call
      @amount = parse_decimal!(@raw_amount, field: "amount").round(2)
      return ServiceResult.fail(error_code: "invalid_amount", error_message: "Amount must be greater than 0", status: :unprocessable_entity) if @amount <= 0
      unless Expense::ALLOCATION_METHODS.include?(@allocation_method)
        return ServiceResult.fail(error_code: "invalid_method", error_message: "Unsupported allocation method")
      end

      units = @building.units.order(:unit_number).to_a
      return ServiceResult.fail(error_code: "no_units", error_message: "Building has no units") if units.empty?

      manual_exclusions = build_exclusion_map
      person_exclusions = build_person_exclusion_map
      included_items = []
      excluded_items = []

      units.each do |unit|
        exclusion_reason = determine_exclusion_reason(unit, manual_exclusions)
        if exclusion_reason.present?
          excluded_items << {
            unit: unit,
            included: false,
            exclusion_reason: exclusion_reason,
            allocation_basis_value: BigDecimal("0"),
            share_percentage: BigDecimal("0"),
            amount: BigDecimal("0.00")
          }
        else
          weight = compute_weight(unit, person_exclusions)
          if weight.nil? || weight <= 0
            excluded_items << {
              unit: unit,
              included: false,
              exclusion_reason: zero_weight_reason(unit, person_exclusions),
              allocation_basis_value: BigDecimal("0"),
              share_percentage: BigDecimal("0"),
              amount: BigDecimal("0.00")
            }
          else
            included_items << {
              unit: unit,
              included: true,
              exclusion_reason: nil,
              allocation_basis_value: weight,
              weight: weight
            }
          end
        end
      end

      if included_items.empty?
        return ServiceResult.fail(
          error_code: "no_included_units",
          error_message: "At least one unit must be included in the allocation"
        )
      end

      if @allocation_method == "custom_percentage"
        total_pct = included_items.sum { |i| i[:weight] }.round(2)
        unless total_pct == BigDecimal("100.00")
          return ServiceResult.fail(
            error_code: "invalid_percentage_total",
            error_message: "Custom percentages for included units must sum to 100.00% (currently #{total_pct.to_s('F')}%)"
          )
        end
      end

      distribute_cents!(included_items)

      all_rows = (included_items + excluded_items).sort_by { |row| row[:unit].unit_number }
      allocated_total = included_items.sum { |row| row[:amount] }

      ServiceResult.ok(
        {
          total_amount: @amount,
          allocated_total: allocated_total,
          reconciled: allocated_total == @amount,
          included_count: included_items.size,
          excluded_count: excluded_items.size,
          allocations: all_rows
        }
      )
    rescue InvalidInputError => e
      ServiceResult.fail(error_code: "invalid_input", error_message: e.message, status: :unprocessable_entity)
    end

    private

    def build_exclusion_map
      raw = Array(@config["excluded_units"])
      raw.each_with_object({}) do |entry, map|
        next unless entry.is_a?(Hash)

        uid = entry["unit_id"].to_i
        reason = entry["reason"].to_s.strip
        map[uid] = reason.presence || "Manually excluded" if uid.positive?
      end
    end

    def build_person_exclusion_map
      raw = Array(@config["person_exclusions"])
      raw.each_with_object({}) do |entry, map|
        next unless entry.is_a?(Hash)

        uid = entry["unit_id"].to_i
        count = entry["excluded_persons"].to_i
        reason = entry["reason"].to_s.strip
        if uid.positive? && count.positive?
          map[uid] = {
            excluded_persons: count,
            reason: reason.presence || "Person(s) excluded"
          }
        end
      end
    end

    def determine_exclusion_reason(unit, manual_exclusions)
      return manual_exclusions[unit.id] if manual_exclusions.key?(unit.id)
      return "Non-billable unit" unless unit.billable?

      case @allocation_method
      when "floor_based"
        floor_ids = Array(@config["floor_ids"]).map(&:to_i).reject(&:zero?)
        return "Outside selected floor(s)" if floor_ids.any? && !floor_ids.include?(unit.floor_id)
      when "region_based"
        region_ids = Array(@config["region_ids"]).map(&:to_i).reject(&:zero?)
        return "Outside selected region(s)" if region_ids.any? && !region_ids.include?(unit.region_id)
      when "selected_units"
        unit_ids = Array(@config["unit_ids"]).map(&:to_i).reject(&:zero?)
        return "Not selected for this expense" unless unit_ids.include?(unit.id)
      end

      nil
    end

    def compute_weight(unit, person_exclusions = {})
      case @allocation_method
      when "equal"
        BigDecimal("1")
      when "area_based"
        BigDecimal(unit.area_sqft.to_s)
      when "person_based"
        excluded_count = person_exclusions.dig(unit.id, :excluded_persons).to_i
        effective_persons = [unit.occupants_count.to_i - excluded_count, 0].max
        BigDecimal(effective_persons.to_s)
      when "floor_based"
        floor_weights = @config["floor_weights"] || {}
        raw = floor_weights[unit.floor_id.to_s]
        raw.present? ? parse_decimal!(raw, field: "floor_weight", allow_zero: true) : BigDecimal("1")
      when "region_based", "selected_units"
        @config["weight_by_area"] ? BigDecimal(unit.area_sqft.to_s) : BigDecimal("1")
      when "custom_percentage"
        percentages = @config["percentages"] || {}
        raw = percentages[unit.id.to_s]
        raw.present? ? parse_decimal!(raw, field: "percentage", allow_zero: true) : BigDecimal("0")
      when "usage_based"
        usages = @config["usages"] || {}
        raw = usages[unit.id.to_s]
        raw.present? ? parse_decimal!(raw, field: "usage", allow_zero: true) : BigDecimal("0")
      end
    end

    def parse_decimal!(raw, field:, allow_zero: false)
      raise InvalidInputError, "#{field} is required" if raw.nil? || raw.to_s.strip.empty?

      val = BigDecimal(raw.to_s)
      raise InvalidInputError, "#{field} must be finite" unless val.finite?
      raise InvalidInputError, "#{field} must be non-negative" if val.negative? || (!allow_zero && val.zero?)
      raise InvalidInputError, "#{field} exceeds maximum allowed value" if val > MAX_NUMERIC_VALUE

      val
    rescue ArgumentError, FloatDomainError
      raise InvalidInputError, "#{field} must be a valid number"
    end

    def zero_weight_reason(unit, person_exclusions = {})
      case @allocation_method
      when "area_based" then "Unit has zero area"
      when "person_based"
        person_exclusions[unit.id]&.dig(:reason).presence || "Zero occupants / persons"
      when "custom_percentage" then "0% allocation assigned"
      when "usage_based" then "Zero usage recorded"
      else "Zero allocation weight"
      end
    end

    # Largest Remainder (Hamilton) method ensures exact cent reconciliation.
    def distribute_cents!(included_items)
      total_cents = (@amount * 100).to_i
      total_weight = included_items.sum { |i| i[:weight] }

      included_items.each do |item|
        exact_cents = (BigDecimal(total_cents) * item[:weight]) / total_weight
        floored = exact_cents.floor
        item[:floored_cents] = floored
        item[:remainder] = exact_cents - floored
        item[:share_percentage] = ((item[:weight] / total_weight) * BigDecimal("100")).round(4)
      end

      remaining_cents = total_cents - included_items.sum { |i| i[:floored_cents] }
      if remaining_cents.positive?
        included_items
          .sort_by { |i| [-i[:remainder], i[:unit].unit_number] }
          .first(remaining_cents)
          .each { |i| i[:floored_cents] += 1 }
      end

      included_items.each do |item|
        item[:amount] = BigDecimal(item[:floored_cents]) / 100
        item.delete(:floored_cents)
        item.delete(:remainder)
        item.delete(:weight)
      end
    end
  end
end
