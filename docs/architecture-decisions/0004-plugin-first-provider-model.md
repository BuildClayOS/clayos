# ADR 0004: Plugin-First Provider Model

## Status

Accepted.

## Decision

Every external provider is integrated through a plugin and adapter boundary.

## Consequences

- Vendor SDKs stay out of core.
- Enterprise providers can replace defaults.
- Plugins must include descriptors, Effect layers, and contract tests.
