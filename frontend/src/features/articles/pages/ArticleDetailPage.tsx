import { useParams } from 'react-router'

export function ArticleDetailPage() {
  const { articleId } = useParams()

  return (
    <>
      <h1>記事詳細</h1>
      <p>記事ID: {articleId}</p>
    </>
  )
}
