# Development Conventions

**Status:** Approved project-wide conventions  
**Scope:** All future Time By Pass code, content, assets and documentation.

## 1. Repository-first

GitHub is the versioned home for source code, static assets, static game definitions, approved content, configuration, migrations, tests and documentation.

Supabase is reserved for live, mutable, shared or private runtime data that requires persistence, authorization, transactions or synchronization. Never place secrets, player records, live state or production exports in Git.

Use this rule:
- Definition/template/ruleset = Git.
- Player/world state created through gameplay = Supabase.
- Approved content promoted into a versioned release = Git after review.
- Live generated events and state-changing AI output = Supabase, with validation and provenance.

## 2. One shared stylesheet

The application has one canonical stylesheet: `src/styles/main.css`.

All CSS belongs in that file, grouped into documented sections:
1. Design tokens and themes.
2. Reset and global typography.
3. Shared layout primitives.
4. Navigation and shell.
5. Shared controls and cards.
6. Feature sections, with namespaced selectors.
7. Responsive breakpoints.
8. Accessibility and reduced-motion rules.

Do not create per-feature or per-component `style.css`, CSS modules, CSS-in-JS, scattered style tags or routine inline styles. Do not duplicate tokens. Add a new section to the canonical stylesheet and document the feature's class namespace. A narrowly justified exception requires a recorded Architecture Decision Record before implementation.

## 3. Incremental folder growth

Create folders when a real feature or implementation step needs them. Avoid speculative empty directories. Every meaningful folder must contain a README or nearby Markdown index explaining its purpose, contents, dependencies, data ownership, invariants and tests.

Feature documentation should use a consistent structure:
- Purpose and non-goals
- User-facing behavior
- Rules/invariants
- Data model and ownership (Git vs Supabase)
- Interfaces/dependencies
- Security and permissions
- Failure and recovery behavior
- Tests and acceptance criteria
- Change history and related decisions

## 4. Documentation is part of implementation

A feature is not complete when only its code exists. Update, as applicable:
- Master Design when game rules change.
- Architecture when system boundaries or data flow change.
- Design System when visual tokens or patterns change.
- Feature Markdown when behavior/interfaces change.
- Decision log when a meaningful decision is approved or superseded.
- README/index files when folder structure changes.
- Tests and migration notes when data behavior changes.

Never silently overwrite a previously approved rule. Record the new decision, its reason, affected systems and migration/compatibility plan.

## 5. AI project-context protocol

Before designing or changing a feature, read:
1. `docs/AI-CONTEXT.md`
2. `docs/MASTER-DESIGN.md`
3. Relevant sections of `docs/ARCHITECTURE.md`
4. `docs/DESIGN-SYSTEM.md` for UI work
5. The feature's own README/specification
6. Relevant entries in `docs/DECISIONS.md`
7. Related migrations, interfaces and tests

Do not assume the entire repository is present in conversational memory. Retrieve the current files from the repository. Treat approved decisions and documented invariants as constraints. If sources conflict, stop and identify the conflict; do not invent a resolution.

AI-generated code and content must be reviewed, validated and tested. AI is not authorized to bypass server-side rules, RLS, validation or economy/combat invariants.

## 6. Change safety

- Prefer small, reviewable commits.
- Do not combine unrelated features in one change.
- Check existing behavior and callers before changing interfaces.
- Add/update tests for rules, permissions, calculations and regressions.
- Database changes require ordered migrations and a rollback/recovery plan.
- Never edit production data or secrets as part of routine feature work.
- Report exactly what changed, what was tested and what remains unverified.

## 7. Naming and ownership

Use stable, descriptive names. Feature-specific code and selectors must be namespaced to avoid collisions. Shared primitives belong in shared locations; domain logic belongs to its owning feature. Avoid duplicate implementations of the same rule or visual component.


## 8. Solo/group persistence boundary

Every gameplay feature must declare whether its actions are:
- **Solo-local:** IndexedDB only; no Supabase request for ordinary solo progress.
- **Group/shared:** server command to Supabase, authoritative validation/commit, then local cache update after acknowledgement.

A feature may contain both action types, but each command must be explicitly classified. Solo-local actions must not mutate shared state. Group/shared actions must never be confirmed from a local-only write. Use the same character across both modes and implement join/leave transitions only according to D-008: validated server import before joining, final acknowledged server snapshot before resuming solo saves, idempotency and version checks throughout.


## 9. Local backup timing and legacy movement pool
- The former 24-action movement pool is legacy-only under D-011 and must not be extended as the new activity-energy economy.
- Keep the local backup schedule independent from gameplay energy: one local snapshot daily at/after 23:50 `Europe/Athens`, with catch-up before later solo mutations when the browser missed the deadline.
- Use `Europe/Athens` calendar-day calculations and test both winter/summer offsets and DST boundaries.
- Backup writes must be transactional and retain previous recovery points; never overwrite the only valid backup.
