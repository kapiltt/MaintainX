class CreateExpenseAllocations < ActiveRecord::Migration[8.1]
  def change
    create_table :expense_allocations do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.references :expense, null: false, foreign_key: { on_delete: :cascade }
      t.references :unit, null: false, foreign_key: { on_delete: :restrict }

      t.boolean :included, null: false, default: true
      t.string :exclusion_reason
      t.decimal :allocation_basis_value, precision: 12, scale: 4
      t.decimal :share_percentage, precision: 7, scale: 4, null: false, default: 0
      t.decimal :amount, precision: 12, scale: 2, null: false, default: 0

      t.timestamps null: false
    end

    add_index :expense_allocations, %i[expense_id unit_id], unique: true
    add_index :expense_allocations, :included
    add_check_constraint :expense_allocations, "amount >= 0", name: "chk_expense_allocations_non_negative_amount"
  end
end
