# Time By Pass — Technical Architecture

## Source of truth
GitHub is the primary source for application code, shared styles, static assets, versioned game content, schemas and Markdown documentation. Changes should be committed in small, reviewable stages.

## Front end
- Keep one central style.css for design tokens, typography, cards, buttons, layout and responsive behavior.
- Keep the map as the primary interface. Information and actions use reusable cards.
- Organize future modules by domain rather than duplicating styles per screen.
- Keep game rules separate from presentation code.

## Offline-first data
- Cache API: application shell and static assets.
- IndexedDB/Dexie: local player state, solo progress, cached content and pending actions.
- Action queue: retain offline actions and reconcile them when connectivity returns.
- Solo battles, missions, exploration and progression must remain playable locally without requiring Supabase.

## Shared multiplayer state
Supabase is reserved for server-authoritative shared state:
- parties and invitations;
- group battles and shared bosses;
- group missions and exploration;
- shared discoveries and rewards;
- shared economy and other persistent world changes.

A client must not be trusted to authoritatively decide shared combat outcomes, currency balances or shared-world mutations.

## AI content pipeline
AI-generated content is a proposal, not trusted game state. A deterministic Game Rules Engine validates IDs, uniqueness, allowed schemas, balance ranges, rarity, drop probabilities and combat compatibility before content is published.

## Repository organization
- /docs/: design decisions, architecture, rules and release notes.
- /content/: versioned static game data grouped by domain (races, creatures, world, items, skills, quests).
- /src/: application modules as the prototype grows.
- /assets/: images, icons, audio and other static assets.
- Root index.html, style.css and app.js remain the lightweight prototype entry points until a build system is deliberately introduced.

## Explicit non-goals for the current prototype
No production combat engine, account system, cloud persistence, AI generation service or Supabase schema is claimed to exist yet. Do not connect or modify a Supabase project until the shared-state implementation stage is ready.
