import { Effect } from "effect"
import type { AgentProfile, ClayTask, HeadlessApp, InteractionRequest, NetworkRequestTemplate, TraceEvent } from "./domain"
import type { ClayState } from "./state"
import { createInitialState } from "./state"
import { AppBuilder, AppRegistry, AgentRegistry, AuditLog, CapabilityRegistry, ClayRuntime, makeClayLayer, NetworkSandbox, RunStore, TaskStore, TraceLog } from "./services"

export const createClayRuntime = (state: ClayState = createInitialState()) => {
  const layer = makeClayLayer(state)
  const run = <A, E>(
    effect: Effect.Effect<
      A,
      E,
      | ClayRuntime
      | AppRegistry
      | AppBuilder
      | AgentRegistry
      | CapabilityRegistry
      | RunStore
      | TaskStore
      | AuditLog
      | TraceLog
      | NetworkSandbox
    >
  ) =>
    Effect.runPromise(effect.pipe(Effect.provide(layer)))

  return {
    state,
    interact: (request: InteractionRequest) => run(ClayRuntime.pipe(Effect.flatMap((runtime) => runtime.interact(request)))),
    listApps: () => run(AppRegistry.pipe(Effect.flatMap((service) => service.list))),
    createApp: (input: Omit<HeadlessApp, "version"> & { readonly version?: number }) =>
      run(AppRegistry.pipe(Effect.flatMap((service) => service.create(input)))),
    generateAppDraft: (input: { readonly requirement: string; readonly feedback?: string }) =>
      run(AppBuilder.pipe(Effect.flatMap((service) => service.generateDraft(input)))),
    updateApp: (appId: string, patch: Partial<Omit<HeadlessApp, "id">>) =>
      run(AppRegistry.pipe(Effect.flatMap((service) => service.update(appId, patch)))),
    listAgents: () => run(AgentRegistry.pipe(Effect.flatMap((service) => service.list))),
    updateAgent: (agentId: string, patch: Partial<Omit<AgentProfile, "id">>) =>
      run(AgentRegistry.pipe(Effect.flatMap((service) => service.update(agentId, patch)))),
    listCapabilities: () => run(CapabilityRegistry.pipe(Effect.flatMap((service) => service.list))),
    listRuns: () => run(RunStore.pipe(Effect.flatMap((service) => service.list))),
    listTasks: () => run(TaskStore.pipe(Effect.flatMap((service) => service.list))),
    createTask: (input: Omit<ClayTask, "status" | "createdAt" | "updatedAt"> & { readonly status?: ClayTask["status"] }) =>
      run(TaskStore.pipe(Effect.flatMap((service) => service.create(input)))),
    runTask: (taskId: string) => run(ClayRuntime.pipe(Effect.flatMap((runtime) => runtime.runTask(taskId)))),
    listAudit: () => run(AuditLog.pipe(Effect.flatMap((service) => service.list))),
    listTraces: () => run(TraceLog.pipe(Effect.flatMap((service) => service.list))),
    recordTrace: (event: Omit<TraceEvent, "id" | "createdAt">) =>
      run(TraceLog.pipe(Effect.flatMap((service) => service.record(event)))),
    executeNetworkTemplate: (template: NetworkRequestTemplate) =>
      run(NetworkSandbox.pipe(Effect.flatMap((service) => service.execute(template))))
  }
}

export type ClayRuntimeApi = ReturnType<typeof createClayRuntime>
