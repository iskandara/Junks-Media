// The newspaper transition between any page and a show page (loaded on every page by Base.astro).
//
// Leaving for a show: the pressed receipt (or link) flies to the middle of the screen as a folded
// newspaper over a dark table, then the browser navigates. The show page starts with the same folded
// paper (html[data-unfold], set by an inline script in its <head>, see Base.astro) and CSS opens it in
// two folds (.np-cover in global.css). Leaving a show page by a link folds the paper back up first.
// The back button cannot be held, so that path just leaves; pageshow cleans up after bfcache restores.
// With prefers-reduced-motion none of this runs: links behave as normal links.
import { newspaperRustle, rustle } from './paper-sound';

const FLAG = 'junks-unfold';
const FLY_MS = 420;
const UNFOLD_MS = 1050;
const FOLD_MS = 650;

const root = document.documentElement;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const isNewspaper = () => document.querySelector('.np-cover') !== null;
const isShowPath = (url: URL) => /^\/shows\/[^/]+\/$/.test(url.pathname);
let leaving = false;

function go(href: string) {
  leaving = true;
  location.href = href;
}

/** Folded paper flying from `from` (a receipt or a link) to the middle of the screen. */
function fly(from: Element): Promise<void> {
  const scrim = Object.assign(document.createElement('div'), { className: 'np-scrim' });
  const paper = Object.assign(document.createElement('div'), { className: 'np-fly np-blank' });
  scrim.setAttribute('aria-hidden', 'true');
  paper.setAttribute('aria-hidden', 'true');
  document.body.append(scrim, paper);
  const box = (from.querySelector('.receipt') ?? from).getBoundingClientRect();
  const W = innerWidth;
  const H = innerHeight;
  const tilt = parseFloat(getComputedStyle(from).rotate) || 0;
  const start = `translate(${box.left - W / 4}px, ${box.top - H / 4}px) scale(${box.width / (W / 2)}, ${Math.max(box.height, 1) / (H / 2)}) rotate(${tilt}deg)`;
  scrim.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FLY_MS, easing: 'ease-out', fill: 'both' });
  const a = paper.animate(
    [{ transform: start, opacity: 0.7 }, { transform: 'none', opacity: 1 }],
    { duration: FLY_MS, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'both' },
  );
  return a.finished.then(() => undefined);
}

/** Fold the current show page back up (reverse of the unfold). */
function foldAway(): Promise<void> {
  root.removeAttribute('data-unfold');
  root.setAttribute('data-fold', '');
  newspaperRustle([0, 0.3]);
  return new Promise((done) => setTimeout(done, FOLD_MS));
}

/** Open a show page with the newspaper unfold. `from` is the receipt or link that was pressed. */
export async function openShow(href: string, from: Element) {
  if (leaving) return;
  if (reduced()) return go(href);
  sessionStorage.setItem(FLAG, '1');
  if (isNewspaper()) await foldAway();
  else {
    rustle([[0, 0.4], [0.18, 0.3]]);
    await fly(from);
  }
  go(href);
}

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null;
  if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
  // In-page links (the newspaper's "Inside" index) just scroll.
  if (url.pathname === location.pathname && url.search === location.search) return;
  if (reduced()) return;
  if (isShowPath(url)) {
    e.preventDefault();
    void openShow(url.href, a.closest('[data-receipt-card]') ?? a);
  } else if (isNewspaper()) {
    e.preventDefault();
    void foldAway().then(() => go(url.href));
  }
});

// The show page's unfold: sound in time with the two folds, then hand the page back.
if (root.hasAttribute('data-unfold')) {
  newspaperRustle([0.12, 0.52]);
  setTimeout(() => root.removeAttribute('data-unfold'), UNFOLD_MS + 50);
}
// The flag only means something to the page loaded right after it was set.
sessionStorage.removeItem(FLAG);

// Coming back through the back/forward cache: clear any fly-out or fold that was mid-way.
addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  leaving = false;
  root.removeAttribute('data-fold');
  root.removeAttribute('data-unfold');
  document.querySelectorAll('.np-scrim, .np-fly').forEach((el) => el.remove());
});
