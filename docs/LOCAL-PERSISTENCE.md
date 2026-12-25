# Local persistence implementation

## Scope of this foundation

This implementation establishes the browser-side storage boundary:
- Dexie/IndexedDB for local character saves, solo event history, daily actions and rolling backups.
- Solo exploration steps are appended to the ordered character event history and consume the profile-scoped daily action pool atomically.
- Every character, daily-action pool, mode flag, transition lock and backup is scoped by the shared profile ID; account switching in one browser cannot expose another profile's save.
- Dexie v2 migrates the original single-profile keys and backups into the matching profile namespace.
- 24 daily actions reset at 00:00 in Europe/Athens.
- One local backup snapshot at 23:50 Athens time, with catch-up on next launch if the previous day's backup was missed.
- Each backup includes the character save, ordered solo event history and the daily action pool as it existed for that backup day.
- A missed previous-night backup is created before the next-day action pool is refreshed, preserving the previous day's stored action count.
- Seven recent recovery points are retained.
- Backup writes and restores run in IndexedDB transactions.
- The PWA precaches the built application shell and versioned static assets.

## Initial exploration

The initial solo route contains six versioned landmarks after the Homeland. One movement step costs one daily action; every fourth step reveals a landmark, and step 24 opens the common-map gate. This is a starter route/content implementation, not the full dynamic world map. Free travel between discovered locations, quests, encounters, combat and rewards are not implemented yet.

## Important limits

The starter character catalog contains four provisional races and four provisional classes from the Master Design examples. All seven base attributes start at 10; racial/class bonuses and derived combat formulas are not applied until the balance ruleset is approved.

The checksum is an accidental-corruption check only; it is not cryptographic proof of player actions. The backup is local-only and is not a cloud backup. Browser storage can be cleared or lost with the device. A backup cannot recover from total device/site-data loss.

## Group transition boundary

The application-level join/leave protocol is defined in src/application/group/group-transition-service.ts and requires an injected GroupSyncGateway. The authenticated HTTP adapter for Supabase Edge Functions exists in src/infrastructure/group/supabase-group-gateway.ts and requires a Time By Pass access-token provider plus a publishable key. The shared project `zrbmsziipzabnniqcpav` has been verified from its existing Zelda and `app-accounts` tables/functions. The additive `timepassby_memberships` table and `timepassby-account` Edge Function are deployed. The group join/leave Edge Functions, game tables, team/invitation schema and server-side validation are still pending.

## Verification

Run:
- npm run typecheck
- npm test
- npm run build

CI repeats all three checks on pushes and pull requests.