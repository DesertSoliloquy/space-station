import type { RingType } from '../types';

// Station Command design tokens — space-station-ui-handoff-dark-theme.md
// (the token-revision doc; layout/interactions/state-shape come from the
// original "Station Command" handoff and are unchanged). Centralizes what
// every screen previously hardcoded ad hoc (e.g. '#4ea8de' vs '#2f7bd6' vs
// '#9fd48a' for what was really the same semantic accent color).
export const colors = {
  bg: '#0a0e1a',
  surface: '#131a2b',
  surfaceRaised: '#1a2338',
  textPrimary: '#e8eef5',
  textSecondary: '#8fa0b8',
  divider: 'rgba(232,238,245,0.12)',

  // Cyan — base accent, 500 = the glowing cyan used throughout (app icon,
  // ring/equipment art glow).
  accent: {
    100: '#e0fbff',
    200: '#b8f2ff',
    300: '#7de8ff',
    400: '#3dd9f5',
    500: '#22c3e0',
    600: '#1aa3c2',
    700: '#147d94',
    800: '#0f5c6e',
    900: '#0a3d49',
  },
  // Amber — reserved specifically for urgent decision items and warnings;
  // never used as a general-purpose accent.
  accent2: {
    100: '#fff8e1',
    200: '#ffecb3',
    300: '#ffd54f',
    400: '#ffb300',
    500: '#f59300',
    600: '#d97d00',
    700: '#b56600',
    800: '#8f5000',
    900: '#6b3c00',
  },
  neutral: {
    100: '#f0f3f7',
    200: '#d9e0e8',
    300: '#b8c2cf',
    400: '#94a1b3',
    500: '#6f7d91',
    600: '#566173',
    700: '#3d4658',
    800: '#262d3a',
    900: '#14192480',
  },
} as const;

// 4.4px base unit × 1.1 density, same scale as the original handoff —
// only the color/type/shadow layer changed, per the revision doc.
export const spacing = {
  1: 4.4,
  2: 8.8,
  3: 13.2,
  4: 17.6,
  6: 26.4,
  8: 35.2,
} as const;

export const radius = {
  sm: 8,
  md: 16,
  lg: 28,
  pill: 999,
} as const;

// Shadows → glows. Resting cards keep a plain dark shadow for depth, not
// emphasis; emphasis/active/selected states get a soft cyan glow instead
// of the original's filled-background treatment; modals get a wider,
// softer glow plus a grounding dark shadow. RN 0.86 (Fabric-only at this
// Expo SDK — no newArchEnabled override, and the old renderer is gone at
// this RN version) supports the CSS-string `boxShadow` style prop
// directly, so these are usable as-is via `style={{ boxShadow: ... }}`.
export const shadow = {
  resting: { boxShadow: '0 1px 2px rgba(0,0,0,0.4)' },
  emphasis: { boxShadow: '0 0 12px rgba(61,217,245,0.5), 0 0 2px rgba(61,217,245,0.8)' },
  modal: { boxShadow: '0 0 40px rgba(61,217,245,0.25), 0 12px 32px rgba(0,0,0,0.5)' },
} as const;

// Heading font: whatever's already implemented in the app (Orbitron),
// per the revision doc's explicit instruction — not Caprasimo, not a new
// choice. Body font: Figtree, newly added (@expo-google-fonts/figtree),
// per the doc's "fine to keep as-is" call for body text specifically.
export const font = {
  heading600: 'Orbitron_600SemiBold',
  heading700: 'Orbitron_700Bold',
  body: 'Figtree_400Regular',
  bodyMedium: 'Figtree_500Medium',
  bodySemiBold: 'Figtree_600SemiBold',
  bodyBold: 'Figtree_700Bold',
} as const;

// Ring category coding, shifted from the original's sage/terracotta/
// neutral trio into the dark-theme ramp per the revision doc: cyan for
// life support, amber for revenue, neutral gray-blue for infrastructure.
export type RingFamily = 'life' | 'revenue' | 'infra';

export const RING_TYPE_FAMILY: Record<RingType, RingFamily> = {
  'docking-bay': 'infra',
  'environment-comms': 'life',
  'habitation-medical': 'life',
  agriculture: 'life',
  'tourist-arcade': 'revenue',
  entertainment: 'revenue',
  'science-education': 'revenue',
  'engineering-manufacturing': 'infra',
};

export const RING_FAMILY_COLOR: Record<RingFamily, string> = {
  life: colors.accent[500],
  revenue: colors.accent2[500],
  infra: colors.neutral[500],
};
