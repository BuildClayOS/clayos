# ADR 0005: Effect Layers For Dependency Injection

## Status

Accepted.

## Decision

ClayOS uses Effect services and layers to compose implementations.

## Consequences

- Tests use fake layers.
- Local development can use in-memory layers.
- Enterprise deployments can compose enterprise adapter layers.
