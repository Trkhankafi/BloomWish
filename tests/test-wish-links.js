'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { URL } = require('node:url');
const { TextEncoder, TextDecoder } = require('node:util');

const document = {
  documentElement: { dataset: {}, style: { setProperty() {} } },
  body: { classList: { add() {}, remove() {} } },
  addEventListener() {},
  querySelector() { return null; },
  querySelectorAll() { return []; }
};
const window = { addEventListener() {}, dispatchEvent() {} };
const sandbox = {
  window, document,
  location: new URL('https://example.github.io/bloomwish/'),
  URL, TextEncoder, TextDecoder,
  btoa: global.btoa, atob: global.atob,
  console, setTimeout, clearTimeout,
  CustomEvent: class CustomEvent { constructor(type, init) { this.type = type; this.detail = init?.detail; } }
};

const source = fs.readFileSync(require('node:path').join(__dirname, '..', 'js', 'wish-maker.js'), 'utf8');
vm.runInNewContext(source, sandbox, { filename: 'wish-maker.js' });

const wish = {
  to: 'Zoë 🌸',
  from: 'Mina & friends',
  message: 'Have the loveliest day!\nYou deserve all the good things. 💐',
  flower: 'cherry',
  occasion: 'anniversary',
  customOccasion: ''
};
const url = window.BloomWish.createShareUrl(wish);
assert.ok(url.startsWith('https://example.github.io/bloomwish/#wish='));
const token = new URL(url).hash.slice('#wish='.length);
const decoded = window.BloomWish.decode(token);
assert.deepEqual(JSON.parse(JSON.stringify(decoded)), { v:3, ...wish, palette:'auto', font:'editorial' });
assert.equal(window.BloomWish.decode('not-valid!'), null);
assert.equal(window.BloomWish.createShareUrl({ to:'', from:'Mina', message:'Hi', flower:'rose' }), null);
const unknownFlowerUrl = window.BloomWish.createShareUrl({ to:'A', from:'B', message:'C', flower:'made-up' });
const unknownToken = new URL(unknownFlowerUrl).hash.slice('#wish='.length);
assert.equal(window.BloomWish.decode(unknownToken).flower, 'sunflower');
assert.equal(window.BloomWish.themes.length, 8);
assert.deepEqual(Array.from(window.BloomWish.palettes), ['auto','royal-garden','emerald-noir','blush-champagne','midnight-lavender','ocean-silver','terracotta-olive']);
assert.deepEqual(Array.from(window.BloomWish.fonts), ['editorial','romantic','modern','classic','playful']);
assert.ok(window.BloomWish.occasions.includes('anniversary'));
assert.ok(window.BloomWish.occasions.includes('graduation'));
const expectedOccasions = ['birthday','anniversary','wedding','engagement','valentines','graduation','friendship','mothers-day','fathers-day','new-baby','congratulations','thank-you','eid','new-year','just-because'];
for (const occasion of expectedOccasions) {
  const occasionUrl = window.BloomWish.createShareUrl({ to:'A', from:'B', message:'A special note', flower:'tulip', occasion });
  const occasionToken = new URL(occasionUrl).hash.slice('#wish='.length);
  assert.equal(window.BloomWish.decode(occasionToken).occasion, occasion);
}
const customUrl = window.BloomWish.createShareUrl({ to:'A', from:'B', message:'Congrats!', flower:'rose', occasion:'custom', customOccasion:'New Home' });
const customToken = new URL(customUrl).hash.slice('#wish='.length);
assert.equal(window.BloomWish.decode(customToken).customOccasion, 'New Home');
assert.equal(window.BloomWish.createShareUrl({ to:'A', from:'B', message:'Hi', occasion:'custom', customOccasion:'' }), null);
const customizedWish = { to:'Alex', from:'Sam', message:'Always and forever.', flower:'rose', occasion:'anniversary', palette:'royal-garden', font:'romantic' };
const customizedUrl = window.BloomWish.createShareUrl(customizedWish);
const customizedToken = new URL(customizedUrl).hash.slice('#wish='.length);
const customizedDecoded = window.BloomWish.decode(customizedToken);
assert.equal(customizedDecoded.palette, 'royal-garden');
assert.equal(customizedDecoded.font, 'romantic');
const invalidStyleUrl = window.BloomWish.createShareUrl({ ...customizedWish, palette:'not-a-palette', font:'not-a-font' });
const invalidStyleToken = new URL(invalidStyleUrl).hash.slice('#wish='.length);
assert.equal(window.BloomWish.decode(invalidStyleToken).palette, 'auto');
assert.equal(window.BloomWish.decode(invalidStyleToken).font, 'editorial');

const oldPayload = { v:1, to:'Old link', from:'Sender', message:'Happy birthday', flower:'rose' };
const oldBytes = new TextEncoder().encode(JSON.stringify(oldPayload));
let oldBinary = ''; for (const byte of oldBytes) oldBinary += String.fromCharCode(byte);
const oldToken = btoa(oldBinary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');
assert.equal(window.BloomWish.decode(oldToken).occasion, 'birthday');
const oldV2Payload = { v:2, to:'Older link', from:'Sender', message:'Happy anniversary', flower:'rose', occasion:'anniversary', customOccasion:'' };
const oldV2Bytes = new TextEncoder().encode(JSON.stringify(oldV2Payload));
let oldV2Binary = ''; for (const byte of oldV2Bytes) oldV2Binary += String.fromCharCode(byte);
const oldV2Token = btoa(oldV2Binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');
const oldV2Decoded = window.BloomWish.decode(oldV2Token);
assert.equal(oldV2Decoded.occasion, 'anniversary');
assert.equal(oldV2Decoded.palette, 'auto');
assert.equal(oldV2Decoded.font, 'editorial');

console.log('BloomWish link tests passed: Unicode, newlines, v1/v2 compatibility, 15 predefined occasions, custom occasions, 8 flowers, 7 palettes and 5 font pairings.');
