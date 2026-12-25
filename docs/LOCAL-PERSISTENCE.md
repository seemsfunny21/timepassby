# Local persistence implementation

## Scope of this foundation

This implementation establishes the browser-side storage boundary:
- Dexie/IndexedDB for local character saves, solo event history, daily actions and rolling backups.
- 24 daily actions reset at 00:00 in Europe/Athens.
- One local backup snapshot at 23:50 Athens time, with catch-up on next launch if the previous day's backup was missed.
- Each backup includes the character save, ordered solo event history and the daily action pool as it existed for that backup day.
- A missed previous-night backup is created before the next-day action pool is refreshed, preserving the previous day's stored action count.
- Seven recent recovery points are retained.
- Backup writes and restores run in IndexedDB transactions.
- The PWA precaches the built application shell and versioned static assets.

## Important limits

The checksum is an accidental-corruption check only; it is not cryptographic proof of player actions. The backup is local-only and is not a cloud backup. Browser storage can be cleared or lost with the device. A backup cannot recover from total device/site-data loss.

## Group transition boundary

The application-level join/leave protocol is defined in src/application/group/group-transition-service.ts and requires an injected GroupSyncGateway. The authenticated HTTP adapter for Supabase Edge Functions exists in src/infrastructure/group/supabase-group-gateway.ts and requires a Time By Pass access-token provider plus a publishable key. The Edge Functions, database schema, RLS policies and identity/session integration are not deployed yet. The approved target is the existing Zelda Supabase project, but its exact project ID has not been identified among the currently connected project references. The Zelda identity specification also describes a custom account/session flow; its token contract must be inspected before implementing Edge Function authentication. Do not guess a production target.

## Verification

Run:
- npm run typecheck
- npm test
- npm run build

CI repeats all three checks on pushes and pull requests.