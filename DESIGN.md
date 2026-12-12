# Junks design notes

Direction: Design A, "Poster wall", chosen by the owner on 2026-12-09.

> Reading this as: a gig promoter's site for fans and bands in Jakarta and Bali, in a photocopied gig-flyer language, dial ENERGY 3 / RHYTHM 3 / MOTION 3.

- **ENERGY 3**: Junks sells nights out. The site should say hello as loudly as a flyer on a wall.
- **RHYTHM 3**: every past show is its own poster with its own colours, font and layout side, so sections are meant to differ.
- **MOTION 3** (owner's request, 2026-12-09): on the home page the past-shows frame is pinned under the header and does not move; scrolling only moves the content. Each show's paper wipes up over the last one and the page settles on one show at a time. It runs on CSS scroll-driven animations (compositor, no scroll handlers driving styles); a small script only does the settling once scrolling stops, and only inside the stage. Everything else stays light: a one-time paste-in for the hero poster on load, the SOLD OUT stamp, short press feedback on buttons. Under `prefers-reduced-motion`, or in browsers without scroll-driven animations, the shows fall back to sticky posters that stack as you scroll, with no animation.

## Why each choice

| Choice | Reason |
|---|---|
| Junks red `#CF3239` (from the logo file) + navy `#101B3D` (footer) + white `#FFFFFF` + ink `#141414` | Red is the logo; white and ink are paper and toner. These three stay on every page. (White replaced cream `#F2EBDC` at the owner's request, 9 Dec 2026; the token is still named `cream`.) |
| One accent per show (`accent` in each preset) | Each poster gets a single highlight colour for its key line, never spread across the page. |
| Full colour takeover per past show | The owner asked for each show to change the whole site's mood. On any one screen there is one background plus one accent, so the page holds 2 core colours + 1 accent even though the scroll passes several. |
| Anton (headlines) | Condensed poster type that fits long band names on one line. |
| Logo: traced SVG of the owner's wordmark, no font | One shape in every size, any colour via `currentColor`. Space Mono sets the receipt menu and small labels. |
| Footer control panel (owner's request, 9 Dec 2026, replaces the navy footer) | Music-gear panel: fader recolours the screen logo with a short glitch (last stop: screen off, dithered mic), Play plus volume knob for a footer track, mic pad adds bolts 1, 2, 3 then clears, keys for Upcoming, Past, Email (hover shows the address, press copies it), About (Email and About are two wide bars), Merch dial with the tagline turning on scroll, four socials (open in a new tab). MIC (XLR) and LINE IN jacks sit top left on wide screens (owner's request, 10 Dec 2026): outline icons only, pressing one plugs a cable in with a click (pressing again pulls it out; silent when sound is off). REC is a toggle: press for a red lamp, press again for grey. Nothing moves on its own. |
| Past shows as folded receipts (owner's request, 10 Dec 2026) | /past/ is a dark junk drawer (faint dotted grid texture, toned down 12 Dec 2026) with one pile of receipts per year, newest on top, each year headed by a cut line (scissors, perforation, year; no "Cut here" tag). Every width shows one receipt per row, stretched across, with a slight tilt. Each folded receipt shows a show-colour stripe, a big title, the receipt number, date and city (no logo, so the title can be bigger). Pressing it unfolds it in place: venue, lineup as items, the main photo, then a strip of the show's gallery photos sliding sideways (both printed grey through a dot screen; labelled placeholders until the CMS has them). The strip runs only while the receipt is open, stops while hovered, tapped or focused, and becomes a hand-scrolled strip under reduced motion. Separators are thick dashes. No stamps. Pressing again or the red oval "See the show" stamp button opens the show page. Optional paper rustle made with Web Audio, with a sound toggle saved in the browser. Same paper and torn edge as the menu receipt. |
| Junks Radio mic (owner's request, 10 Dec 2026) | One vector drawing (MicThunder.astro), redrawn from the owner's original mic and thunder image: slab head with the ring top left, three grooves each side, dish base and foot, three straight-edged bolts. Used in Connect with us (tilted, bolts blink), the footer mic pad (press adds bolts) and the footer screen's off stop (dot screen). Single colour (currentColor). |
| Cut line above Connect (owner's request, 10 Dec 2026) | A dashed ink line with scissors sits above "Connect with us" on Home and About. Decoration only. |
| About page heading and story (owner's request, 10 Dec 2026) | Hero reads "About Us". The Story section is two columns: text left, one image right in a frame like the footer tiles (2px ink outline, rounded, hard shadow). The image and its side (Story image side: right or left) are set in the CMS (About page); until an image is set the frame says [Placeholder image] and the text is placeholder lorem ipsum. Stacks on phones. |
| About page junk game (owner's request, 10 Dec 2026) | Twelve pieces of the owner's 32px pixel junk lie across the About page, drawn 2x to 3x with crisp pixels. Three pixel bins dock at the bottom of the screen (Organic, Recycle, Hazard; they step aside for the footer). Drag a piece into the right bin (it counts when the pointer or most of the bin is under the piece; pieces sit above the bin dock so none are trapped under it), or press it and then press a bin (touch and keyboard). Wrong bin: it shakes and the piece goes back. Right bin: a thud with an 8-bit blip; wrong bin: a low buzz (made with Web Audio, silent when sound is switched off on Past shows). Clean page: "What they throw away, we keep it" with Throw it all back, which scatters the pieces to new random spots across the page (one per cell of a shuffled 3 x 4 grid, random tilt). Animations off under reduced motion. |
| Receipt menu, navy footer, photo strip | Owner's request, 9 Dec 2026: the logo lives on a torn till receipt (top left, all pages) that unrolls into the menu (open by default only on the home page on desktop, 1024px and wider, since 12 Dec 2026; its button: two dots, three on hover, a cross when open); the footer is a navy panel with a giant red Junks; under it a light strip of photos that swap through a brief pixel mosaic, with a Pause button, nothing moving under reduced motion. |
| Archivo (body) | Sturdy grotesque that stays readable at small sizes under loud headlines. |
| Per-show fonts (Pirata One, Bebas Neue, Archivo Black, Special Elite, DM Serif Display, Shrikhand) | Each maps to a gig genre look: gothic, festival, xerox punk, typewriter zine, classic, retro. Picked per show in the CMS. |
| Uppercase headlines | Flyer convention. Uppercase text uses normal letter-spacing; no wide-tracked labels. |
| Star, circle and bolt motifs | Sticker shapes slapped on gig flyers. Decorative only (`aria-hidden`), one per poster, never used as feature icons. |
| Halftone, grain, stripe textures | Photocopy and screen-print artefacts. They belong to the "printed flyer" identity and sit behind text at low strength. |
| Hard offset shadows, no blur | Paper pasted on a wall. Size marks the level: hero poster 14px, ticket block 10px, cards 8px, buttons 5px (shrinks to 3px on hover so the button looks pressed). |
| Thick ink borders (3 to 4px) | Cut-out paper edges; they also keep each poster readable against any show colour. |
| Square corners on every box and control | Paper does not have rounded corners. The only circles are the texture patches, which read as a printed dot screen. |
| Slight rotation on posters | Hand-pasted, not aligned to a grid. Only on poster cards, never on text blocks or forms. |
| Sticky full-screen past-show chapters | Each show covers the last one, like a new flyer pasted over an old one. |

## Rules for new work

- New presets go in `src/lib/themes.ts`. Text colour falls back to black or white automatically when contrast drops below 4.5:1.
- Any section that clips content uses `overflow-clip`, never `overflow-hidden` (that breaks the scroll animations).
- Controls are at least 44px tall or wide, with a hover and an active state.
