/*
 * BloomWish short links, for Cloudflare Pages (free plan).
 *
 *   POST /api/wish   saves a wish and answers with its short link
 *   GET  /k7Qm2xR    the normal page, with that wish already inside it
 *
 * Needs one KV namespace bound as WISHES (see DEPLOYMENT_GUIDE.txt).
 * Without it, or on GitHub Pages, the site still works: links are just longer.
 */

// Other sites that may save wishes here, such as a copy on GitHub Pages.
const ALSO_ALLOWED = ['https://trkhankafi.github.io'];

// No look-alikes (0 O, 1 l I) and no vowels, so a code never spells a word.
const LETTERS = '23456789BCDFGHJKMNPQRSTVWXYZbcdfghjkmnpqrstvwxyz';
const CODE = /^\/([2-9A-HJ-NP-Za-km-z]{7})$/;

function newCode() {
  let code = '';
  while (code.length < 7) {
    for (const byte of crypto.getRandomValues(new Uint8Array(16))) {
      if (byte < 256 - (256 % LETTERS.length) && code.length < 7) code += LETTERS[byte % LETTERS.length];
    }
  }
  return code;
}

// Keeps only the known fields, at the lengths the page allows.
function cleanWish(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const words = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
  const wish = { to: words(raw.to, 60), from: words(raw.from, 60), message: words(raw.message, 900) };
  if (!wish.to || !wish.from || !wish.message) return null;
  if (words(raw.customOccasion, 45)) wish.customOccasion = words(raw.customOccasion, 45);
  for (const key of ['flower', 'occasion', 'palette', 'font', 'music']) {
    if (/^[a-z-]{1,24}$/.test(raw[key])) wish[key] = raw[key];
  }
  if (/^[A-Za-z0-9_-]{11}$/.test(raw.yt)) {
    wish.yt = raw.yt;
    if (Number.isInteger(raw.ytStart) && raw.ytStart > 0 && raw.ytStart <= 36000) wish.ytStart = raw.ytStart;
  }
  return wish;
}

async function saveWish(request, env, url) {
  const origin = request.headers.get('Origin');
  const headers = { 'Cache-Control': 'no-store' };
  if (origin && origin !== url.origin) {
    if (!ALSO_ALLOWED.includes(origin)) return Response.json({ error: 'This site may not save wishes here.' }, { status: 403, headers });
    headers['Access-Control-Allow-Origin'] = origin;
  }
  if (request.method !== 'POST') return Response.json({ error: 'Use POST.' }, { status: 405, headers });
  if (!env.WISHES) return Response.json({ error: 'No storage is connected.' }, { status: 503, headers });

  const body = await request.text();
  let wish = null;
  if (body.length <= 8000) { try { wish = cleanWish(JSON.parse(body)); } catch (_) { /* not JSON */ } }
  if (!wish) return Response.json({ error: 'That wish could not be read.' }, { status: 400, headers });

  try {
    let code = newCode();
    while (await env.WISHES.get(code)) code = newCode();
    await env.WISHES.put(code, JSON.stringify(wish));
    return Response.json({ url: `${url.origin}/${code}` }, { status: 201, headers });
  } catch (_) {
    // For example, the free plan's daily limit. The page then makes a longer link instead.
    return Response.json({ error: 'Storage is busy.' }, { status: 503, headers });
  }
}

async function page(env, url, code) {
  const saved = code && env.WISHES ? await env.WISHES.get(code) : null;
  const wish = saved ? JSON.parse(saved) : null;
  const html = await env.ASSETS.fetch(new URL('/', url));

  const set = (attribute, value) => ({ element: (el) => { el.setAttribute(attribute, value); } });
  let out = new HTMLRewriter()
    .on('meta[name="bloomwish-api"]', set('content', env.WISHES ? `${url.origin}/api/wish` : ''))
    .on('meta[property="og:image"]', set('content', `${url.origin}/img/share.jpg`));
  if (wish) {
    // Shown by WhatsApp, Messenger and others next to the link.
    const title = `A wish for ${wish.to}`, about = `${wish.from} made this for you. Open it and watch it bloom.`;
    out = out
      .on('title', { element: (el) => { el.setInnerContent(title); } })
      .on('meta[property="og:title"]', set('content', title))
      .on('meta[property="og:description"], meta[name="description"]', set('content', about))
      .on('script#wishData', { element: (el) => { el.setInnerContent(JSON.stringify(wish).replace(/</g, '\\u003c'), { html: true }); } });
  }

  const response = out.transform(html);
  const headers = new Headers(response.headers);
  if (code) {
    headers.set('Cache-Control', 'private, no-store');
    headers.set('X-Robots-Tag', 'noindex'); // keep personal wishes out of search engines
  }
  return new Response(response.body, { status: code && !wish ? 404 : 200, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/wish') return saveWish(request, env, url);
    const code = url.pathname.match(CODE)?.[1];
    if (code || url.pathname === '/') return page(env, url, code);
    return env.ASSETS.fetch(request);
  }
};
