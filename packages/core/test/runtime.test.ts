import { describe, expect, it } from "vitest"
import { createClayRuntime } from "../src/runtime"

describe("ClayOS runtime POC", () => {
  it("executes a headless app interaction with the generic agent", async () => {
    const clay = createClayRuntime()

    const response = await clay.interact({
      appId: "support-inbox",
      agentId: "generic-agent",
      message: "Summarize the inbox state"
    })

    expect(response.run.status).toBe("completed")
    expect(response.run.output).toContain("Mock response")
    expect(response.run.events.map((event) => event.type)).toContain("plan.created")
    expect(response.run.events.map((event) => event.type)).toContain("execution.completed")
  })

  it("blocks agents that are not allowed to access an app", async () => {
    const clay = createClayRuntime()
    clay.state.agents.set("blocked-agent", {
      id: "blocked-agent",
      name: "Blocked Agent",
      mode: "generic",
      instructions: "No access.",
      skills: [],
      allowedApps: [],
      allowedCapabilities: ["model.mock"],
      modelPolicy: { preferredModel: "model.mock", maxSteps: 1, maxCostUsd: 0.01 }
    })

    await expect(clay.interact({ appId: "support-inbox", agentId: "blocked-agent", message: "Try access" })).rejects.toBeTruthy()
  })

  it("substitutes credential placeholders inside the network sandbox and redacts logs", async () => {
    const clay = createClayRuntime()

    const response = await clay.executeNetworkTemplate({
      method: "GET",
      url: "https://api.example.com/messages",
      headers: {
        Authorization: "Bearer ${credential:demo.api_key}",
        Accept: "application/json"
      }
    })

    expect(response.status).toBe(200)
    expect(response.redactedRequest.headers?.Authorization).toBe("Bearer [REDACTED]")
  })

  it("creates and updates headless apps", async () => {
    const clay = createClayRuntime()

    const created = await clay.createApp({
      id: "sales-crm",
      name: "Sales CRM",
      description: "Headless sales app",
      capabilities: ["model.mock", "tool.inspect-app"],
      allowedAgents: ["generic-agent"],
      state: { opportunities: [{ id: "OPP-1", stage: "demo" }] }
    })

    expect(created.version).toBe(1)
    expect((await clay.listApps()).map((app) => app.id)).toContain("sales-crm")

    const updated = await clay.updateApp("sales-crm", {
      description: "Updated sales app",
      state: { opportunities: [{ id: "OPP-1", stage: "proposal" }] }
    })

    expect(updated.version).toBe(2)
    expect(updated.description).toBe("Updated sales app")
  })

  it("generates a builder app draft before app creation", async () => {
    const clay = createClayRuntime()

    const draft = await clay.generateAppDraft({ requirement: "Create a sales CRM app for tracking opportunities" })

    expect(draft.id).toBe("create-a-sales-crm-app-for-tracking-opportunities")
    expect(draft.capabilities).toContain("tool.inspect-app")
    expect(draft.allowedAgents).toContain("generic-agent")
    expect(draft.state).toHaveProperty("opportunities")
  })

  it("updates agents and runs tasks", async () => {
    const clay = createClayRuntime()

    const agent = await clay.updateAgent("generic-agent", {
      instructions: "Updated instructions for task execution.",
      skills: ["inspect-app", "run-task"]
    })
    expect(agent.instructions).toContain("Updated instructions")
    expect(agent.skills).toContain("run-task")

    const task = await clay.createTask({
      id: "task-smoke",
      title: "Summarize app",
      description: "Summarize the Support Inbox headless app state.",
      appId: "support-inbox",
      agentId: "generic-agent"
    })
    expect(task.status).toBe("open")

    const completed = await clay.runTask("task-smoke")
    expect(completed.status).toBe("completed")
    expect(completed.runId).toBeTruthy()
  })

  it("applies JSON model output to matching app state collections", async () => {
    const clay = createClayRuntime()

    const response = await clay.interact({
      appId: "support-inbox",
      agentId: "generic-agent",
      message: "No state mutation needed"
    })
    expect(response.run.status).toBe("completed")

    await clay.createApp({
      id: "todo-test",
      name: "Todo Test",
      description: "Todo state update test",
      capabilities: ["model.mock", "memory.local", "tool.inspect-app", "tool.list-capabilities", "tool.summarize-state"],
      allowedAgents: ["generic-agent"],
      state: { tasks: [{ id: "TASK-1", title: "Existing", status: "todo" }] }
    })
    await clay.updateAgent("generic-agent", { allowedApps: ["support-inbox", "todo-test"] })

    const todoRun = await clay.interact({ appId: "todo-test", agentId: "generic-agent", message: "order ghewar" })
    expect(todoRun.run.events.map((event) => event.type)).toContain("app.state.updated")

    const todo = (await clay.listApps()).find((app) => app.id === "todo-test")
    expect(Array.isArray(todo?.state.tasks)).toBe(true)
    expect((todo?.state.tasks as Array<{ title: string }>).some((task) => task.title === "Order ghewar")).toBe(true)
  })
})
