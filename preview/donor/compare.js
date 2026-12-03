const original = document.getElementById('original');
const proposed = document.getElementById('proposed');
const films = [original, proposed];
const controls = document.getElementById('controls');
const play = document.getElementById('play');
const time = document.getElementById('time');
const clock = document.getElementById('clock');
const audio = document.getElementById('audio');
const captionSwitch = document.getElementById('captions');
const status = document.getElementById('status');
let playing = false;
let duration = 0;

function timestamp(seconds) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

function showTime(seconds) {
  time.value = seconds;
  time.setAttribute('aria-valuetext', timestamp(seconds) + ' of ' + timestamp(duration));
  clock.textContent = timestamp(seconds) + ' / ' + timestamp(duration);
}

function setSound() {
  for (const film of films) film.muted = film.id !== audio.value;
}

function setCaptions() {
  for (const film of films) {
    for (const track of film.textTracks) track.mode = captionSwitch.checked ? 'showing' : 'hidden';
  }
}

function stop() {
  playing = false;
  for (const film of films) film.pause();
  play.textContent = 'Play both';
}

function seek(seconds) {
  for (const film of films) film.currentTime = seconds;
  showTime(seconds);
}

// Browser-native controls remain usable when scripting or either stream is unavailable.
function enableComparison() {
  if (!films.every(film => Number.isFinite(film.duration) && film.duration > 0)) return;
  duration = Math.min(...films.map(film => film.duration));
  for (const film of films) film.controls = false;
  controls.hidden = false;
  time.max = duration;
  setSound();
  setCaptions();
  showTime(proposed.currentTime);
}

function useIndividualPlayers() {
  stop();
  controls.hidden = true;
  for (const film of films) { film.controls = true; film.muted = false; }
  status.textContent = 'One film could not play in sync. Use the individual players or read either transcript.';
}

for (const film of films) {
  film.addEventListener('loadedmetadata', enableComparison);
  film.addEventListener('error', useIndividualPlayers);
  film.querySelector('source').addEventListener('error', useIndividualPlayers);
  film.addEventListener('ended', stop);
}

enableComparison();
audio.addEventListener('change', setSound);
captionSwitch.addEventListener('change', setCaptions);
time.addEventListener('input', () => seek(Number(time.value)));
for (const button of controls.querySelectorAll('[data-time]')) {
  button.addEventListener('click', () => seek(Number(button.dataset.time)));
}

play.addEventListener('click', async () => {
  if (playing) { stop(); return; }
  if (proposed.currentTime >= duration - 0.1) seek(0);
  playing = true;
  play.textContent = 'Pause both';
  try {
    await Promise.all(films.map(film => film.play()));
  } catch (error) {
    if (playing || error.name !== 'AbortError') useIndividualPlayers();
  }
});

proposed.addEventListener('timeupdate', () => {
  if (controls.hidden) return;
  showTime(proposed.currentTime);
  if (playing && !proposed.seeking && !original.seeking &&
      Math.abs(original.currentTime - proposed.currentTime) > 0.25) {
    original.currentTime = proposed.currentTime;
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) stop();
});
