# Local persistence

Dexie/IndexedDB stores the solo character, ordered solo event history, daily
action pool, group read-model cache, pending commands and rolling backups.

Solo writes are local-only. The backup service creates one snapshot for the
current Athens calendar day at/after 23:50, or catches up the previous day's
missing snapshot on launch. Seven recovery points are retained by default.
The checksum detects accidental corruption only; it is not an anti-cheat
mechanism.

All backup writes and restores use Dexie transactions. Clearing browser/site
data or losing the device can still destroy every local copy.

All user-owned local records are scoped by the shared identity profile ID.
Character queries, daily action pools, gameplay mode, transition locks, last
solo mutation timestamps and backups use separate profile namespaces. The
Dexie v2 upgrade migrates the previous single-profile keys and backup records
to the profile ID on the latest existing character. Never query a character or
backup globally when a profile ID is available.

## Durable command outbox

`command-outbox-service.ts` persists versioned command envelopes before transmission, claims due work with an expiring lease, retries temporary transport failures using bounded exponential backoff with jitter, preserves the same idempotency key across attempts, records definitive server rejections, and only allows cancellation before the first submission. Acknowledged commands are removed only after the authoritative response has been applied to the local read model. `command-sync-service.ts` batches claimed commands through a transport interface, requires exactly one result per command, applies accepted responses before acknowledgement, retains definitive rejections, and retries missing/duplicate responses or local apply failures with the original idempotency key.

The transport is an interface only: no authenticated network sender or server command endpoint is connected yet, so queued commands are not gameplay confirmations. Dexie v3 scopes outbox records by profile ID and keeps legacy unscoped rows rejected under `legacy-unscoped` rather than exposing them to an arbitrary account.


## Legacy daily-action records and D-011

The former 24-action daily pool and 24-move starter journey are legacy prototype mechanics. D-011 replaces them as the intended core gameplay with activity energy and timed travel. Existing profile-scoped records are retained for compatibility; do not delete or reinterpret them as the new energy balance. A versioned, non-destructive migration is required when the replacement gameplay is implemented. The current daily-action service remains in the codebase until that migration and its regression tests are ready; it is not an approved source for new activity-energy rules.
