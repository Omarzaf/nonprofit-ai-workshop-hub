/* Source extracts from the course kit. This file works offline, including from file URLs. */
(() => {
  'use strict';

  const lessons = window.FernwayMapParts ||= {};
  const target = 'California Institute of Technology';
  const proposal = '../kit/Fernway_HumanityAI_Draft_Proposal.docx';
  const awardFile = '../kit/nsf_science_of_science_awards.csv';
  const workbook = '../kit/sosdci_linkedin_analytics_SYNTHETIC_2026-01-01_2026-10-31.xlsx';
  const filing = 'https://kresge.org/wp-content/uploads/Kresge-Foundation-Filed-990PF-2024-Tax-Return.pdf#page=240';
  const rules = '../kit/grant-editor/references/funder-requirements-template.md';
  const limits = {Q20a: 50, Q21: 200, Q22: 200, Q23: 150, Q24: 200};
  const answers = {
  "Q20a": "[TBD: do we need this? We plan to use ChatGPT Enterprise to code teacher interview transcripts.]",
  "Q21": "In today's rapidly evolving landscape, artificial intelligence is transforming every corner of education, and it is crucial that we delve into what this means for students and teachers. Across the Potomac Valley region, middle schools have rapidly adopted AI tutoring and grading tools over the past two school years. These tools now shape how thousands of students receive feedback on their writing and math, yet the people closest to classrooms have had almost no say in how they are chosen, configured, or evaluated. Most teachers say they were never consulted.\n\nThe community we seek to serve is the teachers, students, and families of six Title I middle schools in Potomac Valley Public Schools, where 71 percent of students qualify for free or reduced-price meals and 38 percent are English learners. Procurement decisions are made centrally, often based on vendor demonstrations and pilot data the vendors themselves collect. When a tool's feedback is wrong, biased against multilingual writers, or simply confusing, there is no clear path for a teacher or parent to raise the problem, and no public record of what was found.\n\nThe result is a growing gap between the promise of these tools and the day-to-day experience of the students using them. Teachers describe spending evenings correcting AI-generated comments. Parents of English learners report that their children's essays are flagged as off-topic at higher rates (Thornbury & Okeke, 2025). Without a structured way for the community to examine these tools, districts will keep buying software that has never been tested by the people it is meant to serve, and the trust that schools depend on will continue to erode.",
  "Q22": "Teachers at the Table will establish Teacher-Led AI Review Boards in six partner middle schools. Over 24 months, each board of six teachers, two family representatives, and one student liaison will define what \"working well\" means for the AI tools in their building, run structured classroom reviews each semester, and publish plain-language findings that the district has agreed to consider in renewal decisions.\n\nFernway will provide research support: open-source review protocols, an open-weight model pipeline for analyzing anonymized feedback samples, and facilitation. In addition, a cornerstone of the project will be a series of AI literacy workshops that will train 200 teachers across the district to use AI tools more effectively in their classrooms.\n\nThe outcome we seek is a durable, community-defined review process that changes which tools are renewed and how they are configured. We believe this approach will be effective because teachers already observe these tools daily; what they lack is time, method, and standing. The boards give them all three.",
  "Q23": "Teachers and families will be closely involved throughout the project. At the start of each semester, Fernway staff will survey teachers at the six schools to learn which tools concern them most, and families will be invited to share feedback through an online form and two evening listening sessions per year. Fernway's research team will then design the review protocols, analyze the results, and draft the findings, which will be shared with the boards for comment before publication. Student voice will be included through a short end-of-year questionnaire. By keeping participants informed and consulted at every stage, we will ensure the work reflects community priorities and builds lasting trust between schools, families, and the district's technology office.",
  "Q24": "Fernway Institute for Community Research is a Arlington-based nonprofit founded in 2014 that conducts research with, not on, communities. Our Classroom AI Observatory has worked with 40 teachers since 2023 to document how AI tools are used in practice, and our Community Data Fellows program has trained 85 residents to collect and interpret local data. The project's principle investigator, Dr. Ana Reyes-Whitfield, is a former middle school science teacher who led Fernway's 2024-2025 study of AI writing feedback.\n\nOur partners bring deep community roots. The Potomac Valley Educators Association represents 3,100 educators and will recruit and support board members. Families for Open Schools, a parent-led group active in all six schools, will co-facilitate family listening sessions and translate materials into Spanish, Amharic, and Vietnamese. The district's Office of Instructional Technology has provided a letter agreeing to consider the boards' findings in it's renewal process. Together, our team combines research rigor with the trust of the people this work is meant to serve."
};
  const pages = {
  "A": [
    [
      "2625502",
      "Illinois Institute of Technology"
    ],
    [
      "2535438",
      "University of Arkansas"
    ],
    [
      "2535346",
      "University of Nebraska-Lincoln"
    ],
    [
      "2535424",
      "University of Delaware"
    ],
    [
      "2535164",
      "University of South Carolina at Columbia"
    ],
    [
      "2535324",
      "University of South Dakota Main Campus"
    ],
    [
      "2535355",
      "University of Vermont & State Agricultural College"
    ],
    [
      "2535052",
      "University of Montana"
    ],
    [
      "2535408",
      "University of Rhode Island"
    ],
    [
      "2535214",
      "Board of Regents, NSHE, obo University of Nevada, Reno"
    ],
    [
      "2535220",
      "University of Wyoming"
    ],
    [
      "2609977",
      "University of Minnesota-Twin Cities"
    ],
    [
      "2630803",
      "University of Illinois at Chicago"
    ],
    [
      "2603607",
      "University of California-Santa Cruz"
    ],
    [
      "2548170",
      "University of Iowa"
    ],
    [
      "2624678",
      "Board of Regents, NSHE, obo University of Nevada, Reno"
    ],
    [
      "2620839",
      "University of Illinois at Urbana-Champaign"
    ],
    [
      "2624584",
      "New Mexico Institute of Mining and Technology"
    ],
    [
      "2626002",
      "New Jersey Institute of Technology"
    ],
    [
      "2624648",
      "New Mexico Institute of Mining and Technology"
    ],
    [
      "2624329",
      "University of Oklahoma Norman Campus"
    ],
    [
      "2624364",
      "Nevada System of Higher Education, Desert Research Institute"
    ],
    [
      "2620838",
      "University of New Mexico"
    ],
    [
      "2624607",
      "University of South Alabama"
    ],
    [
      "2611604",
      "Nevada System of Higher Education, Desert Research Institute"
    ]
  ],
  "B": [
    [
      "2626690",
      "California Institute of Technology"
    ],
    [
      "2646076",
      "California Institute of Technology"
    ],
    [
      "2625394",
      "California Institute of Technology"
    ],
    [
      "2534170",
      "California Institute of Technology"
    ],
    [
      "2637874",
      "California Institute of Technology"
    ],
    [
      "2622837",
      "California Institute of Technology"
    ],
    [
      "2610006",
      "California Institute of Technology"
    ],
    [
      "2608388",
      "California Institute of Technology"
    ],
    [
      "2608054",
      "California Institute of Technology"
    ],
    [
      "2608021",
      "California Institute of Technology"
    ],
    [
      "2631987",
      "California Institute of Technology"
    ],
    [
      "2543854",
      "California Institute of Technology"
    ],
    [
      "2607629",
      "California Institute of Technology"
    ],
    [
      "2608024",
      "California Institute of Technology"
    ],
    [
      "2606725",
      "California Institute of Technology"
    ],
    [
      "2532011",
      "California Institute of Technology"
    ],
    [
      "2605807",
      "California Institute of Technology"
    ],
    [
      "2607927",
      "California Institute of Technology"
    ],
    [
      "2534356",
      "California Institute of Technology"
    ],
    [
      "2541792",
      "California Institute of Technology"
    ],
    [
      "2610065",
      "California Institute of Technology"
    ],
    [
      "2543870",
      "California Institute of Technology"
    ],
    [
      "2611606",
      "California Institute of Technology"
    ],
    [
      "2617927",
      "California Institute of Technology"
    ],
    [
      "2625971",
      "California Institute of Technology"
    ]
  ]
};
  const june = [
  373,
  317,
  287,
  4652,
  1942,
  931,
  678,
  580,
  500,
  445,
  4164,
  1718,
  876,
  632,
  606,
  526,
  452,
  4111,
  1691,
  862,
  584,
  551,
  408,
  420,
  1625,
  746,
  339,
  254,
  320
];
  const totals = {
  "daily": 332296,
  "rows": 303,
  "summary": 332540
};
  const words = text => text.trim().split(/\s+/).filter(Boolean);
  const number = value => value.toLocaleString('en-US');
  const money = value => '$' + number(value);
  const criteria = ['Vision for the Proposal', 'Vision for Community Leadership', 'Clarity and Feasibility', 'Potential for Impact', 'Credibility and Experience'];
  const quote = "Fernway's research team will then design the review protocols, analyze the results, and draft the findings, which will be shared with the boards for comment before publication.";
  const cuts = [
    "In today's rapidly evolving landscape, artificial intelligence is transforming every corner of education, and it is crucial that we delve into what this means for students and teachers.",
    "The result is a growing gap between the promise of these tools and the day-to-day experience of the students using them.",
    "Without a structured way for the community to examine these tools, districts will keep buying software that has never been tested by the people it is meant to serve, and the trust that schools depend on will continue to erode."
  ];

  function element(tag, text) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(mount, label, action) {
    const control = element('button', label);
    control.type = 'button';
    control.addEventListener('click', action);
    mount.append(control);
    return control;
  }
  function select(mount, label, values) {
    const wrap = element('label', label + ' ');
    wrap.className = 'written';
    const control = element('select');
    control.setAttribute('aria-label', label);
    for (const value of values) control.add(new Option(value, value));
    wrap.append(control);
    mount.append(wrap);
    return control;
  }
  function box(mount, label, initial = '') {
    const wrap = element('label', label + ' ');
    wrap.className = 'written';
    const input = element('input');
    input.type = 'text';
    input.maxLength = 500;
    input.value = initial;
    wrap.append(input);
    mount.append(wrap);
    return input;
  }
  function group(mount, title) {
    const field = element('fieldset');
    field.append(element('legend', title));
    mount.append(field);
    return field;
  }
  function drawer(mount, title) {
    const panel = element('details');
    panel.append(element('summary', title));
    mount.append(panel);
    return panel;
  }
  function status(mount) {
    const out = element('p');
    out.className = 'review';
    out.setAttribute('role', 'status');
    mount.append(out);
    return out;
  }
  function table(mount, caption, heads, rows) {
    const t = element('table');
    t.className = 'evidence-table';
    t.append(element('caption', caption));
    const header = t.createTHead().insertRow();
    for (const title of heads) {
      const cell = element('th', title);
      cell.scope = 'col';
      header.append(cell);
    }
    const body = t.createTBody();
    for (const row of rows) {
      const tr = body.insertRow();
      for (const text of row) tr.insertCell().textContent = text;
    }
    mount.append(t);
    return t;
  }
  function toggles(mount, title, labels) {
    const set = group(mount, title);
    const row = element('div');
    row.className = 'options';
    set.append(row);
    return labels.map(name => {
      const label = element('label');
      const input = element('input');
      input.type = 'checkbox';
      label.append(input, ' ' + name);
      row.append(label);
      return input;
    });
  }
  function resetContent(node) {
    node.replaceChildren();
  }
  function clearAfterEdit(container, ...receipts) {
    container.addEventListener('input', () => receipts.forEach(resetContent));
  }

  lessons['05b.1'] = (mount, ui) => {
    ui.source(mount, 'NSF search capture · December 2, 2026', [['Target awardee', target], ['Coverage', 'First 25 results of each search']]);
    const [filter] = toggles(mount, 'Awardee filter', ['Require the exact institution name']);
    const results = element('div');
    mount.append(results);
    function render() {
      resetContent(results);
      for (const [page, records] of Object.entries(pages)) {
        const matches = records.filter(([, name]) => name === target);
        const shown = filter.checked ? matches : records;
        const panel = drawer(results, 'Export ' + page + ' · ' + shown.length + ' of ' + records.length + ' rows');
        panel.open = true;
        ui.source(panel, 'First visible row', shown.length ? [['Award ID', shown[0][0]], ['Awardee', shown[0][1]]] : [['Result', 'No matching rows remain.']]);
        if (shown.length > 1) table(drawer(panel, 'Inspect every visible row'), 'Export ' + page, ['Award ID', 'Awardee'], shown);
        if (filter.checked && matches.length < records.length) {
          const rejected = drawer(panel, 'Inspect the rejected rows');
          table(rejected, 'Failed exact-name check', ['Award ID', 'Awardee'], records.filter(([, name]) => name !== target));
        }
      }
    }
    filter.addEventListener('change', render);
    render();
    ui.field(mount, 'Why would you reject the first row of export A? Include its award ID.');
    ui.link(mount, 'Check the 50 captured rows (CSV)', '../kit/nsf-search-practice.csv');
  };

  function grantEvidence(mount, ui) {
    ui.source(mount, 'Kresge · filed 2024 return, page 240', [['Grant date', 'February 16, 2023'], ['Recipient', 'Data Driven Detroit'], ['Grant', '$150,000 for neighborhood data infrastructure']]);
    ui.link(mount, 'Filed return · page 240', filing);
  }
  lessons['05b.2'] = (mount, ui) => {
    grantEvidence(mount, ui);
    ui.source(mount, 'Application instructions · course excerpt', [['Route', 'Kresge describes invitation-based opportunities and directs applicants to individual open calls.'], ['Evidence in this excerpt', 'No named call, eligibility clause or closing date for Fernway.']]);
    ui.link(mount, 'Kresge application instructions', 'https://kresge.org/grants-social-investments/how-to-apply/');
    const tray = group(mount, 'Enter each finding in the prospect record');
    const fields = ['Program fit', 'Fernway eligibility', 'Current opening'];
    const selections = fields.map(name => select(tray, name, ['Choose evidence', '2023 award', 'Specific current call verified', 'Unresolved']));
    const receipt = status(mount);
    clearAfterEdit(tray, receipt);
    button(tray, 'Review my prospect record', () => {
      receipt.textContent = fields.map((name, i) => {
        const correct = selections[i].value === (i === 0 ? '2023 award' : 'Unresolved');
        if (correct) return name + ' — ' + (i === 0 ? 'the historic award supports a fit hypothesis.' : 'unresolved on these excerpts.');
        return name + ' — ' + ['look at what the recipient was funded to do.', 'find a named call that admits Fernway.', 'find dated instructions for a currently open opportunity.'][i];
      }).join(' ');
    });
  };

  lessons['05b.3'] = (mount, ui) => {
    grantEvidence(drawer(mount, 'Open the evidence for the historical grant'), ui);
    const record = group(mount, 'Build the historical grant row');
    const [recipient, amount, purpose, year] = ['Recipient', 'Amount in dollars', 'Purpose', 'Grant year'].map(name => box(record, name));
    const result = status(mount);
    clearAfterEdit(record, result);
    button(record, 'Check against the filing', () => {
      const mismatches = [];
      if (recipient.value.trim().toLowerCase() !== 'data driven detroit') mismatches.push('recipient');
      if (Number(amount.value.replace(/[$,\s]/g, '')) !== 150000) mismatches.push('amount');
      if (!/neighbou?rhood/i.test(purpose.value) || !/data/i.test(purpose.value) || !/infrastructure/i.test(purpose.value)) mismatches.push('purpose (neighborhood data infrastructure)');
      if (year.value.trim() !== '2023') mismatches.push('grant year');
      result.textContent = mismatches.length ? 'Recheck ' + mismatches.join(', ') + ' on page 240.' : 'The four fields match the filing. This row documents a past award.';
    });
    const live = drawer(mount, 'Optional · record two independently checked leads');
    const records = [1, 2].map(index => {
      const field = group(live, 'Lead ' + index);
      return {
        name:box(field, 'Funder and named call'), source:box(field, 'Funder’s own source URL'), date:box(field, 'Date checked (YYYY-MM-DD)'),
        deadline:box(field,'Deadline or stated open period'), clause:box(field,'Eligibility clause relevant to Fernway'),
        state:select(field,'Your finding',['Unresolved','I verified an eligible opening','Closed or ineligible'])
      };
    });
    const summary = status(live);
    clearAfterEdit(live, summary);
    button(live, 'Count my documented leads', () => {
      const documented = records.filter(r => r.state.value === 'I verified an eligible opening' && [r.name,r.deadline,r.clause].every(f => f.value.trim()) && /^https?:\/\/.+\..+/.test(r.source.value.trim()) && /^\d{4}-\d{2}-\d{2}$/.test(r.date.value.trim()));
      summary.textContent = documented.length + ' of 2 leads have your verification, source, date, opening and eligibility evidence. Zero is a valid result. A colleague can check the URLs you recorded.';
    });
  };

  lessons['05c.1'] = (mount, ui) => {
    ui.source(mount,'Historical Humanity AI call · closed October 21, 2026',[['Q23','How will the community lead, shape, or participate?'],['Rubric','Five separately scored headings, 0–3 each.']]);
    const passage = element('blockquote');
    for (const part of [["Fernway's research team","actor"],[' will then '],['design the review protocols, analyze the results, and draft the findings','verb'],[', which will be shared with '],['the boards','actor'],[' for '],['comment','verb'],[' before publication.']]) {
      const span = element('span', part[0]);
      if (part[1]) span.dataset.trace = part[1];
      passage.append(span);
    }
    mount.append(passage);
    const [actors, verbs] = toggles(mount,'Trace Q23',['Underline the decision makers','Highlight their actions']);
    const trace = () => passage.querySelectorAll('[data-trace]').forEach(span => {
      span.style.textDecoration = span.dataset.trace === 'actor' && actors.checked ? 'underline' : '';
      span.style.fontWeight = span.dataset.trace === 'verb' && verbs.checked ? 'bold' : '';
    });
    actors.addEventListener('change',trace); verbs.addEventListener('change',trace);
    const review = group(mount,'Attach this clause to a judgment');
    const criterion = select(review,'Rubric heading',criteria);
    const score = select(review,'Your practice score',['Choose a score','0','1','2','3']);
    const question = ui.field(review,'What decision would a teacher or family board be willing and authorized to take? Write the question you would ask.');
    const output = status(mount);
    clearAfterEdit(review, output);
    button(review,'Review my annotated judgment',() => {
      if (criterion.value !== criteria[1]) {output.textContent = 'The highlighted actors and verbs speak most directly to Vision for Community Leadership. Compare the roles again.'; return;}
      if (score.selectedIndex === 0 || !question.value.trim()) {output.textContent='Add your judgment and a question for a partner to complete the note.';return;}
      output.textContent = 'Vision for Community Leadership · ' + score.value + '/3. Your evidence: “' + quote + '” Your partner question: “' + question.value.trim() + '” A reviewer can credit feedback and still ask who approves the protocols. A new decision right needs partner agreement.';
    });
    ui.link(mount,'Read the historical criteria',rules);
  };

  lessons['05c.2'] = (mount, ui) => {
    const question = select(mount,'Inspect an answer',Object.keys(limits));
    const view = element('div');
    mount.append(view);
    const update = () => {
      resetContent(view);
      const id = question.value;
      const count = words(answers[id]).length;
      ui.source(view, 'Answer-only count · ' + id, [['Limit', limits[id] + ' words'], ['Observed', count + ' words'], ['Decision', count > limits[id] ? (count-limits[id]) + ' words over' : (limits[id]-count) + ' words available']]);
      drawer(view,'Read the counted answer').append(element('blockquote',answers[id]));
      if (id === 'Q20a') view.append(element('p','The draft names ChatGPT Enterprise. The short answer still contains a placeholder to resolve.'));
    };
    question.value='Q21'; question.addEventListener('change',update); update();
    ui.source(mount, 'Scope check · proposed Q22 activity', [['Proposal','A series of AI literacy workshops would train 200 teachers to use AI tools.'],['Call exclusions','AI literacy, AI adoption, research-only work.']]);
    ui.pick(mount, 'What should the applicant review?', [
      ['Flag the literacy workshops','Training 200 teachers in AI literacy matches a stated exclusion. Ask the applicant how the remaining community-review work stands on its own.'],
      ['Reject the whole proposal','The source identifies one activity that conflicts with the call. Other activities need their own review.'],
      ['Clear Q22 on word count','Q22 fits the length limit. The literacy workshops still conflict with the scope rule.']
    ]);
    ui.field(mount,'What would you ask the applicant about revising the work plan?');
    ui.link(mount,'Open the practice proposal',proposal); ui.link(mount,'Inspect the historical scope rule',rules);
  };

  lessons['05c.3'] = (mount, ui) => {
    const claims=[
      {title:'The budget sums to $350,000', rows:[['Personnel','$180,000'],['Teacher stipends','$108,000'],['Family and student stipends','$12,000'],['Tooling','$18,500'],['Convenings, translation, travel','$14,000'],['Indirect costs','$33,250'],['Total requested','$350,000']], answer:'Contradicted by the draft', note:'The five direct lines add to $332,500. With indirect costs the total is $365,750, $15,750 above the request. Finance must reconcile the lines.'},
      {title:'The final report falls within the project',rows:[['Application summary','Duration · 24 months'],['Work plan, months 19–24','Toolkit released'],['Work plan, Year 3','Final report']],answer:'Contradicted by the draft',note:'The Year 3 final report falls after month 24. Ask the project lead which date to revise.'},
      {title:'The cited paper supports the reported disparity',rows:[['Q21','Parents of English learners report that their children’s essays are flagged as off-topic at higher rates.'],['References','Thornbury & Okeke (2025), Algorithmic feedback and multilingual writers in U.S. middle schools.'],['Evidence packet','Bibliographic entry only. No article, underlying comparison or identifier supplied for verification.']],answer:'Unresolved',note:'The citation appears in the bibliography. Ask for a verifiable copy and check the measured population and comparison before repeating the claim.'}
    ];
    const chosen=select(mount,'Inspect a claim',claims.map(c=>c.title));
    const view=element('div');mount.append(view);
    function render() {
      resetContent(view);
      const item=claims[chosen.selectedIndex];
      ui.source(view,'Proposal evidence',item.rows);
      ui.pick(view,'What can a colleague establish?', ['Supported by the draft','Contradicted by the draft','Unresolved'].map(label=>[label,(label===item.answer?'Agreed. ':'Look again. ')+item.note]));
    }
    chosen.addEventListener('change',render);render();ui.link(mount,'Open the proposal and references',proposal);
  };

  // Align draft and revision by word so the reader can see exactly which claims changed.
  function diffWords(original, revised) {
    const before=words(original), after=words(revised);
    const lengths=Array.from({length:before.length+1},()=>new Uint16Array(after.length+1));
    for(let i=before.length-1;i>=0;i--) for(let j=after.length-1;j>=0;j--) {
      lengths[i][j]=before[i]===after[j]?lengths[i+1][j+1]+1:Math.max(lengths[i+1][j],lengths[i][j+1]);
    }
    const marks=[]; let i=0,j=0;
    function mark(type, word) {
      if(marks.at(-1)?.type===type) marks.at(-1).text += ' '+word;
      else marks.push({type,text:word});
    }
    while(i<before.length||j<after.length) {
      if(i<before.length && j<after.length && before[i]===after[j]) {mark('span',before[i]);i++;j++;}
      else if(j<after.length && (i===before.length||lengths[i][j+1]>lengths[i+1][j])) mark('ins',after[j++]);
      else mark('del',before[i++]);
    }
    return marks;
  }

  lessons['05c.4'] = (mount, ui) => {
    const original=answers.Q21;
    drawer(mount,'Read Q21 as submitted · 270 words').append(element('blockquote',original));
    const editor=ui.field(mount,'Edit the Q21 answer · 200-word limit',original);
    editor.maxLength=6500;
    const editActions=group(mount,'Try a specific cut');
    const names=['Cut the generic opening','Cut the transition to the third paragraph','Cut the forecast about future trust'];
    cuts.forEach((cut,i)=>button(editActions,names[i],()=>{
      editor.value=editor.value.replace(cut,'').split('\n').map(line=>line.trim()).filter(Boolean).join('\n\n').replace(/ {2,}/g,' '); update();
    }));
    const count=status(mount);
    const comparison=drawer(mount,'Compare original and revision · struck text removed, underlined text added');
    const marked=element('p');
    comparison.append(marked);
    function update() {
      const n=words(editor.value).length;
      result.textContent='';
      count.textContent=n+' / 200 words · '+(n>200?(n-200)+' over':(200-n)+' available');
      resetContent(marked);
      for(const change of diffWords(original,editor.value)) marked.append(element(change.type,change.text),' ');
    }
    const checks=toggles(mount,'Editorial review',['The people and six Title I schools remain identifiable','I checked the source of the disparity claim or marked it unresolved','The revised answer still sounds like the applicant']);
    const result=status(mount);
    editor.addEventListener('input',update);
    clearAfterEdit(mount,result);
    update();
    button(mount,'Record my editorial decision',()=>{
      result.textContent=words(editor.value).length>200?'Return for cuts. The answer exceeds 200 words.': !editor.value.trim()?'Return to the applicant. An empty answer cannot address Q21.': checks.every(c=>c.checked)?'Ready for the applicant’s reading. Your review covers community, evidence and voice.':'Keep in editorial review. Recheck the community, the evidence and the applicant’s voice.';
    });
    ui.link(mount,'Open the original proposal',proposal);
  };

  lessons['05d.1'] = (mount, ui) => {
    const groups=[['Question heading',['Q21.','Explain','your','plan.']],['Answer',['Residents','choose','the','meeting','dates.']]];
    const tokens=groups.flatMap(([title,parts],i)=>toggles(mount,title+' · select words to count',parts).map(input=>({input,answer:i===1})));
    const result=status(mount);
    function change() {
      const picked=tokens.filter(t=>t.input.checked);
      const correct=picked.length===5&&picked.every(t=>t.answer);
      result.textContent=picked.length+' selected / limit 4. '+(correct?'All five answer words are selected. This specimen exceeds its limit by one.':picked.some(t=>!t.answer)?'A heading word is included. The rule counts the answer alone.':'Select the words that make up the answer.');
    }
    tokens.forEach(t=>t.input.addEventListener('change',change));change();
    const transfer=drawer(mount,'Apply the same method to the actual Q21');
    const paragraphs=answers.Q21.split('\n\n');
    ui.source(transfer,'Three answer paragraphs',paragraphs.map((p,i)=>['Paragraph '+(i+1),words(p).length+' words']).concat([['Total','270 words / 200 allowed · 70 over']]));
    ui.link(mount,'Read the headed test document','../videos/examples/05d-question.txt');
  };

  lessons['05d.2'] = (mount, ui) => {
    const cases=[
      ['Headed answer','Q21. Explain your plan.\nResidents choose the meeting dates.','5 words · 1 over'],
      ['Meeting agenda','Welcome\nBudget update\nNext meeting','Unable to assess'],
      ['Photo caption','Residents choose the meeting dates.','Unable to assess']
    ];
    ui.source(mount,'Test contract',[['Expected heading','Q21'],['Maximum','4 answer words'],['Missing heading','Name the missing input and request a headed answer.']]);
    const input=select(mount,'Input supplied',cases.map(example=>example[0]));
    const file=element('pre');file.style.whiteSpace='pre-wrap';mount.append(file);
    const prediction=select(mount,'Predict the result',['Choose a prediction','5 words · 1 over','Within limit','Unable to assess']);
    const receipt=status(mount);
    const run=()=>{
      if(prediction.selectedIndex===0){receipt.textContent='Choose a prediction first.';return;}
      const expected=cases[input.selectedIndex][2];
      receipt.textContent=(prediction.value===expected?'Your prediction matches. ':'Compare the prediction with the result. ')+(expected==='Unable to assess'?'Unable to assess Q21. The required heading is missing. Ask for the file with the Q21 answer.':expected+'. Exclude the heading and count the five answer words.');
    };
    function load(){file.textContent=cases[input.selectedIndex][1];prediction.selectedIndex=0;receipt.textContent='';}
    input.addEventListener('change',load);load();button(mount,'Run the rule',run);
    ui.link(mount,'Compare the actual unlabelled file','../videos/examples/05d-unlabelled.txt');
  };

  lessons['05d.3'] = (mount, ui) => {
    const field=group(mount,'Prepare the reusable rule');
    const version=box(field,'Rule version','Fernway Q21 check v1');
    const owner=box(field,'Who maintains the limits?');
    const rule=ui.field(field,'Instruction to give a colleague or paste into a fresh chat', 'Split the heading from its answer. Count whitespace-delimited answer words. For the specimen, require Q21 and apply a 4-word limit. If the heading or answer is missing, report unable to assess and name the missing input. For the full Humanity AI draft require Q20a=50, Q21=200, Q22=200, Q23=150 and Q24=200. Lead with the community and preserve the applicant’s evidence and voice.');
    const tests=group(mount,'Reproduce the check independently');
    ui.source(tests,'Two fixtures · use the same saved instruction',[['Headed file','Q21. Explain your plan. / Residents choose the meeting dates.'],['Wrong file','Agenda: Welcome / Budget update / Next meeting.']]);
    const observation=['Headed file result','Agenda result'].map(name=>select(tests,name,['Awaiting replay','5 words · 1 over','Unable to assess · Q21 heading missing','Other result']));
    const notes=ui.field(tests,'Record any difference in the colleague’s or fresh chat’s wording.');
    const result=status(mount);
    const slip=element('pre');slip.style.whiteSpace='pre-wrap';mount.append(slip);
    clearAfterEdit(mount,result,slip);
    button(mount,'Prepare my handoff',()=>{
      if(!version.value.trim()||!owner.value.trim()||!rule.value.trim()){result.textContent='Add the rule, its version and the person who maintains it.';slip.textContent='';return;}
      const state=observation.some(s=>s.selectedIndex===0)?'Independent replay pending':observation[0].selectedIndex===1&&observation[1].selectedIndex===2?'Both expected outcomes reproduced in your replay':'Review the discrepancy before reuse';
      result.textContent=state+'.';
      slip.textContent=[version.value.trim(),'Maintainer: '+owner.value.trim(),rule.value.trim(),...observation.map((s,i)=>['Headed file','Agenda'][i]+': '+s.value),notes.value.trim(),state].filter(Boolean).join('\n');
    });
    ui.link(mount,'Open the house style','../kit/grant-editor/references/house-style.md');
  };

  const awards=[
    {id:'0219101',type:'Contract Interagency Agreement',obligated:25370724,estimate:1093793},
    {id:'2437807',type:'Standard Grant',obligated:24486,estimate:24486}
  ];
  lessons['05f.1'] = (mount, ui) => {
    table(mount,'Two NSF records in the course export',['Award ID','Instrument','Obligated','Estimated'],awards.map(a=>[a.id,a.type,money(a.obligated),money(a.estimate)]));
    const scope=select(mount,'Board question',['Standard grant dollars','Both instruments']);
    const panel=element('div');mount.append(panel);
    const result=status(mount);
    const maximum=awards.reduce((sum,a)=>sum+a.obligated,0);
    function show() {
      resetContent(panel);
      const active=awards.filter(a=>scope.selectedIndex===1||a.type==='Standard Grant');
      const total=active.reduce((sum,a)=>sum+a.obligated,0);
      const bar=element('meter');bar.min=0;bar.max=maximum;bar.value=total;bar.setAttribute('aria-label','Selected obligations on the same $25,395,210 scale');bar.style.width='100%';panel.append(bar);
      result.textContent=money(total)+' obligated · '+active.map(a=>a.id).join(' + ')+'. '+(active.length===1?'The one standard grant is smaller than one tenth of one percent of the two-record total.':'One contract agreement and one standard grant contribute to this total.');
    }
    scope.addEventListener('change',show);show();ui.link(mount,'Open the NSF award export (CSV)',awardFile);
  };

  lessons['05f.2'] = (mount, ui) => {
    const t=element('table');t.className='evidence-calendar';t.style.tableLayout='fixed';t.style.width='100%';t.append(element('caption','June 2026 · synthetic daily impressions'));
    const head=t.createTHead().insertRow();for(const day of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']){const th=element('th',day);th.scope='col';head.append(th);}
    const body=t.createTBody();
    mount.append(t);
    const dateInfo=status(mount);
    const compare=drawer(mount,'Compare January 1–October 31 totals');
    const compareText=element('p','Find the missing June date to open the reconciliation.');compare.append(compareText);
    const picks=[];
    for(let week=0;week<5;week++){
      const tr=body.insertRow();
      for(let weekday=0;weekday<7;weekday++){
        const day=1+week*7+weekday, cell=tr.insertCell();
        if(day>30)continue;
        const value=june[day-1];
        const dayButton=button(cell,String(day),()=>{
          picks.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===day-1)));
          dateInfo.textContent='June '+day+' · '+(value===undefined?'no daily row. The observation is unknown.':number(value)+' synthetic impressions.');
          if(value===undefined){
            compare.open=true;
            compareText.textContent=number(totals.daily)+' across '+totals.rows+' recorded days. DISCOVERY reports '+number(totals.summary)+'. Difference: '+number(totals.summary-totals.daily)+'. This arithmetic difference is not a measured value for June 30.';
          }
        });
        dayButton.setAttribute('aria-label','June '+day+(value===undefined?' · no row':' · inspect impressions'));
        dayButton.setAttribute('aria-pressed','false');
        dayButton.style.cssText='width:100%;min-width:0;padding-inline:0';
        if(value===undefined)dayButton.style.textDecoration='underline dotted';
        picks.push(dayButton);
      }
    }
    ui.pick(mount,'Which figure can appear as an observed June 30 value?',[
      ['0','A zero requires a recorded observation. The dated row is missing.'],
      [number(totals.summary-totals.daily),'The difference between two workbook totals is computable. The missing day itself has no recorded value.'],
      ['Unknown','Leave June 30 missing. Label any reported totals as synthetic.']
    ]);
    ui.link(mount,'Inspect DISCOVERY and ENGAGEMENT in the synthetic workbook',workbook);
  };

  lessons['05f.3'] = (mount, ui) => {
    ui.field(mount,'Before opening the sources, plan the slide. What is the board’s question, and what will you check?');
    const claims=[
      {name:'$25,395,210 in research grants',record:'0219101 and 2437807',field:'transType and fundsObligatedAmt',row:'Contract agreement $25,370,724 + standard grant $24,486.',status:'Revise',reason:'The dollars are obligations across two different instruments.',src:awardFile},
      {name:'$24,486 obligated on the standard grant',record:'2437807',field:'transType and fundsObligatedAmt',row:'Standard Grant · fundsObligatedAmt 24486.',status:'Retain',reason:'Keep the instrument, field and two-record sample scope visible.',src:awardFile},
      {name:'332,540 actual program impressions',record:'DISCOVERY · January–October 2026',field:'Impressions and workbook note',row:'Impressions 332540. Every analytics value is synthetic.',status:'Revise',reason:'The workbook reports synthetic impressions. It cannot establish real program reach.',src:workbook},
      {name:'The workshop was “held on September 18-19, 2024, in Washington, DC.”',record:'2437807',field:'outcomes_report_text_first4000chars',row:'The Open Research Community Accelerator (ORCA) organized the “Dynamic Convergence” Workshop on Open Science, held on September 18-19, 2024, in Washington, DC.',status:'Retain',reason:'Attribute occurrence and location to the grantee’s outcomes report.',src:awardFile},
      {name:'The recommender is already deployed because “ICPSR is planning to add that algorithm”',record:'2121789',field:'outcomes_report_text_first4000chars',row:'ICPSR is planning to add that algorithm to its existing search options.',status:'Revise',reason:'The quoted words describe a plan for this algorithm. Ask for later deployment evidence to report it as complete.',src:awardFile}
    ];
    const decisions=[];
    for(const claim of claims) {
      const d=drawer(mount,claim.name);
      ui.source(d,claim.record,[[claim.field,claim.row]]);
      ui.link(d,'Inspect source file',claim.src);
      const choice=select(d,'Decision for this line',['Awaiting review','Retain','Revise']);
      const feedback=status(d);
      choice.addEventListener('change',()=>{feedback.textContent=choice.selectedIndex===0?'':(choice.value===claim.status?'Supported. ':'Recheck the wording. ')+claim.reason;});
      decisions.push(choice);
    }
    const headline=ui.field(mount,'Corrected headline');
    const caveat=ui.field(mount,'Caveat the board needs to see');
    const result=status(mount);
    const handoff=element('div');mount.append(handoff);
    clearAfterEdit(mount,result,handoff);
    button(mount,'Prepare the board-packet handoff',()=>{
      resetContent(handoff);
      const missing=decisions.filter(c=>c.selectedIndex===0).length;
      if(missing||!headline.value.trim()||!caveat.value.trim()){result.textContent=missing+' source decisions still open. Include a headline and caveat before handoff.';return;}
      const recheck=decisions.filter((c,i)=>c.value!==claims[i].status).length;
      result.textContent=recheck?recheck+' lines differ from the worked review. Open those sources before clearing the draft.':'Source review complete. The board-packet reviewer can check each line.';
      ui.source(handoff,'Internal board-packet review',[['Edited headline',headline.value.trim()],['Caveat',caveat.value.trim()],...claims.map((c,i)=>[c.record+' · '+c.field,decisions[i].value+' · '+c.name])]);
    });
  };
})();
