import { LoaderCircle } from "lucide-react"
import { cn } from '@/shared/lib/utils'

type LoadingSpinnerProps = {
    className?: string
}

export function LoadingSpinner({
    className,
}: LoadingSpinnerProps){
    return(
        <LoaderCircle
            className={cn(
                'size-5 motion-safe:animate-spin',
                className,
            )}
            aria-hidden="true"
        /> 
    )
}