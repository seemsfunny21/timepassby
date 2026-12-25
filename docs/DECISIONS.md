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
