# Offline-First Architecture

**Status:** Approved architecture direction  
**Scope:** Time By Pass desktop and mobile web clients, local persistence, synchronization and server-authoritative gameplay.

## 1. Goal

The application should feel fast and remain useful when connectivity is intermittent. Each device keeps the application shell, static assets and a local working copy of the data it needs. The server remains authoritative for shared state, security-sensitive changes, combat outcomes and rewards.

**Offline-first does not mean client-authoritative.** Local data improves availability and responsiveness; it does not become the trusted source for shared game results.

## 2. Storage responsibilities

### Browser Cache API / Service Worker

Use the Cache API, controlled by a Service Worker, for:
- the application shell and versioned build assets;
- fonts, icons and static images;
- versioned static game definitions that are safe to distribute;
- explicitly cacheable public read resources.

Cache entries are disposable and must be reconstructible from the deployed application. Use versioned cache names and remove obsolete caches during activation. Do not treat the Cache API as a database or store authoritative player progress in it.

### IndexedDB

Use IndexedDB as the device's durable local working store for:
- the latest synchronized player profile and character snapshot;
- locally available inventory, equipment, quest and map read models;
- cached team and world summaries needed by the interface;
- pending commands and their idempotency identifiers;
- synchronization cursors, entity versions and conflict metadata;
- local drafts and preferences that do not need immediate server authority.

Local records must be scoped by authenticated identity and application membership. On logout or account switch, sensitive local records must be isolated and cleared according to a documented retention policy. Never put secrets, service-role credentials or trusted authorization decisions in local storage.

IndexedDB can be cleared by the browser or user. It is not a backup and cannot replace server persistence.

## 3. Data ownership

| Data | Canonical owner | Device copy |
|---|---|---|
| Application code, static art, fixed definitions and approved content | GitHub / deployed asset host | Cache API |
| UI preferences and unsent drafts | Device, unless explicitly synced | IndexedDB |
| Player identity and membership | Supabase Auth / database | Session plus minimal local view |
| Character, progression, inventory, wallet and equipment | Supabase | IndexedDB read model |
| Team membership, invitations and shared facilities | Supabase | IndexedDB read model |
| Enemy/Boss HP, battle state and combat results | Supabase | IndexedDB read model / battle report cache |
| Shared world, discoveries, quests and event history | Supabase | IndexedDB read model |
| Pending player commands | Device queue until accepted | IndexedDB outbox |

A local copy is a cache/read model, not an independent competing source of truth.

## 4. Offline behavior

When disconnected, the client may:
- open the cached application shell;
- display the latest locally stored player, inventory, map, quest and team information;
- let the player inspect information and prepare local drafts;
- let the player prepare eligible game commands for later submission, clearly marked **Pending sync**.

The client must not claim that a server-authoritative action has succeeded before the server confirms it. Actions that consume shared resources, alter shared state, change balances, grant rewards, invite members or affect combat are not final while offline.

Where a command is queued offline, show its pending state and allow safe cancellation only while it has not been submitted. Do not optimistically spend authoritative currency or grant authoritative loot.

## 5. Command outbox and synchronization

State-changing actions use a durable IndexedDB outbox:
1. Create a unique command ID/idempotency key on the device.
2. Persist the command locally before attempting network transmission.
3. When online, submit it to the appropriate authenticated server command handler.
4. The server validates identity, membership, permissions, current versions, costs, limits and game rules.
5. The server commits the state transition and its audit/ledger records atomically.
6. The client records the acknowledgement, removes the pending command and applies the authoritative response.
7. If the response is lost, retry with the same idempotency key; the server returns the original outcome rather than executing twice.

Commands must carry a schema/version and the minimum expected entity version needed for conflict detection. The server must reject, rebase or request player resolution for stale commands; it must never silently overwrite newer shared state.

Synchronize in batches where safe. Do not send a request for every UI interaction, animation, tab switch or local read. Reconnect, foreground activation and explicit critical actions may trigger synchronization. Use bounded retry with backoff and jitter; do not create an aggressive polling loop.

## 6. Combat and battle reports

Combat remains server-authoritative because multiple players can attack the same persistent enemy or Boss.

- A player submits one team-attack command; the server snapshots the eligible team, character builds, active skills, equipment, enemy version and ruleset.
- The server resolves the complete attack and commits enemy HP, contribution, costs, XP, loot and ledger entries transactionally.
- The server returns a compact, versioned battle report. The client stores that report locally for fast viewing and history.
- If the device is offline, an attack may remain queued, but no battle outcome is calculated or confirmed locally.
- If two or more attacks arrive concurrently, the server serializes or safely reconciles them using transactions and version checks.
- Repeated delivery of the same command must not create another attack or another reward.

Battle reports are an important synchronization payload, but **they are not the only data that synchronizes**. Every accepted state-changing command and its authoritative result must synchronize. Reads can be refreshed selectively and batched.

## 7. Ten-player target and request volume

The initial target is a team of up to 10 players. Ten players each submitting one attack around the same time may produce up to ten incoming attack commands, unless the client/server transport safely batches them. This is not a hard limit of ten reports per hour: players can spend accumulated movement points and perform multiple actions, so actual command volume depends on play behavior.

A team attack is one logical command and one authoritative battle resolution, even when it includes actions from multiple team members. The architecture should optimize for:
- one command per logical action, not one request per UI event;
- batched synchronization of independent commands where ordering permits;
- one transactional battle resolution and one report per accepted attack command;
- no per-player polling loop;
- selective refresh and optional Realtime notifications only where they materially improve the experience.

Measure actual command counts, report sizes, database reads/writes, function invocations and Realtime traffic during tests with ten players. Do not claim a fixed hourly maximum before those measurements exist.

## 8. Conflict, recovery and device changes

- The server wins for shared game state and all authoritative balances/results.
- Local preferences and unsent drafts remain device-owned unless the user chooses to sync them.
- Conflicting pending commands receive an explicit rejected/conflict status and a useful explanation; they are not silently discarded.
- A device can rebuild its local read model by downloading the latest authorized snapshot and then applying newer server events.
- A new device must recover player progress from the server after authentication; it must not depend on another device's cache.
- On logout, account switching or revoked membership, prevent the previous account's local data from being shown to the next account.
- If storage quota is exceeded or IndexedDB is unavailable, degrade gracefully to online operation and report that offline persistence is unavailable.

## 9. Security and integrity

- All authorization, game rules, costs, combat, rewards and shared-state mutations are validated on the server.
- Treat every local record and queued command as untrusted input.
- Enforce RLS and server-side authorization for every read/write path.
- Use idempotency keys, immutable ledgers, entity versions and transactional updates.
- Never put secrets or service-role keys in browser code, Cache API or IndexedDB.
- Do not trust client timestamps for rewards, cooldowns or hourly action limits; use server time.
- Clear or isolate local user data on logout and membership changes.

## 10. Acceptance tests before release

1. First online visit installs the Service Worker and caches the application shell.
2. A repeat visit opens the shell while offline.
3. Cached profile and read-only game screens remain usable offline.
4. A queued command survives refresh and browser restart.
5. Reconnection submits the command and receives one authoritative result.
6. Retrying after a simulated lost response does not duplicate the action or reward.
7. Two devices attacking the same enemy cannot overwrite each other's damage.
8. A stale command is rejected or reconciled visibly.
9. Account switching never exposes the previous account's cached data.
10. Clearing browser storage does not destroy server-side player progress.
11. Desktop and mobile browsers pass the same core offline/sync scenarios.
12. Ten-player concurrency tests measure actual database, function and Realtime usage.

## 11. Implementation boundary

This document approves the architecture and acceptance criteria only. It does not mean a Service Worker, IndexedDB layer, sync engine, database schema or combat endpoint has already been implemented. Framework selection, browser support matrix, data schemas and Supabase command contracts must be settled before implementation.


## 12. Solo mode versus group mode

Time By Pass has two persistence modes. The client must know which mode an action belongs to before choosing its persistence path.

### Solo mode — device-local

- Solo-only actions, solo encounters, personal exploration that has no shared-world effect, and solo progression are stored in IndexedDB.
- Solo-only actions do not call Supabase merely to save each action or refresh a personal solo state.
- The client may use local deterministic game rules for solo play, but local results are explicitly classified as device-local and are not authoritative shared-world results.
- Static rules/content are loaded from the versioned application bundle/cache.
- The player must be warned that clearing browser storage, losing the device or using another device can lose solo-only progress unless an explicit export/backup mechanism is later designed.
- Solo mode must not silently write a copy of every local event to Supabase; doing so would defeat the agreed separation.

### Group mode — server-synchronized

- Actions that affect a team, another player, shared enemy/Boss HP, shared discoveries, common facilities, guilds, marketplace, shared economy or persistent shared world state must be sent to Supabase.
- The server validates and commits these actions. Group results and battle reports are cached in IndexedDB after acknowledgement.
- Team invitations, acceptance, membership, leadership and shared rewards are always server-side.
- A player may continue reading the latest cached group data offline, but new group actions remain pending until the server can accept them.

### Mode boundary

Solo and group data must be explicitly classified and stored separately in local schemas/namespaces. A solo action must never accidentally trigger a network write. A group action must never be treated as final using only a local write.

**Unresolved before implementation:** the project must decide whether solo-earned character progression/items can be imported into group mode. If import is allowed, define a server validation and anti-cheat policy; never trust an arbitrary client-submitted solo balance, level, item or reward. If import is not allowed, solo and group progression must remain separate character/progression tracks. Do not implement this transition until the rule is approved.

## 13. Revised acceptance tests for solo/group separation

1. A solo action creates/updates only IndexedDB records and causes no Supabase request.
2. Restarting the browser preserves solo progress on that device.
3. Group actions are sent to the server and only become confirmed after acknowledgement.
4. Offline group actions remain pending and cannot grant authoritative rewards locally.
5. A solo action cannot mutate group inventory, shared currency, team state or shared world state.
6. Group state received from the server is cached locally without becoming client-authoritative.
7. Switching accounts or clearing site data follows the documented local-data retention warning.
8. No solo-to-group import path exists until its validation/transfer policy is approved.
