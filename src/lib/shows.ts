// Single source of truth for show status, so Home, /shows/ and /past/ never disagree.
// A show is past when its endDate is before today in Asia/Jakarta, at build time.
// The daily rebuild Worker (workers/rebuild) re-runs this after midnight WIB.
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { resolveTheme, CJK, type Theme, type FontRequest } from './themes';

export type Show = CollectionEntry<'shows'>;
export type Venue = CollectionEntry<'venues'>;

const TZ = 'Asia/Jakarta';

/** Today's date in Jakarta as YYYY-MM-DD. */
export function todayInJakarta(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(now);
}

/** A date field (stored as midnight UTC) as YYYY-MM-DD. */
export function isoDay(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function isPast(show: Show, today = todayInJakarta()): boolean {
  return isoDay(show.data.endDate) < today;
}

export async function getShows() {
  const all = await getCollection('shows');
  const today = todayInJakarta();
  const upcoming = all
    .filter((s) => !isPast(s, today))
    .sort((a, b) => a.data.startDate.getTime() - b.data.startDate.getTime());
  const past = all
    .filter((s) => isPast(s, today))
    .sort((a, b) => b.data.startDate.getTime() - a.data.startDate.getTime());
  const featured = upcoming.find((s) => s.data.featured) ?? upcoming[0];
  return { all, upcoming, past, featured };
}

/** Issue number per show, counted from the oldest: No. 1 is the first show Junks ever did.
 *  The receipt on /past/ and the newspaper on the show page print the same number. */
export function issueNumbers(all: Show[]): Map<string, number> {
  const sorted = [...all].sort((a, b) => a.data.startDate.getTime() - b.data.startDate.getTime() || a.id.localeCompare(b.id));
  return new Map(sorted.map((s, i) => [s.id, i + 1]));
}

export const issueLabel = (n: number) => `No. ${String(n).padStart(4, '0')}`;

const weekdayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'UTC' });

/** Newspaper dateline date: "Saturday 7 Dec 2025" for one day, else the plain range. */
export function datelineDate(show: Show): string {
  const { startDate: s, endDate: e } = show.data;
  return isoDay(s) === isoDay(e) ? `${weekdayFmt.format(s)} ${formatDates(show)}` : formatDates(show);
}

export function groupByYear(shows: Show[]): [number, Show[]][] {
  const map = new Map<number, Show[]>();
  for (const s of shows) {
    const y = s.data.startDate.getUTCFullYear();
    map.set(y, [...(map.get(y) ?? []), s]);
  }
  return [...map.entries()].sort((a, b) => b[0] - a[0]);
}

export function showTheme(show: Show): Theme {
  return resolveTheme(show.data.theme);
}

/** Fonts a page needs for these shows: each show's headline font, plus the Japanese fallback if any title needs it. */
export function showFonts(shows: Show[]): FontRequest[] {
  const fonts: FontRequest[] = shows.map((s) => showTheme(s).fontId);
  if (shows.some((s) => CJK.test(`${s.data.title} ${s.data.subtitle ?? ''}`))) fonts.push('jp');
  return fonts;
}

export async function showVenue(show: Show): Promise<Venue | undefined> {
  return getEntry(show.data.venue);
}

const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const dayShort = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** "27 Nov 2026" or "26 to 27 Nov 2026". */
export function formatDates(show: Show): string {
  const { startDate: s, endDate: e } = show.data;
  if (isoDay(s) === isoDay(e)) return dayFmt.format(s);
  // Across years both dates need their year; within one month the month is said once: "12 to 13 Apr 2025".
  if (s.getUTCFullYear() !== e.getUTCFullYear()) return `${dayFmt.format(s)} to ${dayFmt.format(e)}`;
  if (s.getUTCMonth() === e.getUTCMonth()) return `${s.getUTCDate()} to ${dayFmt.format(e)}`;
  return `${dayShort.format(s)} to ${dayFmt.format(e)}`;
}

/** Poster style date: 27.11.2026 */
export function posterDate(d: Date): string {
  const [y, m, day] = isoDay(d).split('-');
  return `${day}.${m}.${y}`;
}

export function monthKey(d: Date): string {
  return isoDay(d).slice(0, 7);
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
}

export const showUrl = (show: Show) => `/shows/${show.id}/`;
