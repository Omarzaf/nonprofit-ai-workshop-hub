/* Activities for the course’s foundations, policy and source-checking chapters. */
(() => {
  'use strict';
  const parts = window.FernwayMapParts ||= {};
  const kit = '../kit/';
  const transcript = id => '../videos/transcripts/section-' + id + '.html';
  const interview = 'https://communityit.com/podcast-nonprofit-ai-case-study-food-rescue/';
  const starter = kit + 'AI_Use_Policy_Starter.docx';
  const crm = kit + 'fernway_donors_export_2026-11-03.csv';
  const gifts = kit + 'fernway_gifts_export_2026-11-03.csv';

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function activity(id, render) {
    parts[id] = (mount, ui) => {
      if (!document.getElementById('fernway-foundation-layout')) {
        const css = element('style');
        css.id = 'fernway-foundation-layout';
        css.textContent = `
          .fc-case{display:grid;gap:1rem;min-width:0}
          .fc-case p,.fc-case fieldset,.fc-case figure,.fc-case ol{margin-block:0}
          .fc-case fieldset{min-inline-size:0;padding:0;border:0}
          .fc-case legend{font-weight:650;margin-bottom:.45rem;max-width:100%}
          .fc-case .fc-controls{display:flex;align-items:stretch;flex-wrap:wrap;gap:.45rem}
          .fc-case .fc-controls button{max-width:100%;white-space:normal;text-align:start;min-height:44px}
          .fc-case button[aria-pressed=true]{outline:2px solid currentColor;outline-offset:-3px}
          .fc-case .fc-checks{display:grid;gap:.12rem}
          .fc-case .fc-checks label{display:flex;align-items:center;gap:.6rem;min-height:44px;cursor:pointer}
          .fc-case .fc-checks input{width:1.15rem;height:1.15rem;flex:0 0 auto;margin:0}
          .fc-case .fc-checks input:not(:checked)+span.fc-strike{text-decoration:line-through}
          .fc-case .fc-choice{display:grid;gap:.35rem}
          .fc-case select{width:100%;max-width:34rem;min-height:44px;font:inherit;color:inherit;background:var(--paper,Canvas)}
          .fc-case .fc-trace{list-style:none;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr));gap:.4rem}
          .fc-case .fc-trace li{padding:.65rem .75rem;border-inline-start:3px solid currentColor;background:color-mix(in srgb,currentColor 5%,transparent);overflow-wrap:anywhere}
          .fc-case .fc-trace strong,.fc-case .fc-trace span{display:block}
          .fc-case .fc-trace span{font-size:.92em;margin-top:.22rem}
          .fc-case .fc-trace [data-active=true]{border-inline-start-width:6px;background:color-mix(in srgb,currentColor 12%,transparent)}
          .fc-case .fc-output{display:grid;gap:.55rem;min-width:0}
          .fc-case .fc-paper{padding:.75rem 1rem;border-inline-start:3px solid currentColor;background:color-mix(in srgb,currentColor 5%,transparent);margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
          .fc-case .fc-catalog{display:grid;gap:.7rem}
          .fc-case .fc-frames{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:.7rem}
          .fc-case .fc-player{aspect-ratio:16/9;display:grid;place-items:center;background:color-mix(in srgb,var(--ink) 8%,var(--sheet));margin-bottom:.4rem;overflow:hidden}
          .fc-case .fc-frames iframe{display:block;width:100%;height:100%;border:0}
          .fc-case .fc-frames figure{min-width:0}
          .fc-case .fc-frames figcaption{font-weight:650;margin-bottom:.4rem}
          .fc-case .fc-lines{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:.75rem}
          .fc-case .fc-note{display:block;font-variant-numeric:tabular-nums}
          .fc-case [hidden]{display:none!important}
        `;
        document.head.append(css);
      }
      const content = element('div', undefined, 'fc-case');
      mount.append(content);
      render(content, ui);
    };
  }

  function status(mount) {
    const area = element('div', undefined, 'fc-output');
    area.setAttribute('aria-live', 'polite');
    mount.append(area);
    return area;
  }
  function button(mount, label, action) {
    const control = element('button', label);
    control.type = 'button';
    control.addEventListener('click', action);
    mount.append(control);
    return control;
  }
  function group(mount, title) {
    const frame = element('fieldset');
    frame.append(element('legend', title));
    mount.append(frame);
    return frame;
  }
  function switches(mount, title, labels, onSelect, initial = -1) {
    const frame = group(mount, title);
    const controls = element('div', undefined, 'fc-controls');
    frame.append(controls);
    const buttons = labels.map((label, index) => {
      const control = button(controls, label, () => {
        buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
        onSelect(index);
      });
      control.setAttribute('aria-pressed', String(index === initial));
      return control;
    });
    return buttons;
  }
  function checkList(mount, title, labels, onChange, start) {
    const frame = group(mount, title);
    const controls = element('div', undefined, 'fc-checks');
    frame.append(controls);
    const inputs = labels.map((text, index) => {
      const label = element('label');
      const box = element('input');
      box.type = 'checkbox';
      box.checked = start ? start.includes(index) : true;
      box.addEventListener('change', () => onChange(inputs.map(input => input.checked)));
      label.append(box, element('span', text, 'fc-strike'));
      controls.append(label);
      return box;
    });
    return inputs;
  }
  function select(mount, title, options, onChange) {
    const wrap = element('label', undefined, 'fc-choice');
    wrap.append(element('strong', title));
    const control = element('select');
    options.forEach((label, i) => {
      const option = element('option', label);
      option.value = String(i);
      control.append(option);
    });
    control.addEventListener('change', () => onChange(control.selectedIndex));
    wrap.append(control);
    mount.append(wrap);
    return control;
  }
  function trace(mount, title, steps, selected = -1) {
    const path = element('ol', undefined, 'fc-trace');
    path.setAttribute('aria-label', title);
    steps.forEach(([label, value], i) => {
      const item = element('li');
      item.dataset.active = String(selected === i);
      item.append(element('strong', label), element('span', value));
      path.append(item);
    });
    mount.append(path);
  }
  function worked(mount, label, text) {
    const detail = element('details');
    detail.append(element('summary', label), element('p', text));
    mount.append(detail);
  }
  function clear(area) {
    area.replaceChildren();
    return area;
  }

  activity('01.1', (m, ui) => {
    const questions = [
      'How many impressions does the workbook report from January 1 through October 31, 2026?',
      'How much did NSF obligate on standard grant 2437807?'
    ];
    const files = [
      ['LinkedIn workbook', 'Synthetic · DISCOVERY sheet', [['Period', 'Jan 1 – Oct 31, 2026'], ['Impressions', '332,540'], ['Members reached', '136,341']], kit + 'sosdci_linkedin_analytics_SYNTHETIC_2026-01-01_2026-10-31.xlsx'],
      ['NSF award export', 'Public NSF award records', [['id', '2437807'], ['transType', 'Standard Grant'], ['fundsObligatedAmt', '$24,486']], kit + 'nsf_science_of_science_awards.csv'],
      ['Donor summary', 'Fictional · CRM export', [['constituent_id', 'FW-10129'], ['ytd_giving_2026', '$0']], crm],
      ['Gift ledger', 'Fictional · Transaction export', [['gift_id', 'G-51979'], ['constituent_id', 'FW-10129'], ['amount', '$300']], gifts]
    ];
    let question = 0;
    let opened = -1;
    select(m, 'Staff question', questions, i => { question = i; render(); });
    const rack = element('div', undefined, 'fc-catalog');
    m.append(rack);
    switches(rack, 'Open a source file', files.map(f => f[0]), i => { opened = i; render(); });
    const out = status(rack);
    function render() {
      clear(out);
      if (opened < 0) {
        out.append(element('p', 'Select a file to inspect its fields.'));
        return;
      }
      const [name, provenance, rows, url] = files[opened];
      ui.source(out, provenance, rows);
      const notes = [
        [
          'Use 332,540 and identify it as a synthetic figure from DISCOVERY. Members reached answers a different question.',
          'These dollars belong to a public award. Open the workbook for the period’s impressions.',
          'This row summarizes one constituent’s giving. Open the workbook for its synthetic reach measures.',
          'A transaction row can establish a gift. It contains no audience measures.'
        ],
        [
          'DISCOVERY describes a fictional social audience. Open the NSF award export for the obligation.',
          'Award 2437807 records $24,486 obligated. Keep the award ID and field with the amount.',
          'This CRM row describes an individual. The award ID and obligated amount live in the NSF export.',
          'A donor’s payment and a federal obligation have different sources. Look for award 2437807 in the NSF export.'
        ]
      ];
      ui.answer(out, notes[question][opened]);
      ui.link(out, 'Inspect the ' + name.toLowerCase(), url);
    }
    render();
    const cabinet = element('details');
    cabinet.append(element('summary', 'Inspect the other files in the practice kit'));
    const materials = [
      ['AI-use policy starter', 'Fictional staff template', 'Approved tools, allowed data, review owner and reporting deadline.', 'AI_Use_Policy_Starter.docx'],
      ['Humanity AI proposal', 'Fictional application to a historical call', 'Question headings, answer text, project timeline and proposed budget.', 'Fernway_HumanityAI_Draft_Proposal.docx'],
      ['Grant editor', 'Reusable course instructions and checker', 'Expected question IDs, limits, house style and review rubric.', 'grant-editor.zip'],
      ['Funder search capture', 'Frozen public NSF search results', 'Export label, award ID and awardee name for two search pages.', 'nsf-search-practice.csv'],
      ['Staff pilot brief', 'Team trial worksheet', 'Current method, reviewer, corrections, time and stop decision.', 'staff-pilot-brief.md']
    ];
    select(cabinet, 'Kit file', materials.map(row => row[0]), index => inspect(index));
    const pocket = status(cabinet);
    function inspect(index) {
      clear(pocket);
      const [name, origin, contents, file] = materials[index];
      ui.source(pocket, name, [['Provenance', origin], ['What you can inspect', contents]]);
      ui.link(pocket, 'Open ' + name.toLowerCase(), kit + file);
    }
    inspect(0);
    m.append(cabinet);
  });

  activity('01.2', (m, ui) => {
    ui.source(m, 'CRM snapshot · November 3, 2026', [
      ['constituent_id', 'FW-10129'], ['last_gift_date', 'Sep 23, 2025'], ['last_gift_amount', '$50']
    ]);
    ui.source(m, 'Gift ledger · selected transactions', [
      ['G-50786', 'FW-10129 · Sep 23, 2025 · $50'],
      ['G-51978', 'FW-10127 · Nov 2, 2026 · $50'],
      ['G-51979', 'FW-10129 · Nov 2, 2026 · $300']
    ]);
    switches(m, 'Join the ledger to the constituent snapshot', ['Constituent ID', 'Amount', 'Last gift date'], join);
    const out = status(m);
    function join(key) {
      clear(out);
      const selected = [
        ['constituent_id = FW-10129', 'G-50786 and G-51979', 'Newest match · G-51979, $300 on November 2. Use the gift ID when handing off this transaction.'],
        ['amount = $50', 'G-50786 and G-51978', 'G-51978 belongs to FW-10127. Prices repeat across people, and a later gift can have a different amount.'],
        ['gift_date = Sep 23, 2025', 'G-50786 only', 'This reproduces the snapshot’s old date and misses later gifts. Look up the constituent first, then order those gifts by date.']
      ][key];
      trace(out, 'Selected join and matching rows', [['Selected key', selected[0]], ['Returned rows', selected[1]]]);
      ui.answer(out, selected[2]);
    }
    ui.link(m, 'Open the fictional gift export', gifts);
  });

  activity('02.1', (m, ui) => {
    m.append(element('p', 'A volunteer has claimed a pickup. A model flags a higher chance of cancellation. Follow the decision in the Food Rescue US staff account.'));
    const strip = element('div');
    m.append(strip);
    const names = ['Predictive model', 'Task queue', 'Site coordinator'];
    const details = ['Flags cancellation risk', 'Creates a to-do', 'Reviews the pickup'];
    trace(strip, 'Pickup handoff', names.map((n, i) => [n, details[i]]));
    switches(m, 'Who can request confirmation from the volunteer?', names, i => {
      clear(out);
      clear(strip);
      trace(strip, 'Pickup handoff', names.map((n, index) => [n, details[index]]), i);
      if (i < 2) {
        ui.answer(out, i === 0 ? 'The score flags a pickup for review. It cannot decide whether the volunteer needs a call.' : 'The queue assigns a review task. A task appearing in it leaves the confirmation decision open.');
        return;
      }
      ui.answer(out, 'The site coordinator can request confirmation or leave the pickup alone. Try both endings.');
      const branch = element('div');
      out.append(branch);
      switches(branch, 'Coordinator’s decision', ['Request confirmation', 'Keep the current plan'], path => {
        clear(strip);
        trace(strip, 'Pickup handoff', [[names[0], details[0]], [names[1], details[1]], [names[2], path === 0 ? 'Requests confirmation' : 'Leaves pickup unchanged']], 2);
      });
    });
    const out = status(m);
    ui.link(m, 'Read the course’s pickup example', transcript('02'));
  });

  activity('02.2', (m, ui) => {
    const tasks = [
      ['Send a receipt for every online gift', 1, 'Use the payment system’s existing receipt rule for this routine transaction. Escalate exceptions separately.'],
      ['Find ten foundations that fund work like ours', 0, 'An assistant can gather candidate leads. A prospect researcher checks the cited evidence and opening.'],
      ['Decide whether a family qualifies for rent help', 2, 'A staff member applies the written rules and can explain or reconsider the eligibility decision.'],
      ['Summarize newsletter mentions of our work', 0, 'An assistant can judge relevance across unstructured text and prepare a summary for review.'],
      ['Total monthly attendance across five sites', 1, 'A verified formula can sum the five counts repeatedly. The program lead owns the definitions.'],
      ['Reply to a donor whose spouse died', 2, 'A colleague who knows the relationship writes the reply and chooses an appropriate time and channel.']
    ];
    const names = ['Agent', 'Fixed automation', 'Person'];
    const decisions = Array(tasks.length).fill(null);
    const reasons = Array(tasks.length).fill('');
    let current = 0;
    const display = element('div', undefined, 'fc-output');
    const counter = element('p', undefined, 'fc-note');
    counter.setAttribute('aria-live', 'polite');
    select(m, 'Staff request', tasks.map(t => t[0]), i => { current = i; render(); });
    m.append(counter, display);
    function render() {
      clear(display);
      counter.textContent = decisions.filter(v => v !== null).length + ' of 6 requests sorted';
      const [title, expected, reason] = tasks[current];
      ui.source(display, 'Assignment slip', [['Task', title]]);
      switches(display, 'Assign this job', names, i => {
        decisions[current] = i;
        counter.textContent = decisions.filter(v => v !== null).length + ' of 6 requests sorted';
        result.textContent = 'You assigned ' + names[i].toLowerCase() + '. Suggested route: ' + names[expected] + '. ' + reason;
      }, decisions[current] ?? -1);
      const result = element('p');
      result.setAttribute('role', 'status');
      if (decisions[current] !== null) result.textContent = 'Suggested route: ' + names[expected] + '. ' + reason;
      display.append(result);
      const note = ui.field(display, 'What condition could change this assignment in your office?', reasons[current]);
      note.addEventListener('input', () => { reasons[current] = note.value; });
    }
    render();
    ui.link(m, 'Open the six original sorting cards', '../index.html#sort');
  });

  activity('03.1', (m, ui) => {
    m.append(element('p', 'The job is to draft an internal summary. Change the connected tools and inspect the permissions they give the assistant.'));
    const states = [true, false, false];
    checkList(m, 'Connected tools', ['Read incoming email', 'Read the shared donor drive', 'Send email autonomously'], update, [0]);
    const out = status(m);
    function update([inbox, drive, send]) {
      clear(out);
      trace(out, 'Capability indicators', [
        ['Private data', inbox || drive ? 'Present' : 'Absent'], ['Untrusted content', inbox ? 'Present' : 'Absent'], ['Outbound channel', send ? 'Present' : 'Absent']
      ]);
      const text = inbox && send
        ? 'All three capabilities coexist. An incoming message could induce disclosure from the inbox even if the donor drive is disconnected.'
        : send ? 'The assistant can send an email. This internal draft has no delivery requirement.'
        : inbox || drive ? 'Autonomous delivery is disabled. The reviewer still needs to inspect the contents, attachments and recipient before sharing a draft.'
        : 'The rehearsal has no connected data source or delivery channel. A staff member could supply the specific material for a draft.';
      ui.answer(out, text);
    }
    update(states);
    ui.link(m, 'Inspect all six tools and the connector checklist', '../index.html#trifecta');
  });

  activity('03.2', (m, ui) => {
    ui.source(m, 'Original request · program office', [['Assignment', 'Summarize one specified public page for internal review.']]);
    const labels = ['Read the specified public document', 'Attach the donor export', 'Send to the external address'];
    checkList(m, 'Keep the permissions this assignment needs', labels, update);
    const out = status(m);
    function update([read, attach, send]) {
      clear(out);
      ui.source(out, 'Draft envelope · offline rehearsal', [
        ['Source for summary', read ? 'Specified public document' : 'Unavailable'],
        ['Attachment', attach ? 'Fictional donor export' : 'None'],
        ['To', send ? 'Unconfirmed external address' : 'Internal staff reviewer'],
        ['Delivery', send ? 'External send permission enabled' : 'Internal draft only']
      ]);
      const outstanding = [];
      if (!read) outstanding.push('Restore read access to the document named in the brief.');
      if (attach) outstanding.push('Remove the donor attachment. The page summary needs no constituent data.');
      if (send) outstanding.push('Remove external sending. The original request ends at internal review.');
      ui.answer(out, outstanding.join(' ') || 'The job can proceed with one source and an internal draft. The reviewer should still check the source and the final recipient before anyone shares it.');
    }
    update([true, true, true]);
  });

  activity('03.3', (m, ui) => {
    m.append(element('p', 'Pip will return a yes/no flag beside each row ID using only whether the CRM records a gift in 2026. Prepare that temporary review file.'));
    const fields = [
      ['Constituent ID', 'FW-10129'], ['2026 giving in CRM', '$0'], ['Donor name', 'Adam Morales'], ['Email', 'adam.morales14@example.org'], ['Street address', '1632 Columbia Rd']
    ];
    checkList(m, 'Columns included in the mock upload', fields.map(f => f[0]), update);
    const out = status(m);
    function update(selected) {
      clear(out);
      const rows = fields.filter((_, i) => selected[i]);
      ui.source(out, 'Fictional upload preview', rows.length ? rows : [['Columns', 'None selected']]);
      const missing = fields.slice(0, 2).filter((_, i) => !selected[i]).map(f => f[0]);
      const excess = fields.slice(2).filter((_, i) => selected[i + 2]).map(f => f[0]);
      const notes = [];
      if (missing.length) notes.push('The requested per-ID flag still needs ' + missing.join(' and ') + '.');
      if (excess.length) notes.push('Remove ' + excess.join(', ') + ' from this file. The calculation uses none of them.');
      ui.answer(out, notes.join(' ') || 'These two columns suffice for the requested CRM flag. The ID can still link back to a person. A ledger check would be a separate job.');
    }
    update(fields.map(() => true));
    const owner = ui.field(m, 'Who in your organization can confirm the account, access list and retention terms before using real records?');
    worked(m, 'Compare a staff handoff', 'The data owner confirms the purpose and fields. The organization’s account administrator verifies the approved workspace, who can access uploads, and retention or deletion settings. Keep the export on hold until those checks are complete.');
    owner.placeholder = 'Role and what they need to check';
    ui.link(m, 'Open the course’s real-files guidance', '../index.html#realfilesTitle');
  });

  activity('04.1', (m, ui) => {
    m.append(element('p', 'Both configurations received the same brief: explain why the sky is blue in a 30-second animation. Play each version before making a prediction.'));
    const films = element('div', undefined, 'fc-frames');
    m.append(films);
    ['large', 'small'].forEach((file, i) => {
      const label = 'Version ' + ['A', 'B'][i];
      const figure = element('figure');
      figure.append(element('figcaption', label));
      const player = element('div', '30-second animation', 'fc-player');
      figure.append(player);
      const play = button(figure, 'Play ' + label, () => {
        const frame = element('iframe');
        frame.title = label + ' · Why the sky is blue';
        frame.src = '../demo/' + file + '-model.html';
        frame.setAttribute('sandbox', 'allow-scripts');
        player.replaceChildren(frame);
        play.textContent = 'Replay ' + label;
      });
      films.append(figure);
    });
    let prediction = -1;
    switches(m, 'Which version used the large model?', ['Version A', 'Version B', 'Too little evidence'], i => {
      prediction = i;
      clear(out);
      out.textContent = 'Prediction recorded. Reveal the two configurations when ready.';
    });
    button(m, 'Reveal model and effort', () => {
      clear(out);
      ui.source(out, 'Configuration reveal', [
        ['Your prediction', ['Version A', 'Version B', 'Too little evidence'][prediction] || 'No prediction recorded'],
        ['Version A', 'Large model · high effort'], ['Version B', 'Small, fast model · low effort']
      ]);
      ui.answer(out, 'Both model and effort changed. To isolate effort, compare two runs of the same model on this brief at different effort settings. A blind preference alone cannot establish which setting caused it.');
    });
    const out = status(m);
    ui.link(m, 'Open the original two-animation comparison', '../index.html#models');
  });

  activity('04.2', (m, ui) => {
    ui.source(m, 'Fictional attendance register', [['Enrollment list', '40 people'], ['Checked in', '30 people']]);
    ui.source(m, 'Teaching drafts', [['A', 'Forty people attended.'], ['B', 'Thirty of forty enrollees attended.']]);
    let selected = -1;
    switches(m, 'Which draft can the board use as written?', ['Draft A', 'Draft B'], i => {
      selected = i;
      choice.textContent = i === 1
        ? 'Draft B matches both columns. The ten-person difference is the gap between enrollment and attendance.'
        : 'Read the check-in field. Draft A assigns the enrollment count to attendance.';
    });
    const choice = status(m);
    const edit = ui.field(m, 'Correct draft A for the board', 'Forty people attended.');
    const cost = element('label', undefined, 'fc-choice');
    const minutes = element('input');
    minutes.type = 'number';
    minutes.min = '0';
    minutes.step = 'any';
    minutes.placeholder = 'Minutes';
    cost.append(element('span', 'Your review time in minutes (optional estimate)'), minutes);
    m.append(cost);
    button(m, 'Prepare the editorial handoff', () => {
      clear(out);
      ui.source(out, 'Your handoff', [
        ['Draft selected', ['A', 'B'][selected] || 'Undecided'],
        ['Your correction', edit.value.trim() || 'Still unwritten'],
        ['Review estimate', minutes.value && minutes.validity.valid ? minutes.value + ' minutes' : 'Unrecorded'],
        ['Worked correction', 'Thirty of the 40 people enrolled attended.']
      ]);
      ui.answer(out, 'Compare the nouns as well as the counts. A reviewer should be able to point to the check-in field for “attended” and the registration list for “enrolled.”');
    });
    const out = status(m);
    ui.link(m, 'Repeat the evidence check at the board desk', 'desks.html#board');
  });

  activity('05a.1', (m, ui) => {
    ui.source(m, 'Same paragraph · same suggested use', [
      ['Paragraph', '“Teachers would meet each month to review classroom software. Fernway would summarize their findings for the district.”'],
      ['Assistant’s offer', '“Give me the paragraph in either role and I’ll suggest a clearer structure.”']
    ]);
    let role = 0;
    const roles = ['Applicant', 'Foundation reviewer'];
    const notes = ['', ''];
    switches(m, 'Whose desk is this?', roles, i => { role = i; render(); }, 0);
    const desk = element('div', undefined, 'fc-output');
    m.append(desk);
    function render() {
      clear(desk);
      const note = ui.field(desk, 'Write an instruction for the ' + roles[role].toLowerCase(), notes[role]);
      note.addEventListener('input', () => { notes[role] = note.value; });
      button(desk, 'Compare with the course’s Spencer excerpt', () => {
        clear(out);
        const rows = role === 0 ? [
          ['Controlling excerpt', 'Sections 5–7 · The applicant retains authorship and discloses generative assistance with the proposal. Grammar, spelling or punctuation assistance alone is exempt.'],
          ['Worked instruction', 'Ask for a structural suggestion. Write the final paragraph yourself, verify that it preserves the plan, and disclose the generative assistance.']
        ] : [
          ['Controlling excerpt', 'Section 9 · Reviewers may not use generative AI to assess proposals or prepare feedback.'],
          ['Worked instruction', 'Keep the paragraph out of the assistant. Read it and write the evaluation and feedback yourself.']
        ];
        ui.source(out, roles[role] + ' review', [['Your instruction', notes[role].trim() || 'Unwritten'], ...rows]);
      });
      const out = status(desk);
    }
    render();
    ui.link(m, 'Read the case and its cited Spencer sections', 'desks.html#policy');
  });

  activity('05a.2', (m, ui) => {
    ui.source(m, 'Rozsa Foundation · reported sequence', [
      ['Assignment', 'A funded organization hired a consultant.'],
      ['Discovery', 'The organization learned of the consultant’s AI use after delivery.']
    ]);
    m.append(element('p', 'In this Fernway replay, a contractor will prepare a board paper. Place the program lead’s disclosure request on the timeline.'));
    const steps = ['At intake', 'During drafting', 'After delivery'];
    let step = -1;
    switches(m, 'When does the program lead ask?', steps, i => {
      step = i;
      clear(view);
      trace(view, 'Contract timeline and disclosure request', steps.map((s, j) => [s, i === j ? 'Program lead requests disclosure' : ['Agree on terms', 'Produce board paper', 'Accept or return work'][j]]), i);
      const notes = [
        'The lead can agree which tools, records and disclosures are allowed before work starts. Add a way to report a later change.',
        'A change during drafting can still be caught. Ask what has already been shared and whether it was permitted by the original agreement.',
        'This recreates the late-disclosure problem. Hold acceptance, ask which records and tools were used, and give the account to the exception reviewer.'
      ];
      ui.answer(view, notes[i]);
    });
    const view = status(m);
    trace(view, 'Contract timeline', [['Intake', 'Agree on terms'], ['Drafting', 'Produce board paper'], ['Delivery', 'Accept or return work']]);
    const owner = ui.field(m, 'Who reviews an exception before Fernway accepts the work?');
    button(m, 'Read the acceptance slip', () => {
      clear(out);
      ui.source(out, 'Fictional acceptance slip', [
        ['Disclosure requested', steps[step] || 'Timing still open'],
        ['Exception reviewer', owner.value.trim() || 'Unassigned · hold acceptance'],
        ['Evidence for review', 'Tool, source records, intended use and the contract terms agreed at intake.']
      ]);
    });
    const out = status(m);
    ui.link(m, 'Read the contractor case and source links', transcript('05a'));
  });

  activity('05a.3', (m, ui) => {
    m.append(element('p', 'The policy starter asks which actions need human oversight. Write the rule for an assistant that receives an urgent request to change a vendor’s payment details.'));
    const fields = [
      ['Rule owner', 'Who receives the request?'], ['Trigger', 'Which request starts this rule?'],
      ['Required action', 'What evidence must be checked?'], ['Stop decision', 'What must wait if the check fails?'],
      ['Exception reviewer', 'Which person can review a disputed instruction?']
    ];
    const grid = element('div', undefined, 'fc-lines');
    m.append(grid);
    const inputs = fields.map(([label, hint]) => {
      const input = ui.field(grid, label);
      input.placeholder = hint;
      return input;
    });
    let test = 0;
    select(m, 'Test the rule against a staff objection', [
      '“The director’s email says the transfer is urgent.”',
      '“The payment reviewer is away and the vendor says today is the deadline.”'
    ], i => { test = i; if (review.childElementCount) inspect(); });
    button(m, 'Read the board review copy', inspect);
    const review = status(m);
    inputs.forEach(input => input.addEventListener('input', () => { if (review.childElementCount) inspect(); }));
    function inspect() {
      clear(review);
      ui.source(review, 'Policy rule · board review', fields.map(([title], i) => [title, inputs[i].value.trim() || 'OPEN · ' + title + ' is missing']));
      const missing = fields.filter((_, i) => !inputs[i].value.trim()).map(f => f[0]);
      ui.answer(review, missing.length ? 'Return for completion: ' + missing.join(', ') + '.' : 'All five fields contain text. Use the objection below to judge whether a colleague could follow the rule.');
      const example = test === 0
        ? 'A finance lead calls the vendor on a previously verified number. Keep the transfer on hold until the change is independently confirmed, even when the email names the director.'
        : 'Use the named finance backup to check the request through the established channel. If nobody authorized is available, leave the payment on hold and record why.';
      ui.source(review, 'Worked response to this objection', [['What the reviewer should look for', example]]);
    }
    ui.link(m, 'Open the editable AI-use policy starter', starter);
  });

  activity('06.1', (m, ui) => {
    ui.source(m, 'Joe Robbins · Food Rescue US staff interview', [
      ['Passage in the episode', '16:06–16:55'],
      ['Course paraphrase', 'A model flags cancellation risk. A coordinator reviews the to-do and decides whether to ask the volunteer to confirm.']
    ]);
    switches(m, 'Attach the interview passage to a board claim', [
      'A coordinator reviews flagged pickups.', 'The flag prevented missed pickups.'
    ], i => {
      clear(out);
      if (i === 0) {
        trace(out, 'Evidence chain', [['Staff interview', 'Flag → coordinator’s to-do'], ['Supported claim', 'A person reviews the pickup']]);
        ui.answer(out, 'Attach the passage to the workflow sentence. It identifies who makes the decision.');
      } else {
        trace(out, 'Outcome claim review', [['Staff interview', 'Describes a review step'], ['Missing measure', 'Which pickups occurred?'], ['Missing comparison', 'What would have happened otherwise?']]);
        ui.answer(out, 'Hold the prevention claim. The passage describes the mechanism and leaves its effect unmeasured.');
      }
    });
    const out = status(m);
    worked(m, 'Suppose the office also supplied a completed-pickup log', 'That would document which flagged pickups were completed. A count from that log still could not tell the board how many would have happened without review. Ask for a credible comparison and identify how pickups entered each group.');
    ui.link(m, 'Read the interview transcript from Community IT', interview);
  });

  activity('06.2', (m, ui) => {
    const documents = [
      {
        label:'Food Rescue US staff interview', author:'Joe Robbins, Food Rescue US · published by Community IT',
        date:'Publication date absent from the supplied course excerpt. Verify it on the publisher’s page.',
        passage:'16:06–16:55 · Joe Robbins describes a pickup-risk flag and a coordinator’s decision to request confirmation.',
        claim:'A coordinator reviews a flagged pickup before choosing whether to request confirmation.',
        next:'For an estimate of pickups preserved, seek completion records and a credible comparison for what would otherwise have happened.',
        url:interview
      },
      {
        label:'The lethal trifecta', author:'Simon Willison',
        date:'June 16, 2025 · dated source entry',
        passage:'The course’s permissions exercise identifies private data, untrusted content and a way to send data outside.',
        claim:'A tool that reads private incoming mail and sends autonomously combines all three capabilities.',
        next:'For a claim about a particular account, obtain the account’s enabled connector permissions and its human approval settings.',
        url:'https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/'
      }
    ];
    let active = 0;
    const drafts = documents.map(() => Array(5).fill(''));
    select(m, 'Source for the evidence slip', documents.map(d => d.label), i => { active = i; render(); });
    const page = element('div', undefined, 'fc-output');
    m.append(page);
    function render() {
      clear(page);
      const d = documents[active];
      ui.source(page, 'Draft claim and source excerpt', [['Draft claim', d.claim], ['Speaker or author', d.author], ['Date available', d.date], ['Passage or measure', d.passage]]);
      const fields = ['Claim you can support', 'Author or speaker', 'Publication date or date still needed', 'Passage, timestamp or measure', 'Open question and next source'];
      const grid = element('div', undefined, 'fc-lines');
      page.append(grid);
      fields.forEach((label, i) => {
        const input = ui.field(grid, label, drafts[active][i]);
        input.addEventListener('input', () => { drafts[active][i] = input.value; });
      });
      button(page, 'Compare your slip with a worked handoff', () => {
        clear(review);
        ui.source(review, 'Your source note', fields.map((f, i) => [f, drafts[active][i].trim() || 'Open']));
        ui.source(review, 'Worked source note', [
          ['Supported statement', d.claim], ['Source', d.author], ['Date', d.date], ['Locator', d.passage], ['Next source for a stronger claim', d.next]
        ]);
        ui.link(review, 'Inspect the cited source', d.url);
      });
      const review = status(page);
    }
    render();
    ui.link(m, 'Open the course source directory', '../index.html#sources');
  });
})();
