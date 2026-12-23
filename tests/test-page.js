'use strict';
// The page and its scripts fit together.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('index.html');

const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
assert.equal(new Set(ids).size, ids.length, 'every id is used once');
for (const [, file] of html.matchAll(/(?:src|href)="\.\/([^"#?]+)/g)) assert.ok(fs.existsSync(path.join(__dirname, '..', file)), `${file} exists`);

// Every element a script asks for is on the page (game.js adds "party" itself).
for (const file of ['wish-maker.js', 'main.js', 'game.js']) {
  for (const [, id] of read(`js/${file}`).matchAll(/\$\('([A-Za-z]+)'\)/g)) assert.ok(ids.includes(id) || id === 'party', `${file} looks for #${id}`);
}
for (const [, id] of html.matchAll(/(?:for|aria-controls|aria-labelledby)="([^"]+)"/g)) assert.ok(ids.includes(id), `#${id} exists`);

// Every choice can be saved in a link: links.js must list the same ids.
const { BloomChoices } = require('./load')(['choices.js']);
const links = read('js/links.js');
const lists = { flower: 'FLOWERS', occasion: 'OCCASIONS', palette: 'PALETTES', font: 'FONTS', music: 'MUSIC' };
for (const [name, group] of Object.entries(lists)) {
  const listed = [...links.match(new RegExp(`    ${name}: \\[(.+)\\]`))[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
  assert.deepEqual(Object.keys(BloomChoices[group]).sort(), [...listed].sort(), `${name}: choices.js and links.js list the same ids`);
}

// Words stay readable: at least 4.5 to 1 on every sky.
const channel = (v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const bright = (hex) => [.2126, .7152, .0722].reduce((sum, k, i) => sum + k * channel(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255), 0);
for (const group of ['FLOWERS', 'OCCASIONS', 'PALETTES']) for (const [id, { sky, text }] of Object.entries(BloomChoices[group])) {
  if (!sky) continue;
  const [hi, lo] = [bright(sky), bright(text)].sort((a, b) => b - a);
  assert.ok((hi + .05) / (lo + .05) >= 4.5, `${id}: text is readable on its sky`);
}
console.log('Page passed: ids, files, choices that match links, readable colours.');
