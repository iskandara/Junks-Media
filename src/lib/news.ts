// News & Press. Each entry in src/content/news is an article link plus the shows it is about. At build
// time we read the article's page for its Open Graph / meta data (image, title, summary, date, site
// name, icon). Editor fields win over what the page says. A page that cannot be read (offline build,
// paywall, timeout) never breaks the build: the card falls back to the editor's fields and the link's
// host name. Text from other sites is only ever printed as text (Astro escapes it).
import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';

export type NewsEntry = CollectionEntry<'news'>;
export type PageMeta = {
  title?: string;
  summary?: string;
  image?: string;
  date?: Date;
  siteName?: string;
  icon?: string;
};
export type NewsItem = {
  id: string;
  url: string;
  title: string;
  summary?: string;
  date?: Date;
  image?: { remote: string } | { local: ImageMetadata; alt: string };
  source: string;
  icon?: string;
  shows: string[];
};

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'" };
export function decode(s: string): string {
  return s
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+|#39);/gi, (m, e: string) => {
      if (e[0] === '#') {
        const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
        return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
      }
      return ENTITIES[e.toLowerCase()] ?? m;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function attrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
    out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  return out;
}

const httpUrl = (href: string | undefined, base: string): string | undefined => {
  if (!href) return undefined;
  try {
    const u = new URL(decode(href), base);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : undefined;
  } catch {
    return undefined;
  }
};

const validDate = (s: string | undefined) => {
  if (!s) return undefined;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

/** "Headline - Site Name" or "Headline | Site Name" becomes "Headline" (the source is shown on its own). */
function stripSite(title: string | undefined, site: string | undefined): string | undefined {
  if (!title || !site) return title;
  const esc = site.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const cut = title.replace(new RegExp(`\\s+[-|\u2013\u2014\u00b7:]\\s+${esc}\\s*$`, 'i'), '').trim();
  return cut || title;
}

/** Reads an article page's meta data. Pure, so it can be tested without the network. */
export function parseMeta(html: string, pageUrl: string): PageMeta {
  const head = html.slice(0, 400_000);
  const meta: Record<string, string> = {};
  for (const m of head.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const key = (a.property || a.name || a.itemprop || '').toLowerCase();
    if (key && a.content && !(key in meta)) meta[key] = a.content;
  }
  const pick = (...keys: string[]) => {
    for (const k of keys) if (meta[k]?.trim()) return decode(meta[k]);
    return undefined;
  };
  const titleTag = head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1];
  const ldDate = head.match(/"datePublished"\s*:\s*"([^"]+)"/)?.[1];
  const timeTag = head.match(/<time\b[^>]*\bdatetime\s*=\s*["']([^"']+)["']/i)?.[1];

  // Icons: a real icon link first (bigger apple-touch icons only if nothing else), then /favicon.ico.
  let icon: string | undefined;
  let touch: string | undefined;
  for (const m of head.matchAll(/<link\b[^>]*>/gi)) {
    const a = attrs(m[0]);
    const rel = (a.rel || '').toLowerCase().split(/\s+/);
    if (rel.includes('icon') && !icon) icon = httpUrl(a.href, pageUrl);
    else if (rel.includes('apple-touch-icon') && !touch) touch = httpUrl(a.href, pageUrl);
  }

  const siteName = pick('og:site_name', 'application-name', 'apple-mobile-web-app-title');
  return {
    title: stripSite(pick('og:title', 'twitter:title') ?? (titleTag ? decode(titleTag) : undefined), siteName),
    summary: pick('og:description', 'twitter:description', 'description'),
    image: httpUrl(pick('og:image:secure_url', 'og:image', 'og:image:url', 'twitter:image', 'twitter:image:src'), pageUrl),
    date: validDate(pick('article:published_time', 'og:published_time', 'datepublished', 'date', 'pubdate') ?? ldDate ?? timeTag),
    siteName,
    icon: icon ?? touch ?? httpUrl('/favicon.ico', pageUrl),
  };
}

const cache = new Map<string, Promise<PageMeta>>();
/** Fetches and reads one article page, once per build. Never throws. */
export function fetchMeta(url: string): Promise<PageMeta> {
  let hit = cache.get(url);
  if (!hit) {
    hit = (async () => {
      try {
        const res = await fetch(url, {
          headers: { 'user-agent': 'Mozilla/5.0 (compatible; site-preview/1.0)', accept: 'text/html,application/xhtml+xml' },
          redirect: 'follow',
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok || !(res.headers.get('content-type') ?? '').includes('html')) return {};
        return parseMeta(await res.text(), res.url || url);
      } catch {
        return {};
      }
    })();
    cache.set(url, hit);
  }
  return hit;
}

const hostName = (url: string) => new URL(url).hostname.replace(/^www\./, '');

/** All articles, newest first (undated last), with fetched and editor data merged. */
export async function getNews(): Promise<NewsItem[]> {
  const entries = await getCollection('news');
  const items = await Promise.all(
    entries.map(async (e): Promise<NewsItem> => {
      const d = e.data;
      const m = d.autoFill ? await fetchMeta(d.url) : {};
      return {
        id: e.id,
        url: d.url,
        title: d.title ?? m.title ?? hostName(d.url),
        summary: d.summary ?? m.summary,
        date: d.date ?? m.date,
        image: d.image ? { local: d.image.src, alt: d.image.alt } : m.image ? { remote: m.image } : undefined,
        source: d.source ?? m.siteName ?? hostName(d.url),
        icon: d.autoFill ? m.icon : undefined,
        shows: d.shows.map((s) => s.id),
      };
    }),
  );
  return items.sort((a, b) => (b.date?.getTime() ?? -Infinity) - (a.date?.getTime() ?? -Infinity));
}

const dayFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
export const newsDate = (d: Date) => dayFmt.format(d);
