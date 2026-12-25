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
- **Status:** Approved; transition details superseded and completed by D-008
- **Decision:** Solo-only actions and progression are stored locally in IndexedDB and do not routinely write to Supabase. Actions affecting teams, other players, shared enemies/Bosses, shared discoveries, guilds, common facilities, marketplace, shared economy or persistent shared world state are server-synchronized and authoritative in Supabase.
- **Reason:** Avoid unnecessary backend traffic for private solo play while preserving consistency and integrity for cooperative/shared play.
- **Constraints:**
  - Solo and group state must be explicitly separated and namespaced.
  - A local solo result is not automatically trusted as a group result.
  - Group actions are not confirmed until the server acknowledges them.
  - Solo-local progress is device-bound and may be lost if browser storage is cleared or the device is lost.
  - The one-character transition and import protocol is defined by D-008; follow that decision rather than creating separate progression tracks.

### D-007 — Client technology baseline
- **Status:** Approved
- **Decision:** Use React + TypeScript + Vite for the web client, PWA/Service Worker for installability and offline application-shell caching, Dexie over IndexedDB for local persistence, and Supabase for authenticated shared/server-authoritative data.
- **Reason:** A single responsive web codebase for desktop and mobile, with mature tooling for local-first behavior and structured TypeScript domain boundaries.
- **Constraints:** Confirm current package versions and browser support during project bootstrap; do not create framework code until the bootstrap task begins. Keep all styling in the single canonical `src/styles/main.css`.


### D-008 — One character with local solo saves and server-synchronized group mode
- **Status:** Approved
- **Decision:** A player has one character and one continuous personal progression track in both solo and group play. In solo mode, personal progression is saved locally in IndexedDB without routine Supabase writes. A local backup snapshot is created once each night ahead of the player's next 24-hour action-renewal boundary, retaining earlier recovery points. Before joining a group, the client pauses solo mutations and synchronizes a consistent local snapshot to the server; the group membership becomes active only after server validation and acknowledgement. While in a group, group/shared changes are server-authoritative. When leaving, the server confirms the membership transition and returns the final authoritative personal-character snapshot; local solo saving then resumes.
- **Reason:** Preserve one continuous character and avoid maintaining duplicate solo/group progression, while keeping solo play inexpensive and shared play consistent.
- **Constraints:**
  - Solo actions and nightly backups do not send routine progress writes to Supabase.
  - The nightly backup is local-only, atomic, retains prior recovery points and is attempted on next launch if the browser missed its scheduled time. Background execution while closed is best-effort.
  - Local backup snapshots do not protect against clearing browser/site data or losing the device; portable export/restore is not approved by this decision.
  - Joining a group is blocked until the server validates and commits the local snapshot. Failed imports leave the player in solo mode with the local save intact.
  - The server validates schema/ruleset versions, ownership, progression plausibility, item definitions, limits and duplication. Offline-generated history cannot be cryptographically proven; anti-cheat validation must account for that limitation.
  - Group departure is not complete until the server confirms it and provides the final personal-character snapshot. Offline departure remains pending; do not resume solo writes from stale group data.
  - Use idempotency keys, entity versions and transactional server updates for both transitions.
  - The backup is scheduled relative to the 24-hour action-renewal boundary; this decision does not settle fixed-reset versus rolling-renewal timing.


### D-009 — Fixed daily action reset at Athens midnight
- **Status:** Superseded for core gameplay by D-011 (legacy prototype data retained)
- **Decision:** The player has a daily pool of up to 24 movement actions. The pool refills to 24 at 00:00 every calendar day in the `Europe/Athens` time zone. Unused actions do not carry over. Actions may be spent individually or in batches.
- **Reason:** A predictable shared daily boundary for all players in the game's configured time zone.
- **Constraints:**
  - Calculate the day key and next reset using the IANA `Europe/Athens` time zone, never the device's arbitrary local timezone or a fixed UTC offset.
  - Handle daylight-saving changes by calendar date/time-zone rules.
  - Do not implement rolling per-action 60-minute replenishment.
  - The nightly solo backup runs at 23:50 `Europe/Athens`, before the 00:00 reset.


### D-010 — Account-scoped local character and solo state
- **Status:** Approved implementation invariant derived from D-008.
- **Decision:** The browser stores one local character per shared identity profile. Character lookup, daily action pool, gameplay mode, group-transition lock, last solo mutation timestamp and nightly backups are namespaced by profile ID. Switching accounts in the same browser must never reveal or mutate another account's local save.
- **Reason:** The shared identity permits multiple accounts to use the same browser. Global IndexedDB lookups or keys would otherwise mix private character state.
- **Migration:** Dexie v2 migrates the former single-profile metadata/action keys and backup records to the profile ID on the latest existing character. Older backups derive their profile ID from their embedded character.
- **Constraints:** Profile IDs are ownership selectors, not authorization proofs for future server commands. Server-side group imports still validate the authenticated profile independently.


### D-011 — Hybrid world map, timed travel and activity energy
- **Status:** Approved design baseline; numerical balancing and implementation pending.
- **Decision:** Replace the fixed 24-movement-action loop with a hybrid world map. Players may freely inspect and navigate the map interface, while meaningful interactions occur at explicit location/encounter points. Roads, terrain, distance and discovery determine valid routes. Actual travel takes time based on route distance and conditions, but does not consume activity energy. Energy is spent on meaningful activities such as battles, exploration, gathering and special interactions.
- **Decision — group energy:** Group activities/battles spend one shared team reserve per accepted logical group action, not one charge per member. The reserve receives daily baseline replenishment and additional energy from qualifying activities/rewards. If it is insufficient, eligible personal energy may be used or the team may earn more through special activities. All shared reserve changes require a transparent ledger and server-authoritative validation.
- **Decision — encounters:** The world combines inspectable enemy encounters, where the player sees available information before opting in, with contextual ambushes governed by fair, testable rules.
- **Decision — enemy presence:** The world combines persistent lairs/strongholds with dynamic patrols, roaming enemies, rare creatures and bosses.
- **Decision — lair lifecycle:** Ordinary lairs can repopulate after a cooldown. Special quests/events can permanently destroy, seal, liberate, occupy or otherwise transform selected lairs. Shared transformations are recorded in world history and alter future world content.
- **Reason:** Make the world map the central gameplay environment and replace repetitive movement clicks with meaningful choices, discovery, risk, cooperation and persistent consequences.
- **Supersedes:** The pure node-to-node movement selection and instant/free travel selection from the preceding design discussion; D-009's 24 daily movement actions as the core action economy; and the former 24-move gate as the intended route to the common map.
- **Constraints:**
  - Map browsing and ordinary safe inspection are not charged as activities.
  - Travel duration, personal energy capacity/regeneration, group reserve capacity/baseline, activity costs, personal contribution conversion, ambush probabilities, lair cooldowns and permanent transformation conditions remain open numerical/design details.
  - Do not reuse the former 24-action pool as activity energy without a separate approved rule.
  - Preserve existing local saves and legacy journey history; migration must be versioned and non-destructive.
  - Solo-only state remains local. Group/shared energy, shared encounters and persistent shared world transformations are server-authoritative.
  - AI-generated map/encounter content must pass deterministic schema, balance, permission and economy validation.
  - No feature is considered implemented until code, tests and runtime verification exist.
