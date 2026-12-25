# World Map, Travel, Encounters and Energy

**Status:** Approved design baseline (D-011)  
**Scope:** Hybrid world-map navigation, travel time, solo/group activity energy, enemy encounters and lair lifecycle.  
**Implementation status:** Specification only. The map, travel simulation, energy economy and encounter gameplay are not yet implemented.

## 1. Product intent

The world map is the main game environment, not a reward screen unlocked after a fixed number of clicks. The player should have reasons to inspect locations, choose destinations, encounter threats, discover secrets, cooperate and return to see how the world has changed.

The game remains a card-based High Fantasy RPG. This specification does not introduce real-time action combat or 3D movement.

## 2. Hybrid map and travel

- The world is presented as an explorable map with roads, terrain, distances and named locations.
- The player can inspect and navigate the map freely; map browsing itself does not spend activity energy.
- Important interactions are anchored to explicit location/encounter points rather than arbitrary pixels on the map.
- Travel follows the world geography and available roads/routes. Not every location is directly reachable from every other location.
- Travel time depends on route distance and relevant world conditions. Travel is not an energy cost.
- Known locations remain visible. New routes and locations are revealed through discovery, quests, requirements or world events.
- Some routes may require an item, quest completion, access permission or other explicit condition.
- Exact travel-time formula, speed modifiers, interruption rules and fast-travel policy remain open for a later balancing decision.

This hybrid choice supersedes the earlier pure node-to-node movement selection. It also supersedes the earlier assumption that travel is entirely instantaneous. The player can freely inspect the map, but an actual journey has duration.

## 3. Activity energy

Energy is spent on meaningful activities, not on opening or browsing the map and not as a travel toll.

Examples of energy-consuming activities include:
- initiating or participating in a battle;
- searching or exploring a location;
- gathering resources;
- undertaking special location activities;
- attempting certain puzzles or other explicitly costed interactions.

Simple inspection, map browsing, ordinary dialogue and visiting a safe settlement are not automatically charged. Each activity must declare its energy cost in its ruleset before implementation.

The exact personal energy capacity, regeneration rate, activity costs and any exceptions are not yet numerically defined.

## 4. Group energy

- A team has a shared energy reserve used for group activities, including group battles.
- A group battle charges the shared reserve once for the logical group action, not once per member.
- The reserve receives a daily baseline replenishment.
- Additional group energy can be earned from qualifying activities and rewards.
- When the shared reserve is insufficient, the team can either use eligible personal energy contributions or earn additional group energy through special activities.
- The system must expose a transparent ledger showing baseline replenishment, member contributions, activity rewards, spending and current balance.
- The system must prevent one member from silently draining the shared reserve. Authorization/confirmation thresholds and per-member spending limits remain open.
- A group action is server-authoritative and must be charged transactionally with the accepted action. A solo-local action must never mutate the shared reserve.

The exact reserve capacity, daily baseline, contribution conversion, activity rewards, cost-sharing and authorization rules remain open for balancing and abuse-prevention design.

## 5. Encounters and battles

There are two broad encounter presentation patterns:

1. **Visible/inspectable encounter:** The player selects a marked enemy or encounter point and sees available information such as enemy identity, estimated difficulty, group composition when known, and possible reward categories before choosing whether to engage.
2. **Ambush:** A defined world event can initiate an unexpected encounter. Ambushes must be telegraphed fairly through context, location danger, warning cues or a previously established risk rule; they must not be arbitrary unavoidable punishment.

Rare creatures, patrols and bosses may use distinct encounter rules. Encounter information must not reveal hidden information that the character has not legitimately discovered.

Combat remains card-based and follows the existing server-authoritative combat principles. This decision does not yet define round structure, exact energy costs, victory/defeat formulas or reward amounts.

## 6. Enemy presence and lair lifecycle

The world combines:
- **Persistent lairs/strongholds:** Stable locations associated with known enemy families or encounter themes.
- **Dynamic appearances:** Patrols, roaming threats, rare creatures and special bosses can appear or move according to world simulation.
- **World changes:** Player actions and quests can alter the state of a location, region or lair.

After a lair is cleared:
- Ordinary lairs can repopulate after a defined cooldown.
- Some lairs can be permanently destroyed, sealed, liberated, occupied or otherwise transformed through special quests or world events.
- A permanent transformation must be recorded in shared world history and affect future encounters/content at that location.
- A lair's reset or transformation must be deterministic and server-authoritative in shared/group play. Solo-only instances follow the local solo persistence boundary.

Exact cooldowns, enemy population rules, movement schedules, lair difficulty scaling and permanent-state transition conditions remain open.

## 7. Data ownership and architecture

- Static map definitions, route graphs, location templates, enemy definitions, encounter templates and balancing rules belong in GitHub as versioned content.
- Personal solo discoveries and solo-only encounter state remain device-local in IndexedDB, in accordance with the solo/group boundary.
- Shared discoveries, shared lair state, group energy, group encounters, shared enemy presence and persistent world transformations belong in Supabase.
- The client may cache map and encounter read models, but cannot authoritatively grant rewards, spend shared energy, resolve group combat or permanently transform shared locations.
- AI/Infinite Creation may propose locations, enemy variants, encounters and world events. Deterministic schemas and game rules validate balance, permissions, costs and state transitions before publication.

## 8. Migration from the starter journey

The former 24-move onboarding route and its movement-action pool are legacy prototype mechanics. They are superseded as the intended core gameplay by D-011.

- Do not extend the 24-move route as the main exploration loop.
- Do not delete existing character saves, journey history, backups or daily-action records as part of this design change.
- Existing records require a versioned, non-destructive migration when the new map/travel implementation is built.
- The current starter-journey UI/code may remain temporarily as a legacy prototype until a tested replacement is ready; it must not be described as the final gameplay model.
- The old 24-action reset must not be reused as the new activity-energy economy without an explicit new decision.

## 9. Acceptance criteria for implementation

1. A player can inspect the world map without spending energy.
2. The map shows locations, route connections and relevant terrain/geography.
3. Travel follows valid routes and has a duration derived from route distance.
4. Travel does not consume activity energy.
5. A location exposes only interactions the player is allowed to discover.
6. Inspectable encounters show available information before engagement.
7. Ambushes follow documented, testable trigger rules and provide fair contextual cues.
8. Personal and shared energy are separate, with explicit solo/group command classification.
9. A group battle spends the shared reserve once per accepted group action, transactionally.
10. Daily baseline replenishment, earned energy and spending are auditable.
11. Shared lair repopulation and permanent transformations are server-authoritative and idempotent.
12. Existing local saves survive the migration without silent data loss.
13. Offline/pending actions are never displayed as accepted battles, costs or rewards before server acknowledgement.

## 10. Related decisions

- D-005: Offline-first and server-authoritative synchronization.
- D-006 / D-008: Solo-local and group-shared persistence boundary.
- D-009: Legacy 24-movement-action pool, superseded for gameplay by D-011.
- D-011: Hybrid map, timed travel, activity energy, group reserve and dynamic encounter/lair rules.
