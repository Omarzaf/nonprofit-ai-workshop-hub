/* Fernway motion layer. window.FW: odometer, toast stack, swipe actions, drawn checkmarks, drag-lift helpers and the element morph. */
(function () {
  /* ---------- one light look on every page ---------- */
  const root = document.documentElement;
  root.dataset.theme = 'light';
  try { localStorage.removeItem('fernway-theme'); } catch (e) {}
  root.classList.add('js');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) root.classList.add('motion');

  /* ---------- the menu on narrow screens: the button opens it; Escape, a tap outside or a link closes it ---------- */
  function wireSiteMenu() {
    const site = document.querySelector('.site'), btn = site && site.querySelector('.site-menu');
    if (!btn) return;
    const set = open => { site.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); };
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
    site.addEventListener('keydown', ev => { if (ev.key === 'Escape' && site.classList.contains('open')) { set(false); btn.focus(); } });
    document.addEventListener('click', ev => { if (!site.contains(ev.target)) set(false); });
    site.querySelector('.site-nav').addEventListener('click', ev => { if (ev.target.closest('a')) set(false); });
  }
  /* ---------- the course bar shows which stops are done (the course pages update it live) ---------- */
  // the header button starts the course, then picks up at the next stop you haven't finished
  function paintContinue(done) {
    const FILES = ['sample-kit.html', 'agent-or-not.html', 'trifecta-check.html', 'two-models.html', 'labs.html', 'sources.html'];
    const next = [1, 2, 3, 4, 5, 6].find(n => !done.includes(n));
    document.querySelectorAll('[data-continue]').forEach(a => {
      if (!done.length) { a.href = FILES[0]; a.textContent = 'Start the course'; }
      else if (next) { a.href = FILES[next - 1]; a.textContent = 'Continue the course'; }
      else { a.href = 'index.html'; a.textContent = 'Course home'; }
    });
  }
  window.fwPaintContinue = paintContinue;
  function paintCourseBar() {
    let done = [];
    try { done = JSON.parse(localStorage.getItem('fernway-stops-done') || '[]'); } catch (e) {}
    done = Array.isArray(done) ? [...new Set(done.filter(n => Number.isInteger(n) && n >= 1 && n <= 6))] : [];
    document.querySelectorAll('.cb-steps a').forEach(a => { const d = done.includes(+a.dataset.step); a.classList.toggle('done', d); const st = a.querySelector('.st'); if (st) st.textContent = d ? ', done' : ''; });
    const c = document.getElementById('stopCount'); if (c) c.textContent = done.length + ' of 6 done';
    paintContinue(done);
  }
  const onReady = () => { wireSiteMenu(); paintCourseBar(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady); else onReady();

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const svgNS = 'http://www.w3.org/2000/svg';
  const CHECK = '<path pathLength="1" d="M5.5 12.5l4.2 4.2L18.5 7.6"/>';
  const X = '<path d="M6 6l12 12M18 6L6 18"/>';
  const vibe = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };

  /* ---------- number odometer ----------
     FW.odo(el, 'Stop 3 of 6') rolls every digit to its new value. Screen readers and textContent get the plain text. */
  function odo(el, text) {
    text = String(text);
    if (el._odo === text) return;
    const first = el._odo == null;
    const shape = s => s.replace(/\d/g, '0');
    let v = el.querySelector(':scope > .odo-v'), x = el.querySelector(':scope > .odo-x');
    if (!v) {
      el.classList.add('odo'); el.textContent = '';
      v = document.createElement('span'); v.className = 'odo-v';
      x = document.createElement('span'); x.className = 'odo-x'; x.setAttribute('aria-hidden', 'true');
      el.append(v, x);
    }
    v.textContent = text;
    if (first || shape(el._odo) !== shape(text)) {
      // a new layout: draw the characters, digits at the old value if we can, then roll
      const prev = el._odo || '';
      x.textContent = '';
      let di = 0;
      [...text].forEach((ch, k) => {
        const s = document.createElement('span');
        if (/\d/.test(ch)) {
          s.className = 'odo-d'; s.style.setProperty('--i', di++);
          const old = prev[k - (text.length - prev.length)];
          s.style.setProperty('--n', first || reduce ? ch : (/\d/.test(old || '') ? old : 0));
        } else { s.className = 'odo-c'; s.dataset.c = ch; s.style.setProperty('--i', k); }
        x.append(s);
      });
      if (!first && !reduce) { x.classList.remove('enter'); void x.offsetWidth; x.classList.add('enter'); }
      if (!first && !reduce) requestAnimationFrame(() => requestAnimationFrame(() => setDigits(x, text)));
    } else setDigits(x, text);
    el._odo = text;
  }
  function setDigits(x, text) {
    const ds = x.querySelectorAll('.odo-d'); let i = 0;
    [...text].forEach(ch => { if (/\d/.test(ch)) ds[i++].style.setProperty('--n', ch); });
  }

  /* ---------- drawn checkmarks ----------
     FW.checkbox(input) wraps a native checkbox so its tick draws itself in. */
  function checkbox(input) {
    if (input.parentElement && input.parentElement.classList.contains('cbx')) return input;
    const w = document.createElement('span'); w.className = 'cbx';
    input.replaceWith(w); w.append(input);
    w.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 22 22" aria-hidden="true"><path pathLength="1" d="M6 11.5l3.4 3.4L16.2 7.8"/></svg>`);
    return input;
  }
  const checkIcon = (cls = 'ic') => `<svg class="${cls} draw" viewBox="0 0 24 24" aria-hidden="true">${CHECK}</svg>`;

  /* ---------- toast stack ----------
     FW.toast('Saved', { sub, type: 'ok' | 'info', action: { label, run }, duration })
     Newest in front, older ones tucked behind; hover or focus fans them out; swipe sideways to dismiss. */
  let box, list, toasts = [], hovering = false;
  function ensureBox() {
    if (box) return;
    box = document.createElement('section'); box.className = 'toasts'; box.setAttribute('aria-label', 'Notifications');
    list = document.createElement('div'); list.className = 'toast-list'; box.append(list);
    document.body.append(box);
    box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { hovering = true; box.classList.add('open'); layout(); pauseAll(true); } });
    box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hovering = false; box.classList.remove('open'); layout(); pauseAll(false); } });
    box.addEventListener('focusin', () => { box.classList.add('open'); layout(); pauseAll(true); });
    box.addEventListener('focusout', e => { if (!box.contains(e.relatedTarget)) { box.classList.remove('open'); layout(); if (!hovering) pauseAll(false); } });
    document.addEventListener('visibilitychange', () => pauseAll(document.hidden || hovering));
  }
  function layout() {
    const open = box.classList.contains('open');
    const live = toasts.filter(t => t.state !== 'exit');
    const frontH = live.length ? live[0].el.offsetHeight : 0;
    let acc = 0;
    live.forEach((t, i) => {
      const el = t.el;
      el.classList.toggle('behind', i > 0);
      el.style.zIndex = String(100 - i);
      if (open) {
        el.style.height = ''; el.style.setProperty('--y', -acc + 'px'); el.style.setProperty('--s', 1); el.style.setProperty('--o', 1);
        acc += el.offsetHeight + 10;
      } else {
        el.style.height = i ? frontH + 'px' : '';
        el.style.setProperty('--y', -(i * 12) + 'px'); el.style.setProperty('--s', 1 - i * 0.05); el.style.setProperty('--o', i > 2 ? 0 : 1);
      }
      el.style.pointerEvents = (!open && i > 2) ? 'none' : '';
    });
  }
  function pauseAll(p) { toasts.forEach(t => p ? pause(t) : resume(t)); }
  function pause(t) { if (t.timer) { clearTimeout(t.timer); t.timer = null; t.left -= performance.now() - t.started; } }
  function resume(t) { if (!t.timer && t.state !== 'exit' && t.left > 0 && !hovering && !document.hidden) { t.started = performance.now(); t.timer = setTimeout(() => dismiss(t), t.left); } }
  function dismiss(t, dir) {
    if (t.state === 'exit') return;
    t.state = 'exit'; clearTimeout(t.timer);
    const el = t.el;
    if (dir) el.style.setProperty('--x', (dir > 0 ? 110 : -110) + '%');
    else el.style.setProperty('--y', (parseFloat(el.style.getPropertyValue('--y')) || 0) + 24 + 'px');
    el.dataset.state = 'exit';
    setTimeout(() => { el.remove(); toasts = toasts.filter(x => x !== t); layout(); }, reduce ? 200 : 320);
    layout();
  }
  function toast(msg, o = {}) {
    ensureBox();
    const el = document.createElement('div'); el.className = 'toast2'; el.setAttribute('role', 'status'); el.dataset.state = 'enter';
    const ic = o.type === 'info' ? `<span class="t-ic info" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 11v6M12 7.5h.01"/></svg></span>`
      : `<span class="t-ic" aria-hidden="true">${checkIcon('')}</span>`;
    el.innerHTML = `${ic}<span class="tb"></span><span class="t-acts"></span>`;
    const tb = el.querySelector('.tb'); tb.textContent = msg;
    if (o.sub) { const s = document.createElement('small'); s.textContent = o.sub; tb.append(s); }
    const acts = el.querySelector('.t-acts');
    const t = { el, state: 'live', left: o.duration || (o.action ? 6000 : 4000), timer: null, started: 0 };
    if (o.action) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 't-act'; b.textContent = o.action.label;
      b.addEventListener('click', () => { o.action.run(); dismiss(t); }); acts.append(b);
    }
    const x = document.createElement('button'); x.type = 'button'; x.className = 't-x'; x.setAttribute('aria-label', 'Dismiss');
    x.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${X}</svg>`; x.addEventListener('click', () => dismiss(t)); acts.append(x);
    list.prepend(el); toasts.unshift(t);
    if (toasts.length > 6) dismiss(toasts[toasts.length - 1]);
    layout();
    requestAnimationFrame(() => requestAnimationFrame(() => { el.dataset.state = ''; layout(); }));
    resume(t);
    swipeDismiss(t);
    return t;
  }
  function swipeDismiss(t) {
    const el = t.el; let g = null;
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button')) return;
      g = { x: e.clientX, y: e.clientY, id: e.pointerId, dx: 0, hist: [[e.clientX, e.timeStamp]], on: false };
    });
    el.addEventListener('pointermove', e => {
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.on) { if (Math.abs(dx) < 8) return; if (Math.abs(dy) > Math.abs(dx)) { g = null; return; } g.on = true; el.setPointerCapture(e.pointerId); el.classList.add('dragging'); pause(t); }
      g.dx = dx; g.hist.push([e.clientX, e.timeStamp]); if (g.hist.length > 5) g.hist.shift();
      el.style.setProperty('--x', dx + 'px'); el.style.setProperty('--o', clamp(1 - Math.abs(dx) / (el.offsetWidth * 0.9), 0.2, 1));
    });
    const end = e => {
      if (!g || e.pointerId !== g.id) return;
      const was = g; g = null; if (!was.on) return;
      el.classList.remove('dragging');
      const [a, b] = [was.hist[0], was.hist[was.hist.length - 1]], v = (b[0] - a[0]) / Math.max(1, b[1] - a[1]);
      if (Math.abs(was.dx) > el.offsetWidth * 0.35 || Math.abs(v) > 0.45) dismiss(t, Math.sign(was.dx || v));
      else { el.style.setProperty('--x', '0px'); el.style.setProperty('--o', 1); resume(t); }
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }
  function toastOffset(px) { ensureBox(); box.style.setProperty('--toast-bottom', px + 'px'); }

  /* ---------- swipe actions ----------
     FW.swipe(fg, { right: { label, icon, run }, left: { label, icon, run, remove: true } })
     fg is the row's content; it is wrapped so the action shows underneath while the row slides. */
  const ICONS = { check: CHECK, undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>' };
  function swipe(row, o) {
    const inner = document.createElement('div'); inner.className = 'sw-fg' + (o.fgClass ? ' ' + o.fgClass : '');
    [...row.childNodes].forEach(n => inner.append(n));
    row.classList.add('sw');
    const bg = document.createElement('div'); bg.className = 'sw-bg'; bg.setAttribute('aria-hidden', 'true');
    const lab = a => a ? `<svg viewBox="0 0 24 24">${ICONS[a.icon] || CHECK}</svg>${a.label}` : '';
    bg.innerHTML = `<span class="sw-r">${lab(o.right && o.right())}</span><span class="sw-l">${lab(o.left && o.left())}</span>`;
    row.append(bg, inner);
    const wrap = row;
    let g = null;
    const refreshLabels = () => { bg.querySelector('.sw-r').innerHTML = lab(o.right && o.right()); bg.querySelector('.sw-l').innerHTML = lab(o.left && o.left()); };
    inner.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('input')) return;
      g = { x: e.clientX, y: e.clientY, id: e.pointerId, on: false, dx: 0, armed: false, hist: [[e.clientX, e.timeStamp]] };
    });
    inner.addEventListener('pointermove', e => {
      if (!g || e.pointerId !== g.id) return;
      let dx = e.clientX - g.x; const dy = e.clientY - g.y;
      if (!g.on) {
        if (Math.abs(dx) < 10) return;
        if (Math.abs(dy) > Math.abs(dx) * 0.8) { g = null; return; }
        const dir = dx > 0 ? 'r' : 'l';
        if ((dir === 'r' && !o.right) || (dir === 'l' && !o.left)) { g = null; return; }
        g.on = true; g.dir = dir; inner.setPointerCapture(e.pointerId); refreshLabels();
        wrap.dataset.dir = dir; wrap.classList.add('swiping');
      }
      const w = wrap.offsetWidth, lim = w * 0.42;
      if ((g.dir === 'r' && dx < 0) || (g.dir === 'l' && dx > 0)) dx = 0;
      const over = Math.abs(dx) - lim; // rubber-band past the commit point
      const shown = over > 0 ? Math.sign(dx) * (lim + (over * w * 0.55) / (w + 0.55 * over)) : dx;
      g.dx = dx; g.hist.push([e.clientX, e.timeStamp]); if (g.hist.length > 5) g.hist.shift();
      inner.style.setProperty('--sx', shown + 'px');
      const armed = Math.abs(dx) > Math.min(110, w * 0.3);
      if (armed !== g.armed) { g.armed = armed; wrap.classList.toggle('armed', armed); if (armed) vibe(8); }
    });
    const end = e => {
      if (!g || e.pointerId !== g.id) return;
      const was = g; g = null; if (!was.on) return;
      inner._swiped = true; setTimeout(() => { inner._swiped = false; }, 0);
      wrap.classList.remove('swiping');
      const [a, b] = [was.hist[0], was.hist[was.hist.length - 1]], v = (b[0] - a[0]) / Math.max(1, b[1] - a[1]);
      const go = was.armed || (Math.abs(v) > 0.6 && Math.sign(v) === (was.dir === 'r' ? 1 : -1) && Math.abs(was.dx) > 40);
      const act = go && (was.dir === 'r' ? o.right && o.right() : o.left && o.left());
      if (act && act.remove) {
        wrap.classList.add('committing'); inner.style.setProperty('--sx', (was.dir === 'r' ? 1 : -1) * (wrap.offsetWidth + 20) + 'px');
        setTimeout(() => collapse(wrap, () => act.run()), reduce ? 0 : 260);
      } else {
        inner.style.setProperty('--sx', '0px');
        if (act) { wrap.classList.add('committing'); act.run(); setTimeout(() => wrap.classList.remove('committing'), 380); }
      }
      wrap.classList.remove('armed');
    };
    inner.addEventListener('pointerup', end); inner.addEventListener('pointercancel', end);
    // a swipe is not a click
    inner.addEventListener('click', e => { if (inner._swiped) { e.preventDefault(); e.stopPropagation(); } }, true);
    return inner;
  }
  function collapse(el, done) {
    if (reduce) { done && done(); return; }
    const h = el.offsetHeight;
    const a = el.animate([{ height: h + 'px', opacity: 1 }, { height: '0px', opacity: 0, marginTop: '0px', marginBottom: '0px' }], { duration: 240, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
    a.onfinish = () => { done && done(); };
  }

  /* ---------- element morph ----------
     FW.morph(el, fromRect, { radius }) plays el growing out of fromRect (its children should be hidden meanwhile).
     FW.morph(el, toRect, { reverse: true }) shrinks it back. */
  function morph(el, rect, o = {}) {
    el.style.transformOrigin = '0 0';
    const b = el.getBoundingClientRect();
    const sx = rect.width / b.width, sy = rect.height / b.height, r = o.radius || 12;
    const from = { transform: `translate(${rect.left - b.left}px, ${rect.top - b.top}px) scale(${sx}, ${sy})`, borderRadius: `${r / sx}px / ${r / sy}px` };
    const to = { transform: 'none', borderRadius: (o.endRadius || 0) + 'px' };
    return el.animate(o.reverse ? [to, from] : [from, to], { duration: o.duration || (o.reverse ? 360 : 480), easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: o.reverse ? 'forwards' : 'none' });
  }
  const inView = r => r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && r.width > 0;

  /* ---------- captions in a bar under the video ----------
     The browser draws captions on top of the picture, where they cover the lesson's own text (and get pushed up
     by the controls when paused). Here the track stays loaded but hidden, and each line shows in a bar below.
     In full screen the browser's own captions come back. The video's CC menu still turns them on and off. */
  function captions(video) {
    const tr = video.textTracks && video.textTracks[0]; if (!tr) return;
    const bar = document.createElement('div'); bar.className = 'capbar'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<div><p><span class="idle">Captions appear here</span></p></div>';
    (video.closest('.vslot') || video).after(bar);
    const p = bar.querySelector('p');
    let want = true, mine = false, last = '';
    const fs = () => (document.fullscreenElement || document.webkitFullscreenElement) === video || video.webkitDisplayingFullscreen;
    const setMode = m => { if (tr.mode !== m) { mine = true; tr.mode = m; setTimeout(() => { mine = false; }, 0); } };
    const apply = () => { setMode(want ? (fs() ? 'showing' : 'hidden') : 'disabled'); bar.classList.toggle('on', want && !fs() && started); };
    const html = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/&lt;v [^&]*?&gt;/g, '').replace(/&lt;\/v&gt;/g, '')
      .replace(/&lt;c\.who&gt;(.*?)&lt;\/c&gt;/g, '<span class="who">$1</span>').replace(/\n/g, '<br>');
    let started = false;
    const show = () => {
      const cue = tr.activeCues && tr.activeCues[tr.activeCues.length - 1];
      const next = cue ? html(cue.text) : '';
      if (next === last) return; last = next;
      const sp = p.firstElementChild;
      if (!next) { sp.classList.add('fade'); return; }
      if (reduce || !sp || sp.classList.contains('idle')) { p.innerHTML = '<span>' + next + '</span>'; return; }
      sp.classList.add('fade');
      setTimeout(() => { p.innerHTML = '<span class="fade">' + next + '</span>'; requestAnimationFrame(() => p.firstElementChild.classList.remove('fade')); }, 120);
    };
    tr.addEventListener('cuechange', show);
    video.addEventListener('play', () => { started = true; apply(); });
    video.addEventListener('ended', () => { last = ''; p.innerHTML = '<span class="idle">Captions appear here</span>'; });
    video.textTracks.addEventListener('change', () => {
      if (mine) return;                      // the CC menu was used: follow it
      want = tr.mode !== 'disabled'; apply();
    });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(e => document.addEventListener(e, apply));
    video.addEventListener('webkitbeginfullscreen', () => setTimeout(apply, 0));
    video.addEventListener('webkitendfullscreen', () => setTimeout(apply, 0));
    setMode('hidden');
  }

  window.FW = { captions, reduce, odo, checkbox, checkIcon, toast, toastOffset, swipe, collapse, morph, inView, vibe, clamp };
})();
