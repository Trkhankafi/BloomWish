/*
 * BloomWish butterfly flight: the picture.
 *
 * A small WebGL painter. It draws the meadow in layers (far ones pass slowly and are out of
 * focus, as in a photo taken from close up), the light of the day, the butterfly and whatever
 * is in its way, and then finishes every frame like a photo: glow, sun rays, darker corners.
 * The rules of the game are in flight.js. Sizes of the pictures are in pictures.js.
 *
 *   const view = BloomFlightView.create(canvas);       // null when WebGL is missing
 *   await view.load({ flower: 'rose', kind: 'monarch' });
 *   view.draw(world);
 *
 * Everything is measured in units: the flying space is 1000 units high.
 */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const VERSION = 'v=5';
  const { flowers: FLOWERS, wings: WINGS, flight: ART } = window.BloomPictures;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (lo, hi, v) => { const t = clamp((v - lo) / (hi - lo), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
  const mixed = (a, b, t) => a.map((v, k) => mix(v, b[k], t));
  const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

  // ---------- The light of the day ----------
  // light and shade colour the bright and dark parts of every picture; rim is the light on the
  // edges that face the sun. sun: where it stands (share of width, height), and how large.

  const DAY = [
    {
      name: 'Morning',
      top: '#4d97d3', mid: '#9dcbea', low: '#f6efd9', sunlight: '#fff1cf', sun: [.15, .16, .028], glow: .52,
      light: [1.05, 1.0, .92], shade: [.80, .92, 1.06], haze: '#dfeae0', rim: [1, .95, .80, .30], cloud: [.50, .46, .38, .95], air: [.66, .74, .83, 0],
      vivid: 1.06, stars: 0, moon: 0, rays: .10, bloom: .26, dust: .8, sparks: 0, night: 0, floor: 0.9
    },
    {
      name: 'Golden hour',
      top: '#54779f', mid: '#dfa269', low: '#ffbd62', sunlight: '#ffc061', sun: [.20, .36, .032], glow: .46,
      light: [1.17, .90, .64], shade: [.72, .56, .58], haze: '#f8bf7e', rim: [1.0, .72, .32, 1.15], cloud: [.80, .52, .26, .94], air: [.60, .50, .50, .5],
      vivid: 1.12, stars: 0, moon: 0, rays: .30, bloom: .30, dust: 1, sparks: 0, night: 0, floor: 0.8
    },
    {
      name: 'Dusk',
      top: '#2b2c66', mid: '#8a4f8c', low: '#ff9468', sunlight: '#ff7f52', sun: [.24, .545, .036], glow: .50,
      light: [.94, .60, .60], shade: [.36, .32, .56], haze: '#c5788a', rim: [1.0, .52, .42, .85], cloud: [1.0, .42, .30, .92], air: [.36, .26, .46, 1],
      vivid: 1.02, stars: .25, moon: 0, rays: .26, bloom: .34, dust: .4, sparks: .5, night: .35, floor: .80
    },
    {
      name: 'Night',
      top: '#060b20', mid: '#101d47', low: '#2d437c', sunlight: '#8fb0ff', sun: [.78, .19, .0], glow: .28,
      light: [.42, .54, .90], shade: [.10, .15, .34], haze: '#21345f', rim: [.55, .72, 1.0, .80], cloud: [.17, .24, .42, .82], air: [.075, .115, .25, .5],
      vivid: .82, stars: 1, moon: 1, rays: .10, bloom: .52, dust: 0, sparks: 1, night: 1, floor: .50
    },
    {
      name: 'Dawn',
      top: '#3d5a99', mid: '#dd9fa2', low: '#ffdcae', sunlight: '#ffd2a0', sun: [.19, .46, .032], glow: .50,
      light: [1.06, .84, .80], shade: [.52, .52, .76], haze: '#f0c4b4', rim: [1.0, .78, .62, .75], cloud: [.82, .50, .36, .92], air: [.58, .52, .66, .8],
      vivid: 1.02, stars: .12, moon: .15, rays: .24, bloom: .30, dust: .6, sparks: .15, night: .15, floor: 0.8
    }
  ].map((d) => ({ ...d, top: rgb(d.top), mid: rgb(d.mid), low: rgb(d.low), haze: rgb(d.haze), sunlight: rgb(d.sunlight) }));

  // Any moment between two of them.
  function lightAt(day) {
    const n = DAY.length, i = Math.floor(day) % n, a = DAY[i], b = DAY[(i + 1) % n], t = day - Math.floor(day), out = {};
    for (const key of Object.keys(a)) {
      if (key === 'name') continue;
      out[key] = Array.isArray(a[key]) ? a[key].map((v, k) => mix(v, b[key][k], t)) : mix(a[key], b[key], t);
    }
    return out;
  }

  // ---------- Shaders ----------

  const HEAD = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
  `;
  const NOISE = `
    float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
    }
  `;

  // Pictures: uv.z blurs. fx: haze, own glow, light on the edge (minus = mirrored), added light.
  const SPRITE_V = `
    attribute vec2 a_pos; attribute vec3 a_uv; attribute vec4 a_tint; attribute vec4 a_fx;
    uniform vec4 u_view;
    varying vec3 v_uv; varying vec4 v_tint; varying vec4 v_fx;
    void main() { v_uv = a_uv; v_tint = a_tint; v_fx = a_fx; gl_Position = vec4(a_pos * u_view.xy + u_view.zw, 0., 1.); }
  `;
  const SPRITE_F = `${HEAD}
    varying vec3 v_uv; varying vec4 v_tint; varying vec4 v_fx;
    uniform sampler2D u_tex; uniform vec3 u_light, u_shade, u_haze, u_rim; uniform vec2 u_edge; uniform float u_vivid;
    void main() {
      vec4 c = texture2D(u_tex, v_uv.xy, v_uv.z);
      vec3 own = c.rgb / max(c.a, .004);
      float l = dot(own, vec3(.30, .59, .11));
      vec3 lit = mix(vec3(l), own, u_vivid) * mix(u_shade, u_light, smoothstep(.03, .72, l));
      vec2 away = vec2(u_edge.x * sign(v_fx.z), u_edge.y);
      float open = clamp(c.a - texture2D(u_tex, v_uv.xy + away, 1.2).a, 0., 1.);
      lit += u_rim * open * abs(v_fx.z) * (.30 + own * .95);
      lit = mix(lit, own, v_fx.y);
      lit = mix(lit * v_tint.rgb, u_haze, v_fx.x);
      gl_FragColor = vec4(lit * c.a, c.a * (1. - v_fx.w)) * v_tint.a;
    }
  `;
  // Light only, straight into the buffer of trails: colour, and heat in the fourth channel.
  const STAMP_F = `${HEAD}
    varying vec3 v_uv; varying vec4 v_tint; varying vec4 v_fx;
    uniform sampler2D u_tex;
    void main() { vec4 c = texture2D(u_tex, v_uv.xy, v_uv.z); gl_FragColor = vec4(c.rgb * v_tint.rgb, c.a * v_tint.a); }
  `;
  // Round, clear things: nectar shows the meadow upside down, as real drops do; a bubble shines like soap.
  const LENS_F = `${HEAD}
    varying vec3 v_uv; varying vec4 v_tint; varying vec4 v_fx;
    uniform sampler2D u_tex; uniform float u_aspect, u_time; uniform vec3 u_light, u_sunlight; uniform vec2 u_sun;
    void main() {
      vec2 p = v_uv.xy; float d = length(p);
      if (d > 1.) discard;
      vec3 n = vec3(p, sqrt(1. - d * d));
      float soft = 1. - smoothstep(1. - v_fx.x, 1., d);
      vec2 sun = normalize(u_sun + vec2(.001));
      vec3 c; float a;
      if (v_uv.z < .5) {
        vec2 uv = v_tint.xy - p * v_tint.z * vec2(1. / u_aspect, 1.) * (2.2 + 2.6 * (1. - n.z));
        vec3 back = texture2D(u_tex, clamp(uv, .002, .998)).rgb;
        vec3 honey = mix(vec3(1., .56, .08), vec3(1., .80, .30), n.z * .5);
        c = (back * .95 + .10) * honey * 1.18;
        float gather = pow(clamp(dot(normalize(vec3(-sun, .55)), n), 0., 1.), 5.);
        c += vec3(1., .74, .26) * gather * (.35 + .75 * dot(u_sunlight, vec3(.33))) ;
        c *= 1. - .52 * pow(d, 5.);
        c += vec3(1., .97, .88) * smoothstep(.945, .985, dot(n, normalize(vec3(sun * .78, .74))));
        c = mix(c, c * (.55 + .45 * u_light), .55);
        a = soft;
      } else {
        float f = pow(1. - n.z, 1.7);
        vec3 film = .52 + .48 * cos(6.283 * (vec3(0., .33, .67) + d * d * 1.7 + p.y * .55 + .10 * sin(p.x * 4. + u_time * 1.3) + u_time * .07));
        c = mix(vec3(1.), film * 1.25, .78) * (.45 + .55 * u_light);
        a = (f * .86 + .07) * soft;
        float shine = smoothstep(.955, .99, dot(n, normalize(vec3(sun * .86, .52)))) + .55 * smoothstep(.975, .995, dot(n, normalize(vec3(-sun * .82, .56))));
        c = mix(c, vec3(1.), shine); a = max(a, shine * .92 * soft);
      }
      a *= v_tint.a;
      gl_FragColor = vec4(c * a, a);
    }
  `;

  const FULL_V = `
    attribute vec2 a_pos; varying vec2 v_p;
    void main() { v_p = a_pos * .5 + .5; gl_Position = vec4(a_pos, 0., 1.); }
  `;
  const SKY_F = `${HEAD}${NOISE}
    varying vec2 v_p; uniform vec3 u_top, u_mid, u_low, u_sunlight, u_sun; uniform float u_horizon, u_aspect, u_glow;
    void main() {
      vec2 p = vec2(v_p.x, 1. - v_p.y);
      float t = p.y / u_horizon;
      vec3 c = mix(u_top, u_mid, smoothstep(-.10, .70, t));
      c = mix(c, u_low, smoothstep(.42, 1.04, t));
      float r = length((p - u_sun.xy) * vec2(u_aspect, 1.));
      float wide = length((p - u_sun.xy) * vec2(max(u_aspect, 1.15), 1.));       // an upright screen is narrow: keep the glow small
      c += (vec3(1.02) - c) * u_sunlight * u_glow * (.62 * exp(-wide * wide * 11.) + .34 * exp(-wide * 2.8));
      float disc = step(.001, u_sun.z), k = r / max(u_sun.z, .001);
      c = mix(c, vec3(1., .985, .94), disc * min(1., 1.15 * exp(-pow(max(k - .55, 0.), 1.25) * 1.05)));
      gl_FragColor = vec4(c + (hash(gl_FragCoord.xy) - .5) / 160., 1.);
    }
  `;
  // Real clouds (tools/pictures/panorama.c). The picture holds light, not colour: red for a high sun,
  // green for the open sky, blue for a low sun. So the same clouds can stand in the morning and at dusk.
  const CLOUDS_F = `${HEAD}
    varying vec2 v_p; uniform sampler2D u_tex; uniform vec4 u_place, u_cloud, u_air; uniform vec3 u_sunlight, u_haze, u_sun; uniform float u_aspect;
    void main() {
      float up = (u_place.z - (1. - v_p.y)) * u_place.w;                        // height above the horizon, in units
      if (up < 0. || up > 900.) discard;
      vec2 at = vec2(v_p.x * u_place.y + u_place.x, 1. - up / 900.), d = vec2(.00062, .0026);
      vec4 c = (texture2D(u_tex, at + d) + texture2D(u_tex, at - d) + texture2D(u_tex, at + vec2(d.x, -d.y)) + texture2D(u_tex, at - vec2(d.x, -d.y))) * .25;
      float a = c.a; vec3 own = c.rgb / max(a, .004);
      vec3 lit = u_air.rgb * (.46 + .54 * own.g) + u_cloud.rgb * mix(own.r, own.b, u_air.a);
      float near = exp(-length((vec2(v_p.x, 1. - v_p.y) - u_sun.xy) * vec2(max(u_aspect, 1.15), 1.)) * 4.2);
      lit += u_sunlight * near * (.20 + .75 * (1. - a));                        // thin parts shine near the sun
      lit = mix(lit, u_haze, clamp((1000000. / max(up, 1.) - 3400.) / 13000., 0., .88));
      float open = 1. - smoothstep(.02, .30, length((vec2(v_p.x, 1. - v_p.y) - u_sun.xy) * vec2(max(u_aspect, 1.15), 1.)));
      a *= u_cloud.a * smoothstep(0., 34., up) * (1. - smoothstep(780., 900., up)) * (1. - u_sun.z * open);        // clouds are thinner before the sun and the moon
      gl_FragColor = vec4(lit * a, a);
    }
  `;
  const COPY_F = `${HEAD}
    varying vec2 v_p; uniform sampler2D u_tex; uniform vec4 u_color;
    void main() { gl_FragColor = texture2D(u_tex, v_p) * u_color; }
  `;
  // A picture out of focus: many samples on a disc, bright spots stay bright.
  const DEFOCUS_F = `${HEAD}
    varying vec2 v_p; uniform sampler2D u_tex; uniform vec2 u_size; uniform vec4 u_place;
    void main() {
      vec4 sum = vec4(0.); float all = 0.;
      for (int i = 0; i < 56; i++) {
        float k = float(i), r = sqrt((k + .5) / 56.), a = k * 2.39996;
        vec2 uv = (v_p + vec2(cos(a), sin(a)) * r * u_size) * u_place.xy + u_place.zw;
        vec4 c = (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) ? vec4(0.) : texture2D(u_tex, uv, 1.);
        vec3 o = c.rgb / max(c.a, .004); o = o * o;
        float w = 1. + 1.4 * smoothstep(.35, .9, dot(o, vec3(.33)));
        sum += vec4(o * c.a, c.a) * w; all += w;
      }
      float a = sum.a / all;
      gl_FragColor = vec4(sqrt(sum.rgb / max(sum.a, .004)) * a, a);
    }
  `;
  // Trails of light drift back with the air. Heat (the fourth channel) rises and flickers.
  const DRIFT_F = `${HEAD}${NOISE}
    varying vec2 v_p; uniform sampler2D u_tex; uniform vec2 u_shift; uniform float u_keep, u_cool, u_time, u_rise, u_aspect;
    void main() {
      vec2 p = v_p + u_shift, q = v_p * vec2(u_aspect, 1.);
      vec2 wave = vec2(noise(q * 7. + vec2(u_time * .5, u_time * .9)) - .5, noise(q * 7. + vec2(9., -u_time * .7)) - .5);
      vec4 c = texture2D(u_tex, p + wave * .0006);
      vec2 lick = vec2(noise(q * 26. + vec2(0., -u_time * 5.)) - .5, 0.);
      float heat = texture2D(u_tex, p - vec2(0., u_rise) + lick * .011).a;
      float edge = step(0., p.x) * step(p.x, 1.);
      gl_FragColor = vec4(max(c.rgb * u_keep - .0022, 0.), max(heat * u_cool - .006 - .020 * noise(q * 18. + vec2(3., -u_time * 6.)), 0.)) * edge;
    }
  `;
  const FIRE_F = `${HEAD}
    varying vec2 v_p; uniform sampler2D u_tex;
    void main() {
      vec4 c = texture2D(u_tex, v_p); float h = c.a;
      vec3 fire = vec3(.01, .07, .72) * smoothstep(.03, .34, h) + vec3(.06, .36, .58) * smoothstep(.20, .62, h) + vec3(.72, .62, .30) * smoothstep(.58, 1., h);
      gl_FragColor = vec4(c.rgb + fire, 0.);
    }
  `;
  const BRIGHT_F = `${HEAD}
    varying vec2 v_p; uniform sampler2D u_tex; uniform float u_floor; uniform vec2 u_texel;
    void main() {
      vec3 c = (texture2D(u_tex, v_p + u_texel * vec2(-1., -1.)).rgb + texture2D(u_tex, v_p + u_texel * vec2(1., -1.)).rgb + texture2D(u_tex, v_p + u_texel * vec2(-1., 1.)).rgb + texture2D(u_tex, v_p + u_texel * vec2(1., 1.)).rgb) * .25;
      float l = max(c.r, max(c.g, c.b));
      gl_FragColor = vec4(c * smoothstep(u_floor, u_floor + .34, l), 1.);
    }
  `;
  const BLUR_F = `${HEAD}
    varying vec2 v_p; uniform sampler2D u_tex; uniform vec2 u_dir;
    void main() {
      vec3 c = texture2D(u_tex, v_p).rgb * .2270270;
      c += (texture2D(u_tex, v_p + u_dir * 1.3846).rgb + texture2D(u_tex, v_p - u_dir * 1.3846).rgb) * .3162162;
      c += (texture2D(u_tex, v_p + u_dir * 3.2308).rgb + texture2D(u_tex, v_p - u_dir * 3.2308).rgb) * .0702703;
      gl_FragColor = vec4(c, 1.);
    }
  `;
  const RAYS_F = `${HEAD}${NOISE}
    varying vec2 v_p; uniform sampler2D u_tex; uniform vec2 u_sun; uniform float u_aspect;
    void main() {
      vec2 d = (u_sun - v_p) * .82 / 22., p = v_p + d * hash(gl_FragCoord.xy); vec3 s = vec3(0.); float w = 1.;
      for (int i = 0; i < 22; i++) { p += d; s += texture2D(u_tex, p).rgb * w; w *= .945; }
      float near = 1. - smoothstep(.1, 1.15, length((v_p - u_sun) * vec2(u_aspect, 1.)));
      gl_FragColor = vec4(s / 12. * near, 1.);
    }
  `;
  const FINISH_F = `${HEAD}${NOISE}
    varying vec2 v_p; uniform sampler2D u_tex, u_glow, u_rays;
    uniform vec3 u_sunlight; uniform float u_bloom, u_ray, u_time, u_hurt, u_flash, u_aspect, u_night;
    void main() {
      vec3 c = texture2D(u_tex, v_p).rgb;
      c += texture2D(u_glow, v_p).rgb * u_bloom;
      c += texture2D(u_rays, v_p).rgb * u_sunlight * u_ray;
      c = mix(c, c * c * (3. - 2. * min(c, vec3(1.))), .22);
      vec2 q = (v_p - .5) * vec2(mix(1., u_aspect, .35), 1.);
      float corner = smoothstep(.30, 1.02, length(q) * 1.25);
      c *= 1. - corner * mix(.34, .55, u_night);
      c = mix(c, c * vec3(1.0, .30, .26) + vec3(.20, .0, .0) * corner, u_hurt * (.08 + .62 * corner));
      c += u_flash * vec3(.9, .95, 1.);
      c += (hash(gl_FragCoord.xy + fract(u_time) * 61.) - .5) * .012;
      gl_FragColor = vec4(c, 1.);
    }
  `;

  // ---------- The painter ----------

  const FLOATS = 13;              // position 2, uv 3, tint 4, fx 4
  const MAX = 6000;               // corners in one go
  const WHITE = [1, 1, 1, 1];
  const PLAIN = [0, 0, 0, 0];

  const picture = (src) => new Promise((done) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => (image.decode ? image.decode().then(() => done(image), () => done(image)) : done(image));
    image.onerror = () => done(null);
    image.src = `./img/${src}.webp?${VERSION}`;
  });
  // The colour of a field from far away.
  const average = (image) => {
    const g = sheet(1, 1).getContext('2d');
    g.drawImage(image, 0, image.height * .2, image.width, image.height * .3, 0, 0, 1, 1);
    const [r, green, b] = g.getImageData(0, 0, 1, 1).data;
    const grey = (r + green + b) / 3;
    return [...[r, green, b].map((v) => clamp((grey + (v - grey) * 1.12) / 255, 0, 1)), 1];
  };
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

  class View {
    constructor(canvas, gl) {
      Object.assign(this, { canvas, gl, w: 0, h: 0, wide: 1600, tall: 1000, unit: 1, top: 0, quality: 1, plain: false, art: {}, flower: '', kinds: {}, camY: 0, bends: new Map(), hold: 0, drift: 0, slow: 0 });
      this.v2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
      this.data = new Float32Array(MAX * FLOATS);
      this.count = 0; this.now = null;
      this.build();
    }

    // Everything that lives on the graphics card. Runs again if the card forgets (phones do that).
    build() {
      const gl = this.gl;
      const compile = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); return s; };
      const program = (v, f) => {
        const p = gl.createProgram();
        gl.attachShader(p, compile(gl.VERTEX_SHADER, v)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, f));
        ['a_pos', 'a_uv', 'a_tint', 'a_fx'].forEach((name, i) => gl.bindAttribLocation(p, i, name));
        gl.linkProgram(p);
        const u = {};
        const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
        for (let i = 0; i < n; i += 1) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
        return { p, u };
      };
      this.programs = {
        sprite: program(SPRITE_V, SPRITE_F), stamp: program(SPRITE_V, STAMP_F), lens: program(SPRITE_V, LENS_F),
        sky: program(FULL_V, SKY_F), clouds: program(FULL_V, CLOUDS_F), copy: program(FULL_V, COPY_F), defocus: program(FULL_V, DEFOCUS_F), drift: program(FULL_V, DRIFT_F), fire: program(FULL_V, FIRE_F),
        bright: program(FULL_V, BRIGHT_F), blur: program(FULL_V, BLUR_F), rays: program(FULL_V, RAYS_F), finish: program(FULL_V, FINISH_F)
      };
      this.vertices = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vertices); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
      const order = new Uint16Array(MAX / 4 * 6);
      for (let i = 0, q = 0; i < order.length; i += 6, q += 4) order.set([q, q + 1, q + 2, q + 2, q + 1, q + 3], i);
      this.corners = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.corners); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
      this.whole = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.whole); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      this.targets = null; this.mode = ''; this.art = {}; this.flower = ''; this.kinds = {};
      this.dot = this.texture(this.bits());
    }

    // ---- Textures and targets ----
    texture(source, repeat = false) {
      const { gl } = this;
      let from = source;
      const w = source.width, h = source.height;
      if (!this.v2 && ((w & (w - 1)) || (h & (h - 1)))) { // old WebGL wants sizes of 2, 4, 8 ...
        from = sheet(2 ** Math.round(Math.log2(w)), 2 ** Math.round(Math.log2(h)));
        from.getContext('2d').drawImage(source, 0, 0, from.width, from.height);
      }
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, from);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return { t, w, h, pad: 0 };
    }

    target(w, h) {
      const { gl } = this;
      w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
      const t = gl.createTexture(), f = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return { t, f, w, h };
    }

    drop(target) { if (target) { this.gl.deleteTexture(target.t); if (target.f) this.gl.deleteFramebuffer(target.f); } }

    // The same picture out of focus and small. blur: radius as a share of the picture's width.
    defocus(texture, width, blur) {
      const { gl } = this;
      const pad = blur * 1.15, w = Math.round(width * (1 + pad * 2)), high = texture.h / texture.w, h = Math.round(width * (high + pad * 2));
      const size = this.v2 ? [w, h] : [2 ** Math.round(Math.log2(w)), 2 ** Math.round(Math.log2(h))];
      const out = this.target(size[0], size[1]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, out.f); gl.viewport(0, 0, out.w, out.h);
      const { u } = this.use('defocus');
      gl.disable(gl.BLEND);
      gl.bindTexture(gl.TEXTURE_2D, texture.t);
      const kx = 1 + pad * 2, ky = 1 + pad * 2 / high;
      gl.uniform2f(u.u_size, blur / kx, blur / high / ky);
      gl.uniform4f(u.u_place, kx, ky, -pad, -pad / high);
      this.cover();
      gl.enable(gl.BLEND);
      gl.bindTexture(gl.TEXTURE_2D, out.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      return { t: out.t, f: out.f, w: texture.w, h: texture.h, pad, flip: true };
    }

    // Small things drawn once: soft light, petals, a spark, a speck.
    bits(petals = ['#ffe27a', '#ffc414', '#e08a00']) {
      const c = sheet(512, 256), g = c.getContext('2d');
      const light = (x, y, r, stops) => { const f = g.createRadialGradient(x, y, 0, x, y, r); for (const [at, a] of stops) f.addColorStop(at, `rgb(255 255 255 / ${a})`); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };
      light(64, 64, 63, [[0, 1], [.10, .80], [.30, .28], [.60, .06], [1, 0]]);                                  // light
      g.beginPath(); g.arc(192, 64, 54, 0, TAU); g.fillStyle = 'rgb(255 255 255 / .55)'; g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgb(255 255 255 / .55)'; g.stroke(); // a spot out of focus
      g.save(); g.translate(320, 64);                                                                          // sparkle
      for (const [a, l, w] of [[0, 60, 3.2], [Math.PI / 2, 60, 3.2], [Math.PI / 4, 26, 2.2], [-Math.PI / 4, 26, 2.2]]) {
        g.save(); g.rotate(a); const f = g.createLinearGradient(-l, 0, l, 0); f.addColorStop(0, 'rgb(255 255 255 / 0)'); f.addColorStop(.5, 'rgb(255 255 255 / 1)'); f.addColorStop(1, 'rgb(255 255 255 / 0)');
        g.fillStyle = f; g.beginPath(); g.ellipse(0, 0, l, w, 0, 0, TAU); g.fill(); g.restore();
      }
      g.restore(); light(320, 64, 22, [[0, 1], [.35, .7], [1, 0]]);
      light(448, 64, 40, [[0, 1], [.45, .9], [1, 0]]);                                                         // speck
      const [pale, mid, deep] = petals;
      for (let i = 0; i < 4; i += 1) {                                                                         // petals
        g.save(); g.translate(28 + i * 128, 144);
        g.beginPath(); g.moveTo(36, 94); g.bezierCurveTo(4, 74, -4, 26, 24, 6); g.quadraticCurveTo(36, 12, 46, 4); g.bezierCurveTo(78, 24, 68, 74, 36, 94); g.clip();
        const base = g.createLinearGradient(0, 96, 10 * i, 0); base.addColorStop(0, deep); base.addColorStop(.42, mid); base.addColorStop(1, i % 2 ? pale : mid);
        g.fillStyle = base; g.fillRect(0, 0, 72, 96);
        const side = g.createLinearGradient(0, 0, 72, 0); side.addColorStop(0, 'rgb(255 255 255 / .42)'); side.addColorStop(.45, 'rgb(255 255 255 / 0)'); side.addColorStop(1, 'rgb(30 0 20 / .26)');
        g.fillStyle = side; g.fillRect(0, 0, 72, 96);
        g.strokeStyle = 'rgb(60 0 20 / .10)'; g.lineWidth = 1.2;
        for (let k = -4; k <= 4; k += 1) { g.beginPath(); g.moveTo(36, 96); g.quadraticCurveTo(36 + k * 9, 50, 36 + k * 7, 2); g.stroke(); }
        g.restore();
      }
      return c;
    }

    // ---- Loading ----
    async load({ flower, kind }) {
      const life = this.programs;                       // changes if the graphics card forgets in between
      const wanted = [];
      const need = (key, src, repeat, after) => { if (!this.art[key]) wanted.push(picture(src).then((image) => { if (image && this.programs === life && !this.art[key]) { this.art[key] = this.texture(image, repeat); after?.(this.art[key]); } return image; })); };
      ['cane', 'branch', 'web'].forEach((name) => ART[name].forEach((_, i) => need(`${name}${i}`, `flight/${name}-${i + 1}`)));
      ['stalk', 'wasp', 'wasp-wing', 'body', 'puff', 'seed'].forEach((name) => need(name, `flight/${name}`));
      need('trees', 'flight/trees', true); need('trees-far', 'flight/trees-far', true);
      need('grass', 'grass', true, (t) => { this.art.grassNear = this.defocus(t, 512, .012); });
      need('clouds', 'flight/sky', true); need('moon', 'moon'); need('stars', 'stars'); need('neon', 'neon'); need('flame', 'flame');
      need(`wings-${kind}`, `flight/wings-${kind}`);
      const plants = this.flower === flower ? [] : [...FLOWERS[flower].map((_, i) => picture(`flowers/${flower}-${i + 1}`)), picture(`flowers/${flower}-field`)];
      const [images] = await Promise.all([Promise.all(plants), Promise.all(wanted)]);
      if (this.programs !== life) return this.load({ flower, kind });
      if (images.length && images.every(Boolean)) {
        const old = this.set;
        const sharp = images.slice(0, 3).map((image) => this.texture(image));
        this.set = {
          meta: FLOWERS[flower], sharp, field: this.texture(images[3], true), ground: average(images[3]),
          far: sharp.map((t) => this.defocus(t, 72, .050)), middle: sharp.map((t) => this.defocus(t, 128, .026)), close: sharp.map((t) => this.defocus(t, 220, .010)),
          front: sharp.map((t) => this.defocus(t, 128, .060))
        };
        if (old) [...old.sharp, old.field, ...old.far, ...old.middle, ...old.close, ...old.front].forEach((t) => this.drop(t));
        this.flower = flower; this.bends.clear();
        this.gl.deleteTexture(this.dot.t); this.dot = this.texture(this.bits(window.BloomWishConfig?.petals));
      }
      return Boolean(this.set);
    }

    get ready() { return Boolean(this.set && this.art.cane0 && this.art.body); }

    // ---- Size ----
    resize(w, h, dpr = 1) {
      const cap = this.plain ? 1.1e6 : 2.6e6;
      const k = Math.min(dpr, 2, Math.sqrt(cap / Math.max(1, w * h)) || 1) * this.quality;
      const pw = Math.max(2, Math.round(w * k)), ph = Math.max(2, Math.round(h * k));
      this.unit = Math.min(h / 1000, w / 640);           // a phone held upright shows more sky and more flowers
      this.wide = w / this.unit; this.tall = h / this.unit;
      this.top = -(this.tall - 1000) * .56;
      if (pw === this.w && ph === this.h && this.targets) return;
      this.w = pw; this.h = ph;
      this.canvas.width = pw; this.canvas.height = ph;
      if (this.targets) Object.values(this.targets).forEach((t) => this.drop(t));
      const s = Math.min(1, 620 / Math.max(pw, ph));
      this.targets = {
        scene: this.target(pw, ph), copy: this.target(pw / 3, ph / 3),
        trail: this.target(pw * .5, ph * .5), trail2: this.target(pw * .5, ph * .5),
        glow: this.target(pw * s * .5, ph * s * .5), glow2: this.target(pw * s * .5, ph * s * .5), wideGlow: this.target(pw * s * .2, ph * s * .2), wideGlow2: this.target(pw * s * .2, ph * s * .2),
        rays: this.target(pw * s * .5, ph * s * .5)
      };
    }

    // ---- Drawing ----
    use(name) {
      if (this.mode !== name) { this.mode = name; this.gl.useProgram(this.programs[name].p); }
      return this.programs[name];
    }

    into(target) {
      const { gl } = this;
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.f : null);
      gl.viewport(0, 0, target ? target.w : this.w, target ? target.h : this.h);
    }

    // One full rectangle with the current program.
    cover() {
      const { gl } = this;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.whole);
      gl.enableVertexAttribArray(0); [1, 2, 3].forEach((i) => gl.disableVertexAttribArray(i));
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    pass(name, target, set, blend = false) {
      const { gl } = this, { u } = this.use(name);
      this.into(target);
      if (blend) gl.enable(gl.BLEND); else gl.disable(gl.BLEND);
      set(u, gl);
      this.cover();
      gl.enable(gl.BLEND);
    }

    // Collects corners; they are sent when the picture or the program changes.
    begin(name, set) { this.flush(); this.batch = name; this.setup = set; this.now = null; }

    want(texture, room = 4) {
      if (this.now !== texture || this.count + room > MAX) { this.flush(); this.now = texture; }
    }

    flush() {
      if (!this.count) return;
      const { gl } = this, { u } = this.use(this.batch), t = this.now;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vertices);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, this.count * FLOATS));
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.corners);
      [[0, 2, 0], [1, 3, 2], [2, 4, 5], [3, 4, 9]].forEach(([i, n, at]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, FLOATS * 4, at * 4); });
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.t);
      this.setup?.(u, t, gl);
      gl.drawElements(gl.TRIANGLES, this.count / 4 * 6, gl.UNSIGNED_SHORT, 0);
      this.count = 0;
    }

    corner(x, y, u, v, blur, tint, fx) {
      const d = this.data, o = this.count * FLOATS;
      d[o] = x; d[o + 1] = y; d[o + 2] = u; d[o + 3] = v; d[o + 4] = blur;
      d[o + 5] = tint[0]; d[o + 6] = tint[1]; d[o + 7] = tint[2]; d[o + 8] = tint[3];
      d[o + 9] = fx[0]; d[o + 10] = fx[1]; d[o + 11] = fx[2]; d[o + 12] = fx[3];
      this.count += 1;
    }

    // A picture. o: turn, flip, part [x, y, w, h] in pixels, tint, fx, blur
    put(texture, x, y, w, h, o = {}) {
      this.want(texture);
      const { turn = 0, tint = WHITE, fx = PLAIN, blur = 0, flip = false, part } = o;
      const [px, py, pw, ph] = part || [0, 0, texture.w, texture.h];
      let u0 = px / texture.w, u1 = (px + pw) / texture.w, v0 = py / texture.h, v1 = (py + ph) / texture.h;
      if (flip) [u0, u1] = [u1, u0];
      const c = Math.cos(turn), s = Math.sin(turn), hw = w / 2, hh = h / 2;
      this.corner(x - hw * c + hh * s, y - hw * s - hh * c, u0, v0, blur, tint, fx);
      this.corner(x + hw * c + hh * s, y + hw * s - hh * c, u1, v0, blur, tint, fx);
      this.corner(x - hw * c - hh * s, y - hw * s + hh * c, u0, v1, blur, tint, fx);
      this.corner(x + hw * c - hh * s, y + hw * s + hh * c, u1, v1, blur, tint, fx);
    }

    // Something that stands on the ground (or hangs, when h is negative) and bends in the wind.
    stand(texture, x, foot, w, h, ox, bend, steps, flip, tint, fx) {
      this.want(texture, steps * 4);
      const pad = texture.pad || 0, pw = pad * w, up = texture.flip;           // out-of-focus pictures have a soft border
      const x0 = -ox * w - pw, x1 = (1 - ox) * w + pw;
      const y0 = foot - h - pw, y1 = foot + pw, far = Math.abs(h);
      const at = (y) => { const t = clamp(Math.abs(foot - y) / far, 0, 1.1); return x + bend * t * t; };
      for (let i = 0; i < steps; i += 1) {
        const a = i / steps, b = (i + 1) / steps, ya = mix(y0, y1, a), yb = mix(y0, y1, b), va = up ? 1 - a : a, vb = up ? 1 - b : b, sa = at(ya), sb = at(yb), l = flip ? 1 : 0, r = flip ? 0 : 1;
        const va2 = up ? a : va, vb2 = up ? b : vb;                            // targets are stored the same way up as pictures
        this.corner(sa + x0, ya, l, va2, 0, tint, fx); this.corner(sa + x1, ya, r, va2, 0, tint, fx);
        this.corner(sb + x0, yb, l, vb2, 0, tint, fx); this.corner(sb + x1, yb, r, vb2, 0, tint, fx);
      }
    }

    // A strip that repeats sideways.
    band(texture, shift, y, w, h, tint, fx, blur = 0) {
      this.want(texture);
      const u0 = shift / w, u1 = (shift + this.wide) / w;
      this.corner(0, y, u0, 0, blur, tint, fx); this.corner(this.wide, y, u1, 0, blur, tint, fx);
      this.corner(0, y + h, u0, 1, blur, tint, fx); this.corner(this.wide, y + h, u1, 1, blur, tint, fx);
    }

    // Small round light, spot, sparkle, speck or petal.
    bit(kind, x, y, size, tint, fx = PLAIN, turn = 0, squash = 1) {
      const part = kind < 4 ? [kind * 128, 0, 128, 128] : [(kind - 4) * 128 + 16, 136, 96, 112];
      this.put(this.dot, x, y, size * squash, kind < 4 ? size : size * 1.17, { part, tint, fx, turn });
    }

    // ---- One frame ----
    draw(world) {
      if (!this.ready || !this.targets) return;
      const { gl, targets, wide, tall, top } = this;
      const dt = world.dt || 0, L = lightAt(world.day), hero = world.hero;
      this.L = L; this.world = world;
      this.camY += ((hero.y - 470) * .15 - this.camY) * Math.min(1, dt * 3.2);
      const sway = world.still ? 0 : 1;
      const shakeX = world.shake ? Math.sin(world.t * 71) * 9 * world.shake * sway : 0, shakeY = world.shake ? Math.cos(world.t * 57) * 7 * world.shake * sway : 0;
      this.camX = world.x; this.lookY = this.camY + Math.sin(world.t * .43) * 3 * sway;
      // units to the picture: y runs down from this.top
      this.frameOf = (target) => [2 / wide, 2 / tall * (target ? 1 : -1), -1 + shakeX * 2 / wide, (target ? 1 : -1) * (-1 - (top - shakeY) * 2 / tall)];

      const horizon = (600 - this.lookY * .10 - top) / tall, aspect = wide / tall;
      const sun = [L.sun[0], (L.sun[1] * 1000 - top - this.lookY * .06) / tall];
      const sunUV = [sun[0], 1 - sun[1]];
      const moonlit = L.moon > .5;
      this.sunward = [sun[0] * wide, sun[1] * tall + top];

      // 1. The world
      this.pass('sky', targets.scene, (u) => {
        gl.uniform3fv(u.u_top, L.top); gl.uniform3fv(u.u_mid, L.mid); gl.uniform3fv(u.u_low, L.low); gl.uniform3fv(u.u_sunlight, L.sunlight);
        gl.uniform3f(u.u_sun, sun[0], sun[1], L.sun[2]); gl.uniform1f(u.u_horizon, horizon); gl.uniform1f(u.u_aspect, aspect); gl.uniform1f(u.u_glow, L.glow);
      });
      this.lit(targets.scene);
      this.sky(L);
      this.meadow(L);
      this.things(world, false);
      this.flush();

      // 2. A small copy, seen through the drops and the bubble
      this.pass('copy', targets.copy, (u) => { gl.bindTexture(gl.TEXTURE_2D, targets.scene.t); gl.uniform4f(u.u_color, 1, 1, 1, 1); });

      // 3. The butterfly, light and drops
      this.trails(world, dt);
      this.pass('fire', targets.scene, (u) => { gl.bindTexture(gl.TEXTURE_2D, targets.trail.t); }, true);
      this.lit(targets.scene);
      this.things(world, true);
      this.butterfly(hero, L);
      this.flush();
      this.drops(world, aspect, sunUV);
      this.lit(targets.scene);
      this.specks(world, L);
      this.front(L);
      this.flush();

      // 4. Finish it like a photo
      const { glow, glow2, wideGlow, wideGlow2, rays } = targets;
      this.pass('bright', glow, (u) => { gl.bindTexture(gl.TEXTURE_2D, targets.scene.t); gl.uniform1f(u.u_floor, L.floor); gl.uniform2f(u.u_texel, .75 / glow.w, .75 / glow.h); });
      if (!this.plain) {
        const strong = L.rays * (moonlit ? .8 : 1);
        if (strong > .02) this.pass('rays', rays, (u) => { gl.bindTexture(gl.TEXTURE_2D, glow.t); gl.uniform2f(u.u_sun, sunUV[0], sunUV[1]); gl.uniform1f(u.u_aspect, aspect); });
      }
      const soften = (a, b, r) => {
        this.pass('blur', b, (u) => { gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform2f(u.u_dir, r / a.w, 0); });
        this.pass('blur', a, (u) => { gl.bindTexture(gl.TEXTURE_2D, b.t); gl.uniform2f(u.u_dir, 0, r / a.h); });
      };
      soften(glow, glow2, 1);
      if (!this.plain) {
        this.pass('copy', wideGlow, (u) => { gl.bindTexture(gl.TEXTURE_2D, glow.t); gl.uniform4f(u.u_color, 1, 1, 1, 1); });
        soften(wideGlow, wideGlow2, 1); soften(wideGlow, wideGlow2, 1.7);
        gl.blendFunc(gl.ONE, gl.ONE);
        this.pass('copy', glow, (u) => { gl.bindTexture(gl.TEXTURE_2D, wideGlow.t); gl.uniform4f(u.u_color, .85, .85, .85, 1); }, true);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
      this.pass('finish', null, (u) => {
        [[u.u_tex, targets.scene], [u.u_glow, glow], [u.u_rays, rays]].forEach(([at, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(at, i); });
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform3fv(u.u_sunlight, L.sunlight); gl.uniform1f(u.u_bloom, L.bloom); gl.uniform1f(u.u_ray, this.plain ? 0 : L.rays); gl.uniform1f(u.u_time, world.t % 100);
        gl.uniform1f(u.u_hurt, world.hurt || 0); gl.uniform1f(u.u_flash, world.flash || 0); gl.uniform1f(u.u_aspect, aspect); gl.uniform1f(u.u_night, L.night);
      });
    }

    // Pictures in the light of the day.
    lit(target) {
      const { gl, L } = this, view = this.frameOf(target);
      // targets are kept upside down, like the screen itself: y runs up
      const v = [view[0], -Math.abs(view[1]), view[2], 1 + (this.top) * Math.abs(view[1])];
      this.into(target);
      this.begin('sprite', (u, t) => {
        gl.uniform4f(u.u_view, v[0], v[1], v[2], v[3]);
        gl.uniform3f(u.u_light, L.light[0], L.light[1], L.light[2]); gl.uniform3f(u.u_shade, L.shade[0], L.shade[1], L.shade[2]);
        gl.uniform3fv(u.u_haze, L.haze); gl.uniform3f(u.u_rim, L.rim[0] * L.rim[3], L.rim[1] * L.rim[3], L.rim[2] * L.rim[3]); gl.uniform1f(u.u_vivid, L.vivid);
        const side = L.moon > .5 ? 1 : -1;
        gl.uniform2f(u.u_edge, side * 4.5 / t.w, (t.flip ? 1 : -1) * 5 / t.h);
      });
    }

    sky(L) {
      const { art, wide, camX, lookY } = this, { t } = this.world;
      if (L.stars > .01) this.put(art.stars, wide / 2, this.top + 330, Math.max(wide, 1200), Math.max(wide, 1200) * .5625, { tint: [1, 1, 1, L.stars], fx: [0, 1, 0, 1] });
      if (L.moon > .01) {
        const [x, y] = this.sunward;
        this.bit(0, x, y, 620, [.55, .68, 1, .34 * L.moon], [0, 1, 0, 1]);
        this.put(art.moon, x, y, 128, 128, { tint: [1, 1, 1, L.moon], fx: [0, 1, 0, 0] });
      }
      this.flush();
      const { gl, targets, tall, top } = this, long = 3742;                       // the clouds go round once in this many units
      const horizon = (560 - lookY * .08 - top) / tall;
      this.pass('clouds', targets.scene, (u) => {
        gl.bindTexture(gl.TEXTURE_2D, art.clouds.t);
        gl.uniform4f(u.u_place, ((camX * .016 + t * 1.6) / long + .06) % 1, wide / long, horizon, tall);
        gl.uniform4fv(u.u_cloud, L.cloud); gl.uniform4fv(u.u_air, L.air); gl.uniform3fv(u.u_sunlight, L.sunlight); gl.uniform3fv(u.u_haze, mixed(L.low, L.haze, .5));
        gl.uniform3f(u.u_sun, this.sunward[0] / wide, (this.sunward[1] - top) / tall, L.moon > .5 ? .9 : .55); gl.uniform1f(u.u_aspect, wide / tall);
      }, true);
      this.lit(targets.scene);
    }

    // Trees, the field, and rows of flowers that get larger and sharper.
    meadow(L) {
      const { art, set, wide, camX, lookY } = this, { t } = this.world, bottom = this.top + this.tall;
      this.band(art['trees-far'], camX * .026, 479 - lookY * .10, 2592, 96, WHITE, [.50, 0, 0, 0]);
      const ground = set.ground;
      this.put(this.dot, wide / 2, 740 - lookY * .14, wide * 1.1, 348, { part: [440, 60, 8, 8], tint: ground, fx: [.12, 0, 0, 0] });
      this.band(art.trees, camX * .055 + 400, 392 - lookY * .14, 3024, 225, WHITE, [.16, 0, .3, 0]);
      this.band(set.field, camX * .075 + 300, 552 - lookY * .15, 540, 203, WHITE, [.24, 0, 0, 0]);
      this.band(set.field, camX * .105 + 700, 549 - lookY * .19, 920, 345, WHITE, [.15, 0, 0, 0]);
      this.band(set.field, camX * .15, 545 - lookY * .24, 1560, Math.max(585, bottom - 520), WHITE, [.06, 0, 0, 0]);
      const rows = [
        { set: set.far, k: .24, gap: .62, p: .24, foot: 812, haze: .12, steps: 1, look: .34, seed: 11 },
        { set: set.middle, k: .335, gap: .66, p: .38, foot: 905, haze: .06, steps: 2, look: .46, seed: 23 },
        { set: set.close, k: .47, gap: .80, p: .62, foot: 1030, haze: .03, steps: 3, look: .68, seed: 37 }
      ];
      for (const r of rows) this.row(r, t);
      // a little air between the field and the things you can touch
      this.put(this.dot, wide / 2, 760, wide * 1.6, 900, { part: [440, 60, 8, 8], tint: [1, 1, 1, .055], fx: [1, 0, 0, 0] });
      this.nearRow(L, t);
    }

    scaleOf(m) { return clamp((760 / m.h) ** .8, .92, 1.28); }

    row({ set, k, gap, p, foot, haze, steps, look, seed }, t) {
      const { camX, wide, lookY } = this, { meta } = this.set;
      const mean = meta.reduce((sum, m) => sum + m.w, 0) / meta.length * k * gap, shift = camX * p;
      const extra = Math.max(0, this.top + this.tall - 1000) * look * .8;
      for (let i = Math.floor((shift - 260) / mean); i * mean < shift + wide + 260; i += 1) {
        const n = Math.floor(hash(i, seed) * 3), m = meta[n], s = k * this.scaleOf(m) * (.82 + .36 * hash(i, seed + 1)), flip = hash(i, seed + 2) > .5;
        const x = (i + .7 * hash(i, seed + 3)) * mean - shift, h = m.h * s, wind = this.wind(x, t, i) * h;
        this.stand(set[n], x, foot + extra + 26 * hash(i, seed + 4) - lookY * look, m.w * s, h, flip ? 1 - m.x / m.w : m.x / m.w, wind, steps, flip, WHITE, [haze, 0, flip ? -.55 : .55, 0]);
      }
    }

    wind(x, t, i) { return this.world.still ? 0 : (Math.sin(t * 1.15 + x * .004 + i * .35) * .020 + Math.sin(t * 2.5 + i) * .007) * (1 + (this.world.gust || 0) * 1.6); }

    // The flowers the butterfly can visit. Their places follow from the number i, so the game knows them too.
    plantAt(i) {
      const { meta } = this.set, n = Math.floor(hash(i, 51) * 3), m = meta[n], s = .60 * this.scaleOf(m) * (.86 + .30 * hash(i, 52)), flip = hash(i, 53) > .5;
      const gap = this.gap ||= meta.reduce((sum, q) => sum + q.w, 0) / meta.length * .60 * .74;
      const x = (i + .55 * hash(i, 54)) * gap, foot = 1175 + 70 * hash(i, 55) ** 1.5 + (m.h * s - 440) * .55;
      const ox = flip ? 1 - m.x / m.w : m.x / m.w, tx = (flip ? m.w - m.top[0] : m.top[0]) * s - ox * m.w * s;
      return { i, n, x, foot, w: m.w * s, h: m.h * s, ox, flip, top: { x: x + tx, y: foot - m.h * s + m.top[1] * s } };
    }

    nearRow(L, t) {
      const { camX, wide, lookY, world } = this, { hero } = world;
      this.gap = 0; this.plantAt(0);
      const extra = Math.max(0, this.top + this.tall - 1000), dt = world.dt || 0;
      this.near = [];
      for (let i = Math.floor((camX - 330) / this.gap); i * this.gap < camX + wide + 330; i += 1) {
        const p = this.plantAt(i), x = p.x - camX;
        let b = this.bends.get(i);
        if (!b) this.bends.set(i, b = { at: 0, speed: 0 });
        // the air under the wings pushes the flowers aside
        const dx = p.top.x - camX - hero.x, dy = p.top.y - hero.y, close = 1 - Math.hypot(dx, dy * .8) / 190;
        const push = close > 0 && world.flying ? (dx > 0 ? 1 : -1) * close * 46 : 0;
        b.speed += ((push - b.at) * 60 - b.speed * 6) * dt; b.at += b.speed * dt;
        const bend = this.wind(x, t, i) * p.h * .9 + b.at, high = world.raise?.i === i ? world.raise.by : 0, low = extra * .35;
        this.near.push({ i, x: p.top.x + bend * .9, y: p.top.y + low - high });
        const plant = (foot) => this.stand(this.set.sharp[p.n], x, foot - lookY, p.w, p.h, p.ox, bend, 5, p.flip, WHITE, [0, 0, p.flip ? -.8 : .8, 0]);
        if (high > 1) plant(p.foot + low - high);                                // the flower it rests on, behind its own plant
        plant(p.foot + low);
      }
      if (this.bends.size > 90) for (const i of this.bends.keys()) if (i * this.gap < camX - 900) this.bends.delete(i);
    }

    // Out of focus, right in front of the lens.
    front(L) {
      const { camX, wide, lookY, set, top, tall } = this, { t } = this.world, { meta } = set, bottom = top + tall;
      const p = 1.75, gap = 760, shift = camX * p;
      this.band(this.art.grassNear, camX * 1.35, bottom - 92 - lookY * .8, 980, 190, [.60, .66, .56, 1], [0, 0, .5, 0], 1);
      for (let i = Math.floor((shift - 700) / gap); i * gap < shift + wide + 700; i += 1) {
        if (hash(i, 71) < .30) continue;
        const n = Math.floor(hash(i, 72) * 3), m = meta[n], s = 1.12 * this.scaleOf(m) * (.9 + .3 * hash(i, 73)), flip = hash(i, 74) > .5;
        const x = (i + .8 * hash(i, 75)) * gap - shift, h = m.h * s, rise = 105 + 95 * hash(i, 76);
        this.stand(set.front[n], x, bottom - rise + h - lookY * 1.5, m.w * s, h, flip ? 1 - m.x / m.w : m.x / m.w, this.wind(x, t, i) * h * 1.2, 3, flip, [.86, .86, .86, 1], [0, 0, flip ? -.9 : .9, 0]);
      }
    }

    // ---- What the butterfly meets ----
    // later: things that belong in front of the light trails.
    things(world, later) {
      if (!later) this.dew = [];
      const { art, camX, lookY, L } = this, { t } = world, down = -lookY;
      for (const o of world.things) {
        const edge = 1 + L.night * .9;
        const x = o.x - camX, lean = (world.still ? 0 : Math.sin(t * 1.05 + o.x * .01) * 7) + (o.knock || 0);
        if (x < -520 || x > this.wide + 520) continue;
        if (o.type === 'cane' && !later) {
          const m = ART.cane[o.n], s = ART.scale;
          this.stand(art[`cane${o.n}`], x, o.y + down + m.h * s, m.w * s, m.h * s, .5, lean * .8, 6, o.flip, WHITE, [0, 0, o.flip ? -edge : edge, 0]);
        } else if (o.type === 'branch' && !later) {
          const m = ART.branch[o.n], s = ART.scale;
          // hangs from above: bends most at its lower end
          this.want(art[`branch${o.n}`], 24);
          this.hang(art[`branch${o.n}`], x, o.y + down - m.h * s, m.w * s, m.h * s, lean, o.flip, edge);
        } else if (o.type === 'web' && !later) {
          const s = ART.scale, m = ART.stalk, h = m.h * s, foot = o.y + h - o.ry * 1.55 + down;
          this.stand(art.stalk, x + o.rx * .80, foot, m.w * s * .82, h, .5, -14, 5, true, [.78, .78, .80, 1], [.10, 0, -.8, 0]);
          this.web(o, x, o.y + down, t, L);
          this.stand(art.stalk, x - o.rx * .92, foot, m.w * s, h, .5, 16, 5, false, WHITE, [0, 0, 1, 0]);
        } else if (o.type === 'wasp' && later) this.wasp(o, x, o.y + down, t);
        else if (o.type === 'puff' && later) {
          const m = ART.puff, s = 118 / m.w, y = o.y + down;
          const sway = Math.sin(t * 1.3 + o.x) * 5, low = y - m.w * s * .5 + m.h * s, foot = this.top + this.tall + 40;
          this.bit(0, x + sway, y, 230, [1, .97, .86, .16], [0, 1, 0, 1]);
          this.put(art.puff, x + sway, (low + foot) / 2 - 1, m.w * s, foot - low + 2, { part: [0, m.h - 7, m.w, 4] });
          this.put(art.puff, x + sway, y + m.h * s * .5 - m.w * s * .5, m.w * s, m.h * s, { fx: [0, .06, .55, 0], tint: [.92, .92, .92, 1] });
        }
      }
    }

    hang(texture, x, y, w, h, bend, flip, edge) {
      const steps = 6, l = flip ? 1 : 0, r = 1 - l, fx = [0, 0, flip ? -edge : edge, 0];
      for (let i = 0; i < steps; i += 1) {
        const a = i / steps, b = (i + 1) / steps, sa = bend * a * a, sb = bend * b * b;
        this.corner(x - w / 2 + sa, y + h * a, l, a, 0, WHITE, fx); this.corner(x + w / 2 + sa, y + h * a, r, a, 0, WHITE, fx);
        this.corner(x - w / 2 + sb, y + h * b, l, b, 0, WHITE, fx); this.corner(x + w / 2 + sb, y + h * b, r, b, 0, WHITE, fx);
      }
    }

    // The web gives way where something touches it.
    web(o, x, y, t, L) {
      const n = 10, texture = this.art[`web${o.n}`], torn = o.torn || 0;
      const point = (i, j) => {
        const u = i / n * 2 - 1, v = j / n * 2 - 1, r = Math.hypot(u, v), hold = clamp(1 - r, 0, 1);
        const pull = o.pull || 0, near = Math.exp(-(((u - o.hx) * 2.2) ** 2 + ((v - o.hy) * 2.2) ** 2));
        const wave = Math.sin(t * 2.1 + r * 4 + o.x) * 2.2 * hold;
        return [x + u * o.rx + (pull * 120 * near + wave + torn * 70 * (1 + u)) * hold, y + v * o.ry + v * u * 16 + torn * 90 * Math.max(0, v + .4) * hold + wave * .5];
      };
      const draw = (dx, dy, tint, fx) => {
        this.want(texture, n * n * 4);
        for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) {
          for (const [a, b] of [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]]) { const p = point(a, b); this.corner(p[0] + dx, p[1] + dy, a / n, b / n, -.6, tint, fx); }
        }
      };
      const alive = 1 - torn, day = 1 - L.night;
      if (day > .1) { draw(2.2, 2.6, [.16, .20, .14, .62 * alive * day], [0, 1, 0, 0]); draw(-1.2, 1.4, [.24, .26, .20, .40 * alive * day], [0, 1, 0, 0]); }   // its dark side, so it can be seen against a bright sky
      draw(0, 0, [1, 1, 1, alive], [0, .85, 0, .10 + .25 * L.night]);
      if (day > .1) draw(0, 0, [1, 1, 1, .8 * alive * day], [0, 1, 0, 0]);
      this.dew.push([o, x, y, alive]);
    }

    wasp(o, x, y, t) {
      const { art, L } = this, m = ART.wasp, w = ART.wasp.w, s = 118 / w, wing = art['wasp-wing'], turn = (o.tilt || 0) + Math.sin(t * 9 + o.x) * .03;
      const c = Math.cos(turn), sn = Math.sin(turn), rx = (m.wing[0] - w / 2) * s, ry = (m.wing[1] - m.h / 2) * s, ax = x + rx * c - ry * sn, ay = y + rx * sn + ry * c;
      const beat = (far) => { // the wings are too fast to see: a few faint copies
        for (let i = 0; i < 4; i += 1) {
          const q = Math.sin(t * 311 + i * 1.7 + (far ? 1 : 0)), a = -1.15 + q * .52 + (far ? .16 : 0) + turn, l = 92 * (far ? .9 : 1), hh = l * wing.h / wing.w * (.75 + .25 * Math.abs(q));
          this.put(wing, ax + Math.cos(a) * l * .48, ay + Math.sin(a) * l * .48, l, hh, { turn: a, tint: [1.1, 1.1, 1.1, far ? .26 : .36], fx: [0, .25, .8, 0] });
        }
      };
      beat(true);
      this.put(art.wasp, x, y, w * s, m.h * s, { turn, fx: [0, .10 * L.night, 1.1, 0] });
      beat(false);
    }

    // Nectar, bubbles: round and clear.
    drops(world, aspect, sunUV) {
      const { gl, targets, camX, lookY, L, wide, tall, top } = this, v = 2 / wide, k = 2 / tall;
      this.into(targets.scene);
      const pixel = 1.6 / (this.h / tall);
      const hero = world.hero, hy = hero.y - lookY;
      this.begin('lens', (u) => {
        gl.uniform4f(u.u_view, v, -k, -1, 1 + top * k);
        gl.uniform1f(u.u_aspect, aspect); gl.uniform1f(u.u_time, world.t % 1000); gl.uniform3fv(u.u_light, L.light); gl.uniform3fv(u.u_sunlight, L.sunlight);
        gl.uniform2f(u.u_sun, sunUV[0] < .5 ? -.62 : .62, -.66);
      });
      const ball = (x, y, r, kind, alpha, squash = 1) => {
        this.want(targets.copy);
        const tint = [x / wide, 1 - (y - top) / tall, r / tall, alpha], fx = [Math.min(.5, pixel / r), 0, 0, 0], rx = r * squash, ry = r / squash;
        this.corner(x - rx, y - ry, -1, -1, kind, tint, fx); this.corner(x + rx, y - ry, 1, -1, kind, tint, fx);
        this.corner(x - rx, y + ry, -1, 1, kind, tint, fx); this.corner(x + rx, y + ry, 1, 1, kind, tint, fx);
      };
      for (const o of world.things) {
        if (o.type !== 'nectar' && o.type !== 'bubble') continue;
        const x = o.x - camX, y = o.y - lookY + Math.sin(world.t * 2 + o.x * .02) * 4;
        if (x < -80 || x > wide + 80) continue;
        ball(x, y, o.r, o.type === 'bubble' ? 1 : 0, 1, 1 + Math.sin(world.t * 4.4 + o.x) * (o.type === 'bubble' ? .025 : .045));
      }
      if (hero.bubble > .01) ball(hero.x + 4, hy, 98 * (.6 + .4 * Math.min(1, hero.bubble)), 1, Math.min(1, hero.bubble) * (hero.bubbleEnds ? .55 + .45 * Math.sin(world.t * 18) : 1), 1 + Math.sin(world.t * 5) * .02);
      this.flush();
    }

    // Light that floats: pollen, fireflies, glints on the nectar, and what the game throws in the air.
    specks(world, L) {
      const { wide, tall, top, camX, lookY, art } = this, { t } = world;
      const glow = [0, 1, 0, 1];
      for (const o of world.things) {
        const x = o.x - camX, y = o.y - lookY;
        if (x < -80 || x > wide + 80) continue;
        if (o.type === 'nectar') {
          this.bit(0, x, y, o.r * 6.4, [1, .66, .20, .26 + .22 * L.night], glow);
          const shine = Math.max(0, Math.sin(t * 2.6 + o.x * .05)) ** 8;
          if (shine > .05) this.bit(2, x - o.r * .34, y - o.r * .40, o.r * 3.2 * (.6 + .4 * shine), [1, .97, .86, shine], glow, t * .4);
        } else if (o.type === 'bubble') {
          this.bit(0, x, y, 250, [.86, .95, 1, .34], glow);
          for (let i = 0; i < 3; i += 1) { const a = t * 1.1 + i * 2.1, b = Math.max(0, Math.sin(t * 3 + i * 2)); this.bit(2, x + Math.cos(a) * o.r * 1.25, y + Math.sin(a) * o.r * 1.25, 34 * (.5 + b), [1, 1, 1, b * .9], glow); }
        } else if (o.type === 'flame') this.bit(0, x, y, 240, [.16, .42, 1, .55 + .1 * Math.sin(t * 13)], glow);
      }
      for (const [o, x, y, alive] of this.dew) for (let i = 0; i < 11; i += 1) { // light in the dew
        const a = hash(i, 101) * TAU, r = .25 + .62 * Math.sqrt(hash(i, 102)), b = Math.max(0, Math.sin(t * (1.6 + hash(i, 103) * 2) + i * 1.9)) ** 5;
        if (b > .04) this.bit(2, x + Math.cos(a) * r * o.rx, y + Math.sin(a) * r * o.ry, 20 + 26 * b, [1, 1, .96, b * alive], glow, i);
      }
      if (L.dust > .02) for (let i = 0; i < 34; i += 1) {
        const p = .35 + 1.3 * hash(i, 81), span = wide + 120, x = ((hash(i, 82) * span - camX * p * .55 + Math.sin(t * .4 + i) * 30) % span + span) % span - 60;
        const y = top + tall * ((hash(i, 83) + t * .008 * (hash(i, 84) - .3) + Math.sin(t * .5 + i * 2) * .01 + 1) % 1) * .94, big = p > 1.25;
        this.bit(big ? 1 : 0, x, y, (big ? 30 : 11) * (.6 + p * .6), [1, .93, .74, (big ? .10 : .55) * L.dust * (.55 + .45 * Math.sin(t * 1.3 + i * 3))], glow);
      }
      if (L.sparks > .02) for (let i = 0; i < 26; i += 1) {
        const p = .4 + 1.0 * hash(i, 91), span = wide + 200, blink = Math.max(0, Math.sin(t * (1.1 + hash(i, 92)) + i * 2.4));
        const x = ((hash(i, 93) * span - camX * p * .7 + Math.sin(t * .7 + i) * 60) % span + span) % span - 100, y = 330 + 520 * hash(i, 94) + Math.cos(t * .9 + i * 1.7) * 34 - lookY * p;
        this.bit(0, x, y, 52 * (.5 + p * .6), [1, .86, .36, L.sparks * (.08 + .92 * blink)], glow);
      }
      const seed = art.seed, sm = ART.seed;
      for (const b of world.bits) {
        const x = b.x, y = b.y - lookY, a = clamp(b.life / b.fade, 0, 1) * (b.alpha ?? 1);
        if (b.type === 'petal') this.bit(4 + (b.n & 3), x, y, b.size, [1, 1, 1, a], [0, .05, .8, 0], b.turn, .35 + .65 * Math.abs(Math.sin(b.life * 4 + b.n)));
        else if (b.type === 'seed') this.put(seed, x, y, b.size * sm.w / sm.h, b.size, { turn: b.turn, tint: [1, 1, 1, a], fx: [0, .35, 1, 0] });
        else if (b.type === 'glint') this.bit(2, x, y, b.size, [b.color[0], b.color[1], b.color[2], a], glow, b.turn);
        else this.bit(b.type === 'dust' ? 3 : 0, x, y, b.size, [b.color[0], b.color[1], b.color[2], a], b.type === 'dust' ? [0, .4, 0, .3] : glow);
      }
    }

    // ---- Trails of light and fire ----
    trails(world, dt) {
      const { gl, targets } = this, hero = world.hero;
      this.drift += (world.x - (this.lastX ?? world.x)); this.lastX = world.x;
      this.hold += dt;
      const fires = world.things.filter((o) => o.type === 'flame');
      if (this.hold < 1 / 80) return;                                  // the same light on slow and fast screens
      const step = Math.min(this.hold, .05), share = step * 60;
      this.hold = 0;
      const from = targets.trail, to = targets.trail2;
      this.pass('drift', to, (u) => {
        gl.bindTexture(gl.TEXTURE_2D, from.t);
        gl.uniform2f(u.u_shift, clamp(this.drift / this.wide, -.2, .2), 0); gl.uniform1f(u.u_keep, Math.exp(-step * 1.5)); gl.uniform1f(u.u_cool, Math.exp(-step * 3.4));
        gl.uniform1f(u.u_time, world.t % 200); gl.uniform1f(u.u_rise, .0040 * share); gl.uniform1f(u.u_aspect, this.wide / this.tall);
      });
      this.drift = 0;
      targets.trail = to; targets.trail2 = from;
      const neon = hero.glow * (1 - hero.flame), burning = hero.flame;
      if (neon < .02 && burning < .02 && !fires.length) return;
      this.into(to);
      gl.blendFunc(gl.ONE, gl.ONE);
      const k = 2 / this.wide, q = 2 / this.tall;
      this.begin('stamp', (u) => gl.uniform4f(u.u_view, k, -q, -1, 1 + this.top * q));
      if (neon > .02) this.wings(hero, this.neon(hero.kind), (c) => [c[0] * .034 * share * neon, c[1] * .034 * share * neon, c[2] * .034 * share * neon, 0]);
      if (burning > .02) {
        this.wings(hero, { sheet: 'flame', kind: 'flame', color: WHITE }, () => [0, 0, 0, .085 * share * burning]);
        for (let i = 0; i < 3; i += 1) this.bit(0, hero.x - 20 - Math.random() * 34, hero.y - this.lookY + (Math.random() - .5) * 60, 60 + Math.random() * 60, [0, 0, 0, .22 * share * burning]);
      }
      for (const o of fires) for (let i = 0; i < 3; i += 1) this.bit(0, o.x - this.camX + (Math.random() - .5) * 16, o.y - this.lookY + 10 + Math.random() * 12, 46 + Math.random() * 34, [0, 0, 0, .34 * share]);
      for (const b of world.bits) if (b.type === 'fire') this.bit(0, b.x, b.y - this.lookY, b.size, [0, 0, 0, .30 * share * clamp(b.life / b.fade, 0, 1)]);
      this.flush();
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }

    // ---- The butterfly ----
    neon(kind) {
      return { monarch: { sheet: 'neon', kind: 'gold', color: [1, 1, 1] }, morpho: { sheet: 'neon', kind: 'blue', color: [1, 1, 1] }, violet: { sheet: 'neon', kind: 'blue', color: [1.25, .62, 1.3] }, magenta: { sheet: 'neon', kind: 'pink', color: [1, 1, 1] } }[kind];
    }

    // The body in space: ahead, up (its back leans towards us) and sideways. x right, y up, z to the viewer.
    axes(hero) {
      const p = hero.pitch, yaw = .40, roll = .70 + (hero.roll || 0);
      const f = [Math.cos(p) * Math.cos(yaw), Math.sin(p), Math.sin(yaw) * Math.cos(p)];
      const l0 = Math.hypot(f[0], f[1]), n = [-f[1] / l0, f[0] / l0, 0];                              // straight up from the back, in the plane of the picture
      const c = [f[1] * n[2] - f[2] * n[1], f[2] * n[0] - f[0] * n[2], f[0] * n[1] - f[1] * n[0]];     // f x n: points to the viewer
      const u = [0, 1, 2].map((i) => n[i] * Math.cos(roll) + c[i] * Math.sin(roll));
      const s = [f[1] * u[2] - f[2] * u[1], f[2] * u[0] - f[0] * u[2], f[0] * u[1] - f[1] * u[0]];     // f x u: the near side
      return { f, u, s };
    }

    // Four wings, bent by the air: the tips and the rear edges follow a moment later.
    // look: { sheet, kind, color } from the neon and flame sheets, or null for the real ones.
    wings(hero, look, tintOf, order = [-1, 1], alpha = 1, early = 0) {
      const { f, u, s } = this.axes(hero), size = hero.size, cx = hero.x, cy = hero.y - this.lookY + (hero.bob || 0);
      const texture = look ? this.art[look.sheet] : this.art[`wings-${hero.kind}`], places = look ? WINGS[look.kind] : ART.wings[hero.kind];
      if (!texture) return;
      const sun = hero.sun, n = 7;
      for (const side of order) {
        for (const part of ['hind', 'fore']) {
          const root = part === 'fore' ? .07 : -.02, late = part === 'fore' ? 0 : .20;
          const spot = (a, b) => { // a: out from the body, b: ahead; both in wing lengths
            const lag = late + early + .34 * a + .42 * Math.max(0, .35 - b) * a;      // in the turn of the wingbeat
            const th = hero.flap(lag), c = Math.cos(th), q = Math.sin(th);
            const o = [side * s[0] * c + u[0] * q, side * s[1] * c + u[1] * q, side * s[2] * c + u[2] * q];
            const x = o[0] * (a + .05) + f[0] * (b + root) + u[0] * .05, y = o[1] * (a + .05) + f[1] * (b + root) + u[1] * .05, z = o[2] * (a + .05) + f[2] * (b + root) + u[2] * .05;
            const k = 1 + z * .13;
            // which way the upper side faces
            const m = [u[0] * c - side * s[0] * q, u[1] * c - side * s[1] * q, u[2] * c - side * s[2] * q];
            return { x: cx + x * size * k, y: cy - y * size * k, m };
          };
          const mid = spot(.5, part === 'fore' ? .4 : -.3), above = mid.m[2] > 0;
          const key = look ? part : `${part}${above ? '' : 'Under'}`, [sx, sy, sw, sh, wx, wy, ww, wh] = places[key];
          const grid = [];
          for (let j = 0; j <= n; j += 1) for (let i = 0; i <= n; i += 1) grid.push(spot(wx + ww * i / n, wy - wh * j / n));
          const paint = grid.map((g) => {
            if (tintOf) return tintOf(look.color);
            // sun on this side, or shining through from the other side
            const d = (g.m[0] * sun[0] + g.m[1] * sun[1] + g.m[2] * sun[2]) * (above ? 1 : -1);
            const lit = .60 + .62 * Math.max(0, d) + .50 * Math.max(0, -d), warm = Math.max(0, -d) * .28;
            const shine = hero.kind === 'morpho' && above ? .72 + .75 * Math.max(0, g.m[2] * .8 + g.m[1] * .5) ** 2 : 1;     // the blue of a morpho flashes
            return [lit * shine * (1 + warm), lit * shine, lit * shine * (1 - warm * .8), alpha];
          });
          this.want(texture, n * n * 4);
          const fx = [0, hero.own || 0, 0, 0];
          for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) {
            const at = j * (n + 1) + i;
            for (const [q, di, dj] of [[at, 0, 0], [at + 1, 1, 0], [at + n + 1, 0, 1], [at + n + 2, 1, 1]]) {
              const g = grid[q];
              this.corner(g.x, g.y, (sx + sw * (i + di) / n) / texture.w, (sy + sh * (j + dj) / n) / texture.h, -.3, paint[q], fx);
            }
          }
        }
      }
    }

    butterfly(hero, L) {
      if (hero.alpha <= 0) return;
      const { art } = this, m = ART.body, size = hero.size, x = hero.x, y = hero.y - this.lookY + (hero.bob || 0);
      const glow = hero.glow * (1 - hero.flame), burn = hero.flame, real = clamp(1 - glow * .72 - burn * .9, 0, 1) * hero.alpha;
      hero.sun = L.moon > .5 ? [.55, .72, .42] : [-.58, .70, .42];
      if (glow > .02 || burn > .02) { // it lights what is around it
        const c = burn > .3 ? [.20, .48, 1] : { monarch: [1, .55, .30], morpho: [.25, .65, 1], violet: [.72, .45, 1], magenta: [1, .40, .75] }[hero.kind];
        this.bit(0, x, y, size * 9.5, [c[0], c[1], c[2], .34 * Math.max(glow, burn)], [0, 1, 0, 1]);
      }
      // fast wings blur, as in a photo: a few moments drawn over each other
      const quick = clamp((hero.rate - 4.5) / 4, 0, 1), shots = this.plain || quick < .1 ? [[0, 1]] : [[.016, .30], [.008, .46], [0, 1]];
      const draw = (order) => {
        for (const [ago, a] of shots) if (real > .02) this.wings(hero, null, null, order, real * (ago ? a * quick : 1), ago);
        if (glow > .02) this.light(hero, this.neon(hero.kind), order, glow * hero.alpha);
        if (burn > .02) this.light(hero, { sheet: 'flame', kind: 'flame', color: [1, 1, 1] }, order, burn * hero.alpha);
      };
      draw([-1]);
      const k = size / m.wing, turn = -hero.pitch * .92;
      const ox = (m.w / 2 - m.hinge[0]) * k, oy = (m.h / 2 - m.hinge[1]) * k, c = Math.cos(turn), s = Math.sin(turn);
      const dark = 1 - .55 * Math.max(glow, burn);
      this.put(art.body, x + ox * c - oy * s, y + ox * s + oy * c, m.w * k, m.h * k, { turn, tint: [1.12 * dark, 1.12 * dark, 1.12 * dark, hero.alpha], fx: [0, 0, 1, 0], blur: -.4 });
      draw([1]);
    }

    light(hero, look, order, strength) {
      this.flush();
      const own = hero.own; hero.own = 1;
      this.wings(hero, look, (c) => [c[0] * .82, c[1] * .82, c[2] * .82, strength], order);
      hero.own = own;
      this.flush();
    }

    dispose() { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
  }

  function create(canvas) {
    const options = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: 'high-performance' };
    try {
      const gl = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
      return gl ? new View(canvas, gl) : null;
    } catch (_) { return null; }
  }

  window.BloomFlightView = Object.freeze({ create, stages: DAY.map((d) => d.name), lightAt });
})();
