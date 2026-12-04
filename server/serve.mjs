// Production server for the Docker image — Node built-ins only, no npm deps.
//
//   GET /api/tts?line=<id>   MNÉMO/Astro voice proxy (server/tts.js); needs INWORLD_API_KEY
//   GET /healthz             liveness probe (used by the Dockerfile HEALTHCHECK)
//   GET /*                   the built site in ./dist
//
// Static files: precompressed .br / .gz siblings are served when the browser
// accepts them (made by server/precompress.mjs at image build time); hashed
// /assets/* are cached for a year, models/audio for a day, index.html never.
//
// Env: PORT (default 8080), HOST (default 0.0.0.0), INWORLD_API_KEY,
//      INWORLD_VOICE_ID, INWORLD_TTS_LANGUAGE (see .env.example).

import http from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Readable } from 'node:stream';
import { ttsResponse } from './tts.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '0.0.0.0';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.glb': 'model/gltf-binary',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function cacheControl(urlPath) {
  if (urlPath === '/' || urlPath.endsWith('.html')) return 'no-cache';
  if (urlPath.startsWith('/assets/')) return 'public, max-age=31536000, immutable'; // content-hashed by Vite
  return 'public, max-age=86400';
}

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

async function fileInfo(p) {
  try {
    const s = await stat(p);
    return s.isFile() ? s : null;
  } catch {
    return null;
  }
}

async function serveStatic(req, res, urlPath) {
  let rel = decodeURIComponent(urlPath);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(ROOT, `.${rel}`);
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403).end(); return; } // path traversal

  let info = await fileInfo(file);
  let target = file;
  if (!info) {
    // unknown route without an extension → the app's index (single page)
    if (path.extname(rel)) { res.writeHead(404, securityHeaders).end('Not found'); return; }
    target = path.join(ROOT, 'index.html');
    info = await fileInfo(target);
    rel = '/index.html';
    if (!info) { res.writeHead(404).end(); return; }
  }

  const type = TYPES[path.extname(target).toLowerCase()] ?? 'application/octet-stream';
  const headers = { 'Content-Type': type, 'Cache-Control': cacheControl(rel), Vary: 'Accept-Encoding', ...securityHeaders };

  // precompressed sibling if the client accepts it
  const accept = String(req.headers['accept-encoding'] ?? '');
  for (const [enc, ext] of [['br', '.br'], ['gzip', '.gz']]) {
    if (!accept.includes(enc)) continue;
    const z = await fileInfo(target + ext);
    if (z) {
      headers['Content-Encoding'] = enc;
      headers['Content-Length'] = z.size;
      res.writeHead(200, headers);
      if (req.method === 'HEAD') { res.end(); return; }
      createReadStream(target + ext).pipe(res);
      return;
    }
  }
  headers['Content-Length'] = info.size;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') { res.end(); return; }
  createReadStream(target).pipe(res);
}

async function serveTts(req, res, url) {
  const response = await ttsResponse(url.searchParams.get('line'), process.env);
  const headers = Object.fromEntries(response.headers);
  res.writeHead(response.status, { ...headers, ...securityHeaders });
  if (!response.body || req.method === 'HEAD') { res.end(); return; }
  Readable.fromWeb(response.body).on('error', () => res.destroy()).pipe(res);
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok'); return; }
    if (url.pathname === '/api/tts') { await serveTts(req, res, url); return; }
    await serveStatic(req, res, url.pathname);
  } catch (err) {
    console.error('[serve]', err?.message ?? err);
    if (!res.headersSent) res.writeHead(500).end();
    else res.destroy();
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[serve] musee-2046 on http://${HOST}:${PORT} (voice ${process.env.INWORLD_API_KEY ? 'on' : 'off: no INWORLD_API_KEY'})`);
});

// clean shutdown for `docker stop`
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => server.close(() => process.exit(0)));
