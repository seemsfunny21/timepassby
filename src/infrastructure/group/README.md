# Group synchronization boundary

This folder will contain the authenticated Supabase gateway for group commands.

The application-level transition protocol is defined in
src/application/group/group-transition-service.ts. It deliberately depends on
an injected GroupSyncGateway so no client can silently treat local data as
server-confirmed.

The concrete gateway and its server-side transactional functions are not wired
yet. They require a dedicated Time By Pass backend decision, the correct
identity/session contract, database schema, RLS policies and deployed Edge
Functions. Do not point this code at an existing Zelda or Voltes production
project by assumption.

A join must return a validated personal-character snapshot and membership ID.
A leave must return the final authoritative personal-character snapshot.