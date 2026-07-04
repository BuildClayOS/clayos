# Capabilities

Capability is everything an intelligent application can use.

Examples include memory, tools, models, search, filesystem, browser, workflow, planner, reasoner, shell, network, database, queue, and notifications.

Every capability should expose:

- Contract.
- Descriptor.
- Provider.
- Policy.
- Default implementation.
- Enterprise implementation when needed.
- Test implementation.
- Contract tests.

Runtime discovers capabilities instead of hardcoding provider-specific services.
