// Owner / legal / about footer. It stays out of the way: it is not rendered (display:none via `hidden`) during normal use and
// only fades in after the visitor deliberately scrolls to the very end of the page. A 32 px sentinel after the app is watched with an
// IntersectionObserver; the footer opens when the sentinel is fully in view AND the visitor has scrolled (or pushed past the end with
// the wheel, a swipe or End / Page Down) since the page was opened. Keyboard and screen-reader users get a visually hidden
// "Legal and about" button at the end of the page (shown on focus) that opens the footer and moves focus to it.
// Map pages: Leaflet cancels wheel events over the map (zoom) and the content column uses overscroll-behavior: contain, so the
// short extra page scroll only happens over non-scrolling areas (top bar, map padding) and never interferes with dragging the map.
import { useEffect, useRef, useState } from 'react';

const OSM_COPYRIGHT = 'https://www.openstreetmap.org/copyright';
const OWNER = 'https://github.com/tetra-uv';
const REPO = 'https://github.com/tetra-uv/Food_d';
const ISSUES = 'https://github.com/tetra-uv/Food_d/issues';

/** True when the event target sits inside an element that can still scroll down by itself (a list, a menu, a dialog). */
function innerCanScrollDown(t: EventTarget | null): boolean {
  let el = t instanceof Element ? t : null;
  while (el && el !== document.body && el !== document.documentElement) {
    if (el.closest('dialog[open], .leaflet-container')) return true; // never count gestures inside dialogs or the map
    const oy = getComputedStyle(el).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
    el = el.parentElement;
  }
  return false;
}

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export default function SiteFooter({ path }: { path: string }) {
  const [open, setOpen] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const focusOnOpen = useRef(false);

  // a new page starts with the footer hidden again
  useEffect(() => { setOpen(false); }, [path]);

  useEffect(() => {
    if (open) return;
    const el = sentinel.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const since = performance.now();
    let atEnd = false;
    let pushed = false; // the visitor scrolled / pushed down at least once on this page
    const lastY = { v: window.scrollY };
    const maybeOpen = () => { if (atEnd && pushed) setOpen(true); };
    const io = new IntersectionObserver((entries) => {
      const e = entries[entries.length - 1];
      atEnd = e.isIntersecting && e.intersectionRatio >= 0.98;
      maybeOpen();
    }, { threshold: [0, 0.5, 1] });
    io.observe(el);
    const onScroll = () => {
      const y = window.scrollY;
      // ignore the router's scroll reset right after navigation; count only scrolling down
      if (performance.now() - since > 400 && y > lastY.v) { pushed = true; maybeOpen(); }
      lastY.v = y;
    };
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 0 && !e.defaultPrevented && !innerCanScrollDown(e.target)) { pushed = true; maybeOpen(); }
    };
    let touchY: number | null = null;
    const onTouchStart = (e: TouchEvent) => { touchY = innerCanScrollDown(e.target) ? null : e.touches[0]?.clientY ?? null; };
    const onTouchMove = (e: TouchEvent) => {
      const y = e.touches[0]?.clientY;
      if (touchY !== null && y !== undefined && touchY - y > 24) { pushed = true; touchY = null; maybeOpen(); }
    };
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.altKey || e.ctrlKey || e.metaKey || innerCanScrollDown(e.target)) return;
      if (e.key === 'End' || e.key === 'PageDown' || e.key === 'ArrowDown' || (e.key === ' ' && !(e.target instanceof HTMLButtonElement))) { pushed = true; maybeOpen(); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      io.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, path]);

  useEffect(() => {
    if (open && focusOnOpen.current) { focusOnOpen.current = false; title.current?.focus(); }
  }, [open]);

  const openByButton = () => { focusOnOpen.current = true; if (open) title.current?.focus(); else setOpen(true); };

  return (
    <>
      <div ref={sentinel} className="foot-sentinel" aria-hidden="true" />
      <button type="button" className="foot-skip" onClick={openByButton}>Legal and about</button>
      <footer key={path} className="site-foot" aria-labelledby="site-foot-title" hidden={!open}>
        <div className="site-foot-in">
          <h2 id="site-foot-title" ref={title} tabIndex={-1} className="site-foot-title">CommunityBridge · legal and about</h2>
          <p>© 2026 uv (tetra-uv). All rights reserved. Third-party components remain under their own licences (see below).</p>
          <p>Contact: <a href={OWNER} target="_blank" rel="noreferrer">github.com/tetra-uv</a> · or open an issue on <a href={ISSUES} target="_blank" rel="noreferrer">github.com/tetra-uv/Food_d</a></p>

          <details>
            <summary>About</summary>
            <p>CommunityBridge is a student demonstration project: it shows how surplus food donations can be matched to nearby kitchens and shelters before the food spoils. A C++ decision engine, compiled to WebAssembly, runs inside your browser and ranks which places can take each donation in time. Made by uv (<a href={OWNER} target="_blank" rel="noreferrer">tetra-uv</a>); source at <a href={REPO} target="_blank" rel="noreferrer">github.com/tetra-uv/Food_d</a>.</p>
          </details>

          <details>
            <summary>Disclaimer</summary>
            <p>This is demonstration and educational software, provided “as is”, without warranty of any kind, express or implied. To the extent permitted by law, the owner accepts no liability for any loss or damage arising from its use. Do not use it for real food-safety, logistics or emergency decisions.</p>
            <p>All organisation names, capacities, donations, offers and deliveries are simulated or fictional; any resemblance to real organisations is coincidental. Locations are approximate. Travel times are model estimates (road-speed model or routing estimates), not live traffic. The project is not affiliated with or endorsed by any real organisation, OpenStreetMap, Vercel or any government body. This text is not legal advice.</p>
          </details>

          <details>
            <summary>Terms of use</summary>
            <p>You use this site at your own risk. Do not misuse it, for example by attempting to disrupt, overload or break into the site or its hosting. The site’s content and code are © uv (tetra-uv), all rights reserved, except where a third-party licence applies (see Attribution and licences). These terms may change at any time; the date below shows the latest version.</p>
          </details>

          <details>
            <summary>Privacy</summary>
            <ul>
              <li>No accounts and no sign-in: choosing a role is a demo switch without a password.</li>
              <li>No analytics, tracking or advertising scripts, and the site sets no cookies.</li>
              <li>Data you create stays in your own browser: the data set and your changes in IndexedDB, the chosen role for each tab in sessionStorage, and two preferences (last data set, delivery-clock speed) in localStorage. None of it is sent to the owner. “Reset data” (Settings) deletes your saved changes to the current data set; your browser’s “clear site data” removes everything.</li>
              <li>On map pages, map tiles are loaded from OpenStreetMap’s tile servers, which receive your IP address and the tiles requested, under the <a href="https://osmfoundation.org/wiki/Privacy_Policy" target="_blank" rel="noreferrer">OpenStreetMap Foundation’s privacy policy</a>.</li>
              <li>The hosting provider (Vercel) may keep standard technical request logs (such as IP address, time and requested file).</li>
            </ul>
          </details>

          <details>
            <summary>Attribution and licences</summary>
            <ul>
              <li>Map data © <a href={OSM_COPYRIGHT} target="_blank" rel="noreferrer">OpenStreetMap contributors</a>, available under the Open Database License (ODbL). Map tiles © OpenStreetMap contributors.</li>
              <li>Data set “Delhi - real roads”: road network and place locations derived from OpenStreetMap data (via the Overpass API); organisations simulated.</li>
              <li>Data set “Delhi - 20 places”: place positions from OpenStreetMap data (Nominatim) and travel minutes and routes from <a href="https://project-osrm.org/" target="_blank" rel="noreferrer">OSRM</a> routing on OpenStreetMap data.</li>
              <li>Open-source software used under its licence: React 18.3.1 and React DOM 18.3.1 (with scheduler 0.23.2), MIT License, © Facebook, Inc. and its affiliates; Leaflet 1.9.4, BSD 2-Clause License, © 2010-2023 Volodymyr Agafonkin, © 2010-2011 CloudMade; zustand 5.1.0, MIT License, © 2019 Paul Henschel.</li>
              <li>The engine is compiled with Emscripten; its runtime is available under the MIT License and the University of Illinois/NCSA Open Source License, © 2010-2014 Emscripten authors. Emscripten’s bundled system libraries keep their own licences (LLVM libc++: Apache License 2.0 with LLVM Exceptions; musl libc: MIT License).</li>
            </ul>
          </details>

          <p className="site-foot-date">Last updated: 29 November 2026</p>
        </div>
      </footer>
    </>
  );
}
