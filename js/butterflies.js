/*
 * BloomWish butterflies. Each wing is one drawing; the wings are hinged on the
 * body and turned in space, so they flap from any angle. No libraries.
 *
 *   day:    monarch, morpho, violet, magenta   (like real ones)
 *   paper:  ink                                (rests on the letter)
 *   candle: flame                              (your wish, when the candles go out)
 *   night:  pink, blue, gold                   (light trails, like a long exposure)
 */
(() => {
  'use strict';

  const WINGS = window.BloomPictures.wings;
  const VERSION = '?v=5';
  const TAU = Math.PI * 2;
  const DAY = ['monarch', 'morpho', 'violet', 'magenta'];
  const NIGHT = ['flame', 'pink', 'blue', 'gold'];
  const isLight = (kind) => NIGHT.includes(kind);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Pictures ----------

  const sheets = {};
  const waiting = {};

  function tinted(image, paint) {
    const c = document.createElement('canvas');
    c.width = image.width; c.height = image.height;
    const g = c.getContext('2d');
    g.drawImage(image, 0, 0);
    if (paint) {
      paint(g, c);
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(image, 0, 0);
    }
    return c;
  }

  function load(kinds) {
    const files = [...new Set(kinds.map((kind) => WINGS[kind].file))];
    return Promise.all(files.map((file) => {
      waiting[file] ||= new Promise((done) => {
        const image = new Image();
        image.onload = () => {
          const flat = (color, mode, alpha = 1) => (g, c) => { g.globalCompositeOperation = mode; g.globalAlpha = alpha; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; };
          sheets[file] = {
            top: tinted(image),
            under: tinted(image, (g, c) => { flat('#d9c6a5', 'source-atop', .42)(g, c); flat('#c9b79a', 'multiply', .55)(g, c); }),
            dark: tinted(image, flat('#0b0713', 'source-over'))
          };
          done(true);
        };
        image.onerror = () => done(false);
        image.src = `./img/${file}.webp${VERSION}`;
      });
      return waiting[file];
    }));
  }

  // ---------- Drawing one butterfly ----------

  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const SUN = unit([-.62, -.62, .55]);  // x right, y down, z towards you

  // Puts a piece of the picture on the plane made by "out" and "ahead" (screen vectors, one wing long).
  function lay(ctx, art, m, x, y, size, out, ahead, alpha) {
    const [sx, sy, sw, sh, px, py, pw, ph] = m;
    const a = size * pw / sw, b = -size * ph / sh;
    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha *= alpha;
    ctx.transform(a * out[0], a * out[1], b * ahead[0], b * ahead[1], x + size * (px * out[0] + py * ahead[0]), y + size * (px * out[1] + py * ahead[1]));
    ctx.drawImage(art, sx, sy, sw, sh, 0, 0, sw, sh);
    ctx.restore();
  }

  /* pose: x, y, size (one wing length in px), ahead and up (directions in space),
     flap (0 flat, 1.5 closed above the back), alpha. */
  function draw(ctx, kind, pose) {
    const set = WINGS[kind], art = sheets[set.file];
    if (!art) return false;
    const { x, y, size, flap = .3, lag = .12 } = pose;
    const f = unit(pose.ahead || [0, -1, 0]);
    const s = unit(cross(f, pose.up || [0, 0, 1]));
    const u = cross(s, f);
    const plain = isLight(kind) || pose.flat;
    ctx.save();
    if (pose.alpha !== undefined) ctx.globalAlpha *= pose.alpha;

    const wing = (side) => {
      const at = (angle) => { const c = Math.cos(angle), n = Math.sin(angle); return [side * c * s[0] + n * u[0], side * c * s[1] + n * u[1], side * c * s[2] + n * u[2]]; };
      const c = Math.cos(flap), n = Math.sin(flap);
      const normal = [c * u[0] - side * n * s[0], c * u[1] - side * n * s[1], c * u[2] - side * n * s[2]];
      const top = normal[2] >= 0;
      const lit = (normal[0] * SUN[0] + normal[1] * SUN[1] + normal[2] * SUN[2]) * (top ? 1 : -1);
      const shade = clamp(.30 - lit * .42, 0, .5);
      const hind = at(flap - lag), fore = at(flap);
      return {
        depth: fore[2],
        paint() {
          const face = plain || top ? art.top : art.under;
          lay(ctx, face, set.hind, x, y, size, hind, f);
          if (!plain) lay(ctx, art.dark, set.hind, x, y, size, hind, f, shade);
          lay(ctx, face, set.fore, x, y, size, fore, f);
          if (!plain) lay(ctx, art.dark, set.fore, x, y, size, fore, f, shade);
        }
      };
    };
    const [far, near] = [wing(-1), wing(1)].sort((a, b) => a.depth - b.depth);
    // The body is round: it keeps its width from every side.
    const l = Math.hypot(f[0], f[1]) || 1;
    const across = [-f[1] / l, f[0] / l];
    const body = () => lay(ctx, art.top, set.body, x, y, size, across, f);
    far.paint();
    if (near.depth > .5) { body(); near.paint(); } else { near.paint(); body(); }
    ctx.restore();
    return true;
  }

  // ---------- Flying ----------

  class Flyer {
    constructor(kind, seed, size) {
      Object.assign(this, { kind, seed, size, x: 0, y: 0, vx: 0, vy: 0, t: seed * 2.17, beat: seed, glide: 0, until: 0, goal: null, rest: 0, open: .5, hx: seed % 2 ? 1 : -1, hy: -.2, depth: seed % 3 ? 1 : 0 });
      this.pace = isLight(kind) ? 1.25 : .85 + (seed * .37 % .4);
    }

    // world: { w, h, top, bottom, perch() } in the same pixels as x and y
    step(dt, world) {
      this.t += dt;
      const light = isLight(this.kind);
      if (this.rest > 0) {
        this.rest -= dt;
        const p = this.goal?.at?.();
        if (!p || p.shaken) this.rest = 0; else { this.x = p.x; this.y = p.y; }
        const want = .95 + .52 * Math.sin(this.t * 1.35);
        this.open += (want - this.open) * Math.min(1, dt * 5);
        if (this.rest <= 0) { this.goal = null; this.vy = -140; this.vx = (Math.random() - .5) * 120; this.glide = 0; }
        return;
      }
      if (!this.goal || this.t > this.until) {
        const perch = !light && Math.random() < .42 ? world.perch?.() : null;
        const top = world.top ?? 0, bottom = world.bottom ?? world.h;
        this.goal = perch || { x: world.w * (.04 + Math.random() * .92), y: top + (bottom - top) * (light ? Math.random() : Math.random() ** 1.3) };
        this.until = this.t + (light ? 3.4 : 6.5);
      }
      const to = this.goal.at?.() || this.goal;
      const dx = to.x - this.x, dy = to.y - this.y, d = Math.hypot(dx, dy) || 1;
      if (this.goal.at && d < 7) { this.rest = 3 + Math.random() * 5; this.vx = this.vy = 0; return; }
      if (!this.goal.at && d < 26) this.goal = null;

      // Quick wingbeats, then a short glide, the way butterflies really move.
      this.glide -= dt;
      if (this.glide < -(.7 + (this.seed % 3) * .3)) this.glide = !light && Math.random() < .5 ? .25 + Math.random() * .45 : 0;
      const gliding = this.glide > 0;
      const before = Math.sin(this.beat), rate = light ? 2.3 : 5.2 + (this.seed % 3) * .7;
      this.beat += dt * TAU * rate;
      const want = gliding ? .20 : .46 + .92 * Math.sin(this.beat);
      this.open += (want - this.open) * Math.min(1, dt * (gliding ? 9 : 60));

      const near = clamp(d / 90, .35, 1), pull = 250 * this.pace * near;
      // each wingbeat lifts it a little; between beats it sinks by the same amount
      const kick = light ? 5 : 15, lift = gliding ? 0 : Math.max(0, before - Math.sin(this.beat)) * kick, sink = gliding ? 70 : 2 * kick * rate;
      this.vx += (dx / d * pull + Math.sin(this.t * 3.1 + this.seed * 4) * 170) * dt;
      this.vy += (dy / d * pull + Math.cos(this.t * 4.3 + this.seed * 7) * 190 + sink) * dt - lift;
      const drag = Math.pow(this.goal?.at ? .10 : .20, dt);
      this.vx *= drag; this.vy *= drag;
      const go = this.size / 34 * .55 + .75;
      this.x += this.vx * dt * go * 1.35; this.y += this.vy * dt * go * 1.35;
      const speed = Math.hypot(this.vx, this.vy) || 1, turn = Math.min(1, dt * 3.2);
      this.hx += (this.vx / speed - this.hx) * turn;
      this.hy += (this.vy / speed - this.hy) * turn;
    }

    pose() {
      const wobble = Math.sin(this.t * .8 + this.seed * 3);
      if (this.rest > 0) return { x: this.x, y: this.y, size: this.size, flap: this.open, lag: .05, ahead: [.30 * (this.seed % 2 ? 1 : -1), -.90, .22], up: [.42 * (this.seed % 2 ? -1 : 1), -.12, .9] };
      return {
        x: this.x, y: this.y - Math.sin(this.beat + .7) * this.size * .10, size: this.size, flap: this.open, lag: .16,
        ahead: [this.hx * .9, this.hy * .55 - .50, .26 * wobble],
        up: [-this.hx * .28 + .22 * wobble, -.40, .88]
      };
    }

    draw(ctx, alpha) { return draw(ctx, this.kind, { ...this.pose(), alpha }); }
  }

  // ---------- Light that stays for a moment, as in a photo with a long exposure ----------

  class Trail {
    constructor() { this.c = document.createElement('canvas'); this.g = this.c.getContext('2d'); this.sparks = []; this.wait = 0; this.hold = 0; }

    resize(w, h) {
      this.k = Math.min(1, 900 / Math.max(w, h));
      this.w = w; this.h = h;
      this.c.width = Math.max(1, Math.round(w * this.k)); this.c.height = Math.max(1, Math.round(h * this.k));
    }

    // The same light on every screen: at most about 60 steps a second, each as bright
    // as the time it stands for. Without this, trails burn out to white on fast screens.
    step(time, flyers) {
      const { g } = this;
      this.hold += time;
      if (this.hold < 1 / 80) return;
      const dt = Math.min(this.hold, .05), share = dt * 30;
      this.hold = 0;
      this.wait += dt;
      if (this.wait > .045) {
        g.globalCompositeOperation = 'destination-out';
        g.fillStyle = `rgb(0 0 0 / ${clamp(1 - Math.exp(-this.wait * 2.6), 0, .5)})`;
        g.fillRect(0, 0, this.c.width, this.c.height);
        this.wait = 0;
      }
      g.globalCompositeOperation = 'lighter';
      g.save(); g.scale(this.k, this.k);
      for (const f of flyers) {
        if (!isLight(f.kind)) continue;
        f.draw(g, (f.kind === 'flame' ? .10 : .30) * share);
        if (f.kind === 'flame') this.kindle(f, dt);
      }
      this.burn(g, dt, share);
      g.restore();
    }

    // Little tongues of blue fire that leave the wings and rise.
    kindle(f, dt) {
      this.due = (this.due || 0) + dt * 70;
      const p = f.pose(), s = unit(cross(unit(p.ahead), p.up)), u = cross(s, unit(p.ahead));
      for (; this.due > 1; this.due -= 1) {
        const side = Math.random() < .5 ? -1 : 1, r = f.size * (.45 + Math.random() * .85), c = Math.cos(f.open), n = Math.sin(f.open);
        const ahead = (Math.random() - .35) * f.size * 1.1, a = unit(p.ahead);
        this.sparks.push({
          x: p.x + (side * c * s[0] + n * u[0]) * r + a[0] * ahead, y: p.y + (side * c * s[1] + n * u[1]) * r + a[1] * ahead,
          vx: f.vx * .25 + (Math.random() - .5) * 26, vy: f.vy * .2 - 26 - Math.random() * 46, r: f.size * (.05 + Math.random() * .11), life: .45 + Math.random() * .7, age: 0, bend: Math.random() * TAU
        });
      }
    }

    burn(g, dt, share) {
      this.sparks = this.sparks.filter((p) => (p.age += dt) < p.life);
      for (const p of this.sparks) {
        const q = p.age / p.life;
        p.x += (p.vx + Math.sin(p.age * 9 + p.bend) * 22) * dt; p.y += p.vy * dt; p.vy -= 40 * dt;
        const r = p.r * (1 - q * .75);
        g.globalAlpha = (1 - q) * .34 * share;
        g.fillStyle = q < .2 ? '#a9e4ff' : q < .6 ? '#3f9bff' : '#1741ff';
        g.beginPath(); g.ellipse(p.x, p.y, r * .6, r * (1.4 + q * 1.6), Math.sin(p.age * 9 + p.bend) * .5, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    }

    paint(ctx) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(this.c, 0, 0, this.w, this.h);
      ctx.restore();
    }

    clear() { this.sparks = []; this.g.clearRect(0, 0, this.c.width, this.c.height); }
  }

  // ---------- The ink butterfly on the letter ----------

  // It soaks into the paper like ink, then lifts its wings. Tap it and it flies a round.
  function ink(canvas) {
    const g = canvas.getContext('2d');
    let frame = 0, last = 0, wet = still ? 1 : 0, seen = false, trip = 0, t = 0, dpr = 1, size = 0, w = 0, h = 0;
    const blots = Array.from({ length: 46 }, (_, i) => ({ a: i * 2.4, r: Math.sqrt((i + .5) / 46), z: .5 + Math.random() * .7 }));
    const layer = document.createElement('canvas'), lg = layer.getContext('2d');

    const fit = () => {
      w = canvas.clientWidth; h = canvas.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!w) return;
      for (const c of [canvas, layer]) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      size = Math.min(w, h) * .27;
      paint();
    };

    const where = () => {
      const home = { x: w * .5, y: h * .55, turn: -.32, up: 0 };
      if (!trip) return home;
      const q = clamp(trip, 0, 1), away = Math.sin(q * Math.PI);
      const a = q * TAU * 1.0 - 1.2;
      return { x: home.x + (Math.cos(a) - Math.cos(-1.2)) * w * .24 * away * 1.3, y: home.y + (Math.sin(a) - Math.sin(-1.2)) * h * .20 * away * 1.3 - away * h * .06, turn: home.turn + Math.sin(q * TAU) * .9, up: away };
    };

    function paint() {
      if (!w || !sheets.ink) return;
      const p = where();
      const flying = p.up > .02;
      const flap = flying ? .35 + .75 * Math.sin(t * 21) : wet < 1 ? .02 : .16 + .16 * Math.sin(t * 1.1) + .34 * Math.max(0, Math.sin(t * .37)) ** 6 * Math.abs(Math.sin(t * 6));
      const pose = { size: size * (1 + p.up * .12), flap: Math.max(0, flap), lag: .06, ahead: [Math.sin(p.turn), -Math.cos(p.turn), .04], up: [.05, .10, 1] };
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // its shadow on the paper
      const lift = (wet >= 1 ? .035 + flap * .05 : 0) + p.up * .5;
      if (lift > 0) {
        const keep = sheets.ink.top; sheets.ink.top = sheets.ink.dark;
        draw(g, 'ink', { ...pose, x: p.x + size * lift * .9, y: p.y + size * lift * 1.2, alpha: .22 - p.up * .10, flat: true });
        sheets.ink.top = keep;
      }
      if (wet >= 1) { draw(g, 'ink', { ...pose, x: p.x, y: p.y, flat: true }); return; }
      // blots grow and join until the whole drawing is there
      lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over'; lg.clearRect(0, 0, layer.width, layer.height);
      lg.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const b of blots) {
        const q = clamp((wet * 1.7 - b.r * .7) / 1, 0, 1);
        if (!q) continue;
        lg.beginPath(); lg.arc(p.x + Math.cos(b.a) * b.r * size * 1.45, p.y + Math.sin(b.a) * b.r * size * 1.35, size * .52 * b.z * q * q, 0, TAU); lg.fill();
      }
      lg.globalCompositeOperation = 'source-in';
      draw(lg, 'ink', { ...pose, x: p.x, y: p.y, flat: true });
      g.drawImage(layer, 0, 0, w, h);
    }

    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      t += dt;
      if (wet < 1) wet = Math.min(1, wet + dt / 2.1);
      if (trip) { trip += dt / 3.6; if (trip >= 1) trip = 0; }
      paint();
    };
    const wake = (on) => {
      if (still) { paint(); return; }
      if (on && !frame && sheets.ink) { last = performance.now(); frame = requestAnimationFrame(tick); }
      if (!on && frame) { cancelAnimationFrame(frame); frame = 0; }
    };
    new ResizeObserver(fit).observe(canvas);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) load(['ink']).then(() => { fit(); wake(seen); }); else wake(false); }, { threshold: .35 }).observe(canvas);
    canvas.addEventListener('click', () => { if (!still && wet >= 1 && !trip) trip = .001; });
    return { again() { wet = still ? 1 : 0; trip = 0; paint(); } };
  }

  // ---------- The wish: a blue flame that rises from the candles ----------

  class Wish {
    constructor(x, y, w, h) {
      this.fly = new Flyer('flame', 3, clamp(w * .075, 46, 92));
      Object.assign(this, { from: { x, y }, w, h, t: 0, done: false });
      Object.assign(this.fly, { x, y, vx: 0, vy: -30 });
      this.trail = new Trail(); this.trail.resize(w, h);
    }

    step(dt) {
      this.t += dt;
      const { fly, from, w, h, t } = this;
      const grow = clamp(t / 1.5, 0, 1);
      fly.t += dt; fly.beat += dt * TAU * (t < 1.4 ? 1.1 : 2.4);
      fly.open = .5 + .75 * Math.sin(fly.beat) * grow;
      // up from the smoke, one slow turn in front of the dark cake (clear of the words), then away
      const a = Math.max(0, t - 1.1) * 1.35;
      const turn = Math.min(w * .26, 260) * clamp((t - 1.1) / 1.6, 0, 1);
      const rise = t < 5.2 ? 0 : (t - 5.2) ** 2 * h * .16;
      const dip = (1 - Math.cos(clamp((t - 1.1) / 4.1, 0, 1) * TAU)) / 2 * Math.min(h * .19, 170);
      const x = from.x + Math.sin(a) * turn, y = from.y - Math.min(h * .06, 50) * (1 - (1 - grow) ** 3) - Math.sin(a * 2) * turn * .12 + dip - rise;
      fly.vx = (x - fly.x) / Math.max(dt, .001); fly.vy = (y - fly.y) / Math.max(dt, .001);
      fly.x = x; fly.y = y;
      const s = Math.hypot(fly.vx, fly.vy) || 1, k = Math.min(1, dt * 3);
      fly.hx += (fly.vx / s * .9 - fly.hx) * k; fly.hy += (fly.vy / s - fly.hy) * k;
      this.size ||= fly.size; fly.size = this.size * (.12 + .88 * grow * (2 - grow));
      this.trail.step(dt, [fly]);
      if (y < -fly.size * 2.4) this.done = true;
    }

    paint(ctx) {
      this.trail.paint(ctx);
      const g = ctx.createRadialGradient(this.fly.x, this.fly.y, 0, this.fly.x, this.fly.y, this.fly.size * 3.4);
      g.addColorStop(0, 'rgb(70 140 255 / .30)'); g.addColorStop(1, 'rgb(40 90 255 / 0)');
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(this.fly.x - this.fly.size * 3.4, this.fly.y - this.fly.size * 3.4, this.fly.size * 6.8, this.fly.size * 6.8); ctx.restore();
      this.fly.draw(ctx);
    }
  }

  window.BloomButterflies = Object.freeze({ DAY, NIGHT, load, draw, isLight, Flyer, Trail, Wish, ink });
})();
