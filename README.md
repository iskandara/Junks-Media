# Junks Media website

Static site for Junks Media, a music promoter. Astro + Tailwind, content edited in Sveltia CMS at `/admin`, hosted on Cloudflare Workers (static assets plus a small Worker for the nightly rebuild). Goal and scope: `HANDOVER.md`. Technical blueprint: `ARCHITECTURE.md`.

**Design direction:** "Poster wall". The home page opens on the next show as a big gig poster on Junks red. Scrolling down, every past show is a full-screen poster in its own colours, pasted over the previous one. Then About, and "Connect with us": a huge heading, the Junks Radio mic with blinking bolts and one "Send email" button. The Junks logo stays on a small torn receipt in the top-left corner throughout; tapping it unrolls the menu. The page ends with a footer built like a piece of music gear (a fader that recolours the Junks screen and walks through the colours by itself when nobody is using the panel, Play and volume for a footer track, a mic pad that adds thunder bolts, keys for Upcoming, Past, Email, About and Merch, and the socials), then a strip of show photos that keep swapping.

> All shows, artists, venues and products in `src/content/` are **placeholders** ("Sample Artist A", "[Placeholder address]"). Replace them in the CMS before launch.

---

## For editors: using the CMS

Open `https://<your-domain>/admin/` and sign in with GitHub. You need write access to the site's repository.

### Add a show
1. **Venues** first: add the venue if it is new (name, address, Google Maps link).
2. **Artists**: add any artist who is not listed yet.
3. **Shows > New Show**. Fill in the headline, dates, city, genre and venue.
   - **Lengths**: headline up to 70 characters, subtitle up to 80, doors time up to 64. Long names are fine: the poster scales the headline down to fit, and the CMS stops you at the limit.
   - **End date**: same as the start date for a one-day show. The day after the end date, the show moves from Upcoming to Past by itself (a rebuild runs every night just after midnight WIB).
   - **Tour stops**: for a show with several dates or venues (a tour), add one row per date with its city and venue. Set the start and end date to the first and last stop; the city and venue fields above count as the first stop. The show page then lists every date and venue.
   - **Cover photo**: optional. It fills the screen at the top of the show page with the headline bottom right, so use a wide landscape photo (2000px or more across). Gallery photos join it as slides with dots.
   - **Look and feel**: pick a **preset**. This sets the show's colours, texture and big shape on the home page and on its own page. The other fields there are optional tweaks. If your colours are hard to read, the site switches the text to black or white. Headings on every show use Anton (owner's request, 24 Dec 2026).
   - **Discover**: one item per stage or area, with its artists. No longer shown on the show page (owner's request, 22 Dec 2026); the line-up still prints on the Past shows receipts.
   - **Gallery**: add photos after the show. They also slide in the cover at the top of the show page. Every photo needs alt text (a short description for people who cannot see it).
   - **Ticket link**: leave empty until sales open; the page then says the link is coming.
   - **Feature on the home page**: tick it on the one show that should be the big poster at the top. If no show is ticked, the next upcoming show is used.
4. **Save**, then **Submit for review** and **Publish**. The site rebuilds in about a minute.

### Other content
- **Merch**: name, photo, price as it should read, link to the product on the external store, collection.
- **News & Press**: paste the article's link and tag the shows it is about. On each rebuild the site reads the article's image, title, summary, date and the news site's name and icon by itself. Fill in a field only to replace what the article says, or turn off "Read details from the article" for a site that cannot be read (paywall); then fill in title, image and source yourself. Cards open the article on its own site. Visitors filter News by show, and each show page lists its own press under "In the press". The four "[Sample]" articles are placeholders: delete them once real ones are in.
- **Team** and **Partners**: show up on the About page once at least one is added.
- **Settings > Site settings**: footer audio (an MP3 for the footer's Play button; until one is set, Play shows as coming soon), social links (Instagram, LinkedIn, TikTok, Threads: each lights up its footer icon, missing ones show greyed out), tagline, contact emails (the "Send email" button shows the info address on hover and copies it on press; else booking; with neither it links to Instagram), social links, search defaults, Google Analytics ID (empty = off).
- **Settings > About page**: the story, the line under the logo, and the hero video link (see below).

Images: upload JPG or PNG up to a few MB. The site resizes them itself.

---

## For developers

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static output in dist/
npm run check     # type-check (astro check)
```

Node 22.12+.

### Where things are
| Path | What |
| --- | --- |
| `src/content.config.ts` | Content schemas (zod). Mirror of `public/admin/config.yml`. |
| `src/content/` | Content files written by the CMS |
| `src/lib/shows.ts` | Upcoming vs past (end date before today in Asia/Jakarta), sorting, grouping |
| `src/lib/themes.ts` | Show theme presets, fonts, contrast fallback |
| `src/components/` | Header, ShowCard, PastReceipt (/past/ folded receipts), HeroShow, PastChapter, the five show sections, ConnectSection, Montage, AboutHero, JunkYard (About page game: drag the pixel junk into Organic, Recycle or Hazard bins; sprites in `src/assets/junk/`) |
| `src/pages/` | `/`, `/shows/`, `/shows/[slug]/`, `/past/`, `/merch/`, `/about/`, `404` |
| `public/admin/` | Sveltia CMS loader and config |
| `wrangler.jsonc` | Cloudflare Worker config: static assets from `dist`, 404 page, `/api/*` routing, nightly timer, KV binding |
| `worker/index.ts` | The Worker: runs the nightly rebuild (calls the build's deploy hook) |

### Adding a theme preset or font
Add it in `src/lib/themes.ts` (check text contrast is at least 4.5:1), then add the same value to the `preset` or `headlineFont` options in `public/admin/config.yml`.

### Motion
The home page's past shows sit in a pinned "stage" (`.stage` in `global.css`, markup in `index.astro`). One invisible full-height step per show gives the page its scroll length; each step's view timeline drives that show's wipe-in (`timeline-scope` on the stage lets the pinned layers read the steps' timelines). A short script in `index.astro` settles the page on one show when scrolling stops, only inside the stage, and scrolls a covered show into view when keyboard focus enters it. There is no header bar (`--hdr` is 0); the floating receipt menu sits over the content, and each page's first section starts below it with `pt-(--clear)`. Browsers without `timeline-scope` and scroll-driven animations, and anyone with reduced motion, get sticky full-screen posters that stack as they scroll instead. The hero poster has a one-time entrance on load; the SOLD OUT stamp is scroll-driven. Everything stops under `prefers-reduced-motion`.

Stress test: `npm run dev`, then open `/dev/break-ui/worst/` (also `demo`, `empty`, `one`). It renders the show components with worst-case data from `src/dev/break-ui-fixtures.ts` and is not built in production.
Sections that clip their content use `overflow-clip`, not `overflow-hidden`: `overflow: hidden` makes the section its own scroll container and the animations never run.

---

## Setup (one time)

Versions followed: Astro 7.4, Tailwind 4.3, Sveltia CMS 5.x, sveltia-cms-auth as of 8 Dec 2026.

### 1. Cloudflare Worker (done 9 Dec 2026)
- The Worker `junks-media` is connected to this GitHub repository (Workers Builds, branch `main`). Every push to `main` runs `npm run build` and then `npx wrangler deploy`, which reads `wrangler.jsonc`.
- Test address: `https://junks-media.iskandara.workers.dev`.
- The KV namespace `junks-media-rate-limit` is created and bound in `wrangler.jsonc`.
- Custom domain: Worker > Settings > **Domains & Routes** > Add > Custom domain. Then replace `https://junks.example` in `astro.config.mjs`, `public/robots.txt` and `public/admin/config.yml`.
- Local test of the Worker: `npm run build && npx wrangler dev`.

### 2. CMS sign-in (GitHub)
`ARCHITECTURE.md` suggested writing the OAuth helper as Pages Functions. Instead this uses Sveltia's maintained authenticator, [sveltia/sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth), deployed as its own Worker. It handles token refresh and domain allow-listing, and gets security fixes upstream.
1. Deploy it (its README has a one-click button, or `wrangler deploy` from a clone).
2. Register a GitHub App as its README describes, with the callback `<worker-url>/callback`.
3. On the Worker set `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` (secret) and `ALLOWED_DOMAINS` (your site domain).
4. Put the Worker URL in `public/admin/config.yml` under `backend.base_url`, and check `backend.repo`.

### 3. Contact
There is no contact form (owner's call, 9 Dec 2026): "Send email" shows the address from Site settings on hover and copies it on press (10 Dec 2026: copy instead of mailto, owner's call). No Resend account or email secrets are needed. The old `RATE_LIMIT` KV namespace in Cloudflare is unused and can be deleted.

### 4. Email routing
In Cloudflare, **Email > Email Routing**: add `info@` and `booking@` and forward them to the owners' inboxes.

### 5. Daily rebuild
The timer is already in `wrangler.jsonc` (00:05 WIB every day). It only needs the hook:
1. Worker > Settings > Build > **Deploy Hooks** > Add: name it `nightly`, branch `main`. Copy the URL.
2. Worker > Settings > **Variables and secrets** > Add: type **Secret**, name `DEPLOY_HOOK_URL`, paste the URL.
Until then the timer runs and skips the rebuild (it logs a warning).

### 6. Analytics
Put the GA4 ID in **Settings > Site settings**. Empty means no analytics script at all.

---

## Not done yet (open items)
- Logo: done. `src/assets/logo/junks-wordmark.svg` is traced from the owner's PNG (red `#CF3239`); `Logo.astro` renders it in any colour.
- Footer photo strip (`Montage.astro`): uses show gallery photos once there are 6 or more, else the sample images in `src/assets/montage/` (labelled "Sample photos"). Delete the samples once real galleries exist.
- About hero video: placeholder only, as agreed in `HANDOVER.md` section 5. The reference page (gchf.kr/about.html) could not be opened from the build environment.
- Newsletter: left out for now (owner's call). Provider still open (Resend or Mailchimp).
- Fonts are free Google Fonts, loaded from Google. Self-host or swap once brand fonts are chosen.
- Cookie consent for GA4: ask the owner if a banner is wanted.
- Domain and GitHub org. (Decided: the name is Junks Media; the logo still reads "Junks".)

## Launch checklist
- [ ] Placeholder content replaced; no "Sample" or "[Placeholder" left (`grep -ri "sample\|placeholder" src/content`)
- [ ] Domain set in `astro.config.mjs`, `robots.txt`, CMS config
- [ ] CMS sign-in works for an editor account; a test show publishes and appears
- [ ] "Send email" shows and copies the right address
- [ ] Changing a show's end date to yesterday moves it to Past after the next build
- [ ] Lighthouse on mobile for Home and a show page (record the measured scores)
- [ ] Keyboard-only pass: receipt menu, filters, gallery, Send email, footer fader and knob, montage Pause; visible focus everywhere
- [ ] Checked at 360, 768 and 1280 px; Chrome, Safari, Firefox
- [ ] Broken-link check; 404 page; sitemap at `/sitemap-index.xml`
- [ ] Owner sign-off
