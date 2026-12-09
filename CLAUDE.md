# Junks website

Read `HANDOVER.md` (goal, scope, open items) and `ARCHITECTURE.md` (blueprint) before changing anything. `README.md` has the editor guide, setup and launch checklist.

- Design direction is "Poster wall" (see README). Each show has a theme preset from `src/lib/themes.ts`; the Junks red logo stays constant.
- Content schemas live twice: `src/content.config.ts` and `public/admin/config.yml`. Change both together.
- Show status comes only from `src/lib/shows.ts` (end date before today in Asia/Jakarta).
- Do not invent content: no fake artists, dates, prices or ticket links. Placeholders say "Sample" or "[Placeholder ...]".
- No em dashes in UI copy. Keep text contrast at WCAG AA or better, and keep `prefers-reduced-motion` working.
- Secrets only in Cloudflare variables. Never commit `.env` or `.dev.vars`.
- Run `npm run build` before committing.
