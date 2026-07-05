import { Context, Effect, Layer } from "effect"
import type { AgentRun, AuditEvent, ClayTask, RunEvent, TraceEvent } from "../domain"
import { NotFoundError } from "../errors"
import { id, now } from "../shared/ids"
import type { ClayState } from "../state"

export class TaskStore extends Context.Tag("clayos/TaskStore")<
  TaskStore,
  {
    readonly list: Effect.Effect<readonly ClayTask[]>
    readonly get: (taskId: string) => Effect.Effect<ClayTask, NotFoundError>
    readonly create: (input: Omit<ClayTask, "status" | "createdAt" | "updatedAt"> & { readonly status?: ClayTask["status"] }) => Effect.Effect<ClayTask>
    readonly update: (taskId: string, patch: Partial<Omit<ClayTask, "id" | "createdAt">>) => Effect.Effect<ClayTask, NotFoundError>
  }
>() {}

export class RunStore extends Context.Tag("clayos/RunStore")<
  RunStore,
  {
    readonly list: Effect.Effect<readonly AgentRun[]>
    readonly get: (runId: string) => Effect.Effect<AgentRun, NotFoundError>
    readonly create: (input: Pick<AgentRun, "appId" | "agentId" | "prompt">) => Effect.Effect<AgentRun>
    readonly update: (run: AgentRun) => Effect.Effect<AgentRun>
    readonly appendEvent: (runId: string, event: Omit<RunEvent, "id" | "runId" | "createdAt">) => Effect.Effect<RunEvent, NotFoundError>
  }
>() {}

export class AuditLog extends Context.Tag("clayos/AuditLog")<
  AuditLog,
  {
    readonly record: (event: { readonly message: string; readonly data?: Record<string, unknown> }) => Effect.Effect<void>
    readonly list: Effect.Effect<readonly AuditEvent[]>
  }
>() {}

export class TraceLog extends Context.Tag("clayos/TraceLog")<
  TraceLog,
  {
    readonly record: (event: Omit<TraceEvent, "id" | "createdAt">) => Effect.Effect<TraceEvent>
    readonly list: Effect.Effect<readonly TraceEvent[]>
  }
>() {}

export const TaskStoreLive = (state: ClayState) =>
  Layer.succeed(TaskStore, {
    list: Effect.sync(() => [...state.tasks.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    get: (taskId) =>
      Effect.sync(() => state.tasks.get(taskId)).pipe(
        Effect.flatMap((task) => (task ? Effect.succeed(task) : Effect.fail(new NotFoundError({ resource: "task", id: taskId }))))
      ),
    create: (input) =>
      Effect.sync(() => {
        const createdAt = now()
        const task: ClayTask = { ...input, status: input.status ?? "open", createdAt, updatedAt: createdAt }
        state.tasks.set(task.id, task)
        state.storage?.saveTask(task)
        return task
      }),
    update: (taskId, patch) =>
      Effect.sync(() => state.tasks.get(taskId)).pipe(
        Effect.flatMap((task) => {
          if (!task) return Effect.fail(new NotFoundError({ resource: "task", id: taskId }))
          const updated: ClayTask = { ...task, ...patch, id: task.id, createdAt: task.createdAt, updatedAt: now() }
          state.tasks.set(taskId, updated)
          state.storage?.saveTask(updated)
          return Effect.succeed(updated)
        })
      )
  })

export const RunStoreLive = (state: ClayState) =>
  Layer.succeed(RunStore, {
    list: Effect.sync(() => [...state.runs.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    get: (runId) =>
      Effect.sync(() => state.runs.get(runId)).pipe(
        Effect.flatMap((run) => (run ? Effect.succeed(run) : Effect.fail(new NotFoundError({ resource: "run", id: runId }))))
      ),
    create: (input) =>
      Effect.sync(() => {
        const createdAt = now()
        const run: AgentRun = {
          id: id("run"),
          ...input,
          status: "queued",
          events: [],
          createdAt,
          updatedAt: createdAt
        }
        state.runs.set(run.id, run)
        state.storage?.saveRun(run)
        return run
      }),
    update: (run) =>
      Effect.sync(() => {
        const existing = state.runs.get(run.id)
        const updated = {
          ...run,
          events: existing && existing.events.length > run.events.length ? existing.events : run.events,
          updatedAt: now()
        }
        state.runs.set(updated.id, updated)
        state.storage?.saveRun(updated)
        return updated
      }),
    appendEvent: (runId, event) =>
      Effect.sync(() => state.runs.get(runId)).pipe(
        Effect.flatMap((run) => {
          if (!run) return Effect.fail(new NotFoundError({ resource: "run", id: runId }))
          const nextEvent: RunEvent = { id: id("evt"), runId, createdAt: now(), ...event }
          const nextRun = { ...run, events: [...run.events, nextEvent], updatedAt: now() }
          state.runs.set(runId, nextRun)
          state.storage?.saveRun(nextRun)
          return Effect.succeed(nextEvent)
        })
      )
  })

export const AuditLogLive = (state: ClayState) =>
  Layer.succeed(AuditLog, {
    record: (event) =>
      Effect.sync(() => {
        const next: AuditEvent = { id: id("audit"), createdAt: now(), ...event }
        state.auditEvents.unshift(next)
        state.storage?.saveAudit(next)
      }),
    list: Effect.sync(() => state.auditEvents)
  })

export const TraceLogLive = (state: ClayState) =>
  Layer.succeed(TraceLog, {
    record: (event) =>
      Effect.sync(() => {
        const next: TraceEvent = { id: id("trace"), createdAt: now(), ...event }
        state.traceEvents.unshift(next)
        state.storage?.saveTrace(next)
        return next
      }),
    list: Effect.sync(() => state.traceEvents)
  })
