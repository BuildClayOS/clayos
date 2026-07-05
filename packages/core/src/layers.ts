import { Layer } from "effect"
import { AgentRegistryLive } from "./agent/InMemoryAgentRegistry"
import { AppBuilderLive } from "./app/AppBuilder"
import { AppRegistryLive } from "./app/AppRegistry"
import { CapabilityRegistryLive } from "./capability/EffectCapabilityRegistry"
import { CredentialBrokerLive } from "./identity/InMemoryCredentialBroker"
import { ModelCatalogueLive } from "./model/EffectModelCatalogue"
import { NetworkSandboxLive } from "./platform/EffectNetworkSandbox"
import { AuditLogLive, RunStoreLive, TaskStoreLive, TraceLogLive } from "./platform/InMemoryStores"
import { ClayRuntimeLive } from "./runtime/EffectAgentRuntime"
import { ExecutorLive } from "./runtime/EffectExecutor"
import { PlannerLive } from "./runtime/EffectPlanner"
import type { ClayState } from "./state"

export const makeClayLayer = (state: ClayState) => {
  const base = Layer.mergeAll(
    AppRegistryLive(state),
    AgentRegistryLive(state),
    AppBuilderLive(state),
    TaskStoreLive(state),
    CapabilityRegistryLive(state),
    RunStoreLive(state),
    AuditLogLive(state),
    TraceLogLive(state),
    PlannerLive,
    ModelCatalogueLive,
    CredentialBrokerLive(state)
  )

  const platform = NetworkSandboxLive.pipe(Layer.provide(base))
  const executor = ExecutorLive.pipe(Layer.provide(Layer.merge(base, platform)))
  const runtime = ClayRuntimeLive.pipe(Layer.provide(Layer.mergeAll(base, platform, executor)))
  return Layer.mergeAll(base, platform, executor, runtime)
}
