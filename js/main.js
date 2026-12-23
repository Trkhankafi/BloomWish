(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Twelve candles in two rows on the cake. Each one is a button.
  const candleHost = $('candles');
  const candleCount = 12;
  for (let i = 0; i < candleCount; i += 1) {
    const candle = document.createElement('button');
    const back = i < candleCount / 2, place = i % (candleCount / 2);
    candle.type = 'button';
    candle.className = 'candle';
    candle.style.setProperty('--i', i);
    candle.style.left = `${50 + (back ? 17.6 : 23.4) * (place / 2.5 - 1)}%`; // where the top of the cake is in the picture
    candle.style.top = `${back ? 27.8 : 32.8}%`;
    candle.style.setProperty('--tall', [1, .93, 1.05, .97, 1.03, .95][(i * 5) % 6]);
    candle.innerHTML = '<span class="candle-flame" aria-hidden="true"></span><span class="candle-smoke" aria-hidden="true"></span>';
    candle.addEventListener('click', (event) => { if (!event.detail) extinguishCandle(candle); }); // from the keyboard
    candleHost.appendChild(candle);
  }
  // Blow: a finger or mouse moving across the flames puts them out. The rows overlap,
  // so what counts is how close a flame is, not which button is on top.
  const flames = (x, y) => [...candleHost.querySelectorAll('.candle:not(.is-out)')].map((candle) => {
    const box = candle.getBoundingClientRect();
    return { candle, box, far: Math.hypot(x - box.left - box.width / 2, (y - box.top - box.height * .08) * .7) };
  }).sort((a, b) => a.far - b.far);
  $('cake').addEventListener('pointermove', (event) => {
    for (const { candle, box, far } of flames(event.clientX, event.clientY)) if (far < box.width * .42) extinguishCandle(candle);
  });
  $('cake').addEventListener('click', (event) => {
    if (!event.detail) return;
    const [near] = flames(event.clientX, event.clientY);
    if (near && near.far < near.box.height * 1.2) extinguishCandle(near.candle);
  });

  // Lamps along the wire over the cake.
  const wire = $('lightWire'), bulbs = $('lightBulbs');
  if (wire.getTotalLength) {
    const long = wire.getTotalLength();
    bulbs.innerHTML = Array.from({ length: 15 }, (_, i) => {
      const p = wire.getPointAtLength(long * (i + .5) / 15);
      return `<g style="--i:${i}"><path d="M${p.x} ${p.y}v9" stroke="#1c1430" stroke-width="5"/><circle cx="${p.x}" cy="${p.y + 17}" r="${42 + i * 7 % 13}" fill="url(#bulb)"/></g>`;
    }).join('');
  }

  // Petals that burst when the last candle goes out, and the wish that flies away.
  const fxCanvas = $('ambientFx');
  const fxContext = fxCanvas.getContext('2d');
  let fxParticles = [];
  let fxWish = null;
  let fxFrame = 0;
  let fxLast = 0;

  function resizeFx() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = Math.round(window.innerWidth * dpr);
    fxCanvas.height = Math.round(window.innerHeight * dpr);
    fxContext.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // One petal in the colours of the flower: darker at the foot, light on one side, fine veins.
  function petalPicture([pale, mid, deep], turn) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = 72; c.height = 96;
    g.beginPath(); g.moveTo(36, 94); g.bezierCurveTo(4, 74, -4, 26, 24, 6); g.quadraticCurveTo(36, 12, 46, 4); g.bezierCurveTo(78, 24, 68, 74, 36, 94);
    g.save(); g.clip();
    const base = g.createLinearGradient(0, 96, 10 * turn, 0);
    base.addColorStop(0, deep); base.addColorStop(.42, mid); base.addColorStop(1, turn % 2 ? pale : mid);
    g.fillStyle = base; g.fillRect(0, 0, 72, 96);
    const side = g.createLinearGradient(0, 0, 72, 0);
    side.addColorStop(0, 'rgb(255 255 255 / .42)'); side.addColorStop(.45, 'rgb(255 255 255 / 0)'); side.addColorStop(1, 'rgb(30 0 20 / .26)');
    g.fillStyle = side; g.fillRect(0, 0, 72, 96);
    g.strokeStyle = 'rgb(60 0 20 / .10)'; g.lineWidth = 1.2;
    for (let i = -4; i <= 4; i += 1) { g.beginPath(); g.moveTo(36, 96); g.quadraticCurveTo(36 + i * 9, 50, 36 + i * 7, 2); g.stroke(); }
    g.restore();
    return c;
  }

  function burstPetals(amount, x, y) {
    if (reducedMotion) return;
    const colors = window.BloomWishConfig?.petals || ['#ffe27a', '#ffc414', '#e08a00'];
    const pictures = [0, 1, 2, 3].map((turn) => petalPicture(colors, turn));
    for (let i = 0; i < amount; i += 1) {
      const angle = -Math.PI / 2 + (Math.random() - .5) * 2.3;
      const speed = 380 + Math.random() * 720;
      fxParticles.push({
        x: x + (Math.random() - .5) * 220, y,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        size: 9 + Math.random() * 15, rotation: Math.random() * 6, spin: (Math.random() - .5) * 9,
        flutter: Math.random() * 6, picture: pictures[i % 4], life: 2.4 + Math.random() * 1.8, age: 0
      });
    }
    playFx();
  }

  function playFx() {
    if (fxFrame) return;
    fxLast = performance.now();
    fxFrame = requestAnimationFrame(drawFx);
  }

  function drawFx(now) {
    const dt = Math.min(.04, (now - fxLast) / 1000 || 0);
    fxLast = now;
    fxContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
    fxParticles = fxParticles.filter((p) => p.age < p.life);
    for (const p of fxParticles) {
      p.age += dt;
      p.vy += 620 * dt;
      const drag = Math.pow(p.vy > 0 ? .12 : .35, dt); // petals fall slowly
      p.vx *= drag; p.vy *= drag;
      p.x += (p.vx + Math.sin(p.age * 5 + p.flutter) * 60) * dt;
      p.y += p.vy * dt;
      p.rotation += p.spin * dt;
      fxContext.save();
      fxContext.globalAlpha = Math.min(1, (p.life - p.age) * 2);
      fxContext.translate(p.x, p.y);
      fxContext.rotate(p.rotation);
      fxContext.scale(.35 + .65 * Math.abs(Math.sin(p.age * 4 + p.flutter)), 1);
      fxContext.drawImage(p.picture, -p.size * .75, -p.size, p.size * 1.5, p.size * 2);
      fxContext.restore();
    }
    if (fxWish) {
      fxWish.step(dt);
      if (fxWish.done) fxWish = null; else fxWish.paint(fxContext);
    }
    if (fxParticles.length || fxWish) fxFrame = requestAnimationFrame(drawFx);
    else {
      fxFrame = 0;
      fxContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  // A blue flame with wings comes out of the smoke.
  function releaseWish(x, y) {
    if (reducedMotion) return;
    window.BloomButterflies.load(['flame']).then(() => { fxWish = new window.BloomButterflies.Wish(x, y, window.innerWidth, window.innerHeight); playFx(); });
  }

  resizeFx();
  window.addEventListener('resize', resizeFx, { passive: true });

  // Original, occasion-specific Web Audio instrumentals. No copyrighted songs or external audio files.
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let audioContext = null;
  let masterGain = null;
  let flightGain = null;    // the sounds of the butterfly flight
  const MUTE_KEY = 'bloomwish-muted';
  const readMuted = () => { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch (_) { return false; } };
  let soundEnabled = !readMuted(); // music is on unless this viewer muted it before
  let bus = null;
  let player = null;
  let previewKey = '';
  let previewOccasion = 'birthday';
  let viewerChoice = '';

  const MUSIC_TRACKS = {
    birthday: { name:'Birthday Sparkle', wave:'sine', volume:.052, gap:105, notes:[[523.25,.28],[659.25,.28],[783.99,.42],[659.25,.28],[698.46,.28],[880,.42],[783.99,.52],[659.25,.3],[587.33,.3],[659.25,.55],[523.25,.3],[587.33,.62]], bass:[130.81,146.83,164.81,146.83], harmony:[[261.63,329.63],[329.63,392],[392,493.88],[329.63,392]] },
    anniversary: { name:'Romantic Keepsake', wave:'triangle', volume:.043, gap:185, notes:[[440,.52],[523.25,.62],[587.33,.42],[523.25,.72],[392,.48],[440,.58],[523.25,.46],[698.46,.82],[659.25,.5],[587.33,.62],[523.25,.9],[440,.72]], bass:[110,130.81,146.83,130.81], harmony:[[220,261.63],[261.63,329.63],[293.66,349.23],[261.63,329.63]] },
    wedding: { name:'Everlasting Vows', wave:'sine', volume:.046, gap:210, notes:[[587.33,.62],[659.25,.5],[739.99,.62],[880,.85],[783.99,.55],[739.99,.5],[659.25,.68],[587.33,.55],[659.25,.65],[783.99,.9]], bass:[146.83,164.81,185,164.81], harmony:[[293.66,369.99],[329.63,392],[369.99,440],[329.63,392]] },
    engagement: { name:'A Beautiful Yes', wave:'sine', volume:.05, gap:125, notes:[[392,.3],[493.88,.32],[587.33,.48],[659.25,.38],[587.33,.3],[493.88,.3],[440,.48],[587.33,.7],[659.25,.35],[783.99,.62]], bass:[98,123.47,146.83,123.47], harmony:[[196,246.94],[246.94,293.66],[293.66,369.99],[246.94,293.66]] },
    valentines: { name:'Love Letter', wave:'triangle', volume:.04, gap:220, notes:[[622.25,.58],[698.46,.48],[783.99,.7],[698.46,.5],[622.25,.62],[587.33,.45],[523.25,.82],[587.33,.55],[698.46,.72],[622.25,.9]], bass:[155.56,174.61,196,174.61], harmony:[[311.13,369.99],[349.23,415.3],[392,466.16],[349.23,415.3]] },
    graduation: { name:'New Horizons', wave:'sine', volume:.052, gap:90, notes:[[523.25,.25],[659.25,.25],[783.99,.42],[1046.5,.58],[987.77,.3],[880,.3],[783.99,.5],[880,.28],[987.77,.3],[1174.66,.68]], bass:[130.81,164.81,196,164.81], harmony:[[261.63,329.63],[329.63,392],[392,493.88],[329.63,392]] },
    friendship: { name:'Sunny Side Together', wave:'triangle', volume:.045, gap:135, notes:[[587.33,.25],[659.25,.25],[783.99,.4],[659.25,.28],[587.33,.28],[523.25,.42],[587.33,.28],[659.25,.48],[783.99,.42],[698.46,.6]], bass:[146.83,164.81,196,164.81], harmony:[[293.66,369.99],[329.63,392],[392,493.88],[329.63,392]] },
    'mothers-day': { name:'A Mother’s Embrace', wave:'sine', volume:.04, gap:210, notes:[[523.25,.58],[587.33,.52],[659.25,.72],[587.33,.52],[523.25,.82],[440,.55],[493.88,.55],[523.25,.95]], bass:[130.81,146.83,164.81,146.83], harmony:[[261.63,329.63],[293.66,349.23],[329.63,392],[293.66,349.23]] },
    'fathers-day': { name:'Steady Heart', wave:'triangle', volume:.043, gap:190, notes:[[392,.48],[440,.42],[493.88,.62],[440,.48],[392,.68],[329.63,.48],[392,.5],[440,.82]], bass:[98,110,123.47,110], harmony:[[196,246.94],[220,261.63],[246.94,293.66],[220,261.63]] },
    'new-baby': { name:'Little Lullaby', wave:'sine', volume:.034, gap:260, notes:[[523.25,.72],[659.25,.68],[587.33,.82],[523.25,.95],[440,.72],[493.88,.72],[523.25,1.05],[392,.9]], bass:[130.81,164.81,146.83,130.81], harmony:[[261.63,329.63],[329.63,392],[293.66,349.23],[261.63,329.63]] },
    congratulations: { name:'A Little Fanfare', wave:'sawtooth', volume:.024, gap:95, notes:[[523.25,.22],[659.25,.22],[783.99,.35],[1046.5,.52],[783.99,.22],[880,.22],[1046.5,.55],[1174.66,.68]], bass:[130.81,164.81,196,261.63], harmony:[[261.63,329.63],[329.63,392],[392,493.88],[523.25,659.25]] },
    'thank-you': { name:'Grateful Moments', wave:'triangle', volume:.038, gap:230, notes:[[440,.6],[523.25,.62],[493.88,.52],[440,.72],[392,.55],[440,.55],[523.25,.9],[493.88,.7]], bass:[110,130.81,123.47,110], harmony:[[220,261.63],[261.63,329.63],[246.94,293.66],[220,261.63]] },
    eid: { name:'Moonlit Celebration', wave:'sine', volume:.045, gap:145, notes:[[293.66,.35],[311.13,.28],[369.99,.48],[392,.32],[440,.5],[392,.28],[369.99,.45],[311.13,.3],[293.66,.65],[440,.45],[493.88,.68]], bass:[146.83,155.56,185,196], harmony:[[146.83,220],[155.56,233.08],[185,277.18],[196,293.66]] },
    'new-year': { name:'Fresh Beginnings', wave:'sine', volume:.05, gap:90, notes:[[659.25,.25],[783.99,.25],[880,.42],[1046.5,.5],[880,.28],[987.77,.28],[1174.66,.55],[1046.5,.35],[880,.35],[783.99,.68]], bass:[164.81,196,220,196], harmony:[[329.63,392],[392,493.88],[440,523.25],[392,493.88]] },
    'just-because': { name:'A Little Sunshine', wave:'triangle', volume:.043, gap:150, notes:[[523.25,.32],[587.33,.32],[659.25,.5],[587.33,.32],[523.25,.42],[659.25,.35],[783.99,.58],[698.46,.42],[659.25,.65]], bass:[130.81,146.83,164.81,146.83], harmony:[[261.63,329.63],[293.66,349.23],[329.63,392],[293.66,349.23]] },
    custom: { name:'Your Special Day', wave:'sine', volume:.04, gap:205, notes:[[440,.48],[523.25,.52],[587.33,.65],[523.25,.55],[493.88,.48],[440,.68],[523.25,.82],[587.33,.72]], bass:[110,130.81,146.83,130.81], harmony:[[220,261.63],[261.63,329.63],[293.66,349.23],[261.63,329.63]] }
  };

  function ensureAudio() {
    if (!AudioContextClass) return false;
    if (!audioContext) {
      audioContext = new AudioContextClass();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0.24;
      masterGain.connect(audioContext.destination);
      flightGain = audioContext.createGain();
      flightGain.gain.value = 0.8;
      flightGain.connect(audioContext.destination);
      bus = window.BloomTunes.createBus(audioContext);
    }
    if (audioContext.state === 'suspended' && !document.hidden) audioContext.resume().catch(() => {});
    return true;
  }

  // Short sounds of the page, such as a candle going out.
  function playTone(frequency, duration = 0.16, volume = 0.08, wave = 'sine') {
    if (!soundEnabled || !ensureAudio()) return;
    const start = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, start);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.025);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(masterGain);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.04);
  }

  const inBuilder = () => document.body.classList.contains('builder-view');
  let sealed = false; // the seed packet has not been opened yet, so it stays quiet
  const occasionKey = () => {
    const occasion = window.BloomWishConfig?.occasion || 'birthday';
    return Object.prototype.hasOwnProperty.call(MUSIC_TRACKS, occasion) ? occasion : 'custom';
  };

  // Optional YouTube song chosen by the creator.
  let song = null;          // player control from BloomYouTube
  let songFailed = false;
  let songWanted = false;
  let unlocked = false;     // the viewer has tapped, so sound may start
  const gameOpen = () => document.body.classList.contains('modal-open');
  const tuneLevel = () => (gameOpen() ? 0.42 : 1);   // the tune steps back, so the meadow can be heard
  const hasSong = () => Boolean(window.BloomWishConfig?.yt) && !songFailed;
  const builtInChoice = () => window.BloomWishConfig?.music || 'occasion';
  const choice = () => {
    if (viewerChoice === 'youtube') return hasSong() ? 'youtube' : builtInChoice();
    return viewerChoice || (hasSong() ? 'youtube' : builtInChoice());
  };

  // Which tune should be playing right now ('' for silence).
  function wantedTune() {
    const occasion = occasionKey();
    let key = previewKey;
    if (!key) {
      if (inBuilder() || sealed || !soundEnabled) return '';
      key = choice();
      // The song player is hidden behind the game, so the game uses the built-in tune.
      if (key === 'youtube') { if (!gameOpen()) return ''; key = builtInChoice(); }
    }
    return key === 'occasion' ? `occasion:${previewKey ? previewOccasion : occasion}` : key;
  }

  function syncSong() {
    if (!song) return;
    const want = unlocked && soundEnabled && !inBuilder() && !sealed && !previewKey && !gameOpen() && choice() === 'youtube';
    if (want === songWanted) return;
    songWanted = want;
    if (want) song.play(); else song.pause();
  }

  function stopTune() {
    if (!player) return;
    const { gain } = player;
    const now = audioContext.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.18);
    window.setTimeout(() => gain.disconnect(), 260);
    player = null;
  }

  // Schedule notes slightly ahead of time so the tempo stays steady.
  function schedule() {
    syncSong();
    const id = wantedTune();
    if (player && player.id !== id) stopTune();
    if (!id || !audioContext || audioContext.state !== 'running') return;
    if (!player) {
      const [key, occasion] = id.split(':');
      const tune = window.BloomTunes.compile(key, MUSIC_TRACKS[occasion] || MUSIC_TRACKS.custom);
      const gain = audioContext.createGain();
      gain.gain.value = tuneLevel();
      gain.connect(bus.input);
      player = { id, tune, gain, start: audioContext.currentTime + 0.06, index: 0 };
    }
    const horizon = audioContext.currentTime + 0.5;
    for (;;) {
      const note = player.tune.notes[player.index];
      const when = player.start + note.at;
      if (when > horizon) break;
      if (when >= audioContext.currentTime - 0.05) window.BloomTunes.playNote(audioContext, player.gain, note, when);
      player.index += 1;
      if (player.index >= player.tune.notes.length) {
        player.index = 0;
        player.start += player.tune.length;
      }
    }
  }
  window.setInterval(schedule, 120);
  window.addEventListener('bloomwish:cover', () => { if (player) player.gain.gain.setTargetAtTime(tuneLevel(), audioContext.currentTime, 0.5); });

  function updateSoundButton() {
    [$('soundToggle'), $('gameSound')].forEach((button) => {
      if (!button) return;
      button.setAttribute('aria-pressed', String(soundEnabled));
      button.setAttribute('aria-label', soundEnabled ? 'Mute music and sounds' : 'Play music');
    });
    const select = $('musicSelect');
    if (select) select.value = choice();
    updateSongCard();
  }

  // Song card: shown while their YouTube song is the choice; a small chip brings it back.
  function updateSongCard() {
    const card = $('ytCard');
    const chip = $('ytChip');
    if (!card || !chip) return;
    const showSong = Boolean(song) && !inBuilder() && !songFailed;
    card.hidden = !showSong || choice() !== 'youtube';
    chip.hidden = !showSong || choice() === 'youtube';
  }

  function songHint(text) {
    const hint = $('ytHint');
    if (!hint) return;
    hint.textContent = text || '';
    hint.hidden = !text;
  }

  function setupSong() {
    const config = window.BloomWishConfig || {};
    const select = $('musicSelect');
    const option = select?.querySelector('option[value="youtube"]');
    if (song && song.id !== config.yt) { song.destroy(); song = null; }
    songFailed = false;
    songWanted = false;
    songHint('');
    if (!config.yt || !window.BloomYouTube) {
      option?.remove();
      updateSongCard();
      return;
    }
    const from = config.from || 'someone special';
    if (select && !option) select.insertAdjacentHTML('afterbegin', '<option value="youtube"></option>');
    select.querySelector('option[value="youtube"]').textContent = `${from}’s song`;
    $('ytBy').textContent = `A song from ${from}`;
    $('ytTitle').textContent = 'Loading the song';
    $('ytChipLabel').textContent = `Play ${from}’s song`;
    if (!song) {
      song = window.BloomYouTube.create($('ytFrame'), { id: config.yt, start: config.ytStart || 0 }, {
        ready(title) { $('ytTitle').textContent = title || `${from}’s song`; },
        userPlay() { // they pressed play inside the YouTube player
          unlocked = true;
          viewerChoice = 'youtube';
          songWanted = true;
          if (!soundEnabled) setSoundEnabled(true); else { updateSoundButton(); schedule(); }
          songHint('');
        },
        userPause() { songWanted = false; setSoundEnabled(false); },
        blocked() { songHint('Press play in the player to start the song.'); },
        error() {
          songFailed = true;
          songWanted = false;
          option?.remove();
          select?.querySelector('option[value="youtube"]')?.remove();
          updateSoundButton();
          schedule();
          toastSong();
        }
      });
    }
    updateSoundButton();
  }
  function toastSong() {
    const toast = $('bloomwishToast');
    if (!toast || inBuilder()) return;
    toast.textContent = 'The YouTube song can’t play here, so a built-in tune is playing instead.';
    toast.classList.add('is-visible');
    window.setTimeout(() => toast.classList.remove('is-visible'), 4200);
  }

  function setSoundEnabled(enabled) {
    soundEnabled = Boolean(enabled);
    if (soundEnabled) unlocked = true; // only ever called from a tap
    try { localStorage.setItem(MUTE_KEY, soundEnabled ? '0' : '1'); } catch (_) { /* storage is optional */ }
    updateSoundButton();
    if (soundEnabled) ensureAudio();
    schedule();
  }

  // Browsers only allow sound after a tap or key press, so start on the first one.
  function unlock(event) {
    if (inBuilder() || sealed || !soundEnabled) return;
    if (event.target?.closest?.('#soundToggle, #gameSound, #musicSelect, #ytMin, #ytChip')) return;
    unlocked = true;
    syncSong(); // inside the tap, so the browser lets the song start
    if (!ensureAudio()) return;
    audioContext.resume().then(schedule).catch(() => {});
  }
  ['pointerup', 'touchend', 'click', 'keydown'].forEach((type) => document.addEventListener(type, unlock, true));

  function newWish() {
    previewKey = '';
    viewerChoice = '';
    sealed = true;
    soundEnabled = !readMuted();
    setupSong();
    updateSoundButton();
    resetCandles();
    schedule();
  }
  // Tearing the packet open is the tap that lets the music start.
  function openedWish() {
    sealed = false;
    unlocked = true;
    syncSong();
    if (soundEnabled && ensureAudio()) audioContext.resume().then(schedule).catch(() => {});
    schedule();
  }
  window.addEventListener('bloomwish:personalized', newWish);
  window.addEventListener('bloomwish:opened', openedWish);
  window.addEventListener('bloomwish:sealed', () => { sealed = true; resetCandles(); schedule(); });
  window.addEventListener('bloomwish:builder', () => { previewKey = ''; schedule(); updateSongCard(); });

  window.BirthdayAudio = {
    playSfx(kind = 'candle') {
      if (!soundEnabled || inBuilder()) return;
      const sounds = {
        candle: [784, .2, .045, 'sine'],
        win: [1046.5, .45, .07, 'sine']
      };
      const [frequency, duration, volume, wave] = sounds[kind] || sounds.candle;
      playTone(frequency, duration, volume, wave);
      if (kind === 'win') window.setTimeout(() => playTone(1318.5, .5, .055, 'sine'), 130);
    },
    // Builder preview: play one tune, or stop it when key is empty.
    preview(key, occasion) {
      previewKey = key || '';
      previewOccasion = Object.prototype.hasOwnProperty.call(MUSIC_TRACKS, occasion) ? occasion : 'custom';
      if (previewKey && ensureAudio()) audioContext.resume().then(schedule).catch(() => {});
      schedule();
    },
    // For the game's own sounds: where to send them, or null while the page is quiet.
    output: () => (soundEnabled && !inBuilder() && ensureAudio() && audioContext.state === 'running' ? { context: audioContext, out: flightGain } : null),
    getState: () => ({ enabled: soundEnabled, context: audioContext?.state || 'none', playing: song?.playing ? 'youtube' : player?.id || '', choice: choice() })
  };

  $('soundToggle').addEventListener('click', () => setSoundEnabled(!soundEnabled));
  $('gameSound')?.addEventListener('click', () => setSoundEnabled(!soundEnabled));
  $('musicSelect')?.addEventListener('change', (event) => {
    viewerChoice = event.target.value;
    setSoundEnabled(true);
  });
  // Hiding the song player pauses the song (YouTube players must stay visible) and plays a built-in tune.
  $('ytMin')?.addEventListener('click', () => { viewerChoice = builtInChoice(); setSoundEnabled(true); });
  $('ytChip')?.addEventListener('click', () => { viewerChoice = 'youtube'; setSoundEnabled(true); });
  updateSoundButton();
  document.addEventListener('visibilitychange', () => {
    if (!audioContext) return;
    if (document.hidden) audioContext.suspend();
    else if (soundEnabled || previewKey) audioContext.resume();
  });

  let candlesOut = 0;

  function resetCandles() {
    candlesOut = 0;
    fxWish = null;
    $('cakeScene').classList.remove('is-out');
    candleHost.querySelectorAll('.candle').forEach((candle, index) => {
      candle.classList.remove('is-out');
      candle.setAttribute('aria-label', `Blow out candle ${index + 1}`);
    });
    $('cakeTitle').textContent = 'Now blow out your candles';
    $('candleTip').textContent = 'Swipe across them, or tap one at a time.';
  }

  function extinguishCandle(candle) {
    if (candle.classList.contains('is-out')) return;
    candle.classList.add('is-out');
    candle.setAttribute('aria-label', 'This candle is out');
    candlesOut += 1;
    window.BirthdayAudio.playSfx('candle');
    const left = candleCount - candlesOut;
    if (left > 0) {
      $('candleTip').textContent = `${left} to go`;
      return;
    }
    $('cakeTitle').textContent = 'Make a wish';
    $('candleTip').textContent = `Keep it secret, ${window.BloomWishConfig?.to || 'you'}.`;
    const cake = $('cake').getBoundingClientRect();
    $('cakeScene').classList.add('is-out'); // the light goes with the candles
    burstPetals(120, cake.left + cake.width / 2, cake.top + cake.height * .3);
    window.setTimeout(() => { if (candlesOut === candleCount) releaseWish(cake.left + cake.width / 2, $('cake').getBoundingClientRect().top + cake.height * .20); }, 500);
    window.BirthdayAudio.playSfx('win');
  }

  // The game module listens for this event and owns all game state/rendering.
  function launchGame() {
    window.dispatchEvent(new CustomEvent('birthday:open-game'));
  }
  $('launchGame').addEventListener('click', launchGame);

})();
