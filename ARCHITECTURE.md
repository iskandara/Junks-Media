# Architecture: Junks Website (build spec for Claude Code)

Read `HANDOVER.md` first for the goal, scope and open items. This file is the technical blueprint: repo layout, routes, content schemas, services and a build order with acceptance checks. Items marked **(verify)** depend on third-party docs that change; check the current docs before coding them.

## 1. System overview

```
Editor ──> Sveltia CMS (/admin) ──> GitHub repo (content as files)
                                         │ push triggers
                                         ▼
                              Cloudflare Pages build (Astro, static)
                                         │ deploy
                                         ▼
Visitor ──> Cloudflare CDN ──> static pages
                  │
                  ├──> /api/* (Pages Functions): CMS login, contact form, newsletter
                  └──> external links: ticket platform, merch store
Daily cron Worker ──> Pages deploy hook (moves shows from Upcoming to Past)
```

Principles: static output, no database, no user accounts, no payments. All content lives in the repo as Markdown/JSON/YAML and is edited only through Sveltia CMS.

## 2. Repo layout

```
/
├─ HANDOVER.md, ARCHITECTURE.md, README.md (editor guide), CLAUDE.md (points to these)
├─ astro.config.mjs, tailwind.config.*, tsconfig.json, package.json
├─ public/
│  ├─ admin/index.html          # loads Sveltia CMS
│  ├─ admin/config.yml          # CMS collections (section 4)
│  └─ uploads/                  # CMS media (images only; no video)
├─ src/
│  ├─ content/
│  │  ├─ config.ts              # Astro content collection schemas (zod)
│  │  ├─ shows/*.md             # one file per show
│  │  ├─ artists/*.json
│  │  ├─ venues/*.json
│  │  ├─ products/*.json
│  │  ├─ collections/*.json
│  │  ├─ team/*.json
│  │  ├─ partners/*.json
│  │  └─ settings/site.json, about.md
│  ├─ layouts/Base.astro        # head, SEO, header, footer, analytics
│  ├─ components/               # section 5
│  ├─ pages/                    # section 3
│  ├─ lib/shows.ts              # status logic, sorting, grouping by year
│  └─ styles/global.css
├─ functions/api/               # Cloudflare Pages Functions (section 6)
│  ├─ auth.ts, callback.ts      # Sveltia GitHub OAuth (verify)
│  ├─ contact.ts                # contact and booking form
│  └─ subscribe.ts              # newsletter
├─ workers/rebuild/             # scheduled Worker that calls the deploy hook
└─ .github/ (optional CI: build, type-check, link check)
```

## 3. Routes

| Route | Source | Notes |
| --- | --- | --- |
| `/` | Home | Featured show, upcoming strip, past highlights, merch teaser, About teaser, newsletter |
| `/shows/` | Upcoming list | Filters: city, month, genre (client-side, no reload) |
| `/shows/[slug]/` | Show page | Same template for upcoming and past |
| `/past/` | Past archive | Grouped by year, newest first |
| `/merch/` | Products | Grid, collection filter, "Buy" opens the external store |
| `/about/` | About | Hero video + logo overlay, story, team, partners, contact/booking form |
| `/404`, `/sitemap-index.xml`, `/robots.txt` | Generated | Use the Astro sitemap integration |

A show lives at `/shows/[slug]/` whether upcoming or past, so links never break when it moves.

## 4. Content model

Define each collection twice and keep them in sync: Astro zod schema in `src/content/config.ts` and Sveltia collection in `public/admin/config.yml`.

**shows** (Markdown with frontmatter)
- `title` string, `slug` string, `startDate` date, `endDate` date, `doorsOpen` string (optional), `city` string, `genre` string (select), `heroImage` image + alt
- `venue` reference to venues
- `areas` list of `{ name, description, artists: reference[] to artists }` (the "Discover" section)
- `gallery` list of `{ image, alt, caption }`
- `ticketUrl` url (optional), `entryNotes` markdown, `videoUrl` url (optional), `featured` boolean
- Body: free description (optional)

**artists** `{ name, photo?, link? }` · **venues** `{ name, address, mapUrl }` · **products** `{ name, photo, price, buyUrl, collection (ref) }` · **collections** `{ name, order }` · **team** `{ name, role, photo }` · **partners** `{ name, logo, url }`

**settings/site.json** `{ siteName, contactEmails{info,booking}, socials[], newsletter{provider,listId}, seo{defaultTitle,defaultDescription,ogImage}, gaId }`
**about.md** `{ heroVideoUrl, heroPoster, logo, intro }` + body markdown.

Sveltia notes **(verify against current docs)**: backend `github` with the repo and branch, `base_url` pointing at the OAuth Pages Function, `media_folder: public/uploads`, `public_folder: /uploads`, editorial workflow enabled, relation widgets for references, `required`/`hint` on every field, date and select widgets instead of free text.

## 5. Components

`Header`, `Footer`, `Seo`, `Hero`, `ShowCard`, `ShowGrid`, `ShowFilters`, `DateBlock`, `VenueBlock`, `DiscoverAreas` (not used since 22 Dec 2026), `Gallery` (captions, prev/next, keyboard), `TicketsBlock` (switches to the "event ended" state on past shows), `ProductCard`, `NewsCard` (News & Press, data from `src/lib/news.ts`), `NewsletterForm`, `ContactForm`, `AboutHero` (video + logo overlay), `TeamGrid`, `PartnerLogos`.

Show status lives in `src/lib/shows.ts`: a show is **past** when `endDate` is before today in `Asia/Jakarta` at build time. Sort upcoming ascending, past descending. Pages render from this single function so Home, `/shows/` and `/past/` never disagree.

## 6. Services (Cloudflare)

> **As built (9 Dec 2026):** hosted as one Cloudflare **Worker** with static assets (`wrangler.jsonc`), not Pages. There is no contact form any more (owner's call, 9 Dec 2026; "Send email" copies the address), so the Worker only serves assets and runs the daily rebuild: a cron trigger that calls the Workers Builds deploy hook. CMS login uses Sveltia's maintained auth Worker. The plan below is kept for reference.

- **Hosting:** Cloudflare Pages, Astro static output, build command `npm run build`, output `dist`.
- **CMS login:** the GitHub OAuth helper for Sveltia as Pages Functions `auth.ts` and `callback.ts` **(verify: use Sveltia's maintained OAuth worker as the reference)**. Env vars: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`.
- **Contact and booking form:** `POST /api/contact`. Validate, add a honeypot field, rate-limit, then send to `booking@` or `info@` through the chosen email API. Return JSON; the form shows inline success and error states.
- **Newsletter:** `POST /api/subscribe` adds the address to the provider list (Resend or Mailchimp, one adapter behind a small interface). Double opt-in if the provider supports it.
- **Rebuild:** `workers/rebuild` with a cron trigger (daily, shortly after midnight WIB) that calls the Pages deploy hook URL stored as a secret.
- **Email:** Cloudflare Email Routing for `info@` and `booking@` (configured in the dashboard, document it in README).
- **Secrets:** only in Cloudflare environment variables or Worker secrets. Never commit them. Provide `.env.example`.
- **About video:** not in Git. Host on Cloudflare R2 or Stream and store the URL in `about.md`. Until the file exists, render the poster image only.

## 7. Cross-cutting requirements

- SEO: title and description per page, Open Graph image, canonical URLs, sitemap, structured data (`Event`) on show pages.
- Performance: optimised images (Astro `<Image>`), lazy-load gallery, no heavy client JS, target Lighthouse 90+ on mobile.
- Accessibility: alt text comes from the CMS (required field), keyboard-friendly gallery and filters, contrast, `prefers-reduced-motion`.
- Analytics: GA4 loaded only when `gaId` is set; respect a consent choice if the client wants a banner (ask).
- Responsive: design for mobile first; check 360, 768, 1280 px.

## 8. Build order and acceptance checks

Follow the six-week plan. Each step ends with a working preview deploy.

1. **Scaffold (week 1):** Astro + Tailwind, repo structure, Base layout, CI build, Pages preview. *Done when:* empty site deploys and `npm run build` passes.
2. **Design tokens and static pages (weeks 2-3, after design approval):** implement approved designs for Home, show template, merch and About with seed content. *Done when:* pages match the design at three breakpoints.
3. **Content model and CMS (weeks 4-5):** zod schemas, Sveltia config, OAuth functions, seed shows (one upcoming, one past), editor guide. *Done when:* an editor logs in with GitHub, creates a show, publishes, and the site updates after the build.
4. **Logic and filters (weeks 4-5):** show status, grouping, filters, Past archive, rebuild Worker. *Done when:* changing a show's `endDate` to yesterday moves it to Past after the next build.
5. **Integrations (week 6):** contact form, newsletter, GA4, social links, email routing notes. *Done when:* a test submission arrives at the target inbox and a test subscriber appears in the list.
6. **QA and launch (week 6):** SEO checks, Lighthouse, accessibility pass, cross-browser, broken-link check, production domain and DNS, 404 page, redirects. *Done when:* the checklist in `README.md` is ticked and the owner approves.

## 9. Rules for Claude Code

- Ask the owner before inventing anything listed under "Open items" in `HANDOVER.md`.
- Use placeholders that are obviously fake (for example "Sample Festival") and mark them so they are easy to remove.
- Keep the editor experience simple: if a field needs explaining, add a `hint`.
- Commit small and often with clear messages; do not commit secrets, large media or build output.
- When in doubt about a third-party setup **(verify)**, read the current official docs and say which version or date you followed.
