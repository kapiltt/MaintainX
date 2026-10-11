module Expenses
  class PreviewAllocationService
    def initialize(building:, params:)
      @building = building
      @params = params
    end

    def call
      AllocationCalculator.new(
        building: @building,
        amount: @params[:amount],
        allocation_method: @params[:allocation_method],
        allocation_config: @params[:allocation_config]
      ).call
    end
  end
end
