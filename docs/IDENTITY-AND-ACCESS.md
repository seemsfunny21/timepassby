# Time By Pass — Ταυτότητα και πρόσβαση εφαρμογών

> Έκδοση 0.1 · Απόφαση σχεδιασμού · 25 Δεκεμβρίου 2026

## 1. Στόχος

Το Time By Pass είναι ανεξάρτητη web εφαρμογή. Θα λειτουργεί σε σύγχρονους browser υπολογιστή και κινητού, με responsive σχεδίαση. Η εμπειρία θα βελτιστοποιηθεί πρώτα για desktop και θα παραμένει πλήρως λειτουργική σε μικρές οθόνες.

## 2. Κοινή εμπειρία σύνδεσης με το Zelda

- Διατηρείται η απλή φόρμα σύνδεσης του Zelda: ψευδώνυμο και κωδικός πρόσβασης.
- Υποστηρίζεται και PIN, σύμφωνα με τη συμπεριφορά του υπάρχοντος Zelda account flow.
- Μετά την επιτυχή σύνδεση εκδίδεται ασφαλές session/token. Τα διαπιστευτήρια δεν αποθηκεύονται σε plaintext στον browser ή στη βάση.
- Η επικύρωση, η έκδοση token, η λήξη και η ανάκληση session γίνονται server-side.
- Δεν αντιγράφονται στο Time By Pass τα Zelda game saves, οι χαρακτήρες, τα βήματα ή τα δεδομένα gameplay.

## 3. Κοινή ταυτότητα, ανεξάρτητη εγγραφή ανά εφαρμογή

Το μοντέλο διαχωρίζει την ταυτότητα από τη συμμετοχή σε εφαρμογή:

- **Identity:** ένας λογαριασμός προσώπου με μοναδικό εσωτερικό ID και μοναδικό ψευδώνυμο.
- **Application membership:** ξεχωριστή εγγραφή που δηλώνει ότι ο λογαριασμός έχει ενεργοποιήσει το Zelda ή/και το Time By Pass.
- **Game profile:** ανεξάρτητο προφίλ και δεδομένα ανά παιχνίδι.

Παραδείγματα:
- Ο λογαριασμός `seemsfunny` έχει memberships και στα δύο παιχνίδια και μπορεί να συνδεθεί και στα δύο.
- Ένας νέος χρήστης μπορεί να εγγραφεί μόνο στο Time By Pass.
- Η εγγραφή στο ένα παιχνίδι δεν δημιουργεί αυτόματα χαρακτήρα ή πρόοδο στο άλλο.
- Το ίδιο identity μπορεί να χρησιμοποιεί κοινά διαπιστευτήρια, αλλά κάθε εφαρμογή ελέγχει ξεχωριστά αν υπάρχει ενεργό membership.

## 4. Ροή εγγραφής και σύνδεσης

1. Ο επισκέπτης ανοίγει το Time By Pass.
2. Επιλέγει «Εγγραφή» ή «Σύνδεση».
3. Η εγγραφή δημιουργεί/συνδέει identity και ενεργοποιεί membership για το Time By Pass.
4. Η σύνδεση ελέγχει το identity και στη συνέχεια το membership του Time By Pass.
5. Αν υπάρχει identity χωρίς membership στο Time By Pass, εμφανίζεται καθαρή επιλογή εγγραφής στο συγκεκριμένο παιχνίδι.
6. Μετά την ενεργοποίηση membership, δημιουργείται το ανεξάρτητο game profile όταν αρχίσει το onboarding χαρακτήρα.

## 5. Μετάβαση από το υπάρχον Zelda

Το υπάρχον Zelda χρησιμοποιεί custom account endpoint και δικά του player/session tokens στο Supabase project του Zelda. Δεν πρέπει να θεωρηθεί ότι το token του Zelda είναι αυτομάτως έγκυρο στο Time By Pass.

Πριν ενεργοποιηθεί κοινή σύνδεση σε παραγωγή, απαιτείται ελεγχόμενη ενοποίηση ταυτότητας:
- Να διατηρηθούν οι υπάρχοντες Zelda λογαριασμοί και η πρόοδός τους.
- Να γίνει ασφαλής αντιστοίχιση του υπάρχοντος λογαριασμού `seemsfunny` με το κοινό identity.
- Να οριστεί κοινή υπηρεσία έκδοσης/επικύρωσης session ή ασφαλής διασύνδεση μεταξύ των δύο account services.
- Να μη μεταφερθούν ή αποκαλυφθούν κωδικοί πρόσβασης μέσω client-side migration.
- Να μη διαγραφεί ή τροποποιηθεί η υπάρχουσα Zelda authentication λειτουργία πριν δοκιμαστεί η μετάβαση και υπάρχει rollback.

## 6. Προτεινόμενο λογικό μοντέλο δεδομένων

- `identities`: εσωτερικό ID, canonical username, timestamps, κατάσταση λογαριασμού.
- `identity_credentials`: server-side credential metadata/hash και στοιχεία αλλαγής/ανάκτησης, ποτέ plaintext password.
- `app_memberships`: identity ID, app key (`zelda` ή `timepassby`), status, created_at.
- `auth_sessions`: hashed refresh/session token, identity ID, expiry, revoked_at, device metadata.
- `game_profiles`: ανεξάρτητο profile ανά εφαρμογή και identity ID.

Τα παραπάνω είναι λογικό μοντέλο. Η τελική φυσική υλοποίηση και τα constraints θα οριστούν στις Supabase migrations.

## 7. Ασφάλεια και απομόνωση

- Κάθε game profile και κάθε gameplay table παραμένει απομονωμένο ανά εφαρμογή.
- Κάθε server command ελέγχει identity, ενεργό membership και δικαιώματα.
- Τα RLS policies δεν εμπιστεύονται IDs που στέλνει ο browser.
- Τα service-role secrets και τα AI provider keys παραμένουν αποκλειστικά server-side.
- Οι εγγραφές membership και οι μεταβολές λογαριασμών καταγράφονται σε audit trail.
- Αποφεύγονται duplicate usernames, account takeover και privilege escalation με database constraints, rate limits και ασφαλείς διαδικασίες ανάκτησης.

## 8. Εκτός πεδίου της πρώτης υλοποίησης

- Δεν γίνεται αυτόματη σύνδεση μέσω Google/Apple εκτός αν αποφασιστεί αργότερα.
- Δεν μοιράζονται χαρακτήρες, αντικείμενα, νομίσματα ή πρόοδος μεταξύ Zelda και Time By Pass.
- Δεν γίνεται αλλαγή του Zelda production authentication χωρίς ξεχωριστό migration plan και δοκιμές.


## 9. Τεχνικό checkpoint πριν από κοινή αυθεντικοποίηση

Η σχεδιαστική απόφαση για κοινό Supabase project και κοινή ταυτότητα έχει εγκριθεί. Η τεχνική μέθοδος σύνδεσης όμως δεν έχει ακόμη επιβεβαιωθεί.

Το υπάρχον Zelda περιγράφεται ότι χρησιμοποιεί custom account endpoint και δικά του player/session tokens. Δεν επιτρέπεται να θεωρηθεί ότι αυτά τα tokens είναι Supabase Auth JWTs ή ότι γίνονται δεκτά από Edge Functions με `verify_jwt`.

Πριν υλοποιηθεί κοινό auth adapter απαιτείται επιθεώρηση του υπάρχοντος Zelda authentication code και του σωστού production project:
- ακριβής μορφή access/refresh tokens και τρόπος επικύρωσής τους,
- αν το project χρησιμοποιεί Supabase Auth ή custom token issuer,
- αν τα tokens υπογράφονται από Supabase JWT signing keys και αν υποστηρίζουν RLS μέσω `auth.uid()`,
- ασφαλής σύνδεση του υπάρχοντος account ID με το κοινό identity ID,
- migration/rollback plan χωρίς αλλαγή ή διακοπή του Zelda login.

Μέχρι τότε, ο Time By Pass client κρατά το auth provider ως injected interface. Δεν γίνεται deploy Edge Function που υποθέτει μη επιβεβαιωμένο token contract και δεν αλλάζει το Zelda production authentication.


## 10. Verified shared Supabase implementation

The approved shared project has now been identified as `zrbmsziipzabnniqcpav` (EU Central). It contains the existing Zelda player/session tables, the `zelda-account` Edge Function, and the shared `app-accounts` identity service. The same project also hosts Voltes, so Time By Pass must remain isolated with its own `timepassby_*` database objects.

The existing common identity token is an opaque 64-character hexadecimal profile token stored hashed in `public.app_account_sessions`; it is not a Supabase Auth JWT. Time By Pass therefore authenticates its account Edge Function by hashing and checking that token server-side. The Edge Function uses `verify_jwt = false` only because it performs this explicit custom-session validation itself.

The additive `public.timepassby_memberships` table is deployed with RLS enabled and grants only to `service_role`. The `timepassby-account` Edge Function is deployed and provides membership activation/session lookup. Existing Zelda authentication functions and game saves were not modified.
