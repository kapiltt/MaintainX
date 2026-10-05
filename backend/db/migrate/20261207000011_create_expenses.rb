class CreateExpenses < ActiveRecord::Migration[8.1]
  def change
    create_table :expenses do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.references :building, null: false, foreign_key: { on_delete: :cascade }
      t.references :expense_category, null: false, foreign_key: { on_delete: :restrict }
      t.references :created_by_user, null: false, foreign_key: { to_table: :users, on_delete: :restrict }
      t.references :published_by_user, null: true, foreign_key: { to_table: :users, on_delete: :nullify }

      t.string :title, null: false
      t.text :description
      t.decimal :amount, precision: 12, scale: 2, null: false
      t.string :currency, null: false, default: "USD"
      t.date :expense_date, null: false
      t.string :allocation_method, null: false
      t.jsonb :allocation_config, null: false, default: {}
      t.string :receipt_url
      t.string :receipt_reference
      t.string :status, null: false, default: "draft"
      t.datetime :published_at

      t.timestamps null: false
    end

    add_index :expenses, :status
    add_index :expenses, :expense_date
    add_index :expenses, :allocation_method
    add_check_constraint :expenses, "amount > 0", name: "chk_expenses_positive_amount"
  end
end
