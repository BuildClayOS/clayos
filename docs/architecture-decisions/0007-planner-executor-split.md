# ADR 0007: Planner Executor Split

## Status

Accepted.

## Decision

Planning and execution are separate Runtime concerns.

## Consequences

- Planner produces plans.
- Executor executes approved plans.
- Future planners can use LLMs, rules, workflows, or hybrid strategies.
