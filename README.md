# Time By Pass

Ένα συνεργατικό, card-based High Fantasy RPG με δυναμικό κόσμο, ασύγχρονες μάχες και AI-assisted Infinite Creation.

## Project documentation

- [Master Design](docs/MASTER-DESIGN.md) — οι συμφωνημένοι κανόνες και τα συστήματα του παιχνιδιού.
- [Technical Architecture](docs/ARCHITECTURE.md) — προτεινόμενη αρχιτεκτονική client, Supabase και AI.
- [Identity & Access](docs/IDENTITY-AND-ACCESS.md) — κοινή ταυτότητα χρήστη και ανεξάρτητη εγγραφή ανά παιχνίδι.
- [Implementation Roadmap](docs/ROADMAP.md) — σταδιακό πλάνο ανάπτυξης και κριτήρια ολοκλήρωσης.
- [World Map & Activity Economy](docs/features/WORLD-MAP-AND-ACTION-ECONOMY.md) — εγκεκριμένη νέα φιλοσοφία χάρτη, ταξιδιού, ενέργειας και συναντήσεων.
- [Development Conventions](docs/DEVELOPMENT-CONVENTIONS.md) — κοινό CSS, repository-first πολιτική και κανόνες τεκμηρίωσης.
- [AI Context Protocol](docs/AI-CONTEXT.md) — υποχρεωτική σειρά ανάγνωσης και έλεγχος συμβατότητας πριν από αλλαγές.
- [Decision Log](docs/DECISIONS.md) — εγκεκριμένες αποφάσεις και ιστορικό αλλαγών.
- [Local Persistence](docs/LOCAL-PERSISTENCE.md) — τι έχει υλοποιηθεί για solo saves, backups και group transitions.
- [Character Onboarding](src/application/character/README.md) — αρχικός κατάλογος και δημιουργία χαρακτήρα.

## Current status

Το repository διαθέτει κοινή σύνδεση λογαριασμού, Time By Pass membership, δημιουργία ενός χαρακτήρα ανά λογαριασμό και account-scoped solo αποθήκευση. Η παλιά προσωπική διαδρομή 24 κινήσεων και η αποστολή «Το Κάλεσμα της Πύλης» υπάρχουν ως legacy prototype. Με την D-011 εγκρίθηκε νέα κατεύθυνση: υβριδικός χάρτης με σημεία αλληλεπίδρασης, διαδρομές και timed travel, προσωπική/ομαδική ενέργεια δραστηριοτήτων, επιθεωρήσιμες συναντήσεις και ενέδρες, σταθερές φωλιές και δυναμικές απειλές. Το πρώτο solo-local playable slice περιλαμβάνει ήδη χάρτη 8 τοποθεσιών, timed travel, energy, εξερεύνηση, μάχες, ανταμοιβές, περιπολίες, ενέδρες και σφράγιση της αρχικής φωλιάς. Η κοινή ομαδική έκδοση και ο server-authoritative κόσμος παραμένουν υπό ανάπτυξη.

## Repository and data ownership

Το GitHub είναι η βασική αποθήκη για κώδικα, στατικά assets, versioned περιεχόμενο, migrations, tests και τεκμηρίωση. Η Supabase κρατά δυναμικά δεδομένα παικτών και κόσμου που απαιτούν ασφαλή αποθήκευση και συγχρονισμό. Όλο το styling συγκεντρώνεται σε ένα κοινό stylesheet: `src/styles/main.css`. Κάθε ουσιαστικός φάκελος/λειτουργία τεκμηριώνεται με Markdown.

## Core principles

- Desktop-first responsive web application, usable on mobile browsers.
- Server-authoritative gameplay and economy.
- AI-generated content is validated by deterministic game rules.
- Persistent, event-driven world simulation.
- Card-based presentation with static artwork and text.
- Security, auditability and idempotent operations from the beginning.


## Offline-first architecture

The desktop and mobile clients are designed to work from local cached assets and IndexedDB read models, with a durable command outbox and server-authoritative synchronization. See [Offline-First Architecture](docs/OFFLINE-FIRST-ARCHITECTURE.md). The initial PWA shell and local persistence foundation are now in source code; the full game, authenticated group backend and cross-device synchronization are not yet implemented.


## Approved client stack and gameplay persistence

- **Client:** React + TypeScript + Vite.
- **Offline/PWA:** Service Worker + Cache API for app/static assets.
- **Local database:** Dexie over IndexedDB.
- **Solo:** local-only persistence; no routine Supabase writes.
- **Group/shared:** Supabase server-authoritative commands and results.

The player uses one continuous character across solo and group play: solo saves and nightly backups are local; joining requires server-validated import, and leaving requires a final server snapshot. See D-008 and D-009 in [Decision Log](docs/DECISIONS.md) and the [Offline-First Architecture](docs/OFFLINE-FIRST-ARCHITECTURE.md).


## Legacy daily movement pool

The former 24-action movement pool remains only for compatibility with the legacy prototype and existing local records. It is superseded as the core gameplay economy by D-011's activity-energy model. The local solo recovery snapshot remains scheduled daily at/after 23:50 Europe/Athens. See [D-009 and D-011](docs/DECISIONS.md).


## Local development

Requires Node.js 22.12 or newer.

- npm install
- npm run dev
- npm run typecheck
- npm test
- npm run build

See [Local Persistence](docs/LOCAL-PERSISTENCE.md) for implemented scope and remaining backend requirements.


