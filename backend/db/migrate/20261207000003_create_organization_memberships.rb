class CreateOrganizationMemberships < ActiveRecord::Migration[8.1]
  def change
    create_table :organization_memberships do |t|
      t.references :user, null: false, foreign_key: { on_delete: :cascade }
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.string :role, null: false
      t.string :status, null: false, default: "active"
      t.datetime :joined_at

      t.timestamps null: false
    end

    add_index :organization_memberships, %i[user_id organization_id], unique: true
    add_index :organization_memberships, %i[organization_id role]
    add_index :organization_memberships, :status
  end
end
