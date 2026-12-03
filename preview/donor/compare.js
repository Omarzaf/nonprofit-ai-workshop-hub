'use strict';

const id = new URLSearchParams(location.search).get('case');
if (['FW-10249', 'FW-10001', 'EX-C-17'].includes(id)) {
  for (const link of [document.getElementById('back-to-case'), document.getElementById('recut-transcript')]) {
    const url = new URL(link.href);
    url.searchParams.set('case', id);
    link.href = url;
  }
}

const players = [...document.querySelectorAll('video')];
for (const player of players) {
  player.addEventListener('play', () => {
    for (const other of players) if (other !== player) other.pause();
  });
}
