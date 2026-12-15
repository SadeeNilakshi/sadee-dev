/**
 * Keeps the page complete at rest.
 *
 * Entrances (Reveal) are only prepared once the visitor actually scrolls, and then
 * only for an element about to come into view. So a page that has not been scrolled
 * (a full-page screenshot, a link preview, a printout) shows every section, a page
 * captured mid-scroll hides at most the short band just below the screen, and a
 * visitor never sees anything disappear.
 *
 * If the page is about to print, or the window suddenly grows very tall (how
 * full-size screenshot tools capture a page), anything still waiting is shown at
 * once, without a transition.
 */

type Arm = () => void;

let scrolled = false;
let installed = false;
const waiting = new Set<Arm>();

function release() {
  if (scrolled) return;
  scrolled = true;
  window.removeEventListener("scroll", release);
  waiting.forEach((arm) => arm());
  waiting.clear();
}

/** Show everything that is still waiting for its entrance, instantly. */
export function settleAll() {
  document.querySelectorAll<HTMLElement>('.sx-reveal[data-sx="armed"]').forEach((el) => {
    el.dataset.sx = "settled"; // no CSS rule for this state: resting style, no transition
  });
}

function install() {
  if (installed) return;
  installed = true;
  window.addEventListener("scroll", release, { passive: true });
  window.addEventListener("beforeprint", settleAll);

  let lastHeight = window.innerHeight;
  window.addEventListener(
    "resize",
    () => {
      const h = window.innerHeight;
      if (h > 1600 && h > lastHeight * 1.6) settleAll();
      lastHeight = h;
    },
    { passive: true }
  );
}

/** Runs `arm` after the visitor's first scroll (right away if that already happened). */
export function whenVisitorScrolls(arm: Arm): () => void {
  if (scrolled) {
    arm();
    return () => {};
  }
  install();
  waiting.add(arm);
  return () => {
    waiting.delete(arm);
  };
}
