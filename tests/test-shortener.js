'use strict';
// Which link people get: the site's own, is.gd, or the packed one when neither answers.
const assert = require('node:assert/strict');
const load = require('./load');

const wish = { to: 'Zoë', from: 'Sam', message: 'শুভ জন্মদিন! Have a lovely day.', flower: 'rose', occasion: 'birthday', customOccasion: '', palette: 'auto', font: 'modern' };
const reply = (body, ok = true) => async () => ({ ok, json: async () => body });

async function make(answers, { address, api } = {}) {
  const asked = [];
  const { BloomLinks } = load(['links.js'], address, { api, fetch: async (url, init) => {
    const host = new URL(url).host;
    asked.push({ host, url, init });
    if (!answers[host]) throw new Error('offline');
    return answers[host]();
  } });
  return { links: BloomLinks, link: await BloomLinks.create(wish), asked };
}

(async () => {
  const good = { 'is.gd': reply({ shorturl: 'https://is.gd/8f1bHO' }) };

  let r = await make(good);
  assert.deepEqual([r.link.url, r.link.by], ['https://is.gd/8f1bHO', 'is.gd']);
  const sent = new URL(r.asked[0].url).searchParams.get('url');
  assert.equal(sent, r.link.long, 'is.gd gets the packed link, whole');
  assert.equal(r.links.readHash(new URL(sent).hash).message, wish.message, 'and it opens the same wish');
  await r.links.create(wish);
  assert.equal(r.asked.length, 1, 'the same wish is not sent twice');
  assert.equal(r.links.usesShortener(), true);

  // Anything wrong with is.gd: the packed link is used.
  for (const answer of [undefined, reply({ errorcode: 1, errormessage: 'x' }), reply({}, false), reply({ shorturl: 'https://elsewhere.example/a' }), async () => ({ ok: true, json: async () => { throw new Error('not JSON'); } })]) {
    r = await make({ 'is.gd': answer });
    assert.equal(r.link.url, r.link.long);
    assert.equal(r.link.by, '');
  }

  // The site's own short links come first, and then is.gd hears nothing.
  const own = 'https://wish.example/api/wish';
  r = await make({ ...good, 'wish.example': reply({ url: 'https://wish.example/k7Qm2xR' }) }, { api: own });
  assert.deepEqual([r.link.url, r.link.by, r.asked.map((a) => a.host).join()], ['https://wish.example/k7Qm2xR', 'site', 'wish.example']);
  assert.equal(r.links.usesShortener(), false);
  r = await make({ ...good, 'wish.example': reply({}, false) }, { api: own });
  assert.equal(r.link.by, '', 'own storage failed: packed link, because the page promised not to use is.gd');

  // A copy on your own computer sends nothing out.
  for (const address of ['http://localhost:8000/', 'file:///home/me/bloomwish/index.html']) {
    r = await make(good, { address });
    assert.deepEqual([r.link.by, r.asked.length], ['', 0]);
  }
  console.log('Shortener passed: is.gd, its failures, own server first, local copies stay local.');
})().catch((error) => { console.error(error); process.exit(1); });
