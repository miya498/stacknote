import { useParams } from 'react-router'

export function ArticleEditPage() {
  const { articleId } = useParams()

  return (
    <>
      <h1>記事編集</h1>
      <p>記事ID: {articleId}</p>
    </>
  )
}
