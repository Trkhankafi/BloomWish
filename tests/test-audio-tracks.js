'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '..', 'js', 'main.js'), 'utf8');
const start = source.indexOf('  const MUSIC_TRACKS = {');
const end = source.indexOf('\n  };\n\n  function ensureAudio()', start);
assert.ok(start >= 0 && end > start, 'MUSIC_TRACKS block should exist');
const objectSource = source.slice(start + '  const MUSIC_TRACKS = '.length, end + '\n  }'.length);
const tracks = vm.runInNewContext(`(${objectSource})`);
const expected = ['birthday','anniversary','wedding','engagement','valentines','graduation','friendship','mothers-day','fathers-day','new-baby','congratulations','thank-you','eid','new-year','just-because','custom'];
assert.deepEqual(Object.keys(tracks), expected);
for (const [key, track] of Object.entries(tracks)) {
  assert.ok(track.name && track.notes.length >= 8, `${key} should have a named melody with at least 8 notes`);
  assert.ok(track.notes.every(note => Number.isFinite(note[0]) && note[0] > 0 && Number.isFinite(note[1]) && note[1] > 0), `${key} notes should be valid`);
  assert.ok(track.harmony.length && track.bass.length, `${key} should include accompaniment`);
}
const birthdayNotes = JSON.stringify(tracks.birthday.notes);
assert.notEqual(JSON.stringify(tracks.anniversary.notes), birthdayNotes, 'Anniversary must not reuse birthday melody');
assert.equal(new Set(expected.map(key => JSON.stringify(tracks[key].notes))).size, expected.length, 'Every occasion should have its own note sequence');
console.log(`BloomWish audio tests passed: ${expected.length} distinct occasion-specific original instrumental tracks with melody, harmony and bass.`);
