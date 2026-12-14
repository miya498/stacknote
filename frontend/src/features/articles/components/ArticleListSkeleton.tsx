import { Skeleton } from '@/shared/ui/skeleton'

type ArticleListSkeletonProps = {
  count?: number
}

export function ArticleListSkeleton({
  count = 3,
}: ArticleListSkeletonProps) {
  return (
    <div role="status">
      <span className="sr-only">
        記事一覧を読み込み中です
      </span>

      <div className="space-y-4" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            className="space-y-3 rounded-lg border p-4"
          >
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />

            <div className="flex gap-2">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 w-20" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}