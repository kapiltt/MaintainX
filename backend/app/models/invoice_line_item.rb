class InvoiceLineItem < ApplicationRecord
  belongs_to :invoice
  belongs_to :expense_allocation, optional: true

  validates :description, presence: true, length: { maximum: 255 }
  validates :amount, presence: true, numericality: { greater_than_or_equal_to: 0 }
end
