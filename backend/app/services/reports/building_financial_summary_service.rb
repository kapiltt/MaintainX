require "bigdecimal"

module Reports
  class BuildingFinancialSummaryService
    def initialize(building:)
      @building = building
    end

    def call
      published_expenses = @building.expenses.published
      active_invoices = @building.invoices.where.not(status: "void")

      total_published_expenses = BigDecimal(published_expenses.sum(:amount).to_s).round(2)
      total_invoiced = BigDecimal(active_invoices.sum(:total_amount).to_s).round(2)
      total_collected = BigDecimal(@building.payments.where(status: "verified").sum(:amount).to_s).round(2)
      total_outstanding = BigDecimal(active_invoices.sum(:balance_due).to_s).round(2)
      overdue_amount = BigDecimal(active_invoices.where(status: "overdue").sum(:balance_due).to_s).round(2)

      expenses_by_category = published_expenses
                             .joins(:expense_category)
                             .group("expense_categories.name")
                             .sum(:amount)
                             .map do |category_name, total|
        {
          category_name: category_name,
          total_amount: BigDecimal(total.to_s).round(2).to_s("F")
        }
      end

      currency = published_expenses.pick(:currency) || active_invoices.pick(:currency) || "INR"

      ServiceResult.ok(
        {
          building_id: @building.id,
          building_name: @building.name,
          currency: currency,
          total_units: @building.units.count,
          total_published_expenses: total_published_expenses.to_s("F"),
          draft_expenses_count: @building.expenses.draft.count,
          total_invoiced: total_invoiced.to_s("F"),
          total_collected: total_collected.to_s("F"),
          total_outstanding: total_outstanding.to_s("F"),
          overdue_amount: overdue_amount.to_s("F"),
          invoice_counts_by_status: active_invoices.group(:status).count,
          payment_counts_by_status: @building.payments.group(:status).count,
          maintenance_counts_by_status: @building.maintenance_requests.group(:status).count,
          expenses_by_category: expenses_by_category
        }
      )
    end
  end
end
