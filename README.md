# ClayOS

ClayOS is an Operating System for intelligent applications where everything is a capability that can be plugged in, replaced, shared, and composed.

This repository currently contains the first working POC:

- TypeScript + Effect core runtime.
- Hono API.
- React/Vite dashboard UI.
- Headless app registry.
- Agent profiles.
- Capability registry.
- Planner -> Executor runtime loop.
- Mock model provider by default.
- Azure OpenAI adapter through Vercel AI SDK.
- Run timeline and audit feed.
- Unit tests for the core runtime and sandbox credential substitution.

## Run The POC

Install dependencies:

```bash
npm install
```

Start API and UI together:

```bash
npm run dev
```

Open the UI:

```text
http://localhost:5173
```

The API runs at:

```text
http://localhost:3001
```

## Test And Build

```bash
npm test
npm run typecheck
npm run build
```

## Azure OpenAI Configuration

The POC works without Azure by using the mock model provider.

To test Azure OpenAI end to end, set only these values:

```bash
export AZURE_OPENAI_RESOURCE_NAME="..."
export AZURE_OPENAI_API_KEY="..."
export AZURE_OPENAI_MODEL="..."
```

`AZURE_OPENAI_MODEL` should be the Azure OpenAI deployment/model name you want ClayOS to call. The POC uses AI SDK's Azure provider with API version `v1`.

## POC Structure

```text
apps/api      Hono API server
apps/web      React dashboard UI
packages/core Effect services, runtime, registries, model catalogue, sandbox
docs/         Architecture and research notes
```
