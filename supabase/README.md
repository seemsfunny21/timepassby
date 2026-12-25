# Supabase backend

This folder contains versioned Time By Pass database migrations and Edge
Functions for the shared Zelda/Time By Pass Supabase project.

## Target project

The verified shared Supabase project is `zrbmsziipzabnniqcpav` (EU Central). It already contains the Zelda Traveler account/session service and the shared `app-accounts` identity service. This same project also hosts Voltes; Time By Pass therefore uses strictly namespaced tables and never alters existing Zelda or Voltes game-state tables.

The browser uses only the public `sb_publishable_...` key. The service-role key remains an Edge Function secret and must never enter the client build.

## Isolation

- The shared identity is stored in the existing `public.app_account_*` tables.
- Time By Pass membership and game data use `timepassby_*` names.
- Existing Zelda and Voltes tables, authentication functions and game saves are
  not modified by the Time By Pass membership migration.
- Browser clients never receive the service-role key.

## Edge Function authentication

The shared `app-accounts` service issues opaque 64-character hexadecimal
profile tokens, not Supabase Auth JWTs. Time By Pass functions that accept this
session must set `verify_jwt = false` and independently hash the bearer token
and verify it against `public.app_account_sessions` with an unexpired session.
Never treat the profile token as a Supabase JWT or expose the service-role key.

The `timepassby-account` function is deployed (version 1) and supports:
- `session`: validate the shared profile session and return Time By Pass
  membership status and linked application names.
- `activate`: create the Time By Pass membership if it does not exist.

## Deployment

Deploy only to the verified shared project referenced in the project setup
instructions. The Edge Function uses the platform-provided
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` secrets. Keep
`verify_jwt = false` for this function because the shared profile token is an
opaque custom token; the function performs its own session validation.


## Remaining backend work

The shared identity and Time By Pass application membership foundation is
deployed. Character progression tables, team/invitation schema, transactional
solo-to-group import, group departure snapshots and authoritative gameplay
commands are not deployed yet. Do not mark group synchronization complete
until those server functions and end-to-end tests exist.
