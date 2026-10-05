class AddOccupantsCountToUnits < ActiveRecord::Migration[8.1]
  def change
    add_column :units, :occupants_count, :integer, null: false, default: 1
    add_check_constraint :units, "occupants_count >= 0", name: "chk_units_non_negative_occupants"
  end
end
