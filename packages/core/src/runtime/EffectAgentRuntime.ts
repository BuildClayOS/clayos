import { Context, Effect, Layer } from "effect"
import type { ClayTask, InteractionRequest, InteractionResponse } from "../domain"
import { AppRegistry } from "../app/AppRegistry"
import { AgentRegistry } from "../agent/InMemoryAgentRegistry"
import { CapabilityRegistry } from "../capability/EffectCapabilityRegistry"
import { ConfigurationError, ModelProviderError, NotFoundError, PermissionDeniedError } from "../errors"
import { AuditLog, RunStore, TaskStore, TraceLog } from "../platform/InMemoryStores"
import { Executor } from "./EffectExecutor"
import { Planner } from "./EffectPlanner"

export class ClayRuntime extends Context.Tag("clayos/ClayRuntime")<
  ClayRuntime,
  {
    readonly interact: (request: InteractionRequest) => Effect.Effect<InteractionResponse, NotFoundError | PermissionDeniedError | ConfigurationError | ModelProviderError>
    readonly runTask: (taskId: string) => Effect.Effect<ClayTask, NotFoundError | PermissionDeniedError | ConfigurationError | ModelProviderError>
  }
>() {}

export const ClayRuntimeLive = Layer.effect(
  ClayRuntime,
  Effect.gen(function* () {
    const apps = yield* AppRegistry
    const agents = yield* AgentRegistry
    const capabilities = yield* CapabilityRegistry
    const runs = yield* RunStore
    const tasks = yield* TaskStore
    const planner = yield* Planner
    const executor = yield* Executor
    const audit = yield* AuditLog
    const traces = yield* TraceLog

    const executeInteraction = (request: InteractionRequest) =>
      Effect.gen(function* () {
        const started = performance.now()
        const app = yield* apps.get(request.appId)
        const agent = yield* agents.get(request.agentId)
        if (!agent.allowedApps.includes(app.id) || !app.allowedAgents.includes(agent.id)) {
          return yield* Effect.fail(new PermissionDeniedError({ reason: "Agent is not allowed to access this app" }))
        }
        const effectiveCapabilities = yield* capabilities.effectiveFor({ app, agent })
        let run = yield* runs.create({ appId: app.id, agentId: agent.id, prompt: request.message })
        yield* runs.appendEvent(run.id, { type: "interaction.received", message: request.message })
        yield* runs.appendEvent(run.id, {
          type: "context.built",
          message: `Loaded ${effectiveCapabilities.length} effective capabilities`,
          data: { capabilities: effectiveCapabilities.map((capability) => capability.id) }
        })
        yield* audit.record({ message: "Interaction received", data: { runId: run.id, appId: app.id, agentId: agent.id } })
        const plan = yield* planner.plan({ request, app, agent, capabilities: effectiveCapabilities })
        run = yield* runs.get(run.id)
        const completed = yield* executor.execute({ run, plan, app, agent, capabilities: effectiveCapabilities })
        yield* traces.record({
          traceId: completed.id,
          name: "ClayRuntime.interact",
          kind: "runtime",
          status: "ok",
          durationMs: Math.round(performance.now() - started),
          runId: completed.id,
          appId: app.id,
          agentId: agent.id,
          metadata: { promptLength: request.message.length, capabilities: effectiveCapabilities.length }
        })
        return { run: completed }
      })

    return {
      interact: executeInteraction,
      runTask: (taskId) =>
        Effect.gen(function* () {
          const started = performance.now()
          const task = yield* tasks.get(taskId)
          yield* tasks.update(taskId, { status: "running" })
          const response = yield* executeInteraction({
            appId: task.appId,
            agentId: task.agentId,
            message: `${task.title}\n\n${task.description}`
          })
          const completedTask = yield* tasks.update(taskId, { status: "completed", runId: response.run.id })
          yield* traces.record({
            traceId: response.run.id,
            name: "ClayRuntime.runTask",
            kind: "runtime",
            status: "ok",
            durationMs: Math.round(performance.now() - started),
            taskId,
            runId: response.run.id,
            appId: task.appId,
            agentId: task.agentId
          })
          return completedTask
        })
    }
  })
)
