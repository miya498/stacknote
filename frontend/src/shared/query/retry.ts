import { ApiError, NetworkError } from '@/shared/api/api-error'

const MAX_RETRIES = 2

export function shouldRetry(
  failureCount: number,
  error: unknown,
): boolean {
  if (failureCount >= MAX_RETRIES) {
    return false
  }

  if (error instanceof NetworkError) {
    return true
  }

  if (error instanceof ApiError) {
    return [500, 502, 503, 504].includes(error.status)
  }

  return false
}