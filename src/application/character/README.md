# Character onboarding

## Purpose
Create the account's single level-one character and persist it as a solo-local
save. The same character record is later imported into group mode through the
D-008 server-confirmed transition protocol.

## Initial roster
The first playable catalog contains the four example races and classes from
the Master Design. Catalog IDs and schema versions are stable. This starter
roster is not the final balance pass: racial modifiers, class bonuses, skill
trees, derived combat resources and progression formulas remain unimplemented
until their rules are approved.

## Data ownership
- Catalog definitions and schema live in Git.
- Character save and character.created event live in IndexedDB during solo.
- Character creation makes no Supabase gameplay write.
- profileId scopes character lookup, local mode, action pool and backups.

## Invariants
- Exactly one local character per shared profile.
- Character starts at level 1 with 0 XP and neutral base attributes of 10.
- All eight equipment slots exist and start empty.
- No racial/class stat modifiers are applied in this foundation.
- The server must validate the complete local history and character snapshot
  before any future group activation.

## Tests
Run npm test. Tests cover catalog IDs, neutral attributes, creation,
validation, duplicate prevention and isolation between profiles.
