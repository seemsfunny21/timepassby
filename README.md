# Time By Pass

Ένα συνεργατικό, card-based High Fantasy RPG με δυναμικό κόσμο, ασύγχρονες μάχες και AI-assisted Infinite Creation.

## Project documentation

- [Master Design](docs/MASTER-DESIGN.md) — οι συμφωνημένοι κανόνες και τα συστήματα του παιχνιδιού.
- [Technical Architecture](docs/ARCHITECTURE.md) — προτεινόμενη αρχιτεκτονική client, Supabase και AI.
- [Identity & Access](docs/IDENTITY-AND-ACCESS.md) — κοινή ταυτότητα χρήστη και ανεξάρτητη εγγραφή ανά παιχνίδι.
- [Implementation Roadmap](docs/ROADMAP.md) — σταδιακό πλάνο ανάπτυξης και κριτήρια ολοκλήρωσης.
- [Development Conventions](docs/DEVELOPMENT-CONVENTIONS.md) — κοινό CSS, repository-first πολιτική και κανόνες τεκμηρίωσης.
- [AI Context Protocol](docs/AI-CONTEXT.md) — υποχρεωτική σειρά ανάγνωσης και έλεγχος συμβατότητας πριν από αλλαγές.
- [Decision Log](docs/DECISIONS.md) — εγκεκριμένες αποφάσεις και ιστορικό αλλαγών.

## Current status

Το repository βρίσκεται στη **Φάση 0 — Βάση έργου**. Έχει καταγραφεί ο σχεδιασμός, η αρχική τεχνική αρχιτεκτονική και το μοντέλο ταυτότητας/πρόσβασης. Δεν έχει ξεκινήσει ακόμη η υλοποίηση gameplay ή η σύνδεση με Supabase.

## Repository and data ownership

Το GitHub είναι η βασική αποθήκη για κώδικα, στατικά assets, versioned περιεχόμενο, migrations, tests και τεκμηρίωση. Η Supabase κρατά δυναμικά δεδομένα παικτών και κόσμου που απαιτούν ασφαλή αποθήκευση και συγχρονισμό. Όλο το styling συγκεντρώνεται σε ένα κοινό stylesheet: `src/styles/main.css`. Κάθε ουσιαστικός φάκελος/λειτουργία τεκμηριώνεται με Markdown.

## Core principles

- Desktop-first responsive web application, usable on mobile browsers.
- Server-authoritative gameplay and economy.
- AI-generated content is validated by deterministic game rules.
- Persistent, event-driven world simulation.
- Card-based presentation with static artwork and text.
- Security, auditability and idempotent operations from the beginning.
