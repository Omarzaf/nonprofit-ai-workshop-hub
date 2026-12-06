(() => {
  const lessons = [...document.querySelectorAll('.lesson')];
  const navLinks = [...document.querySelectorAll('.steps a')];
  const skipLink = document.querySelector('.skip');
  const lookup = (id) => document.getElementById(id);
  const announcement = lookup('activity-update');

  const fields = {
    last: ['The last gift this system lists', 'September 23, 2025 is the most recent gift in the CRM summary. A transaction recorded elsewhere could be newer.'],
    past: ['Why Adam appeared on the list', 'The $50 shows that Adam gave in 2025. It tells you which donors to check, but says nothing about gifts received this year.'],
    current: ['The figure behind Pip’s draft', 'The CRM shows $0 for 2026. Before calling Adam a past donor, look for this constituent ID in the separate gift ledger.']
  };
  const transactions = {
    old: ['FW-10129', 'Same constituent, earlier gift. This $50 transaction confirms the September 2025 entry in the CRM. Look for a later gift with the same constituent ID.'],
    other: ['FW-10127', 'Different constituent. This November 2026 transaction belongs to FW-10127. A recent date alone does not make it Adam’s gift.'],
    new: ['FW-10129', 'Same constituent, newer gift. G-51979 records a $300 check on November 2, 2026. The ledger marks it unacknowledged. Adam gave this year.']
  };
  const routes = {
    appeal: ['Keep in win-back review', 'Appeal reviewer', 'The reviewer would receive a letter saying Adam has been absent, alongside evidence of yesterday’s gift. The premise of this appeal needs correcting.'],
    close: ['Remove from this appeal', 'No follow-up assigned', 'Removing the letter avoids the mistaken appeal. Closing the file leaves the $300 gift marked unacknowledged with nobody assigned to check it.'],
    stewardship: ['Remove from this appeal', 'Stewardship', 'Pass both IDs to stewardship to reconcile the records and check whether an acknowledgment is due. They check contact preferences before choosing a channel.']
  };

  function inspectField(value) {
    const [heading, note] = fields[value];
    const title = document.createElement('strong');
    title.textContent = heading;
    lookup('snapshot-result').replaceChildren(title, document.createTextNode(note));
    announcement.textContent = heading + '. ' + note;
  }

  function inspectTransaction(value) {
    const [constituent, note] = transactions[value];
    lookup('join-id').textContent = constituent;
    lookup('join-sign').textContent = constituent === 'FW-10129' ? '=' : '≠';
    lookup('join-note').textContent = note;
    lookup('join-evidence').hidden = false;
    announcement.textContent = note;
  }

  function routeDraft(value) {
    const [draft, owner, note] = routes[value];
    lookup('slip-draft').textContent = draft;
    lookup('slip-owner').textContent = owner;
    lookup('slip-note').textContent = note;
    lookup('slip-note').hidden = false;
    announcement.textContent = draft + '. Next owner: ' + owner + '. ' + note;
  }

  function showLesson() {
    const requested = location.hash.slice(1);
    const current = lessons.find((lesson) => lesson.id === requested) || lessons[0];
    for (const lesson of lessons) lesson.hidden = lesson !== current;
    skipLink.setAttribute('href', '#' + current.id);
    for (const link of navLinks) {
      if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    }
    return current;
  }

  // The anchors keep deep links, browser history and the written version on the same URLs.
  const chapter = lookup('chapter');
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = lessons.find((lesson) => '#' + lesson.id === link.hash);
    if (!target) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    showLesson();
    target.querySelector('h2').focus({ preventScroll: true });
    target.scrollIntoView({block: 'start'});
  });
  const handlers = { snapshot: inspectField, match: inspectTransaction, route: routeDraft };
  for (const control of chapter.querySelectorAll('input[type="radio"]')) {
    control.addEventListener('change', () => handlers[control.name](control.value));
    if (control.checked) handlers[control.name](control.value);
  }

  for (const lesson of lessons) lesson.querySelector('h2').tabIndex = -1;
  document.documentElement.classList.add('interactive');
  showLesson();
  window.addEventListener('hashchange', showLesson);
})();
