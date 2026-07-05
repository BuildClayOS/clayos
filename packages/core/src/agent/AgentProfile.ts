export interface AgentProfile {
  readonly id: string
  readonly name: string
  readonly mode: "generic" | "builder"
  readonly instructions: string
  readonly skills: readonly string[]
  readonly allowedApps: readonly string[]
  readonly allowedCapabilities: readonly string[]
  readonly modelPolicy: {
    readonly preferredModel: string
    readonly maxSteps: number
    readonly maxCostUsd: number
  }
}
