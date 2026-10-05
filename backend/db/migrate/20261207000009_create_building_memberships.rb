class CreateBuildingMemberships < ActiveRecord::Migration[8.1]
  def change
    create_table :building_memberships do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.references :building, null: false, foreign_key: { on_delete: :cascade }
      t.references :user, null: false, foreign_key: { on_delete: :cascade }
      t.string :role, null: false
      t.string :status, null: false, default: "active"

      t.timestamps null: false
    end

    add_index :building_memberships, %i[building_id user_id], unique: true
    add_index :building_memberships, %i[building_id role]
    add_index :building_memberships, :status
  end
end
