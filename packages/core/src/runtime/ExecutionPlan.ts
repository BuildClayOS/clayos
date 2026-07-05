export interface PlanStep {
  readonly id: string
  readonly title: string
  readonly capabilityId: string
  readonly input: Record<string, unknown>
}

export interface ExecutionPlan {
  readonly id: string
  readonly objective: string
  readonly steps: readonly PlanStep[]
}
