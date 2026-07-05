import type { ExecutionPlan } from "./ExecutionPlan"

export type RunStatus = "queued" | "running" | "completed" | "failed" | "cancelled"

export interface RunEvent {
  readonly id: string
  readonly runId: string
  readonly type:
    | "interaction.received"
    | "context.built"
    | "plan.created"
    | "execution.step.started"
    | "capability.executed"
    | "app.state.updated"
    | "model.response.completed"
    | "execution.completed"
    | "execution.failed"
    | "audit.recorded"
  readonly message: string
  readonly data?: Record<string, unknown>
  readonly createdAt: string
}

export interface AgentRun {
  readonly id: string
  readonly appId: string
  readonly agentId: string
  readonly prompt: string
  readonly status: RunStatus
  readonly plan?: ExecutionPlan
  readonly output?: string
  readonly events: readonly RunEvent[]
  readonly createdAt: string
  readonly updatedAt: string
}
