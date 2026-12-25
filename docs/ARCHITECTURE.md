# Time By Pass — Τεχνική Αρχιτεκτονική

> Έκδοση 0.2 · Κοινό Supabase project με το Zelda, κοινή ταυτότητα και απομόνωση δεδομένων ανά εφαρμογή.

## 0. Κοινή υποδομή Zelda / Time By Pass

Έχει επιλεγεί ένα κοινό Supabase project για τις δύο εφαρμογές. Η κοινή υποδομή αφορά την ταυτότητα και την αυθεντικοποίηση· δεν σημαίνει κοινά game data.

- Ένα identity μπορεί να έχει ξεχωριστό membership στο Zelda, στο Time By Pass ή και στα δύο.
- Τα game profiles, οι χαρακτήρες, τα saves, τα inventories, οι οικονομίες, τα world states και τα logs παραμένουν διαχωρισμένα ανά εφαρμογή.
- Κάθε domain table θα φέρει σαφή application ownership ή θα βρίσκεται σε διακριτό schema/domain με αντίστοιχα RLS policies.
- Οι server-side ενέργειες ελέγχουν τόσο το identity όσο και το ενεργό membership της σωστής εφαρμογής.
- Δεν αλλάζει η υπάρχουσα Zelda authentication ροή μέχρι να σχεδιαστεί, δοκιμαστεί και επιβεβαιωθεί ασφαλής μετάβαση.
- Δεν επιτρέπεται η πρόσβαση Time By Pass σε Zelda δεδομένα ή το αντίστροφο, ακόμη κι αν ο χρήστης έχει membership και στα δύο.

## 1. Αρχιτεκτονικές αρχές

- Postgres/Supabase είναι η canonical πηγή αλήθειας για παίκτες, μάχες, οικονομία και κόσμο.
- Ο client είναι presentation/input layer. Δεν αποφασίζει αποτελέσματα.
- Κάθε σημαντική ενέργεια εκτελείται ως server-side command με έλεγχο εξουσιοδότησης, εγκυρότητας, κόστους και idempotency.
- Η AI δεν γράφει απευθείας στην canonical κατάσταση. Παράγει προτάσεις/δομημένο περιεχόμενο που περνά validation.
- Η προσομοίωση είναι event-driven και όχι συνεχές polling ανά παίκτη.
- Οι υπηρεσίες και οι πίνακες σχεδιάζονται για επέκταση πέρα από την αρχική παρέα των 10 ατόμων.

## 2. Λογικά επίπεδα

### Client
- Responsive web application, με προτεραιότητα στη σχεδίαση υπολογιστή και πλήρη λειτουργικότητα σε κινητό browser.
- Card-based UI, προφίλ, χάρτης, αποστολές, μάχες, inventory, ομάδες και ειδοποιήσεις.
- Στέλνει commands και εμφανίζει authoritative αποτελέσματα.
- Δεν περιλαμβάνει service-role secrets ή AI provider secrets.

### Supabase
- **Postgres:** canonical state, σχέσεις, συναλλαγές, ιστορικό, event records.
- **Auth / identity service:** κοινή ταυτότητα και sessions, με ξεχωριστά application memberships.
- **RLS:** row-level access policies για κάθε exposed table, συμπεριλαμβανομένου του διαχωρισμού ανά εφαρμογή.
- **Edge Functions ή ισοδύναμο server runtime:** command handlers, validation, orchestration, AI gateway.
- **Realtime:** μόνο για κατάλληλες ειδοποιήσεις/ενημερώσεις, όχι ως μοναδική πηγή αλήθειας.
- **Storage:** δεν αποτελεί προεπιλεγμένη αποθήκη για στατικά assets. Εξετάζεται μόνο για αρχεία που ανεβαίνουν δυναμικά από χρήστες, ιδιωτικά αρχεία ή μεγάλα runtime-generated assets που δεν είναι πρακτικό να εκδοθούν μέσω Git· απαιτούνται σαφή όρια πρόσβασης, lifecycle και κόστους. Τα στατικά/εγκεκριμένα assets παραμένουν στο Git ή σε ειδικό asset hosting όταν το μέγεθος το επιβάλλει.
- **Scheduled jobs/queues:** περιοδικά ή καθυστερημένα world events, reminders και background processing, όπου είναι διαθέσιμα και οικονομικά.

### AI / Infinite Creation
- Κεντρικό AI orchestration layer στον server.
- Prompt context από επιλεγμένα canonical records και σχετικό ιστορικό.
- Structured outputs με versioned JSON schemas.
- Validation σε taxonomy, lore, rarity, level bands, combat stats, rewards, economy, permissions και world-state preconditions.
- Απόρριψη ή επαναδημιουργία μη έγκυρου περιεχομένου.
- Κάθε δημιουργία αποθηκεύει model/provider metadata, schema version, prompt/template version, validation outcome και provenance όπου χρειάζεται.
- Τα AI calls γίνονται σε batches ή σε triggers, όχι σε κάθε προβολή σελίδας.

## 3. Προτεινόμενες domain περιοχές

1. Shared Identity & Application Memberships
2. Time By Pass Characters
3. Races, Classes, Stats & Skills
4. Inventory, Equipment, Crafting & Items
5. Currency, Wallets, Transactions & Marketplace
6. Teams, Invitations & Membership Snapshots
7. Combat, Enemies, Bosses, Combat Logs & Rewards
8. Quests, Objectives & Progress
9. World Map, Regions, Locations & Discovery
10. Homeland, Buildings & Shared Treasury
11. Creatures, Taming, Bonds, Genetics & Lineages
12. Kingdoms, Populations, Politics & Diplomacy
13. Deities, Religions, Faith & Divine Events
14. World Events, News & Notifications
15. AI Generation, Validation & Provenance
16. Audit, Moderation, Anti-abuse & Operations

## 4. Κανόνες δεδομένων

### Immutable ledgers
Οικονομικές μεταβολές, XP grants/penalties, item grants/consumption και rewards καταγράφονται ως ledger entries. Το τρέχον balance μπορεί να διατηρείται ως cached aggregate, αλλά το ledger είναι το audit trail.

### Combat snapshots
Κατά την έναρξη/εκτέλεση κάθε επίθεσης αποθηκεύονται:
- ομάδα και membership snapshot,
- χαρακτήρες και επίπεδα,
- ενεργά Skills και εξοπλισμός,
- combat ruleset version,
- enemy/Boss state version,
- επιλεγμένες ενέργειες και αποτελέσματα.

### Idempotency
Κάθε command που μπορεί να καταναλώσει πόρους ή να δώσει ανταμοιβή απαιτεί idempotency key ή μοναδικό command identifier. Διπλή αποστολή δεν πρέπει να προκαλεί διπλή επίθεση, πληρωμή ή loot.

### Concurrency
Κοινή HP εχθρού, αποθήκη ομάδας, marketplace listings και κοινό ταμείο χρειάζονται συναλλακτικές ενημερώσεις και locking/optimistic version checks. Ταυτόχρονες επιθέσεις δεν πρέπει να χάνουν ενημερώσεις ή να διπλομοιράζουν ανταμοιβές.

### World events
Οι αλλαγές στον κόσμο αποθηκεύονται ως γεγονότα και canonical state transitions. Κάθε transition έχει actor/source, timestamp, cause, validation result και σχετικό ιστορικό.

## 5. Ασφάλεια

- RLS ενεργό σε κάθε πίνακα exposed schema.
- Πολιτικές με πραγματική εξουσιοδότηση ανά owner/team/role/application, όχι απλώς έλεγχο authenticated.
- Κανένα authorization decision από user-editable metadata.
- Service role και AI secrets μόνο σε server-side secrets.
- Sensitive writes μόνο μέσω ελεγχόμενων server-side commands.
- Ειδική αναθεώρηση για SECURITY DEFINER functions, views και Storage policies.
- Audit log για admin/moderation actions.
- Rate limits και anti-abuse για AI generation, battles, marketplace και invitations.

## 6. Κόστος και λειτουργία

- Αρχικός στόχος: έως 10 παίκτες, με δομή που μπορεί να επεκταθεί.
- Περιορισμός AI κλήσεων με event triggers, caching, batching και generation queues.
- Όρια για αριθμό AI generations, tokens και εικόνων ανά γεγονός.
- Συμπιεσμένα assets και thumbnails· ποτέ εικόνες μέσα σε relational rows.
- Η αυτόνομη ζωή του κόσμου προχωρά με elapsed-time calculations και προγραμματισμένα events αντί για αδιάκοπη προσομοίωση όλων των NPC.
- Παρακολούθηση DB size, storage, egress, function invocations, realtime usage και AI spend.
- Το Free tier είναι περιβάλλον αρχικής δοκιμής, όχι εγγύηση ότι κάθε πλήρης λειτουργία του τελικού κόσμου θα παραμείνει δωρεάν.

## 7. Προτεινόμενη σειρά τεχνικής υλοποίησης

1. Repository conventions, CI, environment strategy και τεκμηρίωση.
2. Επιθεώρηση υφιστάμενου Zelda Supabase schema/auth και ασφαλής σχεδιασμός κοινής ταυτότητας.
3. Supabase migrations workflow και security baseline με app-level RLS.
4. Time By Pass membership, player profile και character creation.
5. Core data model: races/classes/stats/skills/items.
6. Server-authoritative action points and quest engine.
7. Teams, invitations, membership snapshots.
8. Combat engine, deterministic calculations, rewards and ledgers.
9. Inventory, equipment, crafting and economy.
10. World map, discovery, regions and events.
11. AI generation gateway with schemas and validation.
12. Creatures, taming, genetics and autonomous simulation.
13. Kingdoms, diplomacy, deities and player politics.
14. News, notifications, moderation and operational dashboards.
15. Load, security, cost and recovery testing.

## 8. Τι δεν πρέπει να γίνει ακόμη

- Να μην δημιουργηθεί τεράστιο schema πριν κλειδώσουν οι βασικές αριθμητικές φόρμουλες και τα ownership rules.
- Να μην εκτελεί η AI SQL ή arbitrary database writes.
- Να μην υλοποιηθεί real-time simulation που καταναλώνει πόρους συνεχώς.
- Να μη μεταφερθεί λογική μάχης/ανταμοιβών στον browser.
- Να μη γίνει δημόσιο Storage bucket για ιδιωτικά δεδομένα.
- Να μη θεωρηθούν τα όρια της Supabase Free μόνιμα ή δεδομένα χωρίς επαλήθευση των τρεχόντων docs/pricing.
- Να μη γίνει αλλαγή στο Zelda production authentication χωρίς migration plan, δοκιμές και rollback.

## 9. Τρέχουσα κατάσταση κοινής αυθεντικοποίησης

- Επιβεβαιωμένο κοινό Supabase project: `zrbmsziipzabnniqcpav` (EU Central), το οποίο ήδη φιλοξενεί Zelda Traveler, Voltes και το κοινό `app-accounts` identity service.
- Το κοινό profile token είναι opaque 64-character hexadecimal token, αποθηκεύεται hashed στο `public.app_account_sessions` και δεν είναι Supabase Auth JWT.
- Το Time By Pass account Edge Function επαληθεύει το token server-side. Χρησιμοποιεί `verify_jwt = false` επειδή εφαρμόζει τη δική του ρητή επικύρωση custom session.
- Η `public.timepassby_memberships` έχει δημιουργηθεί με RLS ενεργό και πρόσβαση μόνο για `service_role`.
- Το `timepassby-account` Edge Function είναι deployed. Δεν τροποποιήθηκαν οι υπάρχουσες Zelda authentication functions ή τα Zelda game saves.
- Εκκρεμεί ασφαλής one-time pairing ροή για σύνδεση ήδη υπάρχοντος Zelda player με κοινό profile. Δεν ζητάμε ούτε αποθηκεύουμε Zelda PIN/password μέσα στο Time By Pass.

Επόμενο backend checkpoint: οριστικοποίηση character schema και ruleset πριν από server-side solo import, group invitations, membership transactions και authoritative gameplay commands.


## 10. Repository-first development και όρια αποθήκευσης

Το GitHub repository είναι η κύρια, version-controlled αποθήκη για ό,τι μπορεί να παραμένει στατικό ή να αλλάζει μέσω ελεγχόμενης έκδοσης. Η Supabase δεν χρησιμοποιείται ως γενική αποθήκη αρχείων ή ως υποκατάστατο του Git.

### GitHub — προεπιλεγμένη θέση

Στο repository αποθηκεύονται:
- source code της εφαρμογής και των server-side λειτουργιών,
- το κοινό stylesheet και τα design tokens,
- στατικά assets, εικονογραφήσεις και optimized variants όπου το μέγεθος/άδεια χρήσης το επιτρέπουν,
- στατικό και εγκεκριμένο game content, templates, definitions, rulesets και configuration,
- SQL migrations, seed data για development/test και automated tests,
- τεκμηρίωση, αποφάσεις, changelogs και ιστορικό αλλαγών.

Δεν αποθηκεύονται στο Git:
- secrets, API keys, service-role keys, passwords ή session tokens,
- προσωπικά δεδομένα παικτών, ιδιωτικά μηνύματα ή runtime player state,
- αντίγραφα production βάσης ή δεδομένα που δημιουργούνται συνεχώς από τη χρήση.

Μεγάλα binary assets θα αξιολογούνται ξεχωριστά. Προτιμώνται συμπιεσμένα formats και λογικά μεγέθη· για πραγματικά μεγάλα αρχεία μπορεί να απαιτηθεί Git LFS ή εξωτερικό asset hosting, χωρίς να γεμίζει η Supabase Database.

### Supabase — runtime source of truth

Η Supabase κρατά όσα είναι δυναμικά και πρέπει να είναι κοινά, ασφαλή και συγχρονισμένα:
- identities, app memberships και player profiles,
- πρόοδο, χαρακτήρες, inventories, wallets και συναλλαγές,
- ομάδες, προσκλήσεις, snapshots, μάχες και αποτελέσματα,
- κοινό world state, discoveries, quests και event history,
- ειδοποιήσεις και άλλα δεδομένα που αλλάζουν από ενέργειες παικτών ή server simulation.

Κανόνας διάκρισης: ένα στατικό definition/template ανήκει στο Git· η κατάσταση και οι μεταβολές που προκύπτουν όταν οι παίκτες το χρησιμοποιούν ανήκουν στη Supabase. Εγκεκριμένο AI-generated περιεχόμενο που γίνεται μέρος της versioned βάσης περιεχομένου μπορεί να προστεθεί στο Git με review. Περιεχόμενο που δημιουργείται κατά τη ζωντανή λειτουργία και επηρεάζει τον κοινό κόσμο αποθηκεύεται ως runtime state στη Supabase, με provenance και validation metadata.

## 11. Κεντρικό CSS και styling policy

- Θα υπάρχει ένα canonical κοινό stylesheet για όλη την εφαρμογή (προτεινόμενη θέση: `src/styles/main.css`).
- Όλα τα design tokens, global rules, layout primitives, shared components και feature-specific selectors θα οργανώνονται μέσα σε αυτό το κοινό stylesheet με σαφείς ενότητες.
- Δεν δημιουργούνται ξεχωριστά `style.css`, component CSS, CSS modules, CSS-in-JS ή διάσπαρτα `<style>` blocks ανά φάκελο/λειτουργία.
- Αποφεύγονται inline styles. Δυναμικές τιμές περνούν μέσω state/classes ή CSS custom properties που ορίζονται από το κοινό stylesheet.
- Κάθε νέα οθόνη/λειτουργία επαναχρησιμοποιεί υπάρχοντα tokens και patterns. Νέοι κανόνες προστίθενται στο κεντρικό αρχείο και τεκμηριώνονται.
- Εξαίρεση επιτρέπεται μόνο αν υπάρχει σαφής τεχνική ανάγκη, καταγράφεται σε ADR και εγκρίνεται πριν εφαρμοστεί.
- Το CSS οργανώνεται με naming convention και σαφή namespaces ανά feature, ώστε να αποφεύγονται collisions χωρίς να δημιουργούνται ξεχωριστά αρχεία.

## 12. Σταδιακή δομή φακέλων και τεκμηρίωση

Η εφαρμογή θα μεγαλώνει ανά feature/phase. Κάθε φάκελος που περιέχει ουσιαστικό κώδικα ή περιεχόμενο θα έχει δικό του `README.md` ή ισοδύναμο `.md` index, που εξηγεί:
- σκοπό και όρια ευθύνης,
- βασικά αρχεία και public interfaces,
- εξαρτήσεις και σημεία σύνδεσης με άλλα συστήματα,
- δεδομένα που διαβάζει/γράφει και αν ανήκουν σε Git ή Supabase,
- κανόνες που πρέπει να διατηρούνται,
- δοκιμές και τρόπο επαλήθευσης,
- σχετικά ADRs και ιστορικό σημαντικών αλλαγών.

Προτεινόμενη εξέλιξη δομής (θα προσαρμοστεί όταν επιλεγεί framework, όχι πρόωρη δημιουργία κενών φακέλων):

```text
/
├── README.md
├── docs/
│   ├── MASTER-DESIGN.md
│   ├── ARCHITECTURE.md
│   ├── DESIGN-SYSTEM.md
│   ├── DEVELOPMENT-CONVENTIONS.md
│   ├── AI-CONTEXT.md
│   ├── DECISIONS.md
│   ├── ROADMAP.md
│   └── features/
│       └── <feature-name>.md
├── src/
│   ├── app/
│   ├── features/
│   │   └── <feature-name>/
│   │       └── README.md
│   ├── shared/
│   └── styles/
│       └── main.css
├── public/
│   └── assets/
├── supabase/
│   ├── migrations/
│   ├── functions/
│   └── seed/
└── tests/
```

Οι φάκελοι και τα ονόματα είναι αρχική σύμβαση, όχι δέσμευση για framework ή υλοποίηση που δεν έχει επιλεγεί. Δεν δημιουργούμε placeholder κώδικα μόνο και μόνο για να γεμίσει η δομή.

## 13. Κανόνες τεκμηρίωσης, ιστορικού και αλλαγών

- Το `MASTER-DESIGN.md` περιέχει τους συμφωνημένους κανόνες παιχνιδιού.
- Το `ARCHITECTURE.md` περιέχει τα τεχνικά όρια και τις σχέσεις των συστημάτων.
- Το `DESIGN-SYSTEM.md` είναι η μοναδική πηγή για την οπτική ταυτότητα.
- Το `DEVELOPMENT-CONVENTIONS.md` ορίζει τον τρόπο οργάνωσης και υλοποίησης.
- Το `AI-CONTEXT.md` ορίζει ποια έγγραφα πρέπει να διαβάζει η AI πριν σχεδιάσει ή αλλάξει κάτι.
- Το `DECISIONS.md` κρατά χρονολογημένο αρχείο σημαντικών αποφάσεων, κατάστασης (proposed/approved/superseded) και αιτιολόγησης.
- Κάθε σημαντική αλλαγή ενημερώνει στον ίδιο κύκλο εργασίας τον κώδικα, τα tests και τα σχετικά Markdown.
- Οι παλιές αποφάσεις δεν διαγράφονται σιωπηρά. Αν αλλάξουν, σημειώνονται ως superseded με σύνδεση στη νέα απόφαση.
- Κάθε feature τεκμηριώνει dependencies και invariants, ώστε νέα features να ελέγχουν συμβατότητα πριν από αλλαγές.
- Τα Git commits αποτελούν το τεχνικό ιστορικό. Τα Markdown εξηγούν το γιατί και τις επιπτώσεις, όχι απλώς επαναλαμβάνουν τα commit messages.

## 14. Κανόνας πριν από κάθε νέα λειτουργία

Πριν από οποιαδήποτε υλοποίηση, η AI/developer οφείλει να:
1. Διαβάσει το `docs/AI-CONTEXT.md` και τα σχετικά master/design/architecture documents.
2. Εντοπίσει υπάρχοντα feature docs, interfaces, migrations και tests που επηρεάζονται.
3. Ελέγξει το `DECISIONS.md` για εγκεκριμένους ή superseded κανόνες.
4. Περιγράψει πιθανές συγκρούσεις ή migration ανάγκες πριν γράψει κώδικα.
5. Προτείνει το μικρότερο συμβατό βήμα υλοποίησης.
6. Ενημερώσει τεκμηρίωση και tests μαζί με την αλλαγή.
7. Μην ισχυρίζεται ότι κάτι υλοποιήθηκε ή δοκιμάστηκε αν δεν υπάρχει αντίστοιχο commit και πραγματικό αποτέλεσμα ελέγχου.

Η AI χρησιμοποιεί τα Markdown ως ελεγχόμενο project context. Δεν θεωρεί ότι θυμάται αυτόματα όλο το repository: πρέπει να ανακτά τα σχετικά αρχεία σε κάθε νέα εργασία και να αντιμετωπίζει τις εγκεκριμένες αποφάσεις ως constraints.


## 15. Offline-first client and local persistence

Time By Pass uses an **offline-first, server-authoritative** client on both desktop and mobile browsers. The device keeps a local working copy for responsiveness and temporary disconnection; it never becomes the authority for shared game state.

- **Service Worker + Cache API:** application shell, versioned build files, fonts, icons, static art and safe versioned public definitions.
- **IndexedDB:** synchronized read models, local preferences/drafts, pending command outbox, idempotency IDs, sync cursors and entity versions.
- Cache API is disposable asset cache, not a database. IndexedDB is durable local working storage but may be cleared; neither is a backup.
- The server remains canonical for identity/membership, characters, progression, inventory, wallets, teams, shared facilities, quests, world state, enemy/Boss HP, battle outcomes and rewards.
- A new device reconstructs its local data from authorized server snapshots/events. It must not depend on another device's cache.
- Local data is isolated by authenticated identity and application membership; logout/account switching must prevent cross-account display.

The detailed contract and acceptance tests are in [OFFLINE-FIRST-ARCHITECTURE.md](OFFLINE-FIRST-ARCHITECTURE.md).

## 16. Offline commands and synchronization

State-changing operations are represented as versioned commands persisted in an IndexedDB outbox before transmission. Each command has a unique idempotency key. On reconnection, the client submits pending commands; the server authenticates and validates permissions, membership, costs, limits, entity versions and game rules, then commits the state transition and audit/ledger records transactionally.

- The client may display pending intent, but must not claim success or grant authoritative rewards before server acknowledgement.
- Retried commands reuse the same idempotency key and cannot execute twice.
- Stale commands are rejected, safely rebased where explicitly supported, or presented for resolution; no silent overwrites.
- Synchronization is batched and event/command-driven, not performed for every UI interaction or through aggressive per-player polling.
- Battle reports are cached locally, but they are not the only synchronized data: all accepted state-changing commands and authoritative responses must sync.
- Reads refresh selectively through snapshots, cursors and optional Realtime notifications.

## 17. Combat request model and initial scale

A team attack is one logical server command. The server captures the official membership/build/equipment/ruleset/enemy snapshot, resolves the attack and commits shared HP, costs, contributions, rewards and ledgers as one authoritative transaction. Offline attacks may wait in the outbox; they are not resolved or confirmed on the device.

The initial team target remains up to 10 players. Ten players each submitting one attack near the same time can generate up to ten attack commands, but this is not a fixed maximum of ten battle reports per hour: accumulated movement points and multiple actions can increase volume. A single team attack can also include several members' automated actions while remaining one logical command. Optimize through command batching where ordering permits, transactional resolution, compact reports and selective refresh. Measure actual usage under ten-player concurrency tests before making quota or hourly-volume claims.


## 18. One character across solo and group modes

Time By Pass has one character and one continuous personal progression track. The persistence path changes with the gameplay mode; the character does not split into separate solo and group copies.

- **Solo mode:** solo-only actions and progression are stored locally in Dexie/IndexedDB and cause no routine Supabase writes. The local save includes the personal character state and an ordered event history sufficient for later validation.
- **Nightly backup:** create one local snapshot each night ahead of the player's next 24-hour action-renewal boundary. Retain prior snapshots, write atomically, and never upload solo data to Supabase. If the browser was closed at the scheduled time, run the overdue backup on next launch before allowing another solo mutation. Background execution while closed is best-effort, not guaranteed.
- **Join group:** pause local mutations, prepare a consistent snapshot, and submit an idempotent import command. The server validates the snapshot and event history, applies anti-duplication and plausibility checks, and commits the character state. Membership is activated only after successful acknowledgement. On failure, the player remains solo and the local save is preserved.
- **Group mode:** group/shared actions are validated and committed by Supabase. Local personal character data is updated only from acknowledged server results. Shared team/world assets remain server-owned.
- **Leave group:** complete a server-confirmed membership transition, receive the final authoritative personal-character snapshot, store it locally, then resume solo-local persistence. If offline, departure remains pending and solo mutations do not resume against a stale snapshot.

The server cannot cryptographically prove a history of actions that were generated entirely offline. Import validation therefore requires versioned schemas/rulesets, legal-value and progression checks, ownership checks, anti-duplication rules and anomaly limits. This is a controlled trust boundary, not a claim that arbitrary client data is inherently trustworthy.

The backup is a local recovery point, not a cloud backup. IndexedDB data and its snapshots can still be lost if site data/browser profile is cleared or the device is lost. Portable export/restore is not included in this decision.

The daily action pool holds up to 24 moves and refills to 24 at 00:00 `Europe/Athens`; unused moves do not carry over. The nightly local backup is scheduled for 23:50 `Europe/Athens`. Both rules use the IANA timezone database so daylight-saving transitions do not shift the local reset time.

See [OFFLINE-FIRST-ARCHITECTURE.md](OFFLINE-FIRST-ARCHITECTURE.md) for the full transition protocol and acceptance tests.


## 11. Custom identity-token contract

The existing shared `app-accounts` service issues an opaque 64-character hexadecimal profile token. It is not a Supabase Auth JWT and must never be passed to endpoints that expect a Supabase JWT. Time By Pass verifies it by hashing the bearer token and checking the unexpired `public.app_account_sessions` row server-side. Its account Edge Function therefore uses `verify_jwt = false` with explicit custom-token validation. The service-role key remains server-only.
