import { createClayRuntime, createSqliteState } from "@clayos/core"
import { Hono } from "hono"
import { cors } from "hono/cors"

const clay = createClayRuntime(createSqliteState())

export const app = new Hono()

app.use("*", cors())
app.use("*", async (c, next) => {
  const started = performance.now()
  const traceId = crypto.randomUUID()
  c.header("x-clayos-trace-id", traceId)
  try {
    await next()
    await clay.recordTrace({
      traceId,
      name: `${c.req.method} ${c.req.path}`,
      kind: "request",
      status: c.res.status >= 400 ? "error" : "ok",
      durationMs: Math.round(performance.now() - started),
      metadata: { method: c.req.method, path: c.req.path, status: c.res.status }
    })
  } catch (error) {
    await clay.recordTrace({
      traceId,
      name: `${c.req.method} ${c.req.path}`,
      kind: "request",
      status: "error",
      durationMs: Math.round(performance.now() - started),
      error: error instanceof Error ? error.message : "Unknown request error",
      metadata: { method: c.req.method, path: c.req.path }
    })
    throw error
  }
})

app.get("/health", (c) => c.json({ ok: true, service: "clayos-api" }))

app.get("/api/config", (c) =>
  c.json({
    azureOpenAI: {
      configured: Boolean(
        process.env.AZURE_OPENAI_RESOURCE_NAME && process.env.AZURE_OPENAI_API_KEY && process.env.AZURE_OPENAI_MODEL
      ),
      hasResourceName: Boolean(process.env.AZURE_OPENAI_RESOURCE_NAME),
      model: process.env.AZURE_OPENAI_MODEL ?? null,
      apiVersion: "v1"
    }
  })
)

app.get("/api/apps", async (c) => c.json({ data: await clay.listApps() }))
app.post("/api/builder/app-draft", async (c) => {
  const body = await c.req.json<Partial<{ requirement: string; feedback: string }>>()
  if (!body.requirement) {
    return c.json({ error: "requirement is required" }, 400)
  }
  const draft = await clay.generateAppDraft({ requirement: body.requirement, feedback: body.feedback })
  return c.json({ data: draft })
})
app.post("/api/apps", async (c) => {
  const body = await c.req.json<Partial<{
    id: string
    name: string
    description: string
    capabilities: string[]
    allowedAgents: string[]
    state: Record<string, unknown>
  }>>()
  if (!body.id || !body.name || !body.description) {
    return c.json({ error: "id, name, and description are required" }, 400)
  }
  const app = await clay.createApp({
    id: body.id,
    name: body.name,
    description: body.description,
    capabilities: body.capabilities ?? ["model.mock", "memory.local", "tool.inspect-app"],
    allowedAgents: body.allowedAgents ?? ["generic-agent"],
    state: body.state ?? {}
  })
  const agents = await clay.listAgents()
  await Promise.all(
    app.allowedAgents.map((agentId) => {
      const agent = agents.find((item) => item.id === agentId)
      if (!agent || agent.allowedApps.includes(app.id)) return Promise.resolve()
      return clay.updateAgent(agentId, { allowedApps: [...agent.allowedApps, app.id] })
    })
  )
  return c.json({ data: app }, 201)
})
app.put("/api/apps/:appId", async (c) => {
  const appId = c.req.param("appId")
  const body = await c.req.json<Partial<{
    name: string
    description: string
    capabilities: string[]
    allowedAgents: string[]
    state: Record<string, unknown>
  }>>()
  try {
    const app = await clay.updateApp(appId, body)
    return c.json({ data: app })
  } catch (error) {
    return c.json({ error: error instanceof Error ? error.message : "Failed to update app" }, 404)
  }
})
app.get("/api/agents", async (c) => c.json({ data: await clay.listAgents() }))
app.put("/api/agents/:agentId", async (c) => {
  const agentId = c.req.param("agentId")
  const body = await c.req.json<Partial<{
    name: string
    instructions: string
    skills: string[]
    allowedApps: string[]
    allowedCapabilities: string[]
    modelPolicy: { preferredModel: string; maxSteps: number; maxCostUsd: number }
  }>>()
  try {
    const agent = await clay.updateAgent(agentId, body)
    return c.json({ data: agent })
  } catch (error) {
    return c.json({ error: error instanceof Error ? error.message : "Failed to update agent" }, 404)
  }
})
app.get("/api/capabilities", async (c) => c.json({ data: await clay.listCapabilities() }))
app.get("/api/runs", async (c) => c.json({ data: await clay.listRuns() }))
app.get("/api/tasks", async (c) => c.json({ data: await clay.listTasks() }))
app.post("/api/tasks", async (c) => {
  const body = await c.req.json<Partial<{ id: string; title: string; description: string; appId: string; agentId: string }>>()
  if (!body.id || !body.title || !body.description || !body.appId || !body.agentId) {
    return c.json({ error: "id, title, description, appId, and agentId are required" }, 400)
  }
  const task = await clay.createTask({
    id: body.id,
    title: body.title,
    description: body.description,
    appId: body.appId,
    agentId: body.agentId
  })
  return c.json({ data: task }, 201)
})
app.post("/api/tasks/:taskId/run", async (c) => {
  const taskId = c.req.param("taskId")
  try {
    const task = await clay.runTask(taskId)
    return c.json({ data: task })
  } catch (error) {
    return c.json({ error: error instanceof Error ? error.message : "Failed to run task" }, 500)
  }
})
app.get("/api/audit", async (c) => c.json({ data: await clay.listAudit() }))
app.get("/api/traces", async (c) => c.json({ data: await clay.listTraces() }))

app.post("/api/interactions", async (c) => {
  const body = await c.req.json<Partial<{ appId: string; agentId: string; message: string }>>()
  if (!body.appId || !body.agentId || !body.message) {
    return c.json({ error: "appId, agentId, and message are required" }, 400)
  }
  try {
    const response = await clay.interact({ appId: body.appId, agentId: body.agentId, message: body.message })
    return c.json({ data: response.run })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error"
    return c.json({ error: message, details: error }, 500)
  }
})

export type ApiApp = typeof app
