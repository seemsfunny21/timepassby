# World application services

Implements the first solo-playable world loop.

- `solo-world-service.ts`: local travel, arrival, exploration, encounter start and battle rounds.
- Travel is route-bound and timed; it does not spend activity energy.
- Exploration costs 1 activity energy; starting an encounter costs 2 once per battle.
- A battle round itself does not spend more activity energy.
- Victories grant XP, gold and one enemy-specific material. Ordinary encounters enter a cooldown; lairs use a longer cooldown.
- The service refuses group mode. Group play requires a server-authoritative command handler and shared energy ledger.
