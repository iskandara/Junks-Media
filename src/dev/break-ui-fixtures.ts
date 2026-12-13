// Dev-only worst-case data for /dev/break-ui/. Never imported by a production page.
// Shaped exactly like entries from the shows and venues collections, so components receive it
// through the same props as real content. Every value is labelled "Sample" (no real artists).
import type { CollectionEntry } from 'astro:content';
import type { Show } from '../lib/shows';

type ShowData = CollectionEntry<'shows'>['data'];
type Venue = CollectionEntry<'venues'>;

const base: Omit<ShowData, 'title' | 'startDate' | 'endDate' | 'city' | 'genre'> = {
  venue: { collection: 'venues', id: 'sample-venue-jakarta' },
  stops: [],
  areas: [],
  gallery: [],
  featured: false,
  soldOut: false,
  theme: { preset: 'poster-cream' },
};

const show = (id: string, data: Partial<ShowData> & Pick<ShowData, 'title' | 'startDate' | 'endDate' | 'city' | 'genre'>): Show =>
  ({ id, collection: 'shows', data: { ...base, ...data }, body: '', filePath: `dev/${id}.md` }) as unknown as Show;

// CMS dates are plain YYYY-MM-DD, which the schema's z.coerce.date() reads as UTC midnight. Match that.
const d = (s: string) => new Date(`${s}T00:00:00Z`);

// Upcoming (after 2026-12-09).
export const worstUpcoming: Show[] = [
  show('worst-long-collective', {
    // Long, hyphenated, multi-word act names are common for Indonesian collectives and festival bills.
    title: 'Sample Kolektif Bunyi-Bunyian Nusantara & The Late Night Orchestra',
    // At or near the schema limits (title 70, subtitle 80, doors 64): the longest the CMS accepts.
    subtitle: 'Live in Jakarta with special guests, then an extended late-night DJ set to close',
    startDate: d('2026-12-31'),
    endDate: d('2027-01-01'), // New Year's Eve into New Year's Day: spans two years
    doorsOpen: '16.00 WIB (early entry for VIP ticket holders from 15.00 WIB)',
    city: 'Kabupaten Badung, Bali',
    genre: 'Experimental / Noise / Post-hardcore',
    featured: true,
    ticketUrl: 'https://example.com/tickets/sample-kolektif-bunyi-bunyian-nusantara-nye-2026?utm_source=junks&utm_medium=site',
    entryNotes:
      '18+ only, bring a valid ID (KTP or passport). No outside food or drink. Re-entry is not allowed after 22.00 WIB. Lockers available at the entrance, see https://example.com/venues/sample-gedung-kesenian/facilities-and-lockers for prices.',
    theme: { preset: 'gothic-maroon' },
  }),
  show('worst-one-letter', { title: 'J', startDate: d('2027-01-16'), endDate: d('2027-01-16'), city: 'Jakarta', genre: 'Pop', theme: { preset: 'xerox-yellow' } }),
  show('worst-compound', {
    // A real German compound: no spaces, so the browser has nowhere to wrap it.
    title: 'Sample Schallplattenunterhaltungsorchester',
    startDate: d('2027-02-06'),
    endDate: d('2027-02-06'),
    city: 'Yogyakarta',
    genre: 'Krautrock',
    soldOut: true,
    theme: { preset: 'night-blue' },
  }),
  show('worst-cjk', { title: 'サンプル Sample Band 東京', subtitle: 'Japan tour 2027', startDate: d('2027-03-20'), endDate: d('2027-03-21'), city: 'Jakarta', genre: 'Shoegaze', theme: { preset: 'mint-retro' } }),
];

// Past (before 2026-12-09).
export const worstPast: Show[] = [
  show('worst-past-long', {
    title: 'Sample Kolektif Bunyi-Bunyian Nusantara & The Late Night Orchestra',
    subtitle: 'Three days, four stages, one very long weekend by the beach in Bali',
    startDate: d('2026-08-28'),
    endDate: d('2026-08-30'),
    city: 'Kabupaten Badung, Bali',
    genre: 'Festival',
    soldOut: true,
    theme: { preset: 'junks-red' },
  }),
  show('worst-past-diacritics', { title: 'Sample Đặng Thị Ngọc Hân', subtitle: 'Live in Jakarta', startDate: d('2026-05-02'), endDate: d('2026-05-02'), city: 'Jakarta', genre: 'Indie folk', theme: { preset: 'gothic-maroon' } }),
  show('worst-past-compound', { title: 'Sample Schallplattenunterhaltungsorchester', startDate: d('2025-11-15'), endDate: d('2025-11-15'), city: 'Yogyakarta', genre: 'Krautrock', theme: { preset: 'xerox-yellow' } }),
  show('worst-past-one-letter', { title: 'J', startDate: d('2025-09-06'), endDate: d('2025-09-06'), city: 'Jakarta', genre: 'Pop', theme: { preset: 'night-blue' } }),
  show('worst-past-cjk', { title: 'サンプル Sample Band 東京', startDate: d('2025-04-12'), endDate: d('2025-04-13'), city: 'Jakarta', genre: 'Shoegaze', theme: { preset: 'mint-retro' } }),
  show('worst-past-plain', { title: 'Sample Artist With No Subtitle', startDate: d('2025-01-25'), endDate: d('2025-01-25'), city: 'Bali', genre: 'Rock', theme: { preset: 'poster-cream' } }),
];

export const worstVenue: Venue = {
  id: 'worst-venue',
  collection: 'venues',
  data: {
    name: 'Sample Gedung Kesenian dan Pusat Kebudayaan Kota Jakarta Selatan',
    address: 'Jl. Sample Jenderal Gatot Subroto Kav. 52-53, RT.6/RW.1, Kuningan Barat, Kec. Mampang Prapatan, Kota Jakarta Selatan, DKI Jakarta 12710',
    mapUrl: 'https://example.com/maps/place/sample-gedung-kesenian-dan-pusat-kebudayaan-kota-jakarta-selatan/@-6.2366,106.8228,17z',
  },
} as unknown as Venue;
