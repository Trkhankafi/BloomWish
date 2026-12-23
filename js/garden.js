/*
 * BloomWish garden: a living flower bed on a canvas, planted with the chosen
 * flower (drawings come from flowers.js). No libraries.
 *
 *   const bed = BloomGarden.create(canvas, { flower: 'rose' });
 *   bed.plant({ flower: 'lily', night: true });   // swap flowers, regrow
 *   bed.sow(x, y);                                // drop seeds, then grow
 */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const outCubic = (t) => 1 - Math.pow(1 - t, 3);
  const outBack = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

  const DAY = { hills: ['#c4e38f', '#86cc6c', '#46ad5b'], lawn: '#2f9a51', stem: '#4a9a45', edge: '#2a6b35', leaf: '#5fb34e', bark: '#8a5a44', barkEdge: '#5e3a2b' };
  const NIGHT = { hills: ['#2f6a5c', '#205348', '#174438'], lawn: '#11372d', stem: '#3b7f4d', edge: '#173f2c', leaf: '#3f8a52', bark: '#7a5347', barkEdge: '#3f2820' };

  // Where the stem meets each 200 x 200 head drawing, and how big the head is drawn.
  const HEADS = {
    sunflower: { x: 100, y: 100, scale: 1 },
    rose: { x: 100, y: 104, scale: .86 },
    tulip: { x: 100, y: 164, scale: .84, upright: true },
    lily: { x: 100, y: 100, scale: 1 },
    lavender: { x: 100, y: 176, scale: .92, upright: true, solo: true, dense: 1.7 },
    daisy: { x: 100, y: 100, scale: .86 },
    cherry: { x: 100, y: 100, scale: .5, branch: true }, // small trees with several blossoms
    hydrangea: { x: 100, y: 128, scale: 1.02 }
  };

  // Back to front. Sizes are fractions of the bed's unit length.
  const ROWS = [
    { hill: 0, ground: .06, size: .062, stem: [.03, .075], gap: .062, bitmap: 64 },
    { hill: 1, ground: .08, size: .135, stem: [.10, .20], gap: .118, bitmap: 128 },
    { hill: 2, ground: .10, size: .275, stem: [.26, .50], gap: .205, bitmap: 512 }
  ];

  function random(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  class Garden {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.o = {
        flower: 'sunflower',
        night: false,
        horizon: .5,          // where the far hill starts, as a share of the canvas height
        height: () => 1,      // plant height across the bed, 0 to 1 from left to right
        butterflies: 3,
        grown: true,          // false: bare soil until sow() or grow()
        ...options
      };
      this.plants = [];
      this.flyers = [];
      this.seeds = [];
      this.sway = 0;
      this.pointer = null;
      this.visible = true;
      this.frame = 0;
      this.last = 0;
      this.grownAt = this.o.grown ? 0 : Infinity;
      this.origin = .5;
      this.resize();

      new ResizeObserver(() => this.resize()).observe(canvas);
      if ('IntersectionObserver' in window) {
        this.visible = false;
        new IntersectionObserver(([entry]) => { this.visible = entry.isIntersecting; this.wake(); }).observe(canvas);
      }
      document.addEventListener('visibilitychange', () => this.wake());
      window.BloomFlowers.onReady(() => this.paint());
      if (!still) {
        window.addEventListener('pointermove', (event) => {
          const box = canvas.getBoundingClientRect();
          this.pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
        }, { passive: true });
        document.addEventListener('pointerleave', () => { this.pointer = null; });
        window.addEventListener('pointerup', (event) => { if (event.pointerType !== 'mouse') this.pointer = null; }, { passive: true });
      }
      this.wake();
    }

    // ---- Public ----
    // Change the flowers (and day or night). They fold away, then grow again.
    plant({ flower = this.o.flower, night = this.o.night } = {}, from = .5) {
      const same = flower === this.o.flower;
      if (same && night === this.o.night) return;
      this.o.night = night;
      if (same) { this.lay(); this.paint(); return; }
      this.o.flower = flower;
      if (still || this.grownAt === Infinity) { this.lay(); this.paint(); return; }
      window.clearTimeout(this.swap);
      this.foldedAt = performance.now();
      this.swap = window.setTimeout(() => { this.foldedAt = 0; this.lay(); this.grow(from); }, 190);
    }

    grow(from = .5) {
      this.origin = from;
      this.grownAt = still ? 0 : performance.now();
      this.wake();
      this.paint();
    }

    clear() {
      this.grownAt = Infinity;
      this.seeds = [];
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

    get lawn() { return this.colors.lawn; }
    get colors() { return this.o.night ? NIGHT : DAY; }

    // ---- Layout ----
    resize() {
      const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (w === this.w && h === this.h && dpr === this.dpr) return;
      Object.assign(this, { w, h, dpr, unit: clamp(Math.min(h * .92, w * 1.25), 260, 760) });
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.lay();
      this.paint();
    }

    hill(i, x) {
      const { h, w, unit } = this;
      const base = h * this.o.horizon + [0, .17, .40][i] * (h * (1 - this.o.horizon));
      const u = x / Math.max(w, 700);
      const wave = [Math.sin(u * 5.2 + .6) * .035, Math.sin(u * 4.1 + 2.6) * .04, Math.sin(u * 3.3 + 4.4) * .03][i];
      return base + wave * unit;
    }

    lay() {
      if (!this.w) return;
      const rand = random(97);
      const { w, unit } = this;
      const head = HEADS[this.o.flower] || HEADS.sunflower;
      this.plants = [];
      ROWS.forEach((row, r) => {
        const gap = row.gap * unit / (r ? head.dense || 1 : 1);
        const count = Math.ceil(w / gap) + 1;
        for (let i = 0; i < count; i += 1) {
          const x = (i + (rand() - .5) * .62) * (w / (count - 1));
          const size = row.size * unit * (.82 + rand() * .36) * head.scale;
          const lift = r === 2 ? clamp(this.o.height(clamp(x / w, 0, 1)), 0, 1.4) : 1;
          const stem = (row.stem[0] + rand() * (row.stem[1] - row.stem[0])) * unit * lift;
          this.plants.push({
            row: r, x, size, stem, bitmap: row.bitmap,
            ground: this.hill(row.hill, x) + (row.ground + rand() * .05) * unit,
            lean: (rand() - .5) * .16 * stem, phase: rand() * TAU, delay: rand() * .25,
            flip: rand() > .5 ? -1 : 1, tilt: (rand() - .5) * .5, bend: 0, speed: 0,
            buds: head.branch ? [.42, .54, .64, .73, .82, .91, 1].map((t, k) => ({ t, side: k % 2 ? 1 : -1, reach: (1.25 - t) * (.75 + rand() * .5), turn: rand() * TAU, scale: .68 + rand() * .42 })) : null
          });
        }
      });
      this.tufts = null;
      if (!this.flyers.length && !still) {
        for (let i = 0; i < this.o.butterflies; i += 1) this.flyers.push({ x: w * (.2 + .3 * i), y: this.h * .3, vx: 0, vy: 0, t: i * 2.1, rest: 0, size: unit * (.04 + (i % 2) * .012), goal: null, seed: i });
      }
    }

    // ---- Animation ----
    wake() {
      const run = this.visible && !document.hidden && !still;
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
      for (const p of this.plants) {
        if (!p.row) continue;
        let push = 0;
        if (this.pointer) {
          const dx = p.x + p.lean - this.pointer.x, dy = p.ground - p.stem - this.pointer.y;
          const near = 1 - Math.hypot(dx, dy * .7) / reach;
          if (near > 0) push = Math.sign(dx || 1) * near * near * .42 * p.stem;
        }
        p.speed += ((push - p.bend) * 46 - p.speed * 7) * dt;
        p.bend += p.speed * dt;
      }
      this.moveSeeds(dt, now);
      for (const fly of this.flyers) this.moveFlyer(fly, dt);
      this.paint(now);
    }

    moveSeeds(dt, now) {
      if (!this.seeds.length) return;
      for (const s of this.seeds) {
        if (s.wait > 0) { s.wait -= dt; continue; }
        s.vy += 1500 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.spin += s.turn * dt;
        if (s.y > this.hill(2, clamp(s.x, 0, this.w)) + 12) s.landed = true;
      }
      if (this.sown && !this.sown.done && this.seeds.some((s) => s.landed)) {
        this.sown.done = true;
        this.origin = this.sown.x;
        this.grownAt = now;
      }
      this.seeds = this.seeds.filter((s) => !s.landed);
    }

    moveFlyer(fly, dt) {
      fly.t += dt;
      if (fly.rest > 0) {
        fly.rest -= dt;
        const head = this.headOf(fly.goal, performance.now());
        if (head && head.g > .9) { fly.x = head.x; fly.y = head.y - fly.goal.size * .12; if (Math.abs(fly.goal.speed) > 60) fly.rest = 0; } else fly.rest = 0;
        if (fly.rest <= 0) fly.goal = null;
        return;
      }
      if (!fly.goal) {
        const tall = this.plants.filter((p) => p.row === 2);
        fly.goal = Math.random() < .5 && tall.length && this.grownAt !== Infinity ? tall[Math.floor(Math.random() * tall.length)]
          : { x: this.w * (.05 + Math.random() * .9), y: this.h * (.12 + Math.random() * .5) };
        fly.until = fly.t + 7;
      }
      const head = fly.goal.stem ? this.headOf(fly.goal, performance.now()) : fly.goal;
      const dx = head.x - fly.x, dy = head.y - fly.y, d = Math.hypot(dx, dy) || 1;
      if (d < 9 && fly.goal.stem && head.g > .9) { fly.rest = 2.5 + Math.random() * 4; return; }
      if (d < 24 && !fly.goal.stem || fly.t > fly.until) { fly.goal = null; return; }
      const pull = 210;
      fly.vx += (dx / d * pull + Math.sin(fly.t * 5.3 + fly.seed) * 190) * dt;
      fly.vy += (dy / d * pull + Math.cos(fly.t * 7.1 + fly.seed * 2) * 260) * dt;
      const drag = Math.pow(.12, dt);
      fly.vx *= drag; fly.vy *= drag;
      fly.x += fly.vx * dt * 1.6; fly.y += fly.vy * dt * 1.6;
    }

    // Growth of one plant, 0 (seed) to 1 (open).
    growth(p, now) {
      if (this.grownAt === Infinity) return 0;
      if (!this.grownAt) return 1;
      const wait = Math.abs(p.x / this.w - this.origin) * .75 + p.delay + (2 - p.row) * .12;
      let g = clamp((now - this.grownAt) / 1000 - wait, 0, 1.15) / 1.15;
      if (this.foldedAt) g *= 1 - clamp((now - this.foldedAt) / 180, 0, 1);
      return g;
    }

    headOf(p, now) {
      const g = this.growth(p, now);
      const rise = p.stem * outCubic(clamp(g / .8, 0, 1));
      const wind = still ? 0 : (Math.sin(this.sway * 1.1 + p.x * .006 + p.phase * .35) * .045 + Math.sin(this.sway * 2.3 + p.phase) * .014) * rise;
      const bend = (p.lean + p.bend) * (rise / p.stem) + wind;
      return { x: p.x + bend, y: p.ground - rise + Math.abs(bend) * .12, g, bend, rise };
    }

    // ---- Drawing ----
    paint(now = performance.now()) {
      const { ctx, w, h, dpr } = this;
      if (!w) return;
      const c = this.colors;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ROWS.forEach((row, r) => {
        this.paintHill(row.hill, c);
        for (const p of this.plants) if (p.row === r) this.paintPlant(p, c, now);
      });
      this.paintGrass(c);
      for (const s of this.seeds) if (s.wait <= 0) this.paintSeed(s);
      if (this.o.night) this.paintFireflies();
      else for (const fly of this.flyers) this.paintFlyer(fly);
    }

    paintHill(i, c) {
      const { ctx, w, h } = this;
      ctx.beginPath();
      ctx.moveTo(-10, h + 10);
      for (let x = -10; x <= w + 24; x += 24) ctx.lineTo(x, this.hill(i, x));
      ctx.lineTo(w + 24, h + 10);
      ctx.closePath();
      if (i === 2) {
        const fade = ctx.createLinearGradient(0, this.hill(2, w / 2), 0, h);
        fade.addColorStop(0, c.hills[2]); fade.addColorStop(1, c.lawn);
        ctx.fillStyle = fade;
      } else ctx.fillStyle = c.hills[i];
      ctx.fill();
    }

    paintPlant(p, c, now) {
      const { ctx } = this;
      const key = HEADS[this.o.flower] ? this.o.flower : 'sunflower';
      const head = HEADS[key];
      const at = this.headOf(p, now);
      if (at.g <= 0) return;
      const thick = Math.max(1, p.size * (head.branch ? .11 : .062) / (head.branch ? 1 : head.scale));
      const midX = p.x + at.bend * .18, midY = p.ground - at.rise * .58;

      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.ground); ctx.quadraticCurveTo(midX, midY, at.x, at.y);
      if (p.row) { ctx.strokeStyle = head.branch ? c.barkEdge : c.edge; ctx.lineWidth = thick + Math.min(3, thick * .5); ctx.stroke(); }
      ctx.strokeStyle = head.branch ? c.bark : c.stem; ctx.lineWidth = thick; ctx.stroke();

      if (p.row === 2 || (p.row === 1 && !head.branch)) {
        const open = clamp((at.g - .25) / .5, 0, 1);
        if (head.branch) { /* cherry carries blossoms instead of leaves */ }
        else for (const [t, side] of [[.34, p.flip], [.56, -p.flip]]) {
          const q = 1 - t;
          const x = q * q * p.x + 2 * q * t * midX + t * t * at.x, y = q * q * p.ground + 2 * q * t * midY + t * t * at.y;
          this.paintLeaf(x, y, side, Math.min(p.size / head.scale * .5, p.stem * .4) * open * (1.1 - t * .4), c, p.row);
        }
      }

      const bloom = outBack(clamp((at.g - .5) / .5, 0, 1));
      if (bloom <= 0) return;
      const art = window.BloomFlowers.raster(key, p.bitmap, Boolean(head.solo));
      if (!art) return;
      const slope = Math.atan2(at.x - midX, midY - at.y);
      if (p.buds && p.row) {
        for (const bud of p.buds) {
          const t = bud.t, q = 1 - t;
          const x = q * q * p.x + 2 * q * t * midX + t * t * at.x, y = q * q * p.ground + 2 * q * t * midY + t * t * at.y;
          const side = t === 1 ? 0 : bud.side * bud.reach * p.size * 1.5;
          if (side) { ctx.strokeStyle = c.bark; ctx.lineWidth = thick * .55; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + side * .4, y - Math.abs(side) * .1, x + side, y - Math.abs(side) * .55); ctx.stroke(); }
          this.stamp(art, head, x + side, y - Math.abs(side) * .55, p.size * bud.scale * bloom, bud.turn + slope * .4);
        }
        return;
      }
      this.stamp(art, head, at.x, at.y, p.size * bloom, head.upright ? slope * .8 + p.tilt * .12 : slope * .6 + p.tilt);
    }

    stamp(art, head, x, y, size, angle) {
      const { ctx } = this;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.drawImage(art, -head.x / 200 * size, -head.y / 200 * size, size, size);
      ctx.restore();
    }

    paintLeaf(x, y, side, length, c, row) {
      if (length < 3) return;
      const { ctx } = this;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(side, 1);
      ctx.rotate(-.62);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(length * .25, -length * .34, length * .75, -length * .3, length, 0);
      ctx.bezierCurveTo(length * .7, length * .16, length * .25, length * .2, 0, 0);
      ctx.fillStyle = c.leaf; ctx.fill();
      if (row === 2) {
        ctx.strokeStyle = c.edge; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(length * .06, 0); ctx.quadraticCurveTo(length * .5, -length * .09, length * .88, -.5); ctx.lineWidth = 1.1; ctx.stroke();
      }
      ctx.restore();
    }

    // Blades along the front edge, painted once and reused.
    paintGrass(c) {
      const { w, h, dpr, unit } = this;
      if (!this.tufts || this.tufts.tone !== c.lawn) {
        const layer = document.createElement('canvas');
        layer.width = Math.round(w * dpr); layer.height = Math.round(h * dpr);
        const g = layer.getContext('2d');
        g.scale(dpr, dpr);
        const rand = random(11);
        const blade = (x, y, tall, lean, tone) => {
          g.fillStyle = tone;
          g.beginPath(); g.moveTo(x - 2.4, y); g.quadraticCurveTo(x + lean * .3, y - tall * .6, x + lean, y - tall); g.quadraticCurveTo(x + lean * .35 + 2, y - tall * .5, x + 2.8, y); g.fill();
        };
        const blades = Math.round(w / 5);
        for (let i = 0; i < blades; i += 1) {
          const x = rand() * w, y = this.hill(2, x) + unit * (.09 + rand() * .16), tall = unit * (.035 + rand() * .06), lean = (rand() - .5) * tall * .9;
          blade(x, y, tall, lean, rand() > .5 ? c.hills[2] : c.lawn);
        }
        // A clump around every stem, so nothing floats.
        for (const p of this.plants) if (p.row === 2) for (let i = 0; i < 8; i += 1) {
          const tall = unit * (.03 + rand() * .045);
          blade(p.x + (i - 3.5) * unit * .008, p.ground + unit * .012, tall, (i - 3.5) * tall * .13, i % 2 ? c.hills[2] : c.lawn);
        }
        this.tufts = { layer, tone: c.lawn };
      }
      this.ctx.drawImage(this.tufts.layer, 0, 0, w, h);
    }

    paintSeed(s) {
      const { ctx } = this;
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.spin);
      ctx.fillStyle = '#4a2c17'; ctx.beginPath(); ctx.ellipse(0, 0, 4.4, 7.8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#e9d3a4'; ctx.beginPath(); ctx.ellipse(-1, 0, 1.2, 5.2, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }

    paintFlyer(fly) {
      const { ctx } = this;
      const resting = fly.rest > 0;
      const flap = resting ? .35 + .3 * Math.sin(fly.t * 1.7) : .18 + .82 * Math.abs(Math.cos(fly.t * 11));
      const [fill, spot] = [['#ff7a59', '#ffd9a0'], ['#5b6cff', '#c9d2ff'], ['#ffffff', '#ffc73d']][fly.seed % 3];
      const s = fly.size;
      ctx.save();
      ctx.translate(fly.x, fly.y);
      ctx.rotate(resting ? .35 : clamp(fly.vx / 260, -.7, .7));
      for (const side of [-1, 1]) {
        ctx.save(); ctx.scale(side * flap, 1);
        ctx.beginPath(); ctx.moveTo(0, -s * .1);
        ctx.bezierCurveTo(s * .3, -s * .95, s * 1.05, -s * .9, s * .92, -s * .28);
        ctx.bezierCurveTo(s * .85, s * .02, s * .35, s * .08, 0, s * .02);
        ctx.bezierCurveTo(s * .45, s * .02, s * .78, s * .3, s * .56, s * .62);
        ctx.bezierCurveTo(s * .36, s * .86, s * .08, s * .5, 0, s * .16);
        ctx.fillStyle = fill; ctx.fill();
        ctx.strokeStyle = '#1d2b22'; ctx.lineWidth = Math.max(1.2, s * .07); ctx.lineJoin = 'round'; ctx.stroke();
        ctx.fillStyle = spot; ctx.beginPath(); ctx.arc(s * .62, -s * .46, s * .13, 0, TAU); ctx.arc(s * .4, s * .42, s * .09, 0, TAU); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#1d2b22'; ctx.beginPath(); ctx.ellipse(0, 0, s * .075, s * .36, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }

    paintFireflies() {
      const { ctx, w, h, unit } = this;
      if (!this.lights) { const rand = random(5); this.lights = Array.from({ length: 26 }, () => ({ x: rand(), y: rand(), a: rand() * TAU, r: .5 + rand() * .8 })); }
      for (const l of this.lights) {
        const glow = .5 + .5 * Math.sin(this.sway * (1.1 + l.r) + l.a * 3);
        const x = (l.x + Math.sin(this.sway * .21 + l.a) * .04) * w, y = h * (.12 + l.y * .72) + Math.cos(this.sway * .33 + l.a) * 16;
        const r = unit * .012 * l.r;
        ctx.globalAlpha = glow * .28; ctx.fillStyle = '#ffe98a'; ctx.beginPath(); ctx.arc(x, y, r * 2.8, 0, TAU); ctx.fill();
        ctx.globalAlpha = .25 + glow * .75; ctx.fillStyle = '#fff6c4'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  window.BloomGarden = Object.freeze({
    create: (canvas, options) => new Garden(canvas, options),
    lawn: (night) => (night ? NIGHT : DAY).lawn
  });
})();
