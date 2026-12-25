# Time By Pass — Τεχνική Αρχιτεκτονική

> Έκδοση 0.1 · Προτεινόμενη αρχιτεκτονική βάσει του εγκεκριμένου Master Design. Δεν έχουν συνδεθεί ακόμη production υπηρεσίες ή Supabase project.

## 1. Αρχιτεκτονικές αρχές

- Postgres/Supabase είναι η canonical πηγή αλήθειας για παίκτες, μάχες, οικονομία και κόσμο.
- Ο client είναι presentation/input layer. Δεν αποφασίζει αποτελέσματα.
- Κάθε σημαντική ενέργεια εκτελείται ως server-side command με έλεγχο εξουσιοδότησης, εγκυρότητας, κόστους και idempotency.
- Η AI δεν γράφει απευθείας στην canonical κατάσταση. Παράγει προτάσεις/δομημένο περιεχόμενο που περνά validation.
- Η προσομοίωση είναι event-driven και όχι συνεχές polling ανά παίκτη.
- Οι υπηρεσίες και οι πίνακες σχεδιάζονται για επέκταση πέρα από την αρχική παρέα των 10 ατόμων.

## 2. Λογικά επίπεδα

### Client
- Mobile-first web application / PWA ως αρχική υποψήφια μορφή.
- Card-based UI, προφίλ, χάρτης, αποστολές, μάχες, inventory, ομάδες και ειδοποιήσεις.
- Στέλνει commands και εμφανίζει authoritative αποτελέσματα.
- Δεν περιλαμβάνει service-role secrets ή AI provider secrets.

### Supabase
- **Postgres:** canonical state, σχέσεις, συναλλαγές, ιστορικό, event records.
- **Auth:** ταυτότητα και sessions παικτών.
- **RLS:** row-level access policies για κάθε exposed table.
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

1. Identity & Characters
2. Races, Classes, Stats & Skills
3. Inventory, Equipment, Crafting & Items
4. Currency, Wallets, Transactions & Marketplace
5. Teams, Invitations & Membership Snapshots
6. Combat, Enemies, Bosses, Combat Logs & Rewards
7. Quests, Objectives & Progress
8. World Map, Regions, Locations & Discovery
9. Homeland, Buildings & Shared Treasury
10. Creatures, Taming, Bonds, Genetics & Lineages
11. Kingdoms, Populations, Politics & Diplomacy
12. Deities, Religions, Faith & Divine Events
13. World Events, News & Notifications
14. AI Generation, Validation & Provenance
15. Audit, Moderation, Anti-abuse & Operations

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
- Πολιτικές με πραγματική εξουσιοδότηση ανά owner/team/role, όχι απλώς έλεγχο authenticated.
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
2. Supabase project link, migrations workflow και security baseline.
3. Auth, player profile και character creation.
4. Core data model: races/classes/stats/skills/items.
5. Server-authoritative movement/action points and quest engine.
6. Teams, invitations, membership snapshots.
7. Combat engine, deterministic calculations, rewards and ledgers.
8. Inventory, equipment, crafting and economy.
9. World map, discovery, regions and events.
10. AI generation gateway with schemas and validation.
11. Creatures, taming, genetics and autonomous simulation.
12. Kingdoms, diplomacy, deities and player politics.
13. News, notifications, moderation and operational dashboards.
14. Load, security, cost and recovery testing.

## 8. Τι δεν πρέπει να γίνει ακόμη

- Να μην δημιουργηθεί τεράστιο schema πριν κλειδώσουν οι βασικές αριθμητικές φόρμουλες και τα ownership rules.
- Να μην εκτελεί η AI SQL ή arbitrary database writes.
- Να μην υλοποιηθεί real-time simulation που καταναλώνει πόρους συνεχώς.
- Να μη μεταφερθεί λογική μάχης/ανταμοιβών στον browser.
- Να μη γίνει δημόσιο Storage bucket για ιδιωτικά δεδομένα.
- Να μη θεωρηθούν τα όρια της Supabase Free μόνιμα ή δεδομένα χωρίς επαλήθευση των τρεχόντων docs/pricing.

## 9. Επόμενο τεχνικό checkpoint

Πριν από την πρώτη migration:
- Επιβεβαίωση framework/client.
- Επιβεβαίωση Supabase project και σύνδεσης.
- Απόφαση για authentication flow.
- Οριστικοποίηση action-point reset.
- Οριστικοποίηση βασικών combat/XP/economy formulas.
- Δημιουργία migration με Supabase CLI σύμφωνα με την τρέχουσα τεκμηρίωση.
- Έλεγχος RLS και test queries πριν από οποιαδήποτε release.
