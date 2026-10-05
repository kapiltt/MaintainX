class CreateUnits < ActiveRecord::Migration[8.1]
  def change
    create_table :units do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.references :building, null: false, foreign_key: { on_delete: :cascade }
      t.references :floor, null: true, foreign_key: { on_delete: :nullify }
      t.references :wing, null: true, foreign_key: { on_delete: :nullify }
      t.references :region, null: true, foreign_key: { on_delete: :nullify }
      t.references :owner_user, null: true, foreign_key: { to_table: :users, on_delete: :nullify }
      t.references :tenant_user, null: true, foreign_key: { to_table: :users, on_delete: :nullify }

      t.string :unit_number, null: false
      t.string :unit_type, null: false
      t.decimal :area_sqft, precision: 10, scale: 2, null: false, default: 0
      t.string :occupancy_status, null: false, default: "vacant"
      t.boolean :billable, null: false, default: true
      t.text :description

      t.timestamps null: false
    end

    add_index :units, %i[building_id unit_number], unique: true
    add_index :units, :unit_type
    add_index :units, :occupancy_status
    add_index :units, :billable
  end
end
