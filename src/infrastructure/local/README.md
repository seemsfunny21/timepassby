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
