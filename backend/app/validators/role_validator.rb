class RoleValidator < ActiveModel::EachValidator
  def validate_each(record, attribute, value)
    return if OrganizationMembership::ROLES.include?(value)

    record.errors.add(attribute, options[:message] || "is not a valid organization role")
  end
end
