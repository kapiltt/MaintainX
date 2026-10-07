class ApplicationPolicy
  attr_reader :user, :record

  def initialize(user, record)
    @user = user
    @record = record
  end

  def index?
    false
  end

  def show?
    false
  end

  def create?
    false
  end

  def new?
    create?
  end

  def update?
    false
  end

  def edit?
    update?
  end

  def destroy?
    false
  end

  class Scope
    def initialize(user, scope)
      @user = user
      @scope = scope
    end

    def resolve
      raise NoMethodError, "You must define #resolve in #{self.class}"
    end

    private

    attr_reader :user, :scope
  end

  private

  def active_user?
    user.present? && user.active?
  end

  def super_admin?
    active_user? && user.super_admin?
  end

  def membership_for(organization)
    return nil unless active_user? && organization&.status == "active"

    user.membership_for(organization)
  end

  def allows_building?(building, permission)
    return false unless active_user? && building
    return false unless building.organization&.status == "active"

    role = user.effective_role_for(building)
    return false if role.blank?

    BuildingMembership::ROLE_PERMISSIONS.fetch(role, []).include?(permission.to_s)
  end
end
