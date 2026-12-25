# World domain

Contains versioned static world content and pure world-state models.

- `world-map.ts`: locations, route graph, travel durations, enemy definitions.
- `world-state.ts`: validated defaults and read models for per-character world state.
- Static definitions belong in GitHub; personal solo world state is stored in the character's local IndexedDB save.
- Shared world state must be moved to server-authoritative storage before multiplayer features are enabled.
