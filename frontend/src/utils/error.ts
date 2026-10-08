import axios from 'axios'
import type { ApiErrorResponse } from '../types/auth'

export function extractApiErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const apiError = error.response?.data?.error
    if (apiError) {
      if (apiError.details && Object.keys(apiError.details).length > 0) {
        const firstField = Object.keys(apiError.details)[0]
        const firstMessages = apiError.details[firstField]
        if (Array.isArray(firstMessages) && firstMessages.length > 0) {
          return `${firstField.replace(/_/g, ' ')} ${firstMessages[0]}`
        }
      }
      return apiError.message || fallback
    }
    if (error.message) {
      return error.message
    }
  }
  if (error instanceof Error) {
    return error.message
  }
  return fallback
}
