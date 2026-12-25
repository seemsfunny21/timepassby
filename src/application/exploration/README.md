# Solo exploration use cases

The application layer coordinates the static journey route with profile-scoped
IndexedDB persistence. A personal journey step is a solo-local command:
it spends one daily action, advances the character's lifetime journey counter,
reveals a milestone when one is reached and appends an ordered event.

The 24th step unlocks the common-map gate. The starter quest, “Το Κάλεσμα της Πύλης”, exposes two derived objectives: complete 24 personal moves and discover the six route landmarks. Its only reward is access to the common map; it does not grant XP, currency or items. Quest progress is derived from the existing journey payload and is not stored as a second mutable copy.

The service refuses to advance after the gate opens and refuses to operate while the character is in group mode. No Supabase call, XP reward, loot grant, random encounter or combat result is created by this feature.

All state changes go through saveSoloMutation so the existing mode lock,
profile isolation, backup catch-up, action pool transaction and event sequence
remain in force. The server must validate the full local event history on a
future D-008 group import.
