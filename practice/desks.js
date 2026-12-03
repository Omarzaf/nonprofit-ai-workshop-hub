'use strict';

const desks = [...document.querySelectorAll('.desk')];
const tabs = [...document.querySelectorAll('.desks a[href^="#"]')];
function openDesk(focus) {
  const selected = desks.find(desk => '#' + desk.id === location.hash) || desks[0];
  for (const desk of desks) desk.hidden = desk !== selected;
  for (const tab of tabs) {
    if (tab.hash === '#' + selected.id) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }
  if (focus) selected.querySelector('h2').focus();
}
window.addEventListener('hashchange', () => openDesk(true));
openDesk(false);

function element(tag, text) {
  const result = document.createElement(tag);
  result.textContent = text;
  return result;
}

for (const prompt of document.querySelectorAll('.prompt')) {
  const button = element('button', 'Copy case prompt');
  button.type = 'button';
  button.className = 'secondary';
  const status = element('span', '');
  status.setAttribute('role', 'status');
  const pre = prompt.querySelector('pre');
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent);
      status.textContent = 'Copied. Paste into an approved chat.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(pre);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent = 'Prompt selected. Use your device’s Copy command.';
    }
  });
  pre.after(button, status);
}

for (const desk of desks) {
  const form = document.querySelector('#note-template').content.cloneNode(true).querySelector('form');
  const key = desk.querySelector('.key');
  key.before(form);
  const status = form.querySelector('.notice');
  const receipts = form.querySelector('.receipts');
  const storeKey = 'fernway.practice.note.v1.' + desk.id;
  let entries = [];
  let saved = false;
  try {
    const previous = JSON.parse(localStorage.getItem(storeKey));
    if (Array.isArray(previous) && previous.length && previous.every(e =>
      e && typeof e.answer === 'string' && e.answer.length <= 1400 && typeof e.owner === 'string' && e.owner.length <= 700)) {
      entries = previous;
      saved = true;
      const last = entries.at(-1);
      form.elements.answer.value = last.answer;
      form.elements.owner.value = last.owner;
    }
  } catch { /* Keep the worksheet available when storage is disabled. */ }
  function draw() {
    receipts.replaceChildren();
    entries.forEach((entry,i) => {
      const section = document.createElement('section');
      section.append(element('h4', i === 0 ? 'First handoff' : 'Revision ' + i), element('p', entry.answer), element('p', 'Next action · ' + entry.owner));
      receipts.append(section);
    });
  }
  const tools = document.createElement('div');
  tools.className = 'storage-options';
  const save = element('button', 'Save handoff on this device');
  const forget = element('button', 'Forget saved handoff');
  const print = element('button', 'Print this desk');
  for (const button of [save, forget, print]) { button.type = 'button'; button.className = 'secondary'; }
  forget.hidden = !saved;
  save.hidden = !entries.length;
  function persist() {
    try {
      localStorage.setItem(storeKey, JSON.stringify(entries));
      saved = true;
      forget.hidden = false;
      status.textContent = 'Saved on this device. Recorded revisions will update the saved copy.';
    } catch { status.textContent = 'This browser could not save the handoff. Use Print this desk to keep a copy.'; }
  }
  save.addEventListener('click', persist);
  forget.addEventListener('click', () => {
    try { localStorage.removeItem(storeKey); } catch { status.textContent = 'Unable to remove the saved copy. Check browser site storage.'; return; }
    saved = false;
    forget.hidden = true;
    status.textContent = 'Saved copy removed. This tab still holds your work.';
  });
  print.addEventListener('click', () => window.print());
  tools.append(save, forget, print);
  form.append(tools);
  status.textContent = saved ? 'Restored from this device.' : 'Use fictional or public details. Your notes stay in this tab until you choose to save.';
  draw();
  form.addEventListener('submit', event => {
    event.preventDefault();
    const entry = {answer: form.elements.answer.value.trim(), owner: form.elements.owner.value.trim()};
    if (!entry.answer || !entry.owner) { status.textContent = 'Enter a decision and a next action before recording it.'; return; }
    if (entries.at(-1)?.answer === entry.answer && entries.at(-1)?.owner === entry.owner) { status.textContent = 'This handoff is already recorded.'; return; }
    entries.push(entry);
    draw();
    status.textContent = 'Handoff recorded. Compare the worked review below, then record a revision if needed.';
    save.hidden = false;
    if (saved) persist();
  });
}
document.querySelectorAll('input[name="role"]').forEach(input => input.addEventListener('change', () => {
  document.querySelector('#role-instruction').textContent = input.value === 'reviewer'
    ? 'Replay the same paragraph as a Spencer reviewer. Decide whether you may ask an assistant to assess it or write feedback. Keep reviewer material out of the chat.'
    : 'Decide what the applicant can request, what to disclose, and who verifies the final wording.';
}));

function showWednesday() {
  const wrap = document.querySelector('#carried-handoff');
  wrap.querySelectorAll('.carried').forEach(el => el.remove());
  const saved = readDonorHandoff();
  if (!saved || !saved.attempts.some(entries => entries.length)) return;
  saved.attempts.forEach((entries, i) => {
    if (!entries.length) return;
    const record = donorCases[i];
    const box = document.createElement('section');
    box.className = 'carried';
    box.append(element('h4', record.id));
    for (const position of [...new Set([0, entries.length - 1])]) {
      const entry = entries[position];
      box.append(element('p', (position ? 'Latest revision' : 'First handoff') + ' · ' + donorDispositions[entry.disposition] + '. ' + record.evidence[entry.evidence] + ' Next owner: ' + donorOwners[entry.next] + '.' + (entry.note ? ' Your note: ' + entry.note : '')));
    }
    const last = entries.at(-1);
    const correct = last.disposition === record.disposition && last.evidence === record.source && last.next === record.action;
    box.append(element('p', correct ? 'Your colleague can follow the cited record and review action. ' + record.handoff : 'Your colleague has returned this handoff. Reopen the records and check the decision, evidence and next owner before releasing any draft. ' + record.detail));
    wrap.append(box);
  });
}
showWednesday();
window.addEventListener('pageshow', showWednesday);
window.addEventListener('storage', event => { if (!event.key || event.key === donorStorageKey) showWednesday(); });

const jobs = [
  {id: 'G-51984', action: 'Internal gala draft · $500 check, $170 benefit. Finance checks the disclosure and stewardship confirms a permitted non-email channel.'},
  {id: 'G-51986', action: 'Exception · Stewardship requests a property description from the gift record. Keep the ledger valuation out of the acknowledgment.'},
  {id: 'G-50004', acknowledged: true}
];
const queue = new Map();
const runStatus = document.querySelector('#run-status');
const review = document.querySelector('#review');
const sim = document.querySelector('#queue-sim');
sim.hidden = false;
function renderQueue() {
  const list = document.querySelector('#queue-items');
  list.replaceChildren();
  for (const [id, text] of queue) list.append(element('li', id + ' · ' + text));
}
document.querySelector('#run').addEventListener('click', () => {
  const permission = document.querySelector('#permission').value;
  if (permission !== 'draft') {
    runStatus.textContent = permission === 'send' ? 'Run stopped. An email tool exceeds the approved scope. Choose draft-only permission to retry.' : 'Choose a permission to run the batch.';
    return;
  }
  let added = 0;
  let alreadyQueued = 0;
  let closed = 0;
  for (const job of jobs) {
    if (job.acknowledged) { closed++; continue; }
    if (queue.has(job.id)) { alreadyQueued++; continue; }
    queue.set(job.id, job.action);
    added++;
  }
  runStatus.textContent = added + ' new queue items. ' + alreadyQueued + ' already in the queue. ' + closed + ' already acknowledged. Zero messages sent.';
  review.hidden = queue.get('G-51984') !== jobs[0].action;
  renderQueue();
});
review.addEventListener('click', () => {
  queue.set('G-51984', 'Reviewed internally · Finance checked the $500 payment and $170 benefit. Stewardship still owns any permitted manual delivery.');
  renderQueue();
  review.hidden = true;
  runStatus.textContent = 'Internal review recorded in this rehearsal. The gift ID remains in the queue on a repeat run. Zero messages sent.';
});
