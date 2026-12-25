# Decision Log

This file records durable project decisions. Do not delete superseded entries; update their status and link the replacing decision.

## Approved decisions

### D-001 — Repository-first source and content management
- **Status:** Approved
- **Decision:** GitHub is the primary versioned home for source code, static assets, static game definitions/content, configuration, migrations, tests and documentation. Supabase is reserved for dynamic/private/shared runtime state that requires persistence, authorization, transactions or synchronization.
- **Reason:** Reduce unnecessary Supabase storage/egress and keep static project material reviewable, versioned and recoverable.
- **Constraints:** Never put secrets, credentials, private player data or live production state in Git. Large assets require size/compression review and may use a dedicated asset host or Git LFS.

### D-002 — One canonical shared stylesheet
- **Status:** Approved
- **Decision:** All application styling is maintained in one shared stylesheet at `src/styles/main.css`. No per-feature/per-component `style.css`, CSS modules, CSS-in-JS, scattered style tags or routine inline styles.
- **Reason:** Centralized visual consistency and one place for global design changes.
- **Constraints:** Organize by documented sections and namespaced selectors. Any technical exception requires a prior ADR.

### D-003 — Incremental, documented feature structure
- **Status:** Approved
- **Decision:** Build the game incrementally by feature/phase. Every meaningful folder or feature has Markdown documentation covering purpose, behavior, dependencies, data ownership, invariants and tests.
- **Reason:** Maintain continuity across development sessions and avoid conflicting implementations.
- **Constraints:** Avoid speculative empty folders. Update docs, tests and changelog/decision records alongside code.

### D-004 — AI reads canonical project context before changes
- **Status:** Approved
- **Decision:** AI agents must retrieve and read the project context documents and relevant feature documentation/code/tests before designing or implementing changes.
- **Reason:** Keep long-term rules consistent and prevent regressions or contradictions.
- **Constraints:** Chat memory is not a substitute for reading the current repository. If documentation conflicts and no superseding decision exists, stop and resolve the conflict before coding.


### D-005 — Offline-first client with server-authoritative synchronization
- **Status:** Approved
- **Decision:** Time By Pass uses a local-first experience on desktop and mobile. The Service Worker/Cache API stores the application shell and static assets; IndexedDB stores local read models, preferences/drafts, synchronization metadata and a durable pending-command outbox. Supabase remains canonical for identity, player progress, shared world state, combat, economy and all authoritative results.
- **Reason:** Improve responsiveness and resilience during intermittent connectivity while preserving cross-device recovery, fair gameplay and data integrity.
- **Constraints:**
  - Local cache is not the canonical save and can be cleared; all valuable player progress must be recoverable from the server.
  - Offline state-changing actions may be queued but are not confirmed until server validation and acknowledgement.
  - Every command that changes authoritative state must synchronize; battle reports are not the only synchronized payload.
  - Commands require idempotency keys, validation and conflict/version handling. The server resolves combat and rewards.
  - Do not assume a maximum of ten battle reports per hour. Ten players is the initial team size, not an hourly request cap.
  - Avoid per-interaction network calls and continuous polling; batch safely and measure actual usage.
  - Implementation requires documented acceptance tests on desktop and mobile before release.


### D-006 — Separate solo-local and group-synchronized gameplay
- **Status:** Approved, with transition policy pending
- **Decision:** Solo-only actions and progression are stored locally in IndexedDB and do not routinely write to Supabase. Actions affecting teams, other players, shared enemies/Bosses, shared discoveries, guilds, common facilities, marketplace, shared economy or persistent shared world state are server-synchronized and authoritative in Supabase.
- **Reason:** Avoid unnecessary backend traffic for private solo play while preserving consistency and integrity for cooperative/shared play.
- **Constraints:**
  - Solo and group state must be explicitly separated and namespaced.
  - A local solo result is not automatically trusted as a group result.
  - Group actions are not confirmed until the server acknowledges them.
  - Solo-local progress is device-bound and may be lost if browser storage is cleared or the device is lost.
  - The solo-to-group import/transfer policy is unresolved and must be decided before implementing any transfer.

### D-007 — Client technology baseline
- **Status:** Approved
- **Decision:** Use React + TypeScript + Vite for the web client, PWA/Service Worker for installability and offline application-shell caching, Dexie over IndexedDB for local persistence, and Supabase for authenticated shared/server-authoritative data.
- **Reason:** A single responsive web codebase for desktop and mobile, with mature tooling for local-first behavior and structured TypeScript domain boundaries.
- **Constraints:** Confirm current package versions and browser support during project bootstrap; do not create framework code until the bootstrap task begins. Keep all styling in the single canonical `src/styles/main.css`.
