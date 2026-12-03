// Serve the course locally, including byte-range requests from native media players.
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const directories = new Set(['practice', 'kit', 'videos', 'trailer', 'demo', 'fonts', 'play']);
const types = {
  '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript',
  '.json':'application/json', '.wasm':'application/wasm', '.vtt':'text/vtt',
  '.mp4':'video/mp4', '.wav':'audio/wav', '.ora':'application/octet-stream', '.jpg':'image/jpeg', '.png':'image/png', '.svg':'image/svg+xml',
  '.woff2':'font/woff2', '.webp':'image/webp', '.csv':'text/csv', '.md':'text/plain; charset=utf-8',
  '.txt':'text/plain; charset=utf-8', '.zip':'application/zip'
};
const port = Number(process.argv[2] || 8746);
const flags = process.argv.slice(3);
const productionPlan = flags.includes('--production-plan');
const donorPreview = flags.includes('--donor-preview') || productionPlan;
const planPages = new Set([
  'preview/production-plan', 'preview/production-plan/index.html',
  'preview/production-plan/plan.css', 'preview/production-plan/handoff.js',
  'preview/production-plan/toolkit.json',
  'preview/production-plan/assets/current-ledger.jpg',
  ...[1, 2, 3].map(number => 'preview/production-plan/assets/scene-' + number + '.webp'),
  'preview/donor/course-review.md', 'preview/donor/course-audit.json'
]);
const donorPages = new Set([
  'preview/donor', 'preview/donor/index.html', 'preview/donor/preview.css',
  'preview/donor/preview.js', 'preview/donor/compare.html', 'preview/donor/compare.js',
  'preview/donor/compare.css', 'preview/donor/player.css', 'preview/donor/film/donor.mp4',
  'preview/donor/film/donor.vtt', 'preview/donor/film/poster.jpg',
  'preview/donor/film/transcript.html', 'preview/donor/review.html',
  ...['recut.mp4', 'recut.jpg', 'recut.vtt', 'recut-transcript.html', 'handoff-loop.mp4',
    'handoff-contact.jpg', 'handoff-layers.ora', 'reading-a.wav', 'reading-b.wav'].map(name => 'preview/donor/film/' + name)
]);

function byteRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  return Number.isSafeInteger(start) && Number.isSafeInteger(end) && start <= end && start >= 0 ? {start,end} : null;
}

createServer(async (request, response) => {
  try {
    if (!['GET','HEAD'].includes(request.method)) { response.writeHead(405,{Allow:'GET, HEAD'}).end(); return; }
    const url = new URL(request.url, 'http://localhost');
    const parts = decodeURIComponent(url.pathname).split('/').filter(Boolean);
    if (parts.some(part => part.startsWith('.') || part.includes('\\'))) { response.writeHead(404).end(); return; }
    const route = parts.join('/');
    const reviewPage = (donorPreview && donorPages.has(route)) || (productionPlan && planPages.has(route));
    if (parts.length && !directories.has(parts[0]) && !['index.html','ljai-logo-white.svg'].includes(route) && !reviewPage) {
      response.writeHead(404).end(); return;
    }
    let path = resolve(root, ...parts);
    if (path !== resolve(root) && !path.startsWith(resolve(root) + sep)) { response.writeHead(404).end(); return; }
    if ((await stat(path)).isDirectory()) {
      if (!url.pathname.endsWith('/')) { response.writeHead(308,{Location:url.pathname + '/' + url.search}).end(); return; }
      path = resolve(path,'index.html');
    }
    const file = await stat(path);
    if (!file.isFile()) { response.writeHead(404).end(); return; }
    const headers = {'Content-Type':types[extname(path)] || 'application/octet-stream', 'Accept-Ranges':'bytes', 'Cache-Control':'no-cache'};
    const range = request.headers.range && byteRange(request.headers.range, file.size);
    if (request.headers.range && !range) { response.writeHead(416,{'Content-Range':'bytes */' + file.size}).end(); return; }
    headers['Content-Length'] = range ? range.end - range.start + 1 : file.size;
    if (range) headers['Content-Range'] = 'bytes ' + range.start + '-' + range.end + '/' + file.size;
    response.writeHead(range ? 206 : 200, headers);
    if (request.method === 'HEAD') { response.end(); return; }
    await pipeline(createReadStream(path, range || {}), response);
  } catch (error) {
    if (!response.headersSent && !response.destroyed) response.writeHead(error instanceof URIError ? 400 : 404).end();
  }
}).listen(port, '127.0.0.1', () => console.log('Course preview at http://localhost:' + port));
