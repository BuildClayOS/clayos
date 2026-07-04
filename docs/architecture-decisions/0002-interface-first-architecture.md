# ADR 0002: Interface-First Architecture

## Status

Accepted.

## Decision

All major boundaries start from contracts before concrete implementations.

## Consequences

- Core logic depends on interfaces.
- Providers are replaceable.
- Tests can use fake implementations.
