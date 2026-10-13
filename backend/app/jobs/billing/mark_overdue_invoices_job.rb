module Billing
  class MarkOverdueInvoicesJob < ApplicationJob
    queue_as :default

    def perform
      Invoice.where(status: %w[unpaid partially_paid])
             .where("due_on < ?", Date.current)
             .find_each(&:recalculate_totals!)
    end
  end
end
