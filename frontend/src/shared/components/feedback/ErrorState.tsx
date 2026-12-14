import { CircleAlert } from 'lucide-react'

import { Button } from '@/shared/ui/button'

import { LoadingSpinner } from './LoadingSpinner'

type ErrorStateProps = {
  title?: string
  message: string
  onRetry?: () => void
  isRetrying?: boolean
}

export function ErrorState({
  title = 'エラーが発生しました',
  message,
  onRetry,
  isRetrying = false,
}: ErrorStateProps) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-lg border p-6">
      <CircleAlert
        className="size-10 text-destructive"
        aria-hidden="true"
      />

      <div role="alert" className="space-y-1 text-center">
        <p className="font-semibold">{title}</p>

        <p className="text-sm text-muted-foreground">
          {message}
        </p>
      </div>

      {onRetry && (
        <Button
          variant="outline"
          disabled={isRetrying}
          onClick={onRetry}
        >
          {isRetrying && <LoadingSpinner />}

          {isRetrying ? '再試行中...' : '再試行'}
        </Button>
      )}
    </div>
  )
}