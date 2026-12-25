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
- **Storage:** εικόνες χαρακτήρων, αντικειμένων, τεράτων, περιοχών και Bosses.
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

## 9. Επόμενο τεχνικό checkpoint

Πριν από την πρώτη migration:
- Επιβεβαίωση framework/client.
- Επιθεώρηση υφιστάμενου Zelda Supabase schema και authentication.
- Σχεδιασμός identity linking και app memberships.
- Οριστικοποίηση action-point reset.
- Οριστικοποίηση βασικών combat/XP/economy formulas.
- Δημιουργία migration με Supabase CLI σύμφωνα με την τρέχουσα τεκμηρίωση.
- Έλεγχος RLS και test queries πριν από οποιαδήποτε release.
