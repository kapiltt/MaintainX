class InvoiceSerializer
  def initialize(invoice, include_details: false)
    @invoice = invoice
    @include_details = include_details
  end

  def as_json(*)
    payload = {
      id: @invoice.id,
      organization_id: @invoice.organization_id,
      building_id: @invoice.building_id,
      unit_id: @invoice.unit_id,
      unit_number: @invoice.unit.unit_number,
      expense_id: @invoice.expense_id,
      invoice_number: @invoice.invoice_number,
      billing_type: @invoice.billing_type,
      billing_period: @invoice.billing_period,
      title: @invoice.title,
      description: @invoice.description,
      total_amount: @invoice.total_amount.to_s("F"),
      paid_amount: @invoice.paid_amount.to_s("F"),
      balance_due: @invoice.balance_due.to_s("F"),
      currency: @invoice.currency,
      status: @invoice.status,
      issued_on: @invoice.issued_on.iso8601,
      due_on: @invoice.due_on.iso8601,
      created_at: @invoice.created_at
    }

    if @include_details
      payload[:line_items] = @invoice.invoice_line_items.map do |item|
        {
          id: item.id,
          description: item.description,
          amount: item.amount.to_s("F")
        }
      end
      payload[:payments] = @invoice.payments.includes(:submitted_by_user, invoice: :unit).order(created_at: :desc).map do |p|
        PaymentSerializer.new(p).as_json
      end
    end

    payload
  end
end
