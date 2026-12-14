import { LoadingSpinner } from './LoadingSpinner'

type LoadingStateProps = {
  message?: string
}

export function LoadingState({
  message = '読み込み中...',
}: LoadingStateProps) {
  return (
    <div
      role="status"
      className="flex min-h-40 flex-col items-center justify-center gap-3"
    >
      <LoadingSpinner className="size-8 text-muted-foreground" />

      <p className="text-sm text-muted-foreground">
        {message}
      </p>
    </div>
  )
}