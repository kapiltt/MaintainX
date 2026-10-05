class CreatePayments < ActiveRecord::Migration[8.1]
  def change
    create_table :payments do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.references :building, null: false, foreign_key: { on_delete: :cascade }
      t.references :invoice, null: false, foreign_key: { on_delete: :restrict }
      t.references :submitted_by_user, null: false, foreign_key: { to_table: :users, on_delete: :restrict }
      t.references :verified_by_user, null: true, foreign_key: { to_table: :users, on_delete: :nullify }
      t.references :reversed_by_user, null: true, foreign_key: { to_table: :users, on_delete: :nullify }

      t.decimal :amount, precision: 12, scale: 2, null: false
      t.string :currency, null: false, default: "USD"
      t.string :payment_method, null: false
      t.string :status, null: false, default: "pending"
      t.string :reference_number
      t.date :paid_on, null: false
      t.datetime :verified_at
      t.datetime :rejected_at
      t.string :rejection_reason
      t.datetime :reversed_at
      t.string :reversal_reason
      t.text :notes

      t.timestamps null: false
    end

    add_index :payments, :status
    add_index :payments, :payment_method
    add_index :payments, :paid_on
    add_check_constraint :payments, "amount > 0", name: "chk_payments_positive_amount"
  end
end
