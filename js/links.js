/*
 * BloomWish links.
 *
 * A wish is packed into a link that needs no server:
 *   https://your-site/#4Zb1...w
 * That link is then made short by is.gd, a free public shortener:
 *   https://is.gd/8f1bHO
 * If the page is served by _worker.js, the site makes its own short links instead:
 *   https://your-site/k7Qm2xR            (see DEPLOYMENT_GUIDE.txt)
 * When neither answers, people simply get the packed link.
 *
 * PACKED FORMAT: DO NOT EDIT the lists, PRIMER or the numbers in model() below.
 * Links that people already sent are read back with exactly these values.
 * New flowers, occasions and so on may only be added at the END of a list.
 */
(() => {
  'use strict';

  const LISTS = {
    flower: ['sunflower', 'rose', 'tulip', 'lily', 'lavender', 'daisy', 'cherry', 'hydrangea'],
    occasion: ['birthday', 'anniversary', 'wedding', 'engagement', 'valentines', 'graduation', 'friendship', 'mothers-day', 'fathers-day', 'new-baby', 'congratulations', 'thank-you', 'eid', 'new-year', 'just-because', 'custom'],
    palette: ['auto', 'royal-garden', 'emerald-noir', 'blush-champagne', 'midnight-lavender', 'ocean-silver', 'terracotta-olive'],
    font: ['editorial', 'romantic', 'modern', 'classic', 'playful'],
    music: ['occasion', 'hearth', 'musicbox', 'guitar', 'lullaby']
  };

  // Typical wishes in English, Bangla and Bangla in Latin letters. The compressor
  // reads this first, so words like these cost almost nothing in a link.
  const PRIMER = `Happy birthday to you! Wishing you a wonderful day and a beautiful year ahead. May this year bring you happiness, good health, success and all the love you deserve. May all your dreams come true. Have the best day ever! Thank you for being such an amazing friend. I love you so much. Happy anniversary, my love! Every day with you is a gift. Congratulations on your graduation, we are so proud of you! Congratulations on your wedding. Wishing you both a lifetime of love, laughter and happiness together. Best wishes for the new baby. Eid Mubarak! May Allah bless you and your family with peace, joy and prosperity. Happy New Year! Happy Mother's Day, Ammu. Thank you for everything you do for us. Happy Father's Day, Abbu. You are the best brother and sister. Happy Valentine's Day. You make every ordinary day feel special. I hope you always keep smiling. I am so lucky to have you in my life. I miss you. Never stop being you. Have fun and enjoy your special day, eat lots of cake! Good luck with your new job. Get well soon. Thinking of you today and always. Here's to many more years of friendship. You mean the world to me, and I will always be there for you. Stay blessed. With all my heart, love from all of us.
Shubho jonmodin! Onek onek shuvo kamona. Tomar jonno onek bhalobasha. Allah tomake shob shomoy bhalo rakhuk. Tumi amar shobcheye kacher manush. Onek bhalo theko, hashi khushi theko. Eid er shubhechha. Notun bochorer shubhechha. Ami tomake onek bhalobashi. Dua roilo. Apu, bhaiya, bondhu, dost.
শুভ জন্মদিন! তোমার জন্য অনেক অনেক ভালোবাসা ও শুভকামনা। আল্লাহ তোমাকে সবসময় ভালো রাখুক। তোমার আগামী দিনগুলো সুন্দর হোক। তোমার সব স্বপ্ন পূরণ হোক। জীবনের প্রতিটি দিন আনন্দে কাটুক। তুমি আমার সবচেয়ে কাছের মানুষ। অনেক ভালো থেকো, হাসিখুশি থেকো। ঈদ মোবারক! নতুন বছরের শুভেচ্ছা। শুভ বিবাহবার্ষিকী। অভিনন্দন! আমি তোমাকে অনেক ভালোবাসি। ধন্যবাদ আম্মু, আব্বু, আপু, ভাইয়া, বন্ধু। দোয়া রইলো।
😊 🎂 🎉 ❤️ 🌸 💐 🌻 🥳 😍 💖 ✨ 🎁 🌹 💕 🙏 😘`;

  // ---- Compressor: guesses each next bit from the letters before it ----
  // (context mixing + arithmetic coding; whole numbers and + - * / only, so every
  // browser gets the same result)
  const CURVE = [1, 2, 3, 6, 10, 16, 27, 45, 73, 120, 194, 310, 488, 747, 1101, 1546, 2047, 2549, 2994, 3348, 3607, 3785, 3901, 3975, 4022, 4050, 4068, 4079, 4085, 4089, 4092, 4093, 4094];
  const squash = (d) => {
    if (d > 2047) return 4095;
    if (d < -2047) return 1;
    const w = d & 127, i = (d >> 7) + 16;
    return (CURVE[i] * (128 - w) + CURVE[i + 1] * w + 64) >> 7;
  };
  let stretch = null;
  function makeStretch() {
    stretch = new Int16Array(4096).fill(2047);
    let next = 0;
    for (let x = -2047; x <= 2047; x += 1) { const v = squash(x); for (; next <= v; next += 1) stretch[next] = x; }
  }
  const mix = (a, b) => Math.imul(a ^ (b + 0x9e3779b9 | 0), 0x2c9277b5) ^ (a >>> 15);

  function model() {
    if (!stretch) makeStretch();
    const BITS = 18, INPUTS = 7;
    const chance = new Uint16Array(1 << BITS).fill(32768), seen = new Uint8Array(1 << BITS);
    const weight = new Float64Array(INPUTS).fill(.2), signal = new Float64Array(INPUTS);
    const slot = new Int32Array(INPUTS), context = new Int32Array(INPUTS);
    let partial = 1, guess = 2048, word = 0, wordBefore = 0;
    let past = [0, 0, 0, 0, 0, 0];

    const look = () => {
      let x = 0;
      context[0] = 0;
      for (let i = 1; i <= 4; i += 1) { x = mix(x + i, past[i - 1] + 1); context[i] = x; }
      context[5] = mix(mix(x, past[4] + 7), past[5] + 11);
      context[6] = mix(word + 77, wordBefore);
    };
    look();

    return {
      // Chance (1 to 4094, out of 4096) that the next bit is 1.
      predict() {
        let sum = 0;
        for (let i = 0; i < INPUTS; i += 1) {
          const k = mix(context[i] + i * 0x1000193, partial) >>> (32 - BITS);
          slot[i] = k;
          signal[i] = seen[k] ? stretch[chance[k] >>> 4] : 0;
          sum += weight[i] * signal[i];
        }
        guess = squash(Math.max(-2047, Math.min(2047, Math.trunc(sum))));
        guess = Math.max(1, Math.min(4094, guess));
        return guess;
      },
      learn(bit) {
        const error = (bit * 4096 - guess) * 1e-8, target = bit ? 65535 : 0;
        for (let i = 0; i < INPUTS; i += 1) {
          weight[i] += signal[i] * error;
          const k = slot[i];
          chance[k] += Math.trunc((target - chance[k]) / (seen[k] + 1.3));
          if (seen[k] < 60) seen[k] += 1;
        }
        partial = partial * 2 + bit;
        if (partial < 256) return;
        const byte = partial & 255;
        partial = 1;
        past = [byte, past[0], past[1], past[2], past[3], past[4]];
        const lower = byte > 64 && byte < 91 ? byte + 32 : byte;
        if (lower > 96 && lower < 123 || byte > 127) word = mix(word, lower);
        else if (word) { wordBefore = word; word = 0; }
        look();
      }
    };
  }

  const readPrimer = (m) => {
    for (const byte of new TextEncoder().encode(PRIMER)) for (let i = 7; i >= 0; i -= 1) { m.predict(); m.learn(byte >> i & 1); }
    return m;
  };

  function squeeze(text) {
    const m = readPrimer(model());
    const out = [];
    let low = 0, high = 0xffffffff;
    for (const byte of [...new TextEncoder().encode(text), 0]) {
      for (let i = 7; i >= 0; i -= 1) {
        const bit = byte >> i & 1;
        const middle = low + Math.floor((high - low) / 4096) * m.predict();
        if (bit) high = middle; else low = middle + 1;
        m.learn(bit);
        while ((low ^ high) >>> 24 === 0) { out.push(high >>> 24); low = low << 8 >>> 0; high = (high << 8 | 255) >>> 0; }
      }
    }
    // End with as few bytes as possible; missing bytes are read back as zero.
    for (let n = 1; n <= 4; n += 1) {
      const step = 2 ** ((4 - n) * 8), value = Math.ceil(low / step) * step;
      if (value > high) continue;
      for (let i = 0; i < n; i += 1) out.push(Math.floor(value / 2 ** (24 - 8 * i)) & 255);
      break;
    }
    while (out[out.length - 1] === 0) out.pop();
    return out;
  }

  function unsqueeze(bytes) {
    const m = readPrimer(model());
    const out = [];
    let low = 0, high = 0xffffffff, value = 0, at = 0;
    const next = () => bytes[at++] || 0;
    for (let i = 0; i < 4; i += 1) value = (value << 8 | next()) >>> 0;
    while (out.length < 6000) {
      let byte = 0;
      for (let i = 0; i < 8; i += 1) {
        const middle = low + Math.floor((high - low) / 4096) * m.predict();
        const bit = value <= middle ? 1 : 0;
        if (bit) high = middle; else low = middle + 1;
        m.learn(bit);
        byte = byte * 2 + bit;
        while ((low ^ high) >>> 24 === 0) { low = low << 8 >>> 0; high = (high << 8 | 255) >>> 0; value = (value << 8 | next()) >>> 0; }
      }
      if (byte === 0) return new TextDecoder().decode(new Uint8Array(out));
      out.push(byte);
    }
    return null;
  }

  // ---- Base64 that is safe in a link ----
  const toText = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const toBytes = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (ch) => ch.charCodeAt(0));

  // ---- Packed links ----
  const SPLIT = '\u0001';
  const clean = (value) => String(value || '').replace(/[\u0000\u0001]/g, '');

  // "4" + settings and words + "w", or "5" + YouTube id + settings and words + "w".
  // The last letter protects the link: chat apps sometimes drop a "-" or "_" from
  // the end, and it shows when a link was cut.
  function pack(wish) {
    const pick = (name) => Math.max(0, LISTS[name].indexOf(wish[name]));
    const settings = [pick('flower') << 4 | pick('palette'), pick('occasion') << 3 | pick('font'), pick('music') << 4];
    const words = [wish.to, wish.from, wish.message, wish.customOccasion, wish.yt && wish.ytStart ? String(wish.ytStart) : ''].map(clean);
    while (words.length > 3 && !words[words.length - 1]) words.pop();
    return `${wish.yt ? `5${wish.yt}` : 4}${toText([...settings, ...squeeze(words.join(SPLIT))])}w`;
  }

  function unpack(token) {
    try {
      const parts = String(token).match(/^(?:4|5([A-Za-z0-9_-]{11}))([A-Za-z0-9_-]+)w$/);
      if (!parts) return null;
      const [, yt, body] = parts;
      const bytes = toBytes(body);
      const text = unsqueeze(bytes.subarray(3));
      if (text === null) return null;
      const [to, from, message, customOccasion = '', ytStart = ''] = text.split(SPLIT);
      return {
        to, from, message, customOccasion,
        flower: LISTS.flower[bytes[0] >> 4], palette: LISTS.palette[bytes[0] & 15],
        occasion: LISTS.occasion[bytes[1] >> 3], font: LISTS.font[bytes[1] & 7], music: LISTS.music[bytes[2] >> 4],
        ...(yt ? { yt, ytStart: Number(ytStart) || 0 } : {})
      };
    } catch (_) { return null; }
  }

  // Links made before December 2026: #wish= + Base64 of plain JSON.
  function unpackOld(token) {
    try { return JSON.parse(new TextDecoder().decode(toBytes(token))); } catch (_) { return null; }
  }

  // Reads the part after "#". Returns the wish data, or null.
  function readHash(hash) {
    const old = String(hash).match(/^#wish=([A-Za-z0-9_-]+)$/);
    return old ? unpackOld(old[1]) : unpack(String(hash).slice(1));
  }
  const isWishHash = (hash) => /^#(wish=|[45][A-Za-z0-9_-]{8,})/.test(hash);

  // ---- Short links ----

  // Free, no key. It keeps a copy of each link, and so of the wish inside it.
  // Set this to '' to do without it: links get longer, but go through nobody else.
  const SHORTENER = 'https://is.gd/create.php?format=json&url=';

  const CODE = /^\/([2-9A-HJ-NP-Za-km-z]{7})$/;
  const ownServer = () => document.querySelector('meta[name="bloomwish-api"]')?.content || '';
  const isOnline = () => location.protocol === 'https:'; // a copy on your own computer cannot be shortened

  // JSON from an address, or null if it fails or takes too long.
  async function ask(url, options) {
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), 6000);
    try {
      const response = await fetch(url, { ...options, signal: stop.signal });
      return response.ok ? await response.json() : null;
    } catch (_) { return null; } finally { clearTimeout(timer); }
  }

  async function save(wish) {
    if (!ownServer()) return '';
    const answer = await ask(ownServer(), { method: 'POST', body: JSON.stringify(wish) });
    return /^https?:\/\//.test(answer?.url) ? answer.url : '';
  }

  // True when making a link sends the wish to is.gd. The page says so next to the button.
  const usesShortener = () => Boolean(SHORTENER) && isOnline() && !ownServer();

  async function shorten(long) {
    if (!usesShortener()) return '';
    const answer = await ask(SHORTENER + encodeURIComponent(long));
    return /^https:\/\/is\.gd\/\w+$/.test(answer?.shorturl) ? answer.shorturl : '';
  }

  function packedUrl(wish) {
    const url = new URL(location.href);
    if (CODE.test(url.pathname)) url.pathname = '/';
    url.search = '';
    if (url.protocol !== 'file:') url.pathname = url.pathname.replace(/index\.html$/, '');
    url.hash = pack(wish);
    return url.href;
  }

  // The shortest link this site can make.
  // url: the link to send. long: the packed link. by: 'site', 'is.gd' or '' (not shortened).
  let last = null;
  async function create(wish) {
    const key = JSON.stringify(wish);
    if (last?.key === key) return last;
    const long = packedUrl(wish);
    const saved = await save(wish);
    const short = saved || await shorten(long);
    const link = { key, url: short || long, long, by: saved ? 'site' : short ? 'is.gd' : '' };
    if (short) last = link;
    return link;
  }

  window.BloomLinks = Object.freeze({ pack, unpack, readHash, isWishHash, packedUrl, create, usesShortener, isCodePath: (path) => CODE.test(path) });
})();
