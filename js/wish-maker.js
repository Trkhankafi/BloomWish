/*
 * BloomWish: makes a wish, and shows a wish.
 * The choices are in choices.js, links in links.js, the garden in garden.js.
 * Words people type are only ever added with textContent, never as HTML.
 */
(() => {
  'use strict';

  const { FLOWERS, OCCASIONS, PALETTES, FONTS, MUSIC } = window.BloomChoices;
  const Links = window.BloomLinks;
  const $ = (id) => document.getElementById(id);
  const $$ = (selector, from = document) => Array.from(from.querySelectorAll(selector));
  const own = (group, key) => Object.prototype.hasOwnProperty.call(group, key);
  const root = document.documentElement;
  const still = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  // ---------- Wishes ----------

  // Checks a wish from a form or a link. Returns a clean copy, or null.
  function safeWish(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const words = (value, max) => String(value || '').trim().slice(0, max);
    const occasion = own(OCCASIONS, raw.occasion) ? raw.occasion : 'birthday';
    const wish = {
      to: words(raw.to, 60), from: words(raw.from, 60), message: words(raw.message, 900),
      flower: own(FLOWERS, raw.flower) ? raw.flower : 'sunflower',
      occasion,
      customOccasion: occasion === 'custom' ? words(raw.customOccasion, 45).replace(/\s+/g, ' ') : '',
      palette: own(PALETTES, raw.palette) ? raw.palette : 'auto',
      font: own(FONTS, raw.font) ? raw.font : 'editorial' // what links without a font always used
    };
    if (!wish.to || !wish.from || !wish.message || (occasion === 'custom' && !wish.customOccasion)) return null;
    if (own(MUSIC, raw.music) && raw.music !== 'occasion') wish.music = raw.music;
    // A YouTube song: an 11-character video id and a start time in seconds.
    if (typeof raw.yt === 'string' && /^[A-Za-z0-9_-]{11}$/.test(raw.yt)) {
      wish.yt = raw.yt;
      const start = Math.floor(Number(raw.ytStart) || 0);
      if (start > 0) wish.ytStart = Math.min(start, 36000);
    }
    return wish;
  }

  function occasionOf(wish) {
    const occasion = OCCASIONS[wish.occasion] || OCCASIONS.birthday;
    return wish.occasion === 'custom' ? { ...occasion, greeting: `${occasion.greeting} ${wish.customOccasion || 'your special day'}` } : occasion;
  }

  const light = (hex) => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11; };
  function coloursOf(wish) {
    const from = [PALETTES[wish.palette], OCCASIONS[wish.occasion], FLOWERS[wish.flower]].find((set) => set?.sky) || FLOWERS.sunflower;
    return { sky: from.sky, text: from.text, night: Boolean(from.night), ink: light(from.sky) < light(from.text) ? from.sky : from.text };
  }

  function paint(wish) {
    const flower = FLOWERS[wish.flower] || FLOWERS.sunflower;
    const font = FONTS[wish.font] || FONTS.modern;
    const c = coloursOf(wish);
    Object.assign(root.dataset, { flower: wish.flower, occasion: wish.occasion, palette: wish.palette, font: wish.font, night: String(c.night), sky: light(c.sky) < light(c.text) ? 'dark' : 'light' });
    const values = {
      '--sky': c.sky, '--text': c.text, '--ink': c.ink,
      '--panel': flower.panel, '--petal-1': flower.petals[0], '--petal-2': flower.petals[1], '--petal-3': flower.petals[2], '--on-petal': light(flower.petals[2]) > 128 ? '#2a1708' : '#fff',
      '--lawn': window.BloomGarden?.lawn(c.night) || '#2c5a1d',
      '--display': font.display, '--display-weight': font.weight, '--display-style': font.style || 'normal',
      '--letter': font.letter, '--letter-weight': font.letterWeight, '--letter-size': font.size
    };
    for (const [name, value] of Object.entries(values)) root.style.setProperty(name, value);
    const bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.content = c.sky;
    return c;
  }

  // The wish this page was opened with, if any.
  function wishFromPage() {
    if (Links.isCodePath(location.pathname)) {
      try { return safeWish(JSON.parse($('wishData').textContent)); } catch (_) { return null; }
    }
    return Links.isWishHash(location.hash) ? safeWish(Links.readHash(location.hash)) : null;
  }
  const homePath = () => (Links.isCodePath(location.pathname) ? '/' : location.pathname);

  // A cut flower. Small ones are for buttons and the logo.
  const flowerArt = (key, small) => `<img src="./img/flowers/${key}${small ? '-s' : ''}.webp?v=4" alt="" decoding="async" draggable="false">`;
  const setText = (id, value) => { const el = $(id); if (el) el.textContent = value; };

  function toast(message) {
    const el = $('bloomwishToast');
    el.textContent = message;
    el.classList.add('is-visible');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove('is-visible'), 3200);
  }

  async function copyText(value) {
    try { await navigator.clipboard.writeText(value); return true; } catch (_) { /* older browsers: select and copy */ }
    const field = document.createElement('textarea');
    field.value = value;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    (document.querySelector('dialog[open]') || document.body).appendChild(field);
    field.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
    field.remove();
    return ok;
  }

  // ---------- Making a wish ----------

  let maker = null;           // the garden behind the form
  let previewing = '';        // tune being tried out
  let song = null;            // { id, start } of the YouTube song
  let songPlayer = null;
  let quoteAt = 0;

  const form = () => $('wishForm');
  const picked = (name) => form().elements[name]?.value || '';

  function currentWish() {
    return {
      to: $('wishTo').value.trim(), from: $('wishFrom').value.trim(), message: $('wishMessage').value.trim(),
      occasion: picked('occasion') || 'birthday', customOccasion: $('customOccasion').value.trim(),
      flower: picked('flower') || 'sunflower', palette: picked('palette') || 'auto', font: picked('font') || 'modern',
      music: $('musicChoices').dataset.value || 'occasion',
      ...(song ? { yt: song.id, ytStart: song.start || 0 } : {})
    };
  }

  function buildChoices() {
    $('occasionChoices').innerHTML = Object.entries(OCCASIONS).map(([id, o], i) => `<label class="occasion"><input type="radio" name="occasion" value="${id}"${i ? '' : ' checked'}><span class="occasion-art" style="background-position:${(i % 8) / 7 * 100}% ${Math.floor(i / 8) * 100}%" aria-hidden="true"></span><span>${o.name}</span></label>`).join('');
    const radios = (host, name, group, inside, start) => {
      host.innerHTML = Object.entries(group).map(([id, item]) => `<label class="pick"><input type="radio" name="${name}" value="${id}"${id === start ? ' checked' : ''}>${inside(id, item)}<span class="pick-name">${item.name.replace('&', '&amp;')}</span></label>`).join('');
    };
    radios($('flowerChoices'), 'flower', FLOWERS, (id) => `<span class="pick-art" aria-hidden="true">${flowerArt(id, true)}</span>`, 'sunflower');
    radios($('paletteChoices'), 'palette', PALETTES, (id, p) => `<span class="pick-colour" aria-hidden="true"${p.sky ? ` style="--a:${p.sky};--b:${p.text}"` : ''}><i></i></span>`, 'auto');
    radios($('fontChoices'), 'font', FONTS, (id, f) => `<span class="pick-sample" aria-hidden="true" style='font-family:${f.display};font-weight:${f.weight};font-style:${f.style || 'normal'}'>Hello</span>`, 'modern');
    $('musicChoices').innerHTML = Object.entries(MUSIC).map(([id, m]) => `<button class="pick" type="button" data-music="${id}" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="play" d="M8 5.5v13l11-6.5z"/><path class="pause" d="M7.5 5.5h3.4v13H7.5zM13.1 5.5h3.4v13h-3.4z"/></svg><span class="pick-name">${m.name}</span><small>${m.about}</small></button>`).join('');
  }

  // The sentence: each blank is as wide as its words, and the text shrinks if a line gets too long.
  function fitSentence() {
    const say = document.querySelector('.say');
    if (!say?.clientWidth) return;
    say.style.fontSize = '';
    const base = parseFloat(getComputedStyle(say).fontSize);
    const ruler = document.createElement('span');
    ruler.className = 'say-ruler';
    say.appendChild(ruler);
    $$('.say-field', say).forEach((box) => {
      const field = box.firstElementChild;
      ruler.textContent = field.value || field.placeholder;
      box.style.width = `${(ruler.getBoundingClientRect().width / base + .12).toFixed(3)}em`;
    });
    ruler.remove();
    const widest = Math.max(...$$('.say-line', say).filter((line) => !line.hidden).map((line) => line.scrollWidth));
    if (widest > say.clientWidth) say.style.fontSize = `${Math.max(20, base * say.clientWidth / widest - .5)}px`;
  }

  function showQuote() {
    const quotes = occasionOf(currentWish()).quotes;
    const box = $('wishMessage');
    quoteAt = (quoteAt + quotes.length) % quotes.length;
    box.placeholder = quotes[quoteAt];
    const typed = box.value.trim();
    const suggested = quotes.includes(typed);
    $('useSuggestedQuote').hidden = Boolean(typed);
    $('nextSuggestedQuote').hidden = Boolean(typed) && !suggested;
    $('noteCount').hidden = !typed || suggested;
    setText('messageCount', String(box.value.length));
  }

  let shown = {};
  function refresh(from) {
    const wish = currentWish();
    const c = paint(wish);
    setText('sayArticle', /^[aeiou]/i.test(OCCASIONS[wish.occasion].noun) ? 'An' : 'A');
    setText('sayOccasion', OCCASIONS[wish.occasion].noun);
    $('customOccasionField').hidden = wish.occasion !== 'custom';
    setText('nowFlower', FLOWERS[wish.flower].name);
    setText('nowColour', PALETTES[wish.palette].name);
    setText('nowFont', FONTS[wish.font].name);
    setText('nowMusic', song ? 'YouTube song' : MUSIC[wish.music].name);
    // The automatic colour dot shows what "automatic" means right now.
    const auto = coloursOf({ ...wish, palette: 'auto' });
    const dot = document.querySelector('.pick-colour');
    dot?.style.setProperty('--a', auto.sky); dot?.style.setProperty('--b', auto.text);
    $$('.pick-sample').forEach((el) => { el.textContent = wish.to.split(' ')[0].slice(0, 9) || 'Hello'; });
    if (shown.flower !== wish.flower) $$('.maker .mark-flower').forEach((el) => { el.innerHTML = flowerArt(wish.flower, true); });
    maker?.plant({ flower: wish.flower, night: c.night }, from);
    shown = wish;
    showQuote();
    fitSentence();
  }

  function setMusic(key, play) {
    const value = own(MUSIC, key) ? key : 'occasion';
    $('musicChoices').dataset.value = value;
    previewing = play ? value : '';
    $$('#musicChoices .pick').forEach((button) => {
      const on = button.dataset.music === value;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('is-playing', on && Boolean(previewing));
    });
  }

  function setSong(next) {
    const same = next && song && next.id === song.id && next.start === song.start;
    song = next;
    const typed = $('wishYoutube').value.trim();
    const status = $('ytFieldStatus');
    status.classList.toggle('is-error', Boolean(typed && !song));
    status.textContent = song ? 'This song plays first. They can still switch to the tune above.'
      : typed ? 'That is not a YouTube video link. Copy it again from the Share button on YouTube.' : '';
    $('ytFieldPreview').hidden = !song;
    if (!same) {
      songPlayer?.destroy();
      songPlayer = null;
      if (song && window.BloomYouTube) {
        songPlayer = window.BloomYouTube.create($('ytBuilderFrame'), song, {
          userPlay() { if (previewing) { setMusic($('musicChoices').dataset.value, false); window.BirthdayAudio?.preview(''); } },
          error() { status.classList.add('is-error'); status.textContent = 'YouTube will not play this video here. If it cannot play for them either, the tune above plays instead.'; }
        });
      }
    }
    refresh();
  }

  function selectTab(tab, focus) {
    $$('.tabs [role="tab"]').forEach((item) => {
      const on = item === tab;
      item.setAttribute('aria-selected', String(on));
      item.tabIndex = on ? 0 : -1;
      $(item.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  }

  function firstGap(wish) {
    if (wish.occasion === 'custom' && !wish.customOccasion) return ['customOccasion', 'What are you celebrating?'];
    if (!wish.to) return ['wishTo', 'Who is the wish for? Add their name.'];
    if (!wish.from) return ['wishFrom', 'Add your name, so they know who sent it.'];
    if (!wish.message) return ['wishMessage', 'Write a message, or press “Use these words”.'];
    return null;
  }

  async function submit(event) {
    event.preventDefault();
    const wish = currentWish();
    const gap = firstGap(wish);
    $$('[aria-invalid]', form()).forEach((el) => el.removeAttribute('aria-invalid'));
    setText('builderStatus', gap ? gap[1] : '');
    if (gap) { $(gap[0]).setAttribute('aria-invalid', 'true'); $(gap[0]).focus(); return; }

    const button = $('createWish');
    button.disabled = true;
    button.textContent = 'Making the link';
    if (previewing) { setMusic($('musicChoices').dataset.value, false); window.BirthdayAudio?.preview(''); }
    songPlayer?.pause();
    const safe = safeWish(wish);
    const link = await Links.create(safe);
    button.disabled = false;
    button.textContent = 'Get the link';
    showReady(safe, link);
  }

  let made = null; // the finished wish and its links
  function showReady(wish, link) {
    made = { wish, ...link };
    setText('readyTitle', `${wish.to}’s wish is ready`);
    setText('readyLink', link.url.replace(/^https?:\/\//, ''));
    $('readyLink').classList.toggle('is-long', link.url.length > 60);
setText('readyNote', `Anyone with this link can open the wish. ${{
      site: 'It is saved on this site, so the link can stay short.',
      'is.gd': 'If a chat app blocks is.gd links, copy the full link.',
      '': 'Your words are inside the link itself, so nothing is stored.'
    }[link.by]}`);
    $('copyLong').hidden = link.by !== 'is.gd';
    $('readyArt').innerHTML = flowerArt(wish.flower);
    $('copyLink').textContent = 'Copy link';
    $('sendWhatsApp').href = `https://wa.me/?text=${encodeURIComponent(`${wish.to}, I made this for you: ${link.url}`)}`;
    $('sendOther').hidden = !navigator.share;
    $('ready').showModal();
    $('copyLink').focus();
  }

  const share = async (wish, url) => {
    if (navigator.share) {
      try { await navigator.share({ title: `A wish for ${wish.to}`, text: `${wish.to}, this is for you.`, url }); return; }
      catch (error) { if (error?.name === 'AbortError') return; }
    }
    toast(await copyText(url) ? 'Link copied' : 'Copy the address from your browser to share it.');
  };

  function showMaker(notice = '') {
    current = null;
    document.body.classList.remove('wish-view', 'is-sealed', 'is-opening', 'is-waiting');
    document.body.classList.add('builder-view');
    // Made only here, so that a visitor with a wish does not download it.
    maker ||= window.BloomGarden.create($('makerBed'), {
      flower: picked('flower'), horizon: .69, size: .57, butterflies: 4, air: [.27, .62],
      height: (u) => (innerWidth < 900 ? .8 : u < .56 ? .62 : 1.05) // short under the sentence, tall under the note
    });
    document.title = 'BloomWish: send a wish that blooms';
    if (notice) { const line = document.querySelector('.maker-top p'); line.textContent = notice; line.classList.add('is-notice'); }
    refresh();
    window.scrollTo(0, 0);
    window.dispatchEvent(new CustomEvent('bloomwish:builder'));
  }

  // ---------- Showing a wish ----------

  let current = null;         // the wish on screen
  let hero = null;
  let finale = null;
  let ink = null;             // the butterfly on the letter

  function showWish(wish) {
    current = wish;
    const occasion = occasionOf(wish);
    const c = paint(wish);
    const flower = FLOWERS[wish.flower];
    window.BloomWishConfig = { ...wish, flowerName: flower.name, petals: flower.petals, occasionLabel: OCCASIONS[wish.occasion].noun };

    document.body.classList.remove('builder-view', 'is-opening', 'is-waiting');
    document.body.classList.add('wish-view');
    document.title = `${occasion.greeting}, ${wish.to}`;

    $$('.wish .mark-flower').forEach((el) => { el.innerHTML = flowerArt(wish.flower, true); });
    setText('heroGreeting', occasion.greeting);
    setText('packetHint', `${wish.from} sent you something`);
    setText('packetName', wish.to);
    $('packetFlower').innerHTML = flowerArt(wish.flower);
    setText('letterHello', `Dear ${wish.to},`);
    setText('letterText', wish.message);
    setText('letterFrom', wish.from);
    $('paperFlower').innerHTML = flowerArt(wish.flower);

    const birthday = wish.occasion === 'birthday';
    $('cakeScene').hidden = !birthday;
    $('thought').hidden = birthday;
    $('cakeFlower').innerHTML = flowerArt(wish.flower).repeat(3);
    $('thoughtThings').innerHTML = birthday ? '' : `<img src="./img/occasions/${wish.occasion}.webp?v=4" alt="" loading="lazy" decoding="async">${flowerArt(wish.flower)}`;
    setText('thoughtText', occasion.quotes.find((quote) => quote !== wish.message));
    setText('finaleTitle', occasion.finale);
    setText('finaleFrom', wish.from);

    // Low in the middle, so the name stays readable.
    hero ||= window.BloomGarden.create($('heroBed'), { flower: wish.flower, night: c.night, grown: false, opening: true, horizon: .55, size: .77, butterflies: 5, air: [.24, .74], height: (u) => 1 - .52 * Math.exp(-(((u - .5) / .3) ** 2)) });
    finale ||= window.BloomGarden.create($('finaleBed'), { flower: wish.flower, night: true, late: true, horizon: .68, size: .56, air: [.10, .72] });
    hero.plant({ flower: wish.flower, night: c.night });
    finale.plant({ flower: wish.flower, night: true });
    ink ||= window.BloomButterflies.ink($('paperInk'));
    window.scrollTo(0, 0);
    seal();
    window.dispatchEvent(new CustomEvent('bloomwish:personalized', { detail: window.BloomWishConfig }));
  }

  // Closed: a seed packet in front of bare hills. Everything below waits.
  function seal() {
    hero.clear();
    ink.again();
    document.body.classList.remove('is-opening');
    document.body.classList.add('is-sealed');
    $('openWish').hidden = false;
    $$('.wish > section:not(.hero)').forEach((section) => { section.inert = true; });
    requestAnimationFrame(fitName);
  }

  function open() {
    if (!document.body.classList.contains('is-sealed') || document.body.classList.contains('is-opening')) return;
    window.dispatchEvent(new CustomEvent('bloomwish:opened')); // inside the tap, so music may start
    const packet = $('openWish');
    const done = () => {
      packet.hidden = true;
      document.body.classList.remove('is-sealed', 'is-opening');
      $$('.wish > section').forEach((section) => { section.inert = false; });
      $('readLetter').focus({ preventScroll: true });
    };
    if (still) { hero.grow(); done(); return; }

    document.body.classList.add('is-opening');
    const strip = packet.querySelector('.packet-strip');
    const ease = 'cubic-bezier(.3,0,.2,1)';
    strip.animate([{ transform: 'none' }, { transform: 'translate(46%, -150%) rotate(38deg)', opacity: 1, offset: .7 }, { transform: 'translate(80%, 260%) rotate(120deg)', opacity: 0 }], { duration: 720, easing: ease, fill: 'forwards' });
    const tip = packet.animate([
      { transform: 'none' },
      { transform: 'translateY(-6%) rotate(-4deg)', offset: .16 },
      { transform: 'translate(4%, -20%) rotate(158deg)', offset: .5 },
      { transform: 'translate(4%, -18%) rotate(152deg)', offset: .72 },
      { transform: 'translate(10%, 170%) rotate(190deg)' }
    ], { duration: 2000, delay: 180, easing: ease, fill: 'both' });
    setTimeout(() => {
      const from = packet.getBoundingClientRect(), bed = $('heroBed').getBoundingClientRect();
      hero.sow(from.left + from.width / 2 - bed.left, from.bottom - bed.top - 10, 34);
    }, 980);
    setTimeout(done, 1500);
    tip.finished.then(() => { tip.cancel(); strip.getAnimations().forEach((a) => a.cancel()); }).catch(() => {});
  }

  // Sets the name as large as the space allows. Modern lettering also gets
  // wider or narrower, so short and long names both fill the page.
  function fitName() {
    const name = $('heroName'), words = $('heroWords');
    if (!current || !words.clientWidth) return;
    const text = current.to.split(/\s+/);
    const font = FONTS[current.font];
    const bangla = /[\u0980-\u09ff]/.test(current.to);
    const tall = bangla || font.tall ? 1.32 : .86;
    const room = { w: words.clientWidth, h: words.parentElement.clientHeight * (innerWidth < 700 ? .3 : .345) };
    name.style.lineHeight = tall;

    const width = (lines, stretch) => {
      name.replaceChildren(...lines.map((line) => Object.assign(document.createElement('span'), { textContent: line })));
      name.style.fontSize = '100px';
      name.style.fontStretch = `${stretch}%`;
      return Math.max(...Array.from(name.children, (line) => line.getBoundingClientRect().width)) / 100;
    };
    // Every way to break the name over up to three lines, keeping the evenest one of each length.
    const splits = (parts, n) => {
      if (n === 1) return [[parts.join(' ')]];
      const out = [];
      for (let i = 1; i <= parts.length - n + 1; i += 1) for (const rest of splits(parts.slice(i), n - 1)) out.push([parts.slice(0, i).join(' '), ...rest]);
      return out;
    };
    let best = null;
    for (let n = 1; n <= Math.min(3, text.length); n += 1) {
      const lines = splits(text, n).sort((a, b) => Math.max(...a.map((l) => l.length)) - Math.max(...b.map((l) => l.length)))[0];
      for (const stretch of font.wide ? [125, 110, 100, 90, 80] : [100]) {
        const size = Math.min(room.w / width(lines, stretch), room.h / (n * tall));
        const cover = size * n * Math.min(room.w, width(lines, stretch) * size); // how much of the space it fills
        if (!best || cover > best.cover * 1.02) best = { lines, stretch, size, cover };
      }
    }
    width(best.lines, best.stretch);
    name.style.fontSize = `${Math.floor(best.size * .985)}px`;
    // The packet name is simpler: one size that fits.
    const label = $('packetName');
    label.style.fontSize = '';
    const over = (label.scrollWidth + parseFloat(getComputedStyle(label).paddingRight)) / label.clientWidth;
    if (over > 1) label.style.fontSize = `${Math.max(18, parseFloat(getComputedStyle(label).fontSize) / over)}px`;
  }

  // ---------- Start ----------

  function init() {
    buildChoices();
    setMusic('occasion', false);
    $('linkNote').hidden = !Links.usesShortener();
    const wish = wishFromPage();
    if (wish) showWish(wish);
    else if (Links.isCodePath(location.pathname) || Links.isWishHash(location.hash)) showMaker('We could not open that wish. Check that you have the whole link, or ask for it again. You can also make one here.');
    else showMaker();

    // The form
    form().addEventListener('submit', submit);
    form().addEventListener('change', (event) => {
      const occasion = event.target.name === 'occasion' && event.target.value;
      if (occasion) {
        quoteAt = 0;
        if (previewing) window.BirthdayAudio?.preview(previewing, occasion);
        event.target.parentElement.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
      }
      const box = event.target.closest('.pick')?.getBoundingClientRect();
      refresh(box ? (box.left + box.width / 2) / innerWidth : .5);
      if (occasion === 'custom') $('customOccasion').focus({ preventScroll: true });
    });
    // On a narrow window, a mouse wheel slides the row of occasions.
    $('occasionChoices').addEventListener('wheel', (event) => {
      const row = event.currentTarget;
      const from = row.scrollLeft;
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) row.scrollLeft += event.deltaY;
      if (row.scrollLeft !== from) event.preventDefault();
    }, { passive: false });
    ['wishTo', 'wishFrom', 'customOccasion', 'wishMessage'].forEach((id) => $(id).addEventListener('input', (event) => {
      event.target.removeAttribute('aria-invalid');
      setText('builderStatus', '');
      refresh();
    }));
    $('useSuggestedQuote').addEventListener('click', () => { $('wishMessage').value = $('wishMessage').placeholder; refresh(); $('nextSuggestedQuote').focus(); });
    $('nextSuggestedQuote').addEventListener('click', () => {
      quoteAt += 1;
      const quotes = occasionOf(currentWish()).quotes;
      if ($('wishMessage').value.trim()) $('wishMessage').value = quotes[quoteAt % quotes.length];
      refresh();
    });
    $('musicChoices').addEventListener('click', (event) => {
      const button = event.target.closest('[data-music]');
      if (!button) return;
      setMusic(button.dataset.music, previewing !== button.dataset.music); // press again to stop
      if (previewing) songPlayer?.pause();
      refresh();
      window.BirthdayAudio?.preview(previewing, picked('occasion'));
    });
    let typing = 0;
    $('wishYoutube').addEventListener('input', (event) => {
      clearTimeout(typing);
      typing = setTimeout(() => setSong(window.BloomYouTube?.parse(event.target.value) || null), 350);
    });
    $('ytRemove').addEventListener('click', () => { $('wishYoutube').value = ''; setSong(null); $('wishYoutube').focus(); });

    // The tabs
    const tabs = $$('.tabs [role="tab"]');
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => selectTab(tab));
      tab.addEventListener('keydown', (event) => {
        const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
        if (to === undefined) return;
        event.preventDefault();
        selectTab(tabs[(to + tabs.length) % tabs.length], true);
      });
    });

    // The finished link
    $('copyLink').addEventListener('click', async () => {
      const ok = await copyText(made.url);
      setText('copyLink', ok ? 'Copied' : 'Select the link above to copy it');
      setTimeout(() => setText('copyLink', 'Copy link'), 2400);
    });
    $('copyLong').addEventListener('click', async () => {
      const ok = await copyText(made.long);
      setText('copyLong', ok ? 'Full link copied' : 'Could not copy it');
      setTimeout(() => setText('copyLong', 'Copy the full link'), 2400);
    });
    $('sendOther').addEventListener('click', () => share(made.wish, made.url));
    $('closeReady').addEventListener('click', () => $('ready').close());
    $('ready').addEventListener('click', (event) => { if (event.target === $('ready')) $('ready').close(); });
    $('openMade').addEventListener('click', () => {
      $('ready').close();
      const here = [made.url, made.long].find((url) => new URL(url).origin === location.origin);
      history.pushState({ wish: made.wish }, '', here);
      showWish(made.wish);
    });

    // The wish
    $('openWish').addEventListener('click', open);
    $('readLetter').addEventListener('click', () => $('card').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }));
    $('replayWish').addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      seal();
      window.dispatchEvent(new CustomEvent('bloomwish:sealed'));
      $('openWish').focus({ preventScroll: true });
    });
    $('shareWishButton').addEventListener('click', async () => {
      if (!current) return;
      const wish = current;
      share(wish, Links.isCodePath(location.pathname) ? location.href : (await Links.create(wish)).url);
    });
    const makeOwn = (event) => {
      event.preventDefault();
      history.pushState({}, '', homePath());
      form().reset();
      setMusic('occasion', false);
      setSong(null);
      quoteAt = 0;
      showMaker();
    };
    $('makeYourOwnButton').addEventListener('click', makeOwn);
    $('createAnotherWish').addEventListener('click', makeOwn);

    window.addEventListener('popstate', (event) => {
      const next = event.state?.wish || wishFromPage();
      if (next) showWish(next);
      else if (current) showMaker();
    });
    // Someone pasted another wish link into the same tab.
    window.addEventListener('hashchange', () => { if (Links.isWishHash(location.hash)) { const next = wishFromPage(); if (next) showWish(next); } });

    let resizing = 0;
    window.addEventListener('resize', () => { cancelAnimationFrame(resizing); resizing = requestAnimationFrame(() => { fitSentence(); fitName(); }); });
    document.fonts?.ready.then(() => { fitSentence(); fitName(); });
    document.fonts?.addEventListener?.('loadingdone', () => { fitSentence(); fitName(); });
  }

  // Small public API for tests and browser checks.
  window.BloomWish = Object.freeze({
    themes: Object.freeze(Object.keys(FLOWERS)),
    palettes: Object.freeze(Object.keys(PALETTES)),
    fonts: Object.freeze(Object.keys(FONTS)),
    occasions: Object.freeze(Object.keys(OCCASIONS)),
    safeWish,
    createShareUrl: (raw) => { const wish = safeWish(raw); return wish ? Links.packedUrl(wish) : null; },
    decode: (hash) => safeWish(Links.readHash(hash))
  });

  document.addEventListener('DOMContentLoaded', init, { once: true });
})();
