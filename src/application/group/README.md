# Group mode transitions

Group entry and exit are application-level use cases, not UI rules. They depend
on the GroupSyncGateway interface and persist an idempotency key plus a pending
transition in IndexedDB before the network call. A retry reuses the same key.
Solo writes are blocked until the server confirms the full import or returns
the final authoritative personal-character snapshot on departure.

The Supabase HTTP adapter is in src/infrastructure/group. The profile-scoped durable command outbox is in src/infrastructure/local/command-outbox-service.ts; it provides persistence, leases, retry scheduling and idempotency-key retention but is not yet wired to an authenticated sender. The server-side Edge Functions, schema, RLS and account-session integration remain pending.

## Verification
- `group-transition-service.test.ts` exercises confirmed join, failed-import retry with the same idempotency key, incomplete server acknowledgement, confirmed departure and failed departure.
- Tests use fake IndexedDB and do not call a live Supabase project.
