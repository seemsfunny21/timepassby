# Time By Pass — Implementation Roadmap

> Έκδοση 0.2 · Κάθε φάση ολοκληρώνεται με δοκιμές και review πριν ξεκινήσει η επόμενη.

## Φάση 0 — Βάση έργου
- [x] Δημιουργία GitHub repository `seemsfunny21/timepassby`.
- [x] Αρχική αποτύπωση Master Design.
- [x] Αρχική τεχνική αρχιτεκτονική.
- [x] Καταγραφή κοινής ταυτότητας και ανεξάρτητης πρόσβασης ανά εφαρμογή.
- [x] Καταγραφή στόχου desktop-first responsive web (υπολογιστής και κινητό).
- [x] Επιλογή client framework (React + TypeScript + Vite) και package manager (npm).
- [x] CI workflow με type checking, unit tests και production build.
- [x] Environment variable template χωρίς secrets.
- [ ] Contribution rules και branch strategy.

**Έξοδος:** επαναλήψιμη, ελεγμένη βάση ανάπτυξης.

## Φάση 1 — Supabase και ασφάλεια
- [x] Απόφαση: κοινό Supabase project με το Zelda, κοινή ταυτότητα και απομονωμένα game data.
- [x] Εντοπισμός και επιβεβαίωση του Zelda production project ID (`zrbmsziipzabnniqcpav`) πριν από hosted αλλαγές.
- [ ] Supabase CLI version και τρέχουσα τεκμηρίωση.
- [ ] Local migrations workflow.
- [x] Κοινό identity/auth contract μέσω του υπάρχοντος `app-accounts` service και ανεξάρτητο Time By Pass membership.
- [ ] Ελεγχόμενη ροή σύνδεσης υφιστάμενων Zelda accounts μέσω ασφαλούς one-time pairing flow.
- [x] RLS baseline για τον νέο πίνακα Time By Pass membership.
- [ ] Storage policies και private/public asset strategy.
- [ ] Backup/export strategy.

**Έξοδος:** ασφαλές backend foundation, χωρίς gameplay assumptions.

## Φάση 2 — Πρώτο playable vertical slice
- [x] Εγγραφή/σύνδεση μέσω του κοινού app-accounts service και ανεξάρτητο Time By Pass membership.
- [x] Δημιουργία ενός τοπικού χαρακτήρα ανά κοινό profile.
- [x] Αρχικό προφίλ, φυλή, κλάση και επτά ουδέτερα βασικά stats.
- [x] Απομόνωση χαρακτήρα, action pool, mode και backup ανά account profile.
- [x] Legacy prototype: solo διαδρομή 24 κινήσεων και αρχική αποστολή «Το Κάλεσμα της Πύλης» (διατηρείται για συμβατότητα, δεν αποτελεί πλέον τον εγκεκριμένο βασικό κύκλο).
- [ ] Αντικατάσταση του legacy movement/action pool με το εγκεκριμένο μοντέλο D-011 χωρίς απώλεια παλιών saves.
- [ ] Playable hybrid world map με διαδρομές, αποστάσεις, σημεία ενδιαφέροντος και timed travel.
- [ ] Activity energy: προσωπικό απόθεμα και βασικές δραστηριότητες.
- [ ] Shared group energy: ημερήσια βασική αναπλήρωση, ledger, earned energy και personal-energy fallback.
- [ ] Inspectable encounters και fair ambush triggers.
- [ ] Persistent lairs, dynamic patrols/rare spawns και lair cooldown/permanent transformations.
- [ ] Ένας NPC εχθρός και μία card-based μάχη.
- [ ] Server-side υπολογισμός αποτελέσματος.
- [ ] XP, νομίσματα και inventory reward.
- [ ] Ιστορικό ενεργειών και idempotency tests.

**Έξοδος:** ένας παίκτης μπορεί να συνδεθεί, να παίξει μία μικρή αποστολή και να λάβει σωστά αποθηκευμένες ανταμοιβές.

## Νέο εγκεκριμένο gameplay slice — D-011 (πριν από την επέκταση ομάδων)

- [ ] Οριστικοποίηση αριθμητικών κανόνων travel time και activity energy.
- [x] Versioned starter world-map graph με 8 τοποθεσίες, routes, terrain labels και interaction points (solo prototype).
- [x] Solo-local timed travel και ανακάλυψη με διατήρηση του legacy journey/save.
- [x] Inspectable encounters, dynamic patrols και route ambush rules με προειδοποίηση.
- [x] Solo battle vertical slice, activity energy, XP/gold/material rewards και defeat handling.
- [x] Solo lair cooldown και μόνιμη σφράγιση της αρχικής φωλιάς.
- [x] Pure group-energy ledger model με idempotency και tests.
- [ ] Shared group energy ledger σε Supabase με transactional spending/replenishment.
- [ ] Server-authoritative shared map, patrols, encounters, battle resolution και world-state transformations.
- [ ] Γενικευμένες quest-driven μόνιμες αλλαγές σε πολλαπλές φωλιές/περιοχές.
- [ ] Tests για time calculations, energy accounting, idempotency, lair lifecycle, solo/group isolation και migration.

**Έξοδος:** ο παίκτης περιηγείται σε πραγματικό χάρτη, ταξιδεύει βάσει διαδρομών/χρόνου και έχει ουσιαστικές δραστηριότητες με ελεγμένο ενεργειακό κόστος.

## Φάση 3 — Ομαδικό παιχνίδι
- [ ] Invitations και αποδοχή/απόρριψη.
- [ ] Ομάδα έως 10 μελών.
- [ ] Αρχηγία και μεταβίβαση.
- [ ] Membership snapshots.
- [ ] Ασύγχρονη κοινή μάχη.
- [ ] Auto-selection ενεργών Skills για online/offline μέλη.
- [ ] XP scaling, contribution tracking και defeat penalties.
- [ ] Regression tests για ταυτόχρονες επιθέσεις.

**Έξοδος:** λειτουργική συνεργατική μάχη χωρίς ανάγκη ταυτόχρονης σύνδεσης.

## Φάση 4 — Περιεχόμενο και οικονομία
- [ ] Εξοπλισμός και 8 slots.
- [ ] Loot tables και rarity.
- [ ] Crafting/upgrade +0 έως +10.
- [ ] Wallet/transaction ledger.
- [ ] NPC shops και Marketplace.
- [ ] Ασφαλείς ανταλλαγές.
- [ ] Anti-duplication και anti-exploit tests.

## Φάση 5 — Κόσμος και εξερεύνηση
- [ ] World map, regions και locations.
- [ ] Discovery/reveal rules.
- [ ] Homeland και κοινές εγκαταστάσεις.
- [ ] Quests και persistent world events.
- [ ] Bosses με persistent HP.
- [ ] World news και notifications.

## Φάση 6 — Infinite Creation
- [ ] AI gateway στον server.
- [ ] Versioned schemas για items, enemies, quests και regions.
- [ ] Validation engine για stats, rewards, rarity και lore.
- [ ] Generation queue, retries, rate limits και cost limits.
- [ ] Image generation/storage pipeline.
- [ ] Provenance και moderation.
- [ ] Έλεγχος ότι αποτυχημένο/μη έγκυρο generation δεν αλλάζει canonical state.

## Φάση 7 — Ζωντανός κόσμος
- [ ] Πλάσματα, εξημέρωση και δεσμοί.
- [ ] Γενεαλογία και οικοσυστήματα.
- [ ] Αυτόνομη εξέλιξη NPC/πληθυσμών.
- [ ] Βασίλεια, πολιτική και διπλωματία.
- [ ] Θεότητες, πίστη και θεϊκά γεγονότα.
- [ ] Συντεχνίες και παίκτες σε πολιτικούς ρόλους.
- [ ] Event-driven simulation και ιστορική μνήμη.

## Φάση 8 — Σταθεροποίηση και κυκλοφορία
- [ ] Security review και RLS tests.
- [ ] Load/concurrency tests.
- [ ] Economy/balance simulation.
- [ ] Cost monitoring και budget limits.
- [ ] Backup/restore rehearsal.
- [ ] Desktop, mobile usability and accessibility review.
- [ ] Closed alpha με έως 10 παίκτες.
- [ ] Bug triage, regression tests και release checklist.

## Κριτήρια ολοκλήρωσης κάθε φάσης

Καμία φάση δεν θεωρείται ολοκληρωμένη μόνο επειδή ο κώδικας γράφτηκε. Απαιτούνται:
1. Έλεγχος τύπων/lint/build όπου εφαρμόζεται.
2. Δοκιμές λογικής και αποτυχίας.
3. Έλεγχος permissions/RLS για νέα δεδομένα.
4. Επιβεβαίωση πραγματικής συμπεριφοράς σε backend.
5. Καταγραφή γνωστών περιορισμών.
6. Commit με σαφές μήνυμα και ενημέρωση roadmap.


## Offline-first foundation (before the first playable release)
- [x] Select browser framework and verify desktop/mobile Service Worker support.
- [x] Define initial Dexie/IndexedDB schema for local character, events, backups, daily actions, group cache and outbox.
- [x] Configure PWA Service Worker precache, app-shell navigation fallback and outdated-cache cleanup.
- [ ] Define authenticated command outbox sender and server acknowledgement contract.
- [x] Implement profile-scoped durable local command envelopes, idempotency-key retention, lease-based claiming, retry backoff and explicit rejection state.
- [x] Implement transport-agnostic batched dispatcher with acknowledgement matching and apply-before-acknowledge semantics.
- [ ] Connect an authenticated sender to the approved Supabase project and verify server-side idempotency/conflict handling.
- [ ] Define server acknowledgements, entity versions and conflict UX.
- [ ] Implement server-authoritative combat command and compact battle report.
- [ ] Test offline startup, queued commands, reconnect and lost responses.
- [x] Add profile-scoped solo journey events and atomic action-cost persistence.
- [x] Add automated account-switch isolation tests for local characters, daily actions and backups.
- [ ] Run ten-player concurrent attack and synchronization measurements.

**Exit criteria:** local app-shell and read-model behavior is verified on desktop/mobile; queued commands survive restart; server results cannot be duplicated; cross-device recovery works. This foundation is required before broad gameplay implementation.


## Approved client stack and solo/group persistence
- [x] Select React + TypeScript + Vite.
- [x] Select PWA/Service Worker + Cache API for app-shell/static asset caching.
- [x] Select Dexie/IndexedDB for local persistence.
- [x] Approve local-only persistence for solo actions/progression.
- [x] Approve Supabase synchronization for group/shared actions.
- [x] Decide one-character solo/group progression continuity and validated transition policy (D-008).
- [x] Define separate IndexedDB schemas/namespaces for solo-local and group-cached state, with profile-scoped character, daily action and backup records.
- [ ] Add network-spy tests proving solo actions make no Supabase requests.
- [ ] Add server acknowledgement/idempotency tests for group actions.


### D-008 implementation work
- [x] Define Dexie stores for the single local character, ordered solo event history and rolling nightly backup snapshots.
- [x] Implement atomic local backup snapshots, checksum verification, seven recovery points and overdue-backup-on-launch behavior.
- [x] Define the client join/import and leave/snapshot request/response contracts with persisted idempotency keys.
- [x] Block group activation until import acknowledgement; preserve the local save and retry key on failure.
- [x] Define the server-confirmed leave contract and final personal-character snapshot handoff.
- [x] Block solo mutations until the leave snapshot is stored locally.
- [ ] Implement/deploy server-side validation, anti-cheat checks, transactional membership changes and idempotency storage.
- [ ] Test repeated join/leave requests, lost responses, stale entity versions and duplicate prevention against a real backend.
- [ ] Test browser storage quota failure and recovery from an earlier IndexedDB snapshot.
- [x] Document that local backups cannot recover data after full browser/site-data or device loss.


### D-009 implementation work
- [x] Implement Athens calendar-day key and DST-safe next-midnight calculation.
- [x] Implement 24-action daily pool reset at 00:00 Europe/Athens; unused actions do not carry over.
- [x] Schedule one local-only backup at 23:50 Europe/Athens, retaining seven prior valid snapshots.
- [x] Ensure overdue backup runs on next app launch and before subsequent solo mutations.
- [x] Add unit tests for midnight, daylight-saving transitions, missed backup and duplicate backup prevention.


## D-011 status note

Η D-011 έχει εγκριθεί ως σχεδιαστική κατεύθυνση. Δεν έχουν υλοποιηθεί ακόμη ο νέος χάρτης, το timed travel, τα personal/group energy pools, τα encounter triggers ή ο κύκλος ζωής των φωλιών. Η παλιά 24-action διαδρομή παραμένει μόνο ως legacy prototype μέχρι να περάσει η νέα ροή τα acceptance tests.


### v0.4 implementation note

Ο πρώτος solo-local playable slice βρίσκεται στα `src/application/world` και `src/components/WorldMapPanel.tsx`. Οι τρέχουσες αριθμητικές τιμές είναι provisional playtest defaults και περιγράφονται στο `docs/features/WORLD-MAP-AND-ACTION-ECONOMY.md`. Η ομαδική έκδοση παραμένει μη ενεργή μέχρι να υπάρχει server-authoritative backend και end-to-end verification.
