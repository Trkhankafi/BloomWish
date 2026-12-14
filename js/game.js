/*
 * BLOOMWISH FLOWER RUN — CLASSIC GAME REMASTER
 *
 * Restores the original Claude-created side-scrolling sunflower runner:
 * the expressive flower character, sunny field, jump-to-dodge gameplay,
 * rocks/logs and an endless sequence of birthday seed milestones. This module replaces only the
 * game engine; the birthday page, card, music, candles and other project files
 * remain unchanged.
 */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const modal = $('gameModal');
  const canvas = $('gameCanvas');
  if (!modal || !canvas) return;

  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
  if (!ctx) return;

  const intro = $('gameIntro');
  const pausePanel = $('gamePause');
  const resultPanel = $('gameResult');
  const mobileControls = $('mobileControls');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const choose = (items) => items[Math.floor(Math.random() * items.length)];
  function bestStorageKey() {
    const recipientKey = String(window.BloomWishConfig?.to || 'guest').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32) || 'guest';
    return `bloomwish-sunrun-${recipientKey}`;
  }
  const FIRST_MILESTONE = 20;
  const MILESTONE_GAP = 50;
  const FACTS = [
    'A sunflower head is made of hundreds of tiny flowers packed together.',
    'Young sunflowers can follow the sun across the sky as they grow.',
    'Sunflower seeds form beautiful spirals that often follow Fibonacci patterns.',
    'Sunflowers belong to the daisy family, alongside daisies and marigolds.',
    'A sunflower seed is technically a small fruit called an achene.',
    'Sunflowers are native to North America and have been grown for thousands of years.'
  ];

  const biomes = [
    {
      name: 'SUNRISE MEADOW',
      skyTop: '#64b9ed', skyBottom: '#e5f7ff', sun: '#fff2b0',
      far: '#b8d995', mid: '#77b75c', groundTop: '#68b34f', groundBottom: '#2f713c',
      flower: '#ffc52e', flowerDark: '#e99a18', glow: '#ffe9a0',
      cloud: 'rgba(255,255,255,.92)', night: false
    },
    {
      name: 'GOLDEN HOUR',
      skyTop: '#e99562', skyBottom: '#ffe4a8', sun: '#fff0bd',
      far: '#c7a66d', mid: '#7c9b4d', groundTop: '#729c45', groundBottom: '#355d35',
      flower: '#ffbd32', flowerDark: '#dc831a', glow: '#ffdb83',
      cloud: 'rgba(255,246,220,.84)', night: false
    },
    {
      name: 'SUNSET FIELD',
      skyTop: '#465c87', skyBottom: '#d18f91', sun: '#ffe3b0',
      far: '#687b72', mid: '#416d4b', groundTop: '#47764a', groundBottom: '#1f4938',
      flower: '#ffc64b', flowerDark: '#d98b28', glow: '#ffe7a5',
      cloud: 'rgba(255,231,218,.66)', night: true
    }
  ];

  const state = {
    phase: 'closed', raf: 0, last: 0,
    width: 0, height: 0, dpr: 1, ground: 0, size: 60,
    elapsed: 0, distance: 0, speed: 340,
    score: 0, scoreProgress: 0, seeds: 0, best: 0, lives: 3,
    lastMilestone: 0, nextMilestone: FIRST_MILESTONE, milestoneTimer: 0, milestoneHideTimer: 0,
    combo: 0, comboTimer: 0, shield: 0, magnet: 0, invulnerable: 0,
    spawnObstacle: 1.25, spawnSeed: 0.55, spawnPower: 11,
    biome: 0, shake: 0, flash: 0, factIndex: 0,
    player: { x: 0, height: 0, vy: 0, onGround: true, slide: 0, run: 0, blink: 2, happy: 0, squash: 0, tilt: 0, hit: 0 },
    obstacles: [], collectibles: [], powerups: [], particles: [], clouds: [],
    toastTimer: 0, hudTimer: 0, lastObstacle: ''
  };

  try {
    state.best = Math.max(
      Number(localStorage.getItem(bestStorageKey()) || 0)
    );
    state.factIndex = Number(localStorage.getItem('sunrun-fact') || 0) % FACTS.length;
  } catch (_) { /* private browsing can disable local storage */ }

  // Re-label the existing game shell to match the original game. No other
  // page content or site styling is changed.
  function prepareGameCopy() {
    const recipient = window.BloomWishConfig?.to || 'you';
    const flowerName = window.BloomWishConfig?.flowerName || 'flower';
    const occasionLabel = window.BloomWishConfig?.occasionLabel || 'Special Day';
    const brandSmall = document.querySelector('.game-brand small');
    if (brandSmall) brandSmall.textContent = `A ${flowerName.toUpperCase()}-INSPIRED ${occasionLabel.toUpperCase()} ADVENTURE`;
    const title = $('gameTitle');
    if (title) title.innerHTML = 'Run with the <em>sunshine.</em>';
    const introText = intro && intro.querySelector('p');
    if (introText) introText.textContent = `Guide a cheerful little flower through a living field made for ${recipient}. Leap over rocks and rolling logs, slide beneath low branches, collect seeds and celebrate every ${occasionLabel.toLowerCase()} milestone along the way.`;
    const controls = intro && intro.querySelector('.intro-controls');
    if (controls) controls.innerHTML = '<span>TAP / SPACE<small>JUMP</small></span><span>↓ / SWIPE DOWN<small>SLIDE</small></span><span>✦<small>COLLECT SEEDS</small></span>';
    const label = canvas.getAttribute('aria-label');
    if (label) canvas.setAttribute('aria-label', `BloomWish flower run, a cheerful side-scrolling endless runner. Tap or press Space to jump over rocks and logs, slide beneath low branches, and collect seeds for continuing milestones.`);
    const footer = document.querySelector('.game-footer span:first-child');
    if (footer) footer.textContent = 'TAP / SPACE TO JUMP · DOWN TO SLIDE · COLLECT SEEDS · KEEP THE FLOWERS BLOOMING';
    const adventureCopy = document.querySelector('.adventure-copy > p');
    if (adventureCopy) adventureCopy.textContent = `Explore a bright, living flower field as a cheerful little ${flowerName}. Jump over rocks and rolling logs, slide beneath low branches, collect glowing seeds and celebrate every new milestone with ${recipient}.`;
    const featureItems = document.querySelectorAll('.feature-list li');
    const featureText = [
      'An expressive flower character, coloured for the chosen favourite bloom',
      'Side-scrolling run, satisfying jumps and slide challenges',
      'A living flower field that shifts from sunrise to golden hour',
      'Glowing seeds, petal shields, seed magnets and three hearts'
    ];
    featureItems.forEach((item, index) => {
      const icon = item.querySelector('span');
      item.textContent = '';
      if (icon) { icon.textContent = '✦'; item.appendChild(icon); }
      item.appendChild(document.createTextNode(` ${featureText[index] || ''}`));
    });
    const controlHint = document.querySelector('.control-hint');
    if (controlHint) controlHint.textContent = 'KEYBOARD: SPACE / ↑ JUMP · ↓ SLIDE · TAP TO JUMP';
    // The original game is a one-path side-scroller. Keep the mobile controls
    // simple and expose only the two actions used by this game.
    if ($('moveLeft')) $('moveLeft').hidden = true;
    if ($('moveRight')) $('moveRight').hidden = true;
    if ($('slideButton')) $('slideButton').textContent = 'SLIDE';
    if ($('jumpButton')) $('jumpButton').textContent = 'JUMP';
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || window.innerWidth));
    const h = Math.max(320, Math.round(rect.height || window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.width = w;
    state.height = h;
    state.dpr = dpr;
    state.ground = h * 0.785;
    state.size = clamp(h * 0.092, 43, 76);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!state.player.x) state.player.x = Math.max(state.size * 1.25, w * 0.155);
    else state.player.x = clamp(w * 0.155, state.size * 1.1, w * 0.3);
    if (state.player.onGround) state.player.height = 0;
  }

  function playSfx(kind) {
    if (window.BirthdayAudio && typeof window.BirthdayAudio.playSfx === 'function') {
      window.BirthdayAudio.playSfx(kind);
    }
  }

  function showToast(message, icon = '✦') {
    const toast = $('gameToast');
    if (!toast) return;
    toast.textContent = `${icon}  ${message}`;
    toast.classList.add('is-visible');
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1450);
  }

  function updateHud() {
    $('seedCount').innerHTML = `${state.seeds.toLocaleString()} <i>COLLECTED</i>`;
    $('scoreCount').textContent = String(state.score).padStart(5, '0');
    const span = Math.max(1, state.nextMilestone - state.lastMilestone);
    const progress = (state.seeds - state.lastMilestone) / span * 100;
    $('seedProgress').style.width = `${clamp(progress, 0, 100)}%`;
    const progressLabel = document.querySelector('.hud-progress small');
    if (progressLabel) progressLabel.textContent = `NEXT ${state.nextMilestone.toLocaleString()}`;
    $('lifeCount').textContent = state.lives ? '♥ '.repeat(state.lives).trim() : '—';
    $('lifeCount').setAttribute('aria-label', `${state.lives} hearts remaining`);
    $('lifeCount').classList.toggle('is-low', state.lives === 1);
    $('comboCount').textContent = state.combo >= 2 ? `${state.combo}×` : '—';
    const power = state.shield > 0 ? `PETAL SHIELD ${Math.ceil(state.shield)}s` : state.magnet > 0 ? `SEED MAGNET ${Math.ceil(state.magnet)}s` : '';
    $('powerStatus').textContent = power;
    $('powerStatus').classList.toggle('is-active', Boolean(power));
    $('zoneLabel').textContent = biomes[state.biome].name;
  }

  function clearMilestoneCelebration() {
    window.clearTimeout(state.milestoneTimer);
    window.clearTimeout(state.milestoneHideTimer);
    state.milestoneTimer = 0;
    state.milestoneHideTimer = 0;
    const overlay = $('seedMilestone');
    if (overlay) overlay.classList.remove('is-visible', 'is-hiding');
  }

  function ensureMilestoneOverlay() {
    let overlay = $('seedMilestone');
    if (overlay) return overlay;
    const viewport = canvas.parentElement;
    if (!viewport) return null;
    if (!$('seedMilestoneStyles')) {
      const style = document.createElement('style');
      style.id = 'seedMilestoneStyles';
      style.textContent = `
        .seed-milestone{position:absolute;z-index:18;inset:0;display:grid;place-items:center;padding:22px;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .28s ease,visibility .28s ease}
        .seed-milestone.is-visible{opacity:1;visibility:visible}
        .seed-milestone-card{position:relative;width:min(430px,92%);padding:25px 28px 23px;text-align:center;overflow:hidden;border:1px solid rgba(255,224,151,.88);border-radius:24px;background:linear-gradient(145deg,rgba(255,250,231,.97),rgba(255,233,177,.96));box-shadow:0 24px 80px rgba(20,44,22,.32),inset 0 0 0 5px rgba(255,255,255,.35);color:#553719;transform:translateY(16px) scale(.94);animation:seed-milestone-in .55s cubic-bezier(.2,.85,.2,1) forwards}
        .seed-milestone-card:before,.seed-milestone-card:after{content:'✦';position:absolute;color:rgba(204,139,34,.42);font-size:30px}.seed-milestone-card:before{top:14px;left:18px}.seed-milestone-card:after{right:18px;bottom:12px}
        .seed-milestone-flower{font-size:38px;line-height:1;color:#d99a23;text-shadow:0 3px 0 rgba(255,255,255,.8);margin-bottom:9px;animation:seed-flower-turn 5s ease-in-out infinite}
        .seed-milestone-kicker{font:800 9px/1.4 system-ui,sans-serif;letter-spacing:.22em;color:#a66d20;text-transform:uppercase}
        .seed-milestone-title{margin:9px 0 8px;font:700 clamp(23px,4vw,34px)/1.08 Georgia,serif;color:#533319}
        .seed-milestone-message{max-width:330px;margin:0 auto;color:#765632;font:500 13px/1.65 system-ui,sans-serif}
        .seed-milestone-next{display:inline-flex;align-items:center;gap:8px;margin-top:17px;padding:9px 15px;border:1px solid rgba(179,125,39,.28);border-radius:99px;background:rgba(255,255,255,.52);color:#80551e;font:800 9px/1.2 system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase}
        .seed-milestone.is-hiding .seed-milestone-card{animation:seed-milestone-out .38s ease forwards}
        @keyframes seed-milestone-in{to{opacity:1;transform:translateY(0) scale(1)}}
        @keyframes seed-milestone-out{to{opacity:0;transform:translateY(-12px) scale(.96)}}
        @keyframes seed-flower-turn{0%,100%{transform:rotate(-7deg) scale(1)}50%{transform:rotate(7deg) scale(1.08)}}
        @media(max-width:560px){.seed-milestone{padding:14px}.seed-milestone-card{padding:20px 18px 19px;border-radius:19px}.seed-milestone-flower{font-size:31px}.seed-milestone-title{font-size:25px}.seed-milestone-message{font-size:11px}.seed-milestone-next{font-size:8px;margin-top:13px}}
        @media(prefers-reduced-motion:reduce){.seed-milestone-card,.seed-milestone-flower{animation:none!important;transform:none!important}}
      `;
      document.head.appendChild(style);
    }
    overlay = document.createElement('div');
    overlay.id = 'seedMilestone';
    overlay.className = 'seed-milestone';
    overlay.setAttribute('role', 'status');
    overlay.setAttribute('aria-live', 'polite');
    overlay.setAttribute('aria-atomic', 'true');
    overlay.innerHTML = '<div class="seed-milestone-card"><div class="seed-milestone-flower" aria-hidden="true">✿</div><div class="seed-milestone-kicker"></div><h2 class="seed-milestone-title"></h2><p class="seed-milestone-message"></p><div class="seed-milestone-next"></div></div>';
    viewport.appendChild(overlay);
    return overlay;
  }

  function showMilestoneCelebration(milestone) {
    const overlay = ensureMilestoneOverlay();
    if (!overlay) {
      showToast(`${milestone.toLocaleString()} seeds! Keep the sunshine growing.`, '✿');
      return;
    }
    const next = milestone === FIRST_MILESTONE ? 100 : milestone + MILESTONE_GAP;
    const title = milestone === 20 ? 'You made the meadow bloom!' : milestone === 100 ? 'A hundred rays of sunshine!' : `${milestone.toLocaleString()} seeds of sunshine!`;
    const message = milestone === 20
      ? 'Your first big milestone is here. The meadow is brighter because of you — and this adventure is only beginning.'
      : milestone === 100
        ? 'One hundred little seeds, a whole field full of happiness. Keep going; there are many more beautiful moments ahead.'
        : `Another beautiful milestone reached! You are filling this little world with sunshine, one seed at a time.`;
    overlay.querySelector('.seed-milestone-flower').textContent = window.BloomWishConfig?.theme?.glyph || '✿';
    overlay.querySelector('.seed-milestone-kicker').textContent = `MEADOW MILESTONE · ${milestone.toLocaleString()} SEEDS`;
    overlay.querySelector('.seed-milestone-title').textContent = title;
    overlay.querySelector('.seed-milestone-message').textContent = message;
    overlay.querySelector('.seed-milestone-next').textContent = `✦  NEXT CELEBRATION · ${next.toLocaleString()} SEEDS`;
    window.clearTimeout(state.milestoneTimer);
    window.clearTimeout(state.milestoneHideTimer);
    overlay.classList.remove('is-hiding');
    overlay.classList.add('is-visible');
    // Keep the runner alive underneath the celebration. The message is
    // deliberately non-blocking and fades away automatically.
    state.milestoneTimer = window.setTimeout(() => {
      overlay.classList.add('is-hiding');
      state.milestoneHideTimer = window.setTimeout(() => {
        overlay.classList.remove('is-visible', 'is-hiding');
        state.milestoneHideTimer = 0;
      }, 390);
    }, 3200);
    state.flash = Math.max(state.flash, .12);
    const colors = ['#ffe17b', '#fff5d8', '#f7b84b', '#8fcf70', '#f5c5d0'];
    for (let i = 0; i < 34; i++) {
      addParticle(rand(state.width * .18, state.width * .82), rand(state.height * .16, state.height * .58), choose(colors), i % 3 ? 'petal' : 'star', 1);
    }
    playSfx(milestone === FIRST_MILESTONE ? 'win' : 'powerup');
    updateHud();
  }

  function checkSeedMilestones() {
    while (state.seeds >= state.nextMilestone) {
      const reached = state.nextMilestone;
      state.lastMilestone = reached;
      state.nextMilestone = reached === FIRST_MILESTONE ? 100 : reached + MILESTONE_GAP;
      showMilestoneCelebration(reached);
    }
  }

  function openGame() {
    clearMilestoneCelebration();
    modal.hidden = false;
    document.body.classList.add('modal-open');
    state.phase = 'intro';
    state.elapsed = 0; state.distance = 0; state.biome = 0;
    state.obstacles = []; state.collectibles = []; state.powerups = []; state.particles = [];
    intro.hidden = false;
    pausePanel.hidden = true;
    resultPanel.hidden = true;
    $('gameHud').hidden = true;
    $('pauseGame').hidden = true;
    mobileControls.hidden = true;
    $('gameToast').classList.remove('is-visible');
    resize();
    if (!state.clouds.length) {
      state.clouds = Array.from({ length: 6 }, (_, i) => ({ x: (state.width / 6) * i + rand(-30, 30), y: rand(state.height * .08, state.height * .32), w: rand(65, 145), v: rand(.12, .3), alpha: rand(.55, .92) }));
    }
    render();
    $('startGame').focus({ preventScroll: true });
  }

  function closeGame() {
    clearMilestoneCelebration();
    cancelAnimationFrame(state.raf);
    state.raf = 0;
    state.phase = 'closed';
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    const launch = $('launchGame');
    if (launch) launch.focus({ preventScroll: true });
  }

  function pauseGame() {
    if (state.phase !== 'playing') return;
    state.phase = 'paused';
    cancelAnimationFrame(state.raf);
    state.raf = 0;
    pausePanel.hidden = false;
    mobileControls.hidden = true;
    $('pauseGame').hidden = true;
    $('resumeGame').focus({ preventScroll: true });
    render();
  }

  function resumeGame() {
    if (state.phase !== 'paused') return;
    state.phase = 'playing';
    pausePanel.hidden = true;
    mobileControls.hidden = false;
    $('pauseGame').hidden = false;
    state.last = performance.now();
    state.raf = requestAnimationFrame(loop);
  }

  function addParticle(x, y, color, type = 'spark', amount = 8) {
    if (reducedMotion) return;
    for (let i = 0; i < amount; i++) {
      const a = rand(0, Math.PI * 2);
      const speed = rand(45, 190);
      state.particles.push({
        x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - rand(25, 100),
        life: rand(.35, .85), maxLife: .85, size: rand(2, 5), rot: rand(0, 6.28),
        spin: rand(-5, 5), color, type
      });
    }
  }

  function resetRun() {
    resize();
    state.elapsed = 0;
    state.distance = 0;
    state.speed = 340;
    state.score = 0;
    state.scoreProgress = 0;
    state.seeds = 0;
    state.lastMilestone = 0;
    state.nextMilestone = FIRST_MILESTONE;
    clearMilestoneCelebration();
    state.lives = 3;
    state.combo = 0;
    state.comboTimer = 0;
    state.shield = 0;
    state.magnet = 0;
    state.invulnerable = 0;
    state.spawnObstacle = 1.35;
    state.spawnSeed = .65;
    state.spawnPower = 10.5;
    state.biome = 0;
    state.shake = 0;
    state.flash = 0;
    state.hudTimer = 0;
    state.lastObstacle = '';
    state.player = {
      x: Math.max(state.size * 1.25, state.width * .155), height: 0, vy: 0,
      onGround: true, slide: 0, run: 0, blink: 2.1, happy: 0,
      squash: 0, tilt: 0, hit: 0
    };
    state.obstacles = [];
    state.collectibles = [];
    state.powerups = [];
    state.particles = [];
    state.clouds = Array.from({ length: 6 }, (_, i) => ({
      x: (state.width / 6) * i + rand(-30, 30), y: rand(state.height * .08, state.height * .32),
      w: rand(65, 145), v: rand(.12, .3), alpha: rand(.55, .92)
    }));
    intro.hidden = true;
    pausePanel.hidden = true;
    resultPanel.hidden = true;
    $('gameHud').hidden = false;
    $('pauseGame').hidden = false;
    mobileControls.hidden = false;
    if ($('moveLeft')) $('moveLeft').hidden = true;
    if ($('moveRight')) $('moveRight').hidden = true;
    $('gameToast').classList.remove('is-visible');
    updateHud();
    state.phase = 'playing';
    state.last = performance.now();
    cancelAnimationFrame(state.raf);
    state.raf = requestAnimationFrame(loop);
  }

  function jump() {
    if (state.phase !== 'playing' || !state.player.onGround || state.player.slide > 0.08) return;
    const gravity = 2250;
    state.player.vy = Math.sqrt(2 * gravity * state.size * 2.15);
    state.player.onGround = false;
    state.player.squash = -.25;
    playSfx('jump');
  }

  function slide() {
    if (state.phase !== 'playing' || !state.player.onGround) return;
    state.player.slide = Math.max(state.player.slide, .72);
  }

  function spawnObstacle() {
    const available = state.elapsed < 7 ? ['rock', 'log'] : ['rock', 'log', 'stump', 'branch'];
    let type = choose(available);
    if (type === state.lastObstacle && Math.random() < .55) type = choose(available.filter((v) => v !== type));
    state.lastObstacle = type;
    const s = state.size;
    const dimensions = {
      rock: [s * rand(.68, .94), s * rand(.48, .7)],
      log: [s * rand(1.35, 1.75), s * .55],
      stump: [s * .82, s * .9],
      branch: [s * 1.55, s * .42]
    }[type];
    state.obstacles.push({ type, x: state.width + s, w: dimensions[0], h: dimensions[1], hit: false, near: false, passed: false, wobble: rand(0, 6.28) });
  }

  function spawnSeedPattern() {
    const s = state.size;
    const count = Math.floor(rand(3, 6));
    const arc = Math.random() < .68;
    const startX = state.width + s;
    const baseY = state.ground - s * (arc ? 1.25 : .9);
    for (let i = 0; i < count; i++) {
      const t = count <= 1 ? 0 : i / (count - 1);
      const y = baseY - (arc ? Math.sin(t * Math.PI) * s * 1.1 : Math.sin(t * Math.PI * 2) * s * .12);
      state.collectibles.push({ x: startX + i * s * .62, y, r: s * .16, got: false, golden: false, spin: rand(0, 6.28), bob: rand(0, 6.28) });
    }
    if (Math.random() < .11) {
      const i = Math.floor(count / 2);
      const item = state.collectibles[state.collectibles.length - count + i];
      item.golden = true;
      item.r = s * .22;
    }
  }

  function spawnPowerup() {
    state.powerups.push({ x: state.width + state.size, y: state.ground - state.size * 1.3, type: Math.random() < .5 ? 'shield' : 'magnet', r: state.size * .3, spin: 0, got: false });
  }

  function collectSeed(seed) {
    seed.got = true;
    state.seeds += seed.golden ? 3 : 1;
    state.combo = state.comboTimer > 0 ? Math.min(8, state.combo + 1) : 1;
    state.comboTimer = 1.85;
    state.player.happy = .5;
    const points = (seed.golden ? 300 : 100) * Math.max(1, state.combo);
    state.score += points;
    addParticle(seed.x, seed.y, seed.golden ? '#fff0a0' : '#ffd85b', seed.golden ? 'star' : 'spark', seed.golden ? 18 : 10);
    showToast(seed.golden ? 'Golden sunflower! +3 seeds' : state.combo >= 3 ? `${state.combo}× sunshine streak!` : '+1 sunflower seed', seed.golden ? '✧' : '✦');
    playSfx('collect');
    checkSeedMilestones();
  }

  function collectPower(power) {
    power.got = true;
    if (power.type === 'shield') {
      state.shield = 7;
      showToast('Petal shield is protecting you', '❋');
      playSfx('shield');
    } else {
      state.magnet = 8;
      showToast('Seed magnet activated', '✧');
      playSfx('powerup');
    }
    addParticle(power.x, power.y, '#fff0a0', 'star', 16);
  }

  function hitObstacle(obstacle) {
    if (obstacle.hit) return;
    obstacle.hit = true;
    if (state.invulnerable > 0) return;
    if (state.shield > 0) {
      state.shield = 0;
      state.score += 75;
      state.invulnerable = .65;
      showToast('Your petal shield saved you!', '❋');
      playSfx('shield');
      addParticle(state.player.x, state.ground - state.size, '#fff0a0', 'star', 18);
      updateHud();
      return;
    }
    state.lives -= 1;
    state.invulnerable = 1.25;
    state.shake = .28;
    state.flash = .18;
    state.player.hit = .55;
    state.player.squash = .7;
    state.combo = 0;
    state.comboTimer = 0;
    showToast(state.lives ? 'A little bump — keep going!' : 'The trail can wait for you', '♡');
    playSfx('bump');
    addParticle(state.player.x, state.ground - state.size, '#ffcc8b', 'spark', 14);
    updateHud();
    if (state.lives <= 0) finishRun();
  }

  function finishRun() {
    if (state.phase !== 'playing') return;
    // Seed milestones never end the run. The only game-over condition is
    // running out of hearts after obstacle collisions.
    state.phase = 'over';
    cancelAnimationFrame(state.raf);
    state.raf = 0;
    clearMilestoneCelebration();
    if (state.score > state.best) {
      state.best = state.score;
      try {
        localStorage.setItem(bestStorageKey(), String(state.best));
      } catch (_) { /* storage is optional */ }
    }
    const fact = FACTS[state.factIndex % FACTS.length];
    state.factIndex = (state.factIndex + 1) % FACTS.length;
    try { localStorage.setItem('sunrun-fact', String(state.factIndex)); } catch (_) {}
    $('resultFact').textContent = `🌻 Did you know? ${fact}`;
    $('resultKicker').textContent = 'THE MEADOW WILL BE HERE';
    $('resultTitle').innerHTML = 'Ready for <em>another run?</em>';
    $('resultMessage').textContent = state.lastMilestone > 0
      ? `You gathered ${state.seeds.toLocaleString()} sunflower seeds and celebrated the ${state.lastMilestone.toLocaleString()}-seed milestone. Rest up and come back for the next celebration at ${state.nextMilestone.toLocaleString()}.`
      : `You gathered ${state.seeds.toLocaleString()} sunflower seeds. Your first meadow celebration is waiting at 20 seeds — give the trail another try!`;
    $('resultSeeds').textContent = `${state.seeds.toLocaleString()} total`;
    $('resultScore').textContent = state.score.toLocaleString();
    $('resultBest').textContent = state.best.toLocaleString();
    $('gameHud').hidden = true;
    $('pauseGame').hidden = true;
    mobileControls.hidden = true;
    pausePanel.hidden = true;
    resultPanel.hidden = false;
    render();
  }

  function update(dt) {
    state.elapsed += dt;
    state.distance += state.speed * dt;
    state.speed = Math.min(590, 340 + state.elapsed * 5.2);
    const nextBiome = Math.floor(state.seeds / 20) % biomes.length;
    if (nextBiome !== state.biome) {
      state.biome = nextBiome;
      $('zoneLabel').textContent = biomes[state.biome].name;
      showToast(state.biome === 0 ? 'A fresh sunrise over the meadow!' : state.biome === 1 ? 'The golden grove awaits!' : 'Welcome to Twilight Bloom', '✦');
    }

    const p = state.player;
    const gravity = 2250;
    if (!p.onGround) {
      p.vy -= gravity * dt;
      p.height += p.vy * dt;
      if (p.height <= 0) {
        p.height = 0;
        p.vy = 0;
        p.onGround = true;
        p.squash = -.22;
        addParticle(p.x, state.ground - 3, '#d9e8a0', 'dust', 5);
      }
    }
    p.slide = Math.max(0, p.slide - dt);
    p.run += dt * (10 + state.speed * .018);
    p.blink -= dt;
    if (p.blink < -.12) p.blink = rand(1.5, 3.8);
    p.happy = Math.max(0, p.happy - dt);
    p.squash += (0 - p.squash) * Math.min(1, dt * 10);
    p.hit = Math.max(0, p.hit - dt);
    p.tilt = p.onGround ? Math.sin(p.run) * .045 : clamp(-p.vy / 1800, -.18, .25);

    state.spawnObstacle -= dt;
    if (state.spawnObstacle <= 0) {
      spawnObstacle();
      state.spawnObstacle = Math.max(1.05, 1.62 - state.elapsed * .004) + rand(.12, .42);
    }
    state.spawnSeed -= dt;
    if (state.spawnSeed <= 0) {
      spawnSeedPattern();
      state.spawnSeed = rand(1.75, 2.3);
    }
    state.spawnPower -= dt;
    if (state.spawnPower <= 0) {
      spawnPowerup();
      state.spawnPower = rand(12, 17);
    }

    const move = state.speed * dt;
    for (const cloud of state.clouds) {
      cloud.x -= move * cloud.v * .06;
      if (cloud.x < -cloud.w * 2) cloud.x = state.width + cloud.w;
    }

    const heroX = p.x;
    const heroCenterY = state.ground - p.height - state.size * (p.slide > .08 ? .78 : 1.2);
    const heroRadius = state.size * (p.slide > .08 ? .36 : .47);

    for (const seed of state.collectibles) {
      if (seed.got) continue;
      seed.x -= move;
      seed.spin += dt * 3.4;
      seed.bob += dt * 2.5;
      if (state.magnet > 0 && Math.abs(seed.x - heroX) < state.size * 4.2) {
        seed.x += (heroX - seed.x) * Math.min(1, dt * 3.8);
        seed.y += (heroCenterY - seed.y) * Math.min(1, dt * 2.2);
      }
      const sy = seed.y + Math.sin(seed.bob) * state.size * .045;
      if (Math.hypot(seed.x - heroX, sy - heroCenterY) < heroRadius + seed.r + state.size * .12) {
        collectSeed(seed);
        if (state.phase !== 'playing') return;
      }
    }
    state.collectibles = state.collectibles.filter((seed) => !seed.got && seed.x > -state.size);

    for (const power of state.powerups) {
      if (power.got) continue;
      power.x -= move;
      power.spin += dt * 2.4;
      const py = power.y + Math.sin(power.spin * 1.4) * state.size * .09;
      if (Math.hypot(power.x - heroX, py - heroCenterY) < heroRadius + power.r) collectPower(power);
    }
    state.powerups = state.powerups.filter((power) => !power.got && power.x > -state.size);

    for (const obstacle of state.obstacles) {
      obstacle.x -= move;
      obstacle.wobble += dt * 2;
      if (obstacle.hit) continue;
      const overlapX = heroX + state.size * .29 > obstacle.x + obstacle.w * .12 && heroX - state.size * .29 < obstacle.x + obstacle.w * .88;
      if (overlapX) {
        const sliding = p.slide > .12;
        const jumping = p.height > state.size * (obstacle.type === 'stump' ? .98 : .72);
        const safe = obstacle.type === 'branch' ? sliding : jumping;
        if (!safe) {
          hitObstacle(obstacle);
          if (state.phase !== 'playing') return;
        }
      }
      if (!obstacle.near && obstacle.x + obstacle.w < heroX - state.size * .12) {
        obstacle.near = true;
        if (!obstacle.hit && !p.onGround && p.height > state.size * .5) {
          state.score += 35;
          showToast('Beautiful jump! +35', '✦');
        }
      }
    }
    state.obstacles = state.obstacles.filter((obstacle) => obstacle.x + obstacle.w > -state.size);

    state.comboTimer = Math.max(0, state.comboTimer - dt);
    if (state.comboTimer <= 0) state.combo = 0;
    state.shield = Math.max(0, state.shield - dt);
    state.magnet = Math.max(0, state.magnet - dt);
    state.invulnerable = Math.max(0, state.invulnerable - dt);
    state.shake = Math.max(0, state.shake - dt * 2.6);
    state.flash = Math.max(0, state.flash - dt);
    state.scoreProgress += dt * state.speed * .035;
    const distancePoints = Math.floor(state.scoreProgress);
    if (distancePoints > 0) { state.score += distancePoints; state.scoreProgress -= distancePoints; }

    for (const particle of state.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += (particle.type === 'dust' ? 80 : 230) * dt;
      particle.vx *= .985;
      particle.rot += particle.spin * dt;
    }
    state.particles = state.particles.filter((particle) => particle.life > 0);

    state.hudTimer -= dt;
    if (state.hudTimer <= 0) {
      updateHud();
      state.hudTimer = .12;
    }
  }

  // ---------- Drawing helpers ----------
  function roundedRect(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawCloud(x, y, w, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = biomes[state.biome].cloud;
    ctx.beginPath();
    ctx.ellipse(x, y, w * .38, w * .13, 0, 0, Math.PI * 2);
    ctx.ellipse(x - w * .2, y - w * .08, w * .2, w * .17, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * .03, y - w * .16, w * .22, w * .22, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * .25, y - w * .07, w * .18, w * .14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSmallSunflower(x, y, size, sway = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sway);
    ctx.strokeStyle = '#347541';
    ctx.lineWidth = Math.max(2, size * .08);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, size * .1);
    ctx.quadraticCurveTo(-size * .06, size * .55, size * .02, size * 1.2);
    ctx.stroke();
    ctx.fillStyle = '#5d9c4c';
    ctx.beginPath();
    ctx.ellipse(-size * .22, size * .72, size * .22, size * .09, -.45, 0, Math.PI * 2);
    ctx.ellipse(size * .2, size * .92, size * .2, size * .08, .4, 0, Math.PI * 2);
    ctx.fill();
    const petals = 12;
    for (let i = 0; i < petals; i++) {
      ctx.save();
      ctx.rotate(i / petals * Math.PI * 2);
      ctx.fillStyle = i % 2 ? biomes[state.biome].flower : biomes[state.biome].flowerDark;
      ctx.beginPath();
      ctx.ellipse(0, -size * .22, size * .075, size * .22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#633817';
    ctx.beginPath();
    ctx.arc(0, 0, size * .16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBackground() {
    const w = state.width, h = state.height, ground = state.ground, theme = biomes[state.biome];
    const sky = ctx.createLinearGradient(0, 0, 0, ground + 20);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Soft sunlight, rays and distant atmosphere.
    const sunX = w * .82, sunY = h * .17, sunR = Math.min(w, h) * .095;
    const glow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, sunR * 2.8);
    glow.addColorStop(0, theme.sun);
    glow.addColorStop(.28, theme.sun + 'bb');
    glow.addColorStop(1, theme.sun + '00');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - sunR * 3, sunY - sunR * 3, sunR * 6, sunR * 6);
    ctx.fillStyle = theme.sun;
    ctx.globalAlpha = .86;
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR * .53, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    if (!reducedMotion) {
      ctx.save(); ctx.translate(sunX, sunY); ctx.rotate(state.elapsed * .018);
      ctx.strokeStyle = theme.sun; ctx.globalAlpha = .15; ctx.lineWidth = 2;
      for (let i = 0; i < 16; i++) {
        ctx.rotate(Math.PI / 8); ctx.beginPath(); ctx.moveTo(0, sunR * .72); ctx.lineTo(0, sunR * 1.02); ctx.stroke();
      }
      ctx.restore();
    }

    for (const cloud of state.clouds) drawCloud(cloud.x, cloud.y, cloud.w, cloud.alpha);

    // Far rolling hills.
    ctx.fillStyle = theme.far;
    ctx.beginPath();
    ctx.moveTo(0, ground * .67);
    for (let x = 0; x <= w + 20; x += 20) {
      const y = ground * (.61 + .035 * Math.sin(x * .006 + state.distance * .00012) + .025 * Math.sin(x * .013));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, ground); ctx.lineTo(0, ground); ctx.closePath(); ctx.fill();

    ctx.fillStyle = theme.mid;
    ctx.beginPath();
    ctx.moveTo(0, ground * .79);
    for (let x = 0; x <= w + 20; x += 20) {
      const y = ground * (.73 + .035 * Math.sin(x * .007 + 2 + state.distance * .0002) + .018 * Math.cos(x * .016));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, ground); ctx.lineTo(0, ground); ctx.closePath(); ctx.fill();

    // Distant sunflower rows move slowly for parallax depth.
    const farOffset = (state.distance * .12) % 76;
    for (let x = -farOffset - 20; x < w + 90; x += 76) {
      drawSmallSunflower(x + 25, ground * .71 + 8 * Math.sin(x * .04), 15, Math.sin(state.elapsed * .7 + x) * .035);
    }
    const midOffset = (state.distance * .28) % 112;
    for (let x = -midOffset - 40; x < w + 130; x += 112) {
      drawSmallSunflower(x + 45, ground * .83 + 6 * Math.sin(x * .03), 24, Math.sin(state.elapsed * .85 + x * .02) * .045);
    }

    // Rich grass floor with soft colour variation.
    const floor = ctx.createLinearGradient(0, ground, 0, h);
    floor.addColorStop(0, theme.groundTop);
    floor.addColorStop(1, theme.groundBottom);
    ctx.fillStyle = floor;
    ctx.fillRect(0, ground, w, h - ground);
    ctx.fillStyle = 'rgba(255,245,194,.22)';
    ctx.fillRect(0, ground, w, 3);

    const grassOffset = (state.distance * .9) % 42;
    for (let x = -grassOffset; x < w + 42; x += 42) {
      const baseY = ground + 17 + ((Math.sin(x * .11) + 1) * 13);
      ctx.strokeStyle = 'rgba(27,87,47,.28)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, baseY + 9); ctx.quadraticCurveTo(x - 4, baseY, x - 7, baseY - 6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 8, baseY + 10); ctx.quadraticCurveTo(x + 12, baseY + 2, x + 14, baseY - 5); ctx.stroke();
    }

    // Foreground leaves and occasional large flowers.
    const frontOffset = (state.distance * .52) % 190;
    for (let x = -frontOffset - 60; x < w + 190; x += 190) {
      const y = h - 4;
      ctx.save(); ctx.translate(x + 45, y); ctx.rotate(Math.sin(state.elapsed * .8 + x) * .08);
      ctx.fillStyle = 'rgba(30,92,49,.52)';
      ctx.beginPath(); ctx.ellipse(-22, -24, 30, 10, -.45, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(24, -18, 26, 9, .42, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Twilight fireflies add a quiet change of mood without changing the game.
    if (theme.night) {
      for (let i = 0; i < 22; i++) {
        const x = ((i * 137 + state.distance * .08) % (w + 30)) - 15;
        const y = h * (.15 + ((i * 47) % 55) / 100);
        const a = .25 + .35 * (Math.sin(state.elapsed * 2.4 + i) + 1) / 2;
        ctx.fillStyle = `rgba(255,235,147,${a})`;
        ctx.beginPath(); ctx.arc(x, y, 1.5 + (i % 3) * .45, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function drawRock(o) {
    const x = o.x, y = state.ground, w = o.w, h = o.h;
    ctx.save();
    ctx.shadowColor = 'rgba(27,55,32,.25)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
    const g = ctx.createLinearGradient(x, y - h, x + w, y);
    g.addColorStop(0, '#c0c1a7'); g.addColorStop(.45, '#858d78'); g.addColorStop(1, '#4d6554');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x + w * .04, y);
    ctx.quadraticCurveTo(x - w * .02, y - h * .45, x + w * .24, y - h * .72);
    ctx.quadraticCurveTo(x + w * .42, y - h * 1.1, x + w * .67, y - h * .73);
    ctx.quadraticCurveTo(x + w * 1.08, y - h * .58, x + w * .96, y);
    ctx.closePath(); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    ctx.beginPath(); ctx.ellipse(x + w * .37, y - h * .67, w * .17, h * .13, -.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(43,68,53,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + w * .63, y - h * .55); ctx.lineTo(x + w * .72, y - h * .31); ctx.stroke();
    ctx.restore();
  }

  function drawLog(o) {
    const x = o.x, y = state.ground - o.h * .2, w = o.w, h = o.h * .62;
    ctx.save();
    ctx.shadowColor = 'rgba(33,45,25,.25)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = 5;
    const g = ctx.createLinearGradient(x, y - h, x, y + h * .2);
    g.addColorStop(0, '#c68b4e'); g.addColorStop(.45, '#8c572e'); g.addColorStop(1, '#58391f');
    ctx.fillStyle = g; roundedRect(x, y - h, w, h, h * .42); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(66,39,20,.52)'; ctx.lineWidth = 2;
    for (let i = 1; i < 5; i++) {
      const gx = x + w * i / 5;
      ctx.beginPath(); ctx.moveTo(gx, y - h * .76); ctx.quadraticCurveTo(gx + 5, y - h * .38, gx - 2, y - h * .1); ctx.stroke();
    }
    ctx.fillStyle = '#e3b27a'; ctx.beginPath(); ctx.ellipse(x + w - h * .38, y - h * .5, h * .32, h * .42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8d5b32'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x + w - h * .38, y - h * .5, h * .2, h * .28, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawStump(o) {
    const x = o.x, y = state.ground, w = o.w, h = o.h;
    ctx.save();
    ctx.shadowColor = 'rgba(35,50,25,.24)'; ctx.shadowBlur = 9; ctx.shadowOffsetY = 5;
    const g = ctx.createLinearGradient(x, y - h, x + w, y);
    g.addColorStop(0, '#a66c3d'); g.addColorStop(.5, '#764628'); g.addColorStop(1, '#4f3422');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x + w * .1, y); ctx.lineTo(x + w * .18, y - h * .88); ctx.quadraticCurveTo(x + w * .5, y - h * 1.08, x + w * .84, y - h * .88); ctx.lineTo(x + w * .92, y); ctx.closePath(); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#d5a16a'; ctx.beginPath(); ctx.ellipse(x + w * .5, y - h * .88, w * .34, h * .13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8b5b35'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x + w * .5, y - h * .88, w * .21, h * .075, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  function drawBranch(o) {
    const x = o.x, y = state.ground - state.size * 1.15, w = o.w, h = state.size * .22;
    ctx.save();
    ctx.shadowColor = 'rgba(34,48,28,.2)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 3;
    const g = ctx.createLinearGradient(x, y - h, x, y + h);
    g.addColorStop(0, '#a87343'); g.addColorStop(1, '#5d3c25');
    ctx.fillStyle = g; roundedRect(x, y, w, h, h * .48); ctx.fill();
    ctx.shadowColor = 'transparent';
    for (let i = 0; i < 4; i++) {
      const lx = x + w * (.18 + i * .2), ly = y + Math.sin(i * 2) * h;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate((i % 2 ? 1 : -1) * .55);
      ctx.fillStyle = i % 2 ? '#6da65b' : '#4b8b49';
      ctx.beginPath(); ctx.ellipse(0, -state.size * .2, state.size * .2, state.size * .085, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawObstacle(o) {
    if (o.type === 'rock') drawRock(o);
    else if (o.type === 'log') drawLog(o);
    else if (o.type === 'stump') drawStump(o);
    else drawBranch(o);
  }

  function drawSeed(seed) {
    const y = seed.y + Math.sin(seed.bob) * state.size * .045;
    ctx.save(); ctx.translate(seed.x, y); ctx.rotate(Math.sin(seed.spin) * .18);
    if (seed.golden) {
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, seed.r * 3.5);
      glow.addColorStop(0, 'rgba(255,244,165,.7)'); glow.addColorStop(1, 'rgba(255,220,80,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, seed.r * 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = seed.golden ? '#ffcf4c' : '#4a2c17';
    ctx.beginPath(); ctx.ellipse(0, 0, seed.r * .72, seed.r * 1.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = seed.golden ? '#fff2a6' : '#f4dfae';
    ctx.beginPath(); ctx.ellipse(-seed.r * .18, -seed.r * .12, seed.r * .18, seed.r * .72, -.18, 0, Math.PI * 2); ctx.fill();
    if (seed.golden) {
      ctx.fillStyle = '#fff8d7'; ctx.font = `bold ${Math.round(seed.r * 1.8)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✦', 0, -seed.r * 1.8);
    }
    ctx.restore();
  }

  function drawPower(power) {
    const y = power.y + Math.sin(power.spin * 1.4) * state.size * .09;
    ctx.save(); ctx.translate(power.x, y); ctx.rotate(power.spin * .22);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, power.r * 2.8);
    glow.addColorStop(0, 'rgba(255,244,175,.58)'); glow.addColorStop(1, 'rgba(255,220,90,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, power.r * 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = power.type === 'shield' ? '#fff0ad' : '#b9e6a0';
    ctx.strokeStyle = power.type === 'shield' ? '#d99a27' : '#4f9650'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, power.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#573919'; ctx.font = `bold ${Math.round(power.r * 1.2)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(power.type === 'shield' ? '✿' : '✧', 0, 1);
    ctx.restore();
  }

  const FLOWER_PALETTES = {
    sunflower:['#fff0a0','#ffc52e','#e58d18'], rose:['#ffdce5','#e887a2','#a94465'], tulip:['#ffd5c5','#ee927b','#b95245'], lily:['#fffdf0','#eadcb1','#c5a76d'], lavender:['#e9dfff','#bba4e5','#8066b5'], daisy:['#fffef0','#f5e28a','#d2b648'], cherry:['#fff0f5','#f5b6ce','#d77d9f'], hydrangea:['#e8f3ff','#a9c9ed','#668fc4']
  };
  function drawFlowerFace(x, y, size, mood) {
    const flowerPalette = FLOWER_PALETTES[document.documentElement.dataset.flower] || FLOWER_PALETTES.sunflower;
    ctx.save(); ctx.translate(x, y);
    const n = 16;
    // Two petal rings, each with a soft highlight and a slightly varied length.
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < n; i++) {
        const a = (i + layer * .5) * Math.PI * 2 / n;
        const wobble = 1 + .035 * Math.sin(state.elapsed * 5 + i * 1.7);
        const len = size * (layer ? .91 : .78) * wobble;
        const width = size * (layer ? .19 : .22);
        ctx.save(); ctx.rotate(a);
        const petal = ctx.createLinearGradient(0, -size * .22, 0, -len);
        petal.addColorStop(0, layer ? flowerPalette[0] : flowerPalette[1]);
        petal.addColorStop(.52, layer ? flowerPalette[1] : flowerPalette[2]);
        petal.addColorStop(1, layer ? flowerPalette[2] : flowerPalette[2]);
        ctx.fillStyle = petal;
        ctx.beginPath(); ctx.moveTo(0, -size * .28);
        ctx.bezierCurveTo(width * 1.45, -size * .45, width * 1.05, -len * .78, 0, -len);
        ctx.bezierCurveTo(-width * 1.05, -len * .78, -width * 1.45, -size * .45, 0, -size * .28);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,237,155,.28)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
      }
    }
    const r = size * .47;
    const core = ctx.createRadialGradient(-r * .3, -r * .34, r * .08, 0, 0, r);
    core.addColorStop(0, '#a86a2a'); core.addColorStop(.55, '#70421e'); core.addColorStop(1, '#3f260f');
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    // Seed spiral on the flower's centre.
    ctx.fillStyle = 'rgba(238,183,100,.56)';
    for (let i = 0; i < 52; i++) {
      const a = i * 2.39996, rr = r * Math.sqrt(i / 52) * .88;
      ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, Math.max(1, r * .035), 0, Math.PI * 2); ctx.fill();
    }
    const ex = r * .34, ey = -r * .08;
    ctx.fillStyle = 'rgba(255,112,130,.55)';
    ctx.beginPath(); ctx.ellipse(-r * .58, r * .22, r * .17, r * .1, 0, 0, Math.PI * 2); ctx.ellipse(r * .58, r * .22, r * .17, r * .1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#241406'; ctx.lineCap = 'round'; ctx.lineWidth = r * .075;
    if (mood === 'dizzy') {
      for (const sx of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(sx * ex - r * .12, ey - r * .1); ctx.lineTo(sx * ex + r * .12, ey + r * .1); ctx.moveTo(sx * ex + r * .12, ey - r * .1); ctx.lineTo(sx * ex - r * .12, ey + r * .1); ctx.stroke();
      }
    } else if (mood === 'happy') {
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * ex, ey + r * .04, r * .13, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); }
    } else if (state.player.blink < 0) {
      for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * ex - r * .12, ey); ctx.quadraticCurveTo(sx * ex, ey + r * .07, sx * ex + r * .12, ey); ctx.stroke(); }
    } else {
      for (const sx of [-1, 1]) {
        ctx.fillStyle = '#211306'; ctx.beginPath(); ctx.ellipse(sx * ex, ey, r * .16, r * .21, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff9e9'; ctx.beginPath(); ctx.arc(sx * ex + r * .055, ey - r * .075, r * .065, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.strokeStyle = '#281506'; ctx.lineWidth = r * .07;
    if (mood === 'dizzy') {
      ctx.fillStyle = '#281506'; ctx.beginPath(); ctx.ellipse(0, r * .34, r * .09, r * .12, 0, 0, Math.PI * 2); ctx.fill();
    } else if (mood === 'happy' || mood === 'air') {
      ctx.fillStyle = '#281506'; ctx.beginPath(); ctx.moveTo(-r * .2, r * .22); ctx.quadraticCurveTo(0, r * .62, r * .2, r * .22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff7b8b'; ctx.beginPath(); ctx.ellipse(0, r * .42, r * .09, r * .055, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.moveTo(-r * .13, r * .26); ctx.quadraticCurveTo(0, r * .4, r * .13, r * .26); ctx.stroke();
    }
    ctx.restore();
  }

  function drawHero() {
    const p = state.player, s = state.size, baseY = state.ground - p.height;
    const airborne = p.height > 1;
    const shadowScale = clamp(1 - p.height / (s * 3), .28, 1);
    ctx.save();
    ctx.fillStyle = `rgba(24,58,32,${.24 * shadowScale})`;
    ctx.beginPath(); ctx.ellipse(p.x, state.ground + 5, s * .48 * shadowScale, s * .105 * shadowScale, 0, 0, Math.PI * 2); ctx.fill();
    if (state.shake > 0) ctx.translate(rand(-2, 2) * state.shake * 2, rand(-1, 1) * state.shake * 2);
    if (state.invulnerable > 0 && Math.floor(state.elapsed * 13) % 2 === 0) ctx.globalAlpha = .55;
    const slide = p.slide > 0;
    const runBob = p.onGround && !slide ? Math.abs(Math.sin(p.run)) * s * .075 : 0;
    const squashX = 1 + p.squash * .12;
    const squashY = 1 - p.squash * .12;
    ctx.translate(p.x, baseY - runBob);
    ctx.rotate(p.tilt + (p.hit > 0 ? -.22 : 0));
    ctx.scale(squashX, squashY);

    if (state.shield > 0) {
      ctx.strokeStyle = 'rgba(255,245,178,.72)'; ctx.lineWidth = 2.2;
      ctx.shadowColor = '#fff1a6'; ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.ellipse(0, -s * .82, s * .72, s * 1.02, 0, 0, Math.PI * 2); ctx.stroke(); ctx.shadowBlur = 0;
    }

    const legSwing = !slide && p.onGround ? Math.sin(p.run) * s * .2 : 0;
    // Little feet.
    ctx.fillStyle = '#2e6939';
    ctx.beginPath(); ctx.ellipse(-s * .13 + legSwing, -s * .035, s * .16, s * .075, -.12, 0, Math.PI * 2); ctx.ellipse(s * .13 - legSwing, -s * .035, s * .16, s * .075, .12, 0, Math.PI * 2); ctx.fill();

    // Stem body with a soft highlight.
    const bodyTop = slide ? -s * .5 : -s * .85;
    const stem = ctx.createLinearGradient(-s * .12, bodyTop, s * .12, 0);
    stem.addColorStop(0, '#2d713e'); stem.addColorStop(.48, '#69ad54'); stem.addColorStop(1, '#2c6d3a');
    ctx.strokeStyle = stem; ctx.lineWidth = s * (slide ? .17 : .2); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -s * .12); ctx.quadraticCurveTo(Math.sin(p.run * .5) * s * .05, -s * .48, 0, bodyTop); ctx.stroke();

    // Leaf arms swing while running and lift when airborne or celebrating.
    const armUp = airborne || p.happy > 0 || state.phase === 'won';
    const armSwing = !slide && p.onGround ? Math.sin(p.run) * .42 : 0;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * s * .08, -s * (slide ? .31 : .34));
      ctx.rotate(side * (armUp ? -.76 + Math.sin(p.run * 1.4) * .12 : -.18) + side * armSwing);
      ctx.fillStyle = side < 0 ? '#4d9848' : '#69ad54';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(side * s * .22, -s * .19, side * s * .49, -s * .015); ctx.quadraticCurveTo(side * s * .25, s * .17, 0, 0); ctx.fill();
      ctx.strokeStyle = 'rgba(30,83,40,.42)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(side * s * .39, 0); ctx.stroke();
      ctx.restore();
    }

    const headY = slide ? -s * .82 : -s * 1.13;
    const mood = p.hit > 0 ? 'dizzy' : p.happy > 0 || state.phase === 'won' ? 'happy' : airborne ? 'air' : 'idle';
    drawFlowerFace(0, headY, s * (slide ? .54 : .72), mood);
    if (state.phase === 'over') {
      ctx.fillStyle = '#ffe16a'; ctx.font = `bold ${s * .3}px system-ui`; ctx.textAlign = 'center';
      ctx.fillText('✦', -s * .54, headY - s * .65); ctx.fillText('✦', s * .55, headY - s * .58);
    }
    ctx.restore();
  }

  function drawParticles() {
    for (const p of state.particles) {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.save(); ctx.globalAlpha = alpha; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.type === 'petal') {
        ctx.beginPath(); ctx.ellipse(0, 0, p.size * 1.8, p.size * .68, 0, 0, Math.PI * 2); ctx.fill();
      } else if (p.type === 'star') {
        ctx.font = `bold ${p.size * 2.2}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('✦', 0, 0);
      } else {
        ctx.beginPath(); ctx.arc(0, 0, p.size * alpha, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function render() {
    if (!state.width || !state.height) return;
    ctx.save();
    if (state.shake > 0) ctx.translate(rand(-4, 4) * state.shake * 3, rand(-2, 2) * state.shake * 3);
    drawBackground();
    for (const seed of state.collectibles) if (!seed.got) drawSeed(seed);
    for (const power of state.powerups) if (!power.got) drawPower(power);
    for (const obstacle of state.obstacles) drawObstacle(obstacle);
    drawHero();
    drawParticles();
    ctx.restore();
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,245,225,${state.flash * .65})`;
      ctx.fillRect(0, 0, state.width, state.height);
    }
  }

  function loop(now) {
    if (state.phase !== 'playing') return;
    const dt = Math.min(.033, Math.max(0, (now - state.last) / 1000));
    state.last = now;
    update(dt);
    render();
    if (state.phase === 'playing') state.raf = requestAnimationFrame(loop);
  }

  // ---------- Input ----------
  let pointerStart = null;
  canvas.tabIndex = 0;
  canvas.addEventListener('pointerdown', (event) => {
    if (state.phase !== 'playing') return;
    pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
    try { canvas.setPointerCapture(event.pointerId); } catch (_) {}
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!pointerStart || state.phase !== 'playing') return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    if (dy > 25 && dy > Math.abs(dx)) slide();
    else if (dy < -25 && Math.abs(dy) > Math.abs(dx)) jump();
    else jump();
    pointerStart = null;
  });
  canvas.addEventListener('pointercancel', () => { pointerStart = null; });

  window.addEventListener('keydown', (event) => {
    if (modal.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (state.phase === 'playing') pauseGame();
      else if (state.phase === 'paused') resumeGame();
      else closeGame();
      return;
    }
    if (state.phase !== 'playing') return;
    if ([' ', 'ArrowUp', 'ArrowDown', 'w', 'W', 's', 'S'].includes(event.key)) event.preventDefault();
    if (event.key === ' ' || event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') jump();
    else if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') slide();
  });

  $('jumpButton').addEventListener('pointerdown', (event) => { event.preventDefault(); jump(); });
  $('slideButton').addEventListener('pointerdown', (event) => { event.preventDefault(); slide(); });
  $('startGame').addEventListener('click', resetRun);
  $('pauseGame').addEventListener('click', pauseGame);
  $('resumeGame').addEventListener('click', resumeGame);
  $('restartFromPause').addEventListener('click', resetRun);
  $('playAgain').addEventListener('click', resetRun);
  $('exitGame').addEventListener('click', closeGame);
  $('backToBirthday').addEventListener('click', closeGame);
  window.addEventListener('birthday:open-game', openGame);
  window.addEventListener('resize', () => { resize(); render(); }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.phase === 'playing') pauseGame();
  });

  // Small, read-only diagnostics for repeatable browser QA.
  window.SunflowerRun = Object.freeze({
    getState: () => ({
      phase: state.phase, seeds: state.seeds, lastMilestone: state.lastMilestone, nextMilestone: state.nextMilestone, score: state.score, best: state.best,
      lives: state.lives, zone: biomes[state.biome].name, renderer: 'Canvas 2D · classic side-scroller',
      speed: Math.round(state.speed), elapsed: Number(state.elapsed.toFixed(2)),
      obstacles: state.obstacles.length, collectibles: state.collectibles.length
    }),
    jump,
    slide,
    pause: pauseGame,
    resume: resumeGame
  });

  window.SunflowerQuest = window.SunflowerRun;
  window.addEventListener('bloomwish:personalized', () => {
    try { state.best = Number(localStorage.getItem(bestStorageKey()) || 0); } catch (_) { state.best = 0; }
    prepareGameCopy();
    updateHud();
  });
  prepareGameCopy();
  resize();
  render();
})();
