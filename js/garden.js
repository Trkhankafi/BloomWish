/*
 * BloomWish garden: a meadow of real-looking flowers on a canvas. The flowers are
 * pictures (img/flowers), sizes are in pictures.js, butterflies in butterflies.js.
 *
 *   const bed = BloomGarden.create(canvas, { flower: 'rose' });
 *   bed.plant({ flower: 'lily', night: true });   // swap flowers, regrow
 *   bed.sow(x, y);                                // drop seeds, then grow
 *
 * Like a photo with a low camera: far flowers are a soft blur, the middle row is a
 * little out of focus, the front row is sharp and moves in the wind.
 */
(() => {
  'use strict';

  const PICS = window.BloomPictures.flowers;
  const Fly = window.BloomButterflies;
  const VERSION = '?v=5';
  const TAU = Math.PI * 2;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smooth = (lo, hi, v) => { const t = clamp((v - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t); };
  const outCubic = (t) => 1 - Math.pow(1 - t, 3);
  const outBack = (t) => 1 + 2.1 * Math.pow(t - 1, 3) + 1.1 * Math.pow(t - 1, 2);

  // The colour the grass ends in, for the page below it.
  const LAWN = { day: '#2c5a1d', night: '#0b1a26' };
  // How close the plants of each flower stand, as a share of their width.
  const DENSE = { sunflower: .50, rose: .52, tulip: .62, lily: .60, lavender: .56, daisy: .52, cherry: .58, hydrangea: .56 };

  function random(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Pictures ----------

  function sheet(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    return c;
  }

  const cache = new Map();
  function picture(src) {
    if (!cache.has(src)) {
      cache.set(src, new Promise((done) => {
        const image = new Image();
        image.onload = () => { const c = sheet(image.width, image.height); c.getContext('2d').drawImage(image, 0, 0); done(c); };
        image.onerror = () => { cache.delete(src); done(null); };
        image.src = `./img/${src}.webp${VERSION}`;
      }));
    }
    return cache.get(src);
  }

  // The same picture by moonlight: less colour, deeper shadows, a cool light on what is pale.
  function moonlit(from, deep = 1) {
    if (!from) return null;
    const c = sheet(from.width, from.height), g = c.getContext('2d');
    const wash = (mode, alpha, color) => { g.globalCompositeOperation = mode; g.globalAlpha = alpha; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); };
    g.drawImage(from, 0, 0);
    wash('saturation', .45, '#808080');
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = .62; g.drawImage(from, 0, 0);
    wash('multiply', 1, deep > 1 ? '#40569c' : '#7488c6');
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(from, 0, 0);
    return c;
  }

  function smaller(from, k) {
    if (!from) return null;
    const c = sheet(from.width * k, from.height * k), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(from, 0, 0, c.width, c.height);
    return c;
  }

  // Far out of focus: shrink, then grow back in small steps so no edges are left.
  function defocused(from, k) {
    if (!from) return null;
    // room around it, so the blur can spread
    const room = sheet(from.width * 1.36, from.height * 1.36);
    room.getContext('2d').drawImage(from, from.width * .18, from.height * .18);
    let c = smaller(smaller(smaller(room, .4), .4), k / .16);
    for (let i = 0; i < 3; i += 1) {
      const up = sheet(c.width * 1.8, c.height * 1.8), g = up.getContext('2d');
      g.imageSmoothingQuality = 'high';
      for (const [x, y] of [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]]) { g.globalAlpha = x < 0 && y < 0 ? 1 : .5; g.drawImage(c, x, y, up.width, up.height); }
      c = up;
    }
    return c;
  }

  // Grass that melts into the ground at its foot, for rows further back.
  function tuft(from) {
    if (!from) return null;
    const g = from.getContext('2d'), fade = g.createLinearGradient(0, from.height * .42, 0, from.height * .94);
    fade.addColorStop(0, 'rgb(0 0 0 / 0)'); fade.addColorStop(1, 'rgb(0 0 0 / 1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = fade; g.fillRect(0, 0, from.width, from.height);
    return from;
  }

  const sets = new Map();
  function gather(flower, night, opening) {
    const key = `${flower}:${night}:${opening}`;
    if (!sets.has(key)) {
      const meta = PICS[flower];
      const all = (name) => Promise.all(meta.map((_, i) => picture(name(i + 1))));
      sets.set(key, Promise.all([
        all((n) => `flowers/${flower}-${n}`), opening ? all((n) => `flowers/${flower}-${n}-open`) : [],
        picture(`flowers/${flower}-field`), picture('meadow'), picture('grass')
      ]).then(([open, blooms, field, meadow, grass]) => {
        if (open.some((image) => !image)) sets.delete(key); // try again next time
        const tone = night ? moonlit : (image) => image;
        return {
          flower, night, meta,
          open: open.map((image) => tone(image)), blooms: blooms.map((image) => tone(image)),
          soft: open.map((image) => tone(smaller(image, .16))), half: open.map((image) => tone(smaller(image, .40))), near: open.slice(0, 2).map((image) => tone(defocused(image, .045))),
          field: tone(field, 2), meadow: tone(meadow, 2), grass: tone(grass), far: tone(tuft(smaller(grass, .34)), 2)
        };
      }));
    }
    return sets.get(key);
  }

  // A soft round light.
  const lights = {};
  function light(color) {
    if (!lights[color]) {
      const c = sheet(64, 64), g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, `rgb(${color} / 1)`); r.addColorStop(.16, `rgb(${color} / .75)`); r.addColorStop(.45, `rgb(${color} / .16)`); r.addColorStop(1, `rgb(${color} / 0)`);
      g.fillStyle = r; g.fillRect(0, 0, 64, 64);
      lights[color] = c;
    }
    return lights[color];
  }

  // ---------- The garden ----------

  class Garden {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.o = {
        flower: 'sunflower',
        night: false,
        horizon: .5,          // where the far field starts, as a share of the canvas height
        size: .92,            // how large everything is, as a share of the canvas height
        height: () => 1,      // plant height across the bed, 0 to 1 from left to right
        butterflies: 4,
        air: [.05, .74],      // where they fly, as shares of the canvas height
        grown: true,          // false: only grass until sow() or grow()
        opening: false,       // true: buds open when the garden grows (more to download)
        near: true,           // big blurred flowers at the edges, close to the camera
        late: false,          // true: get the pictures only when the visitor comes near
        ...options
      };
      Object.assign(this, { plants: [], middle: [], flyers: [], seeds: [], sway: 0, pointer: null, look: 0, visible: true, frame: 0, last: 0, turn: 0, origin: .5, pics: null });
      this.grownAt = this.o.grown ? 0 : Infinity;
      this.back = sheet(1, 1);
      this.trail = new Fly.Trail();
      this.resize();
      if (this.o.late && 'IntersectionObserver' in window) {
        const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { watch.disconnect(); this.asked = true; this.fetch(true); } }, { rootMargin: '150% 0px' });
        watch.observe(canvas);
      } else { this.asked = true; this.fetch(true); }

      new ResizeObserver(() => this.resize()).observe(canvas);
      if ('IntersectionObserver' in window) {
        this.visible = false;
        new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.wake(); }).observe(canvas);
      }
      document.addEventListener('visibilitychange', () => this.wake());
      window.addEventListener('bloomwish:cover', () => this.wake());
      if (!still) {
        window.addEventListener('pointermove', (event) => {
          const box = canvas.getBoundingClientRect();
          this.pointer = { x: event.clientX - box.left, y: event.clientY - box.top, mouse: event.pointerType === 'mouse' };
        }, { passive: true });
        document.addEventListener('pointerleave', () => { this.pointer = null; });
        window.addEventListener('pointerup', (event) => { if (event.pointerType !== 'mouse') this.pointer = null; }, { passive: true });
      }
      this.wake();
    }

    // ---- Public ----
    // Change the flowers (and day or night). The old ones sink away, the new ones come up.
    plant({ flower = this.o.flower, night = this.o.night } = {}, from = .5) {
      if (!PICS[flower]) flower = 'sunflower';
      if (flower === this.o.flower && night === this.o.night) return;
      Object.assign(this.o, { flower, night });
      if (this.asked) this.fetch(false, from);
    }

    grow(from = .5) {
      this.origin = from;
      this.grownAt = still ? 0 : performance.now();
      this.waiting = !this.pics;   // start counting once the pictures are here
      this.wake();
      this.paint();
    }

    clear() {
      this.grownAt = Infinity;
      this.seeds = [];
      this.stale = true;
      for (const fly of this.flyers) { fly.rest = 0; fly.goal = null; }
      this.paint();
    }

    // Seeds fall from a point (canvas pixels); the bed grows where they land.
    sow(x, y, amount = 26) {
      if (still) { this.grow(); return; }
      const rand = Math.random;
      for (let i = 0; i < amount; i += 1) {
        this.seeds.push({ x: x + (rand() - .5) * 40, y, vx: (rand() - .5) * this.w * .75, vy: -60 - rand() * 220, wait: i * .018, spin: rand() * TAU, turn: (rand() - .5) * 14 });
      }
      this.sown = { x: x / this.w, done: false };
      this.wake();
    }

    // ---- Pictures ----
    fetch(first, from = .5) {
      const turn = ++this.turn;
      const { flower, night, opening } = this.o;
      gather(flower, night, opening).then((pics) => {
        if (turn !== this.turn) return;
        const swap = () => {
          if (turn !== this.turn) return;
          this.foldedAt = 0;
          this.use(pics);
          if (!first && this.grownAt !== Infinity && !still) this.grow(from);
        };
        if (first || still || !this.pics || this.pics.flower === pics.flower || this.grownAt === Infinity) { this.foldedAt = 0; this.use(pics); return; }
        this.foldedAt = performance.now();
        this.swap = window.setTimeout(swap, 210);
        this.wake();
      });
    }

    use(pics) {
      this.pics = pics;
      if (this.waiting) { this.waiting = false; this.grownAt = performance.now(); }
      else if (this.o.grown && !this.shownOnce && !still) this.grownAt = performance.now(); // they come up on the first visit too
      this.shownOnce = true;
      this.lay();
      this.release();
      this.wake();
      this.paint();
    }

    release() {
      const kinds = this.o.night ? Fly.NIGHT : Fly.DAY;
      if (still || this.air === kinds) return;
      this.air = kinds;
      this.trail.clear();
      Fly.load(kinds).then(() => {
        if (this.air !== kinds) return;
        const slim = this.w < 700;
        this.flyers = Array.from({ length: Math.min(this.o.butterflies, slim ? 4 : 9) }, (_, i) => {
          const far = i % 3 === 2;
          const fly = new Fly.Flyer(kinds[i % kinds.length], i + 1, this.unit * (slim ? .80 : 1) * (this.o.night ? [.100, .115, .085, .095][i % 4] : far ? .046 : [.088, .074][i % 2]));
          fly.x = this.w * (.12 + .76 * ((i * .618 + .3) % 1)); fly.y = this.h * (this.o.air[0] + .12 + .16 * (i % 2));
          return fly;
        });
        this.paint();
      });
    }

    // ---- Layout ----
    resize() {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      if (!w || !h) return;
      // never more than about 2.6 million pixels, so it stays smooth on big screens
      const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (w * h)) || 1);
      if (w === this.w && h === this.h && dpr === this.dpr) return;
      Object.assign(this, { w, h, dpr, unit: clamp(Math.min(h * this.o.size, w * 1.25), 260, 760) });
      for (const c of [this.canvas, this.back]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      this.trail.resize(w, h);
      this.lay();
      this.paint();
    }

    get ground() {
      const { h, unit } = this, top = h * this.o.horizon;
      return { top, far: top + (h - top) * .20, near: h - unit * .16, front: h - unit * .035 };
    }

    lay() {
      this.stale = true;
      if (!this.w || !this.pics) return;
      const rand = random(41);
      const { w, unit, ground } = this;
      const { meta, flower } = this.pics;
      const wide = meta.reduce((sum, m) => sum + m.w, 0) / meta.length, high = meta.reduce((sum, m) => sum + m.h, 0) / meta.length;
      // screen pixels per picture pixel; low plants such as tulips are shown a little larger
      const base = unit * (w < 700 ? .00088 : .00102) * clamp((760 / high) ** .8, .92, 1.28);
      const row = (scale, gapShare, fill) => {
        const gap = wide * base * scale * gapShare, count = Math.max(2, Math.ceil(w / gap) + 1), out = [];
        let last = -1;
        for (let i = 0; i < count; i += 1) {
          let n = Math.floor(rand() * meta.length);
          if (n === last) n = (n + 1) % meta.length;
          last = n;
          out.push(fill((i + (rand() - .5) * .55) * (w / (count - 1)), n, base * scale));
        }
        return out;
      };
      const dense = DENSE[flower] || .56;
      this.middle = [];
      [[.05, .30, 1.0], [.30, .40, .95], [.58, .52, 1.0], [.86, .66, 1.35]].forEach(([depth, scale, gap]) => {
        this.middle.push(...row(scale, dense * gap, (x, n, s) => {
          const lift = clamp(this.o.height(clamp(x / w, 0, 1)), 0, 1.4), d = depth + (rand() - .5) * .16;
          return { x, n, depth: d, s: s * (.86 + rand() * .28) * (.80 + .20 * lift), ground: ground.far + (ground.near - ground.far) * d, sink: rand() * .16 + (1 - lift) * .16, flip: rand() > .5 ? -1 : 1, delay: rand() * .3 };
        }));
      });
      this.middle.sort((a, b) => a.depth - b.depth);
      this.plants = row(1, DENSE[flower] || .56, (x, n, s) => {
        const lift = clamp(this.o.height(clamp(x / w, 0, 1)), 0, 1.4), near = rand();
        return {
          x, n, s: s * (.84 + near * .24) * (.64 + .36 * lift), ground: ground.front - (1 - near) * unit * .045, near,
          sink: clamp((1 - lift) * .34 + rand() * .10, 0, .6), flip: rand() > .68 ? -1 : 1, phase: rand() * TAU, delay: rand() * .3, bend: 0, speed: 0
        };
      }).sort((a, b) => a.near - b.near);
      for (const p of this.plants) { const m = meta[p.n]; p.cut = m.h * (1 - p.sink); p.tall = p.cut * p.s; }
      this.close = this.o.near && w > 900 ? [{ x: w * .012, n: 0, s: base * 1.75, flip: 1 }, { x: w * .992, n: 1, s: base * 1.6, flip: -1 }] : [];
      const wait = this.o.opening ? 1.5 : .85;
      this.settled = wait + (this.o.opening ? 2.7 : .95);
    }

    // ---- Animation ----
    wake() {
      const run = this.visible && !document.hidden && !still && !document.body.classList.contains('modal-open');   // the game covers everything
      if (run && !this.frame) { this.last = performance.now(); this.frame = requestAnimationFrame((now) => this.tick(now)); }
      if (!run && this.frame) { cancelAnimationFrame(this.frame); this.frame = 0; }
      if (still) this.paint();
    }

    tick(now) {
      this.frame = requestAnimationFrame((next) => this.tick(next));
      const dt = Math.min(.04, (now - this.last) / 1000);
      this.last = now;
      this.sway += dt;
      const reach = this.unit * .26;
      const want = this.pointer?.mouse ? clamp(this.pointer.x / this.w * 2 - 1, -1, 1) : 0;
      this.look += (want - this.look) * Math.min(1, dt * 3);
      for (const p of this.plants) {
        let push = 0;
        if (this.pointer) {
          const dx = p.x - this.pointer.x, dy = p.ground - p.tall * .8 - this.pointer.y;
          const close = 1 - Math.hypot(dx, dy * .7) / reach;
          if (close > 0) push = Math.sign(dx || 1) * close * close * .30 * p.tall;
        }
        p.speed += ((push - p.bend) * 46 - p.speed * 7) * dt;
        p.bend += p.speed * dt;
      }
      this.moveSeeds(dt, now);
      if (this.flyers.length && this.grownAt !== Infinity) {
        const world = { w: this.w, h: this.h, top: this.h * Math.max(this.o.air[0], this.o.night && this.o.opening ? .34 : 0), bottom: this.h * this.o.air[1], perch: () => this.perch() };
        for (const fly of this.flyers) fly.step(dt, world);
        if (this.o.night) this.trail.step(dt, this.flyers);
      }
      this.paint(now);
    }

    moveSeeds(dt, now) {
      if (!this.seeds.length) return;
      const floor = this.ground.front - this.unit * .06;
      for (const s of this.seeds) {
        if (s.wait > 0) { s.wait -= dt; continue; }
        s.vy += 1500 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.spin += s.turn * dt;
        if (s.y > floor) s.landed = true;
      }
      if (this.sown && !this.sown.done && this.seeds.some((s) => s.landed)) {
        this.sown.done = true;
        this.origin = this.sown.x;
        this.grownAt = now;
        this.waiting = !this.pics;
      }
      this.seeds = this.seeds.filter((s) => !s.landed);
    }

    // Somewhere for a butterfly to sit: the top of a flower in the front row.
    perch() {
      const ok = this.plants.filter((p) => p.x > this.w * .04 && p.x < this.w * .96 && p.tall > this.unit * .3);
      if (!ok.length || this.growth(ok[0], performance.now()) < 1) return null;
      const p = ok[Math.floor(Math.random() * ok.length)];
      const m = this.pics.meta[p.n], pics = this.pics;
      return { at: () => {
        if (this.pics !== pics || !this.plants.includes(p) || this.growth(p, performance.now()) < 1) return null;
        const [tx, ty] = m.top, up = clamp((p.cut - ty) / p.cut, 0, 1);
        return { x: p.x + p.flip * (tx - m.x) * p.s + this.bendOf(p) * up * up, y: p.ground - (p.cut - ty) * p.s, shaken: Math.abs(p.speed) > 110 };
      } };
    }

    // How far one plant has come: 0 in the ground, 1 open.
    growth(p, now) {
      if (this.grownAt === Infinity || !this.pics) return 0;
      let g = 1;
      if (this.grownAt) {
        const wait = Math.abs(p.x / this.w - this.origin) * (this.o.opening ? 1.2 : .5) + p.delay;
        const time = this.o.opening ? 2.7 : .95;
        g = clamp((now - this.grownAt) / 1000 - wait, 0, time) / time;
        if ((now - this.grownAt) / 1000 > this.settled) { this.grownAt = 0; this.stale = true; }
      }
      if (this.foldedAt) g *= 1 - smooth(0, 200, now - this.foldedAt);
      return g;
    }

    bendOf(p) {
      const wind = still ? 0 : (Math.sin(this.sway * 1.05 + p.x * .006 + p.phase * .35) * .032 + Math.sin(this.sway * 2.3 + p.phase) * .010) * p.tall;
      return p.bend + wind;
    }

    // ---- Drawing ----
    paint(now = performance.now()) {
      const { ctx, w, h, dpr, pics } = this;
      if (!w) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!pics) return;
      const changing = this.grownAt && this.grownAt !== Infinity || this.foldedAt;
      if (this.stale || changing) { this.stale = false; this.paintBack(now); }
      const drift = -this.look * w * .006;
      ctx.drawImage(this.back, 0, 0, this.back.width, this.back.height, drift - w * .008, 0, w * 1.016, h);
      const flying = this.grownAt !== Infinity;
      const day = !this.o.night;
      if (day && flying) for (const fly of this.flyers) if (!fly.depth) fly.draw(ctx);
      for (const p of this.plants) this.paintPlant(p, now);
      this.paintGrass();
      if (!day) this.paintNight(flying);
      for (const s of this.seeds) if (s.wait <= 0) this.paintSeed(s);
      if (day && flying) { this.paintDust(); for (const fly of this.flyers) if (fly.depth) fly.draw(ctx); }
      this.paintClose(now);
    }

    // Everything that stays still: the far field and the middle row, a little out of focus.
    paintBack(now) {
      const { w, h, dpr, unit, pics, ground } = this;
      const g = this.back.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      g.imageSmoothingQuality = 'high';
      const top = ground.top - unit * .12, tall = h - top + 2;
      const tile = (image, alpha) => {
        if (!image || alpha <= 0) return;
        const wide = image.width / image.height * tall;
        g.globalAlpha = alpha;
        for (let x = -wide * .3; x < w; x += wide) g.drawImage(image, x, top, wide + 1, tall);
        g.globalAlpha = 1;
      };
      const seen = this.middle.length ? this.middle.reduce((sum, p) => sum + this.growth(p, now), 0) / this.middle.length : 0;
      tile(pics.meadow, 1);
      tile(pics.field, smooth(.1, .8, seen));
      let next = 0;
      const tufts = (depth) => { for (; next <= 1 && next <= depth; next += .5) this.strip(g, pics.far, ground.far + (ground.near - ground.far) * next + unit * .012, .40 + next * .44, next * 1.7 % 1, .035); };
      for (const p of this.middle) {
        tufts(p.depth - .06);
        const grown = this.growth(p, now);
        if (grown <= 0) continue;
        const m = pics.meta[p.n], image = p.depth > .5 ? pics.half[p.n] : pics.soft[p.n];
        if (!image) continue;
        const cut = m.h * (1 - p.sink) * outCubic(grown), k = image.width / m.w;
        g.save();
        g.translate(p.x, p.ground);
        g.scale(p.flip * p.s, p.s);
        g.drawImage(image, 0, 0, image.width, Math.max(1, cut * k), -m.x, -cut, m.w, cut);
        g.restore();
      }
      tufts(1);
      // light falls from the upper left
      const sun = g.createRadialGradient(w * .06, -h * .1, 0, w * .06, -h * .1, Math.max(w, h) * .95);
      const [a, b] = this.o.night ? ['rgb(120 150 255 / .16)', 'rgb(120 150 255 / 0)'] : ['rgb(255 241 204 / .34)', 'rgb(255 241 204 / 0)'];
      sun.addColorStop(0, a); sun.addColorStop(1, b);
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = sun; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    }

    // A row of grass along a line.
    strip(g, image, base, scale, shift, wave = 0) {
      if (!image) return;
      const k = this.unit * .00102 * scale, full = 1196 * k, tall = full * image.height / image.width;
      if (!wave) { for (let x = -full * shift; x < this.w; x += full) g.drawImage(image, x, base - tall * .92, full + .6, tall); return; }
      // over rolling ground: cut into slices that follow the hill
      const parts = 24, wide = full / parts, sw = image.width / parts;
      for (let i = 0, x = -full * shift; x < this.w; i += 1, x += wide) {
        const y = base + (Math.sin(x / this.unit * 1.9 + base) + .6 * Math.sin(x / this.unit * 4.3 + base * 2)) * this.unit * wave;
        g.drawImage(image, (i % parts) * sw, 0, sw, image.height, x, y - tall * .92, wide + .7, tall);
      }
    }

    paintPlant(p, now) {
      const grown = this.growth(p, now);
      if (grown <= 0) return;
      const { ctx, pics } = this;
      const m = pics.meta[p.n], full = pics.open[p.n], sheet_ = pics.blooms[p.n];
      if (!full) return;
      const quick = !this.o.opening;
      const rise = quick ? (grown < 1 ? clamp(outBack(grown), 0, 1.06) : 1) : outCubic(clamp(grown / .62, 0, 1));
      const cut = Math.max(1, Math.min(m.h, p.cut * rise)), s = p.s * (quick ? .72 + .28 * Math.min(1, rise) : .80 + .20 * smooth(0, .9, grown));
      const bend = this.bendOf(p) * Math.min(1, rise);
      const place = (from, to) => {
        // the stem bends more the higher it gets
        const at = (y) => bend * ((cut - y) / cut) ** 2;
        const lean = (at(to) - at(from)) / Math.max(1, to - from);
        ctx.transform(p.flip * s, 0, lean, s, p.x - p.flip * s * m.x + at(from) - lean * from, p.ground - cut * s);
      };
      const step = quick || !sheet_ ? m.frames : clamp((grown - .16) / .84, 0, 1) * m.frames;
      if (step >= m.frames) {
        const bands = grown < 1 ? 1 : 3;
        for (let i = 0; i < bands; i += 1) {
          const y0 = cut * i / bands, y1 = Math.min(cut, cut * (i + 1) / bands + 1.5);
          ctx.save(); place(cut * i / bands, cut * (i + 1) / bands);
          ctx.drawImage(full, 0, y0, m.w, y1 - y0, 0, y0, m.w, y1 - y0);
          ctx.restore();
        }
        return;
      }
      // opening: the plant around the bud, then the frames of the bud itself
      const [wx, wy, ww, wh] = m.win;
      ctx.save(); place(0, cut);
      const piece = (x, y, w, h) => { h = Math.min(h, cut - y); if (w > 0 && h > 0) ctx.drawImage(full, x, y, w, h, x, y, w, h); };
      // one pixel of overlap, so no thin lines show between the parts
      piece(0, 0, wx && wx + 1, cut); piece(wx + ww - 1, 0, m.w - wx - ww + 1 > 1 ? m.w - wx - ww + 1 : 0, cut); piece(wx, wy + wh - 1, ww, cut);
      const seen = Math.min(wh, cut - wy);
      if (seen > 0) {
        const k = Math.floor(step), t = step - k;
        const frame = (i, alpha) => {
          ctx.globalAlpha = alpha;
          if (i >= m.frames) ctx.drawImage(full, wx, wy, ww, seen, wx, wy, ww, seen);
          else ctx.drawImage(sheet_, (i % m.cols) * m.fw, Math.floor(i / m.cols) * m.fh, m.fw, m.fh * seen / wh, wx, wy, ww, seen);
        };
        frame(k, 1);
        if (t > .02) frame(k + 1, t);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    paintGrass() {
      const { ctx, pics, h, unit, w } = this;
      this.strip(ctx, pics.grass, h - unit * .030, .92, .42);
      this.strip(ctx, pics.grass, h + unit * .012, 1.12, .11);
      const base = ctx.createLinearGradient(0, h - unit * .05, 0, h);
      const c = this.o.night ? '11 26 38' : '44 90 29';
      base.addColorStop(0, `rgb(${c} / 0)`); base.addColorStop(1, `rgb(${c} / 1)`);
      ctx.fillStyle = base; ctx.fillRect(0, h - unit * .05, w, unit * .06);
    }

    // Two flowers right in front of the camera, far out of focus.
    paintClose(now) {
      const { ctx, pics, h, w, look } = this;
      if (!this.close?.length || !this.plants.length) return;
      const grown = this.growth(this.plants[0], now);
      if (grown <= 0) return;
      ctx.save();
      ctx.imageSmoothingQuality = 'high';
      for (const p of this.close) {
        const m = pics.meta[p.n], image = pics.near[p.n];
        if (!image) continue;
        const sway = still ? 0 : Math.sin(this.sway * .7 + p.n * 2) * 6;
        ctx.save();
        ctx.translate(p.x - look * w * .022 + sway, h + m.h * p.s * (.52 + .5 * (1 - outCubic(grown))));
        ctx.scale(p.flip * p.s, p.s);
        ctx.drawImage(image, -m.x - m.w * .18, -m.h * 1.18, m.w * 1.36, m.h * 1.36);
        ctx.restore();
      }
      ctx.restore();
    }

    paintSeed(s) {
      const { ctx } = this;
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.spin);
      const g = ctx.createLinearGradient(-5, 0, 5, 0);
      g.addColorStop(0, '#8a6238'); g.addColorStop(.45, '#4a2c17'); g.addColorStop(1, '#22120a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 7.8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgb(240 220 180 / .8)'; ctx.beginPath(); ctx.ellipse(-1.2, 0, .8, 5.2, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }

    // Pollen in the sun.
    paintDust() {
      const { ctx, w, h, unit } = this;
      if (!this.dust) { const rand = random(5); this.dust = Array.from({ length: 24 }, () => ({ x: rand(), y: rand(), a: rand() * TAU, r: .4 + rand() * .9 })); }
      const image = light('255 250 226');
      ctx.save();
      for (const d of this.dust) {
        const x = ((d.x + this.sway * .006 * d.r + Math.sin(this.sway * .3 + d.a) * .015) % 1) * w, y = h * (.12 + .72 * ((d.y - this.sway * .010 * d.r + 10) % 1));
        const r = unit * .011 * d.r;
        ctx.globalAlpha = .28 + .34 * Math.sin(this.sway * .9 + d.a * 3) ** 2;
        ctx.drawImage(image, x - r, y - r, r * 2, r * 2);
      }
      ctx.restore();
    }

    // Fireflies, and butterflies that leave light behind.
    paintNight(flying) {
      const { ctx, w, h, unit } = this;
      if (!this.sparks) { const rand = random(5); this.sparks = Array.from({ length: 26 }, () => ({ x: rand(), y: rand(), a: rand() * TAU, r: .5 + rand() * .8 })); }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const image = light('255 226 120');
      for (const l of this.sparks) {
        const glow = Math.max(0, Math.sin(this.sway * (.7 + l.r * .6) + l.a * 3));
        const x = (l.x + Math.sin(this.sway * .21 + l.a) * .04) * w, y = h * (.20 + l.y * .70) + Math.cos(this.sway * .33 + l.a) * 16, r = unit * .034 * l.r;
        ctx.globalAlpha = .12 + glow * .88;
        ctx.drawImage(image, x - r, y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
      if (flying) for (const fly of this.flyers) { // each one lights the flowers around it
        const c = { flame: '64 130 255', pink: '255 96 170', blue: '70 170 255', gold: '255 150 90' }[fly.kind], r = fly.size * 3.2;
        if (!c) continue; // a day butterfly, until the night ones have loaded
        ctx.globalAlpha = .30;
        ctx.drawImage(light(c), fly.x - r, fly.y - r, r * 2, r * 2);
      }
      ctx.restore();
      if (!flying) return;
      this.trail.paint(ctx);
      for (const fly of this.flyers) fly.draw(ctx);
    }
  }

  window.BloomGarden = Object.freeze({
    create: (canvas, options) => new Garden(canvas, options),
    lawn: (night) => (night ? LAWN.night : LAWN.day)
  });
})();
