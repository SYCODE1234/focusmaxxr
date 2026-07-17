// Focusmaxxr leaderboard API — Cloudflare Pages Function backed by KV.
// Bind a KV namespace named SCORES to this Pages project (see wrangler.toml).

const KEY = 'top';
const MAX_KEPT = 100;
const MAX_RETURNED = 20;
const MAX_MS = 24 * 60 * 60 * 1000; // cap scores at 24h
const MIN_MS = 1000;

async function readScores(env) {
  const raw = await env.SCORES.get(KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function onRequestGet({ env }) {
  const scores = await readScores(env);
  return Response.json({ scores: scores.slice(0, MAX_RETURNED) });
}

export async function onRequestPost({ request, env }) {
  let body;
  try { body = await request.json(); } catch { return new Response('bad json', { status: 400 }); }

  const name = String(body.name || 'anonymous').trim().slice(0, 20) || 'anonymous';
  const ms = Math.round(Number(body.ms));
  if (!Number.isFinite(ms) || ms < MIN_MS || ms > MAX_MS) {
    return new Response('bad score', { status: 400 });
  }

  const scores = await readScores(env);
  scores.push({ name, ms, at: Date.now() });
  scores.sort((a, b) => b.ms - a.ms);
  scores.length = Math.min(scores.length, MAX_KEPT);
  await env.SCORES.put(KEY, JSON.stringify(scores));

  const rank = scores.findIndex(s => s.name === name && s.ms === ms) + 1;
  return Response.json({ ok: true, rank: rank || null });
}
