# Runtime

Runtime executes intelligent systems.

Runtime owns agent execution, planning, scheduling, lifecycle, state transitions, context lifecycle, cancellation, recovery, retries, step limits, cost limits, and approval pauses.

Runtime does not hardcode tools, memory, models, search, browser, filesystem, or workflow. Runtime discovers capabilities from the Capability layer.

Planning and execution are separate.

```text
Planner produces plans.
Executor executes approved plans through capabilities and execution environments.
```
