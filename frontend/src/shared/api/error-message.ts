import {
    ApiError,
    InvalidResponseError,
    NetworkError,
} from './api-error'
  
export function getErrorMessage(error: unknown): string {
    if (error instanceof NetworkError) {
      return 'ネットワーク接続を確認してください'
    }
  
    if (error instanceof InvalidResponseError) {
      return 'サーバーから不正な応答が返されました'
    }
  
    if (error instanceof ApiError) {
      switch (error.status) {
        case 400:
          return 'リクエストの内容に誤りがあります'
        case 401:
          return 'ログインが必要です'
        case 403:
          return 'アクセス権限がありません'
        case 404:
          return '対象のデータが見つかりません'
        case 409:
          return 'データの競合が発生しました'
        case 429:
          return '時間をおいて再度お試しください'
        default:
          if (error.status >= 500 && error.status < 600) {
            return 'サーバーエラーが発生しました'
            }
        }
    }
  
    return '予期しないエラーが発生しました'
}