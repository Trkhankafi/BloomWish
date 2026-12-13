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
  let soundEnabled = false;
  let tuneTimer = 0;
  let tuneIndex = 0;
  let activeOscillators = new Set();
  let activeTrackKey = null;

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
    }
    if (audioContext.state === 'suspended') audioContext.resume();
    return true;
  }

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
    activeOscillators.add(oscillator);
    oscillator.addEventListener('ended', () => activeOscillators.delete(oscillator), { once:true });
  }

  function currentTrackKey() {
    const occasion = window.BloomWishConfig?.occasion || 'birthday';
    return Object.prototype.hasOwnProperty.call(MUSIC_TRACKS, occasion) ? occasion : 'custom';
  }

  function playTuneStep() {
    if (!soundEnabled || !ensureAudio()) return;
    const key = currentTrackKey();
    const track = MUSIC_TRACKS[key] || MUSIC_TRACKS.custom;
    activeTrackKey = key;
    const [frequency, duration] = track.notes[tuneIndex % track.notes.length];
    playTone(frequency, duration * .94, track.volume, track.wave);

    // Soft chord pads and low notes give each original loop a fuller, less toy-like sound.
    if (track.harmony?.length && tuneIndex % 2 === 0) {
      const chord = track.harmony[(Math.floor(tuneIndex / 2)) % track.harmony.length];
      chord.forEach((note, index) => playTone(note, duration * 1.42, track.volume * (index ? .18 : .25), 'sine'));
    }
    if (track.bass?.length && tuneIndex % 4 === 0) {
      const bass = track.bass[Math.floor(tuneIndex / 4) % track.bass.length];
      playTone(bass, duration * 1.45, .014, 'triangle');
    }

    tuneIndex = (tuneIndex + 1) % track.notes.length;
    tuneTimer = window.setTimeout(playTuneStep, duration * 1000 + track.gap);
  }

  function stopTune() {
    window.clearTimeout(tuneTimer);
    tuneTimer = 0;
    activeOscillators.forEach((oscillator) => {
      try { oscillator.stop(); } catch (_) { /* already ended */ }
    });
    activeOscillators.clear();
  }

  function updateSoundButton() {
    const button = $('soundToggle');
    if (!button) return;
    const occasion = window.BloomWishConfig?.occasionInfo?.label || window.BloomWishConfig?.occasionLabel || 'celebration';
    button.setAttribute('aria-pressed', String(soundEnabled));
    button.setAttribute('aria-label', soundEnabled ? `Turn ${occasion} music off` : `Play ${occasion} music`);
    $('soundLabel').textContent = soundEnabled ? 'Music on' : 'Sound off';
    button.classList.toggle('is-on', soundEnabled);
  }

  function startOccasionMusic() {
    if (!soundEnabled || !ensureAudio()) return;
    stopTune();
    tuneIndex = 0;
    activeTrackKey = currentTrackKey();
    playTuneStep();
  }

  function setSoundEnabled(enabled) {
    soundEnabled = Boolean(enabled);
    updateSoundButton();
    if (soundEnabled) startOccasionMusic();
    else stopTune();
  }

  // If a different wish is loaded while sound is on, change to its own soundtrack immediately.
  window.addEventListener('bloomwish:personalized', () => {
    updateSoundButton();
    const nextTrack = currentTrackKey();
    if (soundEnabled && nextTrack !== activeTrackKey) startOccasionMusic();
  });

  window.BirthdayAudio = {
    playSfx(kind = 'collect') {
      if (!soundEnabled) return;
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
    }
  };

  $('soundToggle').addEventListener('click', () => setSoundEnabled(!soundEnabled));
  updateSoundButton();
  document.addEventListener('visibilitychange', () => {
    if (!audioContext) return;
    if (document.hidden) {
      audioContext.suspend();
    } else if (soundEnabled) {
      audioContext.resume();
    }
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
