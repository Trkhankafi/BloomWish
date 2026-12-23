'use strict';
// The butterfly flight is fair: whatever the course brings, there is a way through. An autopilot
// flies it on four kinds of screens, without a browser. Then bumps, presents and the landing.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

let seed = 20;
const random = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; // the same luck every time

// Just enough of a page for flight.js.
function page(wide, tall) {
  const parts = {};
  const element = () => ({
    hidden: true, textContent: '', style: { setProperty() {} }, children: [], clientWidth: 0, clientHeight: 0, dataset: {},
    classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, heard: {},
    addEventListener(type, run) { this.heard[type] = run; }, setAttribute() {}, focus() {}, querySelectorAll: () => [], querySelector: () => null
  });
  const document = { documentElement: { dataset: { flower: 'rose' } }, body: element(), hidden: false, addEventListener() {}, getElementById: (id) => (parts[id] ||= element()) };
  parts.flightKinds = { ...element(), children: [1] };
  const window = { matchMedia: () => ({ matches: false }), addEventListener() {}, dispatchEvent() {}, setTimeout: () => 0, clearTimeout() {}, innerWidth: 900, innerHeight: 600, devicePixelRatio: 1 };
  const view = { wide, tall, top: -(tall - 1000) * .56, near: [], ready: true, resize() {}, draw() {}, load: async () => true };
  window.BloomFlightView = { create: () => view, stages: ['Morning', 'Golden hour', 'Dusk', 'Night', 'Dawn'], lightAt: () => ({ night: 0 }) };
  const sandbox = {
    window, document, navigator: {}, location: { protocol: 'https:' }, localStorage: { getItem: () => null, setItem() {} }, performance: { now: () => 0 },
    requestAnimationFrame: () => 1, ResizeObserver: class { observe() {} }, CustomEvent: class {}, Image: class {}, console, Math: Object.create(Math, { random: { value: random } })
  };
  for (const file of ['pictures.js', 'flight.js']) vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'js', file), 'utf8'), sandbox, { filename: file });
  const click = (id) => parts[id].heard.click({});
  return { flight: window.BloomFlight, view, parts, click };
}

(async () => {
  for (const [name, wide, tall] of [['computer', 1779, 1000], ['wide screen', 2124, 1000], ['phone', 640, 1280], ['phone on its side', 2164, 1000]]) {
    const { flight, click } = page(wide, tall);
    await click('launchGame');
    assert.equal(flight.state.phase, 'intro');
    let shortest = Infinity;
    for (let round = 0; round < 6; round += 1) {
      click(round ? 'playAgain' : 'startGame');
      for (let i = 0; i < 60 * 150; i += 1) flight.advance(1 / 60, true);
      const { phase, hearts, way, nectar } = flight.state;
      assert.equal(phase, 'flying', `${name}: still in the air after 150 seconds`);
      assert.equal(hearts, 3, `${name}, round ${round + 1}: not one bump on the free way`);
      assert.ok(nectar > 150, `${name}: enough to drink`);
      shortest = Math.min(shortest, way);
    }
    assert.ok(shortest > 400, `${name}: it gets somewhere`);
  }

  // Nobody at the controls: it sinks to the flowers, bumps into things, and lands softly.
  const { flight, view, parts, click } = page(1779, 1000);
  await click('launchGame'); click('startGame');
  let seconds = 0;
  while (flight.state.phase === 'flying' && seconds < 200) { flight.advance(1 / 30); seconds += 1 / 30; }
  assert.equal(flight.state.phase, 'landing', 'three bumps and the flight is over');
  assert.equal(flight.state.hearts, 0);
  assert.ok(seconds > 5, 'but not at once');
  for (let i = 0; i < 200; i += 1) flight.advance(1 / 30);
  assert.equal(flight.state.phase, 'over');
  assert.equal(parts.gameResult.hidden, false, 'the result is shown');
  assert.match(parts.resultWay.textContent, /^\d+ m$/);
  assert.match(parts.resultFact.textContent, /^Did you know\?/);

  // A bubble takes one bump, the blue flame takes all of them.
  for (const power of ['bubble', 'flame']) {
    click('playAgain');
    flight.set({ [power]: 1e4 });
    for (let i = 0; i < 30 * 60 && flight.state.phase === 'flying' && !(power === 'bubble' && flight.state.hearts < 3); i += 1) flight.advance(1 / 30);
    if (power === 'flame') assert.equal(flight.state.hearts, 3, 'nothing stops the blue flame');
    else assert.equal(flight.state.hearts, 2, 'the bubble is gone after one bump');
  }
  assert.ok(view.ready);
  console.log('Flight passed: a way through on every screen, bumps, bubble, blue flame, landing.');
})().catch((error) => { console.error(error); process.exit(1); });
