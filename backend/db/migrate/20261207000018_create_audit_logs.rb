class CreateAuditLogs < ActiveRecord::Migration[8.1]
  def change
    create_table :audit_logs do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.references :building, null: true, foreign_key: { on_delete: :nullify }
      t.references :actor_user, null: true, foreign_key: { to_table: :users, on_delete: :nullify }

      t.string :action, null: false
      t.string :auditable_type, null: false
      t.bigint :auditable_id, null: false
      t.jsonb :metadata, null: false, default: {}

      t.datetime :created_at, null: false
    end

    add_index :audit_logs, %i[organization_id created_at]
    add_index :audit_logs, %i[auditable_type auditable_id]
    add_index :audit_logs, :action
  end
end
