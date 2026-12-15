/* ==========================================================================
   Sortable -- ONE drag engine for everything that is put in order by hand: the ranking, Pro's kanban board, tasks,
   agenda and nestable lists. Pointer drag (mouse, touch, pen) with a floating copy; the others glide out of the way
   (FLIP); several lists (drag between them); nesting (drag right to put an item under the one above it, left to take
   it out); drop rules. Public: VB.sortable(el, options).
     item       selector of the draggable items (direct children of a list)
     lists      selector of the lists inside el (default: el itself is the one list)
     axis       'y' (default) or 'x' (wrapping rows: chips)
     handle     selector: only drag from it
     nest       px of sideways drag that nests / un-nests an item (0 = flat); childList: tag of the child lists (ol),
                childClass / childSel: their class / selector
     lists      may also be a function returning the lists
     canDrop(item, fromList, toList) -> false blocks a list (it gets .vb-is-blocked)
     onMove(item, list), onDrop(item, fromList, toList, index)
     ghostClass ('vb-drag-ghost'), tilt (degrees)
   ========================================================================== */
function sortable(root, o = {}) {
  const itemSel = o.item || ':scope > *';
  let d = null;
  const lists = () => (typeof o.lists === 'function' ? o.lists() : o.lists ? $$(o.lists, root) : [root]);
  const childSel = o.childSel || o.childList || 'ol';
  const itemsOf = l => [...l.children].filter(c => c.matches(itemSel));
  const flip = fn => {
    const els = $$(itemSel, root);
    const before = new Map(els.map(x => [x, x.getBoundingClientRect()]));
    fn();
    if (reducedMotion()) return;
    els.forEach(x => {
      const a = before.get(x); if (!a || (d && x === d.el)) return;
      const b = x.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (dx || dy) x.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  };
  const blocked = l => o.canDrop && d && !o.canDrop(d.el, d.from, l);
  root.addEventListener('pointerdown', e => {
    const el = e.target.closest(itemSel);
    if (!el || e.button !== 0 || !root.contains(el) || (o.enabled && !o.enabled())) return;
    if (o.handle ? !e.target.closest(o.handle) : e.target.closest('input, textarea, select, button, a[href], [contenteditable="true"], .vb-no-drag')) return;
    if (el.parentElement.closest(itemSel) && !o.nest && !o.lists) return;   // a nested item of a flat list: not ours
    const r = el.getBoundingClientRect();
    d = { el, x0: e.clientX, y0: e.clientY, bx: e.clientX, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false, from: el.parentElement, id: e.pointerId };
    if (o.handle) e.preventDefault();
  });
  const move = e => {
    if (!d || e.pointerId !== d.id) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) return;
      d.moved = true;
      const r = d.el.getBoundingClientRect();
      d.ghost = d.el.cloneNode(true);
      d.ghost.classList.add(o.ghostClass || 'vb-drag-ghost');
      d.ghost.style.width = `${r.width}px`; d.ghost.style.height = `${r.height}px`;
      layerRoot(root).appendChild(d.ghost);
      d.el.classList.add('vb-is-dragging'); root.classList.add('vb-is-sorting');
    }
    e.preventDefault();
    d.ghost.style.transform = `translate(${e.clientX - d.dx}px, ${e.clientY - d.dy}px) rotate(${o.tilt ?? 1.5}deg)`;
    /* the innermost list under the pointer (never one inside the dragged item) */
    const pad = o.pad ?? 16;
    const under = lists().filter(l => !d.el.contains(l)).filter(l => { const r = l.getBoundingClientRect(); return e.clientX >= r.left - pad && e.clientX <= r.right + pad && e.clientY >= r.top - pad && e.clientY <= r.bottom + pad * 2; });
    let list = under.filter(l => !under.some(m => m !== l && l.contains(m))).pop() || (o.nest ? d.el.parentElement : null);
    root.querySelectorAll('.vb-is-target, .vb-is-blocked').forEach(x => x.classList.remove('vb-is-target', 'vb-is-blocked'));
    if (!list) return;
    if (blocked(list)) { list.classList.add('vb-is-blocked'); return; }
    list.classList.add('vb-is-target');
    const sibs = itemsOf(list).filter(x => x !== d.el);
    const before = sibs.find(x => { const r = x.getBoundingClientRect(); return o.axis === 'x' ? e.clientY < r.top || (e.clientY <= r.bottom && e.clientX < r.left + r.width / 2) : e.clientY < r.top + r.height / 2; }) || null;
    /* nesting: sideways drag moves the item one level in (under the item above) or out (after its parent item) */
    if (o.nest) {
      const shift = e.clientX - d.bx;
      const prev = before ? before.previousElementSibling : sibs[sibs.length - 1];
      if (shift > o.nest && prev && prev !== d.el && prev.matches(itemSel)) {
        let sub = prev.querySelector(`:scope > ${childSel}`);
        if (!sub) { sub = document.createElement(o.childList || 'ol'); if (o.childClass) sub.className = o.childClass; prev.appendChild(sub); }
        if (!blocked(sub)) { d.bx = e.clientX; flip(() => sub.appendChild(d.el)); o.onMove && o.onMove(d.el, sub); return; }
      }
      const parentItem = d.el.parentElement.closest(itemSel);
      if (shift < -o.nest && parentItem && root.contains(parentItem)) { d.bx = e.clientX; flip(() => parentItem.after(d.el)); o.onMove && o.onMove(d.el, d.el.parentElement); return; }
    }
    if (d.el.parentElement !== list || d.el.nextElementSibling !== before) { flip(() => list.insertBefore(d.el, before)); o.onMove && o.onMove(d.el, list); }
  };
  const end = e => {
    if (!d || e.pointerId !== d.id) return;
    const s = d; d = null;
    if (!s.moved) return;
    const r = s.el.getBoundingClientRect(), g = s.ghost;
    g.animate([{ transform: g.style.transform }, { transform: `translate(${r.left}px, ${r.top}px)` }], { duration: 170, easing: 'ease-out' }).onfinish = () => g.remove();
    setTimeout(() => {
      s.el.classList.remove('vb-is-dragging', 'vb-is-dropped'); root.classList.remove('vb-is-sorting');
      root.querySelectorAll('.vb-is-target, .vb-is-blocked').forEach(x => x.classList.remove('vb-is-target', 'vb-is-blocked'));
      reflow(s.el); s.el.classList.add('vb-is-dropped');
      if (o.nest) $$(childSel, root).forEach(l => { if (!l.children.length && l !== root && l.parentElement.closest(itemSel)) l.remove(); });   // empty child lists
    }, 160);
    o.onDrop && o.onDrop(s.el, s.from, s.el.parentElement, itemsOf(s.el.parentElement).indexOf(s.el));
  };
  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  return { flip, items: itemsOf, get dragging() { return !!(d && d.moved); } };
}
VB.sortable = (t, opts) => { const el = resolve(t); return el ? sortable(el, opts) : null; };
