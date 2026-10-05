class CreateMaintenanceRequests < ActiveRecord::Migration[8.1]
  def change
    create_table :maintenance_requests do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.references :building, null: false, foreign_key: { on_delete: :cascade }
      t.references :unit, null: true, foreign_key: { on_delete: :nullify }
      t.references :reported_by_user, null: false, foreign_key: { to_table: :users, on_delete: :restrict }
      t.references :assigned_to_user, null: true, foreign_key: { to_table: :users, on_delete: :nullify }

      t.string :ticket_number, null: false
      t.string :title, null: false
      t.text :description, null: false
      t.string :category, null: false, default: "general"
      t.string :priority, null: false, default: "medium"
      t.string :status, null: false, default: "open"
      t.decimal :estimated_cost, precision: 12, scale: 2, null: false, default: 0
      t.decimal :actual_cost, precision: 12, scale: 2, null: false, default: 0
      t.text :resolution_notes
      t.datetime :resolved_at

      t.timestamps null: false
    end

    add_index :maintenance_requests, %i[organization_id ticket_number], unique: true
    add_index :maintenance_requests, :status
    add_index :maintenance_requests, :priority
    add_index :maintenance_requests, :category
  end
end
