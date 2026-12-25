# UI components

Reusable application UI components live here.

- `WorldMapPanel.tsx` renders the first playable solo map and activity loop.
- The component calls application services only; game rules and persistence remain outside the UI.
- Shared group mode currently renders a clear unavailable-state message because server-authoritative multiplayer world services are not deployed.
- Styling belongs in the shared `src/styles/main.css`; avoid feature-local style files.
