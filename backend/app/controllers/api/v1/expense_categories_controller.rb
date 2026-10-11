module Api
  module V1
    class ExpenseCategoriesController < ApplicationController
      before_action :authenticate_user!
      before_action :set_organization

      def index
        authorize ExpenseCategory.new(organization: @organization), :index?
        categories = @organization.expense_categories.active.order(:name)
        render_success(categories.map { |c| ExpenseCategorySerializer.new(c).as_json })
      end

      def create
        authorize ExpenseCategory.new(organization: @organization), :create?
        category = @organization.expense_categories.build(category_params)

        if category.save
          render_success(ExpenseCategorySerializer.new(category).as_json, status: :created)
        else
          render_error(
            code: "validation_error",
            message: "Expense category creation failed",
            status: :unprocessable_entity,
            details: category.errors.messages
          )
        end
      end

      private

      def set_organization
        @organization = Organization.find(params[:organization_id])
      end

      def category_params
        params.require(:expense_category).permit(:name, :code, :description, :active)
      end
    end
  end
end
