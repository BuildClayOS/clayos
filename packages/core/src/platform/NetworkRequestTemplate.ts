export interface NetworkRequestTemplate {
  readonly method: "GET" | "POST"
  readonly url: string
  readonly headers?: Record<string, string>
  readonly query?: Record<string, string>
  readonly body?: unknown
}

export interface NetworkResponse {
  readonly status: number
  readonly redactedRequest: NetworkRequestTemplate
}
