export type CapabilityKind = "model" | "memory" | "tool" | "workflow" | "planner" | "network"

export interface CapabilityDescriptor {
  readonly id: string
  readonly kind: CapabilityKind
  readonly name: string
  readonly description: string
  readonly provider: string
  readonly permissions: readonly string[]
  readonly runtimeRequirements: readonly string[]
  readonly status: "ready" | "missing-config" | "disabled"
}
