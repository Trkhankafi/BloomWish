'use strict';
// Links that carry the whole wish: every choice survives, old links keep working, and they stay short.
const assert = require('node:assert/strict');
const { BloomWish, BloomLinks } = require('./load')(['choices.js', 'links.js', 'wish-maker.js']);

const plain = (value) => JSON.parse(JSON.stringify(value));
const there = (wish) => BloomWish.createShareUrl(wish);
const back = (url) => BloomWish.decode(new URL(url).hash);
const base = { to: 'Alex', from: 'Sam', message: 'Have a lovely day.', flower: 'rose', occasion: 'birthday', customOccasion: '', palette: 'auto', font: 'modern' };

// Unicode, line breaks, Bangla
const wish = { ...base, to: 'Zoë 🌸', from: 'Mina & friends', message: 'Have the loveliest day!\nশুভ জন্মদিন আপু 💐', flower: 'cherry', occasion: 'anniversary' };
assert.deepEqual(plain(back(there(wish))), wish);

// Every choice
for (const flower of BloomWish.themes) assert.equal(back(there({ ...base, flower })).flower, flower);
for (const palette of BloomWish.palettes) assert.equal(back(there({ ...base, palette })).palette, palette);
for (const font of BloomWish.fonts) assert.equal(back(there({ ...base, font })).font, font);
for (const occasion of BloomWish.occasions) assert.equal(back(there({ ...base, occasion, customOccasion: 'your new home' })).occasion, occasion);
for (const music of ['hearth', 'musicbox', 'guitar', 'lullaby']) assert.equal(back(there({ ...base, music })).music, music);
assert.equal(back(there({ ...base, occasion: 'custom', customOccasion: 'your new home' })).customOccasion, 'your new home');

// Missing or unknown values
assert.equal(there({ ...base, to: '' }), null);
assert.equal(there({ ...base, occasion: 'custom', customOccasion: '' }), null);
assert.equal(back(there({ ...base, flower: 'made-up' })).flower, 'sunflower');
assert.equal(back(there({ ...base, palette: 'made-up' })).palette, 'auto');
assert.equal(BloomWish.decode('#not-a-wish'), null);
const link = there(base);
assert.equal(BloomWish.decode(new URL(link.slice(0, -5)).hash), null, 'a link that was cut off is refused');
assert.match(link, /[A-Za-z0-9]$/, 'links end in a letter, so chat apps keep all of it');

// Length
const typical = { ...base, message: 'Happy birthday! You make every ordinary day feel lighter. I hope this year brings you good food, loud laughter and all the calm you deserve.' };
assert.ok(new URL(there(typical)).hash.length < 90, 'a typical wish stays short');

// Links that are already out there. If this fails, the format in links.js was changed: undo that.
assert.deepEqual(plain(BloomWish.decode('#4NSsw1h5KfEPJI0T5SN0Y-ETVIhd5bhI8Dd0BKwOtxoQtorYAXImCq7sySjyvyBKL5ww')), { ...typical, flower: 'lily', occasion: 'graduation', palette: 'ocean-silver', font: 'classic', music: 'guitar' });
const old = (payload) => BloomWish.decode(`#wish=${Buffer.from(JSON.stringify(payload)).toString('base64url')}`);
assert.equal(old({ v: 1, to: 'Old link', from: 'Sender', message: 'Hi', flower: 'rose' }).occasion, 'birthday');
const v2 = old({ v: 2, to: 'Older link', from: 'Sender', message: 'Hi', flower: 'rose', occasion: 'anniversary', customOccasion: '' });
assert.deepEqual([v2.occasion, v2.palette, v2.font], ['anniversary', 'auto', 'editorial']);
const v3 = old({ v: 3, to: 'Zoë', from: 'Sender', message: 'Hi 🌸', flower: 'tulip', occasion: 'custom', customOccasion: 'New Home', palette: 'royal-garden', font: 'playful', music: 'lullaby' });
assert.deepEqual([v3.to, v3.customOccasion, v3.palette, v3.font, v3.music], ['Zoë', 'New Home', 'royal-garden', 'playful', 'lullaby']);

// Random text, to catch rare mistakes in the compressor
const letters = [...'abc XYZ.,!?\n0189-_~<>&"\'অআকখগািীুে্।😀🎂👩‍👧中한ع'];
for (let i = 0; i < 60; i += 1) {
  const text = Array.from({ length: 1 + (i * 37) % 300 }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
  const packed = BloomLinks.pack({ ...base, message: text });
  assert.equal(BloomLinks.unpack(packed).message, text);
}
console.log('Links passed: all choices, Bangla and emoji, old v1 to v3 links, cut-off links, length.');
