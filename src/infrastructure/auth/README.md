# Shared account integration

Time By Pass uses the existing shared `app-accounts` Edge Function for common
identity registration/login and its opaque profile token. It does not use
Supabase Auth JWTs. The profile token is stored in sessionStorage and is
validated server-side against the hashed `app_account_sessions` record.

The Time By Pass application membership is independent and is activated
through the `timepassby-account` Edge Function. A shared account can exist
without a Time By Pass membership. Zelda linkage is optional and uses the
existing `app-accounts.linkProvider` action with a verified Zelda player
session token.

No Zelda credentials or session tokens are copied into Time By Pass storage.
Do not place profile tokens, Zelda player tokens or service-role credentials
in IndexedDB, localStorage, URLs, logs or Git.

Tests use mocked HTTP responses; live account registration and Zelda linking
must be tested in the browser against the deployed shared project.

## Credential formats

The shared identity service accepts either a numeric PIN (4–12 digits) or
a password (6–20 characters) for new profile registration. The browser form
lets the player choose the format explicitly and validates it before submit.
The Edge Function enforces the same registration rule; login remains backward
compatible with existing credentials that may be longer than 20 characters.
PINs and passwords use the same salted PBKDF2 credential storage and the
existing server-side login gate. Do not store or log either value.
