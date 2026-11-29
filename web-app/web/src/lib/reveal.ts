// Scroll reveal by convention: list rows, page sections and footer sections fade in with a small rise the first time they
// scroll into view. One MutationObserver finds them as React inserts them; one IntersectionObserver per scroll container
// (the viewport, or an inner scrolling column / list) reveals them. Elements already in view when inserted are left alone,
// so nothing that is on screen is ever hidden (page changes have their own transition). Timing comes from CSS tokens; the
// only number set here is each element's position in its batch (--reveal-i), which CSS turns into a capped stagger.
const SELECTOR = '.rows > li, .role-list > li, .sect, .site-foot-in > *';

export function startReveal(host: Element): () => void {
  if (typeof IntersectionObserver === 'undefined' || typeof MutationObserver === 'undefined') return () => {};

  // nearest scrolling ancestor (null = viewport), cached per parent since list rows share one
  const rootOf = new WeakMap<Element, Element | null>();
  const scrollRoot = (el: Element): Element | null => {
    const p = el.parentElement;
    if (!p) return null;
    if (rootOf.has(p)) return rootOf.get(p) ?? null;
    let r: Element | null = null;
    for (let a: Element | null = p; a && a !== document.body; a = a.parentElement) {
      const oy = getComputedStyle(a).overflowY;
      if (oy === 'auto' || oy === 'scroll') { r = a; break; }
    }
    rootOf.set(p, r);
    return r;
  };

  const observers = new Map<Element | null, IntersectionObserver>();
  const observerFor = (root: Element | null) => {
    let o = observers.get(root);
    if (!o) {
      o = new IntersectionObserver((entries, self) => {
        const shown = entries.filter((e) => e.isIntersecting).map((e) => e.target)
          .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        shown.forEach((el, i) => {
          self.unobserve(el);
          (el as HTMLElement).style.setProperty('--reveal-i', String(i));
          el.setAttribute('data-reveal', 'in');
        });
      }, { root });
      observers.set(root, o);
    }
    return o;
  };

  const arm = (els: Element[]) => {
    // read all geometry first, then write, so a long list costs one layout
    const vh = window.innerHeight;
    const plan = els.map((el) => {
      const root = scrollRoot(el);
      const r = el.getBoundingClientRect();
      const box = root?.getBoundingClientRect();
      const top = Math.max(box?.top ?? 0, 0), bottom = Math.min(box?.bottom ?? vh, vh);
      const visible = (r.width > 0 || r.height > 0) && r.bottom > top && r.top < bottom;
      return { el, root, visible };
    });
    for (const { el, root, visible } of plan) {
      if (visible || el.hasAttribute('data-reveal') || el.parentElement?.closest('[data-reveal="out"]')) continue; // no nested reveals
      el.setAttribute('data-reveal', 'out');
      observerFor(root).observe(el);
    }
  };

  const mo = new MutationObserver((records) => {
    const found: Element[] = [];
    for (const rec of records) {
      if (rec.target instanceof Element && rec.target.closest('.leaflet-container')) continue; // map tiles and markers
      rec.addedNodes.forEach((n) => {
        if (!(n instanceof Element)) return;
        if (n.matches(SELECTOR)) found.push(n);
        n.querySelectorAll(SELECTOR).forEach((c) => found.push(c));
      });
    }
    if (found.length) arm(found);
  });
  mo.observe(host, { childList: true, subtree: true });
  // elements hidden by an earlier run (React StrictMode re-runs effects) are watched again, then the current tree is armed
  host.querySelectorAll('[data-reveal="out"]').forEach((el) => observerFor(scrollRoot(el)).observe(el));
  arm(Array.from(host.querySelectorAll(SELECTOR)));

  return () => { mo.disconnect(); observers.forEach((o) => o.disconnect()); observers.clear(); };
}
