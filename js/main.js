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

  // A small Web Audio music box: no audio file or autoplay dependency.
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  let audioContext = null;
  let masterGain = null;
  let soundEnabled = false;
  let tuneTimer = 0;
  let tuneIndex = 0;
  const activeOscillators = new Set();
  const melody = [
    [392, .35], [392, .18], [440, .55], [392, .55], [523.25, .55], [493.88, .9],
    [392, .35], [392, .18], [440, .55], [392, .55], [587.33, .55], [523.25, .9],
    [392, .35], [392, .18], [783.99, .55], [659.25, .55], [523.25, .55], [493.88, .55], [440, .9],
    [698.46, .35], [698.46, .18], [659.25, .55], [523.25, .55], [587.33, .55], [523.25, 1.1]
  ];

  function ensureAudio() {
    if (!AudioContextClass) return false;
    if (!audioContext) {
      audioContext = new AudioContextClass();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0.28;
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
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.018);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(masterGain);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
    activeOscillators.add(oscillator);
    oscillator.addEventListener('ended', () => activeOscillators.delete(oscillator), { once: true });
  }

  function playTuneStep() {
    if (!soundEnabled || !ensureAudio()) return;
    const [frequency, duration] = melody[tuneIndex];
    playTone(frequency, duration * 0.95, 0.055, 'sine');
    if (tuneIndex % 6 === 0) playTone(frequency / 2, duration * 1.1, 0.018, 'triangle');
    tuneIndex = (tuneIndex + 1) % melody.length;
    tuneTimer = window.setTimeout(playTuneStep, duration * 1000 + 115);
  }

  function stopTune() {
    window.clearTimeout(tuneTimer);
    tuneTimer = 0;
    activeOscillators.forEach((oscillator) => {
      try { oscillator.stop(); } catch (_) { /* already ended */ }
    });
    activeOscillators.clear();
  }

  function setSoundEnabled(enabled) {
    soundEnabled = Boolean(enabled);
    const button = $('soundToggle');
    button.setAttribute('aria-pressed', String(soundEnabled));
    button.setAttribute('aria-label', soundEnabled ? 'Turn sound off' : 'Turn sound on');
    $('soundLabel').textContent = soundEnabled ? 'Sound on' : 'Sound off';
    button.classList.toggle('is-on', soundEnabled);
    if (soundEnabled) {
      if (ensureAudio()) {
        stopTune();
        tuneIndex = 0;
        playTuneStep();
      }
    } else {
      stopTune();
    }
  }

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
