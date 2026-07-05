export interface HeadlessApp {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly version: number
  readonly state: Record<string, unknown>
  readonly capabilities: readonly string[]
  readonly allowedAgents: readonly string[]
}

export interface HeadlessAppDraft {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly capabilities: readonly string[]
  readonly allowedAgents: readonly string[]
  readonly state: Record<string, unknown>
  readonly notes: readonly string[]
}
