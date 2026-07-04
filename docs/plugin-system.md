# Plugin System

Everything is a plugin.

Plugin categories include channels, capabilities, model providers, memory providers, tool providers, planners, reasoners, workflow engines, schedulers, IAM providers, storage providers, observability providers, execution environments, and secret providers.

Plugin rules:

- Vendor SDKs stay inside plugins.
- Plugins expose Effect layers.
- Plugins must include contract tests.
- Plugins must describe configuration, permissions, runtime requirements, and capabilities.
