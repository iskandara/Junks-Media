// Single source of truth for show status, so Home, /shows/ and /past/ never disagree.
// A show is past when its endDate is before today in Asia/Jakarta, at build time.
// The daily rebuild Worker (workers/rebuild) re-runs this after midnight WIB.
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { resolveTheme, type Theme } from './themes';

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

export async function showVenue(show: Show): Promise<Venue | undefined> {
  return getEntry(show.data.venue);
}

const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const dayShort = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** "27 Nov 2026" or "26 to 27 Nov 2026". */
export function formatDates(show: Show): string {
  const { startDate: s, endDate: e } = show.data;
  if (isoDay(s) === isoDay(e)) return dayFmt.format(s);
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
