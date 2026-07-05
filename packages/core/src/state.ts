import type { AgentProfile, AgentRun, AuditEvent, CapabilityDescriptor, ClayTask, HeadlessApp, TraceEvent } from "./domain"

export interface ClayStorage {
  readonly saveApp: (app: HeadlessApp) => void
  readonly saveAgent: (agent: AgentProfile) => void
  readonly saveRun: (run: AgentRun) => void
  readonly saveTask: (task: ClayTask) => void
  readonly saveAudit: (event: AuditEvent) => void
  readonly saveTrace: (event: TraceEvent) => void
}

export interface ClayState {
  readonly apps: Map<string, HeadlessApp>
  readonly agents: Map<string, AgentProfile>
  readonly capabilities: Map<string, CapabilityDescriptor>
  readonly runs: Map<string, AgentRun>
  readonly tasks: Map<string, ClayTask>
  readonly auditEvents: AuditEvent[]
  readonly traceEvents: TraceEvent[]
  readonly secrets: Map<string, string>
  readonly storage?: ClayStorage
}

export const createInitialState = (overrides?: Partial<Pick<ClayState, "apps" | "agents" | "capabilities" | "runs" | "tasks" | "auditEvents" | "traceEvents" | "storage">>): ClayState => {
  const capabilities = new Map<string, CapabilityDescriptor>([
    [
      "model.mock",
      {
        id: "model.mock",
        kind: "model",
        name: "Mock Model",
        description: "Deterministic model provider for local development and tests.",
        provider: "native",
        permissions: ["model.use"],
        runtimeRequirements: [],
        status: "ready"
      }
    ],
    [
      "model.azure-openai",
      {
        id: "model.azure-openai",
        kind: "model",
        name: "Azure OpenAI",
        description: "Azure OpenAI provider through Vercel AI SDK.",
        provider: "azure-openai",
        permissions: ["model.use", "model.azure"],
        runtimeRequirements: ["AZURE_OPENAI_RESOURCE_NAME", "AZURE_OPENAI_API_KEY", "AZURE_OPENAI_MODEL"],
        status:
          process.env.AZURE_OPENAI_RESOURCE_NAME && process.env.AZURE_OPENAI_API_KEY && process.env.AZURE_OPENAI_MODEL
            ? "ready"
            : "missing-config"
      }
    ],
    [
      "memory.local",
      {
        id: "memory.local",
        kind: "memory",
        name: "Local Memory",
        description: "In-memory scoped memory for the POC.",
        provider: "native",
        permissions: ["memory.read", "memory.write"],
        runtimeRequirements: [],
        status: "ready"
      }
    ],
    [
      "tool.inspect-app",
      {
        id: "tool.inspect-app",
        kind: "tool",
        name: "Inspect App",
        description: "Reads headless app manifest and state.",
        provider: "native",
        permissions: ["app.read"],
        runtimeRequirements: [],
        status: "ready"
      }
    ],
    [
      "tool.list-capabilities",
      {
        id: "tool.list-capabilities",
        kind: "tool",
        name: "List Capabilities",
        description: "Lists effective capabilities available in the current app/agent context.",
        provider: "native",
        permissions: ["capability.read"],
        runtimeRequirements: [],
        status: "ready"
      }
    ],
    [
      "tool.summarize-state",
      {
        id: "tool.summarize-state",
        kind: "tool",
        name: "Summarize State",
        description: "Creates a deterministic summary of headless app state before model execution.",
        provider: "native",
        permissions: ["app.read"],
        runtimeRequirements: [],
        status: "ready"
      }
    ]
  ])

  const apps = new Map<string, HeadlessApp>([
    [
      "support-inbox",
      {
        id: "support-inbox",
        name: "Support Inbox",
        description: "Headless app for triaging support conversations.",
        version: 1,
        capabilities: [
          "model.mock",
          "model.azure-openai",
          "memory.local",
          "tool.inspect-app",
          "tool.list-capabilities",
          "tool.summarize-state"
        ],
        allowedAgents: ["generic-agent", "builder-agent"],
        state: {
          tickets: [
            { id: "SUP-101", priority: "high", subject: "Azure OpenAI key rotation" },
            { id: "SUP-102", priority: "medium", subject: "Workflow run failed" }
          ]
        }
      }
    ]
  ])

  const agents = new Map<string, AgentProfile>([
    [
      "generic-agent",
      {
        id: "generic-agent",
        name: "Generic Agent",
        mode: "generic",
        instructions: "Interact with headless ClayOS apps using only allowed capabilities.",
        skills: ["inspect-app", "summarize-state"],
        allowedApps: ["support-inbox"],
        allowedCapabilities: [
          "model.mock",
          "model.azure-openai",
          "memory.local",
          "tool.inspect-app",
          "tool.list-capabilities",
          "tool.summarize-state"
        ],
        modelPolicy: { preferredModel: "model.azure-openai", maxSteps: 3, maxCostUsd: 1 }
      }
    ],
    [
      "builder-agent",
      {
        id: "builder-agent",
        name: "Builder Agent",
        mode: "builder",
        instructions: "Create and evolve headless app manifests safely.",
        skills: ["create-app-manifest", "bind-capabilities"],
        allowedApps: ["support-inbox"],
        allowedCapabilities: ["model.mock", "model.azure-openai", "memory.local"],
        modelPolicy: { preferredModel: "model.azure-openai", maxSteps: 5, maxCostUsd: 2 }
      }
    ]
  ])

  return {
    apps: overrides?.apps ?? apps,
    agents: overrides?.agents ?? agents,
    capabilities: overrides?.capabilities ?? capabilities,
    runs: overrides?.runs ?? new Map(),
    tasks: overrides?.tasks ?? new Map(),
    auditEvents: overrides?.auditEvents ?? [],
    traceEvents: overrides?.traceEvents ?? [],
    secrets: new Map([["demo.api_key", "secret-demo-value"]]),
    storage: overrides?.storage
  }
}
