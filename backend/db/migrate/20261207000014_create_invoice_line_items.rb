class CreateInvoiceLineItems < ActiveRecord::Migration[8.1]
  def change
    create_table :invoice_line_items do |t|
      t.references :invoice, null: false, foreign_key: { on_delete: :cascade }
      t.references :expense_allocation, null: true, foreign_key: { on_delete: :nullify }
      t.string :description, null: false
      t.decimal :amount, precision: 12, scale: 2, null: false

      t.timestamps null: false
    end

    add_check_constraint :invoice_line_items, "amount >= 0", name: "chk_invoice_line_items_non_negative_amount"
  end
end
