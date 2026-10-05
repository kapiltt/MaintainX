class CreateRefreshTokens < ActiveRecord::Migration[8.1]
  def change
    create_table :refresh_tokens do |t|
      t.references :user, null: false, foreign_key: { on_delete: :cascade }
      t.string :token_digest, null: false
      t.string :family_id, null: false
      t.datetime :expires_at, null: false
      t.datetime :revoked_at
      t.string :replaced_by_token_digest
      t.string :user_agent
      t.string :ip_address

      t.timestamps null: false
    end

    add_index :refresh_tokens, :token_digest, unique: true
    add_index :refresh_tokens, :family_id
    add_index :refresh_tokens, :expires_at
  end
end
