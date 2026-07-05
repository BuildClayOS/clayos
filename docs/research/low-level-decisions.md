# Low-Level POC Decisions

These decisions translate the high-level ClayOS architecture into the first working POC.

## What We Borrowed From Paperclip

Paperclip proves that AI work should be managed like a control plane, not a chat window.

Adopted for ClayOS POC:

- Linear-style dashboard shell.
- Agents as visible workers with profiles.
- Runs as first-class execution records.
- Run events as timeline/audit data.
- Activity feed for operator visibility.
- Headless app state inspected through controlled runtime flows.

Not adopted yet:

- Full DB-backed heartbeat queue.
- Out-of-process plugin workers.
- Full enterprise auth and multi-company model.
- Complex routines and budget engine.

Reason: the POC needs to prove the ClayOS operating model first. We keep interfaces stable so these can be added later.

## What We Borrowed From OpenCode

OpenCode proves that TypeScript + Effect + AI SDK can support serious agent/tool systems.

Adopted for ClayOS POC:

- Effect service tags and layers for dependency injection.
- Typed expected errors.
- AI SDK as the model-provider boundary.
- Azure OpenAI provider behind adapter-like `ModelCatalogue` logic.
- Tool/capability schema thinking, even though POC tools are simple.
- Permission-by-profile: agents only receive allowed capabilities.

Not adopted yet:

- Full provider catalog lifecycle.
- Dynamic provider package installation.
- MCP/PTY/TUI/desktop systems.
- OpenCode's custom layer graph compiler.
- Full permission prompt/Deferred UX.

Reason: those are mature-product concerns. ClayOS should start simpler but keep the same seams.

## Package Choices

| Problem | Package | Why |
| --- | --- | --- |
| Effect runtime and DI | `effect` | Interface-first services, layers, typed errors, test layers. |
| Model provider abstraction | `ai` | Vercel AI SDK gives one interface for model generation, streaming, tools, and Azure support. |
| Azure OpenAI | `@ai-sdk/azure` | First target provider for end-to-end testing. Supports resource/baseURL/API key/deployment config. |
| HTTP API | `hono` | Small, fast, typed-friendly API layer for the POC. Easier than heavy server frameworks. |
| Node server | `@hono/node-server` | Runs Hono locally without extra infrastructure. |
| Web UI | `react` + `vite` | Fast POC loop and easy to make a Linear-style UI. |
| UI data fetching | `@tanstack/react-query` | Paperclip-like query/cache/refetch pattern. Later can add websocket invalidation. |
| Icons | `lucide-react` | Lightweight, polished interface icons. |
| Tests | `vitest` | Fast TypeScript unit tests. |

## Current POC Runtime Flow

```text
Web UI
  -> Hono API
  -> Gateway-style interaction endpoint
  -> ClayRuntime Effect service
  -> AgentRegistry + AppRegistry + CapabilityRegistry
  -> Context Builder behavior inside runtime
  -> Planner
  -> Executor
  -> ModelCatalogue
  -> Mock provider or Azure OpenAI
  -> Run events + Audit log
  -> UI refresh
```

## Current Native Capabilities

- `model.mock`: deterministic local model for tests and offline demos.
- `model.azure-openai`: Azure OpenAI provider behind env config.
- `memory.local`: placeholder local memory capability.
- `tool.inspect-app`: reads headless app manifest/state.
- `tool.list-capabilities`: lists effective capabilities available to the run.
- `tool.summarize-state`: summarizes headless app state before model response.

## Why Apps Are Headless In POC

Apps currently own schema, state, permissions, and capability bindings only.

This keeps app execution clean and lets us validate the OS model first. Per-app UI can be designed later without changing app manifests or runtime contracts.

## Next Low-Level Additions

- Persist runs in SQLite or Postgres.
- Add websocket/SSE live events.
- Add real `ToolRegistry` service with Effect Schema input/output validation.
- Add approval flow for risky capabilities.
- Add real Network Sandbox outbound fetch with placeholder substitution.
- Add Azure OpenAI E2E test behind env guard.
