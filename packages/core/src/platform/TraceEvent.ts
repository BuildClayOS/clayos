export interface TraceEvent {
  readonly id: string
  readonly traceId: string
  readonly parentId?: string
  readonly name: string
  readonly kind: "request" | "method" | "runtime" | "capability"
  readonly status: "ok" | "error"
  readonly durationMs: number
  readonly taskId?: string
  readonly runId?: string
  readonly appId?: string
  readonly agentId?: string
  readonly metadata?: Record<string, unknown>
  readonly error?: string
  readonly createdAt: string
}
