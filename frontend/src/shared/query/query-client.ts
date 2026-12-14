import { QueryClient } from '@tanstack/react-query'
import { shouldRetry } from './retry'

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: 30 * 1000,
            gcTime: 5 * 60 * 1000,
            retry: shouldRetry,
        },
        mutations: {
            retry: false,
        },
    },
})