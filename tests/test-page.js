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

// Every picture the styles use is there.
for (const [, file] of read('styles.css').matchAll(/url\("(?!data:)([^"?]+)/g)) assert.ok(fs.existsSync(path.join(__dirname, '..', file)), `${file} exists`);

// Every element a script asks for is on the page.
for (const file of ['wish-maker.js', 'main.js', 'flight.js']) {
  for (const [, id] of read(`js/${file}`).matchAll(/\$\('([A-Za-z]+)'\)/g)) assert.ok(ids.includes(id), `${file} looks for #${id}`);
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

// Every flower has all its pictures, and their sizes are known.
const { BloomPictures } = require('./load')(['pictures.js']);
const picture = (file) => fs.existsSync(path.join(__dirname, '..', 'img', `${file}.webp`));
for (const flower of Object.keys(BloomChoices.FLOWERS)) {
  for (const file of [flower, `${flower}-s`, `${flower}-field`]) assert.ok(picture(`flowers/${file}`), `picture of ${file}`);
  const plants = BloomPictures.flowers[flower];
  assert.equal(plants?.length, 3, `${flower}: three different plants`);
  plants.forEach((plant, i) => {
    assert.ok(picture(`flowers/${flower}-${i + 1}`) && picture(`flowers/${flower}-${i + 1}-open`), `${flower} ${i + 1}: plant and opening`);
    const [x, y, w, h] = plant.win;
    assert.ok(x >= 0 && y >= 0 && x + w <= plant.w && y + h <= plant.h, `${flower} ${i + 1}: the part that opens is inside the picture`);
    assert.ok(Math.abs(w / plant.fw - h / plant.fh) < .05, `${flower} ${i + 1}: opening frames keep their shape`);
  });
}
for (const kind of Object.values(BloomPictures.wings)) {
  assert.ok(picture(kind.file), `picture of ${kind.file}`);
  for (const part of ['fore', 'hind', 'body']) assert.equal(kind[part].length, 8, 'every wing knows its place');
}
// The butterfly flight has all its pictures.
const { flight } = BloomPictures;
for (const name of ['sky', 'trees', 'trees-far', 'stalk', 'wasp', 'wasp-wing', 'body', 'puff', 'seed']) assert.ok(picture(`flight/${name}`), `picture of ${name}`);
for (const name of ['cane', 'branch', 'web']) flight[name].forEach((_, i) => assert.ok(picture(`flight/${name}-${i + 1}`), `picture of ${name} ${i + 1}`));
for (const flower of Object.keys(BloomChoices.FLOWERS)) assert.ok(picture(`flight/poster-${flower}`), `still picture of the flight over ${flower}`);
for (const [kind, parts] of Object.entries(flight.wings)) {
  assert.ok(picture(`flight/wings-${kind}`), `wings of ${kind}`);
  for (const part of ['fore', 'hind', 'foreUnder', 'hindUnder']) assert.equal(parts[part].length, 8, `${kind}: the ${part} wing knows its place`);
}
for (const o of [...flight.cane, ...flight.branch]) assert.ok(o.solid.some((v) => v >= 0) && o.solid.every((v) => v >= -1 && v <= 1), 'canes and branches know what can be hit');
assert.equal(Object.keys(BloomChoices.OCCASIONS).length, 16, 'one picture in img/occasions.webp for every occasion');
for (const [id, { name }] of Object.entries(BloomChoices.OCCASIONS)) {
  assert.ok(name && name.length <= 13, `${id} has a short name for its button`);
  assert.ok(id === 'birthday' || picture(`occasions/${id}`), `large picture for ${id}`); // birthdays have the cake
}

// Words stay readable: at least 4.5 to 1 on every sky.
const channel = (v) => (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
const bright = (hex) => [.2126, .7152, .0722].reduce((sum, k, i) => sum + k * channel(parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255), 0);
for (const group of ['FLOWERS', 'OCCASIONS', 'PALETTES']) for (const [id, { sky, text }] of Object.entries(BloomChoices[group])) {
  if (!sky) continue;
  const [hi, lo] = [bright(sky), bright(text)].sort((a, b) => b - a);
  assert.ok((hi + .05) / (lo + .05) >= 4.5, `${id}: text is readable on its sky`);
}
console.log('Page passed: ids, files, pictures, choices that match links, readable colours.');
