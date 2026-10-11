module Api
  module V1
    class ExpensesController < ApplicationController
      before_action :authenticate_user!
      before_action :set_organization
      before_action :set_building
      before_action :set_expense, only: %i[show update publish revise]

      def index
        authorize Expense.new(organization: @organization, building: @building), :index?
        expenses = @building.expenses.includes(:expense_category).order(expense_date: :desc, id: :desc)
        unless policy(Expense.new(organization: @organization, building: @building)).create?
          expenses = expenses.where(status: "published")
        end
        expenses = expenses.where(status: params[:status]) if params[:status].present?
        render_success(expenses.map { |e| ExpenseSerializer.new(e).as_json })
      end

      def show
        authorize @expense
        render_success(ExpenseSerializer.new(@expense, include_allocations: true, current_user: current_user).as_json)
      end

      def create
        authorize Expense.new(organization: @organization, building: @building), :create?
        expense = @building.expenses.build(
          expense_params.merge(
            organization: @organization,
            created_by_user: current_user,
            status: "draft"
          )
        )

        if expense.save
          render_success(ExpenseSerializer.new(expense).as_json, status: :created)
        else
          render_error(
            code: "validation_error",
            message: "Expense creation failed",
            status: :unprocessable_entity,
            details: expense.errors.messages
          )
        end
      end

      def update
        authorize @expense
        if @expense.update(expense_params)
          render_success(ExpenseSerializer.new(@expense).as_json)
        else
          render_error(
            code: "validation_error",
            message: "Expense update failed",
            status: :unprocessable_entity,
            details: @expense.errors.messages
          )
        end
      end

      def preview
        authorize Expense.new(organization: @organization, building: @building), :preview?
        result = Expenses::PreviewAllocationService.new(
          building: @building,
          params: preview_params
        ).call

        if result.success?
          data = result.data
          render_success(
            {
              total_amount: data[:total_amount].to_s("F"),
              allocated_total: data[:allocated_total].to_s("F"),
              reconciled: data[:reconciled],
              included_count: data[:included_count],
              excluded_count: data[:excluded_count],
              allocations: data[:allocations].map do |row|
                {
                  unit_id: row[:unit].id,
                  unit_number: row[:unit].unit_number,
                  unit_type: row[:unit].unit_type,
                  included: row[:included],
                  exclusion_reason: row[:exclusion_reason],
                  allocation_basis_value: row[:allocation_basis_value].to_s("F"),
                  share_percentage: row[:share_percentage].to_s("F"),
                  amount: row[:amount].to_s("F")
                }
              end
            }
          )
        else
          render_error(
            code: result.error_code,
            message: result.error_message,
            status: result.status
          )
        end
      end

      def publish
        authorize @expense, :publish?
        result = Expenses::PublishExpenseService.new(
          expense: @expense,
          publisher: current_user
        ).call

        render_service_result(
          result,
          serializer: ->(expense) { ExpenseSerializer.new(expense, include_allocations: true).as_json }
        )
      end

      def revise
        authorize @expense, :revise?
        result = Expenses::ReviseExpenseService.new(
          expense: @expense,
          actor: current_user
        ).call

        render_service_result(
          result,
          serializer: ->(expense) { ExpenseSerializer.new(expense).as_json }
        )
      end

      private

      def set_organization
        @organization = Organization.find(params[:organization_id])
      end

      def set_building
        @building = @organization.buildings.find(params[:building_id])
      end

      def set_expense
        @expense = @building.expenses.find(params[:id])
      end

      def expense_params
        params.require(:expense).permit(
          :expense_category_id, :title, :description, :amount, :currency,
          :expense_date, :allocation_method, :receipt_url, :receipt_reference,
          allocation_config: {}
        )
      end

      def preview_params
        params.require(:expense).permit(:amount, :allocation_method, allocation_config: {})
      end
    end
  end
end
