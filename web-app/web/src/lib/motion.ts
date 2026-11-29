// Motion: one switch (data-motion on <html>, following the OS prefers-reduced-motion setting) and one page-change helper.
// Durations, easing and distances live as CSS tokens in styles.css (":root" motion block); nothing here hardcodes timing.
import { flushSync } from 'react-dom';

export type MotionLevel = 'full' | 'off';

/** True when animation should be skipped: follows the operating system's prefers-reduced-motion setting. */
export const reduced = (): boolean => document.documentElement.dataset.motion === 'off';

const mq = (): MediaQueryList | null => window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null;
export function initialMotion(): MotionLevel {
  return mq()?.matches ? 'off' : 'full';
}
let listening = false;
export function applyMotion(m: MotionLevel) {
  document.documentElement.dataset.motion = m;
  const q = mq();
  if (q && !listening) {
    listening = true;
    q.addEventListener?.('change', (e) => { document.documentElement.dataset.motion = e.matches ? 'off' : 'full'; });
  }
}

/** Runs a route change as one page transition: the main content cross-fades with a small rise, the top bar and the map hold
 *  still (their own view-transition-name in styles.css). Uses the View Transitions API; where it is missing, re-triggers the
 *  `page-enter` CSS fade on <main>. Under reduced motion it is instant, except under a finger, where the tokens turn it into a
 *  short opacity-only cross-fade (Astryx motion guidance). */
export function pageTransition(update: () => void): void {
  const touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  if (document.hidden || (reduced() && !touch)) { update(); return; }
  if (typeof document.startViewTransition === 'function') {
    // a newer navigation (e.g. a redirect) may skip this one; that is not an error
    document.startViewTransition(() => flushSync(update)).ready.catch(() => {});
    return;
  }
  update();
  const main = document.getElementById('main');
  if (main) { main.classList.remove('page-enter'); void main.offsetWidth; main.classList.add('page-enter'); }
}
