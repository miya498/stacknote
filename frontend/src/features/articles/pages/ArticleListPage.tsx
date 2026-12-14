import { useQuery } from '@tanstack/react-query'

import { getErrorMessage } from '@/shared/api/error-message'
import { ErrorState } from '@/shared/components/feedback/ErrorState'
import { LoadingSpinner } from '@/shared/components/feedback/LoadingSpinner'
import { isRetryableError } from '@/shared/query/retry'

import { ArticleListSkeleton } from '../components/ArticleListSkeleton'

async function fetchArticles() {
  console.log('記事データを取得します')

  await new Promise((resolve) =>
    setTimeout(resolve, 1500),
  )

  return [
    { id: 1, title: 'Spring Boot入門' },
    { id: 2, title: 'React Hooksの使い方' },
    { id: 3, title: 'PostgreSQLの基礎' },
  ]
}

export function ArticleListPage() {
  const {
    data,
    error,
    isPending,
    isFetching,
    isPaused,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['articles'],
    queryFn: fetchArticles,
  })

  const handleRetry = () => {
    void refetch()
  }

  if (isPending) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">記事一覧</h1>

        {isPaused ? (
          <p role="status">通信の再開を待っています</p>
        ) : (
          <ArticleListSkeleton />
        )}
      </div>
    )
  }

  if (data === undefined) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">記事一覧</h1>

        <ErrorState
          title="記事の取得に失敗しました"
          message={getErrorMessage(error)}
          onRetry={
            isRetryableError(error)
              ? handleRetry
              : undefined
          }
          isRetrying={isFetching}
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">記事一覧</h1>

      {isFetching && (
        <div
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <LoadingSpinner className="size-4" />
          更新中...
        </div>
      )}

      {isError && (
        <ErrorState
          title="記事の更新に失敗しました"
          message={getErrorMessage(error)}
          onRetry={
            isRetryableError(error)
              ? handleRetry
              : undefined
          }
          isRetrying={isFetching}
        />
      )}

      {data.map((article) => (
        <div
          key={article.id}
          className="rounded-lg border p-4"
        >
          {article.title}
        </div>
      ))}
    </div>
  )
}