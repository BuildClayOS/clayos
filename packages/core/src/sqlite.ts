import Database from "better-sqlite3"
import { mkdirSync } from "node:fs"
import { dirname, resolve } from "node:path"
import type { AgentProfile, AgentRun, AuditEvent, CapabilityDescriptor, ClayTask, HeadlessApp, TraceEvent } from "./domain"
import { createInitialState, type ClayState, type ClayStorage } from "./state"

type JsonRow = { readonly id: string; readonly json: string }

const parseRows = <T>(rows: readonly JsonRow[]) => new Map(rows.map((row) => [row.id, JSON.parse(row.json) as T]))

export const createSqliteState = (dbPath = process.env.CLAYOS_DB_PATH ?? ".clayos/clayos.sqlite"): ClayState => {
  const resolved = resolve(dbPath)
  mkdirSync(dirname(resolved), { recursive: true })
  const db = new Database(resolved)
  db.pragma("journal_mode = WAL")
  db.pragma("foreign_keys = ON")
  migrate(db)

  const storage: ClayStorage = {
    saveApp: (app) => upsertJson(db, "apps", app.id, app),
    saveAgent: (agent) => upsertJson(db, "agents", agent.id, agent),
    saveRun: (run) => upsertJson(db, "runs", run.id, run),
    saveTask: (task) => upsertJson(db, "tasks", task.id, task),
    saveAudit: (event) => upsertJson(db, "audit_events", event.id, event),
    saveTrace: (event) => upsertJson(db, "trace_events", event.id, event)
  }

  const seeded = createInitialState({ storage })
  const apps = parseRows<HeadlessApp>(db.prepare("select id, json from apps").all() as JsonRow[])
  const agents = parseRows<AgentProfile>(db.prepare("select id, json from agents").all() as JsonRow[])
  const capabilities = parseRows<CapabilityDescriptor>(db.prepare("select id, json from capabilities").all() as JsonRow[])
  const runs = parseRows<AgentRun>(db.prepare("select id, json from runs").all() as JsonRow[])
  const tasks = parseRows<ClayTask>(db.prepare("select id, json from tasks").all() as JsonRow[])
  const auditEvents = (db.prepare("select id, json from audit_events order by created_at desc").all() as JsonRow[]).map(
    (row) => JSON.parse(row.json) as AuditEvent
  )
  const traceEvents = (db.prepare("select id, json from trace_events order by created_at desc").all() as JsonRow[]).map(
    (row) => JSON.parse(row.json) as TraceEvent
  )

  if (apps.size === 0) for (const app of seeded.apps.values()) storage.saveApp(app)
  if (agents.size === 0) for (const agent of seeded.agents.values()) storage.saveAgent(agent)
  if (capabilities.size === 0) {
    for (const capability of seeded.capabilities.values()) upsertJson(db, "capabilities", capability.id, capability)
  }

  return createInitialState({
    storage,
    apps: apps.size > 0 ? apps : seeded.apps,
    agents: agents.size > 0 ? agents : seeded.agents,
    capabilities: capabilities.size > 0 ? capabilities : seeded.capabilities,
    runs,
    tasks,
    auditEvents,
    traceEvents
  })
}

const migrate = (db: Database.Database) => {
  for (const table of ["apps", "agents", "capabilities", "runs", "tasks", "audit_events", "trace_events"]) {
    db.prepare(
      `create table if not exists ${table} (
        id text primary key,
        json text not null,
        created_at text not null default CURRENT_TIMESTAMP,
        updated_at text not null default CURRENT_TIMESTAMP
      )`
    ).run()
  }
}

const upsertJson = (db: Database.Database, table: string, id: string, value: unknown) => {
  db.prepare(
    `insert into ${table} (id, json, created_at, updated_at)
     values (@id, @json, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
     on conflict(id) do update set json = excluded.json, updated_at = CURRENT_TIMESTAMP`
  ).run({ id, json: JSON.stringify(value) })
}
