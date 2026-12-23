/*
 * BloomWish flowers: one drawing per flower, used everywhere (builder, cover,
 * greeting page and game). Load before wish-maker.js and game.js.
 */
(() => {
  'use strict';

  const GOLDEN = 2.39996;
  const turn = (n, make, offset = 0) => Array.from({ length: n }, (_, i) => make(offset + (360 / n) * i, i)).join('');
  const rot = (a, body) => `<g transform="rotate(${a} 100 100)">${body}</g>`;
  const num = (v) => Math.round(v * 10) / 10;

  function radial(id, stops, r = 96) {
    return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="100" cy="100" r="${r}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
  }
  function linear(id, from, to) {
    return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient>`;
  }
  const seeds = (n, radius, size, color) => Array.from({ length: n }, (_, i) => {
    const r = radius * Math.sqrt((i + .5) / n), a = i * GOLDEN;
    return `<circle cx="${num(100 + Math.cos(a) * r)}" cy="${num(100 + Math.sin(a) * r)}" r="${size}" fill="${color}"/>`;
  }).join('');

  // Each entry returns { defs, body }. "p" keeps gradient ids unique on the page.
  const DRAW = {
    sunflower(p) {
      const petal = (len, wide, fill) => `<path d="M100 66 C${100 + wide} ${num(100 - len * .5)} ${100 + wide * .7} ${num(100 - len * .82)} 100 ${100 - len} C${100 - wide * .7} ${num(100 - len * .82)} ${100 - wide} ${num(100 - len * .5)} 100 66Z" fill="${fill}" stroke="#d98a14" stroke-width="1"/>`;
      return {
        defs: radial(`${p}a`, [[.4, '#d97f0c'], [1, '#f7b51c']]) + radial(`${p}b`, [[.4, '#f2a814'], [1, '#ffe25a']]) + radial(`${p}c`, [[0, '#8a5524'], [1, '#3b220e']], 44),
        body: turn(18, (a) => rot(a, petal(97, 15, `url(#${p}a)`)))
          + turn(18, (a) => rot(a, petal(83, 14, `url(#${p}b)`)), 10)
          + `<circle cx="100" cy="100" r="43" fill="url(#${p}c)" stroke="#8d5a1c" stroke-width="3"/>`
          + seeds(90, 38, 1.9, '#c58a3e')
      };
    },

    rose(p) {
      const outer = 'M100 108 C34 92 30 16 100 12 C170 16 166 92 100 108Z';
      const curl = (d, w) => `<path d="${d}" fill="none" stroke="#8f2f50" stroke-width="${w + 3}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#f6b7c8" stroke-width="${w}" stroke-linecap="round"/>`;
      return {
        defs: radial(`${p}a`, [[.2, '#a8385c'], [1, '#e8849f']]) + radial(`${p}b`, [[0, '#9c2f55'], [1, '#f09bb2']], 76) + radial(`${p}c`, [[0, '#8d274b'], [1, '#d5607f']], 44),
        body: turn(5, (a) => rot(a, `<path d="${outer}" fill="url(#${p}a)" stroke="#8f2f50" stroke-width="2"/>`))
          + turn(5, (a) => rot(a, `<g transform="translate(100 100) scale(.74) translate(-100 -100)"><path d="${outer}" fill="url(#${p}b)" stroke="#ffd3de" stroke-width="3"/></g>`), 36)
          + `<circle cx="100" cy="100" r="40" fill="url(#${p}c)"/>`
          + curl('M68 100 C66 66 122 58 134 92', 6) + curl('M134 108 C128 140 80 142 68 114', 6)
          + curl('M82 96 C86 76 120 78 119 104', 5) + curl('M113 112 C106 124 86 120 85 103', 5)
          + curl('M96 101 C97 90 112 92 108 103', 4)
      };
    },

    tulip(p, stem) {
      const head = `<path d="M100 22 C130 50 144 92 132 138 L68 138 C56 92 70 50 100 22Z" fill="url(#${p}b)"/>`
        + `<path d="M44 46 C80 58 112 96 108 168 C62 176 30 132 44 46Z" fill="url(#${p}a)" stroke="#b04a3c" stroke-width="2"/>`
        + `<path d="M156 46 C120 58 88 96 92 168 C138 176 170 132 156 46Z" fill="url(#${p}a)" stroke="#b04a3c" stroke-width="2"/>`
        + `<path d="M62 78 C58 104 64 132 80 150" fill="none" stroke="#ffd9c9" stroke-width="5" stroke-linecap="round" opacity=".75"/>`;
      return {
        defs: linear(`${p}a`, '#ffb59a', '#d5503f') + linear(`${p}b`, '#e8745c', '#a93a30') + linear(`${p}l`, '#7fb45a', '#3f7a3a'),
        body: stem
          ? `<path d="M100 120 L100 198" stroke="#4f8a3e" stroke-width="9" stroke-linecap="round"/>`
            + `<path d="M98 196 C60 190 40 150 34 100 C66 122 92 152 98 196Z" fill="url(#${p}l)"/>`
            + `<path d="M102 196 C140 190 160 150 166 100 C134 122 108 152 102 196Z" fill="url(#${p}l)"/>`
            + `<g transform="translate(100 4) scale(.78) translate(-100 -4)">${head}</g>`
          : `<g transform="translate(100 100) scale(1.12) translate(-100 -103)">${head}</g>`
      };
    },

    lily(p) {
      const tepal = 'M100 100 C66 84 72 44 100 2 C128 44 134 84 100 100Z';
      return {
        defs: radial(`${p}a`, [[0, '#f0c65c'], [.32, '#fff4cf'], [1, '#ffffff']]) + radial(`${p}b`, [[0, '#e8b84a'], [.34, '#f8e6b4'], [1, '#fffaea']]),
        body: turn(3, (a) => rot(a, `<path d="${tepal}" fill="url(#${p}b)" stroke="#bfa064" stroke-width="2"/><path d="M100 92 C96 66 97 40 100 14" fill="none" stroke="#c9ab6c" stroke-width="2"/>`), 60)
          + turn(3, (a) => rot(a, `<path d="${tepal}" fill="url(#${p}a)" stroke="#bfa064" stroke-width="2"/><path d="M100 92 C104 66 103 40 100 14" fill="none" stroke="#d8bd7c" stroke-width="2"/>`))
          + turn(6, (a) => rot(a, '<circle cx="94" cy="70" r="2.4" fill="#a8632a"/><circle cx="106" cy="62" r="2" fill="#a8632a"/><circle cx="100" cy="76" r="1.8" fill="#a8632a"/>'))
          + turn(6, (a, i) => rot(a, `<path d="M100 100 Q${i % 2 ? 108 : 92} 76 100 46" fill="none" stroke="#8d9a4a" stroke-width="2.6"/><ellipse cx="100" cy="45" rx="7.5" ry="3.8" fill="#8a3f1d"/>`), 28)
          + '<circle cx="100" cy="100" r="9" fill="#b9bf62"/>'
      };
    },

    lavender(p, stem, solo) {
      const bud = (x, y, a, s, fill) => `<ellipse cx="${num(x)}" cy="${num(y)}" rx="${num(6.6 * s)}" ry="${num(11 * s)}" transform="rotate(${a} ${num(x)} ${num(y)})" fill="${fill}" stroke="#5b4592" stroke-width="1"/>`;
      const spike = (x, top, rows, scale) => {
        let out = `<path d="M${x} ${top + 8} L${x} ${top + rows * 13 * scale + 26}" stroke="#6c8a4f" stroke-width="${num(4.5 * scale)}" stroke-linecap="round"/>`;
        for (let i = 0; i < rows; i++) {
          const y = top + 12 + i * 13 * scale, spread = (5 + Math.min(i, rows - i + 1) * 2.4) * scale, s = scale * (.66 + Math.min(i, 4) * .1);
          const tone = i % 2 ? `url(#${p}a)` : `url(#${p}b)`;
          out += bud(x - spread, y + 3, -34, s, tone) + bud(x + spread, y + 3, 34, s, tone) + bud(x, y - 3, 0, s * .94, `url(#${p}a)`);
        }
        return out;
      };
      const defs = linear(`${p}a`, '#d9caff', '#8a6cc4') + linear(`${p}b`, '#bda6ee', '#6e54a6');
      if (solo) return { defs, body: spike(100, 4, 12, 1.14) };
      const sides = `<g transform="rotate(-21 70 180)">${spike(58, 46, 7, .84)}</g><g transform="rotate(21 130 180)">${spike(142, 46, 7, .84)}</g>`;
      return {
        defs,
        body: (stem ? '<path d="M100 130 L100 198 M64 140 Q80 176 100 196 M136 140 Q120 176 100 196" fill="none" stroke="#6c8a4f" stroke-width="4" stroke-linecap="round"/><path d="M98 196 C74 188 58 168 50 148 C74 158 90 172 98 196Z M102 196 C126 188 142 168 150 148 C126 158 110 172 102 196Z" fill="#86a872"/>' : '')
          + (stem ? `<g transform="translate(100 0) scale(.92) translate(-100 0)">${sides}${spike(100, 2, 10, 1)}</g>` : sides + spike(100, 6, 11, 1.12))
      };
    },

    daisy(p) {
      const petal = 'M97 100 C91 72 90 24 95 9 Q100 1 105 9 C110 24 109 72 103 100Z';
      return {
        defs: radial(`${p}a`, [[.2, '#d9d6c2'], [.6, '#ffffff'], [1, '#ffffff']]) + radial(`${p}c`, [[0, '#ffe45c'], [1, '#e79a13']], 32),
        body: turn(21, (a) => rot(a, `<path d="${petal}" fill="url(#${p}a)" stroke="#a9a389" stroke-width="1.2"/>`))
          + `<circle cx="100" cy="100" r="28" fill="url(#${p}c)" stroke="#c98712" stroke-width="2"/>`
          + seeds(48, 24, 1.8, '#c47f0e')
      };
    },

    cherry(p) {
      const petal = 'M100 100 C52 92 24 48 58 22 C76 8 92 14 100 32 C108 14 124 8 142 22 C176 48 148 92 100 100Z';
      return {
        defs: radial(`${p}a`, [[0, '#d9567f'], [.34, '#f4a9c2'], [.78, '#ffdbe8'], [1, '#fff5f8']]),
        body: turn(5, (a) => rot(a, `<path d="${petal}" fill="url(#${p}a)" stroke="#d47c9b" stroke-width="2"/><path d="M100 92 L100 52" stroke="#e58aa8" stroke-width="1.6" opacity=".7"/>`))
          + turn(15, (a, i) => rot(a, `<path d="M100 100 L100 ${i % 2 ? 66 : 56}" stroke="#b8456b" stroke-width="1.6"/><circle cx="100" cy="${i % 2 ? 65 : 55}" r="3.4" fill="#f7c64a" stroke="#b9822a" stroke-width=".8"/>`), 12)
          + '<circle cx="100" cy="100" r="11" fill="#b8456b"/><circle cx="100" cy="100" r="4" fill="#f3d27a"/>'
      };
    },

    hydrangea(p) {
      const tones = ['#a9c9ed', '#8fb2e8', '#c6dbf7', '#aab4ee', '#98c2ea'];
      const petal = (x, y, a, s, fill) => `<path d="M0 0 C${-s * .95} ${-s * .25} ${-s * .75} ${-s * 1.15} 0 ${-s * 1.08} C${s * .75} ${-s * 1.15} ${s * .95} ${-s * .25} 0 0Z" transform="translate(${num(x)} ${num(y)}) rotate(${a})" fill="${fill}" stroke="#5679b0" stroke-width="1.1"/>`;
      let florets = '';
      for (let i = 30; i >= 0; i--) {
        const r = 72 * Math.sqrt((i + .4) / 31), a = i * GOLDEN;
        const x = 100 + Math.cos(a) * r, y = 98 + Math.sin(a) * r * .94;
        const spin = (i * 37) % 90;
        for (let k = 0; k < 4; k++) florets += petal(x, y, spin + k * 90, 17, tones[i % tones.length]);
        florets += `<circle cx="${num(x)}" cy="${num(y)}" r="3" fill="#f4f8ff" stroke="#5679b0"/>`;
      }
      const leaf = (a) => rot(a, '<path d="M100 120 C60 140 62 186 100 200 C138 186 140 140 100 120Z" fill="#5f8f55"/><path d="M100 128 L100 192" stroke="#b5d49a" stroke-width="2"/>');
      return { defs: '', body: leaf(48) + leaf(-48) + florets };
    }
  };

  // Where the game draws the character's face, in the 200×200 drawing.
  const FACES = {
    sunflower: { x: 100, y: 100, r: 46, disc: null },
    rose: { x: 100, y: 102, r: 40, disc: '#ffe4ec' },
    tulip: { x: 100, y: 112, r: 40, disc: '#ffe6dc' },
    lily: { x: 100, y: 100, r: 38, disc: '#fff6d8' },
    lavender: { x: 100, y: 108, r: 31, disc: '#f4efff' },
    daisy: { x: 100, y: 100, r: 42, disc: '#ffd443' },
    cherry: { x: 100, y: 100, r: 38, disc: '#ffeef4' },
    hydrangea: { x: 100, y: 100, r: 40, disc: '#f1f7ff' }
  };
  const has = (key) => Object.prototype.hasOwnProperty.call(DRAW, key);
  let serial = 0;

  function svg(key, options = {}) {
    const id = has(key) ? key : 'sunflower';
    serial += 1;
    const { defs, body } = DRAW[id](`fl${serial}`, options.stem !== false, options.solo);
    const label = options.label ? `role="img" aria-label="${options.label}"` : 'aria-hidden="true" focusable="false"';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" ${options.size ? `width="${options.size}" height="${options.size}"` : ''} ${label}><defs>${defs}</defs>${body}</svg>`;
  }

  // Bitmap copies of the flower heads for the game and the garden.
  const bitmaps = {};
  const listeners = [];
  function raster(key, size = 256, solo = false) {
    const id = has(key) ? key : 'sunflower';
    const slot = `${id}:${size}:${solo}`;
    if (slot in bitmaps) return bitmaps[slot];
    bitmaps[slot] = null;
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      canvas.getContext('2d').drawImage(image, 0, 0, size, size);
      bitmaps[slot] = canvas;
      listeners.forEach((listener) => listener(id, size));
    };
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg(id, { stem: false, size, solo }))}`;
    return null;
  }

  window.BloomFlowers = Object.freeze({
    keys: Object.freeze(Object.keys(DRAW)),
    svg,
    raster,
    face: (key) => FACES[has(key) ? key : 'sunflower'],
    onReady: (listener) => listeners.push(listener)
  });
})();
