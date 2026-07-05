import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Activity, AppWindow, Bot, Boxes, CheckCircle2, CircleDot, ClipboardList, Command, DatabaseZap, Gauge, KeyRound, Layers3, Loader2, Play, Plus, ShieldCheck, TerminalSquare } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { api, type AgentProfile, type AgentRun, type CapabilityDescriptor, type ClayTask, type HeadlessApp, type HeadlessAppDraft, type TraceEvent } from "../api"

const nav = [
  { label: "Dashboard", icon: Layers3 },
  { label: "Apps", icon: AppWindow },
  { label: "Tasks", icon: ClipboardList },
  { label: "Agents", icon: Bot },
  { label: "Capabilities", icon: Boxes },
  { label: "Runs", icon: Activity },
  { label: "Observability", icon: Gauge }
] as const

type Page = (typeof nav)[number]["label"]

export function App() {
  const queryClient = useQueryClient()
  const [message, setMessage] = useState("Inspect the support inbox and summarize what needs attention.")
  const [selectedApp, setSelectedApp] = useState("support-inbox")
  const [selectedAgent, setSelectedAgent] = useState("generic-agent")
  const [createAppOpen, setCreateAppOpen] = useState(false)
  const [page, setPage] = useState<Page>("Dashboard")

  const config = useQuery({ queryKey: ["config"], queryFn: api.config })
  const apps = useQuery({ queryKey: ["apps"], queryFn: api.apps })
  const agents = useQuery({ queryKey: ["agents"], queryFn: api.agents })
  const capabilities = useQuery({ queryKey: ["capabilities"], queryFn: api.capabilities })
  const tasks = useQuery({ queryKey: ["tasks"], queryFn: api.tasks, refetchInterval: 3000 })
  const runs = useQuery({ queryKey: ["runs"], queryFn: api.runs, refetchInterval: 3000 })
  const audit = useQuery({ queryKey: ["audit"], queryFn: api.audit, refetchInterval: 3000 })
  const traces = useQuery({ queryKey: ["traces"], queryFn: api.traces, refetchInterval: 3000 })

  const interact = useMutation({
    mutationFn: api.interact,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["apps"] }),
        queryClient.invalidateQueries({ queryKey: ["runs"] }),
        queryClient.invalidateQueries({ queryKey: ["audit"] })
      ])
    }
  })

  const createApp = useMutation({
    mutationFn: api.createApp,
    onSuccess: async (response) => {
      setSelectedApp(response.data.id)
      setCreateAppOpen(false)
      queryClient.setQueryData<{ data: HeadlessApp[] }>(["apps"], (current) => {
        const existing = current?.data ?? []
        const withoutDuplicate = existing.filter((app) => app.id !== response.data.id)
        return { data: [...withoutDuplicate, response.data] }
      })
      await queryClient.invalidateQueries({ queryKey: ["apps"] })
    }
  })

  const generateAppDraft = useMutation({ mutationFn: api.generateAppDraft })

  const updateApp = useMutation({
    mutationFn: ({ appId, patch }: { appId: string; patch: Partial<Omit<HeadlessApp, "id" | "version">> }) =>
      api.updateApp(appId, patch),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["apps"] })
    }
  })

  const updateAgent = useMutation({
    mutationFn: ({ agentId, patch }: { agentId: string; patch: Partial<Omit<AgentProfile, "id">> }) =>
      api.updateAgent(agentId, patch),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["agents"] })
    }
  })

  const createTask = useMutation({
    mutationFn: api.createTask,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["tasks"] })
    }
  })

  const runTask = useMutation({
    mutationFn: api.runTask,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["apps"] }),
        queryClient.invalidateQueries({ queryKey: ["tasks"] }),
        queryClient.invalidateQueries({ queryKey: ["runs"] }),
        queryClient.invalidateQueries({ queryKey: ["audit"] })
      ])
    }
  })

  const latestRun = runs.data?.data[0]
  const appList = apps.data?.data ?? []
  const agentList = agents.data?.data ?? []
  const capabilityList = capabilities.data?.data ?? []
  const azureConfigured = config.data?.azureOpenAI.configured ?? false

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">C</div>
          <div>
            <strong>ClayOS</strong>
            <span>Intelligent app OS</span>
          </div>
        </div>
        <div className="command-pill">
          <Command size={15} />
          <span>Search or run command</span>
          <kbd>⌘K</kbd>
        </div>
        <nav>
          {nav.map((item) => (
            <button className={page === item.label ? "nav-item active" : "nav-item"} key={item.label} onClick={() => setPage(item.label)}>
              <item.icon size={17} />
              {item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-card">
          <ShieldCheck size={18} />
          <strong>Local POC</strong>
          <span>Single tenant, in-memory services, mock model fallback.</span>
        </div>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <p className="eyebrow">Operating system for intelligent applications</p>
            <h1>ClayOS Control Plane</h1>
          </div>
          <div className={azureConfigured ? "status ready" : "status warning"}>
            <CircleDot size={14} />
            {azureConfigured ? "Azure OpenAI ready" : "Mock model active"}
          </div>
        </header>

        {page === "Dashboard" && (
          <DashboardPage
            appList={appList}
            agentList={agentList}
            capabilityList={capabilityList}
            latestRun={latestRun}
            taskCount={tasks.data?.data.length ?? 0}
            runCount={runs.data?.data.length ?? 0}
            selectedApp={selectedApp}
            selectedAgent={selectedAgent}
            message={message}
            isRunning={interact.isPending}
            onAppChange={setSelectedApp}
            onAgentChange={setSelectedAgent}
            onMessageChange={setMessage}
            onRun={() => interact.mutate({ appId: selectedApp, agentId: selectedAgent, message })}
          />
        )}

        {page === "Apps" && (
          <AppsPage
            apps={appList}
            capabilities={capabilityList}
            agents={agentList}
            createOpen={createAppOpen}
            isCreating={createApp.isPending}
            isGeneratingDraft={generateAppDraft.isPending}
            createError={createApp.error instanceof Error ? createApp.error.message : null}
            draftError={generateAppDraft.error instanceof Error ? generateAppDraft.error.message : null}
            isUpdating={updateApp.isPending}
            onToggleCreate={() => setCreateAppOpen((value) => !value)}
            onGenerateDraft={(input) => generateAppDraft.mutateAsync(input)}
            onCreate={(input) => createApp.mutate(input)}
            onUpdate={(appId, patch) => updateApp.mutate({ appId, patch })}
          />
        )}

        {page === "Tasks" && (
          <TasksPage
            tasks={tasks.data?.data ?? []}
            apps={appList}
            agents={agentList}
            isCreating={createTask.isPending}
            isRunning={runTask.isPending}
            onCreate={(input) => createTask.mutate(input)}
            onRun={(taskId) => runTask.mutate(taskId)}
          />
        )}

        {page === "Agents" && (
          <AgentsPage
            agents={agentList}
            isUpdating={updateAgent.isPending}
            onUpdate={(agentId, patch) => updateAgent.mutate({ agentId, patch })}
          />
        )}
        {page === "Capabilities" && <CapabilitiesPage capabilities={capabilityList} />}
        {page === "Runs" && <RunsPage runs={runs.data?.data ?? []} audit={audit.data?.data ?? []} />}
        {page === "Observability" && <ObservabilityPage traces={traces.data?.data ?? []} />}
      </section>
    </main>
  )
}

function ObservabilityPage({ traces }: { traces: TraceEvent[] }) {
  const slowest = [...traces].sort((a, b) => b.durationMs - a.durationMs).slice(0, 10)
  const requestCount = traces.filter((trace) => trace.kind === "request").length
  const methodCount = traces.filter((trace) => trace.kind !== "request").length
  const errorCount = traces.filter((trace) => trace.status === "error").length

  return (
    <section className="page-stack">
      <SectionTitle title="Observability" subtitle="Request, runtime, and method traces with durations for POC performance debugging." />
      <section className="metrics-grid obs-metrics">
        <Metric icon={Activity} label="Trace events" value={traces.length} />
        <Metric icon={Command} label="Requests" value={requestCount} />
        <Metric icon={Gauge} label="Methods" value={methodCount} />
        <Metric icon={ShieldCheck} label="Errors" value={errorCount} />
      </section>
      <div className="main-grid lower">
        <div className="stack">
          <SectionTitle title="Latest Traces" subtitle="Most recent request and runtime method calls." />
          <TraceTable traces={traces.slice(0, 30)} />
        </div>
        <div className="stack">
          <SectionTitle title="Slowest Calls" subtitle="Highest duration traces for quick performance review." />
          <TraceTable traces={slowest} />
        </div>
      </div>
    </section>
  )
}

function TraceTable({ traces }: { traces: TraceEvent[] }) {
  return (
    <div className="table-card">
      {traces.map((trace) => (
        <div className="trace-row" key={trace.id}>
          <div>
            <strong>{trace.name}</strong>
            <span>{trace.kind} · {trace.traceId}{trace.runId ? ` · run ${trace.runId}` : ""}</span>
            {trace.error && <small>{trace.error}</small>}
          </div>
          <span className={trace.status === "ok" ? "pill ready" : "pill warning"}>{trace.status}</span>
          <span className="duration">{trace.durationMs}ms</span>
        </div>
      ))}
      {traces.length === 0 && <p className="empty-state">No traces yet. Use the app to generate request and runtime traces.</p>}
    </div>
  )
}

function DashboardPage({
  appList,
  agentList,
  capabilityList,
  latestRun,
  taskCount,
  runCount,
  selectedApp,
  selectedAgent,
  message,
  isRunning,
  onAppChange,
  onAgentChange,
  onMessageChange,
  onRun
}: {
  appList: HeadlessApp[]
  agentList: AgentProfile[]
  capabilityList: CapabilityDescriptor[]
  latestRun?: AgentRun
  taskCount: number
  runCount: number
  selectedApp: string
  selectedAgent: string
  message: string
  isRunning: boolean
  onAppChange: (value: string) => void
  onAgentChange: (value: string) => void
  onMessageChange: (value: string) => void
  onRun: () => void
}) {
  return (
    <>
      <section className="hero-grid">
        <div className="panel hero-panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Interaction</p>
              <h2>Ask an agent to operate a headless app</h2>
            </div>
            <Play size={22} />
          </div>
          <div className="form-grid">
            <label>
              App
              <select value={selectedApp} onChange={(event) => onAppChange(event.target.value)}>
                {appList.map((app) => (
                  <option key={app.id} value={app.id}>{app.name}</option>
                ))}
              </select>
            </label>
            <label>
              Agent
              <select value={selectedAgent} onChange={(event) => onAgentChange(event.target.value)}>
                {agentList.map((agent) => (
                  <option key={agent.id} value={agent.id}>{agent.name}</option>
                ))}
              </select>
            </label>
          </div>
          <textarea value={message} onChange={(event) => onMessageChange(event.target.value)} />
          <button className="primary" disabled={isRunning} onClick={onRun}>
            {isRunning ? <Loader2 className="spin" size={16} /> : <Play size={16} />}
            Run agent
          </button>
        </div>
        <RunPanel run={latestRun} />
      </section>

      <section className="metrics-grid">
        <Metric icon={AppWindow} label="Headless apps" value={appList.length} />
        <Metric icon={ClipboardList} label="Tasks" value={taskCount} />
        <Metric icon={Bot} label="Agent profiles" value={agentList.length} />
        <Metric icon={Boxes} label="Capabilities" value={capabilityList.length} />
        <Metric icon={Activity} label="Runs" value={runCount} />
      </section>
    </>
  )
}

function AppsPage({
  apps,
  capabilities,
  agents,
  createOpen,
  isCreating,
  isGeneratingDraft,
  createError,
  draftError,
  isUpdating,
  onToggleCreate,
  onGenerateDraft,
  onCreate,
  onUpdate
}: {
  apps: HeadlessApp[]
  capabilities: CapabilityDescriptor[]
  agents: AgentProfile[]
  createOpen: boolean
  isCreating: boolean
  isGeneratingDraft: boolean
  createError: string | null
  draftError: string | null
  isUpdating: boolean
  onToggleCreate: () => void
  onGenerateDraft: (input: { requirement: string; feedback?: string }) => Promise<{ data: HeadlessAppDraft }>
  onCreate: Parameters<typeof CreateAppForm>[0]["onCreate"]
  onUpdate: (appId: string, patch: Partial<Omit<HeadlessApp, "id" | "version">>) => void
}) {
  const [openedAppId, setOpenedAppId] = useState<string | null>(null)
  const openedApp = apps.find((app) => app.id === openedAppId)

  if (openedApp) {
    return (
      <AppDetailPage
        app={openedApp}
        capabilities={capabilities}
        agents={agents}
        isUpdating={isUpdating}
        onBack={() => setOpenedAppId(null)}
        onUpdate={(patch) => onUpdate(openedApp.id, patch)}
      />
    )
  }

  return (
    <section className="page-stack">
      <div className="page-header">
        <SectionTitle title="Headless Apps" subtitle="Create and edit app manifests, state, permissions, and capability bindings." />
        <button className="primary" onClick={onToggleCreate}>
          <Plus size={16} />
          {createOpen ? "Close creator" : "Create App"}
        </button>
      </div>
      {createOpen && (
        <CreateAppForm
          capabilities={capabilities}
          agents={agents}
          isPending={isCreating}
          isGeneratingDraft={isGeneratingDraft}
          error={createError}
          draftError={draftError}
          onGenerateDraft={onGenerateDraft}
          onCreate={onCreate}
        />
      )}
      <div className="cards-grid">
        {apps.map((app) => (
          <AppCard
            key={app.id}
            app={app}
            capabilities={capabilities}
            agents={agents}
            isUpdating={isUpdating}
            onOpen={() => setOpenedAppId(app.id)}
            onUpdate={(patch) => onUpdate(app.id, patch)}
          />
        ))}
      </div>
    </section>
  )
}

function AppDetailPage({
  app,
  capabilities,
  agents,
  isUpdating,
  onBack,
  onUpdate
}: {
  app: HeadlessApp
  capabilities: CapabilityDescriptor[]
  agents: AgentProfile[]
  isUpdating: boolean
  onBack: () => void
  onUpdate: (patch: Partial<Omit<HeadlessApp, "id" | "version">>) => void
}) {
  const bound = capabilities.filter((capability) => app.capabilities.includes(capability.id))

  return (
    <section className="page-stack">
      <div className="page-header">
        <div>
          <button className="ghost" onClick={onBack}>Back to apps</button>
          <div className="app-detail-heading">
            <p className="eyebrow">Headless App</p>
            <h2>{app.name}</h2>
            <p>{app.description}</p>
          </div>
        </div>
        <span className="version">v{app.version}</span>
      </div>

      <section className="app-detail-grid">
        <div className="panel data-panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">App Data</p>
              <h2>Data Explorer</h2>
            </div>
            <DatabaseZap size={22} />
          </div>
          <AppDataExplorer app={app} onUpdate={onUpdate} />
          <details className="raw-json-block">
            <summary>Raw State JSON</summary>
            <pre className="large-json">{JSON.stringify(app.state, null, 2)}</pre>
          </details>
        </div>

        <div className="stack">
          <div className="card">
            <div className="card-title">
              <Boxes size={18} />
              <div>
                <h3>Bound Capabilities</h3>
                <p>Capabilities this app can use at runtime.</p>
              </div>
            </div>
            <div className="chips">
              {bound.map((capability) => <span key={capability.id}>{capability.name}</span>)}
            </div>
          </div>

          <div className="card">
            <div className="card-title">
              <ShieldCheck size={18} />
              <div>
                <h3>Allowed Agents</h3>
                <p>Agents allowed to operate this app.</p>
              </div>
            </div>
            <div className="chips">
              {app.allowedAgents.map((agentId) => <span key={agentId}>{agents.find((agent) => agent.id === agentId)?.name ?? agentId}</span>)}
            </div>
          </div>

          <AppCard app={app} capabilities={capabilities} agents={agents} isUpdating={isUpdating} onUpdate={onUpdate} compact />
        </div>
      </section>
    </section>
  )
}

function AppDataExplorer({
  app,
  onUpdate
}: {
  app: HeadlessApp
  onUpdate: (patch: Partial<Omit<HeadlessApp, "id" | "version">>) => void
}) {
  const collections = Object.entries(app.state).filter(([, value]) => Array.isArray(value)) as Array<[string, Array<Record<string, unknown>>]>
  const scalarEntries = Object.entries(app.state).filter(([, value]) => !Array.isArray(value))
  const [selectedCollection, setSelectedCollection] = useState(collections[0]?.[0] ?? "")
  const [newRecordJson, setNewRecordJson] = useState('{\n  "id": "NEW-1",\n  "title": "New record"\n}')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!selectedCollection && collections[0]) setSelectedCollection(collections[0][0])
  }, [collections, selectedCollection])

  const selectedRecords = collections.find(([name]) => name === selectedCollection)?.[1] ?? []

  const addRecord = () => {
    setError(null)
    if (!selectedCollection) {
      setError("No collection selected")
      return
    }
    try {
      const record = JSON.parse(newRecordJson) as Record<string, unknown>
      const current = Array.isArray(app.state[selectedCollection]) ? (app.state[selectedCollection] as unknown[]) : []
      onUpdate({ state: { ...app.state, [selectedCollection]: [...current, record] } })
    } catch (parseError) {
      setError(parseError instanceof Error ? parseError.message : "Invalid record JSON")
    }
  }

  if (collections.length === 0 && scalarEntries.length === 0) {
    return <p className="empty-state">This app does not have data yet. Edit the app and add state JSON.</p>
  }

  return (
    <div className="data-explorer">
      {collections.length > 0 && (
        <>
          <div className="collection-tabs">
            {collections.map(([name, records]) => (
              <button
                key={name}
                className={selectedCollection === name ? "collection-tab active" : "collection-tab"}
                onClick={() => setSelectedCollection(name)}
              >
                {name} <span>{records.length}</span>
              </button>
            ))}
          </div>

          <div className="records-grid">
            {selectedRecords.map((record, index) => (
              <div className="record-card" key={`${selectedCollection}-${index}`}>
                <div className="record-title">
                  <strong>{String(record.id ?? record.title ?? record.name ?? `${selectedCollection} #${index + 1}`)}</strong>
                  <span>#{index + 1}</span>
                </div>
                <div className="record-fields">
                  {Object.entries(record).map(([key, value]) => (
                    <div key={key}>
                      <span>{key}</span>
                      <strong>{typeof value === "object" ? JSON.stringify(value) : String(value)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="add-record-box">
            <h3>Add data to {selectedCollection}</h3>
            <textarea value={newRecordJson} onChange={(event) => setNewRecordJson(event.target.value)} />
            {error && <div className="form-error">{error}</div>}
            <button className="secondary" onClick={addRecord}>Add record</button>
          </div>
        </>
      )}

      {scalarEntries.length > 0 && (
        <div className="scalar-data">
          <h3>Other state values</h3>
          {scalarEntries.map(([key, value]) => (
            <div key={key}>
              <span>{key}</span>
              <strong>{typeof value === "object" ? JSON.stringify(value) : String(value)}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function TasksPage({
  tasks,
  apps,
  agents,
  isCreating,
  isRunning,
  onCreate,
  onRun
}: {
  tasks: ClayTask[]
  apps: HeadlessApp[]
  agents: AgentProfile[]
  isCreating: boolean
  isRunning: boolean
  onCreate: (input: { id: string; title: string; description: string; appId: string; agentId: string }) => void
  onRun: (taskId: string) => void
}) {
  const [title, setTitle] = useState("Summarize support inbox")
  const [description, setDescription] = useState("Inspect the selected headless app and explain what needs attention.")
  const [appId, setAppId] = useState(apps[0]?.id ?? "")
  const [agentId, setAgentId] = useState(agents[0]?.id ?? "")

  useEffect(() => {
    if (!appId && apps[0]) setAppId(apps[0].id)
  }, [appId, apps])

  useEffect(() => {
    if (!agentId && agents[0]) setAgentId(agents[0].id)
  }, [agentId, agents])

  const create = () => {
    const id = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `task-${Date.now()}`
    onCreate({ id, title, description, appId, agentId })
  }

  return (
    <section className="page-stack">
      <div className="page-header">
        <SectionTitle title="Tasks" subtitle="Create work items and run them through a selected app and agent." />
      </div>
      <div className="panel">
        <div className="form-grid">
          <label>
            App
            <select value={appId} onChange={(event) => setAppId(event.target.value)}>
              {apps.map((app) => <option key={app.id} value={app.id}>{app.name}</option>)}
            </select>
          </label>
          <label>
            Agent
            <select value={agentId} onChange={(event) => setAgentId(event.target.value)}>
              {agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name}</option>)}
            </select>
          </label>
        </div>
        <div className="create-box inline-create">
          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Task title" />
          <textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Task description" />
          <button className="secondary" disabled={isCreating || !appId || !agentId} onClick={create}>
            {isCreating ? "Creating..." : "Create task"}
          </button>
        </div>
      </div>
      <div className="table-card">
        {tasks.map((task) => (
          <div className="task-row" key={task.id}>
            <div>
              <strong>{task.title}</strong>
              <span>{task.description}</span>
              <small>{task.appId} · {task.agentId}{task.runId ? ` · run ${task.runId}` : ""}</small>
            </div>
            <span className={task.status === "completed" ? "pill ready" : "pill warning"}>{task.status}</span>
            <button className="ghost" disabled={isRunning || task.status === "running"} onClick={() => onRun(task.id)}>
              Run task
            </button>
          </div>
        ))}
        {tasks.length === 0 && <p className="empty-state">No tasks yet. Create one above.</p>}
      </div>
    </section>
  )
}

function AgentsPage({
  agents,
  isUpdating,
  onUpdate
}: {
  agents: AgentProfile[]
  isUpdating: boolean
  onUpdate: (agentId: string, patch: Partial<Omit<AgentProfile, "id">>) => void
}) {
  return (
    <section className="page-stack">
      <SectionTitle title="Agents" subtitle="Agent profiles define skills, instructions, and maximum allowed capabilities." />
      <div className="cards-grid">
        {agents.map((agent) => (
          <AgentCard key={agent.id} agent={agent} isUpdating={isUpdating} onUpdate={(patch) => onUpdate(agent.id, patch)} />
        ))}
      </div>
    </section>
  )
}

function CapabilitiesPage({ capabilities }: { capabilities: CapabilityDescriptor[] }) {
  return (
    <section className="page-stack">
      <SectionTitle title="Capability Registry" subtitle="Runtime discovers capabilities instead of hardcoding tools, memory, and models." />
      <CapabilityTable capabilities={capabilities} />
    </section>
  )
}

function RunsPage({ runs, audit }: { runs: AgentRun[]; audit: Array<{ id: string; message: string; createdAt: string }> }) {
  return (
    <section className="main-grid lower">
      <div className="stack">
        <SectionTitle title="Runs" subtitle="Each run records plan, capability execution, model response, and final status." />
        {runs.map((run) => <RunPanel key={run.id} run={run} />)}
        {runs.length === 0 && <p className="muted">No runs yet. Go to Dashboard and run an agent.</p>}
      </div>
      <div className="stack">
        <SectionTitle title="Activity" subtitle="Every meaningful action becomes an auditable event." />
        <div className="activity-feed">
          {audit.map((event) => (
            <div className="activity-row" key={event.id}>
              <CheckCircle2 size={16} />
              <div>
                <strong>{event.message}</strong>
                <span>{new Date(event.createdAt).toLocaleTimeString()}</span>
              </div>
            </div>
          ))}
          {audit.length === 0 && <p className="muted">No audit events yet. Run the agent to create one.</p>}
        </div>
      </div>
    </section>
  )
}

function Metric({ icon: Icon, label, value }: { icon: typeof AppWindow; label: string; value: number }) {
  return (
    <div className="metric">
      <Icon size={18} />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function SectionTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      <p>{subtitle}</p>
    </div>
  )
}

function RunPanel({ run }: { run?: AgentRun }) {
  return (
    <div className="panel run-panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Runtime</p>
          <h2>Latest run</h2>
        </div>
        <TerminalSquare size={22} />
      </div>
      {!run ? (
        <p className="muted">No runs yet. Start an interaction to see the Planner and Executor timeline.</p>
      ) : (
        <>
          <div className={`run-status ${run.status}`}>{run.status}</div>
          <p className="run-prompt">{run.prompt}</p>
          {run.output && <div className="output">{run.output}</div>}
          <div className="timeline">
            {run.events.map((event) => (
              <div className={`timeline-row ${event.type === "capability.executed" ? "capability-event" : ""}`} key={event.id}>
                <div className="dot" />
                <div>
                  <strong>{event.type}</strong>
                  <span>{event.message}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function CreateAppForm({
  capabilities,
  agents,
  isPending,
  isGeneratingDraft,
  error,
  draftError,
  onGenerateDraft,
  onCreate
}: {
  capabilities: CapabilityDescriptor[]
  agents: AgentProfile[]
  isPending: boolean
  isGeneratingDraft: boolean
  error: string | null
  draftError: string | null
  onGenerateDraft: (input: { requirement: string; feedback?: string }) => Promise<{ data: HeadlessAppDraft }>
  onCreate: (input: {
    id: string
    name: string
    description: string
    capabilities: string[]
    allowedAgents: string[]
    state: Record<string, unknown>
  }) => void
}) {
  const [requirement, setRequirement] = useState("Create a customer success app for tracking accounts and health status.")
  const [feedback, setFeedback] = useState("")
  const [draft, setDraft] = useState<HeadlessAppDraft | null>(null)
  const [draftJson, setDraftJson] = useState("")
  const [localError, setLocalError] = useState<string | null>(null)

  const generate = async () => {
    setLocalError(null)
    const response = await onGenerateDraft({ requirement, feedback: feedback || undefined })
    setDraft(response.data)
    setDraftJson(JSON.stringify(response.data, null, 2))
  }

  const create = () => {
    setLocalError(null)
    let parsedDraft: HeadlessAppDraft
    try {
      parsedDraft = JSON.parse(draftJson) as HeadlessAppDraft
    } catch (parseError) {
      setLocalError(parseError instanceof Error ? parseError.message : "Invalid draft JSON")
      return
    }
    if (!parsedDraft.id || !parsedDraft.name || !parsedDraft.description) {
      setLocalError("Draft JSON must include id, name, and description")
      return
    }
    onCreate({
      id: parsedDraft.id,
      name: parsedDraft.name,
      description: parsedDraft.description,
      capabilities: parsedDraft.capabilities?.length
        ? parsedDraft.capabilities
        : capabilities.filter((capability) => capability.status === "ready").map((capability) => capability.id),
      allowedAgents: parsedDraft.allowedAgents?.length ? parsedDraft.allowedAgents : agents.map((agent) => agent.id),
      state: parsedDraft.state ?? {}
    })
  }

  return (
    <div className="create-box">
      <label>
        Describe app requirement
        <textarea value={requirement} onChange={(event) => setRequirement(event.target.value)} />
      </label>
      {draft && (
        <label>
          Feedback to modify draft
          <input value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder="Example: add opportunities and priority field" />
        </label>
      )}
      <button className="secondary" disabled={isGeneratingDraft || !requirement.trim()} onClick={generate}>
        {isGeneratingDraft ? "Generating draft..." : draft ? "Regenerate with feedback" : "Generate app JSON"}
      </button>
      {draft && (
        <>
          <div className="draft-notes">
            {draft.notes.map((note) => <span key={note}>{note}</span>)}
          </div>
          <label>
            Review or edit generated JSON
            <textarea value={draftJson} onChange={(event) => setDraftJson(event.target.value)} />
          </label>
          <button className="primary" disabled={isPending} onClick={create}>
            {isPending ? "Creating..." : "Approve and create app"}
          </button>
        </>
      )}
      {(localError || error || draftError) && <div className="form-error">{localError ?? error ?? draftError}</div>}
    </div>
  )
}

function AppCard({
  app,
  capabilities,
  agents,
  isUpdating,
  onOpen,
  compact,
  onUpdate
}: {
  app: HeadlessApp
  capabilities: CapabilityDescriptor[]
  agents: AgentProfile[]
  isUpdating: boolean
  onOpen?: () => void
  compact?: boolean
  onUpdate: (patch: Partial<Omit<HeadlessApp, "id" | "version">>) => void
}) {
  const bound = useMemo(() => capabilities.filter((capability) => app.capabilities.includes(capability.id)), [app, capabilities])
  const [editing, setEditing] = useState(false)
  const [description, setDescription] = useState(app.description)
  const [stateJson, setStateJson] = useState(JSON.stringify(app.state, null, 2))

  const save = () => {
    onUpdate({
      description,
      state: JSON.parse(stateJson) as Record<string, unknown>,
      capabilities: app.capabilities,
      allowedAgents: agents.map((agent) => agent.id)
    })
    setEditing(false)
  }

  return (
    <article className="card">
      <div className="card-title">
        <DatabaseZap size={18} />
        <div>
          <h3>{app.name}</h3>
          <p>{app.description}</p>
        </div>
        <span className="version">v{app.version}</span>
      </div>
      <div className="chips">
        {bound.map((capability) => <span key={capability.id}>{capability.name}</span>)}
      </div>
      {editing ? (
        <div className="edit-box">
          <input value={description} onChange={(event) => setDescription(event.target.value)} />
          <textarea value={stateJson} onChange={(event) => setStateJson(event.target.value)} />
          <div className="row-actions">
            <button className="secondary" disabled={isUpdating} onClick={save}>Save app</button>
            <button className="ghost" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <>
          {!compact && <pre>{JSON.stringify(app.state, null, 2)}</pre>}
          <div className="row-actions">
            {onOpen && <button className="primary" onClick={onOpen}>Open app</button>}
            <button className="ghost" onClick={() => setEditing(true)}>Edit app</button>
          </div>
        </>
      )}
    </article>
  )
}

function AgentCard({
  agent,
  isUpdating,
  onUpdate
}: {
  agent: AgentProfile
  isUpdating?: boolean
  onUpdate?: (patch: Partial<Omit<AgentProfile, "id">>) => void
}) {
  const [editing, setEditing] = useState(false)
  const [instructions, setInstructions] = useState(agent.instructions)
  const [skills, setSkills] = useState(agent.skills.join(", "))

  useEffect(() => {
    setInstructions(agent.instructions)
    setSkills(agent.skills.join(", "))
  }, [agent.instructions, agent.skills])

  const save = () => {
    onUpdate?.({ instructions, skills: skills.split(",").map((skill) => skill.trim()).filter(Boolean) })
    setEditing(false)
  }

  return (
    <article className="card">
      <div className="card-title">
        <Bot size={18} />
        <div>
          <h3>{agent.name}</h3>
          <p>{agent.instructions}</p>
        </div>
      </div>
      {editing ? (
        <div className="edit-box">
          <textarea value={instructions} onChange={(event) => setInstructions(event.target.value)} />
          <input value={skills} onChange={(event) => setSkills(event.target.value)} placeholder="skills, comma, separated" />
          <div className="row-actions">
            <button className="secondary" disabled={isUpdating} onClick={save}>Save agent</button>
            <button className="ghost" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <>
          <div className="chips">
            {agent.skills.map((skill) => <span key={skill}>{skill}</span>)}
          </div>
          <div className="policy">
            <KeyRound size={15} />
            Max steps {agent.modelPolicy.maxSteps} · ${agent.modelPolicy.maxCostUsd} budget
          </div>
          {onUpdate && <button className="ghost" onClick={() => setEditing(true)}>Edit agent</button>}
        </>
      )}
    </article>
  )
}

function CapabilityTable({ capabilities }: { capabilities: CapabilityDescriptor[] }) {
  return (
    <div className="table-card">
      {capabilities.map((capability) => (
        <div className="table-row" key={capability.id}>
          <div>
            <strong>{capability.name}</strong>
            <span>{capability.description}</span>
          </div>
          <span className="kind">{capability.kind}</span>
          <span className={capability.status === "ready" ? "pill ready" : "pill warning"}>{capability.status}</span>
        </div>
      ))}
    </div>
  )
}
