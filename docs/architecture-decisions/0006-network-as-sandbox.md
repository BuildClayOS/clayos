# ADR 0006: Network As Sandbox

## Status

Accepted.

## Decision

The network path is a permission boundary. Agents and capabilities do not receive raw credentials. Network Sandbox assembles authenticated requests through Credential Broker and generic placeholder substitution.

## Consequences

- Credentials are not available inside agent runtimes.
- Network calls carry identity and grant context.
- Logs are complete but redacted.
