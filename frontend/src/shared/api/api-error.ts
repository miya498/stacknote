import type { ApiProblem } from './types'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly problem?: ApiProblem

  constructor(
    status: number,
    code: string,
    message: string,
    problem?: ApiProblem,
  ) {
    super(message)

    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.problem = problem
  }
}

export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('サーバーとの通信に失敗しました', { cause })
    this.name = 'NetworkError'
  }
}

export class InvalidResponseError extends Error {
    constructor(message: string, cause?: unknown) {
      super(message, { cause })
      this.name = 'InvalidResponseError'
    }
}