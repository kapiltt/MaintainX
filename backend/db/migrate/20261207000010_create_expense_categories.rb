class CreateExpenseCategories < ActiveRecord::Migration[8.1]
  def change
    create_table :expense_categories do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.string :name, null: false
      t.string :code, null: false
      t.text :description
      t.boolean :active, null: false, default: true

      t.timestamps null: false
    end

    add_index :expense_categories, %i[organization_id code], unique: true
    add_index :expense_categories, :active
  end
end
