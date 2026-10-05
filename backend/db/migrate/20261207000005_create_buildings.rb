class CreateBuildings < ActiveRecord::Migration[8.1]
  def change
    create_table :buildings do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.string :name, null: false
      t.string :code, null: false
      t.string :building_type, null: false, default: "residential"
      t.string :status, null: false, default: "active"
      t.string :address_line_1
      t.string :address_line_2
      t.string :city
      t.string :state
      t.string :postal_code
      t.string :country
      t.decimal :total_area_sqft, precision: 12, scale: 2, null: false, default: 0

      t.timestamps null: false
    end

    add_index :buildings, %i[organization_id code], unique: true
    add_index :buildings, :status
    add_index :buildings, :building_type
  end
end
