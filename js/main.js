(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Build the original twelve-candle birthday cake as accessible controls.
  const candleHost = $('candles');
  const candleCount = 12;
  for (let i = 0; i < candleCount; i += 1) {
    const candle = document.createElement('button');
    candle.type = 'button';
    candle.className = 'candle';
    candle.setAttribute('aria-label', `Blow out candle ${i + 1}`);
    candle.setAttribute('aria-pressed', 'false');
    candle.innerHTML = '<span class="candle-flame" aria-hidden="true"></span><span class="candle-smoke" aria-hidden="true"></span>';
    candle.addEventListener('click', () => extinguishCandle(candle));
    candleHost.appendChild(candle);
  }

  // Lightweight canvas particles for candle celebrations.
  const fxCanvas = $('ambientFx');
  const fxContext = fxCanvas.getContext('2d');
  let fxParticles = [];
  let fxFrame = 0;
  let fxLast = 0;
  const fxColors = ['#f6c95e', '#e7a43b', '#fff0b5', '#6e9d58', '#f4df9d'];

  function resizeFx() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = Math.round(window.innerWidth * dpr);
    fxCanvas.height = Math.round(window.innerHeight * dpr);
    fxCanvas.style.width = `${window.innerWidth}px`;
    fxCanvas.style.height = `${window.innerHeight}px`;
    fxContext.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function burstParticles(amount = 100) {
    if (reducedMotion) return;
    for (let i = 0; i < amount; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 90 + Math.random() * 360;
      fxParticles.push({
        x: window.innerWidth * (0.22 + Math.random() * 0.56),
        y: window.innerHeight * (0.38 + Math.random() * 0.28),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 100,
        size: 2 + Math.random() * 5,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 8,
        color: fxColors[Math.floor(Math.random() * fxColors.length)],
        life: 1.4 + Math.random() * 1.5,
        age: 0,
        petal: Math.random() > 0.42
      });
    }
    if (!fxFrame) {
      fxLast = performance.now();
      fxFrame = requestAnimationFrame(drawParticles);
    }
  }

  function drawParticles(now) {
    const dt = Math.min(0.04, (now - fxLast) / 1000 || 0);
    fxLast = now;
    fxContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
    fxParticles = fxParticles.filter((p) => p.age < p.life);
    for (const p of fxParticles) {
      p.age += dt;
      p.vy += 240 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.994;
      p.rotation += p.spin * dt;
      const alpha = Math.max(0, 1 - p.age / p.life);
      fxContext.save();
      fxContext.globalAlpha = alpha;
      fxContext.translate(p.x, p.y);
      fxContext.rotate(p.rotation);
      fxContext.fillStyle = p.color;
      if (p.petal) {
        fxContext.beginPath();
        fxContext.ellipse(0, 0, p.size * 1.6, p.size * 0.65, 0, 0, Math.PI * 2);
        fxContext.fill();
      } else {
        fxContext.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.5);
      }
      fxContext.restore();
    }
    if (fxParticles.length) fxFrame = requestAnimationFrame(drawParticles);
    else {
      fxFrame = 0;
      fxContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  resizeFx();
  window.addEventListener('resize', resizeFx, { passive: true });

  // Original, occasion-specific Web Audio instrumentals. No copyrighted songs or external audio files.
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let audioContext = null;
  let masterGain = null;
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
      bus = window.BloomTunes.createBus(audioContext);
    }
    if (audioContext.state === 'suspended' && !document.hidden) audioContext.resume().catch(() => {});
    return true;
  }

  // Short game and candle sound effects.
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
      if (inBuilder() || !soundEnabled) return '';
      key = choice();
      // The song player is hidden behind the game, so the game uses the built-in tune.
      if (key === 'youtube') { if (!gameOpen()) return ''; key = builtInChoice(); }
    }
    return key === 'occasion' ? `occasion:${previewKey ? previewOccasion : occasion}` : key;
  }

  function syncSong() {
    if (!song) return;
    const want = unlocked && soundEnabled && !inBuilder() && !previewKey && !gameOpen() && choice() === 'youtube';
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

  function updateSoundButton() {
    const label = soundEnabled ? 'Mute' : 'Play music';
    [$('soundToggle'), $('gameSound')].forEach((button) => {
      if (!button) return;
      button.setAttribute('aria-pressed', String(soundEnabled));
      button.setAttribute('aria-label', soundEnabled ? 'Mute music and sounds' : 'Play music');
      button.classList.toggle('is-on', soundEnabled);
    });
    if ($('soundLabel')) $('soundLabel').textContent = label;
    if ($('gameSound')) $('gameSound').textContent = soundEnabled ? '♫ Mute' : '♫ Play music';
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
    select.querySelector('option[value="youtube"]').textContent = `${from}'s song`;
    $('ytBy').textContent = `A SONG FROM ${from.toUpperCase()}`;
    $('ytTitle').textContent = 'Loading the song…';
    $('ytChipLabel').textContent = `Play ${from}'s song`;
    if (!song) {
      song = window.BloomYouTube.create($('ytFrame'), { id: config.yt, start: config.ytStart || 0 }, {
        ready(title) { $('ytTitle').textContent = title || `${from}'s song`; },
        userPlay() { // they pressed play inside the YouTube player
          unlocked = true;
          viewerChoice = 'youtube';
          songWanted = true;
          if (!soundEnabled) setSoundEnabled(true); else { updateSoundButton(); schedule(); }
          songHint('');
        },
        userPause() { songWanted = false; setSoundEnabled(false); },
        blocked() { songHint('Tap ▶ in the player to start the song.'); },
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
    if (inBuilder() || !soundEnabled) return;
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
    soundEnabled = !readMuted();
    setupSong();
    updateSoundButton();
    // If the visitor has already tapped (for example "Create"), start straight away.
    if (navigator.userActivation?.hasBeenActive) unlocked = true;
    if (soundEnabled && unlocked && ensureAudio()) audioContext.resume().then(schedule).catch(() => {});
    schedule();
  }
  window.addEventListener('bloomwish:personalized', newWish);
  window.addEventListener('bloomwish:builder', () => { previewKey = ''; schedule(); updateSongCard(); });

  window.BirthdayAudio = {
    playSfx(kind = 'collect') {
      if (!soundEnabled || inBuilder()) return;
      const sounds = {
        candle: [784, .2, .045, 'sine'],
        jump: [440, .11, .035, 'triangle'],
        collect: [988, .17, .055, 'sine'],
        bump: [165, .28, .06, 'triangle'],
        win: [1046.5, .45, .07, 'sine'],
        powerup: [1174.66, .22, .055, 'sine'],
        shield: [659.25, .26, .05, 'triangle']
      };
      const [frequency, duration, volume, wave] = sounds[kind] || sounds.collect;
      playTone(frequency, duration, volume, wave);
      if (kind === 'collect') window.setTimeout(() => playTone(frequency * 1.25, .12, .025, 'sine'), 65);
      if (kind === 'win') window.setTimeout(() => playTone(1318.5, .5, .055, 'sine'), 130);
    },
    // Builder preview: play one tune, or stop it when key is empty.
    preview(key, occasion) {
      previewKey = key || '';
      previewOccasion = Object.prototype.hasOwnProperty.call(MUSIC_TRACKS, occasion) ? occasion : 'custom';
      if (previewKey && ensureAudio()) audioContext.resume().then(schedule).catch(() => {});
      schedule();
    },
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

  // Birthday card opening and candle interactions.
  const card = $('birthdayCard');
  const openButton = $('openCard');
  const closeButton = $('closeCard');
  const againButton = $('againCard');
  let candlesOut = 0;

  function resetCandles() {
    candlesOut = 0;
    candleHost.querySelectorAll('.candle').forEach((candle, index) => {
      candle.classList.remove('is-out');
      candle.setAttribute('aria-pressed', 'false');
      candle.setAttribute('aria-label', `Blow out candle ${index + 1}`);
    });
    $('candleTip').textContent = 'Tap the flames to blow them out';
  }

  function extinguishCandle(candle) {
    if (candle.classList.contains('is-out')) return;
    candle.classList.add('is-out');
    candle.setAttribute('aria-pressed', 'true');
    candle.setAttribute('aria-label', 'Candle extinguished');
    candlesOut += 1;
    window.BirthdayAudio.playSfx('candle');
    const remaining = candleCount - candlesOut;
    if (remaining > 0) {
      $('candleTip').textContent = `${remaining} ${remaining === 1 ? 'candle' : 'candles'} to go…`;
    } else {
      $('candleTip').textContent = `Make a wish, ${window.BloomWishConfig?.to || 'you'}! ✦`;
      burstParticles(170);
      window.BirthdayAudio.playSfx('win');
    }
  }

  function openCard() {
    card.classList.add('is-open');
    openButton.hidden = true;
    closeButton.hidden = false;
    againButton.hidden = false;
  }

  function closeCard() {
    card.classList.remove('is-open');
    openButton.hidden = false;
    closeButton.hidden = true;
    againButton.hidden = true;
    resetCandles();
  }

  openButton.addEventListener('click', openCard);
  closeButton.addEventListener('click', closeCard);
  againButton.addEventListener('click', () => {
    resetCandles();
    card.classList.add('is-open');
    burstParticles(35);
  });

  // Soft entrance reveals, with a no-JS-safe default.
  const revealTargets = document.querySelectorAll('.card-side-copy, .card-stage, .adventure-copy, .adventure-preview');
  if ('IntersectionObserver' in window && !reducedMotion) {
    revealTargets.forEach((element) => element.classList.add('js-reveal'));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealTargets.forEach((element) => observer.observe(element));
  }

  // The game module listens for this event and owns all game state/rendering.
  function launchGame() {
    window.dispatchEvent(new CustomEvent('birthday:open-game'));
  }
  $('heroPlay').addEventListener('click', launchGame);
  $('launchGame').addEventListener('click', launchGame);

  // Make the cover keyboard-operable without changing the card's button flow.
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && card.classList.contains('is-open')) closeCard();
  });
})();
