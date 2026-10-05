class CreateNotifications < ActiveRecord::Migration[8.1]
  def change
    create_table :notifications do |t|
      t.references :organization, null: false, foreign_key: { on_delete: :cascade }
      t.references :user, null: false, foreign_key: { on_delete: :cascade }

      t.string :title, null: false
      t.text :body, null: false
      t.string :notification_type, null: false, default: "info"
      t.datetime :read_at
      t.jsonb :metadata, null: false, default: {}

      t.timestamps null: false
    end

    add_index :notifications, %i[user_id read_at]
    add_index :notifications, :notification_type
  end
end
