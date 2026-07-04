# ClayOS Architecture Plan

## Foundation

ClayOS is an Operating System for intelligent applications where everything is a capability that can be plugged in, replaced, shared, and composed.

ClayOS is not another AI agent framework and not an AI wrapper. ClayOS provides the operating layer for building, running, governing, observing, and evolving intelligent applications.

Every architectural decision should answer this question:

```text
How does this make ClayOS feel more like an operating system rather than an AI wrapper?
```

The answer should usually be one of these:

- It turns something into a capability that apps and agents can compose.
- It creates a stable contract between core logic and replaceable implementations.
- It improves isolation, permissions, observability, or lifecycle control.
- It lets enterprises bring their existing systems without changing ClayOS core.
- It improves developer experience for adding new capabilities quickly.

## Architecture Principles

- Everything starts from interfaces.
- Everything is replaceable.
- Everything is composable.
- Everything is observable.
- Everything is testable.
- Everything is a plugin.
- The MVP runs as a modular monolith.
- Future microservices are supported by boundaries, but not required today.
- Domain logic does not depend directly on vendor SDKs.
- Effect Layers wire implementations to contracts.
- DDD, Hexagonal Architecture, Clean Architecture, and Effect best practices guide package boundaries.

## What ClayOS Is

ClayOS has six core concepts.

1. Interaction.
2. Runtime.
3. Capability.
4. App.
5. Identity.
6. Platform.

Infrastructure services still exist, but documentation and code should explain them through these six concepts first.

```mermaid
flowchart TD
    ClayOS[ClayOS]
    ClayOS --> Interaction[Interaction]
    ClayOS --> Runtime[Runtime]
    ClayOS --> Capability[Capability]
    ClayOS --> App[App]
    ClayOS --> Identity[Identity]
    ClayOS --> Platform[Platform]

    Interaction --> Gateway[Gateway]
    Runtime --> Planner[Planner]
    Runtime --> Executor[Executor]
    Capability --> Registry[Capability Registry]
    App --> Apps[User Apps]
    Identity --> IAM[IAM / Policy / Audit]
    Platform --> ExecutionEnvironment[Execution Environment]
```

## 1. Interaction

Interaction is how users, systems, and events communicate with ClayOS.

Examples:

- Web UI.
- HTTP API.
- Telegram.
- Slack.
- Discord.
- CLI.
- Webhooks.
- Email.
- Mobile app.
- Embedded SDK.
- Enterprise internal portals.

Core components:

- `Gateway`.
- `ChannelAdapter`.
- `InteractionRequest`.
- `InteractionResponse`.

Responsibilities:

- Normalize every incoming message or event into a common `InteractionRequest`.
- Authenticate channel-specific requests through Identity.
- Resolve tenant, user, app, workflow, and agent context.
- Start or resume Runtime execution.
- Return responses through the same channel adapter.
- Support sync and async channels.
- Apply rate limits, abuse protection, and tenant-level policies.
- Emit interaction audit events.

Important rule:

```text
Channels are plugins. The Runtime should not know whether a request came from web, Telegram, Slack, CLI, or webhook.
```

## 2. Runtime

Runtime executes intelligent systems.

Runtime is responsible for:

- Agent execution.
- Planning.
- Scheduling.
- Execution lifecycle.
- State transitions.
- Context lifecycle.
- Cancellation.
- Recovery.
- Retries.
- Step limits.
- Cost limits.
- Human approval pauses.

Core components:

- `AgentRuntime`.
- `AgentRegistry`.
- `AgentProfile`.
- `Planner`.
- `Executor`.
- `ContextBuilder`.
- `WorkflowEngine`.
- `Scheduler`.

Runtime does not hardcode tools, memory, models, search, workflow, browser, or filesystem. Runtime discovers capabilities from the Capability layer.

### Agent Registry And Profiles

ClayOS can have many agents. Each agent has a profile that defines the maximum intended capability for that agent.

Agent profile fields:

- Agent ID and display name.
- Agent type or mode.
- Instructions/system prompt.
- Skills to load.
- Allowed apps or app scopes.
- Allowed capabilities or capability scopes.
- Allowed tools or tool scopes.
- Allowed workflows.
- Allowed model/provider policy.
- Memory access scope.
- Execution environment scope.
- Human approval requirements.
- Runtime limits such as max steps, max cost, max duration, and concurrency.

Important rule:

```text
Agent profile defines the maximum intended capability.
Identity, grants, app permissions, workflow state, and capability policies decide the effective runtime capability.
```

### Planner And Executor

Planning and execution are separate.

The Planner decides what should happen.

The Executor performs the approved plan through capabilities.

```mermaid
flowchart TD
    Gateway[Gateway] --> Runtime[Runtime]
    Runtime --> ContextBuilder[Context Builder]
    ContextBuilder --> Planner[Planner]
    Planner --> Plan[Execution Plan]
    Plan --> Policy[Policy / Approval / Quota Checks]
    Policy --> Executor[Executor]
    Executor --> Capabilities[Capabilities]
    Executor --> State[State Transitions]
    Executor --> Audit[Audit + Observability]
```

Future planners may use:

- LLMs.
- Rule engines.
- Workflow engine.
- Hybrid planners.
- Human-authored plans.
- App-specific planners.
- Enterprise policy-aware planners.

Planner contract:

```text
Input: goal, context, app state, agent profile, available capabilities, policies.
Output: plan steps, required capabilities, required approvals, expected outputs, rollback strategy.
```

Executor contract:

```text
Input: approved plan, run context, capability bindings, execution environment.
Output: step results, state transitions, audit events, final response.
```

### Context Builder

Context Builder owns the context lifecycle.

Responsibilities:

- Load user profile and tenant policy.
- Load agent profile, skills, and instructions.
- Load app metadata, app state, and app permissions.
- Load workflow state.
- Load relevant memory through memory capabilities.
- Load available capabilities from Capability Registry.
- Load model capability constraints from Model Catalogue.
- Apply token, context, cost, and privacy budgets.
- Produce a clean context object for Planner and Executor.

## 3. Capability

Capability is everything an intelligent application can use.

Examples:

- Memory.
- Tools.
- Models.
- Search.
- Filesystem.
- Browser.
- Workflow.
- Planner.
- Reasoner.
- Shell.
- Network.
- Database.
- Queue.
- Notification.
- Future capabilities.

This is one of the most important ClayOS abstractions.

Instead of hardcoding tools, memory, and models into Runtime, Runtime discovers capabilities.

Core components:

- `Capability`.
- `CapabilityRegistry`.
- `CapabilityProvider`.
- `CapabilityDescriptor`.
- `CapabilityBinding`.
- `CapabilityPolicy`.
- `CapabilityExecutor`.

Capability contract:

```text
Capability = description + schema + permissions + runtime requirements + adapter + tests.
```

Every major capability exposes:

- Contract.
- Default implementation.
- Enterprise implementation.
- Test implementation.

Capability examples:

| Capability | Default Implementation | Enterprise Implementation | Test Implementation |
| --- | --- | --- | --- |
| Model | Mock/local model adapter | OpenAI, Azure OpenAI, Anthropic, Gemini, enterprise gateway | Mock model provider |
| Memory | Native memory provider | External memory provider, vector DB, enterprise knowledge store | In-memory memory |
| Tool | Native tools registry | External tool provider, MCP provider, enterprise tool registry | Fake tools |
| Search | Local search | Azure AI Search, Elastic, internal search | Fake search index |
| Filesystem | Local workspace adapter | Remote workspace, object storage, enterprise file store | In-memory filesystem |
| Browser | Local browser adapter | Browser farm, remote browser, Playwright service | Fake browser |
| Workflow | Native Effect workflow | Temporal-like engine, enterprise workflow engine | Deterministic fake workflow |
| Planner | Simple rule/LLM planner | Enterprise policy-aware planner | Fake planner |
| Reasoner | Native reasoner | Specialized reasoning provider | Fake reasoner |
| Scheduler | Local scheduler | Queue-backed scheduler, enterprise scheduler | Fake clock scheduler |
| Observability | Console telemetry | OpenTelemetry, Datadog, Splunk, SIEM | Noop telemetry |
| IAM | Native IAM | Okta, Ping, Keycloak, Entra ID, Auth0 | Fake IAM |

### Tools Manager As A Capability Provider

Tools Manager remains important, but it is now understood as a capability provider for tool capabilities.

Responsibilities:

- Register native tools.
- Connect external tool platforms.
- Discover tools available to a user, app, agent, or workflow.
- Enforce tool-level policy.
- Build credential-free tool execution requests.
- Pass network request templates to Execution Environment and Network Sandbox.
- Execute tools through controlled adapters.
- Log tool calls and outputs.
- Support future marketplace and integration model.

### Model Catalogue As A Capability Provider

Model Catalogue is the registry of model providers, models, capabilities, pricing, limits, and enterprise policies.

Responsibilities:

- Register providers and models.
- Store model capabilities such as chat, tool calling, JSON mode, embeddings, vision, audio, coding, and long context.
- Store pricing, token limits, rate limits, context limits, and region availability.
- Select the right model based on tenant policy, app requirements, user permissions, cost, and availability.
- Route model calls to the right `ModelProviderAdapter`.
- Track usage, latency, errors, and cost.
- Support mock providers for tests.

Provider examples:

- OpenAI.
- Azure OpenAI.
- Anthropic.
- Google Gemini.
- Groq.
- Mistral.
- Ollama or local models.
- Coding-agent providers or APIs.
- Specialized agent providers or APIs.
- Custom enterprise model gateways.

### Memory Manager As A Capability Provider

Memory Manager owns long-term, short-term, and app-specific memory through a replaceable capability interface.

Examples:

- ClayOS native memory.
- External memory provider.
- Vector database-backed memory.
- Enterprise knowledge store.
- Internal document search.
- Hybrid memory provider.

Responsibilities:

- Store memories.
- Retrieve relevant memories.
- Scope memories by tenant, user, app, agent, workflow, and permission.
- Redact or filter sensitive memory based on Identity policy.
- Support provider-specific ranking through adapters.
- Support fake memory providers for tests.

## 4. App

Apps are applications users create with ClayOS.

Apps are compositions of capabilities.

Apps own:

- Configuration.
- State.
- Permissions.
- Versioning.
- Publish lifecycle.
- Capability bindings.
- App-specific workflows.
- App-specific memory scopes.
- App-specific agent permissions.

Core components:

- `App`.
- `AppRuntime`.
- `AppRepository`.
- `AppVersion`.
- `AppManifest`.
- `AppCapabilityBinding`.
- `AppPermissionPolicy`.

Responsibilities:

- Store app definitions.
- Version app definitions.
- Publish and unpublish apps.
- Bind apps to allowed capabilities.
- Validate app manifests.
- Manage app state.
- Restrict app access by tenant, user, group, agent, workflow, and capability.
- Let Generic Agent interact with apps.
- Let Builder Agent create and evolve apps.

App manifest should be capability-first:

```json
{
  "id": "gmail-triage-app",
  "name": "Gmail Triage App",
  "capabilities": {
    "memory": ["user-email-preferences"],
    "tools": ["gmail.search", "gmail.read", "gmail.label"],
    "models": ["fast-classifier", "reasoning-model"],
    "workflows": ["triage-inbox"]
  },
  "permissions": {
    "agents": ["support-agent"],
    "groups": ["support"]
  }
}
```

## 5. Identity

Identity covers everything related to users, organizations, permissions, policies, credentials, tenants, and audit.

Core components:

- `Authenticator`.
- `Authorizer`.
- `IdentityProvider`.
- `PolicyEngine`.
- `GrantEvaluator`.
- `QuotaManager`.
- `CredentialBroker`.
- `SecretProvider`.
- `AuditLogger`.

Identity subjects:

- Users.
- Organizations.
- Tenants.
- Workspaces.
- Agents.
- Apps.
- Capabilities.
- Tools.
- Workflows.
- Service accounts.
- Channel identities.

Identity resources:

- Apps.
- App versions.
- Capability definitions.
- Capability bindings.
- Tool definitions.
- Credential references.
- Memories.
- Workflows.
- Files.
- Network destinations.
- Model providers and models.
- Audit logs.

Supported IAM providers:

- ClayOS native IAM.
- Okta.
- Ping Identity.
- Keycloak.
- Microsoft Entra ID.
- Auth0.
- Enterprise SAML/OIDC provider.
- Custom policy engine.

### Grants, Quotas, And Hooks

Grants, quotas, and hooks apply across channels, agents, apps, capabilities, credentials, and network access.

Responsibilities:

- Define who or what can access a model, tool, app, credential reference, network destination, workflow, or channel.
- Support grants by tenant, user, group, app, agent, workflow, tool, capability, tag, and service account.
- Support budgets and quotas by tenant, user, team, app, agent, workflow, model provider, model, tool, capability, and destination.
- Enforce hard stops before execution when budget or policy is exceeded.
- Emit hooks for important lifecycle events.
- Support GitOps-friendly JSON/YAML policy definitions later.

Example grant:

```json
{
  "subject": {
    "groups": ["support"]
  },
  "allow": {
    "capabilities": ["gmail.search", "gmail.read", "memory.user-preferences"],
    "destinations": ["gmail.googleapis.com"],
    "credentials": ["gmail.oauth.access_token"],
    "models": ["gpt-5.5", "claude-sonnet"]
  },
  "quota": {
    "dailyUsd": 5,
    "requestsPerMinute": 30
  }
}
```

Hook examples:

- `interaction.received`.
- `agent.run.started`.
- `plan.created`.
- `execution.step.started`.
- `model.request.started`.
- `capability.request.started`.
- `network.request.denied`.
- `credential.resolved`.
- `quota.exceeded`.
- `policy.violation`.
- `approval.required`.
- `agent.run.completed`.

### Credential Broker And Secrets Manager

Credential Broker controls secret lookup and credential scoping.

The Credential Broker does not decide how to mutate an HTTP request. The Execution Environment and Network Sandbox own request mutation and credential injection. The broker only resolves approved credential references into short-lived secret material for the current run/action.

Responsibilities:

- Store or retrieve secrets through a replaceable provider.
- Resolve credential references only for approved sandbox requests.
- Scope credentials by tenant, user, app, agent, capability, workflow, and run.
- Prevent credentials from entering prompts unless explicitly allowed by policy.
- Return short-lived credentials or derived tokens when possible.
- Rotate and revoke credentials.
- Support local encrypted secrets for development.
- Support enterprise secret managers in production.

Provider examples:

- ClayOS local encrypted secrets.
- HashiCorp Vault.
- AWS Secrets Manager.
- Azure Key Vault.
- GCP Secret Manager.
- Enterprise internal secret broker.

## 6. Platform

Platform is the infrastructure that powers everything.

Platform includes:

- Persistence.
- Observability.
- Scheduler.
- Queues.
- Execution Environment.
- Network Sandbox.
- Secrets.
- Telemetry.
- Storage.
- Plugin loading.
- Configuration.

Platform is not the product. Platform supports the operating system model.

## Execution Environment

Execution Environment owns the controlled runtime boundary for work performed by agents, apps, workflows, and capabilities.

Network Sandbox is one capability of the Execution Environment, not the whole environment.

Execution Environment owns:

- Filesystem.
- Network.
- Shell.
- Docker.
- Browser.
- Remote workers.
- GPU.
- Secrets.
- Policies.
- Runtime isolation.
- Resource limits.
- Workspace lifecycle.

Core components:

- `ExecutionEnvironment`.
- `ExecutionEnvironmentProvider`.
- `FilesystemSandbox`.
- `NetworkSandbox`.
- `ShellExecutor`.
- `BrowserRuntime`.
- `RemoteWorkerRuntime`.
- `GpuRuntime`.
- `WorkspaceManager`.

Execution environment examples:

- Local development environment.
- Container environment.
- Remote worker environment.
- Browser automation environment.
- GPU-backed environment.
- Enterprise controlled environment.
- Test fake environment.

### Network Sandbox

Network Sandbox is a controlled network gateway used for every external call.

This is where authenticated API requests are actually assembled. Agents and capabilities never receive raw credentials. Capability adapters produce credential-free request templates, and the sandbox performs generic variable substitution using Credential Broker.

The sandbox must stay capability-agnostic. It should not contain Gmail-specific, Slack-specific, or database-specific code. It only understands policies, destinations, request templates, placeholders, and credential references.

The network path is the permission boundary. Agent processes can run in containers, VMs, hosted workers, local machines, or future isolated runtimes, but those runtimes are not trusted with credentials.

Responsibilities:

- Block unknown hosts by default.
- Allow only approved destinations.
- Prevent agents and capabilities from directly seeing raw credentials.
- Bind every request to identity context: tenant, user, groups, agent, app, workflow, run, channel, and capability.
- Evaluate grants before network execution.
- Apply quotas and budgets before network execution.
- Require explicit routing through the sandbox for external access instead of invisible interception.
- Accept credential-free network request templates from capability providers.
- Resolve placeholders through Credential Broker at execution time.
- Inject headers, query params, body fields, or connection options through generic template substitution.
- Mediate API, database, SaaS, and internal service calls.
- Capture request and response metadata.
- Apply data redaction rules.
- Redact injected secrets from logs, traces, model context, capability outputs, and audit events.
- Emit hooks for request started, request completed, request denied, credential resolved, quota exceeded, and policy violation events.
- Enforce rate limits, timeouts, retries, and egress policies.
- Provide deterministic mock implementation for tests.

Credential-free request template:

```json
{
  "method": "GET",
  "url": "https://gmail.googleapis.com/gmail/v1/users/me/messages",
  "headers": {
    "Authorization": "Bearer ${credential:gmail.oauth.access_token}",
    "Accept": "application/json"
  },
  "query": {
    "q": "from:example@example.com"
  }
}
```

Important rule:

```text
Capability-specific auth knowledge lives in capability configuration or adapter request templates.
Credential lookup lives in Credential Broker.
Credential injection and redaction live in Network Sandbox.
Runtime receives none of the above secrets.
```

Sandbox execution rules:

- Reject requests containing raw secrets from agents or capabilities.
- Reject unresolved placeholders.
- Reject placeholders not allowed by Identity policy and app/capability binding.
- Reject requests to non-allowlisted hosts.
- Reject requests without identity context.
- Reject requests exceeding tenant, user, app, agent, capability, workflow, or model/tool budget policy.
- Never return substituted request data to agents.
- Store only redacted request/response metadata in logs.

## Plugin System

Everything is a plugin.

Not only tools.

Plugin categories:

- Channel plugins.
- Capability plugins.
- Model provider plugins.
- Memory provider plugins.
- Tool provider plugins.
- Planner plugins.
- Reasoner plugins.
- Workflow engine plugins.
- Scheduler plugins.
- IAM plugins.
- Storage plugins.
- Observability plugins.
- Execution environment plugins.
- Secret provider plugins.

Every plugin should expose:

- Contract.
- Descriptor.
- Capabilities.
- Configuration schema.
- Permissions schema.
- Runtime requirements.
- Default implementation when applicable.
- Enterprise implementation when applicable.
- Test implementation.
- Contract tests.

```mermaid
flowchart LR
    Core[ClayOS Core Interfaces]
    Core --> PluginRegistry[Plugin Registry]
    PluginRegistry --> ChannelPlugins[Channel Plugins]
    PluginRegistry --> CapabilityPlugins[Capability Plugins]
    PluginRegistry --> IdentityPlugins[Identity Plugins]
    PluginRegistry --> PlatformPlugins[Platform Plugins]

    CapabilityPlugins --> ModelProvider[Model Provider]
    CapabilityPlugins --> MemoryProvider[Memory Provider]
    CapabilityPlugins --> ToolProvider[Tool Provider]
    CapabilityPlugins --> PlannerProvider[Planner Provider]
    PlatformPlugins --> ExecutionProvider[Execution Environment Provider]
    PlatformPlugins --> ObservabilityProvider[Observability Provider]
```

## High-Level Architecture

```mermaid
flowchart TD
    User[Users / Systems / Events] --> Channels[Channel Plugins]
    Channels --> Gateway[Gateway]
    Gateway --> Identity[Identity]
    Gateway --> Runtime[Runtime]

    Runtime --> AgentRegistry[Agent Registry]
    Runtime --> ContextBuilder[Context Builder]
    Runtime --> Planner[Planner]
    Planner --> Plan[Plan]
    Plan --> Executor[Executor]

    ContextBuilder --> Apps[Apps]
    ContextBuilder --> Capabilities[Capability Registry]
    ContextBuilder --> Identity

    Executor --> Capabilities
    Executor --> ExecutionEnvironment[Execution Environment]
    ExecutionEnvironment --> NetworkSandbox[Network Sandbox]
    NetworkSandbox --> CredentialBroker[Credential Broker]
    NetworkSandbox --> External[Approved External Services]

    Capabilities --> ModelCatalogue[Model Catalogue]
    Capabilities --> MemoryManager[Memory Manager]
    Capabilities --> ToolsManager[Tools Manager]
    Capabilities --> WorkflowEngine[Workflow Engine]

    Identity --> Audit[Audit]
    Runtime --> Observability[Observability]
    ExecutionEnvironment --> Observability
    Apps --> Persistence[Persistence]
    Capabilities --> Persistence
    Runtime --> Persistence
```

## Interaction To Execution Flow

```mermaid
sequenceDiagram
    participant U as User/System
    participant CA as Channel Adapter
    participant GW as Gateway
    participant ID as Identity
    participant RT as Runtime
    participant AG as Agent Registry
    participant CTX as Context Builder
    participant CR as Capability Registry
    participant PL as Planner
    participant EX as Executor
    participant EE as Execution Environment
    participant NS as Network Sandbox
    participant CB as Credential Broker
    participant OBS as Observability/Audit

    U->>CA: Send message/event/webhook
    CA->>GW: Normalize to InteractionRequest
    GW->>ID: Authenticate and authorize interaction
    ID-->>GW: Access decision
    GW->>RT: Start or resume run
    RT->>AG: Load agent profile and max permissions
    RT->>CTX: Build run context
    CTX->>CR: Discover effective capabilities
    CTX->>ID: Evaluate grants and policies
    CTX-->>RT: Return scoped context
    RT->>PL: Create plan
    PL-->>RT: Plan with required capabilities
    RT->>ID: Check plan permissions, quotas, approvals
    RT->>EX: Execute approved plan
    EX->>CR: Invoke capability
    CR->>EE: Request controlled environment action if needed
    EE->>NS: Send credential-free network template if needed
    NS->>CB: Resolve credential placeholders
    CB-->>NS: Scoped credential values
    NS->>NS: Substitute, enforce policy, redact
    NS-->>EE: Controlled response
    EE-->>EX: Capability result
    EX->>OBS: Emit steps, costs, hooks, audit events
    EX-->>RT: Final result
    RT-->>GW: Response
    GW-->>CA: Channel response
    CA-->>U: Deliver result
```

## Clean Architecture Boundaries

Dependency direction:

```text
apps/* -> packages/core -> packages/domain -> packages/contracts
packages/adapters -> packages/contracts
packages/testing -> packages/contracts
```

Layer responsibilities:

| Layer | Owns | Cannot Depend On |
| --- | --- | --- |
| Contracts | interfaces, schemas, ports | implementations, vendor SDKs |
| Domain | entities, value objects, domain policies | infrastructure, HTTP, SDKs |
| Core | use cases, Effect services, orchestration | direct vendor SDK usage |
| Adapters | vendor integrations, plugins, provider SDKs | app-specific business logic |
| Apps | API, web UI, workers, cron entrypoints | vendor SDKs directly |
| Testing | fakes, fixtures, contract tests | production services |

DDD aggregates:

- `Interaction`.
- `Run`.
- `AgentProfile`.
- `Capability`.
- `App`.
- `Tenant`.
- `Grant`.
- `Workflow`.
- `ExecutionEnvironment`.

Hexagonal ports:

- `GatewayPort`.
- `ChannelAdapterPort`.
- `CapabilityProviderPort`.
- `PlannerPort`.
- `ExecutorPort`.
- `IdentityProviderPort`.
- `CredentialBrokerPort`.
- `NetworkSandboxPort`.
- `PersistencePort`.
- `TelemetryPort`.

## Effect Layering Model

Use Effect services and layers to wire implementations.

```mermaid
flowchart TD
    UseCase[Use Case]
    UseCase --> Interfaces[Interfaces / Tags]
    Interfaces --> TestLayers[Test Layers]
    Interfaces --> LocalLayers[Local Layers]
    Interfaces --> EnterpriseLayers[Enterprise Layers]
    Interfaces --> ProdLayers[Production Layers]

    TestLayers --> Fakes[Fake Capabilities / Fake IAM / Fake Network]
    LocalLayers --> InMemory[In-Memory Implementations]
    EnterpriseLayers --> EnterpriseAdapters[Okta / Keycloak / MCP / External Memory / Vault]
    ProdLayers --> Durable[Postgres / Queues / Object Storage / Observability]
```

Effect rules:

- Each interface becomes an Effect service tag.
- Each plugin exposes an Effect layer.
- Tests use fake layers.
- Local development uses in-memory layers.
- Enterprise deployments compose enterprise adapter layers.
- Business logic receives services from the Effect environment, never by importing concrete classes.

## Suggested Project Folder Structure

Start as a TypeScript monorepo. Keep contracts separate from implementations.

```text
clayos/
  plan.md
  README.md
  package.json
  tsconfig.json
  vitest.config.ts

  packages/
    contracts/
      src/
        interaction/
          Gateway.ts
          ChannelAdapter.ts
          InteractionRequest.ts
          InteractionResponse.ts
        runtime/
          AgentRuntime.ts
          AgentRun.ts
          AgentMode.ts
          Planner.ts
          Executor.ts
          ExecutionPlan.ts
          ContextBuilder.ts
          RunContext.ts
        capability/
          Capability.ts
          CapabilityRegistry.ts
          CapabilityProvider.ts
          CapabilityDescriptor.ts
          CapabilityBinding.ts
          CapabilityPolicy.ts
          CapabilityExecutor.ts
        app/
          App.ts
          AppManifest.ts
          AppRuntime.ts
          AppRepository.ts
          AppVersion.ts
        identity/
          Authenticator.ts
          Authorizer.ts
          IdentityProvider.ts
          PolicyEngine.ts
          Grant.ts
          GrantEvaluator.ts
          QuotaManager.ts
          CredentialBroker.ts
          CredentialReference.ts
          SecretProvider.ts
          Principal.ts
          Resource.ts
        platform/
          ExecutionEnvironment.ts
          NetworkSandbox.ts
          NetworkPolicy.ts
          NetworkRequestTemplate.ts
          CredentialPlaceholder.ts
          Scheduler.ts
          Repository.ts
          Transaction.ts
          AuditLogger.ts
          Telemetry.ts
          HookDispatcher.ts
        agent/
          Agent.ts
          AgentProfile.ts
          AgentRegistry.ts
        model/
          ModelCatalogue.ts
          ModelProvider.ts
          ModelProviderAdapter.ts
          ModelRequest.ts
          ModelResponse.ts
        memory/
          MemoryManager.ts
          MemoryProvider.ts
          MemoryRepository.ts
        tool/
          Tool.ts
          ToolProvider.ts
          ToolRegistry.ts
          ToolExecutor.ts
          ToolsManager.ts
        workflow/
          Workflow.ts
          WorkflowEngine.ts

    domain/
      src/
        interaction/
        runtime/
        capability/
        app/
        identity/
        platform/

    core/
      src/
        interaction/
          EffectGateway.ts
        runtime/
          EffectAgentRuntime.ts
          EffectPlanner.ts
          EffectExecutor.ts
          EffectContextBuilder.ts
        capability/
          EffectCapabilityRegistry.ts
        app/
          EffectAppRuntime.ts
          InMemoryAppRepository.ts
        identity/
          EffectPolicyEngine.ts
          EffectGrantEvaluator.ts
          InMemoryAuthenticator.ts
          InMemoryAuthorizer.ts
          InMemoryCredentialBroker.ts
          InMemoryQuotaManager.ts
        platform/
          EffectExecutionEnvironment.ts
          EffectNetworkSandbox.ts
          EffectHookDispatcher.ts
          ConsoleAuditLogger.ts
          NoopTelemetry.ts
          InMemoryRepository.ts
        agent/
          InMemoryAgentRegistry.ts
        model/
          EffectModelCatalogue.ts
          MockModelProviderAdapter.ts
        memory/
          EffectMemoryManager.ts
          InMemoryMemoryProvider.ts
        tools/
          EffectToolsManager.ts
          InMemoryToolRegistry.ts
        workflow/
          EffectWorkflowEngine.ts
          EffectScheduler.ts

    plugins/
      src/
        channels/
          web-api/
          telegram/
          webhook/
          cli/
        capabilities/
          browser/
          filesystem/
          search/
          shell/
        iam/
          okta/
          ping/
          keycloak/
          entra/
          auth0/
        memory/
          supermemory/
          vector-store/
        models/
          openai/
          azure-openai/
          anthropic/
          gemini/
          copilot/
          antigravity/
          local/
        platform/
          execution-environments/
          observability/
          schedulers/
          storage/
        secrets/
          vault/
          azure-key-vault/
          aws-secrets-manager/
        tools/
          native/
          mcp/
          external-provider/
          enterprise/

    testing/
      src/
        fixtures/
        fakes/
        contract-tests/
        test-layers/

  apps/
    api/
      src/
        routes/
        main.ts
    web/
      src/
        pages/
        components/

  services/
    worker/
      src/
        main.ts
    cron/
      src/
        main.ts

  docs/
    philosophy.md
    vision.md
    terminology.md
    runtime.md
    capabilities.md
    plugin-system.md
    execution-environment.md
    builder-agent.md
    generic-agent.md
    architecture-decisions/
      0001-clayos-is-an-operating-system.md
      0002-interface-first-architecture.md
      0003-everything-is-a-capability.md
      0004-plugin-first-provider-model.md
      0005-effect-layers-for-dependency-injection.md
      0006-network-as-sandbox.md
      0007-planner-executor-split.md
      0008-modular-monolith-first.md
```

## Documentation Structure

The first page of documentation must make this obvious:

```text
ClayOS is an Operating System for intelligent applications where everything is a capability that can be plugged in, replaced, shared, and composed.
```

Required docs:

- `docs/philosophy.md`: why ClayOS is an operating system, not a framework.
- `docs/vision.md`: product and architecture vision.
- `docs/terminology.md`: common language for Interaction, Runtime, Capability, App, Identity, Platform.
- `docs/runtime.md`: Runtime, Planner, Executor, Context lifecycle, cancellation, recovery.
- `docs/capabilities.md`: Capability model, registry, providers, bindings, policies.
- `docs/plugin-system.md`: how plugins work and how to write one.
- `docs/execution-environment.md`: filesystem, network, shell, Docker, browser, workers, GPU, secrets, policies.
- `docs/builder-agent.md`: how the Builder Agent creates apps.
- `docs/generic-agent.md`: how the Generic Agent interacts with apps.
- `docs/architecture-decisions/`: every major architecture decision as an ADR.

ADR rules:

- Every important architectural decision becomes an ADR.
- ADRs should include context, decision, alternatives, consequences, and migration notes.
- ADRs should be short enough to read quickly.
- ADRs are part of code review for architecture changes.

## Developer Experience

ClayOS should optimize for contributor experience.

A contributor should be able to create any of these in less than 10 minutes:

- A Tool.
- A Capability.
- A Model Provider.
- A Memory Provider.
- An Agent.
- A Channel.
- A Workflow.

DX requirements:

- Each plugin type has a template.
- Each plugin type has a minimal contract test.
- Each plugin type has a local fake example.
- Plugin registration should be one file plus one descriptor.
- Provider SDK code should stay inside plugin packages.
- Common errors should be typed and documented.
- Local development should run without cloud services.
- Tests should not require real credentials.
- Docs should include copy-paste examples.

Example contributor flow for a capability:

```text
1. Generate capability template.
2. Fill CapabilityDescriptor.
3. Implement CapabilityProvider.
4. Add fake provider for tests.
5. Add contract tests.
6. Register plugin in local layer.
7. Run unit tests.
```

Example contributor flow for a channel:

```text
1. Generate channel adapter template.
2. Map provider payload to InteractionRequest.
3. Map InteractionResponse to provider response.
4. Add signature/auth validation.
5. Add fake webhook tests.
6. Register channel plugin.
```

## Enterprise Readiness

Do not remove or simplify these capabilities:

- Interface-first design.
- Adapter pattern.
- Effect Layers.
- Enterprise IAM.
- Execution Environment.
- Network Sandbox.
- Model Catalogue.
- Memory Manager.
- Tools Manager.
- Workflow Engine.
- Context Builder.
- Audit.
- Observability.
- Multi-tenant support.
- Replaceable providers.
- Plugin architecture.
- Modular monorepo.

Enterprise plug-and-play matrix:

| Area | Native First Implementation | Enterprise Adapter Options |
| --- | --- | --- |
| Channels | Web/API adapter | Telegram, Slack, Discord, webhook, CLI, mobile, internal portal |
| IAM | Native IAM with in-memory/local store | Okta, Ping, Keycloak, Entra ID, Auth0, SAML/OIDC |
| Memory | Native memory provider | External memory provider, vector DB, enterprise knowledge store, document search |
| Models | Mock/local adapter first | OpenAI-compatible providers, cloud model providers, local models, custom gateway |
| Tools | Native tools registry | MCP provider, external tool provider, SaaS adapters, enterprise tool registry |
| Planner | Simple native planner | LLM planner, rule engine, workflow planner, enterprise planner |
| Workflow | Native Effect workflow | Temporal-like engine, enterprise workflow engine |
| Scheduler | Local scheduler | Queue-backed scheduler, enterprise scheduler |
| Execution | Local/container environment | Remote workers, browser farm, GPU workers, enterprise sandbox |
| Persistence | In-memory repositories | Postgres, Redis, object storage, queues, vector stores |
| Observability | Console logger and simple audit log | OpenTelemetry, SIEM, Datadog, Grafana, Splunk |
| Secrets | Local encrypted secret store | Vault, AWS Secrets Manager, Azure Key Vault, GCP Secret Manager |
| Governance | Native grant/quota evaluator | GitOps policy files, OPA-like policy engines, enterprise approval systems |

## Security Rules From Day One

- Agents cannot access credentials directly.
- Capabilities cannot access credentials directly unless explicitly designed as trusted platform capabilities.
- Credentials are fetched only by Network Sandbox through Credential Broker and only for an approved run/action.
- Credential injection happens only inside Network Sandbox through generic placeholder substitution.
- Network Sandbox must not contain capability-specific authentication logic.
- Capability adapters may create request templates with credential placeholders, but never raw secrets.
- Every network request must carry identity context and grant context.
- Quotas and budgets are enforced before external calls are sent.
- Hooks are emitted from Gateway, Runtime, Capability, and Execution Environment paths so agents cannot bypass them.
- Agents cannot call arbitrary URLs directly.
- Agents cannot call model providers directly.
- Agents use Model Catalogue and Model Provider Adapters for all model execution.
- Channels use Gateway and Channel Adapters for all user/system interaction.
- Apps declare required capabilities and scopes.
- Agent profiles define maximum permissions, not effective permissions.
- Runtime must intersect agent profile scopes with Identity, grants, app permissions, workflow state, and capability policies.
- Network Sandbox denies unknown hosts by default.
- Every sensitive action creates an audit event.
- Memory reads and writes are scoped by tenant, user, app, agent, workflow, and capability.
- Test environments use fake credentials, fake model providers, fake capabilities, and mock network access.

## Testing Strategy

Every module should have unit tests from day one.

Test types:

- Unit tests for each service implementation.
- Contract tests for each interface behavior.
- Plugin contract tests for every plugin category.
- Adapter tests for each provider integration.
- Policy tests for Identity decisions.
- Grant, quota, and hook tests for allowed, denied, and over-budget requests.
- Planner tests for plan creation and approval requirements.
- Executor tests for step lifecycle, cancellation, recovery, and state transitions.
- Execution Environment tests for filesystem, shell, browser, and network restrictions.
- Sandbox tests for allowed and blocked network calls.
- Sandbox credential substitution tests for headers, query params, body fields, and connection options.
- Sandbox redaction tests proving injected credentials never appear in logs, traces, capability outputs, or agent context.
- Model Catalogue tests with mocked model providers.
- Channel adapter tests with fake webhooks and fake channel events.
- Agent profile tests proving agents only receive allowed skills, apps, capabilities, memory scopes, and model policies.
- Workflow tests with deterministic scheduler and fake clock.
- Integration tests for API routes once the API exists.

Recommended tools:

- Vitest for TypeScript unit tests.
- Effect test utilities for layers and deterministic effects.
- Fake implementations in `packages/testing`.

## MVP Strategy

The MVP should run as a modular monolith.

MVP constraints:

- One deployable API service is acceptable.
- One worker service is acceptable.
- In-memory implementations are acceptable for early tests and local development.
- Contracts must be stable even if implementations are simple.
- Do not require distributed services today.
- Do not require queues, Postgres, Redis, or object storage for the first local run.
- Keep provider SDKs isolated in plugins from day one.
- Keep Effect layers clean from day one.

First implementation milestones:

1. Create TypeScript workspace and testing setup.
2. Create `packages/contracts` with Interaction, Runtime, Capability, App, Identity, and Platform contracts.
3. Create `Gateway` and `ChannelAdapter` contracts for web/API first.
4. Create `CapabilityRegistry` and one fake capability provider.
5. Create `AgentRegistry` with generic and builder agent profiles.
6. Create simple Planner and Executor contracts.
7. Implement Generic Agent loop with fake capabilities and mock model responses.
8. Implement Builder Agent loop that creates a draft app manifest.
9. Add Context Builder using in-memory stores and agent profiles.
10. Add Model Catalogue with mock model provider adapter.
11. Add Memory Manager with in-memory provider.
12. Add Tools Manager as a capability provider with permission checks and credential-free sandbox request templates.
13. Add IAM adapter contract and native IAM implementation.
14. Add Credential Broker and Secret Provider contracts.
15. Add Execution Environment and Network Sandbox placeholder substitution, credential resolution, host allowlist, and redaction contracts.
16. Add Grant Evaluator, Quota Manager, and Hook Dispatcher contracts.
17. Add basic Workflow Engine and Scheduler interfaces.
18. Add audit logging for interactions, runs, plans, model calls, capability calls, IAM decisions, credential access, quota decisions, hooks, and network calls.
19. Add unit tests and contract tests for each component before adding production adapters.

Future service split:

- Gateway Service.
- Runtime Service.
- Agent Registry Service.
- Capability Registry Service.
- Model Catalogue Service.
- Apps Platform Service.
- Tools Manager Service.
- Execution Environment Service.
- Network Sandbox Service.
- Identity Service.
- Credential Broker / Secrets Service.
- Memory Service.
- Workflow Service.
- Scheduler Service.
- Observability/Audit Service.

The interface-first and plugin-first design allows individual services to move to another process, database, queue, vendor, or language later without changing the core ClayOS mental model.
