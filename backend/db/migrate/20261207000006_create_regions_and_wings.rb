class CreateRegionsAndWings < ActiveRecord::Migration[8.1]
  def change
    create_table :regions do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.references :building, null: false, foreign_key: { on_delete: :cascade }
      t.string :name, null: false
      t.string :code, null: false
      t.text :description

      t.timestamps null: false
    end

    add_index :regions, %i[building_id code], unique: true

    create_table :wings do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.references :building, null: false, foreign_key: { on_delete: :cascade }
      t.string :name, null: false
      t.string :code, null: false

      t.timestamps null: false
    end

    add_index :wings, %i[building_id code], unique: true
  end
end
