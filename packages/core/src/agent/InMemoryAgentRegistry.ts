import { Context, Effect, Layer } from "effect"
import type { AgentProfile } from "../domain"
import { NotFoundError } from "../errors"
import type { ClayState } from "../state"

export class AgentRegistry extends Context.Tag("clayos/AgentRegistry")<
  AgentRegistry,
  {
    readonly list: Effect.Effect<readonly AgentProfile[]>
    readonly get: (agentId: string) => Effect.Effect<AgentProfile, NotFoundError>
    readonly update: (agentId: string, patch: Partial<Omit<AgentProfile, "id">>) => Effect.Effect<AgentProfile, NotFoundError>
  }
>() {}

export const AgentRegistryLive = (state: ClayState) =>
  Layer.succeed(AgentRegistry, {
    list: Effect.sync(() => [...state.agents.values()]),
    get: (agentId) =>
      Effect.sync(() => state.agents.get(agentId)).pipe(
        Effect.flatMap((agent) =>
          agent ? Effect.succeed(agent) : Effect.fail(new NotFoundError({ resource: "agent", id: agentId }))
        )
      ),
    update: (agentId, patch) =>
      Effect.sync(() => state.agents.get(agentId)).pipe(
        Effect.flatMap((agent) => {
          if (!agent) return Effect.fail(new NotFoundError({ resource: "agent", id: agentId }))
          const updated: AgentProfile = { ...agent, ...patch, id: agent.id }
          state.agents.set(agentId, updated)
          state.storage?.saveAgent(updated)
          return Effect.succeed(updated)
        })
      )
  })
