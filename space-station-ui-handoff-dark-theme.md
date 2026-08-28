# Handoff: Station Command — Visual Token Revision

This is a revision of the "Station Command" design handoff (Status +
Purchasing screens), not a new design. **Keep everything in the
original handoff except the design tokens section** — the layout,
component structure, interactions, state shape, and asset-folder
mapping are all approved as-is and shouldn't change. Only the colors,
type, and shadow/glow treatment below replace that one section of the
original doc.

**Why this revision exists:** the original's warm cream/tan/terracotta
palette and rounded display font (Caprasimo) read as a lifestyle/
wellness app, not a sci-fi game — a real mismatch against everything
else already built (the dark circuit-texture start screen, the black-
background equipment art, the cyan-glow app icon). This revision
brings the token layer in line with that already-established identity
instead of introducing a second, conflicting one.

**Sequencing note:** build this before wiring in the station-physics
display and energy panel from the recent addendum batch — both land
on the Status screen this redesign replaces, so building them into the
current layout first would mean redoing that work immediately after.

---

## Design tokens (replaces the "Organic" system entirely)

**Colors**
- Background: `#0a0e1a` (near-black navy)
- Surface (cards/panels): `#131a2b`
- Surface-raised (modals, the order panel): `#1a2338`
- Text primary: `#e8eef5`
- Text secondary/muted: `#8fa0b8`
- Divider: `rgba(232,238,245,0.12)` — a hairline, ~12% light on dark

- Accent (cyan-blue glow) ramp 100→900:
  `#e0fbff #b8f2ff #7de8ff #3dd9f5 #22c3e0 #1aa3c2 #147d94 #0f5c6e #0a3d49`
  (500 = base glowing cyan, matches the app icon and ring/equipment
  glow already used throughout the project)
- Accent-2 (amber, for alerts/urgency only) ramp 100→900:
  `#fff8e1 #ffecb3 #ffd54f #ffb300 #f59300 #d97d00 #b56600 #8f5000 #6b3c00`
  — reserved specifically for urgent decision items and warnings; the
  cool/warm contrast (cyan base, amber alert) is worth keeping exactly
  as the original design used it, just with the base flipped dark.
- Neutral ramp 100→900 (borders, inactive states):
  `#f0f3f7 #d9e0e8 #b8c2cf #94a1b3 #6f7d91 #566173 #3d4658 #262d3a #14192480`

**Type**
- Heading font: **use whatever font is already implemented for
  titles/headings in the existing app** — not Caprasimo, and not a
  new font choice from this handoff. Match what's already there rather
  than introducing a third typeface into the project.
- Body font: Figtree is fine to keep as-is — neutral enough not to
  clash with a sci-fi tone.
- Same type scale as the original (11–30px per role) — only the
  typeface for headings changes, not the sizing.

**Spacing, radius:** unchanged from the original handoff — 4.4px base
unit scale, same radius values (8/16/28px, pills at 999px).

**Shadows → glows.** The original's soft dark drop-shadows don't read
correctly on a dark background — replace with glow treatment using
the accent color:
- Resting cards: `0 1px 2px rgba(0,0,0,0.4)` (a plain dark shadow is
  still correct here, just for depth, not emphasis)
- **Emphasis/active/selected state** (active ring slots, the selected
  tab, focused inputs, the "Confirm purchase" button): a soft cyan
  glow — `0 0 12px rgba(61,217,245,0.5), 0 0 2px rgba(61,217,245,0.8)`
  — this is the "glowing blue border" treatment already liked
  elsewhere in the project, applied here as the primary way this UI
  signals "this is active/selected/important," replacing the
  original's reliance on filled terracotta backgrounds for the same
  purpose.
- Modals (build picker): `0 0 40px rgba(61,217,245,0.25), 0 12px 32px rgba(0,0,0,0.5)`
  — a wider, softer glow plus a grounding dark shadow, so the dialog
  reads as lifted and lit rather than just cut out from the backdrop.

**Ring slot borders specifically:** keep the category-coded border-
color idea from the original (life support / revenue / infrastructure
as distinct colors), but shift the palette to sit inside the dark
theme rather than the original's sage/terracotta/neutral trio — e.g.
cyan for life support, amber for revenue, neutral gray-blue for
infrastructure — so category color-coding survives the retheme rather
than getting lost.

---

Everything else — layout, grid behavior, interaction rules, state
shape, and the full asset-folder mapping table — carries over from the
original handoff unchanged.
