'use strict';
// The short-link server (_worker.js), run with a pretend storage and page.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// Just enough of Cloudflare's HTMLRewriter to see what the worker writes into the page.
let written = {};
globalThis.HTMLRewriter = class {
  constructor() { this.rules = []; }
  on(selector, handler) { this.rules.push([selector, handler]); return this; }
  transform(response) {
    written = {};
    for (const [selector, { element }] of this.rules) element({ setAttribute: (name, value) => { written[selector] = value; }, setInnerContent: (value) => { written[selector] = value; } });
    return response;
  }
};

(async () => {
  const source = fs.readFileSync(path.join(__dirname, '..', '_worker.js'), 'utf8');
  const worker = (await import(`data:text/javascript,${encodeURIComponent(source)}`)).default;
  const store = new Map();
  const env = {
    WISHES: { get: async (key) => store.get(key) ?? null, put: async (key, value) => { store.set(key, value); } },
    ASSETS: { fetch: async (request) => new Response(`file ${new URL(request.url || request).pathname}`) }
  };
  const site = 'https://wish.example';
  const ask = (address, init, bindings = env) => worker.fetch(new Request(site + address, init), bindings);
  const save = (wish, headers, bindings) => ask('/api/wish', { method: 'POST', body: JSON.stringify(wish), headers }, bindings);
  const wish = { to: 'Zoë', from: 'Mina', message: '</script><b>Hi</b> শুভ জন্মদিন', flower: 'rose', occasion: 'birthday', yt: 'dQw4w9WgXcQ', ytStart: 90, extra: 'no' };

  const saved = await save(wish);
  const { url } = await saved.json();
  assert.equal(saved.status, 201);
  assert.match(url, /^https:\/\/wish\.example\/[2-9B-Zb-z]{7}$/);
  assert.equal(JSON.parse(store.get(url.slice(-7))).extra, undefined, 'unknown fields are dropped');

  const opened = await ask(new URL(url).pathname);
  assert.equal(opened.status, 200);
  assert.equal(opened.headers.get('X-Robots-Tag'), 'noindex');
  assert.equal(JSON.parse(written['script#wishData']).message, wish.message);
  assert.ok(!written['script#wishData'].includes('<'), 'a message cannot break out of the page data');
  assert.equal(written.title, 'A wish for Zoë');

  assert.equal((await ask('/ZZZZZZZ')).status, 404);
  assert.equal(await (await ask('/js/main.js')).text(), 'file /js/main.js');
  assert.equal((await save({ to: 'A', from: '', message: 'Hi' })).status, 400);
  assert.equal((await ask('/api/wish', { method: 'POST', body: 'x'.repeat(9000) })).status, 400);
  assert.equal((await ask('/api/wish')).status, 405);
  assert.equal((await save(wish, { Origin: 'https://elsewhere.example' })).status, 403);
  assert.equal((await save(wish, { Origin: 'https://trkhankafi.github.io' })).headers.get('Access-Control-Allow-Origin'), 'https://trkhankafi.github.io');

  // No storage, or a full one: the page still works and falls back to longer links.
  assert.equal((await save(wish, {}, { ASSETS: env.ASSETS })).status, 503);
  await ask('/', {}, { ASSETS: env.ASSETS });
  assert.equal(written['meta[name="bloomwish-api"]'], '');
  assert.equal((await save(wish, {}, { ...env, WISHES: { get: async () => null, put: async () => { throw new Error('limit'); } } })).status, 503);
  console.log('Short links passed: save, open, unknown codes, bad input, other sites, no storage.');
})().catch((error) => { console.error(error); process.exit(1); });
