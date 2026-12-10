# Handover: Junks Website (for Claude Code)

Brief for building the Junks music promoter website. Agency: Aradnaksi (aradnaksi.com). Quotation ref: DL-2026-001, issued 30 Nov 2026. Target: live about 6 weeks after the first payment and the client's content.

> Naming to confirm: the quotation body says "Junks Team", the PDF title says "Junks Media Website Development". Use "Junks" in UI copy until the owner confirms.

## 1. Goal

A five-menu website for a music promoter: **Home, Upcoming Shows, Past Shows, Merchandise, About**. The site promotes shows and gives show information. Ticketing and merchandise checkout stay on external platforms (link out only, no cart, no payment). The promoter's team must be able to run the content themselves through a simple CMS.

## 2. Stack (decided)

| Layer | Choice | Notes |
| --- | --- | --- |
| Front end | Astro + Tailwind | Static-first, responsive, light motion |
| CMS | Sveltia CMS at `/admin` | Git-based, content stored as files in the repo |
| CMS login | GitHub OAuth through a Cloudflare Worker | Editors only need a GitHub account |
| Hosting | Cloudflare (Pages/Workers), CDN, SSL | Domain registered through Cloudflare in the client's name |
| Forms and newsletter | No contact form: the owner replaced it with a "Send email" button (9 Dec 2026). Newsletter left out for now | |
| Email | Cloudflare Email Routing for info@ and booking@ | Optional add-on: Google Workspace mailboxes |
| Analytics | GA4 | |

Flow: editor saves in Sveltia CMS, which commits to Git, which triggers a Cloudflare build (Astro), which deploys to the CDN. Visitors only touch Cloudflare. Ticket and store buttons go to external sites.

## 3. Site architecture

Shared header and footer on every page.

| Menu | Page elements | CMS content |
| --- | --- | --- |
| Home | Hero with featured show, date and ticket button; upcoming shows strip (3-4 cards); past show highlights; merchandise teaser; About teaser; newsletter sign-up | Featured show, section order, hero image |
| Upcoming Shows | Show list with filters (city, month, genre); show page (see section 4) | Show, Artist, Venue |
| Past Shows | Archive grouped by year; show page uses the same template; optional aftermovie embed | Past shows (same Show fields), Video link |
| Merchandise | Product grid: photo, name, price, "Buy" link to the external store; collection filter | Product, Collection |
| About | Promoter story, team, partners and sponsors, "Connect with us" block with a Send email button (the form was dropped at the owner's request, 9 Dec 2026), social links, hero video with logo (section 5) | About text, Team, Partner, Contact settings |
| Global | Header, footer, newsletter form, SEO tags, analytics | Site settings, social links |

## 4. Show page template (upcoming and past)

Every show page, upcoming or past, uses one template, laid out as a newspaper (owner's request, 10 Dec 2026). It holds the same five parts:

1. **Front page, When:** festival dates and doors-open time.
2. **Front page, Where:** name, address, map link.
3. **Page 2, Lineup:** stages and areas, each with a short description and an artist list.
4. **Page 3, Photo spread:** captioned photos, halftone until hovered.
5. **Page 4, Tickets:** a cut-out coupon with the external ticket button and entry notes. Past shows get an "Ended" stamp, the "event ended" note and a link to the next show.

Reference for the structure: a festival page on joylandfest.com (hero with artist slider, sub-navigation anchors, Areas, Information, Gallery, Partners, Tickets). Copy the structure, not the content or branding.

Upcoming vs past: decided at build time from the show's end date. Add a daily scheduled rebuild (Cloudflare cron calling a deploy hook) so a show moves from Upcoming to Past after its date without anyone touching it.

## 5. About page: logo over event video

Requirement from the owner: the About page uses the **Junks logo overlaid on a video of people at their events**. Reference: https://gchf.kr/about.html

- The reference page could not be opened when this note was written (the fetch was blocked). Open it first and match its layout and behaviour before building.
- Suggested implementation, to confirm against the reference: full-width hero, muted looping autoplay video (`muted autoplay loop playsinline`), poster image fallback, logo as SVG centred on top with enough contrast, respect `prefers-reduced-motion` by showing the poster only.
- Keep the video file out of Git (size). Host it on Cloudflare R2 or Stream and reference it by URL. Compress to a short loop (MP4 plus WebM).
- **Not in the current quotation scope or price.** Who supplies the video and the logo files is still open. Do not build more than a placeholder until that is settled.

## 6. CMS content model (Sveltia collections)

- **Show:** title, slug, start date, end date, doors-open time, venue (ref), genre, city, hero image, areas (list of: name, short description, artists), gallery (list of: image, caption), ticket URL, entry notes, video URL (optional), featured flag.
- **Artist:** name, photo, link (optional).
- **Venue:** name, address, map link.
- **Product:** name, photo, price, external buy URL, collection (ref).
- **Collection:** name, order.
- **About (single):** story, hero video URL, poster, logo.
- **Team:** name, role, photo.
- **Partner:** name, logo, link.
- **Site settings (single):** contact emails, social links, newsletter settings, SEO defaults.

Make the CMS easy for non-technical editors: plain labels, hints on every field, constrained fields (dropdowns, date pickers) instead of free text, image upload with automatic sizing, a draft, review and publish flow, and a short written user guide in the repo.

## 7. Delivery scope

In scope: discovery and sitemap, UI/UX design (desktop and mobile, about 5 templates, 2 revision rounds), Astro build, Sveltia CMS setup, integrations (newsletter, contact and booking form, analytics, ticket and merch links), SEO, performance and QA, Cloudflare deploy, 1-hour CMS training, 3 months of free bug fixing, basic email routing, initial content entry before launch (done by Aradnaksi).

Out of scope: copywriting, photography, ongoing content entry (also excluded from monthly maintenance).

Add-ons: monthly maintenance and bug fixing; Google Workspace mailboxes (replaces the basic email routing).

Domain and hosting are free for year 1 and the domain is registered in the client's name.

Timeline (6 weeks): week 1 discovery and sitemap; weeks 2-3 UI/UX design and review; weeks 4-5 front-end build and CMS setup; week 6 integrations, QA, training and launch.

## 8. Open items (ask the owner, do not guess)

- The domain name. (Decided by the owner on 9 Dec 2026: the name is Junks Media; the logo still reads "Junks".)
- Brand assets: logo (done 9 Dec 2026, traced from the owner's PNG to SVG; red `#CF3239`), fonts. Design references beyond the two links above.
- About page: video source, logo files, and whether it belongs in the scope.
- Newsletter provider (Resend or Mailchimp), the ticketing platform and merch store URLs.
- GitHub org and repository for the project, and the Cloudflare account that will own the domain.
- First shows to enter (dates, venues, lineups, photos) and the content the client will supply by the end of week 1.

## 9. Working rules

- Do not invent content: no fake artists, dates, prices or ticket links. Use clearly marked placeholders.
- Keep it static and fast: no client-side frameworks unless needed, optimised images, good Core Web Vitals.
- Accessibility basics: alt text from the CMS, keyboard navigation, readable contrast, reduced-motion support.
- No payments, no user accounts, no cart. External links open the ticket platform or store.
- Keep secrets (OAuth credentials, deploy hooks) in Cloudflare environment variables, never in the repo.
