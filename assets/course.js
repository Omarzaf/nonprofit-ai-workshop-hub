(function(){
  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const el = (tag, attrs={}, ...kids) => { const e=document.createElement(tag); for (const [k,v] of Object.entries(attrs)) { if (k==='text') e.textContent=v; else if (k==='html') e.innerHTML=v; else e.setAttribute(k,v); } kids.forEach(k=>e.append(k)); return e; };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');
  if (!reduce) document.documentElement.classList.add('motion');
  const ICON = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    differ: '<path d="M5 10c2.5-2.5 4.5-2.5 7 0s4.5 2.5 7 0M5 15c2.5-2.5 4.5-2.5 7 0s4.5 2.5 7 0"/>',
    alert: '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
    shield: '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z"/><path d="M9 12l2 2 4-4"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>'
  };
  const icon = k => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + ICON[k] + '</svg>';
  const ease = t => 1 - Math.pow(1 - t, 3);
  function tween(from, to, ms, onStep){ // eases a number from one value to another, frame by frame
    if (reduce || from === to) { onStep(to); return; }
    const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / ms); onStep(from + (to - from) * ease(k)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  const replay = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };
  const store = { get(k, d){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch(e){ return d; } }, set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} } };

  /* ---------- arriving at each stop ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    const ao = new IntersectionObserver(es=>es.forEach(e=>{ if (e.isIntersecting) { e.target.classList.add('arrived'); ao.unobserve(e.target); } }), { threshold: 0.2 });
    document.querySelectorAll('.stop').forEach(n=>ao.observe(n));
  } else document.querySelectorAll('.stop').forEach(n=>n.classList.add('arrived'));

  /* ---------- reveal-on-scroll ---------- */
  const revealers = $$('[data-reveal]');
  const showAll = () => revealers.forEach(r=>r.classList.add('in'));
  if (reduce || !('IntersectionObserver' in window)) showAll();
  else {
    const io = new IntersectionObserver(es=>es.forEach(e=>{ if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.25 });
    revealers.forEach(r=>io.observe(r));
  }

  /* ---------- course progress: which stops are done, kept in this browser ---------- */
  const PAGES = [['sample-kit.html','Sample kit'],['agent-or-not.html','Agent or not'],['trifecta-check.html','Trifecta check'],['two-models.html','Two models'],['labs.html','Prompts and labs'],['sources.html','Sources']];
  const PAGE = +(document.body.dataset.stop || 0); // 0 on the course home, 1 to 6 on a stop
  if (!PAGE) { // links to the old one-page course still land on the right stop
    const OLD = { kit:1, sort:2, trifecta:3, models:4, prompts:5, sources:6 }, h = location.hash.slice(1);
    if (OLD[h]) { location.replace(PAGES[OLD[h] - 1][0]); return; }
  }
  const readDone = ()=>{ const d = store.get('fernway-stops-done', []); return Array.isArray(d) ? [...new Set(d.filter(n=>Number.isInteger(n) && n >= 1 && n <= 6))].sort((a,b)=>a-b) : []; };
  let doneStops = readDone();
  const canSave = (()=>{ try { localStorage.setItem('fernway-test', '1'); localStorage.removeItem('fernway-test'); return true; } catch(e){ return false; } })();
  const saveDone = () => { doneStops = [...new Set(doneStops)].sort((a,b)=>a-b); store.set('fernway-stops-done', doneStops); };
  const nextStop = () => { for (let i = 1; i <= 6; i++) if (!doneStops.includes(i)) return i; return 0; };
  const onProgress = [];
  function paintProgress(first){
    $$('.cb-steps a').forEach(a=>{ const d = doneStops.includes(+a.dataset.step); a.classList.toggle('done', d); const st = $('.st', a); if (st) st.textContent = d ? ', done' : ''; });
    const c = $('#stopCount'), t = doneStops.length + ' of 6 done';
    if (c) { if (first) c.textContent = t; else FW.odo(c, t); }
    if (window.fwPaintContinue) fwPaintContinue(doneStops);
    onProgress.forEach(f=>f(first));
  }
  const setDone = (n, on)=>{ doneStops = doneStops.filter(x=>x !== n); if (on) doneStops.push(n); saveDone(); paintProgress(false); };

  /* the course home: progress line and the button that picks up where you left off */
  const cont = $('#continueBtn');
  if (cont) onProgress.push(()=>{
    const n = nextStop(), k = doneStops.length;
    if (!k) { cont.href = PAGES[0][0]; cont.textContent = 'Start with stop 1'; }
    else if (n) { cont.href = PAGES[n-1][0]; cont.textContent = 'Continue with stop ' + n + ': ' + PAGES[n-1][1]; }
    else { cont.href = 'toolkit.html'; cont.textContent = 'Open the free toolkit'; }
    $$('#courseProg .cp-bar i').forEach((i,x)=>i.classList.toggle('done', doneStops.includes(x+1)));
    $('#courseProg .cp-t').innerHTML = k === 6 ? '<b>All six stops done.</b> The free toolkit has more to try.' : '<b>' + k + ' of 6 stops done.</b> ' + (canSave ? 'Your progress is saved in this browser.' : 'Your browser is blocking saved data, so progress won’t be kept.');
  });

  /* the stop cards on the home page: what's done, what's next */
  const sCards = $$('.scards:not(.lab-cards) .scard');
  if (sCards.length) onProgress.push(()=>{
    const n = nextStop(), k = doneStops.length;
    sCards.forEach(c=>{
      const i = +c.dataset.stop, d = doneStops.includes(i), st = $('.tag.st', c);
      c.classList.toggle('done', d);
      st.hidden = !(d || i === n); st.textContent = d ? 'Done' : 'Up next'; st.classList.toggle('next', !d);
      $('.card-btn', c).textContent = d ? 'Review stop ' + i : (i === n ? (k ? 'Continue with stop ' + i : 'Start with stop ' + i) : 'Open stop ' + i);
    });
  });

  /* the end of each stop: mark it done and go on */
  const markBtn = $('#markDone'), doneNote = $('#doneNote');
  if (markBtn && PAGE) {
    const next = PAGE < 6 ? PAGES[PAGE] : null;
    onProgress.push(()=>{
      const d = doneStops.includes(PAGE);
      $('.mdl', markBtn).textContent = d ? (next ? 'Go to stop ' + (PAGE+1) : 'Back to the course home') : (next ? 'Mark done and go to stop ' + (PAGE+1) : 'Mark done and finish the course');
      doneNote.textContent = '';
      if (d) {
        doneNote.append(el('b',{html: FW.checkIcon('ic') + 'You finished this stop.'}));
        const undo = el('button',{type:'button', class:'linkbtn', text:'Mark as not done'});
        undo.addEventListener('click', ()=>{ setDone(PAGE, false); markBtn.focus(); FW.toast('Stop ' + PAGE + ' marked not done', { sub: doneStops.length + ' of 6 stops done' }); });
        doneNote.append(undo);
      } else doneNote.textContent = next ? 'Next is stop ' + (PAGE+1) + ': ' + next[1] + '.' : 'This is the last stop.';
      if (!canSave) doneNote.textContent = 'Your browser is blocking saved data, so ticks won’t carry over to other pages.';
    });
    markBtn.addEventListener('click', ()=>{
      if (!doneStops.includes(PAGE)) { setDone(PAGE, true); try { sessionStorage.setItem('fernway-flash', String(PAGE)); } catch(e){} }
      location.href = next ? next[0] : 'index.html';
    });
  }
  // a stop you just marked done says so on the page you land on, with an undo
  try {
    const f = +sessionStorage.getItem('fernway-flash'); sessionStorage.removeItem('fernway-flash');
    if (f >= 1 && f <= 6 && doneStops.includes(f)) setTimeout(()=>FW.toast(doneStops.length === 6 ? 'Course finished' : 'Stop ' + f + ' marked done', { sub: doneStops.length + ' of 6 stops done', action: { label: 'Undo', run(){ setDone(f, false); } } }), 350);
  } catch(e){}

  /* ---------- course map: a walker follows the trail to your next stop ---------- */
  const mapWrap = $('.map-wrap');
  if (mapWrap) {
    const XS = [.06,.236,.412,.588,.764,.94], mapItems = $$('.path-stops li');
    const pathSvg = $('.path-svg'), ahead = $('.path-svg .ahead'), walked = $('.path-svg .walked'), walker = $('#walker');
    let total = 0, stopLen = [], walkLen = 0, mapOn = false, walkId = 0;
    const target = () => { const n = nextStop(); return n ? n - 1 : 5; };
    function buildTrail(){ // the trail is rebuilt in real pixels so dashes and the walker stay true at any width
      const W = pathSvg.clientWidth; total = 0; if (!W) return;
      pathSvg.setAttribute('viewBox', `0 0 ${W} 180`);
      const xs = XS.map(f=>f*W); let d = `M${xs[0]} 90`;
      for (let i = 1; i < xs.length; i++) { const x0 = xs[i-1], x1 = xs[i], dx = x1 - x0, yc = i % 2 ? 30 : 150; d += ` C ${x0+dx/3} ${yc}, ${x1-dx/3} ${yc}, ${x1} 90`; }
      d += ` S ${xs[5] + (W - xs[5]) * .7} 120, ${W} 100`;
      ahead.setAttribute('d', d); walked.setAttribute('d', d);
      total = walked.getTotalLength();
      stopLen = xs.map(x=>{ let lo = 0, hi = total; for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (walked.getPointAtLength(mid).x < x) lo = mid; else hi = mid; } return hi; });
      walked.style.strokeDasharray = `${total} ${total}`;
      setWalk(mapOn ? stopLen[target()] : 0, false);
    }
    function setWalk(len, pop){
      walkLen = len;
      if (!total) return;
      mapItems.forEach((li,i)=>{ if (pop && !reduce && doneStops.includes(i+1) && stopLen[i] <= len + 1 && !li._popped) { li._popped = true; replay(li, 'pop'); } });
      walked.style.strokeDashoffset = String(total - len);
      const pt = walked.getPointAtLength(len); walker.style.transform = `translate(${pt.x}px, ${pt.y}px)`;
    }
    function walkTo(i, ms){
      if (!total || reduce) { setWalk(total ? stopLen[i] : 0, false); return; }
      const id = ++walkId, from = walkLen, to = stopLen[i];
      walker.classList.add('on');
      tween(from, to, ms || Math.min(1400, 380 + Math.abs(to - from) * 1.1), v=>{ if (id !== walkId) return; setWalk(v, true); if (v === to) { walker.classList.remove('on'); replay(mapItems[i], 'pop'); } });
    }
    onProgress.push(()=>{
      const all = !nextStop();
      mapItems.forEach((li,i)=>{
        const d = doneStops.includes(i+1); li.classList.toggle('reached', d); li.classList.toggle('cur', !all && i === target());
        const sm = $('.lbl small', li); sm.textContent = d ? 'Done' : sm.dataset.min; sm.classList.toggle('st', d);
      });
      if (mapOn && total) setWalk(stopLen[target()], false);
    });
    addEventListener('resize', buildTrail);
    buildTrail();
    // When the map comes into view, the trail draws itself and the walker follows it to your next stop.
    const showTrail = ()=>{
      if (mapOn) return; mapOn = true; mapWrap.classList.add('drawn');
      if (reduce) return setWalk(total ? stopLen[target()] : 0, false);
      setTimeout(()=>walkTo(target(), 1300), 1500);
    };
    if (reduce || !('IntersectionObserver' in window)) showTrail();
    else { const to = new IntersectionObserver(es=>{ if (es.some(e=>e.isIntersecting)) { to.disconnect(); showTrail(); } }, { threshold: 0.5 }); to.observe(mapWrap); }
  }
  paintProgress(true);
  // Coming back with the Back button, or finishing a stop in another tab, shows the latest progress.
  const refresh = ()=>{ const now = readDone(); if (now.join() !== doneStops.join()) { doneStops = now; paintProgress(false); } };
  addEventListener('pageshow', e=>{ if (e.persisted) refresh(); });
  addEventListener('storage', e=>{ if (e.key === 'fernway-stops-done') refresh(); });

  /* ---------- hero: one sequence on load. The question types in, the file is read, the answer arrives ---------- */
  if ($('#assist')) {
  const assist = $('#assist'), asQ = $('#asQ'), asA = $('#asA'), replayBtn = $('#replay'), qBubble = asQ.parentElement;
  const qText = asQ.textContent;
  asQ.setAttribute('aria-hidden','true'); qBubble.prepend(el('span',{class:'sr-only',text:qText}));
  asA.innerHTML = asA.textContent.split(' ').map(w=>'<span class="w">' + w + '</span>').join(' ');
  const heroParts = $$('[data-s]', assist), heroRows = $$('.as-t tr', assist), heroWords = $$('.w', asA), timers = [];
  const at = (ms, fn)=>timers.push(setTimeout(fn, ms));
  function playHero(){
    timers.forEach(clearTimeout); timers.length = 0; replayBtn.hidden = true;
    [...heroParts, ...heroRows, ...heroWords].forEach(n=>n.classList.remove('on'));
    asQ.textContent = '';
    let t = 350;
    at(t, ()=>{ heroParts[0].classList.add('on'); qBubble.classList.add('typing'); });
    t += 300; [...qText].forEach((ch,i)=>at(t + i * 26, ()=>{ asQ.textContent += ch; }));
    t += qText.length * 26 + 250;
    at(t, ()=>{ qBubble.classList.remove('typing'); heroParts[1].classList.add('on'); });
    t += 1250;
    at(t, ()=>heroParts[2].classList.add('on'));
    heroWords.forEach((w,i)=>at(t + 150 + i * 45, ()=>w.classList.add('on')));
    t += 150 + heroWords.length * 45 + 200;
    heroRows.forEach((r,i)=>at(t + i * 200, ()=>r.classList.add('on')));
    t += heroRows.length * 200 + 450;
    at(t, ()=>heroParts[3].classList.add('on'));
    at(t + 700, ()=>{ replayBtn.hidden = false; });
  }
  replayBtn.addEventListener('click', playHero);
  if (reduce) [...heroParts, ...heroRows, ...heroWords].forEach(n=>n.classList.add('on'));
  else {
    requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.add('loaded')));
    const ho = new IntersectionObserver(es=>{ if (es.some(e=>e.isIntersecting)) { ho.disconnect(); playHero(); } }, { threshold: 0.35 });
    ho.observe(assist);
  }
  }

  /* ---------- 60-second intro: plays when opened, pauses when closed ---------- */
  if ($('#intro')) {
  const dlg = $('#intro'), introVideo = $('#introVideo'), introStart = $('#introStart');
  $('#introBtn').addEventListener('click', ()=>{
    introStart.classList.remove('ready'); dlg.showModal();
    try { introVideo.currentTime = 0; } catch(e){}
    if (!reduce) { const p = introVideo.play(); if (p && p.catch) p.catch(()=>{}); }
  });
  introVideo.addEventListener('ended', ()=>{ introStart.classList.add('ready'); introStart.focus(); });
  $('#introClose').addEventListener('click', ()=>dlg.close());
  dlg.addEventListener('close', ()=>introVideo.pause());
  dlg.addEventListener('click', ev=>{ if (ev.target === dlg) dlg.close(); });
  introStart.addEventListener('click', ()=>{ dlg.close(); location.href = PAGES[0][0]; });
  }

  /* ---------- section videos: show the player only when the file exists ---------- */
  // videos/manifest.json lists the section numbers that have a video, so missing files never 404.
  const soon = slot=>{ slot.classList.add('empty'); slot.innerHTML = '<div class="soon" role="note"><strong>Video coming soon</strong><span>The steps on this page cover the same ground.</span></div>'; };
  fetch('videos/manifest.json').then(r=>r.ok ? r.json() : []).catch(()=>[]).then(list=>{
    // Queried here, after the labs below have rendered their slots.
    document.querySelectorAll('.vslot').forEach(slot=>{
      const n = slot.dataset.video;
      if (!Array.isArray(list) || !list.includes(n)) return soon(slot);
      const name = (slot.dataset.title || slot.closest('section')?.querySelector('h2')?.textContent || 'Section') + ' video';
      slot.innerHTML = `<video controls preload="metadata" poster="videos/section-${n}.jpg" aria-label="${name.replace(/"/g,'&quot;')}"><source src="videos/section-${n}.mp4" type="video/mp4"><track kind="captions" src="videos/section-${n}.vtt" srclang="en" label="English"></video>`;
      slot.classList.add('ready');
    });
  });

  /* ---------- stop 1: kit cards unpack from a folder ---------- */
  if ($('#files')) {
  // Icon colors are fixed (not themed) so the small type label always passes contrast.
  const KIND = { DOCX:['#2f5eb0','#fff'], ZIP:['#6447b3','#fff'], CSV:['#226b46','#fff'], NSF:['#e3a23b','#2b1c03'], XLSX:['#1d6d76','#fff'], MD:['#52615a','#fff'] };
  const FILES = [
    ["kit/AI_Use_Policy_Starter.docx","AI use policy starter","Fill-in template for your board","DOCX"],
    ["kit/Fernway_HumanityAI_Draft_Proposal.docx","Draft grant proposal","Five pages with planted problems, for lab 2","DOCX"],
    ["kit/grant-editor.zip","grant-editor instructions","A reusable instructions example, for lab 3","ZIP"],
    ["kit/fernway_donors_export_2026-11-03.csv","Donor list","322 donors, for lab 4","CSV"],
    ["kit/fernway_gifts_export_2026-11-03.csv","Gift export","1,987 gifts, for labs 4 and 6","CSV"],
    ["kit/nsf_science_of_science_awards.csv","NSF award data","674 real public awards, for lab 5","NSF"],
    ["kit/sosdci_linkedin_analytics_SYNTHETIC_2026-01-01_2026-10-31.xlsx","LinkedIn analytics","Made-up posts, January to October 2026, for lab 5","XLSX"],
    ["kit/README.md","Kit README","What each column means, and the data caveats","MD"]
  ];
  const grid = $('#files');
  FILES.forEach(([path,name,meta,kind],i)=>{
    const file = path.split('/').pop(), [bg,fg] = KIND[kind], ext = kind === 'NSF' ? 'CSV' : kind;
    const a = el('a',{href:path, download:file},
      el('span',{class:'ficon', style:'--c:'+bg+';color:'+fg, 'aria-hidden':'true'}, el('b',{text:ext})),
      el('span',{class:'fname'}, el('span',{class:'sr-only',text:'Download '}), document.createTextNode(name)),
      el('span',{class:'fmeta'}, document.createTextNode(meta), el('span',{class:'sr-only',text:' (' + file + ')'})));
    grid.append(el('li',{class:'fcard', style:'--i:'+i}, a));
  });
  const unpack = $('#unpack');
  function aimAtFolder(){ // each card starts at the folder in the middle, then flies to its place
    if (unpack.classList.contains('in')) return;
    const box = unpack.getBoundingClientRect(), cx = box.left + box.width/2, cy = box.top + box.height/2;
    $$('.fcard', unpack).forEach(c=>{ c.style.transform = 'none'; const r = c.getBoundingClientRect(); c.style.transform = ''; c.style.setProperty('--dx', (cx - r.left - r.width/2) + 'px'); c.style.setProperty('--dy', (cy - r.top - r.height/2) + 'px'); });
  }
  aimAtFolder(); addEventListener('resize', aimAtFolder);

  /* whole-kit download with real progress; falls back to the plain link */
  const zipBtn = $('#zipBtn'), zl = $('.zl', zipBtn), zipStatus = $('#zipStatus');
  let busy = false;
  zipBtn.addEventListener('click', async ev=>{
    if (!window.fetch || !window.ReadableStream || !URL.createObjectURL) return;
    ev.preventDefault(); if (busy) return; busy = true;
    const setP = p => { zipBtn.style.setProperty('--p', p); zl.textContent = 'Downloading… ' + p + '%'; };
    try {
      const res = await fetch(zipBtn.getAttribute('href')); if (!res.ok || !res.body) throw 0;
      const total = +res.headers.get('content-length') || 665594, reader = res.body.getReader(), parts = []; let got = 0; setP(0);
      for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; setP(Math.min(100, Math.round(got / total * 100))); }
      const url = URL.createObjectURL(new Blob(parts, { type: 'application/zip' }));
      const a = el('a',{href:url, download:zipBtn.getAttribute('download')}); document.body.append(a); a.click(); a.remove();
      FW.toast('Sample kit downloaded', { sub: 'Unzip it, then start with the first lab.' });
      setTimeout(()=>URL.revokeObjectURL(url), 4000);
      zl.textContent = 'Downloaded'; zipStatus.textContent = 'The kit ZIP has downloaded.';
      setTimeout(()=>{ zl.textContent = 'Download the whole kit'; zipBtn.style.setProperty('--p', 0); busy = false; }, 2600);
    } catch(e) { busy = false; zl.textContent = 'Download the whole kit'; zipBtn.style.setProperty('--p', 0); location.href = zipBtn.getAttribute('href'); }
  });
  }

  /* ---------- stop 2: drag tasks into buckets ---------- */
  if ($('#pool')) {
  const TASKS = [
    ["Send a receipt within a minute of every online gift","Fixed automation","Your payment tool or CRM already does this reliably, instantly and for almost nothing. No judgment needed."],
    ["Find ten foundations that fund work like ours and explain why","Agent","Open-ended research with a funder database like Candid, Instrumentl or NorthStar. Then a person checks the shortlist."],
    ["Decide whether a family qualifies for emergency rent help","Person","Eligibility decisions belong to people with clear written rules. AI can help draft the rules, never make the call."],
    ["Summarize this week’s newsletters for mentions of our work","Agent","A classic recurring task: reading messy text and judging relevance. Low risk if it only drafts a summary for you."],
    ["Add up monthly program attendance across five sites","Fixed automation","A formula or a short script gives the same right answer every time. Ask an agent to write it once."],
    ["Reply to a donor whose spouse just passed away","Person","Grief communication needs a human voice. AI can help with logistics, not the message."]
  ];
  const NAMES = { 'Agent':'AI agent', 'Fixed automation':'Fixed automation', 'Person':'A person' };
  const pool = $('#pool'), buckets = $$('.bucket'), sortStatus = $('#sortStatus'), sortBox = $('#sort');
  let selected = null;
  function makeTask([q,ans,why], i){
    const li = el('li',{class:'task'}); li.dataset.ans = ans; li.dataset.why = why;
    const b = el('button',{type:'button',class:'task-b','aria-pressed':'false'}, el('span',{class:'txt',text:q}), el('span',{class:'res','aria-hidden':'true'}));
    const sr = el('span',{class:'sr-only'}); b.append(sr);
    const p = el('p',{class:'why'}); p.hidden = true;
    li.append(b, p);
    b.addEventListener('click', ()=>{ if (li._dragged) { li._dragged = false; return; } select(selected === li ? null : li); if (li.dataset.placed) p.hidden = selected !== li; });
    b.addEventListener('pointerdown', ev=>startDrag(ev, li));
    return li;
  }
  function select(li){
    if (selected) selected.querySelector('.task-b').setAttribute('aria-pressed','false');
    $$('.task .why').forEach(w=>{ if (!li || w !== li.querySelector('.why')) w.hidden = true; });
    selected = li; sortBox.classList.toggle('sorting', !!li);
    if (li) li.querySelector('.task-b').setAttribute('aria-pressed','true');
  }
  function flip(change, fromRect){ // every task card glides from where it was to where it ends up
    const items = $$('#sort .task'), before = new Map(items.map(n=>[n, n.getBoundingClientRect()]));
    change();
    if (reduce) return;
    items.forEach(n=>{
      const lifted = fromRect && n === fromRect.li;
      const a = lifted ? fromRect.r : before.get(n), b = n.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top; if (!dx && !dy && !lifted) return;
      if (lifted && fromRect.tilt != null) { // set down from the lifted pose: scale and tilt settle with the move
        n.style.transformOrigin = fromRect.ox + 'px ' + fromRect.oy + 'px';
        const an = n.animate([{ transform: `translate(${dx}px, ${dy}px) scale(1.045) rotate(${fromRect.tilt}deg)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
        an.onfinish = ()=>{ n.style.transformOrigin = ''; };
        $('.task-b', n).animate([{ boxShadow: '0 2px 6px rgb(20 32 25 / 10%), 0 22px 48px rgb(20 32 25 / 22%)' }, { boxShadow: '0 0 0 transparent' }], { duration: 480, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
        return;
      }
      n.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.22,.7,.2,1)' });
    });
  }
  function counts(){ buckets.forEach(bk=>{ const n = $$('.task', bk).length; $('.cnt', bk).textContent = n ? n + (n > 1 ? ' tasks' : ' task') : ''; }); }
  function place(li, bucket, from){
    const b = bucket.dataset.b, ok = b === li.dataset.ans;
    li.dataset.placed = b; li.classList.remove('ok','diff','landed'); li.classList.add(ok ? 'ok' : 'diff');
    $('.res', li).innerHTML = ok ? FW.checkIcon('ic') : icon('differ');
    $('.sr-only', li).textContent = ok ? ' (matches our suggestion)' : ' (our suggestion differs)';
    const p = $('.why', li); p.innerHTML = ''; p.append(el('b',{text:(ok ? 'We agree. ' : 'We’d say ' + NAMES[li.dataset.ans].toLowerCase() + '. ')}), document.createTextNode(li.dataset.why));
    flip(()=>$('.bucket-list', bucket).append(li), from);
    li.classList.add('landed'); counts();
    if (!reduce) { bucket.classList.add('got'); clearTimeout(bucket._got); bucket._got = setTimeout(()=>bucket.classList.remove('got'), 700); }
    select(null); status(); $('.task-b', li).focus({ preventScroll: true });
  }
  let sortedAll = false;
  function status(){
    const placed = $$('.task[data-placed]').length, ok = $$('.task.ok').length;
    if (!sortStatus._b) { sortStatus.textContent = ''; sortStatus._b = el('b'); sortStatus._t = el('span'); sortStatus.append(sortStatus._b, sortStatus._t); }
    FW.odo(sortStatus._b, `${placed} of 6 sorted`);
    sortStatus._t.textContent = placed < 6 ? (placed ? '. Tap a sorted card to see why.' : '.')
      : `. You matched ${ok} of our 6 suggestions. Reasonable people disagree on some of these, so tap any card to see why.`;
    if (placed === 6 && !sortedAll) FW.toast('All six sorted', { sub: `You matched ${ok} of our 6 suggestions.` });
    sortedAll = placed === 6;
  }
  buckets.forEach(bk=>$('.bucket-h', bk).addEventListener('click', ()=>{ if (selected) place(selected, bk); }));
  buckets.forEach(bk=>bk.addEventListener('click', ev=>{ if (selected && !ev.target.closest('.task') && !ev.target.closest('.bucket-h')) place(selected, bk); }));
  // pointer drag: the card lifts, tilts with your speed, and settles where you drop it (or glides home)
  let drag = null;
  function startDrag(ev, li){
    if (ev.button !== 0) return;
    const btn = $('.task-b', li), r = btn.getBoundingClientRect();
    drag = { li, btn, sx: ev.clientX, sy: ev.clientY, ox: ev.clientX - r.left, oy: ev.clientY - r.top, w: r.width, ghost: null, over: null, id: ev.pointerId, touch: ev.pointerType !== 'mouse', hist: [] };
    if (drag.touch) { const d = drag; d.hold = setTimeout(()=>{ if (drag === d && !d.ghost) { lift(d.sx, d.sy); FW.vibe(10); } }, 320); }
  }
  function lift(x, y){
    const d = drag, g = el('div',{class:'lift-ghost','aria-hidden':'true'}), c = d.btn.cloneNode(true);
    g.append(c); g.style.setProperty('--w', d.w + 'px'); g.style.setProperty('--ox', d.ox + 'px'); g.style.setProperty('--oy', d.oy + 'px');
    document.body.append(g); d.ghost = g; d.li.classList.add('dragging'); select(null);
    moveTo(x, y);
    requestAnimationFrame(()=>g.classList.add('up'));
  }
  function moveTo(x, y, t){
    const d = drag; d.x = x; d.y = y;
    d.ghost.style.transform = `translate3d(${x - d.ox}px, ${y - d.oy}px, 0)`;
    if (t != null) {
      d.hist.push([x, t]); if (d.hist.length > 6) d.hist.shift();
      const a = d.hist[0], b = d.hist[d.hist.length - 1], vx = (b[0] - a[0]) / Math.max(16, b[1] - a[1]);
      d.ghost.style.setProperty('--tilt', FW.clamp(vx * 5, -7, 7).toFixed(2) + 'deg');
      clearTimeout(d.still); d.still = setTimeout(()=>{ if (drag === d) d.ghost.style.setProperty('--tilt', '0deg'); }, 90);
    }
    const over = document.elementFromPoint(x, y)?.closest('.bucket') || null;
    // near the top or bottom edge the page scrolls, so every box can be reached
    d.edge = y > innerHeight - 72 ? 1 : (y < 120 ? -1 : 0);
    if (d.edge && !d.raf) { const tick = ()=>{ if (drag !== d || !d.edge) { d.raf = 0; return; } scrollBy(0, d.edge * 10); moveTo(d.x, d.y); d.raf = requestAnimationFrame(tick); }; d.raf = requestAnimationFrame(tick); }
    if (over !== d.over) { d.over?.classList.remove('over'); over?.classList.add('over'); d.over = over; }
  }
  addEventListener('pointermove', ev=>{
    if (!drag || ev.pointerId !== drag.id) return;
    if (!drag.ghost) {
      const dist = Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy);
      if (drag.touch) { if (dist > 8) { clearTimeout(drag.hold); drag = null; } return; } // on touch, moving first means scrolling
      if (dist < 6) return;
      lift(ev.clientX, ev.clientY);
    }
    ev.preventDefault();
    moveTo(ev.clientX, ev.clientY, ev.timeStamp);
  });
  // once a card is lifted by touch, the page must not scroll under the finger
  addEventListener('touchmove', e=>{ if (drag && drag.ghost) e.preventDefault(); }, { passive: false });
  sortBox.addEventListener('contextmenu', e=>{ if (e.target.closest('.task-b')) e.preventDefault(); });
  const endDrag = ev=>{
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag; drag = null; clearTimeout(d.hold); clearTimeout(d.still);
    if (!d.ghost) return;
    d.li._dragged = true; setTimeout(()=>{ d.li._dragged = false; }, 0);
    d.over?.classList.remove('over');
    const g = d.ghost, tilt = parseFloat(g.style.getPropertyValue('--tilt')) || 0;
    if (d.over && ev.type === 'pointerup') {
      g.remove(); d.li.classList.remove('dragging');
      place(d.li, d.over, { li: d.li, r: { left: d.x - d.ox, top: d.y - d.oy }, tilt, ox: d.ox, oy: d.oy });
    } else { // nowhere to drop it: it glides back home
      const home = d.btn.getBoundingClientRect();
      g.classList.remove('up'); g.classList.add('back');
      g.style.transform = `translate3d(${home.left}px, ${home.top}px, 0)`;
      const done = ()=>{ g.remove(); d.li.classList.remove('dragging'); };
      if (reduce) done(); else setTimeout(done, 390);
    }
  };
  addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
  function resetSort(){ select(null); pool.textContent = ''; $$('.bucket-list').forEach(l=>l.textContent = ''); TASKS.forEach((t,i)=>pool.append(makeTask(t,i))); status(); counts(); }
  $('#sortReset').addEventListener('click', resetSort); resetSort();
  }

  /* ---------- stop 3: trifecta switches and moving circles ---------- */
  if ($('#venn')) {
  const venn = $('#venn'), verdict = $('#verdict');
  const state = { data:true, untrusted:false, out:false, approve:false };
  function scoreTri(){
    $$('#switches .sw').forEach(s=>s.setAttribute('aria-checked', String(state[s.dataset.leg])));
    ['data','untrusted','out'].forEach(k=>$('.c-'+k, venn).classList.toggle('off', !state[k]));
    const legs = ['data','untrusted','out'].filter(k=>state[k]).length;
    $('.c-out', venn).classList.toggle('guarded', state.approve && state.out);
    $('#badge').classList.toggle('on', state.approve);
    const danger = legs === 3 && !state.approve, wasDanger = venn.classList.contains('danger');
    venn.classList.toggle('danger', danger); venn.classList.toggle('gated', legs === 3 && state.approve);
    if (danger && !wasDanger) replay(venn, 'flash');
    const say = (cls, ic, head, more)=>{ verdict.className = 'verdict ' + cls; verdict.innerHTML = '<span class="vh">' + (ic ? icon(ic) : '') + head + '</span><small>' + more + '</small>'; replay(verdict, 'swap'); };
    if (danger) say('warn', 'alert', 'All three are on, so hidden instructions could leak your data', 'A hidden instruction in an email or web page could make this agent send your data out. Turn one off, or switch on the fix.');
    else if (legs === 3) say('ok', 'shield', 'Safer: a person approves anything sent out', 'Breaking the third leg stops hidden instructions from sending data out on their own.');
    else if (legs === 2) say('', '', 'Two of three. This follows the rule of two', 'Keep a person approving anything that adds the third.');
    else say('', '', 'Lower risk', 'Still use a dedicated folder and the fewest tools the job needs.');
  }
  $$('#switches .sw').forEach(s=>s.addEventListener('click', ()=>{ state[s.dataset.leg] = !state[s.dataset.leg]; scoreTri(); }));
  scoreTri();
  }

  /* ---------- stop 4: model comparison (A = large model, B = small model) ---------- */
  if ($('#compare')) {
  const SRC = {A:'demo/large-model.html', B:'demo/small-model.html'};
  async function loadStage(k){
    const stage = $('#stage'+k); if (stage.querySelector('iframe') || stage.dataset.loading) return;
    const b = $('[data-play]', stage); stage.dataset.loading = '1'; if (b) { b.disabled = true; b.textContent = 'Loading…'; }
    try { const html = await (await fetch(SRC[k])).text(); const f = el('iframe',{title:'Version '+k+' animation',sandbox:'allow-scripts'}); f.srcdoc = html; stage.textContent=''; stage.append(f); }
    catch(e){ delete stage.dataset.loading; if (b) { b.disabled=false; b.textContent='Couldn’t load. Try again'; } }
  }
  document.querySelectorAll('[data-play]').forEach(b=>b.addEventListener('click', ()=>loadStage(b.getAttribute('data-play'))));
  if (!reduce && 'IntersectionObserver' in window) { // both demos start on their own once the stop is on screen
    const mo = new IntersectionObserver(es=>{ if (es.some(e=>e.isIntersecting)) { mo.disconnect(); loadStage('A'); loadStage('B'); } }, { threshold: 0.4 });
    mo.observe($('#compare'));
  }
  function revealModels(guess){
    $('#labA').textContent = 'Version A · a large model at high effort'; $('#labB').textContent = 'Version B · a small, fast model at low effort';
    $('#compare .ver').classList.add('big');
    const res = $('#guessResult');
    if (guess) { res.className = 'result ' + (guess === 'A' ? 'good' : 'miss'); res.textContent = guess === 'A' ? 'Correct. More effort shows in smoother motion and a real explanation.' : 'Not this time. Version A came from the large model: watch for the smoother motion and the fuller explanation.'; }
    else { res.className = 'result'; res.textContent = 'Version A came from the large model.'; }
    replay(res, 'swap');
    const r = $('#modelReveal'); r.hidden = false;
    r.textContent = 'The small model took about 2 minutes and wrote a 12 KB file. The large model took about 8 minutes and wrote a 31 KB file with a quantitative chart. Large models also cost more per token. Both are usable; the question is whether the extra quality is worth it for your task.';
  }
  $$('[data-guess]').forEach(b=>b.addEventListener('click', ()=>{ $$('[data-guess]').forEach(x=>x.setAttribute('aria-pressed', String(x===b))); revealModels(b.dataset.guess); }));
  $('#revealModels').addEventListener('click', ()=>revealModels(null));
  }

  /* ---------- stop 5: an overview of the labs, then one short page per lab ---------- */
  const labsBox = $('#labs'), labPage = $('#lab');
  if (labsBox || labPage) {
  const LABS = [
    {t:'Start · Your AI use policy', steps:['Attach AI_Use_Policy_Starter.docx to a chat with your assistant.','Paste the prompt and answer one question at a time.','Ask for the finished policy as a Word file.'], prompts:[
      ['Interview prompt','Interview me, one question at a time, to complete this AI use policy for my nonprofit. Ask about our mission, the data we handle, the tools staff already use, and where AI should never be used. Include when and how we tell donors and the people we serve that AI helped, our rules for AI-made images of real people, and how staff confirm any urgent payment request by phone. Then fill in every section in plain language, keep it under four pages, and list the decisions I still need to make with my board.'],
      ['Follow-up','What are the three weakest parts of this policy, and what would a skeptical board member ask about each?']]},
    {t:'Lab 1 · Find funders with connected tools', steps:['Start without connected tools: paste in funder pages you find yourself.','If your assistant supports connected tools, check each one against “Before you connect a tool” in stop 3. Then you can add Candid (sign-in) or, with no Candid account, Kindora or Granted (no sign-in).','Optional: add NorthStar as a custom MCP server, URL https://www.northstartoolkit.com/api/mcp, no sign-in. Run the same check first.','Check two results yourself on the funder’s own website.'], prompts:[
      ['Funder search','Using Candid, find 10 U.S. foundations that have funded community-led work on technology in K-12 education in the last three years. Read the attached proposal first. For each funder give location, typical grant size, one recent relevant grant, and why it fits. Put it in a table, cite where each fact came from, and mark anything you could not verify.'],
      ['990 follow-up (NorthStar)','Using NorthStar, pull the most recent 990-PF for [foundation name] and list its ten largest grants, with recipient, amount, purpose and year.']]},
    {t:'Lab 2 · Make a draft funder-ready', steps:['Attach Fernway_HumanityAI_Draft_Proposal.docx (or your own draft and the call’s guidelines).','Run the four prompts in order.','Compare what your assistant found with what you found.'], prompts:[
      ['1 · Reviewer','Act as a reviewer for the Humanity AI “Communities Leading on AI” open call (https://humanityai.ai/open-call/). Score this draft 0 to 3 on each of the five published criteria and quote the sentences that drive each score.'],
      ['2 · Compliance','Count the words in each narrative answer with code, not by estimating, and compare each to its limit. Then check every activity against the call’s out-of-scope list.'],
      ['3 · Facts','List every factual claim and citation in this draft that would need a source. Search for each citation and mark any you cannot verify. Also check that the budget adds up and that dates and counts match across sections.'],
      ['4 · Editor','Cut Q21 to 200 words or fewer in the author’s voice, keeping the named community. Make the edits as tracked changes in the Word file so I can accept or reject each one. If you can’t edit Word files, list each change as before and after instead.']]},
    {t:'Lab 3 · Build reusable grant-writing instructions', steps:['Run the prompt and answer your assistant’s questions.','Save the result where your assistant keeps reusable instructions (a skill, custom GPT, Gem or project instructions).','Compare with the grant-editor example in the kit. Only use instructions you trust, and read them first.'], prompts:[
      ['Make the instructions','Help me make a reusable set of instructions called grant-editor. Interview me about our voice, the phrases we avoid, and the checks I run on every proposal. Include a script that counts words per section against limits. Package it so I can reuse it, then test it on the Fernway draft.']]},
    {t:'Lab 4 · Re-engage lapsed donors', steps:['Attach fernway_donors_export_2026-11-03.csv.','If you connect email, require approval for every send, or ask only for drafts.','Review every draft before it goes anywhere.','With your own donor file, follow “Five checks before you use real files” below this lab first.'], prompts:[
      ['1 · Clean and find','Attached is our CRM export. Today is [today’s date]. Find LYBUNT donors (gave in 2025, nothing yet in 2026) and SYBUNT donors (gave in some year from 2021 to 2024, but not in 2025 or 2026). Leave out anyone marked deceased or Do not solicit, merge likely duplicates, and list every data problem you notice. State your definitions, then give me counts by segment and the top 25 by lifetime giving.'],
      ['2 · See it','Build an interactive web page for our development team: search by name, filter by segment and engagement level, and chart donors by last gift date and lifetime giving. Show each donor’s contact restrictions clearly. Keep the page private: do not publish it or create a shareable link, because it shows donor names.'],
      ['3 · Reach out','For the ten LYBUNT donors with the highest lifetime giving and no email restrictions, write email drafts. Do not send anything. Each note thanks them for what their past gifts funded, shares one specific update, and invites them to stay involved. Under 150 words, warm, no guilt, and never use the words “lapsed” or “we miss you.” Then list the drafts for me to review.']]},
    {t:'Lab 5 · Turn program data into impact', steps:['Attach nsf_science_of_science_awards.csv, the synthetic LinkedIn export and the kit README (or your own program data and social media export).','Ask for a plan first, then build.','Check three numbers and two quotes against the files yourself, then share your page.'], prompts:[
      ['Program view','Using nsf_science_of_science_awards.csv and the LinkedIn export sosdci_linkedin_analytics_SYNTHETIC_2026-01-01_2026-10-31.xlsx, build an interactive web page a board could read in two minutes. Cover funding by year and where the money went. Then read the Project Outcomes Reports and show what grantees found, grouped by theme with a short quote and a link for each, what they built (datasets, tools, websites) and who used the work outside universities. Add how the work reached people on LinkedIn: impressions, engagement rate, follower growth and which kinds of posts did best, linked to the awards they featured. Structure it like an impact report: a short opening note, how we measure, goal-by-goal sections that each lead with a headline and a number, partners, and what’s next. State the data caveats from the README. Propose a plan and wait for my OK before building.']]},
    {t:'Lab 6 · Schedule a recurring workflow', steps:['Type the prompt in a conversation and answer your assistant’s questions. If it can run scheduled tasks, schedule it there. Otherwise run the prompt by hand each time.','Start simple. Keep sensitive data and irreversible actions out.','Review the first runs, and pause tasks you don’t use.'], prompts:[
      ['Weekly gift acknowledgments','Every Monday at 8 AM, read the newest gift export in my Fernway folder and find gifts not yet acknowledged. Draft a thank-you letter for each in our voice. For any single gift of $250 or more, say whether we provided any goods or services in return. For any payment over $75 that included goods or services, state a good-faith estimate of their value and the deductible amount. Describe non-cash gifts, such as stock, by what was given (for example, 20 shares) and never state a dollar value for them. If a gift came from a donor-advised fund, thank the donor warmly but include no tax receipt or deduction language. Save the drafts in a folder named Acknowledgments with today’s date. Do not send anything.'],
      ['Daily newsletter mentions','Every weekday at 7 AM, search my email for newsletters from the last 24 hours that mention [organization], [program names] or [partner names]. Create one draft email to me listing each mention with the newsletter name, date, a one-sentence quote and a link. If there are none, say so in one line. Do not send anything.'],
      ['Monthly board update','On the first weekday of each month, read the program trackers in my Fernway folder and last month’s board update. Draft a one-page board update as a Word file: three highlights with numbers, one risk, and next month’s priorities. Compare each number with last month and flag any change over 20%. Save it to a Board Updates folder. Do not send it.']]}
  ];
  const LAB_FILES = ['lab-start.html','lab-1.html','lab-2.html','lab-3.html','lab-4.html','lab-5.html','lab-6.html'];
  const LEN_05 = ['2:37','2:34','2:31','2:23','2:23','2:21','2:19'];
  const labName = t => t.replace(/^[^·]+· /, '');
  const labKicker = i => i ? 'Lab ' + i + ' of 6' : 'Start here';
  let done = store.get('fernway-labs-done', []);
  done = Array.isArray(done) ? [...new Set(done.filter(n=>Number.isInteger(n) && n >= 0 && n < 7))] : [];
  const saveLabs = () => store.set('fernway-labs-done', done);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function promptCard(name, text, li, pi){
    const ptext = el('p',{class:'ptext'}), fields = el('div',{class:'fields'}), blanks = {};
    text.split(/(\[[^\]]+\])/).forEach(part=>{
      const m = part.match(/^\[([^\]]+)\]$/);
      if (!m) return ptext.append(document.createTextNode(part));
      const key = m[1], span = el('span',{class:'blank',text:part}); ptext.append(span);
      if (!blanks[key]) {
        const id = `f-${li}-${pi}-${Object.keys(blanks).length}`, input = el('input',{id, type:'text', autocomplete:'off', placeholder:key});
        blanks[key] = { input, spans: [] };
        input.addEventListener('input', ()=>blanks[key].spans.forEach(s=>{ const v = input.value.trim(); s.textContent = v || '[' + key + ']'; s.classList.toggle('filled', !!v); }));
        fields.append(el('div',{class:'field'}, el('label',{for:id,text:cap(key)}), input));
      }
      blanks[key].spans.push(span);
    });
    const btn = el('button',{class:'btn primary copy',type:'button',html:icon('copy') + '<span>Copy prompt</span>'});
    const lbl = t => { btn.lastChild.textContent = t; };
    btn.addEventListener('click', ()=>{
      const out = text.replace(/\[([^\]]+)\]/g, (all,k)=>blanks[k]?.input.value.trim() || all);
      const ok = ()=>{ btn.firstChild.outerHTML = FW.checkIcon('ic'); lbl('Copied'); FW.toast('Prompt copied', { sub: 'Paste it into your AI assistant.' }); btn.classList.add('done'); setTimeout(()=>{ btn.firstChild.outerHTML = icon('copy'); lbl('Copy prompt'); btn.classList.remove('done'); },1800); };
      const fallback = ()=>{ const r=document.createRange(); r.selectNodeContents(ptext); const s=getSelection(); s.removeAllRanges(); s.addRange(r); lbl('Selected, press Ctrl+C or Cmd+C'); setTimeout(()=>lbl('Copy prompt'),2600); };
      try { navigator.clipboard.writeText(out).then(ok, fallback); } catch(e){ fallback(); }
    });
    const card = el('div',{class:'pcard'}, el('h3',{text:name.replace(/^(\d) · (.*)$/, (m,n,t)=>'Prompt ' + n + ': ' + t.toLowerCase())}), ptext);
    if (fields.childElementCount) card.append(fields);
    card.append(el('div',{class:'pfoot'}, btn));
    return card;
  }

  if (labsBox) { // the overview: one card per lab, with what's done
    const ring = ()=>{
      const n = done.length, c = 138.2;
      $('#ringFg').setAttribute('stroke-dashoffset', String(c - c * n / LABS.length));
      FW.odo($('#ringText'), n + '/' + LABS.length);
      $('#ring').setAttribute('aria-label', n + ' of ' + LABS.length + ' labs done');
    };
    const next = LABS.findIndex((L,i)=>!done.includes(i));
    $$('.lab-card', labsBox).forEach(card=>{
      const i = +card.dataset.lab, d = done.includes(i);
      card.classList.toggle('done', d);
      const st = $('.tag.st', card);
      st.hidden = !(d || i === next); st.textContent = d ? 'Done' : 'Up next'; st.classList.toggle('next', !d);
      $('.card-btn', card).textContent = d ? 'Review this lab' : (i === next && done.length ? 'Continue here' : (i ? 'Open lab ' + i : 'Start here'));
    });
    ring();
  }

  if (labPage) { // a single lab
    const i = +labPage.dataset.lab, L = LABS[i], id = '05' + 'abcdefg'[i];
    const ol = el('ol',{class:'steps'}); L.steps.forEach(s=>ol.append(el('li',{text:s})));
    $('#labBody').append(el('div',{class:'lab-top'}, el('div',{}, el('h2',{class:'lab-h',text:'What to do'}), ol),
      el('figure',{class:'lesson'}, el('div',{class:'vslot','data-video':id,'data-title':L.t}), el('figcaption',{}, el('b',{text:'Watch the lesson'}), el('span',{class:'num',text:LEN_05[i]})))));
    $('#labBody').append(el('h2',{class:'lab-h',text: L.prompts.length > 1 ? 'The prompts, in order' : 'The prompt'}));
    L.prompts.forEach(([name,text],pi)=>$('#labBody').append(promptCard(name, text, i, pi)));
    const btn = $('#labDone'), note = $('#labNote'), last = i === LABS.length - 1;
    const paintLab = ()=>{
      const d = done.includes(i);
      $('.mdl', btn).textContent = d ? (last ? 'Back to all labs' : 'Go to lab ' + (i+1)) : (last ? 'Mark done and go back to all labs' : 'Mark done and go to lab ' + (i+1));
      note.textContent = '';
      if (d) {
        note.append(el('b',{html: FW.checkIcon('ic') + 'You finished this lab.'}));
        const undo = el('button',{type:'button', class:'linkbtn', text:'Mark as not done'});
        undo.addEventListener('click', ()=>{ done = done.filter(x=>x!==i); saveLabs(); paintLab(); btn.focus(); FW.toast('Lab marked not done', { sub: done.length + ' of 7 labs done' }); });
        note.append(undo);
      } else note.textContent = last ? 'This is the last lab.' : 'Next is lab ' + (i+1) + ': ' + labName(LABS[i+1].t) + '.';
      if (!canSave) note.textContent = 'Your browser is blocking saved data, so ticks won’t carry over to other pages.';
    };
    btn.addEventListener('click', ()=>{
      if (!done.includes(i)) { done.push(i); saveLabs(); try { sessionStorage.setItem('fernway-lab-flash', String(i)); } catch(e){} }
      location.href = last ? 'labs.html' : LAB_FILES[i+1];
    });
    paintLab();
    addEventListener('pageshow', e=>{ if (e.persisted) { const d = store.get('fernway-labs-done', []); done = Array.isArray(d) ? d.filter(n=>Number.isInteger(n)) : []; paintLab(); } });
  }
  // a lab you just marked done says so on the next page, with an undo
  try {
    const raw = sessionStorage.getItem('fernway-lab-flash'); sessionStorage.removeItem('fernway-lab-flash');
    const f = raw === null ? -1 : +raw;
    if (f >= 0 && f < 7 && done.includes(f)) setTimeout(()=>FW.toast(done.length === 7 ? 'Every lab is done' : (f ? 'Lab ' + f : 'The start lab') + ' marked done', { sub: done.length + ' of 7 labs done', action: { label: 'Undo', run(){ done = done.filter(x=>x!==f); saveLabs(); location.reload(); } } }), 350);
  } catch(e){}
  }

  /* ---------- stop 6: source cards ---------- */
  if ($('#srcCards')) {
  const GUIDES = [
    ['Fast Forward, Nonprofit AI Policy Builder (free)','https://www.ffwd.org/nonprofit-ai-policy-builder'],
    ['NTEN, AI for Nonprofits resource hub','https://www.nten.org/learn/resource-hubs/artificial-intelligence'],
    ['Candid, How to create a responsible AI use policy','https://candid.org/blogs/how-to-create-responsible-ai-use-policy-for-nonprofits/'],
    ['NIST AI Risk Management Framework','https://www.nist.gov/itl/ai-risk-management-framework'],
    ['OWASP, Top 10 for Agentic Applications (2026)','https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026'],
    ['IRS, Charitable contributions: substantiation and disclosure','https://www.irs.gov/charities-non-profits/charitable-organizations/charitable-organizations-substantiation-and-disclosure-requirements'],
    ['IRS Publication 1771, Charitable contributions','https://www.irs.gov/pub/irs-pdf/p1771.pdf'],
    ['NIH, Supporting fairness and originality in applications (NOT-OD-25-132)','https://www.grants.nih.gov/grants/guide/notice-files/NOT-OD-25-132.html'],
    ['Model Context Protocol','https://modelcontextprotocol.io/docs/getting-started/intro'],
    ['NorthStar MCP setup','https://www.northstartoolkit.com/mcp-setup'],
    ['Anthropic, Building effective agents','https://www.anthropic.com/engineering/building-effective-agents'],
    ['Anthropic, Effective context engineering for AI agents','https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents'],
    ['Humanity AI, Communities Leading on AI open call','https://humanityai.ai/open-call/'],
    ['Fundraising Effectiveness Project reports','https://publications.fepreports.org/'],
    ['Bloomerang, Re-engage lapsed donors','https://bloomerang.com/blog/strategies-to-re-engage-your-lapsed-donors'],
    ['NSF Impacts','https://www.nsf.gov/impacts'],
    ['NSF TIP 2024 Annual Impact Report','https://nsf-gov-resources.nsf.gov/files/NSF_TIP_2024_Annual_Impact_Report.pdf'],
    ['Hamel Husain, Evals FAQ','https://hamel.dev/blog/posts/evals-faq/']
  ];
  const PAPERS = [
    ['OpenAI, Why language models hallucinate','https://openai.com/index/why-language-models-hallucinate/'],
    ['Epoch AI, Capabilities Index','https://epoch.ai/benchmarks/eci'],
    ['METR, Time horizons','https://metr.org/time-horizons/'],
    ['Mercor, APEX leaderboard','https://mercor.com/apex/apex-v1-leaderboard/'],
    ['SemiAnalysis, GDPx','https://gdpx.semianalysis.com'],
    ['Harvard and BCG, Navigating the jagged technological frontier','https://aiinstitute.hbs.edu/navigating-the-jagged-technological-frontier/'],
    ['Queen and Zou, The shelf life of LLM findings','https://zou-group.github.io/llm-claims-shelf-life/'],
    ['Narayanan and Kapoor, AI as Normal Technology','https://knightcolumbia.org/content/ai-as-normal-technology'],
    ['Simon Willison, The lethal trifecta','https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/'],
    ['Anthropic, Mitigating prompt injections in browser use','https://www.anthropic.com/research/prompt-injection-defenses'],
    ['Axios, How Andy’s Pizza uses AI','https://www.axios.com/local/washington-dc/2026/05/12/andys-pizza-ai-dc-restaurants'],
    ['Jasmine Sun, Why LLMs are bad writers but good editors','https://jasmi.news/p/ai-writing'],
    ['Chicago Booth Review, Do AI detectors work well enough to trust?','https://www.chicagobooth.edu/review/do-ai-detectors-work-well-enough-trust']
  ];
  const TOOL_PAGES = [
    ['ChatGPT: how your data is used to improve model performance','https://help.openai.com/en/articles/5722486-how-your-data-is-used-to-improve-model-performance'],
    ['Gemini Apps Privacy Hub','https://support.google.com/gemini/answer/13594961'],
    ['Microsoft Copilot privacy controls','https://support.microsoft.com/en-us/microsoft-copilot/microsoft-copilot-privacy-controls'],
    ['Claude privacy: is my data used for training?','https://privacy.claude.com/en/articles/10023580-is-my-data-used-for-model-training'],
    ['Claude: Use Cowork safely','https://support.claude.com/en/articles/13364135-use-claude-cowork-safely'],
    ['Claude: Custom connectors using remote MCP','https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp']
  ];
  const GROUPS = [
    ['sourceList','Free guides','Guides and templates for each stop',GUIDES],
    ['paperList','Papers behind the course','The research and reporting each lesson relies on',PAPERS],
    ['toolList','Privacy pages','Check your assistant’s page before you add real data',TOOL_PAGES]
  ];
  const cards = $('#srcCards'), panels = $('#srcPanels'), cardBtns = [];
  GROUPS.forEach(([id,title,sub,list])=>{
    const ul = el('ul',{class:'sources', id}); list.forEach(([t,u])=>ul.append(el('li',{}, el('a',{href:u,text:t}))));
    const panel = el('div',{class:'src-panel', id:id+'Panel', role:'region', 'aria-label':title}, ul); panel.hidden = true; panels.append(panel);
    const b = el('button',{type:'button', class:'src-card', 'aria-expanded':'false', 'aria-controls':id+'Panel'}, el('b',{text:title}), el('small',{text:sub}), el('span',{class:'count',html:'<span>Show ' + list.length + ' links</span>' + icon('chevron')}));
    b.addEventListener('click', ()=>{
      const open = b.getAttribute('aria-expanded') !== 'true';
      const shrinking = !open && !reduce ? panel : null;
      cardBtns.forEach(x=>{ x.setAttribute('aria-expanded','false'); const p = document.getElementById(x.getAttribute('aria-controls')); if (p !== shrinking) p.hidden = true; const n = GROUPS[cardBtns.indexOf(x)][3].length; $('.count span', x).textContent = 'Show ' + n + ' links'; });
      if (shrinking) {
        panel.classList.add('kids-out');
        const an = FW.morph(panel, b.getBoundingClientRect(), { reverse: true, radius: 12, endRadius: 16, duration: 320 });
        an.onfinish = ()=>{ panel.hidden = true; an.cancel(); panel.classList.remove('kids-out'); };
        return;
      }
      if (open) {
        b.setAttribute('aria-expanded','true'); panel.hidden = false; $('.count span', b).textContent = 'Hide links';
        if (!reduce) { panel.classList.add('kids-out'); FW.morph(panel, b.getBoundingClientRect(), { radius: 12, endRadius: 16, duration: 440 }); setTimeout(()=>panel.classList.remove('kids-out'), 190); }
      } });
    cards.append(b); cardBtns.push(b);
  });
  }

})();
