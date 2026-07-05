# ClayOS First POC Recommendation

These notes convert the reference research into a concrete POC direction.

## POC Goal

Build a working ClayOS control plane that proves this sentence:

```text
ClayOS is an Operating System for intelligent applications where everything is a capability that can be plugged in, replaced, shared, and composed.
```

The POC should feel like a polished operating dashboard, not a chatbot wrapper.

## Scope

### Interaction

- Web UI.
- HTTP API.
- Local-only single workspace.
- No Telegram/Slack/webhook yet, but `ChannelAdapter` contract should exist.

### Runtime

- Agent registry.
- Generic agent.
- Builder agent placeholder.
- Planner produces simple plans.
- Executor executes approved plan steps.
- Context Builder loads app, agent, and capability context.
- Run lifecycle: queued, running, completed, failed, cancelled.

### Capability

- Capability registry.
- Model capability.
- Memory capability.
- Tool capability.
- Mock model provider by default.
- Azure OpenAI provider behind env config.
- Native test tools.

### App

- Headless app manifests only.
- App state as JSON data.
- App capability bindings.
- No per-app UI yet.

### Identity

- Single local user/tenant.
- In-memory authorizer.
- Agent profile permission limits.
- Simple grants.
- Audit events.

### Platform

- In-memory repositories for POC.
- Network Sandbox contract and fake implementation.
- Credential Broker contract and fake implementation.
- Event bus.
- Observability panel in UI.

## Recommended Stack

- TypeScript.
- pnpm workspace.
- React + Vite for web UI.
- Hono for HTTP API.
- Effect for core services and runtime orchestration.
- Vercel AI SDK v7.
- `@ai-sdk/azure` for Azure OpenAI adapter.
- Tailwind CSS.
- Radix UI primitives.
- TanStack Query.
- Vitest.
- Playwright later, after core POC works.

## Initial Package Layout

```text
apps/
  api/
  web/
packages/
  contracts/
  core/
  plugins/
  testing/
```

For speed, we can start with fewer packages and still preserve boundaries:

```text
src/
  api/
  web/
  core/
  contracts/
  testing/
```

But because ClayOS is intended to be modular, a workspace layout is better from day one.

## Core Services For POC

- `ConfigService`.
- `AgentRegistry`.
- `AppRegistry`.
- `CapabilityRegistry`.
- `ContextBuilder`.
- `Planner`.
- `Executor`.
- `ModelCatalogue`.
- `MemoryManager`.
- `ToolsManager`.
- `CredentialBroker`.
- `NetworkSandbox`.
- `AuditLog`.
- `RunStore`.
- `EventBus`.

Each service should have:

- Contract/interface.
- Effect service tag.
- In-memory implementation.
- Test implementation or fake where needed.
- Unit tests.

## UI Screens

### Dashboard

Shows:

- Active runs.
- Apps.
- Agents.
- Capabilities.
- Recent activity.
- Azure config status.

### Apps

Shows headless app manifests.

Each app displays:

- Name.
- Description.
- Bound capabilities.
- State preview.
- Permissions.
- Versions placeholder.

### Agents

Shows agent profiles.

Each agent displays:

- Instructions summary.
- Skills.
- Allowed apps.
- Allowed capabilities.
- Model policy.
- Recent runs.

### Runs

Shows execution runs.

Each run displays:

- Status.
- Plan.
- Steps.
- Capability calls.
- Model calls.
- Audit events.
- Final output.

### Capabilities

Shows capability registry.

Each capability displays:

- Type.
- Provider.
- Permissions.
- Runtime requirements.
- Test/live status.

## First End-To-End Demo

Demo flow:

1. User opens ClayOS dashboard.
2. User selects a headless app named `Support Inbox`.
3. User asks Generic Agent to inspect the app state.
4. Gateway creates an interaction.
5. Runtime builds context.
6. Planner creates a simple plan.
7. Executor invokes model capability.
8. Model capability uses mock provider by default.
9. Run events stream to UI.
10. Activity log shows what happened.

When Azure OpenAI env variables are configured:

1. Model Catalogue selects Azure provider.
2. Azure adapter calls AI SDK `streamText`.
3. Events still normalize to the same ClayOS run event model.

## Azure OpenAI Env Contract

```text
AZURE_OPENAI_API_KEY=
AZURE_OPENAI_RESOURCE_NAME=
AZURE_OPENAI_MODEL=
```

Rules:

- `AZURE_OPENAI_MODEL` is the Azure OpenAI deployment/model name passed to the Azure provider.
- The POC keeps API version internal and defaults it to `v1`.
- If resource name, API key, or model is missing, use mock provider and show UI warning.

## Tests Required For POC

- Agent registry returns generic and builder profiles.
- App registry returns headless app manifests.
- Capability registry resolves effective capabilities for an agent/app.
- Context Builder intersects agent profile and app capability bindings.
- Planner creates a deterministic plan.
- Executor records run steps.
- Mock model provider returns deterministic response.
- Azure provider validates required config without making network calls.
- Network Sandbox substitutes credential placeholders and redacts secrets.
- Audit log records interaction, plan, execution step, and completion.

## What Not To Build Yet

- Real app-specific UI.
- Real enterprise IAM providers.
- Real external tool providers.
- Real remote execution sandbox.
- Database migrations.
- Plugin marketplace.
- Multiple model provider UI.
- Complex workflow designer.

## Implementation Order

1. Create workspace and install dependencies.
2. Add contracts and core Effect services.
3. Add in-memory data and test fixtures.
4. Add API routes.
5. Add UI shell.
6. Add run creation and event timeline.
7. Add mock model provider.
8. Add Azure OpenAI provider behind config.
9. Add tests.
10. Polish UI.
