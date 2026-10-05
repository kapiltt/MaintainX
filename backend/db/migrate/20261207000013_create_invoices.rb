class CreateInvoices < ActiveRecord::Migration[8.1]
  def change
    create_table :invoices do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.references :building, null: false, foreign_key: { on_delete: :cascade }
      t.references :unit, null: false, foreign_key: { on_delete: :restrict }
      t.references :expense, null: true, foreign_key: { on_delete: :nullify }
      t.references :created_by_user, null: false, foreign_key: { to_table: :users, on_delete: :restrict }

      t.string :invoice_number, null: false
      t.string :billing_type, null: false
      t.string :billing_period
      t.string :title, null: false
      t.text :description
      t.decimal :total_amount, precision: 12, scale: 2, null: false
      t.decimal :paid_amount, precision: 12, scale: 2, null: false, default: 0
      t.decimal :balance_due, precision: 12, scale: 2, null: false
      t.string :currency, null: false, default: "USD"
      t.string :status, null: false, default: "unpaid"
      t.date :issued_on, null: false
      t.date :due_on, null: false

      t.timestamps null: false
    end

    add_index :invoices, %i[organization_id invoice_number], unique: true
    add_index :invoices, %i[building_id unit_id billing_period],
              unique: true,
              where: "billing_type = 'monthly' AND status <> 'void'",
              name: "idx_invoices_unique_monthly_unit_period"
    add_index :invoices, %i[expense_id unit_id],
              unique: true,
              where: "expense_id IS NOT NULL AND status <> 'void'",
              name: "idx_invoices_unique_expense_unit"
    add_index :invoices, :status
    add_index :invoices, :due_on
    add_check_constraint :invoices, "total_amount > 0", name: "chk_invoices_positive_total"
    add_check_constraint :invoices, "paid_amount >= 0", name: "chk_invoices_non_negative_paid"
    add_check_constraint :invoices, "balance_due >= 0", name: "chk_invoices_non_negative_balance"
  end
end
