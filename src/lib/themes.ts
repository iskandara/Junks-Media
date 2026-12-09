// Show ambience presets. Editors pick one in the CMS; optional fields override parts of it.
// Every preset's text colour passes WCAG AA (4.5:1) on its background.

export const FONTS = {
  anton: { label: 'Anton (condensed poster)', family: "'Anton', sans-serif", google: 'Anton' },
  pirata: { label: 'Pirata One (blackletter)', family: "'Pirata One', cursive", google: 'Pirata+One' },
  bebas: { label: 'Bebas Neue (tall caps)', family: "'Bebas Neue', sans-serif", google: 'Bebas+Neue' },
  archivoBlack: { label: 'Archivo Black (heavy grotesk)', family: "'Archivo Black', sans-serif", google: 'Archivo+Black' },
  specialElite: { label: 'Special Elite (typewriter)', family: "'Special Elite', monospace", google: 'Special+Elite' },
  dmSerif: { label: 'DM Serif Display (elegant serif)', family: "'DM Serif Display', serif", google: 'DM+Serif+Display' },
  shrikhand: { label: 'Shrikhand (fat retro script)', family: "'Shrikhand', cursive", google: 'Shrikhand' },
} as const;
export type FontId = keyof typeof FONTS;
export const FONT_IDS = Object.keys(FONTS) as [FontId, ...FontId[]];

export const TEXTURE_IDS = ['none', 'halftone', 'grain', 'stripes'] as const;
export type Texture = (typeof TEXTURE_IDS)[number];
export const MOTIF_IDS = ['none', 'star', 'circle', 'bolt'] as const;
export type Motif = (typeof MOTIF_IDS)[number];

interface Preset {
  label: string;
  background: string;
  text: string;
  accent: string; // large type, stamps and texture only; never body text
  paper: string; // card/poster surface on top of the background
  paperText: string;
  font: FontId;
  texture: Texture;
  motif: Motif;
}

export const PRESETS = {
  'junks-red': {
    label: 'Junks red',
    background: '#D71F1A',
    text: '#FFFFFF',
    accent: '#FFE27A',
    paper: '#F2EBDC',
    paperText: '#141414',
    font: 'anton',
    texture: 'none',
    motif: 'none',
  },
  'poster-cream': {
    label: 'Cream poster (black star, pink halftone)',
    background: '#F2EBDC',
    text: '#141414',
    accent: '#E8508C',
    paper: '#FFE27A',
    paperText: '#141414',
    font: 'anton',
    texture: 'halftone',
    motif: 'star',
  },
  'gothic-maroon': {
    label: 'Gothic maroon',
    background: '#4A0B12',
    text: '#F3D9C4',
    accent: '#F0412B',
    paper: '#F3D9C4',
    paperText: '#4A0B12',
    font: 'pirata',
    texture: 'grain',
    motif: 'none',
  },
  'xerox-yellow': {
    label: 'Xerox yellow',
    background: '#F2C230',
    text: '#111111',
    accent: '#111111',
    paper: '#FFFFFF',
    paperText: '#111111',
    font: 'archivoBlack',
    texture: 'grain',
    motif: 'bolt',
  },
  'night-blue': {
    label: 'Night blue',
    background: '#101B3D',
    text: '#EDE6D6',
    accent: '#7FD3E6',
    paper: '#EDE6D6',
    paperText: '#101B3D',
    font: 'bebas',
    texture: 'stripes',
    motif: 'circle',
  },
  'mint-retro': {
    label: 'Mint retro',
    background: '#BFE3C9',
    text: '#13261A',
    accent: '#E2462B',
    paper: '#FFF7E6',
    paperText: '#13261A',
    font: 'shrikhand',
    texture: 'halftone',
    motif: 'circle',
  },
} satisfies Record<string, Preset>;

export type PresetId = keyof typeof PRESETS;
export const PRESET_IDS = Object.keys(PRESETS) as [PresetId, ...PresetId[]];

export interface ThemeInput {
  preset: PresetId;
  headlineFont?: FontId;
  texture?: Texture;
  motif?: Motif;
  background?: string;
  text?: string;
  accent?: string;
}

function luminance(hex: string): number {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Resolve a show's theme. A custom background without a readable text colour gets black or white. */
export function resolveTheme(input: ThemeInput | undefined) {
  const base = PRESETS[input?.preset ?? 'poster-cream'];
  const background = input?.background ?? base.background;
  let text = input?.text ?? (input?.background ? undefined : base.text);
  if (!text || contrast(text, background) < 4.5) {
    text = contrast('#141414', background) >= contrast('#FFFFFF', background) ? '#141414' : '#FFFFFF';
  }
  const fontId = input?.headlineFont ?? base.font;
  return {
    background,
    text,
    accent: input?.accent ?? base.accent,
    paper: base.paper,
    paperText: base.paperText,
    fontId,
    font: FONTS[fontId].family,
    texture: input?.texture ?? base.texture,
    motif: input?.motif ?? base.motif,
  };
}
export type Theme = ReturnType<typeof resolveTheme>;

/** CSS custom properties for a themed block. */
export function themeStyle(t: Theme): string {
  return `--bg:${t.background};--ink:${t.text};--accent:${t.accent};--paper:${t.paper};--paper-ink:${t.paperText};--headline:${t.font};`;
}

/** Google Fonts stylesheet URL for the given font ids plus the site's base fonts. */
export function googleFontsUrl(fontIds: Iterable<FontId>): string {
  const families = new Set<string>(['Archivo:wght@400;600;800', 'Pacifico', FONTS.anton.google]);
  for (const id of fontIds) families.add(FONTS[id].google);
  return `https://fonts.googleapis.com/css2?${[...families].map((f) => `family=${f}`).join('&')}&display=swap`;
}
