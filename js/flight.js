/*
 * BloomWish butterfly flight: the rules.
 *
 * Hold a finger, the mouse or Space to fly up; let go to glide down. Drink nectar, visit the
 * flowers, keep away from thorns, branches, webs and wasps. Morning turns into night on the way.
 * flight-view.js draws it, flight-sound.js plays it.
 */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const modal = $('gameModal'), canvas = $('gameCanvas'), card = $('runPicture');
  if (!modal || !canvas || !window.BloomFlightView) return;

  const TAU = Math.PI * 2;
  const ART = window.BloomPictures.flight;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (lo, hi, v) => { const t = clamp((v - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t); };
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const choose = (list) => list[Math.floor(Math.random() * list.length)];

  const HEARTS = 3;
  const BODY = 23;                      // what can be hit: the body, not the wings
  const SIZE = 88;                      // length of a wing
  const LANE = [95, 800];               // highest and lowest place to fly
  const PARTIES = [20, 50, 100, 150, 200, 300, 400, 500];
  const KINDS = { monarch: 'Monarch', morpho: 'Blue morpho', violet: 'Violet swallowtail', magenta: 'Rose sunset' };
  // Seconds of flight, and the time of day by then (see DAY in flight-view.js).
  const HOURS = [[0, 0], [14, 0], [22, 1], [36, 1], [44, 2], [54, 2], [62, 3], [96, 3], [104, 4], [112, 4], [120, 5]];

  const PLURAL = { sunflower: 'sunflowers', rose: 'roses', tulip: 'tulips', lily: 'lilies', lavender: 'lavender', daisy: 'daisies', cherry: 'cherry blossoms', hydrangea: 'hydrangeas' };
  const FACTS = {
    sunflower: ['A sunflower head is made of hundreds of tiny flowers packed together.', 'Young sunflowers can follow the sun across the sky as they grow.', 'A sunflower seed is technically a small fruit called an achene.'],
    rose: ['Roses belong to the same plant family as apples and strawberries.', 'Rose hips, the fruit of the rose, are rich in vitamin C.'],
    tulip: ['Tulips grow from bulbs.', 'Cut tulips can keep growing in the vase.'],
    lily: ['True lilies grow from scaly bulbs.', 'True lilies are very poisonous to cats, so keep them apart.'],
    lavender: ['Lavender belongs to the mint family.', 'Bees are very fond of lavender.'],
    daisy: ['A daisy head is made of many tiny flowers.', 'The name daisy comes from “day’s eye”.'],
    cherry: ['In Japan, the custom of enjoying cherry blossoms is called hanami.', 'Cherry trees belong to the rose family.'],
    hydrangea: ['In some hydrangeas, soil acidity can change the flowers from blue to pink.', 'A hydrangea head is a cluster of many small flowers.']
  };

  const flowerKey = () => { const key = document.documentElement.dataset.flower; return PLURAL[key] ? key : 'sunflower'; };
  const bestKey = () => `bloomwish-flight-${String(window.BloomWishConfig?.to || 'guest').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 32) || 'guest'}`;
  const recall = (key, fallback) => { try { return localStorage.getItem(key) ?? fallback; } catch (_) { return fallback; } };
  const keep = (key, value) => { try { localStorage.setItem(key, String(value)); } catch (_) { /* storage is optional */ } };
  const sound = (kind, step) => { if (run.phase !== 'show') window.BloomFlightSound?.play(kind, step); };

  let view = null;                      // the painter, made when it is first needed
  let failed = false;
  let kind = KINDS[recall('bloomwish-butterfly', '')] ? recall('bloomwish-butterfly', '') : 'monarch';
  let frame = 0, last = 0, average = 16, cardSeen = false;
  let run = fresh('closed');

  // ---------- A new flight ----------

  function fresh(phase) {
    return {
      phase, x: 0, t: 0, flown: 0, speed: 0, y: 430, vy: 0, lift: false, beat: 0, rate: 3, amp: .6, open: .5, pitch: .1, size: SIZE,
      hearts: HEARTS, nectar: 0, streak: 0, streakTime: 0, party: 0, safe: 0, bubble: 0, breeze: 0, flame: 0, flameLight: 0, bubbleLight: 0,
      things: [], bits: [], way: [], visited: new Set(), nextX: 0, beats: 0, last: '', gifts: ['bubble', 'puff', 'flame'], nextGift: 5,
      shake: 0, hurt: 0, flash: 0, slow: 1, caught: 0, stage: -1, perch: null, rest: 0, gust: 0, alpha: 1
    };
  }

  const heroX = () => clamp(view.wide * .27, 170, 470);
  const pace = () => (view.wide < 900 ? .82 : 1);

  function dayAt(t) {
    const long = HOURS[HOURS.length - 1][0], q = t % long;
    let i = 0;
    while (HOURS[i + 1][0] < q) i += 1;
    const [a, from] = HOURS[i], [b, to] = HOURS[i + 1];
    return mix(from, to, smooth(a, b, q)) % 5;
  }

  function begin(phase = 'flying') {
    const old = run;
    run = fresh(phase);
    run.x = old.x || 0; run.size = old.size || SIZE; run.y = old.phase === 'intro' ? old.y : 430; run.beat = old.beat;
    run.nextX = run.x + heroX() + 1500;
    run.way = [[run.x + heroX() - 400, 430], [run.x + heroX() + 200, 430]];
    // The first drops lie on a gentle wave, so the hand learns to hold and let go.
    [[620, 330], [1000, 520], [1360, 400]].forEach(([dx, y]) => run.way.push([run.x + heroX() + dx, y]));
    trail(run.x + heroX() + 420, run.x + heroX() + 1240, 10);
  }

  // The way that is always free: a smooth line through the gaps. Drops lie on it.
  function wayAt(x) {
    const w = run.way;
    let i = 1;
    while (i < w.length - 1 && w[i][0] < x) i += 1;
    const [ax, ay] = w[i - 1], [bx, by] = w[i], t = clamp((x - ax) / Math.max(1, bx - ax), 0, 1);
    return mix(ay, by, .5 - .5 * Math.cos(t * Math.PI));
  }

  function trail(from, to, count, wave = 0) {
    const id = Symbol('trail');
    for (let i = 0; i < count; i += 1) {
      const t = count > 1 ? i / (count - 1) : 0, x = mix(from, to, t);
      run.things.push({ type: 'nectar', x, y: clamp(wayAt(x) + Math.sin(t * Math.PI * 2) * wave, LANE[0] + 20, LANE[1] - 60), r: 16, trail: id, left: count });
    }
    if (Math.random() < .16 && count > 4) { const o = run.things[run.things.length - 1 - Math.floor(count / 2)]; o.r = 25; o.worth = 3; }
  }

  // One more piece of the course.
  function extend() {
    const level = smooth(0, 95, run.t) + .45 * smooth(110, 260, run.t), s = ART.scale, x = run.nextX, [px, py] = run.way[run.way.length - 1];
    const speed = Math.max(run.speed, 300), reach = Math.min(290, (x - px) / speed * 235);
    const options = run.beats < 1 ? ['cane'] : run.beats < 2 ? ['branch'] : run.beats < 4 ? ['cane', 'branch', 'web'] : run.beats < 7 ? ['cane', 'branch', 'web', 'gate', 'gate'] : ['cane', 'branch', 'web', 'gate', 'gate', 'gate', 'wasp', 'wasp', 'pair'];
    let type = choose(options);
    if (type === run.last && options.length > 1) type = choose(options.filter((o) => o !== run.last));
    run.last = type; run.beats += 1;
    let y = py;
    const near = (want) => clamp(want, py - reach, py + reach);
    const cane = (at, top) => { const n = Math.floor(Math.random() * 3); run.things.push({ type: 'cane', n, x: at, y: top, w: ART.cane[n].w * s, h: ART.cane[n].h * s, flip: Math.random() < .5 }); };
    const branch = (at, low) => { const n = Math.floor(Math.random() * 3); run.things.push({ type: 'branch', n, x: at, y: low, w: ART.branch[n].w * s, h: ART.branch[n].h * s, flip: Math.random() < .5 }); };
    if (type === 'cane') { const top = clamp(near(rand(330, 470) - level * 60) + rand(120, 160), 400, 640); y = Math.min(near(top - 150), top - 118); cane(x, top); }
    else if (type === 'branch') { const low = clamp(near(rand(420, 600) + level * 50) - rand(120, 160), 190, 500); y = Math.max(near(low + 150), low + 118); branch(x, low); }
    else if (type === 'gate' || type === 'pair') {
      const gap = mix(385, 285, level);
      y = clamp(near(rand(250, 640)), 240, 610);
      cane(x + rand(-50, 50), y + gap / 2); branch(x + rand(-50, 50), y - gap / 2);
      if (type === 'pair') { // a second gate soon after, a little higher or lower
        const x2 = x + 520 + speed * .35, y2 = clamp(y + rand(-1, 1) * 120, 240, 610);
        run.way.push([x, y]); cane(x2 + rand(-40, 40), y2 + gap / 2 + 14); branch(x2 + rand(-40, 40), y2 - gap / 2 - 14);
        trail(x - 40, x2 + 40, 5); run.way.push([x2, y2]); run.nextX = x2 + gapAfter(level);
        return;
      }
    } else if (type === 'web') {
      const ry = rand(150, 182), high = py > 430, at = high ? clamp(rand(210, 300), 200, 320) : clamp(rand(540, 620), 520, 640);
      y = high ? at + ry + 105 : at - ry - 105;
      run.things.push({ type: 'web', n: 0, x, y: at, rx: rand(96, 112), ry, hx: 0, hy: 0, pull: 0, torn: 0 });
    } else { // a wasp comes the other way, up and down
      const at = py > 450 ? rand(230, 330) : rand(540, 640);
      y = clamp(at > 440 ? at - 270 : at + 270, 200, 650);
      run.things.push({ type: 'wasp', x: x + 260, y: at, home: at, swing: rand(55, 95), turn: rand(0, TAU), tilt: 0 });
      if (level > .55) run.things.push({ type: 'wasp', x: x + 620, y: at + 60, home: clamp(at + rand(-50, 50), 200, 680), swing: rand(40, 70), turn: rand(0, TAU), tilt: 0 });
    }
    y = clamp(y, LANE[0] + 45, 690);
    run.way.push([x - 60, y], [x + 60, y]);
    const roll = Math.random();
    if (roll < .55) trail(x - 190, x + 190, 5); else if (roll < .90) trail(px + 190, x - 170, clamp(Math.round((x - px - 360) / 92), 3, 8), 34);
    if (run.beats >= run.nextGift) { // a present on the way
      const gift = run.gifts.shift(); run.gifts.push(gift); run.nextGift = run.beats + 6;
      const gx = (px + x) / 2 + 20, gy = clamp(wayAt(gx) + (Math.random() < .5 ? -95 : 95), 190, 640);
      run.things = run.things.filter((o) => o.type !== 'nectar' || Math.hypot(o.x - gx, o.y - gy) > 74);
      run.things.push({ type: gift, x: gx, y: gift === 'puff' ? Math.max(gy, 400) : gy, r: gift === 'bubble' ? 40 : 52 });
    }
    run.nextX = x + gapAfter(level);
  }

  const gapAfter = (level) => mix(860, 640, level) + Math.max(run.speed, 300) * .55 + rand(-40, 90);

  // ---------- Rules ----------

  // How far a cane reaches up, or a branch down, at this place. Null where there is nothing.
  function edgeOf(o, x) {
    const list = ART[o.type][o.n].solid, u = (x - o.x) / o.w + .5, at = Math.floor((o.flip ? 1 - u : u) * list.length);
    if (at < 0 || at >= list.length || list[at] < 0) return null;
    return o.type === 'cane' ? o.y + list[at] * o.h : o.y - (1 - list[at]) * o.h;
  }

  function touches(o, x, y) {
    if (o.type === 'cane' || o.type === 'branch') {
      if (Math.abs(x - o.x) > o.w / 2 + BODY) return false;
      for (const dx of [-BODY * .8, -BODY * .3, BODY * .3, BODY * .8]) {
        const edge = edgeOf(o, x + dx), r = Math.sqrt(BODY * BODY - dx * dx);
        if (edge !== null && (o.type === 'cane' ? y + r > edge : y - r < edge)) return true;
      }
      return false;
    }
    if (o.type === 'web') return !o.torn && ((x - o.x) / (o.rx * .62)) ** 2 + ((y - o.y) / (o.ry * .84)) ** 2 < 1;
    if (o.type === 'wasp') return !o.gone && Math.hypot((x - o.x) * .85, y - o.y) < BODY + 27;
    return false;
  }

  const bit = (type, x, y, o = {}) => { if (run.bits.length < 260) run.bits.push({ type, x, y, vx: 0, vy: 0, life: 1, fade: .4, size: 20, turn: rand(0, TAU), spin: rand(-3, 3), color: [1, 1, 1], n: Math.floor(Math.random() * 4), pull: 60, drag: .4, ...o }); };
  function burst(count, make) { if (!still) for (let i = 0; i < count; i += 1) make(i, rand(0, TAU)); }

  function bump(o) {
    const x = heroX();
    if (run.flame > 0) { // the blue flame burns its way through
      if (o.type === 'web') { o.torn = .001; o.hy = (run.y - o.y) / o.ry; }
      if (o.type === 'wasp') { o.gone = 1; o.vy = -160; }
      if (o.type === 'cane' || o.type === 'branch') { if (o.burnt) return; o.burnt = true; o.knock = 26; }
      burst(26, (_, a) => bit('fire', x + rand(-10, 40), run.y + rand(-40, 40), { vx: Math.cos(a) * 190, vy: Math.sin(a) * 190 - 60, size: rand(26, 64), life: rand(.3, .8), pull: -160 }));
      sound('burn');
      return;
    }
    if (run.safe > 0) return;
    if (o.type === 'web') { o.hx = -.2; o.hy = clamp((run.y - o.y) / o.ry, -.8, .8); o.held = .42; run.caught = .42; }
    if (o.type === 'wasp') { o.gone = 1; o.vy = -120; }
    if (o.type === 'cane' || o.type === 'branch') { o.knock = 34; run.vy = o.type === 'cane' ? -430 : 380; }
    if (run.bubble > 0) {
      run.bubble = 0; run.safe = 1.5;
      burst(22, (_, a) => bit('glint', x + Math.cos(a) * 80, run.y + Math.sin(a) * 80, { vx: Math.cos(a) * 160, vy: Math.sin(a) * 160, size: rand(14, 34), life: rand(.3, .7), color: [.8, .92, 1], pull: 240 }));
      sound('pop'); toast('The bubble saved you');
      return;
    }
    run.hearts -= 1; run.safe = 1.9; run.streak = 0;
    run.shake = 1; run.hurt = 1; run.slow = still ? 1 : .35;
    const dust = { monarch: [1, .66, .24], morpho: [.36, .62, 1], violet: [.76, .66, 1], magenta: [1, .44, .66] }[kind];
    burst(30, (_, a) => bit('dust', x, run.y, { vx: Math.cos(a) * rand(30, 210), vy: Math.sin(a) * rand(30, 210), size: rand(5, 12), life: rand(.5, 1.3), color: dust, pull: 90, drag: .12 }));
    sound(o.type === 'web' ? 'web' : 'bump');
    navigator.vibrate?.(45);
    toast(run.hearts ? { cane: 'Ouch, thorns', branch: 'Mind the branch', web: 'Caught, and free again', wasp: 'A wasp!' }[o.type] : '');
    hud();
    if (run.hearts <= 0) land();
  }

  function drink(o, worth) {
    run.nectar += worth;
    run.streak = run.streakTime > 0 ? run.streak + 1 : 1; run.streakTime = 1.3;
    sound('nectar', run.streak - 1);
    const y = o.y;
    burst(worth > 1 ? 12 : 5, (_, a) => bit('glint', o.x - run.x, y, { vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, size: rand(10, 26), life: rand(.25, .55), color: [1, .80, .36], pull: 60 }));
    if (o.trail) {
      const rest = run.things.filter((q) => q.trail === o.trail && q !== o);
      if (rest.length) rest[0].taken = (o.taken || 0) + 1;
      rest.forEach((q) => { q.taken = Math.max(q.taken || 0, (o.taken || 0) + 1); });
      if (!rest.length && (o.taken || 0) + 1 === o.left && o.left >= 4) { run.nectar += 2; toast('Every drop! +2'); sound('all'); }
    }
    const goal = PARTIES[run.party] ?? (run.party - PARTIES.length + 1) * 100 + PARTIES[PARTIES.length - 1];
    if (run.nectar >= goal) { run.party += 1; party(goal); }
    hud();
  }

  function party(goal) {
    const back = run.hearts < HEARTS;
    if (back) run.hearts += 1;
    toast(`${goal} drops!${back ? ' A heart comes back.' : ''}`, 2600);
    sound('party');
    burst(46, (i) => bit('petal', rand(0, view.wide), view.top + rand(-260, -30), { vx: rand(-70, -10), vy: rand(60, 160), size: rand(30, 58), life: rand(3, 5.2), fade: .8, pull: 26, drag: .72 }));
  }

  function gift(o) {
    if (o.type === 'bubble') { run.bubble = 14; sound('bubble'); toast('A bubble around you: one bump is free'); }
    else if (o.type === 'puff') {
      run.breeze = 8; run.gust = 1; sound('breeze'); toast('The breeze brings nectar to you');
      burst(34, (_, a) => bit('seed', o.x - run.x + Math.cos(a) * 40, o.y + Math.sin(a) * 40, { vx: Math.cos(a) * 60 + rand(20, 150), vy: Math.sin(a) * 60 - rand(10, 60), size: rand(44, 74), life: rand(2.2, 4.4), fade: 1, spin: rand(-.8, .8), turn: rand(-.7, .7), pull: -4, drag: .75 }));
    } else { run.flame = 7; run.flash = still ? 0 : .30; sound('flame'); toast('Blue flame: nothing can stop you'); }
  }

  // Out of hearts: no fall, just a rest on the next flower.
  function land() {
    run.phase = 'landing'; run.lift = false; run.rest = 0; run.flame = Math.min(run.flame, .4); run.bubble = 0;
    $('gameHud').hidden = true; $('pauseGame').hidden = true;
  }

  function result() {
    run.phase = 'over';
    const way = Math.floor(run.flown / 100), before = Number(recall(bestKey(), 0)) || 0, best = Math.max(before, way);
    keep(bestKey(), best);
    const facts = FACTS[flowerKey()], at = Number(recall('bloomwish-fact', 0)) || 0;
    keep('bloomwish-fact', at + 1);
    $('resultTitle').textContent = way > before && before ? 'Your longest flight' : 'Time for a rest';
    $('resultWay').textContent = `${way.toLocaleString()} m`; $('resultNectar').textContent = run.nectar.toLocaleString(); $('resultBest').textContent = `${best.toLocaleString()} m`;
    $('resultFact').textContent = `Did you know? ${facts[at % facts.length]}`;
    $('gameResult').hidden = false;
    $('playAgain').focus({ preventScroll: true });
  }

  // ---------- Time passes ----------

  function step(dt) {
    const r = run, x = heroX(), show = r.phase === 'show', flying = r.phase === 'flying' || show;
    r.t += dt;
    for (const key of ['safe', 'streakTime', 'bubble', 'breeze', 'flame', 'caught']) r[key] = Math.max(0, r[key] - dt);
    r.shake = Math.max(0, r.shake - dt * 2.4); r.hurt = Math.max(0, r.hurt - dt * 1.7); r.flash = Math.max(0, r.flash - dt * 1.6); r.gust = Math.max(0, r.gust - dt * .3);
    r.slow += (1 - r.slow) * Math.min(1, dt * 3.4);
    r.flameLight += ((r.flame > 0 ? 1 : 0) - r.flameLight) * Math.min(1, dt * 7);
    r.bubbleLight += ((r.bubble > 0 ? 1 : 0) - r.bubbleLight) * Math.min(1, dt * (r.bubble > 0 ? 8 : 30));

    if (flying) {
      if (show) steer();
      const top = Math.min(345 + r.t * 2.7, 610 + 110 * smooth(120, 280, r.t)) * pace(), want = top * (r.caught > 0 ? .10 : 1) * (r.flame > 0 ? 1.32 : 1);
      r.speed += (want - r.speed) * Math.min(1, dt * (r.caught > 0 ? 9 : 2.2));
      r.x += r.speed * dt; r.flown += r.speed * dt;
      // hold: up. let go: a glide that becomes a sink
      const aim = r.lift ? -455 : 400;
      r.vy += (aim - r.vy) * (1 - Math.exp(-dt * (r.lift ? 5.4 : 3.3)));
      if (r.caught > 0) r.vy *= Math.exp(-dt * 12);
      r.y += r.vy * dt;
      if (r.y < LANE[0]) { r.y = LANE[0]; r.vy = Math.max(r.vy, 0); }
      if (r.y > LANE[1]) { r.y = LANE[1]; r.vy = Math.min(r.vy, 0); }
      while (r.nextX < r.x + view.wide + 900) extend();
      while (r.way.length > 4 && r.way[1][0] < r.x - 300) r.way.shift();
    } else if (r.phase === 'landing') settle(dt);
    else if (r.phase === 'intro') hover(dt);
    r.size += (SIZE - r.size) * Math.min(1, dt * (r.phase === 'intro' ? 0 : 1.8));

    // wings: quick strokes on the way up, slow ones and open wings on the way down
    const busy = r.lift || r.phase === 'landing' && r.rest < .8, perched = r.phase === 'over' || r.phase === 'landing' && r.rest >= 1;
    const rate = perched ? .28 : busy ? 8.6 : r.phase === 'intro' ? 4.4 : 4.2, amp = perched ? .42 : busy ? 1.02 : .62, open = perched ? .92 : busy ? .34 : .52;
    r.rate += (rate - r.rate) * Math.min(1, dt * 9); r.amp += (amp - r.amp) * Math.min(1, dt * 8); r.open += (open - r.open) * Math.min(1, dt * 6);
    r.beat += dt * TAU * r.rate;
    const nose = perched ? .16 : clamp(-r.vy / 760, -.42, .56) + .10;
    r.pitch += (nose - r.pitch) * Math.min(1, dt * 7);

    if (flying) meet(dt, x);
    move(dt, x);
    const day = show ? dayAt(r.t * 1.9) : dayAt(r.t), stage = Math.round(day) % 5;
    r.day = r.phase === 'intro' ? .72 : r.phase === 'landing' || r.phase === 'over' ? r.day : day;
    if (r.phase === 'flying' && stage !== r.stage) { r.stage = stage; if (r.t > 1) title(window.BloomFlightView.stages[stage]); }
  }

  // The meeting of the butterfly with everything on the way.
  function meet(dt, x) {
    const r = run, X = r.x + x;
    for (const o of r.things) {
      if (o.type === 'nectar') {
        if (r.breeze > 0) { const dx = X - o.x, dy = r.y - o.y, d = Math.hypot(dx, dy); if (d < 430) { const k = Math.min(1, dt * (2.2 + (430 - d) / 55)); o.x += dx * k; o.y += dy * k; } }
        if (Math.hypot(o.x - X, o.y - r.y) < o.r + BODY + 24) { o.gone = 2; drink(o, o.worth || 1); }
      } else if (['bubble', 'puff', 'flame'].includes(o.type)) { if (Math.hypot(o.x - X, o.y - r.y) < o.r + BODY + 16) { o.gone = 2; gift(o); } }
      else if (Math.abs(o.x - X) < 340 && touches(o, X, r.y)) { bump(o); if (r.phase === 'landing') return; }
    }
    // a flower gives nectar the first time it is visited
    for (const p of view.near || []) {
      if (r.visited.has(p.i) || Math.hypot(p.x - X, p.y - r.y) > 66) continue;
      r.visited.add(p.i);
      burst(16, (_, a) => bit('dust', p.x - r.x + rand(-24, 24), p.y + rand(-10, 16), { vx: Math.cos(a) * rand(10, 90), vy: Math.sin(a) * rand(10, 70) - 60, size: rand(4, 10), life: rand(.6, 1.5), color: [1, .86, .34], pull: 50, drag: .3 }));
      drink({ x: p.x, y: p.y }, 1);
    }
  }

  function move(dt, x) {
    const r = run, scroll = r.speed * dt;
    for (const o of r.things) {
      if (o.knock) o.knock *= Math.exp(-dt * 5);
      if (o.type === 'wasp') {
        o.turn += dt * 2.7;
        if (o.gone === 1) { o.vy += 900 * dt; o.y += o.vy * dt; o.x += 60 * dt; o.tilt -= dt * 5; }
        else { o.x -= 105 * dt * pace(); const y = o.home + Math.sin(o.turn) * o.swing; o.tilt += (clamp((y - o.y) * .06, -.4, .4) - o.tilt) * Math.min(1, dt * 6); o.y = y; }
      }
      if (o.type === 'web') {
        if (o.held > 0) { o.held -= dt; o.pull = Math.min(1, (o.pull || 0) + dt * 5); o.hy += ((r.y - o.y) / o.ry - o.hy) * Math.min(1, dt * 8); if (o.held <= 0) { o.torn = .001; sound('snap'); } }
        else o.pull = (o.pull || 0) * Math.exp(-dt * 7);
        if (o.torn) o.torn = Math.min(1, o.torn + dt * 1.5);
      }
    }
    r.things = r.things.filter((o) => o.gone !== 2 && o.x > r.x - 620 && o.y < 1500);
    for (const b of r.bits) {
      const drag = Math.pow(b.drag, dt);
      b.life -= dt; b.vx *= drag; b.vy = b.vy * drag + b.pull * dt;
      const flutter = b.type === 'petal' || b.type === 'seed' ? Math.sin(b.life * 3 + b.n) * 34 * dt : 0;
      b.x += b.vx * dt - scroll * (b.type === 'fire' ? .5 : .85) + flutter; b.y += b.vy * dt; b.turn += b.spin * dt;
    }
    r.bits = r.bits.filter((b) => b.life > 0 && b.x > -160);
    if (r.breeze > 0 && !still && Math.random() < dt * 9) bit('seed', view.wide + 60, rand(150, 700), { vx: -rand(120, 260), vy: rand(-20, 20), size: rand(34, 62), life: 5, fade: 1, spin: rand(-.5, .5), turn: rand(-.8, .8), pull: 0, drag: .95 });
    if (r.safe > 0 && r.phase !== 'landing') r.alpha = .70 + .30 * Math.sin(r.t * 24); else r.alpha = 1;
  }

  // Start screen: it hangs in the air before you, close enough to see its wings.
  function hover(dt) {
    const r = run;
    r.speed += (46 - r.speed) * Math.min(1, dt * 2); r.x += r.speed * dt;
    r.y = (view.tall > 1100 ? 335 : 430) + Math.sin(r.t * 1.1) * 24; r.vy = -Math.cos(r.t * 1.1) * 60;   // clear of the words on an upright phone
  }

  function settle(dt) {
    const r = run, x = heroX();
    r.perch ||= (view.near || []).filter((p) => p.x > r.x + x + r.speed * .55 && p.x < r.x + x + 900).sort((a, b) => a.x - b.x)[0] || { x: r.x + x + 420, y: view.tall > 1100 ? view.top + view.tall * .36 : 720 };
    r.rest = Math.min(1.7, r.rest + dt * .72);
    const live = (view.near || []).find((p) => p.i === r.perch.i) || r.perch, k = smooth(0, 1, r.rest);
    // upright phone: a flower that stands higher, clear of the words
    if (view.tall > 1100) r.perch.by = smooth(0, 1.2, r.rest) * clamp((r.perch.low ??= live.y) - (view.top + view.tall * .33), 0, 420);
    const goal = live.x - x + r.size * .10, far = goal - r.x;
    r.speed = clamp(far * mix(1.4, 5, k), 0, Math.max(r.speed, 120)); r.x += r.speed * dt;
    const wantY = live.y - 26 - (1 - k) * 150 * Math.sin(k * Math.PI), before = r.y;
    r.y += (wantY - r.y) * Math.min(1, dt * mix(1.2, 9, k)); r.vy = dt ? (r.y - before) / dt * .5 : 0;
    if (r.rest >= 1.7) result();
  }

  // The little film on the page flies by itself.
  function steer() {
    const r = run, X = r.x + heroX(), ahead = wayAt(X + r.speed * .26), wasp = r.things.find((o) => o.type === 'wasp' && !o.gone && o.x > X - 40 && o.x < X + 420);
    let want = ahead;
    if (wasp && Math.abs(wasp.y - want) < 130) want = wasp.y > 430 ? wasp.y - 170 : wasp.y + 170;
    r.lift = r.y + r.vy * .16 > want + (r.lift ? -10 : 12);
  }

  // ---------- Words on the screen ----------

  let toastTimer = 0, stageTimer = 0;
  function toast(text, time = 1700) {
    if (run.phase === 'show') return;
    const el = $('gameToast');
    window.clearTimeout(toastTimer);
    el.classList.toggle('is-visible', Boolean(text));
    if (!text) return;
    el.textContent = text;
    toastTimer = window.setTimeout(() => el.classList.remove('is-visible'), time);
  }
  function title(text) {
    const el = $('flightStage');
    el.textContent = text; el.classList.add('is-visible');
    window.clearTimeout(stageTimer);
    stageTimer = window.setTimeout(() => el.classList.remove('is-visible'), 2600);
  }

  const shown = {};
  function show(id, value) { if (shown[id] !== value) { shown[id] = value; $(id).textContent = value; } }
  function hud() {
    if (run.phase === 'show') return;
    show('nectarCount', run.nectar.toLocaleString()); show('wayCount', Math.floor(run.flown / 100).toLocaleString());
    if (shown.hearts !== run.hearts) {
      shown.hearts = run.hearts;
      $('heartCount').setAttribute('aria-label', `${run.hearts} of ${HEARTS} hearts`);
      [...$('heartCount').children].forEach((el, i) => el.classList.toggle('is-gone', i >= run.hearts));
    }
    const power = run.phase === 'landing' || run.phase === 'over' ? null : run.flame > 0 ? ['Blue flame', run.flame / 7] : run.breeze > 0 ? ['Breeze', run.breeze / 8] : run.bubble > 0 ? ['Bubble', run.bubble / 14] : null, el = $('powerStatus');
    el.classList.toggle('is-visible', Boolean(power));
    if (power) { show('powerName', power[0]); el.style.setProperty('--left', power[1].toFixed(3)); }
  }

  // ---------- Every frame ----------

  function paint(dt) {
    const r = run, L = window.BloomFlightView.lightAt(r.day || 0), a = r.beat, amp = r.amp, open = r.open;
    view.draw({
      x: r.x, t: r.t, dt, day: r.day || 0, things: r.things, bits: r.bits, still, flying: r.phase !== 'over',
      shake: r.shake * r.shake, hurt: r.hurt * r.hurt, flash: r.flash, gust: r.gust, raise: r.perch?.by ? r.perch : null,
      hero: {
        x: r.phase === 'intro' ? introX() : heroX() + (introX() - heroX()) * clamp((r.size - SIZE) / 100, 0, 1), y: r.y, bob: -Math.sin(a + .8) * r.size * .055 * Math.min(1, amp), size: r.size, pitch: r.pitch, kind, rate: r.rate, alpha: r.alpha,
        flap: (lag) => open + amp * Math.sin(a - lag), glow: smooth(.45, .95, L.night), flame: r.flameLight, bubble: r.bubbleLight, bubbleEnds: r.bubble > 0 && r.bubble < 2.5
      }
    });
  }
  const introX = () => (view.wide > 1150 ? view.wide * .30 : view.wide * .5);

  function tick(now) {
    frame = 0;
    if (!running()) return;
    frame = requestAnimationFrame(tick);
    const gone = now - last;
    if (run.phase === 'show' && gone < 15) return;                  // the film on the page does not need more than 60 a second
    last = now;
    const dt = clamp(gone / 1000, 0, .05);
    pacing(gone);
    advance(dt);
  }

  function advance(dt) {
    let left = run.phase === 'paused' ? 0 : dt * run.slow;
    const parts = Math.max(1, Math.ceil(left * 120));
    for (let i = 0; i < parts && left > 0; i += 1) step(left / parts);
    paint(run.phase === 'paused' ? 0 : dt * run.slow);
    if (run.phase === 'show') { const g = card.getContext('2d'); g.drawImage(canvas, 0, 0, card.width, card.height); } else { hud(); window.BloomFlightSound?.scene(run.day || 0, run.phase === 'flying' ? run : null); }
  }

  // Slow device: fewer pixels first, then fewer effects.
  let slowFor = 0;
  function pacing(gone) {
    if (!view || view.fixed || gone > 250) return;
    average += (gone - average) * .05;
    slowFor = average > 25 ? slowFor + gone : 0;
    if (slowFor < 900) return;
    slowFor = 0; average = 16;
    if (!view.plain) view.plain = true; else if (view.quality > .5) view.quality *= .8; else return;
    size();
  }

  const running = () => Boolean(view?.ready) && !document.hidden && (run.phase === 'show' ? cardSeen : run.phase !== 'closed');
  function wake() { if (!frame && running()) { last = performance.now(); frame = requestAnimationFrame(tick); } }

  function size() {
    if (!view) return;
    if (run.phase === 'show' || run.phase === 'closed') {
      const w = card.clientWidth, h = card.clientHeight;
      if (!w || !h) return;
      view.resize(w, h, Math.min(window.devicePixelRatio || 1, 1.5));
      card.width = view.w; card.height = view.h;
    } else view.resize(modal.clientWidth || window.innerWidth, modal.clientHeight || window.innerHeight, window.devicePixelRatio || 1);
  }

  // ---------- Getting ready ----------

  let loading = null;
  async function ready() {
    if (failed) return false;
    if (!view) {
      view = location.protocol === 'file:' ? null : window.BloomFlightView.create(canvas); // browsers do not let a page opened from disk use its pictures here
      if (!view) { failed = true; return false; }
      canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); if (run.phase === 'flying') pause(); });
      canvas.addEventListener('webglcontextrestored', () => { view.build(); loading = null; prepare(); });
    }
    loading = (async () => view.load({ flower: flowerKey(), kind }))();
    try { return await loading; } catch (_) { return false; }
  }

  async function prepare() {
    const fine = await ready();
    if (fine) { size(); wake(); }
    return fine;
  }

  // The film starts when the visitor looks at it, and stops when they leave. Until then there is a still picture.
  async function film() {
    if (!cardSeen || run.phase !== 'closed' || navigator.connection?.saveData) return;
    if (!await prepare() || run.phase !== 'closed' || !cardSeen) return;
    run.phase = 'show'; size(); begin('show');
    card.classList.add('is-playing');
    if (still) { for (let i = 0; i < 200; i += 1) step(1 / 40); paint(0); card.getContext('2d').drawImage(canvas, 0, 0, card.width, card.height); run.phase = 'closed'; return; }
    wake();
  }

  // Behind the game the page stands still.
  function cover(on) { document.body.classList.toggle('modal-open', on); window.dispatchEvent(new CustomEvent('bloomwish:cover')); }

  async function open() {
    run = fresh('intro'); run.size = 150; run.day = .72; run.y = 400;
    modal.hidden = false; modal.classList.toggle('is-failed', false);
    cover(true);
    $('gameIntro').hidden = false; $('gamePause').hidden = true; $('gameResult').hidden = true; $('gameHud').hidden = true; $('pauseGame').hidden = true;
    ['gameToast', 'flightStage', 'powerStatus'].forEach((id) => $(id).classList.remove('is-visible'));
    portraits();
    $('startGame').focus({ preventScroll: true });
    modal.classList.add('is-loading');
    const fine = await prepare();
    modal.classList.remove('is-loading'); modal.classList.toggle('is-failed', !fine);
    if (fine) { run.size = view.wide > 1150 ? 178 : 150; size(); wake(); }
  }

  function start() {
    if (!view?.ready) return;
    ['gameIntro', 'gamePause', 'gameResult'].forEach((id) => { $(id).hidden = true; });
    begin('flying');
    $('gameHud').hidden = false; $('pauseGame').hidden = false;
    delete shown.hearts; hud();
    toast('Hold to fly up. Let go to glide down.', 3400);
    canvas.focus({ preventScroll: true });
    wake();
  }

  function pause() {
    if (run.phase !== 'flying') return;
    run.phase = 'paused'; run.lift = false;
    $('gamePause').hidden = false; $('pauseGame').hidden = true;
    window.BloomFlightSound?.hush();
    $('resumeGame').focus({ preventScroll: true });
  }
  function resume() {
    if (run.phase !== 'paused') return;
    run.phase = 'flying'; $('gamePause').hidden = true; $('pauseGame').hidden = false;
    canvas.focus({ preventScroll: true });
    last = performance.now(); wake();
  }
  function close() {
    run = fresh('closed');
    modal.hidden = true; cover(false);
    window.BloomFlightSound?.hush();
    $('launchGame')?.focus({ preventScroll: true });
    film();
  }

  // The four butterflies to choose from, drawn with the pictures they fly with.
  function portraits() {
    const box = $('flightKinds');
    if (!box.children.length) {
      box.innerHTML = Object.entries(KINDS).map(([key, name]) => `<label class="flight-kind"><input type="radio" name="butterfly" value="${key}"${key === kind ? ' checked' : ''}><canvas width="220" height="200" aria-hidden="true"></canvas><span>${name}</span></label>`).join('');
      box.addEventListener('change', (event) => { kind = event.target.value; keep('bloomwish-butterfly', kind); view?.load({ flower: flowerKey(), kind }); });
      for (const el of box.querySelectorAll('label')) {
        const key = el.querySelector('input').value, image = new Image();
        image.onload = () => {
          const g = el.querySelector('canvas').getContext('2d'), places = ART.wings[key], s = 84;
          for (const side of [-1, 1]) for (const part of ['hind', 'fore']) {
            const [x, y, w, h, wx, wy, ww, wh] = places[part];
            g.save(); g.translate(110, 112); g.scale(side, 1); g.drawImage(image, x, y, w, h, wx * s + 3, -wy * s - (part === 'fore' ? 6 : -1), ww * s, wh * s); g.restore();
          }
          g.fillStyle = '#17100c'; g.beginPath(); g.ellipse(110, 124, 4.6, 34, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(110, 86, 5, 0, TAU); g.fill();
          g.strokeStyle = '#17100c'; g.lineWidth = 1.6;
          for (const side of [-1, 1]) { g.beginPath(); g.moveTo(110 + side, 82); g.quadraticCurveTo(110 + side * 9, 62, 110 + side * 24, 46); g.stroke(); g.beginPath(); g.arc(110 + side * 24, 46, 2.4, 0, TAU); g.fillStyle = '#17100c'; g.fill(); }
        };
        image.src = `./img/flight/wings-${key}.webp?v=5`;
      }
    }
  }

  function words() {
    const name = PLURAL[flowerKey()];
    $('runPoster').src = `./img/flight/poster-${flowerKey()}.webp?v=5`;
    $('runText').textContent = `Fly through the ${name} from morning into the night. Drink nectar, and mind the thorns, webs and wasps.`;
  }

  // ---------- Hands ----------

  modal.addEventListener('pointerdown', (event) => {
    if (run.phase !== 'flying' || event.target.closest('button')) return;
    event.preventDefault();
    run.lift = true;
  });
  for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, () => { if (run.phase === 'flying') run.lift = false; });
  window.addEventListener('blur', () => { if (run.phase !== 'show') run.lift = false; });
  modal.addEventListener('contextmenu', (event) => { if (run.phase === 'flying') event.preventDefault(); });
  const up = (key) => key === ' ' || key === 'ArrowUp' || key === 'w' || key === 'W';
  window.addEventListener('keydown', (event) => {
    if (modal.hidden) return;
    if (event.key === 'Escape') { event.preventDefault(); if (run.phase === 'flying') pause(); else if (run.phase === 'paused') resume(); else close(); return; }
    if (event.key === 'Tab') return trap(event);
    if (run.phase !== 'flying') return;
    if (up(event.key) && !event.target.closest?.('button')) { event.preventDefault(); run.lift = true; }
    if (event.key === 'p' || event.key === 'P') pause();
  });
  window.addEventListener('keyup', (event) => { if (up(event.key) && run.phase === 'flying') run.lift = false; });
  function trap(event) { // keep the keyboard inside the game
    const list = [...modal.querySelectorAll('button, input')].filter((el) => el.offsetParent !== null && !el.disabled);
    if (!list.length) return;
    const first = list[0], end = list[list.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); end.focus(); } else if (!event.shiftKey && document.activeElement === end) { event.preventDefault(); first.focus(); }
  }

  canvas.tabIndex = -1;
  $('launchGame').addEventListener('click', open);
  $('startGame').addEventListener('click', start);
  $('playAgain').addEventListener('click', start);
  $('restartFromPause').addEventListener('click', start);
  $('pauseGame').addEventListener('click', pause);
  $('resumeGame').addEventListener('click', resume);
  $('exitGame').addEventListener('click', close);
  $('backToBirthday').addEventListener('click', close);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else wake(); });
  new ResizeObserver(() => { if (run.phase === 'show' || run.phase === 'closed') size(); }).observe(card);
  window.addEventListener('resize', () => { if (run.phase !== 'show' && run.phase !== 'closed') { size(); if (view?.ready && run.phase !== 'flying') paint(0); } }, { passive: true });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { cardSeen = entry.isIntersecting; if (cardSeen) { if (run.phase === 'closed') film(); else wake(); } }, { threshold: .2 }).observe(card);
  }
  window.addEventListener('bloomwish:personalized', () => { words(); if (run.phase === 'show') run.phase = 'closed'; if (cardSeen) film(); });
  words();

  // For tests: look, and fly by hand.
  window.BloomFlight = Object.freeze({
    get state() { const r = run; return { phase: r.phase, way: Math.floor(r.flown / 100), nectar: r.nectar, hearts: r.hearts, t: r.t, y: r.y, day: r.day, speed: r.speed, vy: r.vy, things: r.things.length, ready: Boolean(view?.ready), failed }; },
    // The free way, some units ahead of the butterfly.
    free: (ahead = 0) => wayAt(run.x + heroX() + ahead),
    get view() { return view; },
    hold: (on) => { run.lift = Boolean(on); },
    // Steps through time without the clock. auto: fly by itself.
    advance: (dt, auto) => { if (auto && run.phase === 'flying') steer(); advance(dt); },
    set: (values) => Object.assign(run, values)
  });
})();
