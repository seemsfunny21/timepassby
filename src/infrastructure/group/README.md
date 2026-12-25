# Group synchronization boundary

The application-level join/leave protocol lives in
src/application/group/group-transition-service.ts. The HTTP adapter in
supabase-group-gateway.ts sends authenticated requests to the two planned
Supabase Edge Function endpoints:
- timepassby-group-join
- timepassby-group-leave

The adapter requires a user access-token provider and a publishable API key.
Never pass a service-role or secret key to the browser.

The Edge Functions, database schema, RLS policies and identity/session
integration are not deployed yet. They require a dedicated Time By Pass backend
decision. Do not point this adapter at an existing Zelda or Voltes production
project by assumption.

A join is complete only after the server confirms the full local event sequence,
character snapshot and membership ID. A leave is complete only after the server
returns the final authoritative personal-character snapshot. Network failures
retain the same local idempotency key so the exact command can be retried.