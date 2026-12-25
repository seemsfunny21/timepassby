# Implementation Status — 25 December 2026

## Implemented in the browser prototype
- Race-based character creation with mandatory class mapping and original portrait SVGs.
- Profile HUD with health, energy, gold, XP and level.
- Free map travel and traveler token.
- Enemy information cards and solo turn-based battle resolution.
- Up to five active race Skills; automatic strongest active attack selection.
- Exploration events: treasure, ambush, NPC/traveler, traps, secret passages and quiet finds.
- Local quests with progress, completion and rewards.
- Inventory, consumable healing, shop, weapon and armor upgrades.
- Local discovery log and persistent browser save.
- Service Worker shell cache and web app manifest.

## Explicitly not implemented / needs infrastructure
- Real accounts, cloud save and cross-device sync.
- Real-time multiplayer, party invitations, shared boss health, offline party member resolution and shared rewards.
- Server-authoritative world economy and permanent shared discoveries.
- AI Creator generation service, validation pipeline execution, and persistent generated image assets.
- Full deity/faith system, branching story/endings, guilds, crafting, conquest, multiple currencies, dynamic economy, autonomous world simulation and scheduled global events.
- Final combat/energy/economy balance.

## Test parameters, not final rules
The current prototype uses provisional values for max energy, regeneration interval, activity costs, enemy stats, skill power, reward values, potion healing and shop prices. These exist only to make the solo loop testable. They must be playtested and approved before becoming final game rules.

## Data safety
The prototype stores progress in localStorage on the current browser/device. Clearing browser site data removes that save. No Supabase schema or Zelda Traveler data has been changed.
