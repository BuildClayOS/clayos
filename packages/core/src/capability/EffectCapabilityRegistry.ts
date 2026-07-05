import { Context, Effect, Layer } from "effect"
import type { AgentProfile, CapabilityDescriptor, HeadlessApp } from "../domain"
import { NotFoundError, PermissionDeniedError } from "../errors"
import type { ClayState } from "../state"

export class CapabilityRegistry extends Context.Tag("clayos/CapabilityRegistry")<
  CapabilityRegistry,
  {
    readonly list: Effect.Effect<readonly CapabilityDescriptor[]>
    readonly get: (capabilityId: string) => Effect.Effect<CapabilityDescriptor, NotFoundError>
    readonly effectiveFor: (input: {
      readonly app: HeadlessApp
      readonly agent: AgentProfile
    }) => Effect.Effect<readonly CapabilityDescriptor[], PermissionDeniedError>
  }
>() {}

export const CapabilityRegistryLive = (state: ClayState) =>
  Layer.succeed(CapabilityRegistry, {
    list: Effect.sync(() => [...state.capabilities.values()]),
    get: (capabilityId) =>
      Effect.sync(() => state.capabilities.get(capabilityId)).pipe(
        Effect.flatMap((capability) =>
          capability ? Effect.succeed(capability) : Effect.fail(new NotFoundError({ resource: "capability", id: capabilityId }))
        )
      ),
    effectiveFor: ({ app, agent }) =>
      Effect.sync(() => {
        const allowed = app.capabilities.filter((capabilityId) => agent.allowedCapabilities.includes(capabilityId))
        return allowed.map((capabilityId) => state.capabilities.get(capabilityId)).filter(Boolean) as CapabilityDescriptor[]
      }).pipe(
        Effect.flatMap((capabilities) =>
          capabilities.length > 0
            ? Effect.succeed(capabilities)
            : Effect.fail(new PermissionDeniedError({ reason: "No shared capabilities between app and agent profile" }))
        )
      )
  })
