# Source code map

- App.tsx: minimal application shell and local persistence initialization.
- domain/: pure game rules, types, reset clocks and backup policy.
- application/: use cases that coordinate domain rules and infrastructure.
- infrastructure/local/: Dexie schema, local save, daily action and backup services.
- infrastructure/group/: future authenticated server gateway; see its README.
- styles/main.css: the single canonical stylesheet for the whole application.

Keep game rules out of React components. Every feature must document its local
versus server-owned state and add tests for reset, retry and failure behavior.