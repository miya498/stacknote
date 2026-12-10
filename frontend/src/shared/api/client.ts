
import {
    ApiError,
    InvalidResponseError,
    NetworkError,
  } from './api-error'
  import { parseApiProblem } from './problem-parser'
  import type { ApiRequestOptions } from './types'
  
  const API_BASE_URL = '/api/v1'
  
  export async function apiClient<T>(
    path: string,
    options: ApiRequestOptions = {},
  ): Promise<T> {
    const { body, ...requestOptions } = options
  
    const headers = new Headers(requestOptions.headers)
  
    headers.set(
      'Accept',
      'application/json, application/problem+json',
    )
  
    if (body !== undefined) {
      headers.set('Content-Type', 'application/json')
    }
  
    const url = `${API_BASE_URL}${path}`
  
    const requestBody =
      body === undefined
        ? undefined
        : JSON.stringify(body)
  
    let response: Response
  
    try {
      response = await fetch(url, {
        ...requestOptions,
        headers,
        body: requestBody,
        credentials: 'same-origin',
        redirect: 'error',
      })
    } catch (error) {
      if (requestOptions.signal?.aborted) {
        throw error
      }
  
      throw new NetworkError(error)
    }
  
    if (!response.ok) {
      const problem = await parseApiProblem(
        response,
        requestOptions.signal,
      )
  
      throw new ApiError(
        response.status,
        problem?.code ?? 'HTTP_ERROR',
        problem?.detail ??
          `API通信に失敗しました (${response.status})`,
        problem,
      )
    }
  
    if (response.status === 204) {
      return undefined as T
    }
  
    const contentType = response.headers
      .get('content-type')
      ?.split(';')[0]
      .trim()
      .toLowerCase()
  
    if (contentType !== 'application/json') {
      throw new InvalidResponseError(
        'サーバーから想定外の形式のデータが返されました',
      )
    }
  
    try {
      return (await response.json()) as T
    } catch (error) {
      if (
        requestOptions.signal?.aborted ||
        (error instanceof Error &&
          error.name === 'AbortError')
      ) {
        throw error
      }
  
      throw new InvalidResponseError(
        'レスポンスのJSON解析に失敗しました',
        error,
      )
    }
}  