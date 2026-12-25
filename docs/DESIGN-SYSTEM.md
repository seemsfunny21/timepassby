# Time By Pass — Visual Design System

**Status:** Approved visual direction  
**Scope:** Time By Pass only. This document defines the visual language for the browser game; it does not authorize changes to Zelda Traveler.

## 1. Art direction

The visual identity is **dark, epic high fantasy with restrained luxury**. The interface should feel like a well-crafted fantasy chronicle or strategy-RPG, not a generic dashboard and not a noisy mobile game.

Core principles:
- A dark, calm interface provides the frame; world art and game content provide the color.
- Gold communicates importance, rarity, achievement and ceremonial significance. It is not a universal border or default button color.
- Every major content type has a recognizable visual treatment, while sharing the same underlying design language.
- Information density is controlled: readable at a glance, with deeper detail available on demand.
- The world should feel expansive and alive through illustration, maps, lore and changing regional identities—not through heavy animation.

## 2. Color system

### Foundation
| Token | Hex | Use |
|---|---|---|
| --world-bg | #101216 | Main application background |
| --surface-1 | #191D23 | Main panels and cards |
| --surface-2 | #222832 | Raised cards, menus, selected surfaces |
| --surface-3 | #2C333E | Hover/active surfaces and subtle separators |
| --text-primary | #F2EEE5 | Main text |
| --text-secondary | #B8B4AA | Supporting text |
| --text-muted | #858991 | Metadata and disabled information |
| --line-subtle | #343A43 | Borders and dividers |

### Gold — semantic accent
| Token | Hex | Use |
|---|---|---|
| --gold-muted | #9C7B43 | Subtle trim and inactive ornament |
| --gold | #C6A15B | Important actions and selected highlights |
| --gold-bright | #E8CC87 | Rare moments, rewards and premium emphasis |

Gold usage must remain selective. Ordinary panels, body text and routine navigation must not become gold-heavy.

### Functional colors
Use restrained, accessible colors for success, warning, danger and information. These are semantic signals, not decoration. Never communicate state by color alone; pair color with text or an icon.

### Item rarity colors
- Common: neutral stone/grey.
- Uncommon: green.
- Rare: blue.
- Epic: violet.
- Legendary: gold.

Rarity colors belong primarily to item identity, borders, badges and reward moments. They must not recolor the entire application.

## 3. Typography

- **Display/headings:** a classical serif with strong Greek glyph coverage (preferred family: Noto Serif Display or a metrically similar licensed alternative).
- **Body/UI:** a clean sans-serif with excellent Greek readability (preferred family: Inter or a metrically similar alternative).
- Use display typography for page titles, chapter names, kingdom names, major NPCs and ceremonial moments.
- Use sans-serif for paragraphs, descriptions, stats, controls, tables, logs and all frequently scanned information.
- Body text must remain comfortably readable on desktop and mobile. Avoid tiny all-caps labels and long passages in decorative fonts.
- Always verify Greek tonos, dialytika, punctuation and mixed Greek/Latin/numeric strings before choosing final font files.

## 4. Shape, depth and ornament

- Cards use a consistent, moderately rounded geometry; avoid excessive pill-shaped containers.
- Use fine borders, restrained shadows and subtle layered surfaces to establish hierarchy.
- Decorative corners, engraved lines, runic motifs and parchment textures are reserved for special panels, lore and ceremonial content.
- Avoid ornamental frames around every component.
- Keep controls visually obvious and large enough to use comfortably on touch screens.

## 5. Layout and navigation

### Desktop-first
- Use a persistent primary navigation rail/sidebar for the major game areas.
- Keep account identity, notifications and essential player status consistently accessible.
- Give the main content area enough width for maps, party information and multi-column card layouts.
- Use a clear page hierarchy: page title, primary action, key status, then supporting content.

### Mobile
- Reflow layouts rather than shrinking desktop panels.
- Use compact top-level identity/status and an accessible primary navigation pattern suited to narrow screens.
- Stack cards and move secondary information into expandable sections where appropriate.
- Avoid horizontal scrolling for core gameplay and avoid hiding essential actions behind hover.
- Keep touch targets generous and preserve readable type sizes.

## 6. Core visual components

### Player profile
A clear hero identity area: portrait, name, race/class, level and essential resources. Attributes, equipment, skills and progression should be organized into distinct sections rather than one dense panel.

### Inventory and equipment
- Item cards prioritize artwork, item name, rarity, slot/type and the most meaningful stats.
- Comparison must make upgrades and trade-offs easy to understand.
- Equipped, bound, unavailable and selected states must be distinct.
- Legendary items may use stronger gold framing and bespoke art treatment, without sacrificing text contrast.

### Quests and story
- Chapter and main-story content should feel like a fantasy chronicle.
- Quest cards should make objective, status, location, party scope and reward legible.
- Narrative passages use the readable body font and a restrained reading width; decorative type is for headings only.

### World map and regions
- The map is a major visual feature: illustrated, colorful and progressively revealed.
- Each continent/kingdom/biome may have its own environmental palette, architecture and motifs while remaining part of one coherent world.
- Discovered, undiscovered, dangerous, quest-related and event locations need distinct visual states and accessible labels.
- Map controls and location details must work on both mouse and touch.

### Combat
- Use a card-based battle layout, not a 3D arena.
- The enemy/Boss illustration and status form the primary focal point.
- Party members, selected skills, equipment context and battle actions are arranged in a clear supporting hierarchy.
- Damage, healing, buffs, debuffs, contribution and battle history must be understandable without relying on animation.
- High-stakes actions require clear confirmation and visible results.

### Notifications and events
- Separate critical threats, personal updates and low-priority world news.
- Critical events receive strong but controlled emphasis; routine notifications should not dominate the interface.
- A world chronicle/newspaper may use a more editorial visual treatment while preserving the shared typography and colors.

## 7. Illustration and image direction

- Use original or properly licensed fantasy illustrations wherever possible.
- Favor detailed painterly concept art with strong silhouettes, readable focal points and coherent lighting.
- Character, monster, Boss, weapon and region art should feel like it belongs to the same world.
- Each generated object may have unique art, but use consistent art-direction prompts, framing and quality standards.
- Avoid mixing unrelated stock-art styles, low-resolution thumbnails, watermarks or inconsistent AI image aesthetics.
- Keep gameplay information in HTML/text UI, not embedded in images, so it remains responsive, accessible and translatable.

## 8. Motion and effects

- Motion is functional and restrained: panel transitions, map reveal, reward emphasis and state changes.
- No constant particle effects, excessive glow, animated backgrounds or distracting movement.
- Important reward moments may use a brief, distinctive presentation; the underlying game must remain fully usable with motion disabled.
- Respect reduced-motion preferences.

## 9. Accessibility and usability

- Maintain strong text/background contrast.
- Pair color with labels, icons or text for rarity and status.
- Provide visible keyboard focus and complete keyboard navigation for core actions.
- Use semantic headings, buttons, form labels and accessible names.
- Ensure maps and illustrated cards have meaningful text alternatives or equivalent textual details.
- Test Greek and English content, long names, large numbers and narrow screens.
- Do not use decorative typography for dense or essential information.

## 10. Design quality bar

Before a screen is accepted:
1. Its primary action and current game state are obvious.
2. The information hierarchy works at a glance.
3. It remains readable with realistic Greek text and long item/quest names.
4. It works at desktop, tablet and mobile widths.
5. It does not rely on color, hover, animation or image text alone.
6. It looks like part of Time By Pass, not a generic admin panel.
7. It introduces no gameplay or data-model changes merely for visual effect.

## 11. Implementation boundary

This is the approved visual direction and design system, not a completed interface. Framework selection, component implementation, asset pipeline and final font packaging remain separate engineering decisions. Build screens against these tokens and principles; do not begin with arbitrary per-page styling.
