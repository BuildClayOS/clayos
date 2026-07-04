# ADR 0003: Everything Is A Capability

## Status

Accepted.

## Decision

Models, memory, tools, search, workflow, browser, filesystem, planner, reasoner, and future primitives are represented as capabilities.

## Consequences

- Runtime discovers capabilities instead of hardcoding services.
- Apps are compositions of capabilities.
- Providers can be replaced through plugins.
