# Time By Pass — Technical Architecture

## Πηγή αλήθειας
GitHub είναι η κύρια πηγή κώδικα, assets, versioned game content, schemas και τεκμηρίωσης. Διατηρείται ένα κοινό κεντρικό `style.css`.

## Solo / offline-first
- Cache API και Service Worker για το app shell και στατικά assets.
- Τοπική αποθήκευση προόδου στον browser. Η τρέχουσα πρώτη έκδοση χρησιμοποιεί localStorage· η μετάβαση σε IndexedDB/Dexie παραμένει κατάλληλη για μεγαλύτερα inventories, ιστορικό και ουρές ενεργειών.
- Solo μάχες, αποστολές, εξερεύνηση και progression λειτουργούν χωρίς Supabase.
- Οι αριθμητικοί κανόνες παραμένουν διακριτοί ως προσωρινές παράμετροι δοκιμών και πρέπει να μεταφερθούν σε versioned game configuration πριν από το τελικό balance.

## Multiplayer / shared state
Το Supabase προορίζεται μόνο για server-authoritative κοινά δεδομένα: parties/invitations, group battles/shared bosses, group missions/exploration, shared discoveries/rewards, shared economy και μόνιμες αλλαγές κόσμου. Απαιτούνται RLS policies και server-side/Edge Function validation. Δεν έχει δημιουργηθεί ακόμη schema ούτε έχει γίνει αλλαγή στο κοινό Supabase project. Τα δεδομένα Time By Pass πρέπει να έχουν αυστηρό διαχωρισμό από τα δεδομένα Zelda Traveler.

## AI content pipeline
AI-generated content είναι πρόταση, όχι authoritative state. Κάθε οντότητα χρειάζεται μοναδικό ID και περνά ελέγχους uniqueness, schema, balance, rarity, drop probabilities και combat compatibility. Η παραγωγή και μόνιμη αποθήκευση εικόνων απαιτούν εξωτερική υπηρεσία και asset storage.

## Οργάνωση
- `/docs`: αποφάσεις, αρχιτεκτονική, κανόνες και roadmap.
- `/content`: versioned game data.
- `/src`: modules ανά domain όταν μεγαλώσει η εφαρμογή.
- `/assets`: εικόνες, εικονίδια και άλλα στατικά στοιχεία.
- Root `index.html`, `style.css`, `app.js`: ελαφρύ entry point του πρωτοτύπου.
