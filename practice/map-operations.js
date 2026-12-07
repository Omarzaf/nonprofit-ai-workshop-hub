(() => {
  'use strict';
  const parts = window.FernwayMapParts ||= {};
  const money = value => '$'+Number(value).toLocaleString('en-US');
  function select(mount,ui,name,options) {
    const label=ui.el('label',name,'written');
    const control=ui.el('select');
    for (const [value,title] of options) {
      const option=ui.el('option',title);
      option.value=value;
      control.append(option);
    }
    label.append(control);
    mount.append(label);
    return control;
  }
  function button(mount,ui,title,fn) {
    const b=ui.el('button',title);
    b.type='button';
    b.addEventListener('click',fn);
    mount.append(b);
    return b;
  }
  function donorStep(mount,ui,step) {
    ui.link(mount,'Open the illustrated donor chapter','donor-lesson.html#'+step);
  }
  parts['05e.1']=(m,u)=>{
    u.source(m,'Development · letter waiting for signature',[
      ['Draft','“We’ve missed your support this year.”'],['Prepared from','CRM export · FW-10129 · November 3, 2026']
    ]);
    u.pick(m,'Which CRM field explains the phrase “this year”?',[
      ['Last gift · Sep 23, 2025','That is the last gift visible to this snapshot. The ledger can contain later transactions.'],
      ['2025 total · $50','That amount explains why the constituent was a past supporter.'],
      ['2026 total · $0','This field explains the selection. The next step is to check the transaction file before approving the letter.']
    ]);
    donorStep(m,u,'snapshot');
  };
  parts['05e.2']=(m,u)=>{
    u.source(m,'Join the ledger to the CRM',[['Constituent','FW-10129'],['CRM last gift','September 23, 2025 · $50']]);
    u.pick(m,'Which row is the latest gift for this constituent?',[
      ['G-50786 · FW-10129 · Sep 23, 2025 · $50','Same constituent. A newer matching row supersedes this one.'],
      ['G-51978 · FW-10127 · Nov 2, 2026 · $50','Recent enough, but the constituent IDs differ. Leave this gift with FW-10127.'],
      ['G-51979 · FW-10129 · Nov 2, 2026 · $300','Match. This check arrived yesterday. The letter’s claim about this year is wrong.']
    ]);
    donorStep(m,u,'match');
  };
  parts['05e.3']=(m,u)=>{
    u.source(m,'Stewardship review slip',[['Matched gift','FW-10129 / G-51979 · $300 check'],['Ledger acknowledgment','No'],['Channel restriction in export','Blank']]);
    const follow=u.el('section');
    function changeEvidence(){
      follow.replaceChildren();
      u.source(follow,'What if one field changed?',[['Illustrative change only','Acknowledged changes from No to Yes. The gift ID and date stay the same.']]);
      u.pick(follow,'Which part of your handoff changes?',[
        ['Reinstate the appeal','The donor still gave in 2026. The appeal remains suppressed.'],
        ['Skip the duplicate acknowledgment','Keep the appeal suppressed. Reconcile the CRM and retain the original gift ID. The new status removes the need to prepare a duplicate acknowledgment.']
      ]);
    }
    u.pick(m,'Where does the original draft go?',[
      ['Leave it in appeal review','The matched gift contradicts the sentence about missing support.'],
      ['Remove and close the file','Removing the appeal resolves the inaccurate text. Stewardship still needs the unacknowledged gift.'],
      ['Remove appeal and refer gift','Send both IDs to stewardship for internal reconciliation and a channel check.',changeEvidence]
    ]);
    m.append(follow);
    donorStep(m,u,'route');
    u.link(m,'Try the three-record decision desk','donors.html#practice');
  };

  function routeRecord(row,channel){
    const [id,lifetime,crmDate,date,gift,restriction,deceased,duplicate,observed,expected,emailOK]=row;
    const record={id,lifetime,crmDate,date,gift,restriction,deceased,duplicate,observed,expected,emailOK};
    const classify=(group,reason)=>Object.assign(record,{group,reason});
    if(deceased || restriction==='Do not solicit') return classify('Exclude',deceased?'CRM deceased flag is Yes.':'CRM says Do not solicit.');
    if(duplicate || observed<expected || !gift || !id) {
      const reasons=[];
      if(duplicate) reasons.push('Another record shares the household and street address. Resolve the possible duplicate.');
      if(observed<expected || !gift) reasons.push('Ledger history is incomplete for this constituent.');
      if(!id) reasons.push('The constituent identifier is missing.');
      return classify('Hold',reasons.join(' '));
    }
    if(date.slice(0,4)==='2026') return classify('Gave in 2026','A matching 2026 gift removes the record from the win-back audience.');
    if(date<'2021-01-01') return classify('Outside window','The latest matched gift predates January 1, 2021.');
    if(channel==='email' && (restriction==='Mail only' || restriction==='Do not email' || !emailOK)) return classify('Hold',restriction || 'A usable email address is missing.');
    if(date.slice(0,4)==='2025') return classify('LYBUNT','Latest matched gift was in 2025. No later gift appears in the full ledger.');
    return classify('SYBUNT','Latest matched gift was in 2021–2024. The full ledger has no 2025 or 2026 gift.');
  }
  parts['05e.X1']=(m,u)=>{
    m.append(u.el('p','It is November 3, 2026. Reconcile the 322 fictional CRM records with 1,987 gifts. Rank eligible records by CRM lifetime giving and inspect the ones that staff must hold.'));
    const filters=u.el('div',null,'grid-pair');m.append(filters);
    const channel=select(filters,u,'Intended channel',[['any','Any permitted channel'],['email','Email draft']]);
    const lane=select(filters,u,'Inspect a queue',[]);
    const record=select(m,u,'Select a constituent',[]);
    const tally=u.el('p',null,'paper-note');tally.setAttribute('role','status');m.append(tally);
    const sheet=u.el('div');m.append(sheet);
    let records=[];
    const groups=['LYBUNT','SYBUNT','Hold','Exclude','Gave in 2026','Outside window'];
    function detail(){
      sheet.replaceChildren();
      const found=records.find(r=>r.id===record.value);
      if(!found){u.answer(sheet,'No records meet this queue and channel selection.');return;}
      u.source(sheet,found.id+' · '+found.group,[
        ['CRM lifetime total',money(found.lifetime)],['CRM last gift',found.crmDate],['Latest matched gift',found.gift?found.gift+' · '+found.date:'No matching gift'],
        ['Coverage','Matched ledger rows: '+found.observed+' · CRM gift count: '+found.expected],
        ['Contact check',found.restriction || 'No restriction recorded'],['Duplicate check',found.duplicate?'Possible household and address match':'No repeated household and address pair'],
        ['Email field',found.emailOK?'Present and syntactically usable':'Missing or malformed'],['Deceased flag',found.deceased?'Yes':'No'],['Decision',found.reason]
      ]);
    }
    function list(){
      const matching=records.filter(r=>r.group===lane.value);
      const ranked=['LYBUNT','SYBUNT'].includes(lane.value);
      matching.sort(ranked?(a,b)=>b.lifetime-a.lifetime || a.id.localeCompare(b.id):(a,b)=>a.id.localeCompare(b.id));
      const shown=ranked?matching.slice(0,25):matching;
      record.replaceChildren();
      for(const r of shown){
        const opt=u.el('option',r.id+(ranked?' · '+money(r.lifetime):''));opt.value=r.id;record.append(opt);
      }
      record.disabled=!shown.length;
      tally.textContent=ranked?'Showing '+shown.length+' of '+matching.length+' eligible records, highest lifetime giving first.':matching.length+' records in this queue, sorted by constituent ID.';
      detail();
    }
    function refresh(){
      const previous=lane.value;
      records=window.FernwayDonorIndex.map(row=>routeRecord(row,channel.value));
      lane.replaceChildren();
      for(const group of groups){const opt=u.el('option',group+' · '+records.filter(r=>r.group===group).length);opt.value=group;lane.append(opt);}
      lane.value=previous || 'LYBUNT';list();
    }
    channel.addEventListener('change',refresh);lane.addEventListener('change',list);record.addEventListener('change',detail);
    refresh();
    u.link(m,'CRM source','../kit/fernway_donors_export_2026-11-03.csv');
    u.link(m,'Gift ledger source','../kit/fernway_gifts_export_2026-11-03.csv');
  };
  parts['05e.X2']=(m,u)=>{
    u.source(m,'Appeal review · FW-10047',[
      ['Gift G-50235','July 4, 2025 · Classroom AI Observatory'],['CRM primary fund','Open Methods Library'],['Permitted channel','Mail only'],['Verified impact in this row','Fund designation only']
    ]);
    m.append(u.el('p','The assistant has prepared an email. Annotate both sentences before it goes into the fundraising manager’s queue.'));
    const edits=[];
    const sentences=[
      ['“Thank you for your gift to the Classroom AI Observatory.”','Keep','The transaction names the fund. The CRM primary fund describes a different field.'],
      ['“Your gift bought laptops for 30 teachers.”','Revise','The ledger contains no purchasing or participation record. Remove the claim or request a verified program update.']
    ];
    const result=u.el('div',null,'receipt');
    function update(){
      const owner=reviewer.value;
      const ready=sentences.every((s,i)=>edits[i]===s[1]) && delivery.value==='mail' && owner==='manager';
      result.replaceChildren();
      u.source(result,'Internal review disposition',[['Route',ready?'Ready for manual postal-draft review':'Return for correction'],['Channel',delivery.value==='mail'?'Postal draft':'Email conflicts with Mail only'],['Owner',owner==='manager'?'Fundraising manager':'Select a responsible staff reviewer'],['Sentence review',sentences.filter((s,i)=>edits[i]===s[1]).length+' of 2 source checks resolved']]);
    }
    sentences.forEach(([text,expected,why],i)=>u.pick(m,text,['Keep','Revise'].map(choice=>[choice,choice===expected?why:'Recheck the transaction, the primary fund and the extent of the evidence. ',()=>{edits[i]=choice;update()}])));
    const controls=u.el('div',null,'grid-pair');m.append(controls);
    const delivery=select(controls,u,'Draft channel',[['email','Email'],['mail','Postal mail']]);
    const reviewer=select(controls,u,'Review owner',[['none','Unassigned'],['manager','Fundraising manager']]);
    delivery.addEventListener('change',update);reviewer.addEventListener('change',update);m.append(result);update();
  };
  const batch=[
    ['G-51984','Gala check','$500 paid · $170 benefit · acknowledged No · Do not email','Internal draft','Finance checks the $500 payment and $170 benefit. Stewardship checks a permitted non-email channel.'],
    ['G-51986','Stock gift','$2,500 internal ledger value · security and quantity missing · acknowledged No','Exception','Stewardship obtains the property description. Keep the ledger value out of the acknowledgment.'],
    ['G-50004','Prior gift','$25 check · acknowledged Yes','Skip','The ledger already records acknowledgment. Leave the queue as it is.']
  ];
  parts['05g.1']=(m,u)=>{
    const routes=Array(batch.length).fill('Source tray');
    const tray=u.el('div',null,'receipt');
    function redraw(){
      tray.replaceChildren();
      const groups=['Source tray','Internal draft','Exception','Skip'];
      u.source(tray,'Routing board',groups.map(group=>[group,batch.filter((_,i)=>routes[i]===group).map(r=>r[0]).join(' · ') || '—']));
    }
    batch.forEach(([id,label,fields,route,note],i)=>{
      u.source(m,id+' · '+label,[['Evidence',fields]]);
      u.pick(m,'Route '+id,['Internal draft','Exception','Skip'].map(choice=>[choice,choice===route?note:'The evidence supports '+route.toLowerCase()+'. '+note,()=>{routes[i]=choice;redraw()}]));
    });
    m.append(tray);redraw();
  };
  parts['05g.2']=(m,u)=>{
    u.source(m,'Monday packet',batch.map(r=>[r[0],r[1]+' · '+r[2]]));
    const permission=select(m,u,'Agent permission',[['draft','Read and prepare internal drafts'],['send','Read, draft and send']]);
    const queue=new Map();
    const receipt=u.el('div');
    let runs=0;
    button(m,u,'Run the same packet',()=>{
      receipt.replaceChildren();
      if(permission.value==='send'){u.answer(receipt,'Run stopped. Remove autonomous send permission. Existing pending items stay in the queue.');return;}
      runs++;
      const before=queue.size;
      for(const [id,,,route] of batch) if(route!=='Skip')queue.set(id,route);
      u.source(receipt,'Run '+runs+' · local queue',[['Added this run',String(queue.size-before)],['Already pending',String(before)],['Already acknowledged','G-50004 · skipped'],...queue]);
    });
    m.append(receipt);
    u.link(m,'Open the queue with a saved donor handoff','desks.html#workflow');
  };
  parts['05g.3']=(m,u)=>{
    const job=select(m,u,'Choose a recurring job',[['news','Newsletter mentions'],['board','Monthly board update']]);
    const config=u.el('div');m.append(config);
    const reviewer=u.field(m,'Who reviews the internal draft?');
    const pause=u.field(m,'What stops the run?');
    const simulation=select(m,u,'Rehearsal input',[['empty','Empty input window'],['check','A figure needs verification']]);
    const result=u.el('div');
    function settings(){
      config.replaceChildren();
      u.source(config,'Manual rehearsal specification',job.value==='news'?
        [['Trigger','Weekdays at 7 AM'],['Input window','Approved newsletters received in the last 24 hours'],['Permitted action','One internal draft of mentions with dated source links']]:
        [['Trigger','First weekday of each month'],['Inputs','Approved program trackers and the prior board update'],['Permitted action','Internal board draft. Flag changes over 20% for review.']]);
      result.replaceChildren();
    }
    job.addEventListener('change',settings);simulation.addEventListener('change',()=>result.replaceChildren());
    for(const input of [reviewer,pause])input.addEventListener('input',()=>result.replaceChildren());
    settings();
    button(m,u,'Rehearse this run',()=>{
      result.replaceChildren();
      const outcome=simulation.value==='empty'
        ? job.value==='news'?'Record that no mentions were found in the specified window.':'Hold the update. Request the missing program tracker.'
        : job.value==='board'?'Hold the changed figure for comparison with the prior tracker. Attach both values to the internal draft.':'Keep the dated newsletter quotation and link. Flag the figure for source verification.';
      u.source(result,'Run receipt',[['Rehearsal outcome',outcome],['Reviewer',reviewer.value.trim()||'Unassigned · hold'],['Stop condition',pause.value.trim()||'Missing · define before reuse'],['Delivery','Internal draft only']]);
    });
    m.append(result);
  };
  parts.pilot=(m,u)=>{
    m.append(u.el('p','Try one recurring job with the same fictional source packet. Give a colleague only the handoff and see whether they arrive at the same decision.'));
    const task=u.field(m,'Job and source packet');
    const methods=u.el('div',null,'grid-pair');m.append(methods);
    const current=u.field(methods,'Current method');
    const trial=u.field(methods,'Trial method and permitted inputs');
    const handoff=u.field(m,'Your handoff · decision, source ID and decisive field');
    const people=u.el('div',null,'grid-pair');m.append(people);
    const owner=u.field(people,'Reviewer and backup');
    const stop=u.field(people,'Stop condition and who can call it');
    const costs=u.el('div',null,'grid-pair');m.append(costs);
    function number(label){
      const wrap=u.el('label',label);
      const input=u.el('input');input.type='number';input.min='0';input.step='any';wrap.append(input);costs.append(wrap);return input;
    }
    const inputs=['Current method · total minutes','Trial · drafting minutes','Trial · review and correction minutes','Decisions needing correction'].map(number);
    inputs[3].step='1';
    const replay=u.field(m,'Colleague’s independent decision or evidence still needed');
    const state=select(m,u,'Reproduction check',[['pending','Awaiting colleague'],['match','Reproduced from handoff'],['clarify','Needed clarification']]);
    const next=select(m,u,'Team decision',[['pending','Pending trial'],['continue','Continue'],['change','Change one thing and repeat'],['stop','Stop']]);
    const result=u.el('div',null,'receipt');
    function draw(){
      result.replaceChildren();
      const [base,draft,review,fixes]=inputs.map(i=>i.value.trim()!=='' && i.validity.valid ? Number(i.value) : null);
      const timed=base!==null && draft!==null && review!==null;
      const minutes=n=>Number(n.toFixed(2))+' min';
      const totals=timed?minutes(draft+review)+' vs '+minutes(base)+' current · '+minutes(Math.abs(base-draft-review))+(base>=draft+review?' saved':' more'):'Enter all three time measurements.';
      u.source(result,'Pilot handoff',[['Task',task.value||'Awaiting case'],['Current method',current.value||'Awaiting baseline'],['Trial method',trial.value||'Awaiting trial'],['Decision trail',handoff.value||'Awaiting decisive field'],['Staff time incl. review',totals],['Corrections',fixes===null?'Unrecorded':String(fixes)],['Second reading',state.selectedOptions[0].text+' · '+(replay.value||'Awaiting independent evidence')],['Review owner',owner.value||'Unassigned'],['Stop condition',stop.value||'Unspecified'],['Team decision',next.selectedOptions[0].text]]);
    }
    for(const control of [task,current,trial,handoff,owner,stop,...inputs,replay,state,next])control.addEventListener('input',draw);
    m.append(result);draw();
    button(m,u,'Print the pilot handoff',()=>window.print());
    u.link(m,'Open the staff worksheet','../kit/staff-pilot-brief.md');
  };
})();
