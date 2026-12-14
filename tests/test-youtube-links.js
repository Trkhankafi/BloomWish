'use strict';
// Checks that YouTube links are read correctly and saved safely in wish links.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { URL } = require('node:url');
const { TextEncoder, TextDecoder } = require('node:util');

const window = { addEventListener() {}, dispatchEvent() {} };
const document = {
  documentElement: { dataset: {}, style: { setProperty() {} } },
  body: { classList: { add() {}, remove() {} } },
  addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; }
};
const sandbox = {
  window, document, location: new URL('https://example.github.io/bloomwish/'), URL, TextEncoder, TextDecoder,
  btoa: global.btoa, atob: global.atob, console, setTimeout, clearTimeout,
  CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } }
};
for (const file of ['youtube.js', 'wish-maker.js']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8'), sandbox, { filename: file });
}
const { parse } = window.BloomYouTube;
const ok = (input, id, start = 0) => assert.deepEqual({ ...parse(input) }, { id, start }, input);
ok('https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ');
ok('https://youtu.be/dQw4w9WgXcQ?si=abc123', 'dQw4w9WgXcQ');
ok('youtu.be/dQw4w9WgXcQ?t=90', 'dQw4w9WgXcQ', 90);
ok('https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s', 'dQw4w9WgXcQ', 90);
ok('https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=RD', 'dQw4w9WgXcQ');
ok('https://www.youtube.com/shorts/dQw4w9WgXcQ', 'dQw4w9WgXcQ');
ok('https://www.youtube.com/embed/dQw4w9WgXcQ?start=42', 'dQw4w9WgXcQ', 42);
ok('https://www.youtube.com/live/dQw4w9WgXcQ', 'dQw4w9WgXcQ');
ok('dQw4w9WgXcQ', 'dQw4w9WgXcQ');
for (const bad of ['', 'hello', 'https://vimeo.com/12345', 'https://www.youtube.com/watch?v=short', 'https://evil.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube.com/channel/UC1234567890']) {
  assert.equal(parse(bad), null, bad);
}

const base = { to:'A', from:'B', message:'Hi', flower:'rose' };
const decode = (url) => window.BloomWish.decode(new URL(url).hash.slice('#wish='.length));
const withSong = decode(window.BloomWish.createShareUrl({ ...base, yt:'dQw4w9WgXcQ', ytStart:90 }));
assert.equal(withSong.yt, 'dQw4w9WgXcQ');
assert.equal(withSong.ytStart, 90);
const noStart = decode(window.BloomWish.createShareUrl({ ...base, yt:'dQw4w9WgXcQ', ytStart:0 }));
assert.equal(noStart.yt, 'dQw4w9WgXcQ');
assert.equal('ytStart' in noStart, false);
const unsafe = decode(window.BloomWish.createShareUrl({ ...base, yt:'"><script>', ytStart:'x' }));
assert.equal('yt' in unsafe, false);
assert.equal('ytStart' in unsafe, false);
const old = decode(window.BloomWish.createShareUrl(base));
assert.equal('yt' in old, false);
console.log('BloomWish YouTube tests passed: link formats, start times, bad links rejected, song saved only when valid.');
