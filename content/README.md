# Versioned Game Content

Game data belongs in Git and is organized by domain. Keep static definitions separate from player state and multiplayer runtime state.

Planned domains:
- races/: playable races, starting settlements and race-specific definitions.
- creatures/: monsters, lesser chiefs and bosses.
- world/: regions, locations, map points and discovery metadata.
- items/: equipment, consumables, materials and loot tables.
- skills/: active/passive Skills and their rule references.
- quests/: authored and validated generated quest definitions.

Use stable unique IDs. Avoid embedding final balance values until the rules are agreed and validated.
