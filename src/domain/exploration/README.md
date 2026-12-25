# Starting exploration route

## Purpose
Provide the first solo movement loop between character creation and the
future common world map.

## Rules
- The player begins in their Homeland.
- Each expedition step consumes one daily action.
- The first 24 expedition steps are personal progression and are saved locally
  under D-006.
- Every fourth step reveals a new versioned landmark.
- The 24th step reveals the common-map gate and unlocks the common map.
- This route does not yet implement free travel between discovered locations,
  map rendering, random encounters, combat or item/XP rewards. The first
  starter quest is a derived view over this route: it tracks 24 moves and six
  revealed landmarks, and grants only the already-defined common-map access.

## Data ownership
The route and its landmark descriptions are static versioned content in Git.
The character's movement count, current location and discoveries are part of
the solo-local character payload and event history in IndexedDB. No Supabase
request is made for solo movement.

## Authority boundary
The more specific D-006 rule controls solo movement: it is local-only.
Any future group/shared movement or world mutation is server-authoritative.
Before a solo character joins a group, the server validates the imported
character snapshot and ordered event history according to D-008.

## Tests
Run npm test. Tests cover milestone reveals, map-unlock threshold and
unknown-location fallback.
