'use strict';
// Loads page scripts outside a browser, for the tests.
// options.api: address of the site's own short links. options.fetch: a pretend network.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

module.exports = function load(files, address = 'https://example.github.io/bloomwish/', options = {}) {
  const window = { addEventListener() {}, dispatchEvent() {} };
  const document = {
    documentElement: { dataset: {}, style: { setProperty() {} } },
    addEventListener() {}, getElementById: () => null, querySelectorAll: () => [],
    querySelector: (selector) => (selector.includes('bloomwish-api') ? { content: options.api || '' } : null)
  };
  const sandbox = {
    window, document, location: new URL(address), URL, TextEncoder, TextDecoder, btoa, atob, console, setTimeout, clearTimeout, AbortController,
    fetch: options.fetch || (() => { throw new Error('no network in tests'); }),
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init?.detail; } }
  };
  for (const file of files) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8'), sandbox, { filename: file });
  return window;
};
