// Content schemas. Keep in sync with public/admin/config.yml (ARCHITECTURE.md, section 4).
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { PRESET_IDS, FONT_IDS, TEXTURE_IDS, MOTIF_IDS } from './lib/themes';

// The CMS may save an emptied optional field as "" (or an image object with an empty src).
// Treat those as "not set" so a cleared field never breaks the build.
const isBlank = (v: unknown) =>
  v === '' || v === null || (typeof v === 'object' && v !== null && 'src' in v && !(v as { src: unknown }).src);
const opt = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (isBlank(v) ? undefined : v), schema.optional());

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a 6-digit hex colour like #D71F1A');
const url = z.url({ protocol: /^https$/ });

// Image + required alt text.
const picture = <I extends z.ZodType>(src: I) =>
  z.object({ src, alt: z.string().min(1, 'Alt text is required') });

const shows = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/shows' }),
  schema: ({ image }) =>
    z.object({
      // Length limits match public/admin/config.yml (maxlength). The layout is tested at these limits
      // with the worst-case data in src/dev/break-ui-fixtures.ts.
      title: z.string().max(70),
      subtitle: opt(z.string().max(80)),
      startDate: z.coerce.date(),
      endDate: z.coerce.date(),
      doorsOpen: opt(z.string().max(64)),
      city: z.string().max(40),
      genre: z.string().max(40),
      venue: reference('venues'),
      // Optional tour stops for a show with several dates and venues. When set, the date, venue and city
      // shown on the site come from here; startDate/endDate must still span them (status uses endDate).
      stops: z
        .array(
          z.object({
            date: z.coerce.date(),
            city: z.string().max(40),
            venue: reference('venues'),
            doorsOpen: opt(z.string().max(64)),
          }),
        )
        .default([]),
      heroImage: opt(picture(image())),
      areas: z
        .array(
          z.object({
            name: z.string(),
            description: opt(z.string()),
            artists: z.array(reference('artists')).default([]),
          }),
        )
        .default([]),
      gallery: z
        .array(z.object({ image: image(), alt: z.string().min(1), caption: opt(z.string()) }))
        .default([]),
      ticketUrl: opt(url),
      entryNotes: opt(z.string()),
      videoUrl: opt(url),
      featured: z.boolean().default(false),
      soldOut: z.boolean().default(false),
      theme: z
        .object({
          preset: z.enum(PRESET_IDS).default('poster-cream'),
          headlineFont: opt(z.enum(FONT_IDS)), // ignored since 24 Dec 2026: all shows use Anton
          texture: opt(z.enum(TEXTURE_IDS)),
          motif: opt(z.enum(MOTIF_IDS)),
          background: opt(hex),
          text: opt(hex),
          accent: opt(hex),
        })
        .default({ preset: 'poster-cream' }),
    })
    .refine((s) => s.endDate >= s.startDate, { message: 'End date must be on or after the start date' })
    .refine((s) => s.stops.every((st) => st.date >= s.startDate && st.date <= s.endDate), {
      message: 'Every tour stop date must fall between the start date and the end date',
    }),
});

const artists = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/artists' }),
  schema: ({ image }) =>
    z.object({ name: z.string(), photo: opt(picture(image())), link: opt(url) }),
});

const venues = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/venues' }),
  schema: z.object({ name: z.string().max(80), address: z.string().max(200), mapUrl: opt(url) }),
});

const merchCollections = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/collections' }),
  schema: z.object({ name: z.string(), order: z.number().default(0) }),
});

const products = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/products' }),
  schema: ({ image }) =>
    z.object({
      name: z.string(),
      photo: opt(picture(image())),
      price: z.string(),
      buyUrl: opt(url),
      collection: reference('collections'),
    }),
});

const team = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/team' }),
  schema: ({ image }) => z.object({ name: z.string(), role: z.string(), photo: opt(picture(image())) }),
});

const partners = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/partners' }),
  schema: ({ image }) => z.object({ name: z.string(), logo: opt(picture(image())), url: opt(url) }),
});

// News & Press: the editor pastes an article link and tags the shows it is about. At build time
// src/lib/news.ts reads the article's page for its image, title, summary, date and source; any field
// filled in here wins over what the page says. Keep in sync with public/admin/config.yml.
const news = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/news' }),
  schema: ({ image }) =>
    z.object({
      url,
      shows: z.array(reference('shows')).default([]),
      autoFill: z.boolean().default(true),
      title: opt(z.string().max(160)),
      summary: opt(z.string().max(400)),
      date: opt(z.coerce.date()),
      image: opt(picture(image())),
      source: opt(z.string().max(60)),
    }),
});

const settings = defineCollection({
  loader: glob({ pattern: ['site.json', 'about.md'], base: './src/content/settings' }),
  schema: ({ image }) =>
    z.object({
      // site.json
      siteName: z.string().optional(),
      tagline: z.string().optional(),
      contactEmails: z.object({ info: z.string().optional(), booking: z.string().optional() }).optional(),
      socials: z.array(z.object({ label: z.string(), url })).optional(),
      footerAudio: opt(z.string()),
      seo: z
        .object({
          defaultTitle: z.string(),
          defaultDescription: z.string(),
          ogImage: opt(image()),
        })
        .optional(),
      gaId: opt(z.string()),
      // about.md
      heroVideoUrl: opt(url),
      heroPoster: opt(picture(image())),
      logo: opt(image()),
      intro: opt(z.string()),
      storyImage: opt(picture(image())),
      storyImageSide: z.enum(['left', 'right']).optional(),
    }),
});

export const collections = {
  shows,
  artists,
  venues,
  collections: merchCollections,
  products,
  team,
  partners,
  news,
  settings,
};
