class ServiceResult
  attr_reader :data, :error_code, :error_message, :status, :details

  def initialize(success:, data: nil, error_code: nil, error_message: nil, status: :ok, details: nil)
    @success = success
    @data = data
    @error_code = error_code
    @error_message = error_message
    @status = status
    @details = details
  end

  def success?
    @success
  end

  def failure?
    !@success
  end

  def self.ok(data = nil, status: :ok)
    new(success: true, data: data, status: status)
  end

  def self.fail(error_code:, error_message:, status: :unprocessable_entity, details: nil)
    new(
      success: false,
      error_code: error_code,
      error_message: error_message,
      status: status,
      details: details
    )
  end
end
