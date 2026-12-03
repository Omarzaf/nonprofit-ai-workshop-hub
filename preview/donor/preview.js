'use strict';

const byId = (id) => document.getElementById(id);
const records = [...document.querySelectorAll('.record')];
const desk = byId('review-form');
const noteField = byId('handoff-note');
const actions = {
  keep: 'Keep for draft review',
  remove: 'Remove from this appeal',
  hold: 'Hold for verification',
};
const cases = [
  {
    id: 'FW-10249', decision: 'remove', field: 'Gift date', title: 'Stewardship has the next move.',
    evidence: 'G-51986 matches FW-10249. It records a stock gift received October 29, 2026, after the CRM’s last-gift date. The $0 CRM total misses a current-year gift.',
    next: 'Remove the draft from this appeal. Ask stewardship to reconcile the CRM and check the unacknowledged gift. Verify the security description and share count before preparing an acknowledgment. Keep the $2,500 ledger value internal.',
    wrong: { keep: 'A matching 2026 gift rules out a win-back draft.', hold: 'The missing share count affects acknowledgment. The matching constituent ID and receipt date already settle eligibility for this appeal.' },
  },
  {
    id: 'FW-10001', decision: 'keep', field: 'Gift date', title: 'The draft can go to the manager.',
    evidence: 'The CRM records a living constituent who gave $25 in 2025 and has no recorded contact restriction. G-50004 is the latest of four matching ledger entries. Each predates 2026.',
    next: 'Keep the draft for the fundraising manager’s review. Ask them to verify the intended audience, wording and permission before anyone sends it.',
    wrong: { remove: 'The last matching ledger gift was received September 5, 2025. It falls in the appeal’s eligible year.', hold: 'The complete matching ledger and the CRM supply all fields required by this appeal rule. The manager still reviews the letter.' },
  },
  {
    id: 'EX-C-17', decision: 'hold', field: 'Constituent', title: 'The records lead needs the crosswalk.',
    evidence: 'EX-G-81 records $40 received October 30, 2026, with no constituent ID. A matching dollar amount cannot link the row to EX-C-17. The import is also incomplete.',
    next: 'Hold the draft. Ask the records lead for an identity crosswalk and the complete matching ledger. Revisit eligibility after both are available.',
    wrong: { keep: 'The incomplete import cannot establish that this constituent had no 2026 gift.', remove: 'The $40 import row has no constituent ID. The amount alone cannot establish a 2026 gift from this person.' },
  },
];
const drafts = cases.map(() => ({ action: '', note: '', attempts: [], editing: true }));
const storageKey = 'fernway.donor-recut.drafts.v1';
let selected = 0;
let copyGeneration = 0;
document.documentElement.classList.add('has-js');

function saveWork() {
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(cases.map((c, i) => [c.id, drafts[i]]))));
  } catch { /* The exercise also works in memory when browser storage is unavailable. */ }
}

function restoreWork() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    for (const [i, task] of cases.entries()) {
      const draft = saved?.[task.id];
      if (!draft || typeof draft.note !== 'string' || !Array.isArray(draft.attempts)) continue;
      const attempts = draft.attempts.filter(attempt => attempt && Object.hasOwn(actions, attempt.action) && typeof attempt.note === 'string');
      drafts[i] = {
        action: Object.hasOwn(actions, draft.action) ? draft.action : (attempts.at(-1)?.action || ''), note: draft.note,
        attempts, editing: attempts.length === 0 || draft.editing !== false
      };
    }
  } catch { /* Ignore unavailable or malformed saved work. */ }
}

function caseUrl(path, id) {
  const url = new URL(path, location.href);
  url.searchParams.set('case', id);
  return url;
}

function plainText(node) {
  return node.textContent.replace(/\s+/g, ' ').trim();
}

function makePrompt(index) {
  const record = records[index];
  const table = record.querySelector('table');
  const headings = [...table.tHead.rows[0].cells].map((cell) => plainText(cell));
  const rows = [...table.tBodies[0].rows].map((row) => {
    const fields = [...row.cells].map((cell) => [...cell.childNodes].map((node) => plainText(node)).filter(Boolean).join(' — '));
    return `${fields[0]}: ${headings[1]}: ${fields[1]}. ${headings[2]}: ${fields[2]}.`;
  });
  return [
    'I am reviewing a fictional nonprofit win-back appeal as of November 3, 2026. Use only the packet below. Prepare an internal note for staff.',
    `Appeal rule: ${plainText(document.querySelector('.policy p'))}`,
    plainText(record.querySelector('.draft')).replace('Pip’s draft note', 'Pip’s draft: '),
    ...rows,
    plainText(record.querySelector('.coverage')),
    'Recommend one action: keep for draft review, remove from this appeal, or hold for verification. Name the decisive fields and dates, one missing fact if relevant, and the colleague and next action. Leave unknowns explicit. A staff member will review the evidence before action.',
  ].join('\n\n');
}

function renderDebrief() {
  const task = cases[selected];
  const draft = drafts[selected];
  const latest = draft.attempts.at(-1);
  const show = Boolean(latest) && !draft.editing;
  desk.hidden = show;
  byId('debrief').hidden = !show;
  if (!show) return;
  const matches = latest.action === task.decision;
  byId('feedback-title').textContent = matches ? task.title : 'Take another look at the record.';
  byId('result').textContent = matches ? `Your choice matches the appeal rule. ${task.evidence}` : `${task.wrong[latest.action]} ${task.evidence}`;
  byId('next-owner').textContent = task.next;
  byId('field-link').textContent = `Find the “${task.field}” row`;
  byId('attempts').replaceChildren(...draft.attempts.map((attempt, index) => {
    const item = document.createElement('li');
    const label = document.createElement('strong');
    const note = document.createElement('span');
    label.textContent = `${index === 0 ? 'First decision' : `Revision ${index}`} · ${actions[attempt.action]}`;
    note.textContent = attempt.note;
    item.append(label, note);
    return item;
  }));
  byId('next-case').textContent = selected + 1 === cases.length ? 'Return to first record' : 'Next record';
}

function showCase(index, { focusRecord = false, updateUrl = false } = {}) {
  ++copyGeneration;
  selected = index;
  const id = cases[index].id;
  byId('practice-id').textContent = id;
  if (!usingFallback) byId('film-text').href = caseUrl('film/recut-transcript.html', id);
  byId('compare-films').href = caseUrl('compare.html', id);
  if (updateUrl) {
    const url = caseUrl(location.href, id);
    url.hash = 'work';
    history.replaceState(history.state, '', url);
  }
  byId('case-select').value = String(index);
  records.forEach((record, position) => { record.hidden = position !== index; });
  const draft = drafts[index];
  for (const control of desk.elements.action) control.checked = control.value === draft.action;
  noteField.value = draft.note;
  noteField.setCustomValidity('');
  byId('prompt-text').value = makePrompt(index);
  byId('history').open = false;
  byId('handoff-fallback').hidden = true;
  byId('handoff-status').textContent = '';
  byId('prompt-status').textContent = '';
  for (const field of document.querySelectorAll('.decisive-field')) field.classList.remove('decisive-field');
  renderDebrief();
  if (focusRecord) {
    const heading = records[index].querySelector('h3');
    heading.tabIndex = -1;
    heading.focus();
  }
}

byId('case-select').addEventListener('change', (event) => showCase(Number(event.target.value), { focusRecord: true, updateUrl: true }));
desk.addEventListener('input', () => {
  drafts[selected].action = desk.elements.action.value;
  drafts[selected].note = noteField.value;
  noteField.setCustomValidity('');
  saveWork();
});
desk.addEventListener('submit', (event) => {
  event.preventDefault();
  const note = noteField.value.trim();
  if (!note) {
    noteField.setCustomValidity('Write the record or missing field and the next action for your colleague.');
    noteField.reportValidity();
    return;
  }
  const draft = drafts[selected];
  const action = desk.elements.action.value;
  draft.action = action;
  draft.note = note;
  draft.attempts.push({ action, note });
  draft.editing = false;
  ++copyGeneration;
  saveWork();
  renderDebrief();
  byId('feedback-title').focus();
});
byId('next-case').addEventListener('click', () => showCase((selected + 1) % cases.length, { focusRecord: true, updateUrl: true }));
byId('revise').addEventListener('click', () => {
  ++copyGeneration;
  drafts[selected].editing = true;
  byId('handoff-status').textContent = '';
  byId('handoff-fallback').hidden = true;
  saveWork();
  renderDebrief();
  desk.querySelector('input:checked').focus();
});
document.querySelector('.compare-records').addEventListener('click', event => {
  event.preventDefault();
  const heading = records[selected].querySelector('h3');
  heading.tabIndex = -1;
  heading.focus();
});
byId('field-link').addEventListener('click', event => {
  event.preventDefault();
  const cell = [...records[selected].querySelectorAll('th[scope="row"]')].find(th => th.textContent.trim() === cases[selected].field);
  cell.parentElement.classList.add('decisive-field');
  cell.tabIndex = -1;
  cell.focus();
});

async function copyText(text, fallback, status) {
  const request = ++copyGeneration;
  try {
    await navigator.clipboard.writeText(text);
    if (request === copyGeneration) status.textContent = 'Copied to clipboard.';
  } catch {
    if (request !== copyGeneration) return;
    fallback.hidden = false;
    fallback.value = text;
    fallback.focus();
    fallback.select();
    status.textContent = 'Text selected. Use your device’s Copy command.';
  }
}
byId('copy-prompt').addEventListener('click', () => copyText(byId('prompt-text').value, byId('prompt-text'), byId('prompt-status')));
byId('copy-handoff').addEventListener('click', () => {
  const task = cases[selected];
  const entries = drafts[selected].attempts.map((attempt, index) => `${index === 0 ? 'First decision' : `Revision ${index}`}: ${actions[attempt.action]}.\nStaff note: ${attempt.note}`);
  const text = [`Fictional Fernway practice · ${task.id} · November 3, 2026`, ...entries, `Reference decision: ${actions[task.decision]}. ${task.evidence}`, `Next action: ${task.next}`].join('\n\n');
  copyText(text, byId('handoff-fallback'), byId('handoff-status'));
});

const versionLinks = [...document.querySelectorAll('[data-version]')];
function showVersion(focus = false) {
  ++copyGeneration;
  const isCurrent = location.hash === '#current';
  const shown = isCurrent ? 'current' : 'proposed';
  byId('current').hidden = !isCurrent;
  byId('proposed').hidden = isCurrent;
  byId(isCurrent ? 'new-film' : 'current-film').pause();
  if (!isCurrent && film.preload === 'none') {
    film.preload = 'metadata';
    film.load();
  }
  for (const link of versionLinks) {
    if (link.dataset.version === shown) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (focus && ['#current', '#proposed'].includes(location.hash)) byId(isCurrent ? 'current-title' : 'lesson-title').focus({ preventScroll: true });
  if (location.hash === '#work') byId('work-title').focus({ preventScroll: true });
}
window.addEventListener('hashchange', () => showVersion(true));
byId('work').addEventListener('focus', () => byId('work-title').focus({ preventScroll: true }));
for (const link of versionLinks) link.addEventListener('click', () => { if (link.hash === location.hash) showVersion(true); });

const film = byId('new-film');
const source = byId('new-source');
let usingFallback = false;
function fallbackFilm() {
  if (usingFallback) return;
  usingFallback = true;
  film.poster = '../../videos/section-05e.jpg';
  film.setAttribute('aria-label', 'Current worked example, Would you sign this letter?');
  source.src = '../../videos/section-05e.mp4';
  byId('new-captions').src = '../../videos/section-05e.vtt';
  byId('film-label').textContent = 'Current film fallback';
  byId('film-text').href = '../../videos/transcripts/section-05e.html';
  film.load();
}
source.addEventListener('error', fallbackFilm);
film.addEventListener('error', fallbackFilm);
const poster = new Image();
poster.onerror = () => { film.poster = '../../videos/section-05e.jpg'; };
poster.src = film.poster;
const requestedCase = new URLSearchParams(location.search).get('case');
const returnNavigation = performance.getEntriesByType('navigation')[0]?.type;
if (cases.some(task => task.id === requestedCase) || ['back_forward', 'reload'].includes(returnNavigation)) restoreWork();
else saveWork();
showCase(Math.max(0, cases.findIndex(task => task.id === requestedCase)));
showVersion();
