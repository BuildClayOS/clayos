export interface CapabilityDescriptor {
  id: string
  kind: string
  name: string
  description: string
  provider: string
  permissions: string[]
  runtimeRequirements: string[]
  status: "ready" | "missing-config" | "disabled"
}

export interface HeadlessApp {
  id: string
  name: string
  description: string
  version: number
  capabilities: string[]
  allowedAgents: string[]
  state: Record<string, unknown>
}

export interface HeadlessAppDraft extends Omit<HeadlessApp, "version"> {
  notes: string[]
}

export interface AgentProfile {
  id: string
  name: string
  mode: string
  instructions: string
  skills: string[]
  allowedApps: string[]
  allowedCapabilities: string[]
  modelPolicy: { preferredModel: string; maxSteps: number; maxCostUsd: number }
}

export interface RunEvent {
  id: string
  type: string
  message: string
  createdAt: string
  data?: Record<string, unknown>
}

export interface AgentRun {
  id: string
  appId: string
  agentId: string
  prompt: string
  status: string
  output?: string
  events: RunEvent[]
  createdAt: string
  updatedAt: string
}

export interface ClayTask {
  id: string
  title: string
  description: string
  appId: string
  agentId: string
  status: "open" | "running" | "completed" | "failed"
  runId?: string
  createdAt: string
  updatedAt: string
}

export interface AuditEvent {
  id: string
  message: string
  createdAt: string
  data?: Record<string, unknown>
}

export interface TraceEvent {
  id: string
  traceId: string
  parentId?: string
  name: string
  kind: "request" | "method" | "runtime" | "capability"
  status: "ok" | "error"
  durationMs: number
  taskId?: string
  runId?: string
  appId?: string
  agentId?: string
  metadata?: Record<string, unknown>
  error?: string
  createdAt: string
}

export interface ConfigStatus {
  azureOpenAI: {
    configured: boolean
    hasResourceName: boolean
    model: string | null
    apiVersion: string
  }
}

const get = async <T>(path: string): Promise<T> => {
  const response = await fetch(path)
  if (!response.ok) throw new Error(`Request failed: ${path}`)
  return (await response.json()) as T
}

export const api = {
  config: () => get<ConfigStatus>("/api/config"),
  apps: () => get<{ data: HeadlessApp[] }>("/api/apps"),
  generateAppDraft: async (input: { requirement: string; feedback?: string }) => {
    const response = await fetch("/api/builder/app-draft", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input)
    })
    if (!response.ok) throw new Error("Generate app draft failed")
    return (await response.json()) as { data: HeadlessAppDraft }
  },
  createApp: async (input: {
    id: string
    name: string
    description: string
    capabilities: string[]
    allowedAgents: string[]
    state: Record<string, unknown>
  }) => {
    const response = await fetch("/api/apps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input)
    })
    if (!response.ok) throw new Error("Create app failed")
    return (await response.json()) as { data: HeadlessApp }
  },
  updateApp: async (appId: string, patch: Partial<Omit<HeadlessApp, "id" | "version">>) => {
    const response = await fetch(`/api/apps/${appId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch)
    })
    if (!response.ok) throw new Error("Update app failed")
    return (await response.json()) as { data: HeadlessApp }
  },
  agents: () => get<{ data: AgentProfile[] }>("/api/agents"),
  updateAgent: async (agentId: string, patch: Partial<Omit<AgentProfile, "id">>) => {
    const response = await fetch(`/api/agents/${agentId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch)
    })
    if (!response.ok) throw new Error("Update agent failed")
    return (await response.json()) as { data: AgentProfile }
  },
  capabilities: () => get<{ data: CapabilityDescriptor[] }>("/api/capabilities"),
  runs: () => get<{ data: AgentRun[] }>("/api/runs"),
  tasks: () => get<{ data: ClayTask[] }>("/api/tasks"),
  createTask: async (input: { id: string; title: string; description: string; appId: string; agentId: string }) => {
    const response = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input)
    })
    if (!response.ok) throw new Error("Create task failed")
    return (await response.json()) as { data: ClayTask }
  },
  runTask: async (taskId: string) => {
    const response = await fetch(`/api/tasks/${taskId}/run`, { method: "POST" })
    if (!response.ok) throw new Error("Run task failed")
    return (await response.json()) as { data: ClayTask }
  },
  audit: () => get<{ data: AuditEvent[] }>("/api/audit"),
  traces: () => get<{ data: TraceEvent[] }>("/api/traces"),
  interact: async (input: { appId: string; agentId: string; message: string }) => {
    const response = await fetch("/api/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input)
    })
    if (!response.ok) throw new Error("Interaction failed")
    return (await response.json()) as { data: AgentRun }
  }
}
