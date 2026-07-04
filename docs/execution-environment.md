# Execution Environment

Execution Environment owns the controlled runtime boundary for work performed by agents, apps, workflows, and capabilities.

It owns filesystem, network, shell, Docker, browser, remote workers, GPU, secrets, policies, runtime isolation, resource limits, and workspace lifecycle.

Network Sandbox is one capability of the Execution Environment, not the whole environment.

Agents and capabilities never receive raw credentials. Authenticated network requests are assembled inside Network Sandbox through generic placeholder substitution and Credential Broker resolution.
