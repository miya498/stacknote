import type { ApiFieldError, ApiProblem } from './types'

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value)
  )
}

function isApiFieldError(
  value: unknown,
): value is ApiFieldError {
  return (
    isRecord(value) &&
    typeof value.field === 'string' &&
    typeof value.message === 'string'
  )
}

export function isApiProblem(
  value: unknown,
): value is ApiProblem {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.type === 'string' &&
    typeof value.title === 'string' &&
    typeof value.status === 'number' &&
    (value.detail === undefined ||
      typeof value.detail === 'string') &&
    (value.instance === undefined ||
      typeof value.instance === 'string') &&
    (value.code === undefined ||
      typeof value.code === 'string') &&
    (value.errors === undefined ||
      (Array.isArray(value.errors) &&
        value.errors.every(isApiFieldError)))
  )
}

export async function parseApiProblem(
  response: Response,
  signal?: AbortSignal | null,
): Promise<ApiProblem | undefined> {
  const contentType = response.headers
    .get('content-type')
    ?.split(';')[0]
    .trim()
    .toLowerCase()

  if (contentType !== 'application/problem+json') {
    return undefined
  }

  try {
    const data: unknown = await response.json()

    return isApiProblem(data) ? data : undefined
  } catch (error) {
    if (
      signal?.aborted ||
      (error instanceof Error &&
        error.name === 'AbortError')
    ) {
      throw error
    }

    return undefined
  }
}