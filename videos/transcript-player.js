// Timestamp links also work as ordinary media-fragment links without JavaScript.
const mediaPanel = document.getElementById('transcript-player');
const transcriptVideo = mediaPanel?.querySelector('video');

if (transcriptVideo) {
  let requestedTime = null;
  function seekToRequestedTime() {
    if (requestedTime !== null && transcriptVideo.readyState >= 1) {
      transcriptVideo.currentTime = requestedTime;
      requestedTime = null;
    }
  }
  transcriptVideo.addEventListener('loadedmetadata', seekToRequestedTime);
  for (const link of document.querySelectorAll('a.time')) {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const seconds = Number(new URL(link.href).hash.slice(3));
      if (!Number.isFinite(seconds)) return;
      event.preventDefault();
      requestedTime = seconds;
      mediaPanel.open = true;
      seekToRequestedTime();
      transcriptVideo.focus();
      transcriptVideo.play().catch(() => {
        // The visible native controls remain available when the browser requires another gesture.
      });
    });
  }
}
