# Time By Pass — Visual Design System

## Approved direction
**C — Modern RPG / MMORPG.** The interface should feel like a current PC/mobile RPG: compact information hierarchy, crisp typography, responsive HUD, polished card surfaces, clear interaction states and restrained motion.

## Non-negotiable preservation
- Keep the existing Map.jpeg artwork and its proportions/placement.
- Keep the four left-side race flags and their order: Dwarves, Elves, Humans, Orcs.
- Keep the existing map locations, enemy locations and travel behavior.
- Keep the card-based gameplay and the existing game mechanics.
- No changes to the game rules, save model or Supabase configuration as part of a visual refresh.

## Visual tokens
- Base: deep navy / graphite (#080d16).
- Panels: layered navy surfaces with subtle translucency and blur.
- Primary text: cool off-white (#e9f1fb).
- Muted text: blue-grey (#9aacc1).
- Accent: sky blue (#65b9f4).
- Secondary accent: teal (#55d6b0).
- Reward / legendary accent: warm gold (#e0b66b).
- Danger: soft red (#f07878).
- System-first sans-serif typography for readability.
- Rounded but restrained surfaces, thin cool borders, controlled shadows.

## Component language
- Top navigation: compact pill/rectangular buttons with clear hover/focus feedback.
- Hero HUD: portrait, class, health, energy and currency in one compact panel.
- Map markers: distinct shapes and color families for enemies, exploration and the central boss.
- Cards: layered panels with consistent title, subtitle, information tiles, content sections and action rows.
- Skills / inventory / quests: reusable rows with clear metadata and actions.
- Feedback: concise state colors for success, danger, progress and unavailable actions.

## Motion and accessibility
- Use short transitions for hover and modal entry only.
- Respect prefers-reduced-motion.
- Keep keyboard focus visible.
- Keep touch targets practical on mobile.
- Do not use motion or visual effects that obscure map information or slow down gameplay.

## Implementation boundary
The current redesign is a presentation layer in the shared style.css. It does not intentionally alter app.js game logic, map image data, location coordinates, character rules, combat calculations or persistence. Future artwork can be added as a separate content/asset phase after the refreshed layout has been play-tested.