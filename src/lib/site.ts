import { getEntry } from 'astro:content';

/** Site settings (src/content/settings/site.json) with safe fallbacks. */
export async function getSite() {
  const entry = await getEntry('settings', 'site');
  const d = entry?.data ?? {};
  return {
    name: d.siteName || 'Junks Media',
    tagline: d.tagline || '',
    emails: { info: d.contactEmails?.info || '', booking: d.contactEmails?.booking || '' },
    socials: d.socials ?? [],
    footerAudio: d.footerAudio || '',
    seo: d.seo ?? { defaultTitle: 'Junks Media', defaultDescription: '' },
    gaId: d.gaId || '',
  };
}

export async function getAbout() {
  const entry = await getEntry('settings', 'about');
  return entry;
}
