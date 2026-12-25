# Time By Pass — Game Design

## Identity
Time By Pass is an original High Fantasy RPG with its own setting, lore, map, characters, factions, rules and visual identity. It is separate from Zelda Traveler and must not reuse Zelda-specific content.

## World map and navigation
- The world map is the primary screen and full-screen background.
- Four starting settlements are placed on the left side: Humans, Elves, Dwarves and Orcs.
- The Great Chief is based in the central castle.
- Lesser chiefs and monsters are distributed across the world.
- The player travels freely from one map point to another. Travel itself does not consume energy.
- Energy is consumed by activities. Exact energy capacity, regeneration and activity costs are not yet locked.
- Selecting a point opens a card; map interaction is not real-time action combat.

## Hero
The hero portrait opens the profile card. The profile is the central place for level, race, equipment/items, active skills, party and progression. Race selection and character creation still need implementation; the prototype must not silently assign a race.

## Skills and combat
- The player configures up to five active Skills in the profile.
- When the player presses Attack, the game automatically chooses the strongest available attack among the active Skills.
- In a party attack, the whole party participates, including members who are offline.
- Each party member's damage is calculated separately and then aggregated against the enemy's shared health.
- Enemy cards show level, characteristics, estimated difficulty, possible rewards and possible loot.
- Exact combat formulas, statistics, damage, energy costs, defeat consequences and reward balance remain pending. Do not invent final values.

## Exploration
Exploration can produce random events, puzzles, secret passages, traps, ambushes, monsters and enemy groups, NPCs, information, stories, quests, treasures, rare items and hidden locations.

For a shared discovery:
- Every participating member receives the basic reward.
- The player who triggered the discovery receives extra XP, coins, a unique First Discoverer title and a special bonus.
- The discovered location is revealed to all relevant players.

## AI and Infinite Creation
Use a hybrid model:
- AI Creator proposes and generates original names, concepts, descriptions, stories, appearances, variations and new entities.
- Game Rules Engine assigns and validates numerical properties: level, damage, defense, rarity, acquisition probabilities, balance and combat compatibility.
- Every generated item, enemy, boss or ability receives a permanent unique ID.
- Generated content must pass uniqueness, balance and compatibility checks before entering live game data.

## Long-term world scope
The agreed direction includes multiple deities and faiths; branching stories and endings; AI-created and effectively unbounded quests; permanent world changes; dynamically expanding regions and dimensions; conquest and new kingdoms; multiple currencies and exchange rates; a dynamic economy; full guild systems; combined world-event triggers; and an autonomous world.

These are approved design goals, not claims that the systems already exist.
