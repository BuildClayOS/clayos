export interface ClayTask {
  readonly id: string
  readonly title: string
  readonly description: string
  readonly appId: string
  readonly agentId: string
  readonly status: "open" | "running" | "completed" | "failed"
  readonly runId?: string
  readonly createdAt: string
  readonly updatedAt: string
}
