/*
 * BloomWish butterfly flight: the sounds. All made here, no sound files:
 * a breeze, birds in the morning, crickets at night, drops, leaves, a snapping web.
 * They follow the page's own sound button (BirthdayAudio in main.js).
 */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];   // five-tone scale: every order sounds fine
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smooth = (lo, hi, v) => { const t = clamp((v - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t); };
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);

  const speaker = () => window.BirthdayAudio?.output?.() || null;
  let made = null;          // recorded once per audio context
  let air = null;           // the loops of the meadow
  let nextBird = 0;

  function record(context, seconds, wave) {
    const n = Math.floor(seconds * context.sampleRate), buffer = context.createBuffer(1, n, context.sampleRate), data = buffer.getChannelData(0);
    wave(data, context.sampleRate, n);
    return buffer;
  }

  function prepare(context) {
    if (made?.context === context) return made;
    const noise = record(context, 3, (d, rate, n) => { // soft noise whose end meets its start
      let a = 0, b = 0;
      for (let i = 0; i < n; i += 1) { const w = Math.random() * 2 - 1; a = a * .985 + w * .10; b = b * .80 + w * .22; d[i] = (a + b * .6) * .7; }
      const m = Math.floor(rate * .25);
      for (let i = 0; i < m; i += 1) { const t = i / m; d[i] = d[i] * t + d[n - m + i] * (1 - t); }
    });
    const crickets = record(context, 2.4, (d, rate, n) => {
      const sing = (start, f, loud, gap) => {
        for (let t0 = start; t0 < 2.3; t0 += gap) for (let k = 0; k < 4; k += 1) {
          const from = Math.floor((t0 + k * .042) * rate), long = Math.floor(.026 * rate);
          for (let i = 0; i < long && from + i < n; i += 1) { const e = Math.sin(Math.PI * i / long) ** 2, t = i / rate; d[from + i] += (Math.sin(TAU * f * t) + .30 * Math.sin(TAU * f * 2.01 * t)) * e * loud; }
        }
      };
      sing(.05, 4350, .5, .60); sing(.31, 4720, .26, .80); sing(.12, 3980, .15, 1.2);
    });
    const chirp = (seconds, notes) => record(context, seconds, (d, rate, n) => { // notes: start, length, from, over, to, loudness
      for (const [at, long, f0, f1, f2, loud] of notes) {
        let phase = 0; const from = Math.floor(at * rate), m = Math.floor(long * rate);
        for (let i = 0; i < m && from + i < n; i += 1) {
          const q = i / m, f = q < .5 ? f0 + (f1 - f0) * q * 2 : f1 + (f2 - f1) * (q * 2 - 1);
          phase += TAU * f / rate;
          d[from + i] += Math.sin(phase + .35 * Math.sin(phase * 2)) * Math.sin(Math.PI * q) ** 1.4 * loud;
        }
      }
    });
    const birds = [
      chirp(1.1, [[0, .10, 3100, 4300, 3500, .7], [.17, .09, 3500, 4600, 3300, .8], [.32, .16, 4200, 3000, 2700, .9], [.56, .07, 3900, 4500, 4100, .5], [.66, .07, 3900, 4500, 4100, .5], [.76, .22, 4400, 3300, 2600, .8]]),
      chirp(1.2, Array.from({ length: 13 }, (_, i) => [i * .066, .046, 4500 - (i % 2) * 700, 4900 - (i % 2) * 700, 4300 - (i % 2) * 700, .28 + .4 * Math.sin(i / 12 * Math.PI)])),
      chirp(1.0, [[0, .24, 2300, 3500, 2600, .8], [.36, .13, 3300, 3700, 3300, .6], [.55, .30, 2600, 3900, 2200, .8]])
    ];
    made = { context, noise, crickets, birds };
    return made;
  }

  // ---------- Small building blocks ----------

  function tone({ context, out }, { f, to = f, time = .2, loud = .1, type = 'sine', wait = 0, attack = .006 }) {
    const at = context.currentTime + wait, o = context.createOscillator(), g = context.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + time);
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + time);
    o.connect(g); g.connect(out); o.start(at); o.stop(at + time + .03);
  }

  function breath({ context, out }, { from, to = from, time = .3, loud = .2, q = .8, type = 'bandpass', wait = 0, attack = .012 }) {
    const at = context.currentTime + wait, s = context.createBufferSource(), f = context.createBiquadFilter(), g = context.createGain();
    s.buffer = prepare(context).noise; s.loop = true;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + time);
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(loud, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + time);
    s.connect(f); f.connect(g); g.connect(out); s.start(at, Math.random() * 2); s.stop(at + time + .03);
  }

  const SOUNDS = {
    // a drop, and a glassy note that climbs while the row goes on
    nectar(o, step = 0) {
      const f = 523.25 * 2 ** (STEPS[Math.min(step, STEPS.length - 1)] / 12);
      tone(o, { f: f * .62, to: f * 1.25, time: .06, loud: .16 });
      tone(o, { f, time: .42, loud: .13, wait: .028 }); tone(o, { f: f * 2.76, time: .16, loud: .022, wait: .028 }); tone(o, { f: f * 2, time: .24, loud: .03, wait: .028 });
    },
    all(o) { [0, 4, 7, 12].forEach((s, i) => tone(o, { f: 783.99 * 2 ** (s / 12), time: .5, loud: .06, wait: .06 + i * .055 })); },
    bump(o) { breath(o, { from: 900, to: 260, time: .22, loud: .8, q: .7 }); breath(o, { from: 3600, to: 1500, time: .30, loud: .34, q: .6, wait: .02 }); tone(o, { f: 150, to: 58, time: .22, loud: .34 }); },
    web(o) { breath(o, { from: 2600, to: 900, time: .30, loud: .30, q: 1.4 }); tone(o, { f: 210, to: 120, time: .26, loud: .16, type: 'triangle' }); },
    snap(o) { [0, .03, .075, .10].forEach((wait, i) => breath(o, { from: 5200 - i * 700, to: 3000, time: .045, loud: .95, q: 2.2, wait, attack: .002 })); tone(o, { f: 900, to: 260, time: .08, loud: .10 }); },
    bubble(o) { tone(o, { f: 320, to: 980, time: .22, loud: .12 }); tone(o, { f: 480, to: 1500, time: .26, loud: .05, wait: .05 }); },
    pop(o) { tone(o, { f: 1150, to: 240, time: .07, loud: .26 }); breath(o, { from: 4200, to: 2200, time: .06, loud: .5, q: .8, attack: .002 }); },
    breeze(o) { breath(o, { from: 380, to: 1500, time: 1.3, loud: .60, q: .7, attack: .5 }); breath(o, { from: 2400, to: 4200, time: 1.0, loud: .12, q: .7, attack: .4 }); },
    flame(o) { breath(o, { from: 220, to: 1400, time: .55, loud: .95, q: .5, attack: .09 }); breath(o, { from: 900, to: 300, time: 1.3, loud: .30, q: .5, attack: .2, wait: .2 }); tone(o, { f: 90, to: 190, time: .5, loud: .20 }); },
    burn(o) { [0, .05, .09, .17].forEach((wait) => breath(o, { from: rand(1500, 3800), to: 900, time: .06, loud: .5, q: 1.8, wait, attack: .002 })); breath(o, { from: 500, to: 1600, time: .34, loud: .5, q: .6 }); },
    party(o) { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => { tone(o, { f: 392 * 2 ** (s / 12), time: .9, loud: .085, wait: i * .075, type: 'triangle' }); tone(o, { f: 784 * 2 ** (s / 12), time: .5, loud: .025, wait: i * .075 }); }); }
  };

  function play(kind, step) {
    const o = speaker();
    if (o && SOUNDS[kind]) SOUNDS[kind](o, step);
  }

  // The meadow itself. day as in flight-view.js; run only while flying.
  function scene(day, run) {
    const o = speaker();
    if (!o) { hush(); return; }
    const { context, out } = o, kit = prepare(context), now = context.currentTime;
    if (air?.context !== context) {
      const meadow = context.createGain();   // all that is always there, softer than what happens to the butterfly
      meadow.gain.value = .42; meadow.connect(out);
      const loop = (buffer, type, hertz) => {
        const s = context.createBufferSource(), f = context.createBiquadFilter(), g = context.createGain();
        s.buffer = buffer; s.loop = true; f.type = type; f.frequency.value = hertz; g.gain.value = 0;
        s.connect(f); f.connect(g); g.connect(meadow); s.start();
        return { s, f, g };
      };
      air = { context, meadow, wind: loop(kit.noise, 'lowpass', 420), wings: loop(kit.noise, 'bandpass', 240), night: loop(kit.crickets, 'highpass', 1500) };
    }
    const set = (node, v, slow = .15) => node.g.gain.setTargetAtTime(v, now, slow);
    const night = smooth(1.9, 2.8, day) * (1 - smooth(3.2, 3.9, day)), bright = day < 1.6 || day > 3.9;
    set(air.wind, run ? .16 + .05 * Math.sin(now * .5) + (run.speed || 0) / 5200 : .10, .4);
    air.wind.f.frequency.setTargetAtTime(330 + (run ? run.speed * .35 : 0), now, .3);
    set(air.night, night * .20, .8);
    // the beat of the wings, only on the way up
    set(air.wings, run?.lift ? .16 + .30 * Math.max(0, Math.sin(run.beat)) ** 2 : 0, .02);
    if (bright && now > nextBird) {
      nextBird = now + rand(1.8, 5.5);
      const s = context.createBufferSource(), g = context.createGain(), f = context.createBiquadFilter();
      s.buffer = kit.birds[Math.floor(Math.random() * kit.birds.length)]; s.playbackRate.value = rand(.86, 1.12);
      f.type = 'lowpass'; f.frequency.value = rand(3800, 6500); g.gain.value = rand(.05, .14);
      s.connect(f); f.connect(g);
      if (context.createStereoPanner) { const p = context.createStereoPanner(); p.pan.value = rand(-.8, .8); g.connect(p); p.connect(air.meadow); } else g.connect(air.meadow);
      s.start();
    }
  }

  function hush() {
    if (!air) return;
    const { context } = air;
    [air.wind, air.wings, air.night].forEach(({ s, g }) => { try { g.gain.setTargetAtTime(0, context.currentTime, .06); s.stop(context.currentTime + .4); } catch (_) { /* already stopped */ } });
    air = null;
  }

  window.BloomFlightSound = Object.freeze({ play, scene, hush });
})();
