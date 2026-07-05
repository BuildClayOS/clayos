const API = process.env.CLAYOS_API_URL ?? "http://localhost:3001"

const request = async (path, options = {}) => {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {})
    }
  })
  const text = await response.text()
  let body
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = text
  }
  if (!response.ok) {
    throw new Error(`${options.method ?? "GET"} ${path} failed with ${response.status}: ${text}`)
  }
  return body
}

const unique = Date.now().toString(36)
const appId = `e2e-app-${unique}`
const taskId = `e2e-task-${unique}`

const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}

console.log("1. health")
const health = await request("/health")
assert(health.ok === true, "health endpoint did not return ok")

console.log("2. initial lists")
const initialApps = await request("/api/apps")
const initialAgents = await request("/api/agents")
const initialCapabilities = await request("/api/capabilities")
assert(Array.isArray(initialApps.data), "apps list is not an array")
assert(Array.isArray(initialAgents.data), "agents list is not an array")
assert(Array.isArray(initialCapabilities.data), "capabilities list is not an array")
assert(initialAgents.data.some((agent) => agent.id === "generic-agent"), "generic-agent missing")

console.log("3. generate builder app draft")
const draft = await request("/api/builder/app-draft", {
  method: "POST",
  body: JSON.stringify({
    requirement: "Create a support inbox app for E2E smoke testing"
  })
})
assert(draft.data.id, "draft missing id")
assert(draft.data.state, "draft missing state")

console.log("4. create app")
const createdApp = await request("/api/apps", {
  method: "POST",
  body: JSON.stringify({
    id: appId,
    name: "E2E App",
    description: "Created by automated E2E smoke test",
    capabilities: ["model.mock", "memory.local", "tool.inspect-app", "tool.list-capabilities", "tool.summarize-state"],
    allowedAgents: ["generic-agent"],
    state: {
      records: [{ id: "REC-1", status: "open" }]
    }
  })
})
assert(createdApp.data.id === appId, "created app id mismatch")

console.log("5. verify agent app access was updated")
const agentsAfterAppCreate = await request("/api/agents")
const genericAfterCreate = agentsAfterAppCreate.data.find((agent) => agent.id === "generic-agent")
assert(genericAfterCreate.allowedApps.includes(appId), "generic-agent was not granted access to created app")

console.log("6. update app")
const updatedApp = await request(`/api/apps/${appId}`, {
  method: "PUT",
  body: JSON.stringify({
    description: "Updated by automated E2E smoke test",
    state: { records: [{ id: "REC-1", status: "closed" }] }
  })
})
assert(updatedApp.data.version === 2, "app version did not increment")
assert(updatedApp.data.state.records[0].status === "closed", "app state did not update")

console.log("7. update agent")
const updatedAgent = await request("/api/agents/generic-agent", {
  method: "PUT",
  body: JSON.stringify({
    instructions: "Updated by automated E2E smoke test",
    skills: ["inspect-app", "run-task", "e2e-smoke"]
  })
})
assert(updatedAgent.data.instructions.includes("E2E"), "agent instructions did not update")
assert(updatedAgent.data.skills.includes("e2e-smoke"), "agent skills did not update")

console.log("8. create task")
const createdTask = await request("/api/tasks", {
  method: "POST",
  body: JSON.stringify({
    id: taskId,
    title: "E2E task",
    description: "Run this task through the created E2E app",
    appId,
    agentId: "generic-agent"
  })
})
assert(createdTask.data.status === "open", "task should start open")

console.log("9. run task")
const completedTask = await request(`/api/tasks/${taskId}/run`, { method: "POST" })
assert(completedTask.data.status === "completed", "task did not complete")
assert(completedTask.data.runId, "completed task missing runId")

console.log("10. verify run timeline")
const runs = await request("/api/runs")
const run = runs.data.find((item) => item.id === completedTask.data.runId)
assert(run, "run not found")
assert(run.status === "completed", "run did not complete")
assert(run.output?.includes("Mock response"), "run output missing mock response")
const eventTypes = run.events.map((event) => event.type)
for (const expected of ["interaction.received", "context.built", "plan.created", "capability.executed", "model.response.completed", "execution.completed"]) {
  assert(eventTypes.includes(expected), `run missing event type ${expected}`)
}

console.log("11. verify audit")
const audit = await request("/api/audit")
assert(audit.data.length >= 2, "audit should contain events")

console.log("12. verify task list")
const tasks = await request("/api/tasks")
const listedTask = tasks.data.find((item) => item.id === taskId)
assert(listedTask?.status === "completed", "task list did not show completed task")

console.log("13. verify traces")
const traces = await request("/api/traces")
assert(traces.data.length > 0, "trace list should contain events")
assert(traces.data.some((trace) => trace.kind === "request"), "request traces missing")
assert(traces.data.some((trace) => trace.name === "ClayRuntime.runTask"), "runtime task trace missing")
assert(traces.data.some((trace) => trace.name === "Executor.execute"), "executor trace missing")

console.log("E2E smoke passed", JSON.stringify({ appId, taskId, runId: completedTask.data.runId }, null, 2))
