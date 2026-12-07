(() => {
  'use strict';
  const chapters = [
    ['01','Open the kit','A worksheet or a transaction?',['Choose a source for a staff question','Join the two exports']],
    ['02','Assign the work','A pickup flag reaches a coordinator.',['Follow a pickup flag','Sort six staff requests']],
    ['03','Limit permissions','A public-page summary needs a narrow permission set.',['Test the permission combination','Trim the permissions','Minimize a donor row']],
    ['04','Compare outputs','Two sky animations and one attendance register.',['Reveal the two configurations','Repair an attendance claim']],
    ['05a','Set a policy','A contractor discloses AI use at delivery.',['Switch the writer’s role','Place the disclosure request','Write an enforceable rule']],
    ['05b','Check a funder lead','Two different searches for Caltech.',['Compare two NSF result pages','Place the historical evidence','Build a prospect note']],
    ['05c','Review a proposal','Who can change Fernway’s research protocol?',['Score a clause in context','Check the limits and scope','Trace a disputed claim','Edit Q21 to fit']],
    ['05d','Test a grant checker','Five words under a four-word limit.',['Count the answer','Change the input file','Hand off the tested rule']],
    ['05e','Review a donor letter','One constituent, two accounts of the last gift.',['Read the CRM snapshot','Match the gift','Route the draft','Build an appeal audience','Review a proposed contact']],
    ['05f','Correct a board claim','One grant, one agreement, one missing day.',['Choose the funding scope','Find the missing daily metric','Trace the board page']],
    ['05g','Rehearse a workflow','The same gift packet arrives twice.',['Route three gifts','Replay the weekly packet','Schedule a draft for review']],
    ['06','Check a source','What can a staff interview establish?',['Test an outcome claim','Leave a source note']],
    ['pilot','Apply the week','Re-run one decision with a colleague.',['Test a change in a small team']]
  ];
  const groups = [
    ['Getting started','Choose the evidence',['01','02','03','04']],
    ['At work','Work a staff case',['05a','05b','05c','05d','05e','05f','05g']],
    ['After the draft','Check and hand off',['06','pilot']]
  ];
  const byId = new Map();
  const byChapter = new Map();
  for (const [code, name, cue, titles] of chapters) {
    const chapter = {code,name,cue,items:[]};
    byChapter.set(code,chapter);
    titles.forEach((title, index) => {
      const extension = code === '05e' && index >= 3;
      const suffix = extension ? 'X'+(index-2) : String(index+1);
      const id = code === 'pilot' ? 'pilot' : code+'.'+suffix;
      const item = {id,title,chapter,extension};
      byId.set(id,item);
      chapter.items.push(item);
    });
  }
  const all = [...byId.values()];
  const root = document.getElementById('activity');
  const paneCache = new Map();
  const el = (tag, text, className) => {
    const node = document.createElement(tag);
    if (text !== undefined && text !== null) node.textContent = text;
    if (className) node.className = className;
    return node;
  };
  function link(mount, label, href, className='case-link') {
    const a = el('a',label,className);
    a.href = href;
    mount.append(a);
    return a;
  }
  function source(mount,title,rows) {
    const sheet = el('section',null,'sheet');
    sheet.append(el('h3',title));
    const list = el('dl');
    for (const [label,value] of rows) {
      const row = el('div');
      row.append(el('dt',label),el('dd',value));
      list.append(row);
    }
    sheet.append(list);
    mount.append(sheet);
    return sheet;
  }
  function answer(mount,text='') {
    const p = el('p',text,'review');
    p.setAttribute('role','status');
    mount.append(p);
    return p;
  }
  function pick(mount,prompt,options) {
    const group = el('fieldset');
    group.append(el('legend',prompt));
    const row = el('div',null,'options');
    group.append(row);
    const feedback = answer(group);
    options.forEach(([name,message,callback]) => {
      const button = el('button',name);
      button.type = 'button';
      button.setAttribute('aria-pressed','false');
      button.addEventListener('click',() => {
        for (const sibling of row.children) sibling.setAttribute('aria-pressed',String(sibling===button));
        feedback.textContent = message || '';
        if (callback) callback();
      });
      row.append(button);
    });
    mount.append(group);
    return group;
  }
  function field(mount,label,initial='') {
    const wrapper = el('label',label,'written');
    const input = el('textarea');
    input.value = initial;
    wrapper.append(input);
    mount.append(wrapper);
    return input;
  }
  const ui = {el,source,pick,link,field,answer};
  const jump = document.getElementById('jump');
  for (const chapter of byChapter.values()) {
    const group = el('optgroup');
    group.label = chapter.name;
    for (const item of chapter.items) {
      const option = el('option',item.title+(item.extension?' · optional':''));
      option.value = item.id;
      group.append(option);
    }
    jump.append(group);
  }
  jump.addEventListener('change',()=>{location.hash=jump.value});
  const shelf = document.getElementById('chapters');
  for (const [label,name,codes] of groups) {
    const band = el('section',null,'stage');
    const heading = el('div');
    heading.append(el('p',label,'stage-name'),el('h2',name));
    const stations = el('div',null,'stations');
    for (const code of codes) {
      const ch = byChapter.get(code);
      const entry = link(stations,'','#'+ch.items[0].id,'station');
      const count = code==='pilot'?'Staff assignment':code==='05e'?'3 activities + 2 optional':ch.items.length+' activities';
      entry.append(el('small',count),el('strong',ch.name),el('span',ch.cue));
    }
    band.append(heading,stations);
    shelf.append(band);
  }
  const exerciseLinks = {
    '01':['Kit inventory','../kit/README.md'],'02':['Six-task sorter','../index.html#sort'],
    '03':['Permissions simulator','../index.html#trifecta'],'04':['Two sky animations','../index.html#models'],
    '05a':['Policy desk','desks.html#policy'],'05b':['Funder desk','desks.html#funders'],
    '05c':['Grant desk','desks.html#grant'],'05d':['Editor desk','desks.html#editor'],
    '05e':['Try three independent records','donors.html#practice'],'05f':['Board desk','desks.html#board'],
    '05g':['Workflow desk','desks.html#workflow'],'06':['Course source directory','../index.html#sources'],
    pilot:['Staff pilot brief','../kit/staff-pilot-brief.md']
  };
  function materials(code) {
    const mount = document.getElementById('media');
    mount.replaceChildren();
    if (code !== 'pilot') {
      const details = el('details');
      const base = '../videos/section-'+code;
      details.append(el('summary','Watch the lesson film'));
      const video = el('video');
      video.controls=true;
      video.preload='none';
      video.poster=base+'.jpg';
      video.setAttribute('aria-label',byChapter.get(code).name);
      video.src=base+'.mp4';
      const captions = el('track');
      Object.assign(captions,{kind:'captions',srclang:'en',label:'English',src:base+'.vtt',default:true});
      video.append(captions);
      details.append(video);
      mount.append(details);
      link(mount,'Read the descriptive transcript','../videos/transcripts/section-'+code+'.html');
    }
    link(mount,...exerciseLinks[code]);
    if (code.startsWith('05') || code==='pilot') link(mount,'Replay the Fernway game','../play/index.html');
  }
  function renderRoute(initial=false) {
    const item = byId.get(location.hash.slice(1));
    document.getElementById('overview').hidden = Boolean(item);
    document.getElementById('reader').hidden = !item;
    if (!item) {
      if (!initial) document.getElementById('overview-title').focus();
      document.title='Visual lesson map · A Week at Fernway';
      return;
    }
    const {chapter} = item;
    const title = document.getElementById('activity-title');
    title.textContent=item.title;
    document.title=item.title+' · A Week at Fernway';
    document.getElementById('chapter-title').textContent=(chapter.code==='pilot'?'Final assignment':item.id+' · '+chapter.name)+(item.extension?' · optional':'');
    jump.value=item.id;
    const steps=document.getElementById('steps');
    steps.replaceChildren();
    for (const peer of chapter.items) {
      const a=link(steps,peer.title+(peer.extension?' · optional':''),'#'+peer.id,'');
      if (peer===item) a.setAttribute('aria-current','step');
    }
    materials(chapter.code);
    if (!paneCache.has(item.id)) {
      const pane=el('div');
      window.FernwayMapParts[item.id](pane,ui);
      paneCache.set(item.id,pane);
    }
    root.replaceChildren(paneCache.get(item.id));
    const pager=document.getElementById('pager');
    pager.replaceChildren();
    const position=all.indexOf(item);
    if (position>0) link(pager,'← '+all[position-1].title,'#'+all[position-1].id,'');
    const next = item.id==='05e.3' ? byId.get('05f.1') : all[position+1];
    if (next) link(pager,next.title+' →','#'+next.id,'');
    else link(pager,'Back to the map ↑','#map','');
    if (!initial) { title.focus({preventScroll:true}); window.scrollTo(0,0); }
  }
  window.addEventListener('hashchange',()=>renderRoute());
  renderRoute(true);
})();
