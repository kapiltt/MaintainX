class UserSerializer
  def initialize(user)
    @user = user
  end

  def as_json(*)
    {
      id: @user.id,
      first_name: @user.first_name,
      last_name: @user.last_name,
      full_name: @user.full_name,
      email: @user.email,
      active: @user.active,
      super_admin: @user.super_admin,
      created_at: @user.created_at,
      updated_at: @user.updated_at
    }
  end
end
