// Panel order and disclosure state belong to this browser's research studio.
(() => {
  const controls = document.querySelector('.studio-controls');
  const mode = document.getElementById('sortStudioPanels');
  const panels = () => [...controls.querySelectorAll(':scope > [data-panel]')];
  const saved = StudioPreferences.read('panelLayout');
  const all = new Map(panels().map(panel => [panel.dataset.panel, panel]));
  const order = Array.isArray(saved.order) ? saved.order : [];
  for (const key of new Set([...order, ...all.keys()])) {
    if (all.has(key)) controls.append(all.get(key));
  }
  const expanded = new Set(Array.isArray(saved.expanded) ? saved.expanded : ['ranking']);
  let sorting = false;
  let drag = null;

  function save() {
    const ok = StudioPreferences.write('panelLayout', {
      order: panels().map(panel => panel.dataset.panel),
      expanded: [...expanded]
    });
    if (!ok) notify('浏览器本地存储不可用，本次布局仅在当前页面有效');
  }

  function refresh() {
    for (const panel of panels()) {
      const open = !sorting && expanded.has(panel.dataset.panel);
      const title = panel.querySelector('.panel-title');
      title.setAttribute('aria-expanded', String(open));
      title.disabled = sorting;
      panel.querySelector('.studio-panel-body').hidden = !open;
      panel.querySelector('.panel-grip').hidden = !sorting;
    }
    mode.textContent = sorting ? '完成排序' : '调整顺序';
    mode.setAttribute('aria-pressed', String(sorting));
  }

  function position() {
    const {panel, slot, y, offset} = drag;
    panel.style.top = (y - offset) + 'px';
    const next = panels().find(row => {
      if (row === panel || row.hidden) return false;
      const box = row.getBoundingClientRect();
      return y < box.top + box.height / 2;
    });
    if (next && slot.nextElementSibling !== next) next.before(slot);
    if (!next && slot !== controls.lastElementChild) controls.append(slot);
  }

  function scrollFrame() {
    const internal = controls.scrollHeight > controls.clientHeight &&
      getComputedStyle(controls).overflowY === 'auto';
    const bounds = controls.getBoundingClientRect();
    const top = internal ? Math.max(0, bounds.top) : 0;
    const bottom = internal ? Math.min(innerHeight, bounds.bottom) : innerHeight;
    const edge = 48;
    const delta = drag.y - Math.max(top + edge, Math.min(drag.y, bottom - edge));
    if (delta) (internal ? controls : window).scrollBy(0, Math.sign(delta) * Math.min(14, Math.ceil(Math.abs(delta) / 4)));
    position();
    drag.frame = requestAnimationFrame(scrollFrame);
  }

  function finish(commit) {
    if (!drag) return;
    const {panel, grip, slot, pointer, frame} = drag;
    drag = null;
    cancelAnimationFrame(frame);
    if (grip.hasPointerCapture(pointer)) grip.releasePointerCapture(pointer);
    if (commit) slot.before(panel);
    slot.remove();
    panel.classList.remove('panel-dragging');
    for (const prop of ['left','top','width']) panel.style.removeProperty(prop);
    grip.focus({preventScroll:true});
    if (commit) save();
  }

  for (const panel of panels()) {
    const heading = panel.querySelector('h3');
    const title = document.createElement('button');
    const body = panel.querySelector('.studio-panel-body');
    body.id ||= 'studio-body-' + panel.dataset.panel;
    title.type = 'button';
    title.className = 'panel-title';
    title.textContent = heading.textContent;
    title.setAttribute('aria-controls', body.id);
    heading.replaceChildren(title);
    title.onclick = () => {
      const key = panel.dataset.panel;
      if (expanded.has(key)) expanded.delete(key); else expanded.add(key);
      refresh();
      save();
    };

    const grip = document.createElement('button');
    grip.type = 'button';
    grip.className = 'panel-grip';
    grip.title = '按住拖动，或用方向键排序';
    grip.setAttribute('aria-label', '调整' + title.textContent + '的顺序');
    grip.innerHTML = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
    heading.after(grip);

    grip.onpointerdown = event => {
      if (!sorting || drag || !event.isPrimary || event.button !== 0) return;
      event.preventDefault();
      const rect = panel.getBoundingClientRect();
      const slot = document.createElement('div');
      slot.className = 'panel-drop-slot';
      slot.style.height = rect.height + 'px';
      panel.before(slot);
      panel.style.width = rect.width + 'px';
      panel.style.left = rect.left + 'px';
      panel.classList.add('panel-dragging');
      drag = {panel, grip, slot, pointer:event.pointerId, y:event.clientY, offset:event.clientY - rect.top};
      grip.setPointerCapture(event.pointerId);
      grip.focus({preventScroll:true});
      scrollFrame();
    };
    grip.onpointermove = event => {
      if (drag?.pointer === event.pointerId) drag.y = event.clientY;
    };
    grip.onpointerup = event => {
      if (drag?.pointer !== event.pointerId) return;
      drag.y = event.clientY;
      position();
      finish(true);
    };
    grip.onpointercancel = grip.onlostpointercapture = event => {
      if (drag?.pointer === event.pointerId) finish(false);
    };
    grip.onkeydown = event => {
      if (event.key === 'Escape') finish(false);
      if (drag || !['ArrowUp','ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      const rows = panels().filter(row => !row.hidden);
      const down = event.key === 'ArrowDown';
      const neighbor = rows[rows.indexOf(panel) + (down ? 1 : -1)];
      if (!neighbor) return;
      if (down) neighbor.after(panel); else neighbor.before(panel);
      grip.focus();
      save();
    };
  }
  mode.onclick = () => {
    finish(false);
    sorting = !sorting;
    refresh();
  };
  refresh();
})();
