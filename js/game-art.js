/*
 * BloomWish run — scenery and obstacle art (Canvas 2D, no libraries).
 * Static layers are painted once into offscreen canvases and then scrolled,
 * so the detail costs very little per frame.
 */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // Time of day. Order matches the game's zones.
  const ENVS = [
    { top: [86, 151, 216], mid: [163, 207, 238], low: [255, 232, 206], sun: [255, 244, 204], sunX: .80, sunY: .22, grade: [255, 248, 240], night: 0 },
    { top: [105, 138, 196], mid: [242, 186, 132], low: [255, 222, 152], sun: [255, 214, 128], sunX: .76, sunY: .36, grade: [255, 217, 176], night: 0 },
    { top: [62, 68, 132], mid: [174, 112, 150], low: [255, 180, 128], sun: [255, 168, 112], sunX: .72, sunY: .48, grade: [202, 170, 206], night: 1 }
  ];

  const mixColor = (a, b, t) => [0, 1, 2].map((i) => Math.round(lerp(a[i], b[i], t)));
  function mixEnv(from, to, t) {
    const a = ENVS[from], b = ENVS[to], k = t * t * (3 - 2 * t);
    return {
      top: mixColor(a.top, b.top, k), mid: mixColor(a.mid, b.mid, k), low: mixColor(a.low, b.low, k),
      sun: mixColor(a.sun, b.sun, k), grade: mixColor(a.grade, b.grade, k),
      sunX: lerp(a.sunX, b.sunX, k), sunY: lerp(a.sunY, b.sunY, k), night: lerp(a.night, b.night, k)
    };
  }
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function surface(w, h, scale) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * scale));
    c.height = Math.max(1, Math.ceil(h * scale));
    const g = c.getContext('2d');
    g.scale(scale, scale);
    return { c, g, w, h };
  }

  // A horizontally repeating layer that keeps world y coordinates.
  function layer(tw, top, bottom, scale, paint) {
    top = Math.floor(top);
    bottom = Math.ceil(bottom);
    const s = surface(tw, bottom - top, scale);
    s.g.translate(0, -top);
    paint(s.g);
    return { c: s.c, tw, top, h: bottom - top };
  }

  function scroll(ctx, lay, offset, width) {
    let x = -(offset % lay.tw);
    x = Math.round(x);
    for (; x < width; x += lay.tw) ctx.drawImage(lay.c, x, lay.top, lay.tw, lay.h);
  }

  // Paint something twice when it crosses the tile edge, so the seam is invisible.
  function wrap(tw, x, margin, paint) {
    paint(x);
    if (x < margin) paint(x + tw);
    if (x > tw - margin) paint(x - tw);
  }

  // Sum of sines with whole-number frequencies: repeats exactly every tile.
  function ridge(tw, waves) {
    return (x) => waves.reduce((sum, [k, amp, ph]) => sum + amp * Math.sin((x / tw) * TAU * k + ph), 0);
  }

  function hazeOver(g, lay, color, alpha, top, bottom) {
    g.save();
    g.globalCompositeOperation = 'source-atop';
    const fog = g.createLinearGradient(0, top, 0, bottom);
    fog.addColorStop(0, rgb(color, alpha * .55));
    fog.addColorStop(1, rgb(color, alpha));
    g.fillStyle = fog;
    g.fillRect(0, top - 40, lay, bottom - top + 80);
    g.restore();
  }

  function ellipse(g, x, y, rx, ry, rot, fill) {
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(x, y, rx, ry, rot, 0, TAU);
    g.fill();
  }

  // ---------- distant scenery ----------
  function paintMountains(tw, ground, scale) {
    const top = ground * .30;
    return layer(tw, top, ground, scale, (g) => {
      const ranges = [
        { base: ground * .56, f: ridge(tw, [[2, ground * .055, 1.2], [5, ground * .032, 4.1], [11, ground * .012, .7], [27, ground * .004, 2]]), hi: '#a9bdd8', lo: '#c9d6e4' },
        { base: ground * .66, f: ridge(tw, [[3, ground * .045, 3.3], [7, ground * .025, 1.1], [17, ground * .008, 5], [41, ground * .003, 1]]), hi: '#7e9ab5', lo: '#a9bfc8' }
      ];
      ranges.forEach((m) => {
        const y = (x) => m.base - Math.abs(m.f(x)) * 1.5;
        const fill = g.createLinearGradient(0, m.base - ground * .15, 0, ground);
        fill.addColorStop(0, m.hi);
        fill.addColorStop(1, m.lo);
        g.fillStyle = fill;
        g.beginPath();
        g.moveTo(0, ground);
        for (let x = 0; x <= tw; x += 4) g.lineTo(x, y(x));
        g.lineTo(tw, ground);
        g.fill();
        // Light the sun-facing side of every peak.
        const pts = [];
        for (let x = 0; x <= tw; x += 4) pts.push([x, y(x)]);
        g.fillStyle = 'rgba(255,238,212,.26)';
        for (let n = 1; n < pts.length - 1; n++) {
          if (!(pts[n][1] < pts[n - 1][1] && pts[n][1] <= pts[n + 1][1])) continue;
          let end = n;
          while (end < pts.length - 1 && pts[end + 1][1] > pts[end][1]) end++;
          const [px, py] = pts[n], [ex, ey] = pts[end];
          if (ey - py < 8) continue;
          g.beginPath();
          for (let k = n; k <= end; k++) g.lineTo(pts[k][0], pts[k][1]);
          g.lineTo(px + (ex - px) * .35, ey + (ey - py) * .25);
          g.lineTo(px + (ex - px) * .12, py + (ey - py) * .55);
          g.fill();
        }
      });
      const mist = g.createLinearGradient(0, ground * .56, 0, ground * .72);
      mist.addColorStop(0, 'rgba(230,238,240,0)');
      mist.addColorStop(1, 'rgba(230,238,240,.85)');
      g.save();
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = mist;
      g.fillRect(0, ground * .56, tw, ground);
      g.restore();
    });
  }

  function paintTree(g, x, y, r, random, tall) {
    g.fillStyle = '#5a4632';
    g.fillRect(x - r * .09, y - r * .9, r * .18, r * .95);
    const clumps = tall ? 12 : 10;
    const stretch = tall ? 1.65 : 1;
    const cy = y - r * (tall ? 1.8 : 1.35);
    for (let pass = 0; pass < 3; pass++) {
      const color = ['#2f5a3d', '#477546', '#6f9a52'][pass];
      for (let i = 0; i < clumps - pass * 3; i++) {
        const a = random() * TAU, d = Math.sqrt(random()) * r * (.62 - pass * .1);
        ellipse(g, x + Math.cos(a) * d + pass * r * .12, cy + Math.sin(a) * d * stretch - pass * r * .2,
          r * (.42 - pass * .07), r * (.38 - pass * .06), 0, color);
      }
    }
  }

  function paintHills(tw, ground, scale) {
    const top = ground * .45;
    return layer(tw, top, ground + 4, scale, (g) => {
      const random = rng(11);
      const f = ridge(tw, [[2, ground * .030, 2.4], [5, ground * .016, .4], [9, ground * .006, 3]]);
      const y = (x) => ground * .69 + f(x);
      const fill = g.createLinearGradient(0, ground * .62, 0, ground);
      fill.addColorStop(0, '#8fae62');
      fill.addColorStop(1, '#5c8148');
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(0, ground + 4);
      for (let x = 0; x <= tw; x += 6) g.lineTo(x, y(x));
      g.lineTo(tw, ground + 4);
      g.fill();
      // Ploughed field stripes follow the slope.
      g.strokeStyle = 'rgba(255,236,160,.16)';
      g.lineWidth = 2;
      for (let row = 1; row < 6; row++) {
        g.beginPath();
        for (let x = 0; x <= tw; x += 8) g.lineTo(x, y(x) + row * row * 2.2);
        g.stroke();
      }
      let x = 0;
      while (x < tw) {
        const cluster = 1 + Math.floor(random() * 5);
        for (let i = 0; i < cluster; i++) {
          const tx = (x + i * (9 + random() * 9)) % tw;
          const r = ground * (.018 + random() * .014);
          const tall = random() < .22;
          const seed = Math.floor(random() * 1e6);
          wrap(tw, tx, r * 2, (px) => paintTree(g, px, y(tx) + 5 + random() * 2, r, rng(seed), tall));
        }
        x += 70 + random() * 170;
      }
      hazeOver(g, tw, [206, 224, 232], .34, ground * .55, ground);
    });
  }

  function paintField(tw, ground, scale, key, head) {
    // Shrink the flower once so thousands of tiny copies stay crisp.
    let small = null;
    if (head) {
      const s = surface(48, 48, 1);
      s.g.drawImage(head, 0, 0, 48, 48);
      small = s.c;
    }
    const spread = key === 'tulip' || key === 'lavender' ? 3.5 : 2.7;
    const top = ground * .70;
    return layer(tw, top, ground + 2, scale, (g) => {
      const random = rng(23);
      const f = ridge(tw, [[3, ground * .012, .9], [7, ground * .007, 2.2]]);
      const edge = (x) => ground * .755 + f(x);
      const fill = g.createLinearGradient(0, ground * .74, 0, ground);
      fill.addColorStop(0, '#6d8f3c');
      fill.addColorStop(1, '#2f5a2c');
      g.fillStyle = fill;
      g.beginPath();
      g.moveTo(0, ground + 2);
      for (let x = 0; x <= tw; x += 6) g.lineTo(x, edge(x));
      g.lineTo(tw, ground + 2);
      g.fill();
      const rows = 15;
      for (let r = 0; r < rows; r++) {
        const t = r / (rows - 1);
        const size = lerp(1.5, ground * .0125, t * t);
        const step = size * 2.5;
        for (let x = random() * step; x < tw; x += step * (.75 + random() * .55)) {
          const px = x;
          const py = edge(px) + Math.pow(t, 1.45) * (ground - edge(px) - 4) + (random() - .5) * size * 2.2;
          const light = random();
          const petal = light < .33 ? '#e3a81f' : light < .72 ? '#f4bd2b' : '#ffd24a';
          wrap(tw, px, size * 3, (wx) => {
            g.strokeStyle = '#2c5529';
            g.lineWidth = Math.max(.7, size * .28);
            g.beginPath(); g.moveTo(wx, py); g.lineTo(wx - size * .2, py + size * 2.6); g.stroke();
            ellipse(g, wx - size * .8, py + size * 1.5, size * .8, size * .38, -.5, '#48752f');
            if (small) g.drawImage(small, wx - size * spread / 2, py - size * spread / 2, size * spread, size * spread);
            else ellipse(g, wx, py, size, size * .82, 0, petal);
          });
        }
      }
      hazeOver(g, tw, [190, 208, 206], .46, ground * .74, ground);
    });
  }

  function paintFence(tw, ground, scale) {
    const top = ground * .84;
    return layer(tw, top, ground + 2, scale, (g) => {
      const random = rng(31);
      const gap = tw / Math.round(tw / 118);
      for (const [dy, t] of [[ground * .085, .011], [ground * .047, .010]]) {
        g.fillStyle = '#8a6a49';
        g.fillRect(0, ground - dy, tw, ground * t);
        g.fillStyle = 'rgba(255,226,180,.45)';
        g.fillRect(0, ground - dy, tw, 2);
      }
      for (let x = gap / 2; x < tw; x += gap) {
        const h = ground * (.108 + random() * .014), w = ground * .017;
        const wood = g.createLinearGradient(x, 0, x + w, 0);
        wood.addColorStop(0, '#6d5037');
        wood.addColorStop(1, '#a9845c');
        g.fillStyle = wood;
        g.beginPath();
        g.moveTo(x, ground + 2);
        g.lineTo(x, ground - h);
        g.lineTo(x + w / 2, ground - h - w * .45);
        g.lineTo(x + w, ground - h);
        g.lineTo(x + w, ground + 2);
        g.fill();
      }
      for (let i = 0; i < tw / 7; i++) {
        const x = random() * tw, h = 6 + random() * ground * .035;
        g.strokeStyle = random() < .5 ? '#47712f' : '#62903c';
        g.lineWidth = 1.4;
        wrap(tw, x, 14, (px) => {
          g.beginPath(); g.moveTo(px, ground + 2); g.quadraticCurveTo(px + 1, ground - h * .7, px + 6, ground - h); g.stroke();
        });
      }
      hazeOver(g, tw, [178, 198, 196], .42, top, ground);
    });
  }

  // ---------- the running path ----------
  function paintPath(tw, ground, height, scale) {
    const top = ground - 22;
    return layer(tw, top, height + 2, scale, (g) => {
      const random = rng(47);
      const depth = Math.max(30, (height - ground) * .52);
      const blade = (x, y, h, color, width = 1.5) => {
        const lean = (random() - .4) * h * .7;
        g.strokeStyle = color;
        g.lineWidth = width;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * .65, x + lean, y - h); g.stroke();
      };
      g.lineCap = 'round';
      for (let i = 0; i < tw / 2.4; i++) {
        const x = random() * tw, h = 5 + random() * 13;
        const color = ['#4d7d2e', '#699a39', '#86ad45'][i % 3];
        wrap(tw, x, 16, (px) => blade(px, ground - 1, h, color));
      }
      const dirt = g.createLinearGradient(0, ground - 5, 0, ground + depth);
      dirt.addColorStop(0, '#d0a873');
      dirt.addColorStop(.25, '#b4865a');
      dirt.addColorStop(1, '#7d5737');
      g.fillStyle = dirt;
      g.fillRect(0, ground - 4, tw, depth + 8);
      for (let i = 0; i < tw * depth / 26; i++) {
        const y = ground - 3 + random() * (depth + 4);
        const near = (y - ground) / depth;
        g.fillStyle = random() < .5 ? 'rgba(76,48,26,.34)' : 'rgba(255,226,181,.30)';
        g.fillRect(random() * tw, y, 1 + near * 2 * random(), 1 + near * random());
      }
      for (const at of [.30, .72]) {
        g.strokeStyle = 'rgba(92,60,34,.20)';
        g.lineWidth = depth * .09;
        const f = ridge(tw, [[6, 2, at * 9], [17, 1.2, at]]);
        g.beginPath();
        for (let x = 0; x <= tw; x += 10) g.lineTo(x, ground + depth * at + f(x));
        g.stroke();
      }
      for (let i = 0; i < tw / 17; i++) {
        const x = random() * tw, t = random();
        const y = ground + 2 + t * (depth - 6);
        const r = 1.4 + t * 4.6 * random();
        const tone = ['#a99a87', '#c4b39a', '#8d7a66'][i % 3];
        wrap(tw, x, 10, (px) => {
          ellipse(g, px + r * .35, y + r * .45, r * 1.1, r * .55, 0, 'rgba(56,34,18,.35)');
          ellipse(g, px, y, r, r * .68, 0, tone);
          ellipse(g, px - r * .25, y - r * .25, r * .48, r * .25, -.3, 'rgba(255,246,226,.55)');
        });
      }
      // Grass verge in front of the path.
      const f = ridge(tw, [[9, 4, 1], [23, 2.5, 3], [57, 1.5, 2]]);
      const edge = (x) => ground + depth + f(x);
      const verge = g.createLinearGradient(0, ground + depth, 0, height);
      verge.addColorStop(0, '#547f2f');
      verge.addColorStop(1, '#1e4023');
      g.fillStyle = verge;
      g.beginPath();
      g.moveTo(0, height + 2);
      for (let x = 0; x <= tw; x += 5) g.lineTo(x, edge(x));
      g.lineTo(tw, height + 2);
      g.fill();
      const rows = 6;
      for (let r = 0; r < rows; r++) {
        const t = r / (rows - 1);
        for (let i = 0; i < tw / 6; i++) {
          const x = random() * tw;
          const y = edge(x) + t * (height - ground - depth) + random() * 9;
          const h = 6 + t * 15 + random() * 8;
          const color = ['#3f6b28', '#5c8c34', '#7aa642', '#345c27'][Math.floor(random() * 4)];
          wrap(tw, x, 22, (px) => blade(px, y, h, color, 1.3 + t));
        }
      }
      for (let i = 0; i < tw / 45; i++) {
        const x = random() * tw, y = edge(x) + 4 + random() * (height - ground - depth - 8);
        const color = random() < .55 ? '#fffbe8' : '#ffd95a';
        wrap(tw, x, 8, (px) => {
          for (let p = 0; p < 5; p++) ellipse(g, px + Math.cos(p * TAU / 5) * 2.6, y + Math.sin(p * TAU / 5) * 2, 2.1, 1.6, p * TAU / 5, color);
          ellipse(g, px, y, 1.5, 1.3, 0, '#d68a18');
        });
      }
    });
  }

  function paintForeground(tw, height, scale) {
    const top = height - Math.max(46, height * .13);
    return layer(tw, top, height + 4, scale, (g) => {
      const random = rng(59);
      if ('filter' in g) g.filter = 'blur(2.5px)';
      g.lineCap = 'round';
      for (let cx = 90; cx < tw - 90; cx += 230 + random() * 260) {
        for (let i = 0; i < 16; i++) {
          const x = cx + (random() - .5) * 90;
          const h = (height - top) * (.3 + random() * .62);
          g.strokeStyle = random() < .5 ? '#1c3f1f' : '#2b5527';
          g.lineWidth = 3 + random() * 4;
          g.beginPath(); g.moveTo(x, height + 8); g.quadraticCurveTo(x, height - h * .6, x + (random() - .5) * 46, height - h); g.stroke();
        }
      }
      g.filter = 'none';
    });
  }

  // ---------- sky pieces ----------
  function cloudSprite(seed) {
    const random = rng(seed);
    const s = surface(360, 180, 1);
    const g = s.g;
    const puff = (x, y, r, a) => {
      const soft = g.createRadialGradient(x - r * .2, y - r * .3, r * .1, x, y, r);
      soft.addColorStop(0, `rgba(255,255,255,${a})`);
      soft.addColorStop(.7, `rgba(248,250,255,${a * .7})`);
      soft.addColorStop(1, 'rgba(240,245,255,0)');
      ellipse(g, x, y, r, r, 0, soft);
    };
    for (let i = 0; i < 46; i++) {
      const t = random(), arch = Math.sin(t * Math.PI);
      const r = 14 + arch * 34 * (.5 + random() * .5);
      puff(50 + t * 260, 128 - r * .55 - random() * arch * 36, r, .72);
    }
    g.globalCompositeOperation = 'source-atop';
    const belly = g.createLinearGradient(0, 70, 0, 140);
    belly.addColorStop(0, 'rgba(120,140,180,0)');
    belly.addColorStop(1, 'rgba(120,140,180,.42)');
    g.fillStyle = belly;
    g.fillRect(0, 0, 360, 180);
    return s.c;
  }

  function raysSprite() {
    const s = surface(512, 512, 1);
    const g = s.g;
    const random = rng(71);
    g.translate(256, 256);
    for (let i = 0; i < 13; i++) {
      const a = i / 13 * TAU + random() * .25, spread = .045 + random() * .075;
      const fade = g.createRadialGradient(0, 0, 30, 0, 0, 255);
      fade.addColorStop(0, `rgba(255,236,190,${.35 + random() * .3})`);
      fade.addColorStop(1, 'rgba(255,236,190,0)');
      g.fillStyle = fade;
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, 255, a - spread, a + spread);
      g.fill();
    }
    return s.c;
  }

  // ---------- obstacles ----------
  function obstacleSprite(type, size, variant) {
    const random = rng(101 + variant * 13 + type.length * 7);
    const dims = { rock: [.81, .59], log: [1.55, .55], stump: [.82, .9], branch: [1.55, .42] }[type];
    const rw = dims[0] * size, rh = dims[1] * size;
    const pad = size * .42;
    const above = type === 'branch' ? size * 4.4 : rh + pad;
    const right = type === 'branch' ? size * 1.15 : pad;
    const s = surface(rw + pad + right, above + pad * .5, 2);
    const g = s.g;
    g.translate(pad, above); // origin: left edge, on the ground
    g.lineCap = 'round';
    const moss = (x, y, spread, count) => {
      for (let i = 0; i < count; i++) {
        ellipse(g, x + (random() - .5) * spread, y + (random() - .5) * spread * .22,
          1 + random() * size * .045, 1 + random() * size * .028, 0, ['#53792c', '#6f9736', '#8fb044'][i % 3]);
      }
    };
    const tufts = (from, to) => {
      for (let i = 0; i < 20; i++) {
        const x = lerp(from, to, random()), h = 4 + random() * size * .16;
        g.strokeStyle = i % 2 ? '#5d8a32' : '#86ab45';
        g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(x, 3); g.quadraticCurveTo(x, -h * .6, x + (random() - .5) * 9, -h); g.stroke();
      }
    };

    if (type === 'rock') {
      const pts = [[.01, 0], [.05, -.42], [.2, -.76], [.43, -1.02], [.66, -.9], [.88, -.62], [1, -.26], [.97, 0]]
        .map(([x, y]) => [x * rw + (random() - .5) * rw * .06, y * rh * (y ? .92 + random() * .16 : 1)]);
      const outline = () => {
        g.beginPath();
        pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
      };
      outline();
      const stone = g.createLinearGradient(rw, -rh, 0, 0);
      stone.addColorStop(0, '#cfc8b8');
      stone.addColorStop(.5, '#8f8a7e');
      stone.addColorStop(1, '#4e4b45');
      g.fillStyle = stone;
      g.fill();
      g.save();
      outline();
      g.clip();
      const hub = [rw * .5, -rh * .55];
      for (let i = 1; i < pts.length - 1; i++) {
        g.fillStyle = ['rgba(40,34,30,.34)', 'rgba(40,34,30,.20)', 'rgba(255,250,235,.06)', 'rgba(255,250,235,.26)', 'rgba(255,250,235,.16)', 'rgba(40,34,30,.10)'][i - 1];
        g.beginPath(); g.moveTo(...hub); g.lineTo(...pts[i]); g.lineTo(...pts[i + 1]); g.fill();
      }
      for (let i = 0; i < 420; i++) {
        g.fillStyle = random() < .55 ? 'rgba(30,26,22,.35)' : 'rgba(255,250,240,.35)';
        g.fillRect(random() * rw, -random() * rh * 1.1, 1.2, 1.2);
      }
      g.strokeStyle = 'rgba(38,32,28,.6)';
      g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(rw * .6, -rh * .8); g.lineTo(rw * .54, -rh * .52); g.lineTo(rw * .66, -rh * .34); g.lineTo(rw * .62, -rh * .12); g.stroke();
      g.restore();
      moss(rw * .34, -rh * .82, rw * .42, 55);
      tufts(-4, rw + 4);
    }

    if (type === 'log') {
      const y = -rh * .94, h = rh * .98, r = h / 2;
      const bark = g.createLinearGradient(0, y, 0, y + h);
      bark.addColorStop(0, '#b9855a');
      bark.addColorStop(.3, '#8a5a36');
      bark.addColorStop(1, '#3b2415');
      g.fillStyle = bark;
      g.beginPath();
      g.moveTo(r * .6, y);
      g.lineTo(rw - r * .5, y);
      g.quadraticCurveTo(rw + r * .25, y + r, rw - r * .5, y + h);
      g.lineTo(r * .6, y + h);
      g.fill();
      for (let i = 0; i < 90; i++) {
        const x = r * .6 + random() * (rw - r * 1.5), ly = y + 2 + random() * (h - 4);
        g.strokeStyle = random() < .65 ? 'rgba(45,26,13,.55)' : 'rgba(226,176,122,.35)';
        g.lineWidth = .8 + random() * 1.4;
        g.beginPath(); g.moveTo(x, ly); g.quadraticCurveTo(x + 8, ly + (random() - .5) * 4, x + 8 + random() * 14, ly + (random() - .5) * 2); g.stroke();
      }
      ellipse(g, rw * .66, y + r * .1, r * .3, r * .22, 0, '#5d3a22');
      // Cut end with growth rings.
      ellipse(g, r * .62, y + r, r * .7, r, 0, '#4a2e1b');
      ellipse(g, r * .62, y + r, r * .57, r * .85, 0, '#dcae74');
      g.strokeStyle = 'rgba(128,80,40,.75)';
      g.lineWidth = 1;
      for (let i = 1; i < 5; i++) { g.beginPath(); g.ellipse(r * .62 + i * .4, y + r, r * .57 * i / 5, r * .85 * i / 5, 0, 0, TAU); g.stroke(); }
      g.beginPath(); g.moveTo(r * .62, y + r); g.lineTo(r * .95, y + r * .35); g.stroke();
      moss(rw * .42, y + 2, rw * .45, 60);
      tufts(0, rw);
    }

    if (type === 'stump') {
      const cut = -rh * .88;
      const bark = g.createLinearGradient(0, 0, rw, 0);
      bark.addColorStop(0, '#3f2818');
      bark.addColorStop(.62, '#8b5c38');
      bark.addColorStop(1, '#a9764a');
      g.fillStyle = bark;
      g.beginPath();
      g.moveTo(-rw * .1, 3);
      g.quadraticCurveTo(rw * .14, -rh * .08, rw * .14, -rh * .32);
      g.lineTo(rw * .15, cut);
      g.lineTo(rw * .86, cut);
      g.lineTo(rw * .87, -rh * .32);
      g.quadraticCurveTo(rw * .88, -rh * .08, rw * 1.12, 3);
      g.quadraticCurveTo(rw * .72, -rh * .08, rw * .5, 2);
      g.quadraticCurveTo(rw * .28, -rh * .08, -rw * .1, 3);
      g.fill();
      for (let i = 0; i < 34; i++) {
        const x = rw * (.17 + random() * .66), y = cut + random() * rh * .68;
        g.strokeStyle = random() < .65 ? 'rgba(40,22,10,.6)' : 'rgba(220,168,112,.35)';
        g.lineWidth = .8 + random() * 1.5;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (random() - .5) * 4, y + 6 + random() * rh * .2); g.stroke();
      }
      ellipse(g, rw * .505, cut, rw * .36, rh * .12, 0, '#6b4427');
      ellipse(g, rw * .505, cut - 1, rw * .32, rh * .098, 0, '#e2b57c');
      g.strokeStyle = 'rgba(132,84,42,.75)';
      g.lineWidth = 1;
      for (let i = 1; i < 5; i++) { g.beginPath(); g.ellipse(rw * .505, cut - 1, rw * .32 * i / 5, rh * .098 * i / 5, 0, 0, TAU); g.stroke(); }
      moss(rw * .3, -rh * .12, rw * .5, 45);
      // Two little mushrooms.
      for (const [mx, my, mr] of [[rw * .86, -rh * .36, size * .09], [rw * .93, -rh * .22, size * .06]]) {
        g.strokeStyle = '#f0e2c6'; g.lineWidth = mr * .45;
        g.beginPath(); g.moveTo(mx, my + mr); g.lineTo(mx, my); g.stroke();
        g.fillStyle = '#c4472f';
        g.beginPath(); g.ellipse(mx, my, mr, mr * .75, 0, Math.PI, TAU); g.fill();
        ellipse(g, mx - mr * .3, my - mr * .35, mr * .16, mr * .12, 0, '#fff1df');
      }
      tufts(-6, rw + 6);
    }

    if (type === 'branch') {
      const low = -size * .93, high = -size * 1.2;
      const trunkX = rw + size * .08, tw = size * .5;
      const wood = g.createLinearGradient(trunkX, 0, trunkX + tw, 0);
      wood.addColorStop(0, '#3a2718');
      wood.addColorStop(.65, '#74503a');
      wood.addColorStop(1, '#94694a');
      g.fillStyle = wood;
      g.beginPath();
      g.moveTo(trunkX - size * .18, -2);
      g.quadraticCurveTo(trunkX + size * .04, -size * .3, trunkX + size * .03, -size * 1.4);
      g.lineTo(trunkX + size * .1, -size * 2.6);
      g.lineTo(trunkX + tw * .82, -size * 2.6);
      g.lineTo(trunkX + tw, -size * .3);
      g.quadraticCurveTo(trunkX + tw, -size * .1, trunkX + tw + size * .2, -2);
      g.fill();
      for (let i = 0; i < 44; i++) {
        const x = trunkX + size * .08 + random() * tw * .75, y = -random() * size * 2.3;
        g.strokeStyle = 'rgba(34,20,10,.5)'; g.lineWidth = 1 + random();
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + (random() - .5) * 3, y + 5 + random() * 16); g.stroke();
      }
      // The low bough the player has to slide under.
      const bough = g.createLinearGradient(0, high, 0, low);
      bough.addColorStop(0, '#9a6d47');
      bough.addColorStop(1, '#46301f');
      g.fillStyle = bough;
      g.beginPath();
      g.moveTo(trunkX + size * .1, high - size * .2);
      g.quadraticCurveTo(rw * .6, high - size * .03, 0, high + size * .08);
      g.lineTo(2, low - size * .05);
      g.quadraticCurveTo(rw * .62, low + size * .03, trunkX + size * .1, low + size * .02);
      g.fill();
      for (let i = 0; i < 30; i++) {
        const x = random() * rw, y = lerp(high + size * .06, low - size * .06, random());
        g.strokeStyle = 'rgba(38,22,10,.5)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + random() * 12, y + (random() - .5) * 2); g.stroke();
      }
      const leaf = (x, y, r, a, color) => {
        g.save(); g.translate(x, y); g.rotate(a);
        ellipse(g, 0, 0, r, r * .46, 0, color);
        g.restore();
      };
      // Thick foliage above the bough, so it reads as "go under".
      const greens = ['#2e5a2c', '#3f7336', '#5b9141', '#7fae4d'];
      const crowns = [[.12, -1.72, .5], [.6, -2.02, .72], [1.18, -2.2, .84], [1.82, -1.92, .66], [1.02, -2.82, .7], [1.62, -2.58, .62], [.42, -2.44, .5]];
      for (let pass = 0; pass < 4; pass++) {
        for (const [cx, cy, cr] of crowns) {
          for (let i = 0; i < 34 - pass * 6; i++) {
            const a = random() * TAU, d = Math.sqrt(random()) * cr * size * (1 - pass * .16);
            const x = cx * size + Math.cos(a) * d + pass * size * .05;
            const y = Math.min(high - size * .06, cy * size + Math.sin(a) * d * .82 - pass * size * .09);
            leaf(x, y, size * (.09 + random() * .065), random() * TAU, greens[pass]);
          }
        }
      }
      for (let i = 0; i < 9; i++) {
        const x = random() * rw * .92;
        leaf(x, low + size * .02 + random() * size * .06, size * .085, 1.2 + random() * .7, greens[1 + (i % 3)]);
      }
      tufts(trunkX - size * .15, trunkX + tw + size * .18);
    }
    return { c: s.c, rw, rh, ox: pad, oy: above, w: s.w, h: s.h };
  }

  // ---------- assembled scene ----------
  let cache = null;
  let lite = false; // set on slow devices: drops the costliest effects

  function build(width, height, ground, size, dpr) {
    const flower = document.documentElement.dataset.flower || 'sunflower';
    const head = window.BloomFlowers ? window.BloomFlowers.raster(flower) : null;
    const key = `${width}x${height}:${size.toFixed(1)}:${dpr}:${flower}:${head ? 1 : 0}`;
    if (cache && cache.key === key) return;
    const scale = Math.min(dpr, 1.5);
    const tw = Math.round(Math.max(1500, width + 240));
    const vignette = surface(width, height, .5);
    const vg = vignette.g.createRadialGradient(width / 2, height * .46, Math.min(width, height) * .36, width / 2, height * .5, Math.hypot(width, height) * .62);
    vg.addColorStop(0, 'rgba(10,18,26,0)');
    vg.addColorStop(1, 'rgba(10,18,26,.38)');
    vignette.g.fillStyle = vg;
    vignette.g.fillRect(0, 0, width, height);
    const shadow = surface(128, 40, 1);
    const sg = shadow.g.createRadialGradient(64, 64, 4, 64, 64, 62);
    sg.addColorStop(0, 'rgba(34,22,10,.55)');
    sg.addColorStop(1, 'rgba(34,22,10,0)');
    shadow.g.translate(0, 0);
    shadow.g.scale(1, .3125);
    shadow.g.fillStyle = sg;
    shadow.g.fillRect(0, 0, 128, 128);

    cache = {
      key, width, height, ground, size, tw,
      mountains: paintMountains(tw, ground, scale),
      hills: paintHills(tw, ground, scale),
      field: paintField(tw, ground, scale, flower, head),
      fence: paintFence(tw, ground, scale),
      path: paintPath(tw, ground, height, scale),
      front: paintForeground(tw, height, scale),
      clouds: [cloudSprite(5), cloudSprite(17), cloudSprite(29)],
      rays: raysSprite(),
      vignette: vignette.c,
      shadow: shadow.c,
      obstacles: {
        rock: [obstacleSprite('rock', size, 0), obstacleSprite('rock', size, 1)],
        log: [obstacleSprite('log', size, 0), obstacleSprite('log', size, 1)],
        stump: [obstacleSprite('stump', size, 0)],
        branch: [obstacleSprite('branch', size, 0)]
      }
    };
  }

  function background(ctx, env, distance, time, clouds) {
    const { width: w, height: h, ground, tw } = cache;
    const sky = ctx.createLinearGradient(0, 0, 0, ground * .72);
    sky.addColorStop(0, rgb(env.top));
    sky.addColorStop(.55, rgb(env.mid));
    sky.addColorStop(1, rgb(env.low));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, ground);

    if (env.night > .05) {
      for (let i = 0; i < 60; i++) {
        const a = env.night * (.3 + .3 * Math.sin(time * 1.6 + i * 2.1));
        ctx.fillStyle = `rgba(255,250,230,${Math.max(0, a)})`;
        ctx.fillRect((i * 197.3) % w, (i * 71.7) % (ground * .34), i % 7 ? 1.4 : 2.2, i % 7 ? 1.4 : 2.2);
      }
    }

    const sx = w * env.sunX, sy = ground * env.sunY, r = Math.min(w, h) * .046;
    const halo = ctx.createRadialGradient(sx, sy, r * .6, sx, sy, r * 9);
    halo.addColorStop(0, rgb(env.sun, .95));
    halo.addColorStop(.18, rgb(env.sun, .38));
    halo.addColorStop(1, rgb(env.sun, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, w, ground);
    ellipse(ctx, sx, sy, r, r, 0, '#fffdf0');

    (clouds || []).forEach((cloud, i) => {
      const cw = cloud.w * 2.1;
      ctx.globalAlpha = cloud.alpha;
      ctx.drawImage(cache.clouds[i % 3], cloud.x - cw / 2, cloud.y * .86 - cw / 4, cw, cw / 2);
    });
    ctx.globalAlpha = 1;

    scroll(ctx, cache.mountains, distance * .035, w);
    scroll(ctx, cache.hills, distance * .10, w);
    scroll(ctx, cache.field, distance * .22, w);

    // Shafts of light from the sun across the distance.
    if (!lite) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = .22;
    ctx.translate(sx, sy);
    if (!reducedMotion) ctx.rotate(Math.sin(time * .12) * .09 + time * .006);
    const reach = Math.max(w, h) * .62;
    ctx.drawImage(cache.rays, -reach, -reach, reach * 2, reach * 2);
    ctx.restore();
    }

    scroll(ctx, cache.fence, distance * .42, w);
    // A veil of haze separates the play lane from the scenery behind it.
    const veil = ctx.createLinearGradient(0, ground * .7, 0, ground);
    veil.addColorStop(0, rgb(env.low, 0));
    veil.addColorStop(1, rgb(env.low, .2));
    ctx.fillStyle = veil;
    ctx.fillRect(0, ground * .7, w, ground * .3);
    scroll(ctx, cache.path, distance, w);
  }

  function shadow(ctx, x, y, w, alpha = 1) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(cache.shadow, x - w / 2, y - w * .11, w, w * .22);
    ctx.globalAlpha = 1;
  }

  function obstacle(ctx, o) {
    const list = cache.obstacles[o.type];
    const sprite = list[Math.floor(o.wobble * 7) % list.length];
    const sx = o.w / sprite.rw;
    const sy = o.type === 'branch' ? 1 : o.h / sprite.rh;
    const ground = cache.ground;
    if (o.type !== 'branch') shadow(ctx, o.x + o.w * .42, ground + 5, o.w * 1.55);
    else shadow(ctx, o.x + o.w + cache.size * .25, ground + 1, cache.size * 1.4);
    ctx.drawImage(sprite.c, o.x - sprite.ox * sx, ground + (o.type === 'branch' ? 0 : 3) - sprite.oy * sy, sprite.w * sx, sprite.h * sy);
  }

  function grade(ctx, env) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = rgb(env.grade);
    ctx.fillRect(0, 0, cache.width, cache.height);
    ctx.restore();
  }

  function foreground(ctx, env, distance, time) {
    const { width: w, ground } = cache;
    scroll(ctx, cache.front, distance * 1.45, w);
    if (!reducedMotion && !lite) {
      // Pollen by day, fireflies at dusk.
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const color = env.night > .5 ? [220, 255, 140] : [255, 232, 170];
      for (let i = 0; i < 30; i++) {
        const x = (((i * 173.7 - distance * (.16 + (i % 5) * .05) - time * 9) % (w + 40)) + w + 40) % (w + 40) - 20;
        const y = ground * (.34 + ((i * 37) % 64) / 100) + Math.sin(time * 1.1 + i) * 9;
        const pulse = env.night > .5 ? Math.max(0, Math.sin(time * 2.2 + i * 1.7)) : .55;
        const r = 1 + (i % 3) * .55;
        ellipse(ctx, x, y, r * 3.2, r * 3.2, 0, rgb(color, .10 * pulse));
        ellipse(ctx, x, y, r, r, 0, rgb(color, .75 * pulse));
      }
      ctx.restore();
    }
    ctx.drawImage(cache.vignette, 0, 0, w, cache.height);
  }

  window.BloomArt = Object.freeze({ setLite: (value) => { lite = Boolean(value); }, build, mixEnv, background, obstacle, shadow, grade, foreground });
})();
