import { Context, Effect, Layer } from "effect"
import type { AgentProfile, AgentRun, CapabilityDescriptor, ExecutionPlan, HeadlessApp } from "../domain"
import { ConfigurationError, ModelProviderError, NotFoundError } from "../errors"
import { AppRegistry } from "../app/AppRegistry"
import { ModelCatalogue } from "../model/EffectModelCatalogue"
import { AuditLog, RunStore, TraceLog } from "../platform/InMemoryStores"

export class Executor extends Context.Tag("clayos/Executor")<
  Executor,
  {
    readonly execute: (input: {
      readonly run: AgentRun
      readonly plan: ExecutionPlan
      readonly app: HeadlessApp
      readonly agent: AgentProfile
      readonly capabilities: readonly CapabilityDescriptor[]
    }) => Effect.Effect<AgentRun, NotFoundError | ConfigurationError | ModelProviderError>
  }
>() {}

export const ExecutorLive = Layer.effect(
  Executor,
  Effect.gen(function* () {
    const appRegistry = yield* AppRegistry
    const runs = yield* RunStore
    const model = yield* ModelCatalogue
    const audit = yield* AuditLog
    const traces = yield* TraceLog

    return {
      execute: ({ run, plan, app, agent, capabilities }) =>
        Effect.gen(function* () {
          const started = performance.now()
          let current = yield* runs.update({ ...run, status: "running", plan })
          yield* runs.appendEvent(current.id, { type: "plan.created", message: `Created ${plan.steps.length} step plan`, data: { plan } })
          for (const step of plan.steps) {
            yield* runs.appendEvent(current.id, {
              type: "execution.step.started",
              message: step.title,
              data: { capabilityId: step.capabilityId }
            })
            if (step.capabilityId === "tool.inspect-app") {
              yield* runs.appendEvent(current.id, {
                type: "capability.executed",
                message: `Inspected app manifest for ${app.name}`,
                data: { appId: app.id, version: app.version, stateKeys: Object.keys(app.state) }
              })
            }
            if (step.capabilityId === "tool.list-capabilities") {
              yield* runs.appendEvent(current.id, {
                type: "capability.executed",
                message: `Listed ${capabilities.length} effective capabilities`,
                data: { capabilities: capabilities.map((capability) => capability.id) }
              })
            }
            if (step.capabilityId === "tool.summarize-state") {
              const summary = Object.entries(app.state)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? `${value.length} item(s)` : typeof value}`)
                .join(", ")
              yield* runs.appendEvent(current.id, {
                type: "capability.executed",
                message: summary || "No app state keys found",
                data: { state: app.state }
              })
            }
          }
          const modelStarted = performance.now()
          const output = yield* model.generate({ prompt: run.prompt, app, agent, capabilities })
          yield* traces.record({
            traceId: run.id,
            parentId: run.id,
            name: "ModelCatalogue.generate",
            kind: "method",
            status: "ok",
            durationMs: Math.round(performance.now() - modelStarted),
            runId: run.id,
            appId: app.id,
            agentId: agent.id,
            metadata: { capabilities: capabilities.filter((capability) => capability.kind === "model").map((capability) => capability.id) }
          })
          yield* runs.appendEvent(current.id, { type: "model.response.completed", message: "Model response completed", data: { output } })
          const statePatch = parseStatePatch(output, app.state)
          if (statePatch) {
            yield* appRegistry.update(app.id, { state: { ...app.state, ...statePatch } })
            yield* runs.appendEvent(current.id, {
              type: "app.state.updated",
              message: `Updated app state keys: ${Object.keys(statePatch).join(", ")}`,
              data: { statePatch }
            })
          }
          current = yield* runs.update({ ...current, output, status: "completed" })
          yield* runs.appendEvent(current.id, { type: "execution.completed", message: "Run completed" })
          yield* audit.record({ message: "Run completed", data: { runId: current.id, appId: app.id, agentId: agent.id } })
          yield* traces.record({
            traceId: run.id,
            name: "Executor.execute",
            kind: "runtime",
            status: "ok",
            durationMs: Math.round(performance.now() - started),
            runId: run.id,
            appId: app.id,
            agentId: agent.id,
            metadata: { steps: plan.steps.length }
          })
          return yield* runs.get(current.id)
        })
    }
  })
)

const parseStatePatch = (output: string, currentState: Record<string, unknown>) => {
  try {
    const parsed = JSON.parse(output) as unknown
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null
    const patch = parsed as Record<string, unknown>
    const allowedEntries = Object.entries(patch).filter(([key, value]) => key in currentState && Array.isArray(value))
    return allowedEntries.length > 0 ? Object.fromEntries(allowedEntries) : null
  } catch {
    return null
  }
}
