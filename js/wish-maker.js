(() => {
  'use strict';

  const FLOWERS = {
    sunflower: { name:'Sunflower', glyph:'🌻', phrase:'full of sunshine', accent:'#e8ad37', bright:'#f6ca64', dark:'#8b5c20', forest:'#254b32', deep:'#10291c', soft:'#3e6a43', leaf:'#78a85d', cream:'#fff7e5', paper:'#fffdf5', ink:'#203b2a', muted:'#71806a', line:'rgba(38,73,48,.14)', glow:'rgba(255,213,112,.22)', petal1:'#fff0a0', petal2:'#ffc52e', petal3:'#e58d18', center:'#68401d', petals:16, petalRx:13, petalRy:34 },
    rose: { name:'Rose', glyph:'🌹', phrase:'filled with love', accent:'#c96d86', bright:'#f0a6b8', dark:'#8f3f59', forest:'#4a2432', deep:'#24121b', soft:'#704052', leaf:'#81966a', cream:'#fff0f3', paper:'#fffafd', ink:'#432634', muted:'#92717c', line:'rgba(120,56,79,.16)', glow:'rgba(231,139,165,.22)', petal1:'#ffdce5', petal2:'#e887a2', petal3:'#a94465', center:'#7b344e', petals:18, petalRx:16, petalRy:29 },
    tulip: { name:'Tulip', glyph:'🌷', phrase:'bright with new beginnings', accent:'#d97961', bright:'#f5b39b', dark:'#9e4b3c', forest:'#4b302b', deep:'#261916', soft:'#815044', leaf:'#83a16e', cream:'#fff2e9', paper:'#fffdf8', ink:'#442a24', muted:'#94776d', line:'rgba(142,75,58,.15)', glow:'rgba(241,157,128,.22)', petal1:'#ffd5c5', petal2:'#ee927b', petal3:'#b95245', center:'#8d4b36', petals:6, petalRx:18, petalRy:38 },
    lily: { name:'Lily', glyph:'🪷', phrase:'graceful in every way', accent:'#c4aa70', bright:'#ead9a7', dark:'#8b7448', forest:'#34483e', deep:'#17241e', soft:'#617b67', leaf:'#86a27c', cream:'#fbf8ec', paper:'#fffef8', ink:'#27372f', muted:'#7f8876', line:'rgba(92,111,83,.15)', glow:'rgba(234,218,166,.2)', petal1:'#fffdf0', petal2:'#eadcb1', petal3:'#c5a76d', center:'#a47a32', petals:6, petalRx:18, petalRy:40 },
    lavender: { name:'Lavender', glyph:'🪻', phrase:'soft as a lovely dream', accent:'#9a83c6', bright:'#c7b6e8', dark:'#65518e', forest:'#3d3158', deep:'#1c172b', soft:'#655581', leaf:'#879b78', cream:'#f4f0ff', paper:'#fffaff', ink:'#302842', muted:'#817893', line:'rgba(105,83,145,.16)', glow:'rgba(190,166,232,.23)', petal1:'#e9dfff', petal2:'#bba4e5', petal3:'#8066b5', center:'#725a9b', petals:14, petalRx:11, petalRy:28 },
    daisy: { name:'Daisy', glyph:'🌼', phrase:'bright with little joys', accent:'#d9b94e', bright:'#f5df83', dark:'#a1862d', forest:'#3b4a32', deep:'#1c2818', soft:'#627849', leaf:'#8aa66b', cream:'#fffbe9', paper:'#fffef7', ink:'#303d2a', muted:'#81856d', line:'rgba(116,111,54,.16)', glow:'rgba(246,221,123,.22)', petal1:'#fffef0', petal2:'#f5e28a', petal3:'#d2b648', center:'#b67a27', petals:20, petalRx:9, petalRy:29 },
    cherry: { name:'Cherry blossom', glyph:'🌸', phrase:'gentle as spring', accent:'#d984a5', bright:'#f5bfd1', dark:'#a65076', forest:'#4a2d3c', deep:'#241720', soft:'#75475d', leaf:'#8da17c', cream:'#fff1f6', paper:'#fffafd', ink:'#432938', muted:'#947c89', line:'rgba(159,83,119,.15)', glow:'rgba(244,174,201,.22)', petal1:'#fff0f5', petal2:'#f5b6ce', petal3:'#d77d9f', center:'#bd8a4d', petals:5, petalRx:18, petalRy:24 },
    hydrangea: { name:'Hydrangea', glyph:'💠', phrase:'as lovely as a summer sky', accent:'#7199c9', bright:'#a9c9ed', dark:'#456b9e', forest:'#263f5a', deep:'#122237', soft:'#426486', leaf:'#819d83', cream:'#eef5ff', paper:'#fbfdff', ink:'#24384d', muted:'#71869a', line:'rgba(66,107,158,.16)', glow:'rgba(146,190,234,.24)', petal1:'#e8f3ff', petal2:'#a9c9ed', petal3:'#668fc4', center:'#5679a6', petals:12, petalRx:12, petalRy:24 }
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const DEFAULT = { v:1, to:'', from:'', message:'', flower:'sunflower' };
  const flowerName = (id) => FLOWERS[id] ? FLOWERS[id].name : FLOWERS.sunflower.name;

  function safeWish(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const flower = Object.prototype.hasOwnProperty.call(FLOWERS, raw.flower) ? raw.flower : 'sunflower';
    const to = String(raw.to || '').trim().slice(0, 60);
    const from = String(raw.from || '').trim().slice(0, 60);
    const message = String(raw.message || '').trim().slice(0, 900);
    if (!to || !from || !message) return null;
    return { v:1, to, from, message, flower };
  }

  function encodeWish(wish) {
    const bytes = new TextEncoder().encode(JSON.stringify(wish));
    let binary = '';
    for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function decodeWish(token) {
    try {
      const normalized = token.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
      const binary = atob(padded);
      const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
      return safeWish(JSON.parse(new TextDecoder().decode(bytes)));
    } catch (_) { return null; }
  }

  function readWishFromLocation() {
    const match = location.hash.match(/^#wish=([A-Za-z0-9_-]+)$/);
    return match ? decodeWish(match[1]) : null;
  }

  function shareUrl(wish) {
    const url = new URL(location.href);
    url.hash = `wish=${encodeWish(wish)}`;
    return url.href;
  }

  function applyVars(target, theme) {
    const vars = {
      '--forest':theme.forest, '--forest-deep':theme.deep, '--forest-soft':theme.soft,
      '--leaf':theme.leaf, '--gold':theme.accent, '--gold-bright':theme.bright,
      '--cream':theme.cream, '--paper':theme.paper, '--ink':theme.ink,
      '--muted':theme.muted, '--line':theme.line, '--theme-glow':theme.glow,
      '--theme-accent-dark':theme.dark, '--flower-petal-1':theme.petal1,
      '--flower-petal-2':theme.petal2, '--flower-petal-3':theme.petal3,
      '--flower-center':theme.center
    };
    Object.entries(vars).forEach(([key, value]) => target.style.setProperty(key, value));
  }

  function flowerSvg(theme) {
    const n = theme.petals;
    const petals = [];
    for (let i = 0; i < n; i += 1) {
      const angle = (360 / n) * i;
      const rx = theme.petalRx;
      const ry = theme.petalRy;
      const y = 100 - ry * .72;
      petals.push(`<ellipse cx="100" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${angle} 100 100)" fill="url(#petalGradient)" stroke="${theme.petal3}" stroke-opacity=".38" stroke-width="1.1"/>`);
    }
    const dots = Array.from({length:22}, (_, i) => {
      const a = i * 2.39996, r = 23 * Math.sqrt(i / 22);
      return `<circle cx="${100 + Math.cos(a)*r}" cy="${100 + Math.sin(a)*r}" r="1.7" fill="#fff5d8" opacity=".65"/>`;
    }).join('');
    return `<svg viewBox="0 0 200 200" role="img" aria-label="${theme.name} flower"><defs><radialGradient id="petalGradient" cx="35%" cy="22%" r="85%"><stop offset="0" stop-color="${theme.petal1}"/><stop offset=".58" stop-color="${theme.petal2}"/><stop offset="1" stop-color="${theme.petal3}"/></radialGradient><radialGradient id="centerGradient" cx="35%" cy="28%"><stop offset="0" stop-color="#f7dfad"/><stop offset=".45" stop-color="${theme.center}"/><stop offset="1" stop-color="#3a2a23"/></radialGradient></defs><g>${petals.join('')}</g><circle cx="100" cy="100" r="31" fill="url(#centerGradient)" stroke="${theme.center}" stroke-width="2"/>${dots}</svg>`;
  }

  function updateFlowerArtwork(theme) {
    const heroFlower = $('.art-sunflower');
    const coverFlower = $('.cover-flower');
    if (heroFlower) heroFlower.innerHTML = flowerSvg(theme);
    if (coverFlower) coverFlower.innerHTML = flowerSvg(theme);
    const glyphTargets = ['.brand-flower', '.cake-flower', '.finale-mark', '.letter-topline span:last-child'];
    glyphTargets.forEach(selector => $$(selector).forEach(el => { el.textContent = theme.glyph; }));
    const heroArt = $('.hero-art');
    if (heroArt) heroArt.setAttribute('aria-label', `Illustration of a ${theme.name.toLowerCase()}`);
  }

  function setPlainText(selector, value) {
    const el = $(selector);
    if (el) el.textContent = value;
  }

  function applyPersonalization(wish) {
    const theme = FLOWERS[wish.flower] || FLOWERS.sunflower;
    window.BloomWishConfig = { ...wish, theme, flowerName:theme.name };
    document.documentElement.dataset.flower = wish.flower;
    applyVars(document.documentElement, theme);
    document.body.classList.remove('builder-view');
    document.body.classList.add('wish-view');
    document.title = `${wish.to} — A Birthday Wish in Bloom | BloomWish`;
    const description = $('meta[name="description"]');
    if (description) description.content = `A personal birthday experience for ${wish.to}, made with ${theme.name.toLowerCase()} flowers.`;

    setPlainText('.brand span:last-child', 'BLOOMWISH');
    const brand = $('.site-header .brand');
    if (brand) brand.setAttribute('aria-label', 'BloomWish home');
    const eyebrow = $('.hero-copy .eyebrow');
    if (eyebrow) {
      const line = $('.eyebrow-line', eyebrow);
      eyebrow.textContent = '';
      if (line) eyebrow.appendChild(line);
      eyebrow.appendChild(document.createTextNode(` A LITTLE EXPERIENCE, MADE FOR ${wish.to.toUpperCase()}`));
    }
    setPlainText('.hero-description', `A little world of thoughtful details, flowers and unexpected joy — made to celebrate ${wish.to}.`);
    const signoff = $('.hero-signoff');
    if (signoff) {
      const dot = $('.signoff-dot', signoff);
      signoff.textContent = '';
      if (dot) signoff.appendChild(dot);
      signoff.appendChild(document.createTextNode(` Made with love, ${wish.from}`));
    }
    setPlainText('.mini-letter span', `FOR ${wish.to.toUpperCase()}`);
    setPlainText('.letter-greeting', `Dear ${wish.to},`);
    const letterMessages = $$('.letter-message');
    if (letterMessages[0]) { letterMessages[0].textContent = wish.message; letterMessages[0].style.whiteSpace = 'pre-wrap'; }
    if (letterMessages[1]) letterMessages[1].hidden = true;
    setPlainText('.letter-signature', `With love, ${wish.from}`);
    setPlainText('.cover-name', wish.to);
    setPlainText('.cover-label', 'A LITTLE CARD FOR');
    setPlainText('.finale-signature', `With love, ${wish.from}`);
    setPlainText('#footerCreditText', `MADE WITH CARE BY ${wish.from.toUpperCase()}`);
    setPlainText('.adventure-copy > p', `Run through a bright, living flower field as a cheerful little ${theme.name.toLowerCase()}. Jump over rocks and rolling logs, slide beneath low branches, collect glowing seeds and celebrate every new milestone with ${wish.to}.`);
    setPlainText('.footer-brand span:last-child', 'BLOOMWISH');
    const finale = $('#finaleTitle');
    if (finale) {
      const firstText = Array.from(finale.childNodes).find(n => n.nodeType === Node.TEXT_NODE);
      const emphasis = $('em', finale);
      if (firstText) firstText.textContent = 'May your year be';
      if (emphasis) emphasis.textContent = `${theme.phrase}, ${wish.to}.`;
    }
    const gameBrand = $('.game-brand small');
    if (gameBrand) gameBrand.textContent = `A ${theme.name.toUpperCase()}-INSPIRED BIRTHDAY QUEST`;
    const gameIntro = $('#gameIntro p');
    if (gameIntro) gameIntro.textContent = `Guide a cheerful little ${theme.name.toLowerCase()} through a living field made for ${wish.to}. Leap over rocks and rolling logs, slide beneath low branches, and collect seeds to celebrate at 20, 100, 150, 200 and every milestone beyond.`;
    updateFlowerArtwork(theme);
    const milestoneFlower = $('.seed-milestone-flower');
    if (milestoneFlower) milestoneFlower.textContent = theme.glyph;
    window.dispatchEvent(new CustomEvent('bloomwish:personalized', { detail:wish }));
  }

  function applyBuilderMode(message = '') {
    window.BloomWishConfig = { ...DEFAULT, theme:FLOWERS.sunflower, flowerName:FLOWERS.sunflower.name };
    document.documentElement.dataset.flower = 'sunflower';
    applyVars(document.documentElement, FLOWERS.sunflower);
    document.body.classList.remove('wish-view');
    document.body.classList.add('builder-view');
    const status = $('#builderStatus');
    if (status) status.textContent = message;
    document.title = 'BloomWish — Make Someone’s Day Bloom';
    updateBuilderPreview();
  }

  let selectedFlower = 'sunflower';
  function currentFormWish() {
    return {
      v:1,
      to:$('#wishTo')?.value.trim() || '',
      from:$('#wishFrom')?.value.trim() || '',
      message:$('#wishMessage')?.value.trim() || '',
      flower:selectedFlower
    };
  }

  function updateBuilderPreview() {
    const wish = currentFormWish();
    const theme = FLOWERS[selectedFlower] || FLOWERS.sunflower;
    const card = $('#wishPreviewCard');
    if (card) { card.dataset.flower = selectedFlower; applyVars(card, theme); }
    setPlainText('#previewFlower', theme.glyph);
    setPlainText('#previewTo', wish.to || 'Someone special');
    setPlainText('#previewMessage', wish.message || 'Your thoughtful words will appear here. Make them smile.');
    setPlainText('#previewFrom', wish.from || 'Your name');
    const counter = $('#messageCount');
    if (counter) counter.textContent = String($('#wishMessage')?.value.length || 0);
  }

  function toast(message) {
    const el = $('#bloomwishToast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-visible');
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => el.classList.remove('is-visible'), 2600);
  }

  async function copyText(value) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch (_) { /* use the selection fallback */ }
    const field = document.createElement('textarea');
    field.value = value;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed'; field.style.opacity = '0'; field.style.pointerEvents = 'none';
    document.body.appendChild(field); field.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    field.remove();
    return ok;
  }

  async function shareCurrentWish() {
    const wish = readWishFromLocation();
    if (!wish) return;
    const url = shareUrl(wish);
    if (navigator.share) {
      try { await navigator.share({ title:`A birthday wish for ${wish.to}`, text:`A little birthday world made for ${wish.to}.`, url }); return; }
      catch (err) { if (err && err.name === 'AbortError') return; }
    }
    const copied = await copyText(url);
    toast(copied ? 'Your birthday link has been copied!' : 'Copy the page address from your browser to share it.');
  }

  function showWishPage(wish) {
    applyPersonalization(wish);
    window.scrollTo({ top:0, behavior:'auto' });
  }

  function showBuilder(message = '') {
    applyBuilderMode(message);
    window.scrollTo({ top:0, behavior:'auto' });
  }

  function init() {
    const form = $('#wishForm');
    const flowerButtons = $$('.flower-choice');
    const initial = readWishFromLocation();
    if (initial) showWishPage(initial);
    else showBuilder(location.hash ? 'That wish link could not be read. Please create a new wish.' : '');

    flowerButtons.forEach(button => {
      button.addEventListener('click', () => {
        selectedFlower = button.dataset.flower in FLOWERS ? button.dataset.flower : 'sunflower';
        flowerButtons.forEach(item => {
          const active = item === button;
          item.classList.toggle('is-selected', active);
          item.setAttribute('aria-pressed', String(active));
        });
        updateBuilderPreview();
      });
    });

    ['#wishTo','#wishFrom','#wishMessage'].forEach(selector => $(selector)?.addEventListener('input', updateBuilderPreview));
    form?.addEventListener('submit', async event => {
      event.preventDefault();
      const wish = safeWish(currentFormWish());
      if (!wish) {
        const status = $('#builderStatus');
        if (status) status.textContent = 'Please complete all three text fields before creating your wish.';
        return;
      }
      const url = shareUrl(wish);
      history.pushState({ bloomWish:true }, '', url);
      showWishPage(wish);
      const copied = await copyText(url);
      toast(copied ? 'Your wish is ready — the share link is copied!' : 'Your wish is ready. Tap “Share wish” to send it.');
    });

    $('#shareWishButton')?.addEventListener('click', shareCurrentWish);
    const makeOwn = () => {
      history.pushState({ bloomWishBuilder:true }, '', `${location.pathname}${location.search}`);
      showBuilder();
    };
    $('#makeYourOwnButton')?.addEventListener('click', event => { event.preventDefault(); makeOwn(); });
    $('#createAnotherWish')?.addEventListener('click', event => { event.preventDefault(); makeOwn(); });

    window.addEventListener('popstate', () => {
      const wish = readWishFromLocation();
      if (wish) showWishPage(wish); else showBuilder();
    });
    window.addEventListener('hashchange', () => {
      const wish = readWishFromLocation();
      if (wish) showWishPage(wish); else showBuilder();
    });
    updateBuilderPreview();
  }

  // Expose only the small public API useful for browser QA and extensions.
  window.BloomWish = Object.freeze({
    themes: Object.freeze(Object.keys(FLOWERS)),
    createShareUrl: (raw) => { const wish = safeWish(raw); return wish ? shareUrl(wish) : null; },
    decode: decodeWish,
    getCurrentWish: readWishFromLocation
  });
  const initialWish = readWishFromLocation();
  const initialFlower = initialWish?.flower || 'sunflower';
  document.documentElement.dataset.flower = initialFlower;
  if (initialWish && document.body) { document.body.classList.remove('builder-view'); document.body.classList.add('wish-view'); }
  window.BloomWishConfig = initialWish
    ? { ...initialWish, theme:FLOWERS[initialFlower], flowerName:FLOWERS[initialFlower].name }
    : { ...DEFAULT, theme:FLOWERS.sunflower, flowerName:FLOWERS.sunflower.name };
  applyVars(document.documentElement, FLOWERS[initialFlower]);
  document.addEventListener('DOMContentLoaded', init, { once:true });
})();
