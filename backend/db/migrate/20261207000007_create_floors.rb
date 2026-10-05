class CreateFloors < ActiveRecord::Migration[8.1]
  def change
    create_table :floors do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.references :building, null: false, foreign_key: { on_delete: :cascade }
      t.references :wing, null: true, foreign_key: { on_delete: :nullify }
      t.string :name, null: false
      t.integer :floor_number, null: false

      t.timestamps null: false
    end

    add_index :floors, %i[building_id floor_number], unique: true, where: "wing_id IS NULL", name: "idx_floors_building_number_no_wing"
    add_index :floors, %i[building_id wing_id floor_number], unique: true, where: "wing_id IS NOT NULL", name: "idx_floors_building_wing_number"
  end
end
