import type { AgentRun } from "../runtime/AgentRun"

export interface InteractionResponse {
  readonly run: AgentRun
}
