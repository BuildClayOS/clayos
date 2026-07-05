# Reference Analysis: Paperclip And OpenCode

These notes are local research for ClayOS POC planning. They are not intended to be pushed unless we later decide to keep them as permanent docs.

## Why These Projects Matter

Paperclip and OpenCode solve adjacent problems with mature implementation choices.

Paperclip is useful because it behaves like an agent work control plane: tasks, agents, runs, budgets, governance, heartbeats, audit logs, live UI, and plugin boundaries.

OpenCode is useful because it is a modern TypeScript/Effect + AI SDK product with strong provider abstractions, tool execution, permissions, session runtime, and package boundaries.

ClayOS should not copy either product. ClayOS is an operating system for intelligent applications. We should borrow proven patterns that support ClayOS concepts: Interaction, Runtime, Capability, App, Identity, and Platform.

## Paperclip: Useful Patterns

### Product Pattern

Paperclip feels like Linear for AI work. It is not primarily a chatbot. It is a control plane.

Useful ideas:

- Task/issue rows as the primary surface.
- Agents as workers assigned to work.
- Runs as auditable execution records.
- Activity feed as the source of truth for what happened.
- Budgets and governance visible in the UI.
- Live updates so agent work feels observable.
- Command palette as a fast action layer.

ClayOS POC should adopt this feel: a polished operating dashboard, not a plain chat app.

### Backend Pattern

Paperclip separates requested work from actual execution.

Useful concepts:

- Wakeup queue.
- Run lifecycle records.
- Run events.
- Task execution locks.
- Activity log.
- Cost events.
- WebSocket live updates.

ClayOS POC should implement a simpler version:

```text
Task -> Wakeup -> Run -> Run Events -> Activity Log -> Live UI
```

This maps cleanly to ClayOS Runtime.

### UI Pattern

Paperclip's UI patterns worth adopting:

- Persistent sidebar.
- Compact Linear-style rows.
- Detail pane/page for task or app execution.
- Timeline for run events.
- Live running indicators.
- Command palette.
- Design tokens with dark theme support.
- Radix-style primitives.
- React Query for data fetching.

For ClayOS POC, the primary UI should show:

- Apps.
- Agents.
- Runs.
- Capabilities.
- Activity.
- Settings/config status.

### Patterns To Avoid For MVP

- Full out-of-process plugin worker system.
- Multi-company auth complexity.
- Many runtime adapters.
- Advanced routines and pipelines.
- Large all-in-one runtime services.
- Too many settings screens.

## OpenCode: Useful Patterns

### TypeScript And Effect Pattern

OpenCode uses Effect heavily and cleanly in newer packages.

Useful ideas:

- Domain services as Effect services.
- Layer-based dependency injection.
- Typed tagged errors.
- Schema validation at IO and tool boundaries.
- Scoped registration for dynamic tools/capabilities.
- Deferred-based approval gates.
- Runtime context propagation.
- Separate portable data from executable handlers.

ClayOS POC should use direct Effect layers first, not OpenCode's full custom layer graph.

### AI SDK Pattern

OpenCode uses AI SDK as a provider/runtime boundary.

Useful ideas:

- Use `streamText` as the initial LLM runtime primitive.
- Normalize AI SDK stream events into ClayOS events.
- Keep provider SDKs behind model provider adapters.
- Use model/provider catalogue config, but start simple.
- Use Azure OpenAI first through `@ai-sdk/azure`.
- Use clear Azure config validation for `resourceName` or `baseURL`, `apiKey`, `apiVersion`, and `deployment`.

ClayOS should start with Azure OpenAI and a mock model provider. Other providers can be plugins later.

### Tool And Permission Pattern

OpenCode's tool and permission model is useful for ClayOS capabilities.

Useful ideas:

- Tool input/output schemas.
- Registry materialization before model calls.
- Stale or unknown tool calls rejected.
- Permission rules with `allow`, `ask`, and `deny`.
- Human approvals modeled explicitly.
- Tool output bounded before returning to model.
- Separate runtime context from prompt context.

ClayOS should adapt this as Capability execution policy.

### Patterns To Avoid For MVP

- Full provider catalogue lifecycle.
- Dynamic npm provider installation.
- Supporting many providers immediately.
- Full TUI/desktop complexity.
- MCP/LSP/PTY breadth in first POC.
- Custom LLM protocol runtime before AI SDK proves the product loop.
- Layer graph compiler before service count justifies it.

## Effect Documentation Takeaways

Current Effect docs emphasize:

- TypeScript 5.4+.
- Node, Deno, and Bun support.
- Use services to declare dependencies in the `Effect<A, E, R>` requirement channel.
- Use layers to construct services and avoid leaking construction dependencies into service interfaces.
- Service operations should usually return effects with `R = never`; implementation dependencies belong in the layer.
- Use test layers and fake services for isolated tests.
- Use `Schema` for type-safe decoding, encoded types, and boundary validation.

ClayOS POC should use:

- `Effect.gen` for orchestration.
- `Context.Tag` or `Effect.Service` for service definitions.
- `Layer.succeed` and `Layer.effect` for implementations.
- `Schema.Struct` and `Schema.decodeUnknown` for input validation.
- Typed errors for expected failures.

## Vercel AI SDK Documentation Takeaways

Current AI SDK docs show v7 as latest, while OpenCode currently uses AI SDK 6.

Useful v7 surfaces:

- `streamText` for streaming model output.
- `generateText` for non-streaming tests or internal operations.
- `tool` for tool definitions.
- `inputSchema` with Zod or JSON Schema.
- `stopWhen: isStepCount(n)` for multi-step tool loops.
- `onStepEnd` for usage and tool result capture.
- `onToolExecutionStart` and `onToolExecutionEnd` for telemetry.
- `toolApproval` for approval workflows.
- `runtimeContext` for server-side runtime values.
- `toolsContext` for tool-specific server values.
- `experimental_sandbox` as an interface for execution environments, not a security guarantee by itself.

Azure OpenAI provider notes:

- Package: `@ai-sdk/azure`.
- Use `createAzure` for custom config.
- `resourceName` creates `https://{resourceName}.openai.azure.com/openai/v1{path}`.
- `baseURL` can replace `resourceName`.
- `apiKey` is sent using the `api-key` header.
- `tokenProvider` supports Microsoft Entra ID.
- `apiVersion` defaults to `v1`.
- Azure provider factory is called with deployment name: `azure("deployment-name")`.
- `azure.chat("deployment-name")` can force Chat Completions API.
- `useDeploymentBasedUrls` exists for legacy deployment URL format.

ClayOS POC should wrap this behind `ModelCatalogue` and `ModelProviderAdapter` rather than calling it directly from Runtime.

## What We Should Use In ClayOS POC

### Adopt Immediately

- Paperclip-like Linear-quality control UI.
- Task/run/activity surfaces instead of chatbot-first UI.
- Durable run events even if stored in memory initially.
- Effect services and layers.
- AI SDK `streamText` boundary.
- Azure OpenAI adapter behind Model Catalogue.
- Capability registry with fake and native capabilities.
- Agent profiles with limited capability scopes.
- Headless apps as schemas/manifests/data only.
- Network Sandbox placeholder-based credential injection model.
- Vitest tests from day one.

### Defer

- Full plugin marketplace.
- Out-of-process plugin workers.
- Enterprise auth integrations.
- Real database migrations.
- Many providers.
- Full browser/shell/filesystem sandboxing.
- Workflow engine replacement.
- Advanced budget engine.

## Recommended First POC Shape

The first POC should demonstrate ClayOS as an OS for intelligent apps.

It should include:

- A polished web UI.
- Headless app registry.
- Agent registry with generic and builder agents.
- Capability registry.
- Mock model provider by default.
- Azure OpenAI adapter ready behind env config.
- Runtime with Planner -> Executor flow.
- Run event timeline.
- Activity log.
- Tests for core services.

The first POC does not need real user-created app UI. Apps are headless manifests and data. Later each app can get a UI strategy.
