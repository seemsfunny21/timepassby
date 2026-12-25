# AI Project Context Protocol

This file is the entry point for any AI assistant or developer agent working on Time By Pass.

## Mandatory reading order

1. `README.md` — project status and entry points.
2. `docs/MASTER-DESIGN.md` — approved gameplay rules and product intent.
3. `docs/ARCHITECTURE.md` — technical boundaries, data ownership and security.
4. `docs/DEVELOPMENT-CONVENTIONS.md` — repository, CSS and documentation rules.
5. `docs/DESIGN-SYSTEM.md` — required for any visual/UI work.
6. `docs/DECISIONS.md` — approved decisions, rationale and superseded rules.
7. The relevant feature specification and its code/tests/migrations.

Read only the relevant feature documents and code in depth after loading the project-wide constraints. Re-open current repository files on each new task; do not rely only on chat memory or an earlier snapshot.

## Non-negotiable project constraints

- One canonical shared stylesheet at `src/styles/main.css`; no independent feature/component stylesheets or scattered inline styling without an approved ADR.
- GitHub stores source, static assets, versioned rules/content/configuration, migrations, tests and Markdown.
- Supabase stores dynamic player data, private data, mutable shared world state and transactional runtime records.
- Never store secrets, credentials, tokens or private runtime records in Git.
- Every meaningful folder/feature has Markdown documentation.
- Update documentation and tests with implementation changes.
- Preserve approved game rules and identify conflicts before coding.
- Server-side rules remain authoritative. AI cannot directly bypass validation, authorization, RLS or economy/combat logic.
- Do not claim code, migrations or tests exist unless verified in the repository or by an actual test run.

## Conflict resolution

If two documents or code paths disagree:
1. Identify the exact conflicting sources.
2. Determine whether one decision is explicitly superseded in `DECISIONS.md`.
3. If not, stop before implementation and ask for a decision or present a minimal proposal.
4. Once resolved, update the authoritative documents and decision log in the same change.

## Required completion report

For every implementation task, report:
- Files created/changed.
- User-visible behavior or system behavior changed.
- Database/migration impact, if any.
- Tests actually run and their results.
- Known limitations and unverified assumptions.
- Relevant commit reference.


## Offline-first architecture requirements

Before any client persistence, Service Worker, synchronization or combat-command task, also read:
- `docs/OFFLINE-FIRST-ARCHITECTURE.md`

Treat these as mandatory:
- Cache API is for application/static assets; IndexedDB is for local read models and the durable command outbox.
- Supabase remains canonical for shared and authoritative game state.
- Offline commands remain pending until server validation; never present unconfirmed combat/rewards as completed.
- All accepted state-changing commands synchronize, not only battle reports.
- Use idempotency, entity versions, transactional server updates and explicit conflict handling.
- Do not assume ten players means at most ten battle reports per hour.
- Verify offline, reconnect, retry, account-switch and ten-player concurrency acceptance tests before claiming completion.


## Solo and group data boundary

- Solo-only gameplay and progression are device-local in IndexedDB and must not send routine writes to Supabase.
- Group/shared gameplay changes are sent to Supabase and confirmed by server acknowledgement.
- Explicitly classify each gameplay command as solo-local or group/shared.
- Never let a solo-local action mutate shared group/world state.
- Never treat local group-mode writes as authoritative.
- One character and one continuous progression track apply in both modes; follow D-008 for joining/leaving a group.
- Solo saves and nightly recovery snapshots remain local-only; group changes require server acknowledgement.
- Never activate group membership before the server validates and commits the local character import. Never resume solo writes after departure until the final server snapshot is received.
- For details and acceptance tests, read `docs/OFFLINE-FIRST-ARCHITECTURE.md`.


## Legacy daily movement pool (D-009; superseded by D-011)
- The 24-action movement pool and its midnight reset are retained only for compatibility with the legacy prototype and existing local records.
- Do not use this pool as the new activity-energy system or extend it into new gameplay.
- The local backup schedule remains daily at/after 23:50 `Europe/Athens`; it is no longer defined as preparation for a movement-pool reset.
- Use the IANA timezone database via `Intl.DateTimeFormat`; never hardcode UTC+2/UTC+3 offsets.


## Shared account authentication constraint

The verified shared identity service is `app-accounts` in Supabase project
`zrbmsziipzabnniqcpav`. It issues opaque 64-character hexadecimal profile
tokens stored hashed in `public.app_account_sessions`; these are not Supabase
Auth JWTs. Time By Pass Edge Functions must validate the token server-side
against that table and must not assume `auth.uid()` or JWT claims. The
`timepassby-account` function is deployed with `verify_jwt = false` because
it performs this explicit validation. Never expose the service-role key.
Existing Zelda player tokens are a separate credential and must be linked
through a verified one-time pairing flow, not by collecting or storing the
player's Zelda PIN/password in Time By Pass.


## Current approved gameplay direction — D-011
- Read `docs/features/WORLD-MAP-AND-ACTION-ECONOMY.md` before any map, movement, activity-energy, encounter, lair or combat-cost work.
- D-011 supersedes D-009's 24-movement-action gameplay loop and the 24-move common-map gate. Do not extend the old movement pool as the new energy economy.
- The approved map is hybrid: free map inspection, explicit interaction points, route/terrain-aware travel with time cost; travel does not spend activity energy.
- Group activities use a shared, server-authoritative energy reserve. Solo and shared energy/state must remain separated under D-006/D-008.
- The old 24-move starter journey is legacy prototype only. Preserve existing saves; any migration must be versioned and non-destructive.
- Exact energy capacities/costs, travel formula, ambush rates and lair cooldowns remain open; do not invent numeric rules.


## v0.4 solo world slice
- Implemented: `src/domain/world/world-map.ts`, `src/domain/world/world-state.ts`, `src/domain/world/dynamic-threats.ts`, `src/domain/actions/activity-energy.ts`, `src/domain/actions/group-energy.ts`, `src/application/world/solo-world-service.ts`, `src/components/WorldMapPanel.tsx`.
- The first playable loop is solo-local only. It supports route-bound timed travel, 12/day provisional activity energy, 1-energy search/gather, 2-energy battle start, combat rounds, XP/gold/material rewards, defeat retreat, deterministic dynamic patrols, warned route ambushes and Wolf Den sealing.
- Group energy is a pure domain ledger only. Do not claim multiplayer world state or group battles work; those require a namespaced server schema, transactional Edge Function and deployment/end-to-end tests.
- Preserve the old 24-action data as legacy backup compatibility; never use it for new world actions.
