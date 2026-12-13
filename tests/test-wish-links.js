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
  flower: 'cherry'
};
const url = window.BloomWish.createShareUrl(wish);
assert.ok(url.startsWith('https://example.github.io/bloomwish/#wish='));
const token = new URL(url).hash.slice('#wish='.length);
const decoded = window.BloomWish.decode(token);
assert.deepEqual(JSON.parse(JSON.stringify(decoded)), { v:1, ...wish });
assert.equal(window.BloomWish.decode('not-valid!'), null);
assert.equal(window.BloomWish.createShareUrl({ to:'', from:'Mina', message:'Hi', flower:'rose' }), null);
const unknownFlowerUrl = window.BloomWish.createShareUrl({ to:'A', from:'B', message:'C', flower:'made-up' });
const unknownToken = new URL(unknownFlowerUrl).hash.slice('#wish='.length);
assert.equal(window.BloomWish.decode(unknownToken).flower, 'sunflower');
assert.equal(window.BloomWish.themes.length, 8);
console.log('BloomWish link tests passed: Unicode, newlines, validation, flower allowlist and 8 themes.');
