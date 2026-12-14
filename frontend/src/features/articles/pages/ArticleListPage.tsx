import { useQuery } from '@tanstack/react-query'

import { LoadingSpinner } from '@/shared/components/feedback/LoadingSpinner'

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
    isPending,
    isFetching,
    isPaused,
    isError,
  } = useQuery({
    queryKey: ['articles'],
    queryFn: fetchArticles,
  })

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">
        記事一覧
      </h1>

      {isPending ? (
        isPaused ? (
          <p role="status">
            通信の再開を待っています
          </p>
        ) : (
          <ArticleListSkeleton />
        )
      ) : data === undefined ? (
        <p role="alert">
          記事の取得に失敗しました
        </p>
      ) : (
        <>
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
            <p role="alert">
              更新に失敗しました
            </p>
          )}

          {data.map((article) => (
            <div
              key={article.id}
              className="rounded-lg border p-4"
            >
              {article.title}
            </div>
          ))}
        </>
      )}
    </div>
  )
}