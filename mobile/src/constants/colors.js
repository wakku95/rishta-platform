/**
 * RaabtaNow Mobile Color Theme — Unified Premium Light Theme
 * Synced 1:1 with https://raabtanow.com high-contrast light palette & typography tokens.
 */
export const Colors = {
  // Semantic Light Theme Tokens (Preferred for all new & updated screens)
  surface: {
    canvas: '#FFFDF9',       // Main warm cream screen background
    alt: '#F7F3FA',          // Alternate soft lavender section / subtle surface
    header: '#F5EFFA',       // Soft lavender card header
    card: '#FFFFFF',         // Pure white card & modal surface
    aboutBg: '#FFF7DF',      // Warm cream About box background
    aboutBorder: '#F3DC94',  // Warm gold About box border
    aboutLabel: '#7A5600',   // High-contrast About label
    border: '#E9DFF0',       // Soft lavender card border
    borderStrong: '#D9C6E8', // Stronger lavender avatar/input border
    iconBorder: '#E0D2EC',   // Compact header icon button border
    pinkBg: '#FCE7F0',       // Pink match badge background
    pinkText: '#9D1450',     // Pink match badge text
  },

  brand: {
    purple: '#6B2F8F',       // Primary plum-purple brand accent
    purpleDark: '#3D1756',   // Deep plum heading accent (Age & City)
    rose: '#B4175A',         // Brand gradient end rose
    accent: '#C81E5A',       // "Now" logo accent
    gold: '#F6C744',         // Primary CTA gold button
    goldPressed: '#EBB930',  // Gold pressed state
    goldBorder: '#E5B635',   // Gold border
    goldText: '#2B1A05',     // WCAG AAA dark text on gold
    link: '#6941A5',         // Accessible link purple
  },

  text: {
    primary: '#29243A',      // H1 / Main headings
    heading: '#30283D',      // H2 / H3 section headings
    body: '#514B5D',         // Body copy (high contrast)
    secondary: '#625B6E',    // Secondary info
    label: '#51475D',        // Form labels
    muted: '#6C6280',        // Metadata / IDs
    placeholder: '#898294',  // Input placeholders
  },

  // Remapped Legacy Background Tokens (Keep backwards compatibility across all screens)
  navy: {
    950: '#F5EFFA',
    900: '#FFFDF9',
    850: '#FFFFFF',
    800: '#F7F3FA',
    750: '#E9DFF0',
    700: '#D9C6E8',
  },

  // Primary Brand Accent (Plum-Rose)
  magenta: {
    900: '#F7F3FA',
    800: '#6E1032',
    700: '#831340',
    600: '#9D1450',
    500: '#B4175A',
    400: '#C81E5A',
    300: '#D9467A',
    200: '#F7C6DA',
    100: '#FCE7F0',
    50: '#FDF2F8',
  },

  // Refined Plum / Violet Accent
  purple: {
    900: '#3D1756',
    800: '#4F216E',
    700: '#5B2A82',
    600: '#6B2F8F',
    500: '#6941A5',
    400: '#7E57C2',
    300: '#B39DDB',
    200: '#E0D2EC',
    100: '#F5EFFA',
    50: '#FAF7FC',
  },

  // Primary Gold CTA (500) & High-Contrast Warm Amber-Gold Text Shades (300/400/600)
  gold: {
    600: '#7A5600',
    500: '#F6C744',
    400: '#92400E',
    300: '#B45309',
  },

  // Amber Accent (High-contrast on light surfaces)
  amber: {
    700: '#92400E',
    600: '#B45309',
    500: '#D97706',
    400: '#B45309',
    300: '#92400E',
    200: '#7A5600',
    100: '#FEF3C7',
  },

  // Cyan / Teal Accent (Overseas & Guardian ID badges — high-contrast text)
  cyan: {
    700: '#0B5F73',
    600: '#0B5F73',
    500: '#0E7490',
    400: '#0B5F73',
    300: '#0E7490',
    200: '#0B5F73',
    100: '#EFF9FA',
  },

  // Success / ID Submitted Badge
  emerald: {
    700: '#166545',
    600: '#047857',
    500: '#059669',
    400: '#166545',
    300: '#059669',
    200: '#C6EBD8',
    100: '#ECFDF5',
  },

  // Danger / Errors
  rose: {
    700: '#9F1239',
    600: '#BE123C',
    500: '#E11D48',
    400: '#BE123C',
    300: '#E11D48',
    200: '#FECDD3',
    100: '#FFF1F2',
  },

  // High-Contrast Typography & Border Scale (Synced with Web Light Theme)
  slate: {
    900: '#29243A',
    800: '#ECE6F2',
    700: '#E1DAE9',
    600: '#D8D0E3',
    500: '#777080',
    400: '#625B6E',
    300: '#514B5D',
    200: '#30283D',
    100: '#29243A',
    50: '#F7F3FA',
  },

  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
};
