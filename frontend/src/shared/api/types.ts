export type ApiFieldError = {
    field: string
    message: string
}

export type ApiProblem = {
    type: string
    title: string
    status: number
    detail?: string
    instance?: string
    code?: string
    errors?: ApiFieldError[]
}

export type ApiRequestOptions = Omit<
    RequestInit,
    'body' | 'credentials' | 'redirect'
> & {
    body?: unknown
}