// Serves dist/ the way GitHub Pages does, and opens a browser. Shared by the check and screenshots.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const dist = path.join(root, 'dist');

if (!fs.existsSync(dist)) {
  console.error('dist/ is missing. Run "npm run build" first.');
  process.exit(1);
}

// An exact list of files, so a link with the wrong capitals fails on Windows too.
export const files = new Set(
  fs
    .readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.relative(dist, path.join(e.parentPath, e.name)).replaceAll(path.sep, '/')),
);

// A failed build leaves dist/ half empty, which must not pass as "no problems".
if (!files.has('index.html') || !files.has('404.html')) {
  console.error('dist/ is incomplete. Fix "npm run build" first.');
  process.exit(1);
}

/** The file in dist/ that a URL path points to, or undefined. */
export function resolve(urlPath) {
  const clean = decodeURIComponent(urlPath).replace(/^\//, '');
  const candidates =
    clean === '' || clean.endsWith('/') ? [`${clean}index.html`] : [clean, `${clean}/index.html`];
  return candidates.find((c) => files.has(c));
}

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
};

export async function serve() {
  const server = http.createServer((req, res) => {
    const file = resolve(new URL(req.url, 'http://x').pathname);
    const send = file ?? '404.html';
    res.writeHead(file ? 200 : 404, { 'content-type': types[path.extname(send)] ?? 'text/plain' });
    res.end(fs.readFileSync(path.join(dist, send)));
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

// Uses a browser that is already installed: CHROME_PATH, else Edge on Windows, else Chrome.
export function launch() {
  return process.env.CHROME_PATH
    ? chromium.launch({ executablePath: process.env.CHROME_PATH })
    : chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome' });
}
