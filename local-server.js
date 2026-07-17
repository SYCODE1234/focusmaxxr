// Local dev server for Focusmaxxr: serves public/ plus an in-memory version
// of the leaderboard API (production uses functions/api/scores.js on
// Cloudflare Pages). Also serves test-assets/ for the e2e test.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8734;
const ROOT = __dirname;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.task': 'application/octet-stream',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const MAX_KEPT = 100, MAX_RETURNED = 20, MAX_MS = 86400000, MIN_MS = 1000;
let scores = [];

function api(req, res) {
  if (req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    return res.end(JSON.stringify({ scores: scores.slice(0, MAX_RETURNED) }));
  }
  if (req.method === 'POST') {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 4096) req.destroy(); });
    req.on('end', () => {
      try {
        const body = JSON.parse(data);
        const name = String(body.name || 'anonymous').trim().slice(0, 20) || 'anonymous';
        const ms = Math.round(Number(body.ms));
        if (!Number.isFinite(ms) || ms < MIN_MS || ms > MAX_MS) throw new Error('bad score');
        scores.push({ name, ms, at: Date.now() });
        scores.sort((a, b) => b.ms - a.ms);
        scores.length = Math.min(scores.length, MAX_KEPT);
        const rank = scores.findIndex(s => s.name === name && s.ms === ms) + 1;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, rank: rank || null }));
      } catch {
        res.writeHead(400); res.end('bad request');
      }
    });
    return;
  }
  res.writeHead(405); res.end();
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/scores')) return api(req, res);

  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  // public/ is the site root; test-assets/ additionally served for the e2e test
  const base = rel.startsWith('/test-assets/') ? ROOT : path.join(ROOT, 'public');
  const file = path.normalize(path.join(base, rel));
  if (!file.startsWith(base)) { res.writeHead(403); return res.end(); }

  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(buf);
  });
}).listen(PORT, () => console.log(`Focusmaxxr local server: http://localhost:${PORT}`));
