# Source code map

- App.tsx: account-aware application shell, character onboarding and local persistence lifecycle.
- domain/: pure game rules, character catalogs, exploration route, reset clocks and backup policy.
- application/character/: local character creation use case.
- application/exploration/: solo journey movement use cases.
- application/: use cases that coordinate domain rules and infrastructure.
- infrastructure/local/: Dexie schema, local save, daily action and backup services.
- infrastructure/group/: future authenticated server gateway; see its README.
- styles/main.css: the single canonical stylesheet for the whole application.

Keep game rules out of React components. Every feature must document its local
versus server-owned state and add tests for reset, retry and failure behavior.