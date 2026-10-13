class PaymentSerializer
  def initialize(payment)
    @payment = payment
  end

  def as_json(*)
    {
      id: @payment.id,
      organization_id: @payment.organization_id,
      building_id: @payment.building_id,
      invoice_id: @payment.invoice_id,
      invoice_number: @payment.invoice.invoice_number,
      unit_number: @payment.invoice.unit.unit_number,
      submitted_by_user_id: @payment.submitted_by_user_id,
      submitted_by_name: @payment.submitted_by_user.full_name,
      verified_by_user_id: @payment.verified_by_user_id,
      reversed_by_user_id: @payment.reversed_by_user_id,
      amount: @payment.amount.to_s("F"),
      currency: @payment.currency,
      payment_method: @payment.payment_method,
      status: @payment.status,
      reference_number: @payment.reference_number,
      paid_on: @payment.paid_on.iso8601,
      verified_at: @payment.verified_at,
      rejected_at: @payment.rejected_at,
      rejection_reason: @payment.rejection_reason,
      reversed_at: @payment.reversed_at,
      reversal_reason: @payment.reversal_reason,
      notes: @payment.notes,
      created_at: @payment.created_at
    }
  end
end
