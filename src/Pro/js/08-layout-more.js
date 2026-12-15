/* ==========================================================================
   Layout: collapse (data-vb-toggle="collapse"), scrollspy (data-vb-spy). The hero is CSS only.
   ========================================================================== */
/* ----- collapse ----- */
function collapseApi(el) {
  const m = store.get(el) || {};
  if (m.collapse) return m.collapse;
  const api = {
    el,
    get isOpen() { return el.classList.contains('vb-is-open'); },
    open() { if (api.isOpen) return; el.classList.add('vb-is-moving', 'vb-is-open'); el.style.height = '0px'; reflow(el); el.style.height = `${el.scrollHeight}px`; done(); },
    close() { if (!api.isOpen) return; el.style.height = `${el.scrollHeight}px`; el.classList.add('vb-is-moving'); reflow(el); el.classList.remove('vb-is-open'); el.style.height = '0px'; done(); },
    toggle() { if (api.isOpen) api.close(); else api.open(); }
  };
  let t;
  const done = () => {
    clearTimeout(t);
    t = setTimeout(() => { el.classList.remove('vb-is-moving'); el.style.height = ''; }, 380);
    $$(`[data-vb-toggle="collapse"]`, el.getRootNode()).forEach(b => { const s = b.getAttribute('data-vb-target') || b.getAttribute('href'); if (s && findIn(b, s) === el) b.setAttribute('aria-expanded', api.isOpen ? 'true' : 'false'); });
    emit(el, api.isOpen ? 'show' : 'hide');
  };
  m.collapse = api; store.set(el, m);
  return api;
}
toggles.collapse = (trigger, target) => target && collapseApi(target).toggle();
VB.collapse = t => collapseApi(resolve(t));

/* ----- scrollspy: data-vb-spy on a nav; its links' #hashes are watched while the page scrolls ----- */
VB.register('scrollspy', '[data-vb-spy]', nav => {
  const links = $$('a[href^="#"]', nav).filter(a => a.getAttribute('href').length > 1);
  const pairs = links.map(a => [a, findIn(nav, a.getAttribute('href'))]).filter(p => p[1]);
  if (!pairs.length || !('IntersectionObserver' in window)) return { el: nav };
  const visible = new Map();
  const setActive = a => {
    if (!a || a.classList.contains('vb-is-active')) return;
    links.forEach(x => { x.classList.toggle('vb-is-active', x === a); if (x === a) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); });
    nav.dispatchEvent(new PointerEvent('pointerleave'));  // a nav's moving indicator returns to the (new) active link
    emit(nav, 'spy', { link: a });
  };
  const obs = new IntersectionObserver(entries => {
    entries.forEach(en => visible.set(en.target, en.isIntersecting ? en.intersectionRatio : 0));
    const best = pairs.filter(p => visible.get(p[1]) > 0).sort((a, b) => a[1].getBoundingClientRect().top - b[1].getBoundingClientRect().top)[0];
    if (best) setActive(best[0]);
  }, { rootMargin: nav.getAttribute('data-vb-spy-margin') || '-20% 0px -55% 0px', threshold: [0, .25, .5, 1] });
  pairs.forEach(p => obs.observe(p[1]));
  return { el: nav };
});
