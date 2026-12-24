// Show ambience presets. Editors pick one in the CMS; optional fields override parts of it.
// Every preset's text colour passes WCAG AA (4.5:1) on its background.

// glyph: average uppercase letter width in em, measured in Chromium (+5% headroom). Used to size headlines
// so the longest word fits on one line (see .fit-title in global.css).
// 'Noto Sans JP' sits in every stack so Japanese titles get a heavy poster face; it only loads on pages
// that have Japanese text (see googleFontsUrl and showFonts).
const JP = "'Noto Sans JP'";
export const FONTS = {
  anton: { label: 'Anton (condensed poster)', family: `'Anton', ${JP}, sans-serif`, google: 'Anton', glyph: 0.47 },
  pirata: { label: 'Pirata One (blackletter)', family: `'Pirata One', ${JP}, cursive`, google: 'Pirata+One', glyph: 0.43 },
  bebas: { label: 'Bebas Neue (tall caps)', family: `'Bebas Neue', ${JP}, sans-serif`, google: 'Bebas+Neue', glyph: 0.4 },
  archivoBlack: { label: 'Archivo Black (heavy grotesk)', family: `'Archivo Black', ${JP}, sans-serif`, google: 'Archivo+Black', glyph: 0.79 },
  specialElite: { label: 'Special Elite (typewriter)', family: `'Special Elite', ${JP}, monospace`, google: 'Special+Elite', glyph: 0.64 },
  dmSerif: { label: 'DM Serif Display (elegant serif)', family: `'DM Serif Display', ${JP}, serif`, google: 'DM+Serif+Display', glyph: 0.63 },
  shrikhand: { label: 'Shrikhand (fat retro script)', family: `'Shrikhand', ${JP}, cursive`, google: 'Shrikhand', glyph: 0.75 },
} as const;
export type FontId = keyof typeof FONTS;
export const FONT_IDS = Object.keys(FONTS) as [FontId, ...FontId[]];
/** A font request for a page: a show font, or 'jp' for the Japanese fallback. */
export type FontRequest = FontId | 'jp';
/** Japanese (and other CJK) characters that the Latin poster fonts lack. */
export const CJK = /[぀-ヿ㐀-鿿ｦ-ﾟ]/;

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
    background: '#CF3239',
    text: '#FFFFFF',
    accent: '#FFE27A',
    paper: '#F2EBDC',
    paperText: '#141414',
    font: 'anton',
    texture: 'none',
    motif: 'none',
  },
  // The id stays 'poster-cream' so saved shows keep working; it is white since 9 Dec 2026 (owner's request).
  'poster-cream': {
    label: 'White poster (black star, pink halftone)',
    background: '#FFFFFF',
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
    font: 'anton',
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
    font: 'anton',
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
    font: 'anton',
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
    font: 'anton',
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
  // Owner's request (24 Dec 2026): every show's headings use Anton. A headlineFont saved on older
  // entries is ignored; the other fonts stay in FONTS so they can come back as a choice later.
  const fontId: FontId = 'anton';
  return {
    background,
    text,
    accent: input?.accent ?? base.accent,
    paper: base.paper,
    paperText: base.paperText,
    fontId,
    font: FONTS[fontId].family,
    glyph: FONTS[fontId].glyph,
    texture: input?.texture ?? base.texture,
    motif: input?.motif ?? base.motif,
  };
}
export type Theme = ReturnType<typeof resolveTheme>;

/** CSS custom properties for a themed block. */
export function themeStyle(t: Theme): string {
  return `--bg:${t.background};--ink:${t.text};--accent:${t.accent};--paper:${t.paper};--paper-ink:${t.paperText};--headline:${t.font};--glyph:${t.glyph};`;
}

/** CSS variables that let .fit-title size a headline so its longest word fits on one line. */
export function fitStyle(text: string): string {
  const longest = Math.max(1, ...text.split(/\s+/).map((w) => [...w].length));
  const length = [...text].length;
  // Long bills step down so they stay a poster headline instead of a wall of type.
  const lenScale = length > 48 ? 0.62 : length > 30 ? 0.78 : 1;
  return `--longest:${longest};--len-scale:${lenScale};`;
}

/** Google Fonts stylesheet URL for the given fonts plus the site's base fonts. */
export function googleFontsUrl(fonts: Iterable<FontRequest>): string {
  // Space Mono is the receipt menu (Header.astro).
  const families = new Set<string>(['Archivo:wght@400;600;800', FONTS.anton.google, 'Space+Mono:wght@400;700']);
  // Noto Sans JP is served in unicode-range slices, so a page only downloads the glyphs it shows.
  for (const id of fonts) families.add(id === 'jp' ? 'Noto+Sans+JP:wght@900' : FONTS[id].google);
  return `https://fonts.googleapis.com/css2?${[...families].map((f) => `family=${f}`).join('&')}&display=swap`;
}
