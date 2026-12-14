import { ApiError } from '@/shared/api/api-error';
import { useQuery } from '@tanstack/react-query'

async function fetchArticles(): Promise<
  { id: number; title: string }[]
> {
  console.log('記事データを取得します')

  await new Promise((resolve) => setTimeout(resolve, 500))

  throw new ApiError(
    503,
    'UNAUTHENTICATED',
    '認証が必要です',
  )

  // return [
  //   { id: 1, title: 'Spring Boot入門' },
  //   { id: 2, title: 'React Hooksの使い方' },
  //   { id: 3, title: 'PostgreSQLの基礎' },
  // ]
}

export function ArticleListPage() {
  const { data, isPending, isFetching, isError } = useQuery({
    queryKey: ['articles'],
    queryFn: fetchArticles,
    staleTime: 30 * 1000,
    gcTime: 60 * 1000,
  })

  if (isPending) {
    return <p>読み込み中...</p>
  }

  if (isError) {
    return <p>記事の取得に失敗しました</p>
  }

  return (
    <div>
      <h1>記事一覧</h1>

      {isFetching && <p>データを更新中...</p>}

      {data.map((article) => (
        <p key={article.id}>{article.title}</p>
      ))}
    </div>
  )
}