# Group mode transitions

Group entry and exit are application-level use cases, not UI rules. They depend
on the GroupSyncGateway interface and persist an idempotency key plus a pending
transition in IndexedDB before the network call. A retry reuses the same key.
Solo writes are blocked until the server confirms the full import or returns
the final authoritative personal-character snapshot on departure.

The Supabase HTTP adapter is in src/infrastructure/group. The server-side
Edge Functions, schema, RLS and account-session integration remain pending.