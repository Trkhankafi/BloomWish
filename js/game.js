/*
 * BloomWish flower run: a side-scrolling game with the chosen flower as the runner.
 * Scenery and obstacles are drawn by game-art.js (load it before this file).
 */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const modal = $('gameModal');
  const canvas = $('gameCanvas');
  if (!modal || !canvas) return;
  const art = window.BloomArt;
  if (!art || !window.BloomFlowers) return;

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
  const GRAVITY = 2250;
  const JUMP_BUFFER = .14; // a jump pressed just before landing still counts
  const FACTS = {
    sunflower: [
      'A sunflower head is made of hundreds of tiny flowers packed together.',
      'Young sunflowers can follow the sun across the sky as they grow.',
      'A sunflower seed is technically a small fruit called an achene.'
    ],
    rose: ['Roses belong to the same plant family as apples and strawberries.', 'Rose hips, the fruit of the rose, are rich in vitamin C.'],
    tulip: ['Tulips grow from bulbs.', 'Cut tulips can keep growing in the vase.'],
    lily: ['True lilies grow from scaly bulbs.', 'True lilies are very poisonous to cats, so keep them apart.'],
    lavender: ['Lavender belongs to the mint family.', 'Bees are very fond of lavender.'],
    daisy: ['A daisy head is made of many tiny flowers.', 'The name daisy comes from “day’s eye”.'],
    cherry: ['In Japan, the custom of enjoying cherry blossoms is called hanami.', 'Cherry trees belong to the rose family.'],
    hydrangea: ['In some hydrangeas, soil acidity can change the flowers from blue to pink.', 'A hydrangea head is a cluster of many small flowers.']
  };

  const biomes = [
    {
      name: 'Sunrise meadow',
      skyTop: '#64b9ed', skyBottom: '#e5f7ff', sun: '#fff2b0',
      far: '#b8d995', mid: '#77b75c', groundTop: '#68b34f', groundBottom: '#2f713c',
      flower: '#ffc52e', flowerDark: '#e99a18', glow: '#ffe9a0',
      cloud: 'rgba(255,255,255,.92)', night: false
    },
    {
      name: 'Golden hour',
      skyTop: '#e99562', skyBottom: '#ffe4a8', sun: '#fff0bd',
      far: '#c7a66d', mid: '#7c9b4d', groundTop: '#729c45', groundBottom: '#355d35',
      flower: '#ffbd32', flowerDark: '#dc831a', glow: '#ffdb83',
      cloud: 'rgba(255,246,220,.84)', night: false
    },
    {
      name: 'Sunset field',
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
    lastMilestone: 0, nextMilestone: FIRST_MILESTONE, milestoneTimer: 0,
    combo: 0, comboTimer: 0, shield: 0, magnet: 0, invulnerable: 0,
    spawnObstacle: 1.25, spawnSeed: 0.55, spawnPower: 11,
    biome: 0, envFrom: 0, envT: 1, clock: 0, shake: 0, flash: 0, freeze: 0, dustTimer: 0, frameAvg: 16, factIndex: 0,
    player: { x: 0, height: 0, vy: 0, onGround: true, slide: 0, run: 0, blink: 2, happy: 0, squash: 0, tilt: 0, hit: 0 },
    obstacles: [], collectibles: [], powerups: [], particles: [], clouds: [],
    toastTimer: 0, hudTimer: 0, lastObstacle: ''
  };

  try {
    state.best = Math.max(
      Number(localStorage.getItem(bestStorageKey()) || 0)
    );
    state.factIndex = Number(localStorage.getItem('sunrun-fact') || 0) || 0;
  } catch (_) { /* private browsing can disable local storage */ }

  // Names the game after the chosen flower.
  function prepareGameCopy() {
    const flower = window.BloomWishConfig?.flowerName || 'Flower';
    $('gameBrand').textContent = `${flower} run`;
    $('runText').textContent = `Be a ${flower.toLowerCase()}. Jump the logs, duck the branches and collect seeds.`;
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
    state.size = clamp(Math.min(h * 0.108, w * 0.165), 43, 84);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!modal.hidden) art.build(w, h, state.ground, state.size, dpr);
    if (!state.player.x) state.player.x = Math.max(state.size * 1.25, w * 0.155);
    else state.player.x = clamp(w * 0.155, state.size * 1.1, w * 0.3);
    if (state.player.onGround) state.player.height = 0;
  }

  function playSfx(kind) {
    if (window.BirthdayAudio && typeof window.BirthdayAudio.playSfx === 'function') {
      window.BirthdayAudio.playSfx(kind);
    }
  }

  function showToast(message) {
    const toast = $('gameToast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 1450);
  }

  function updateHud() {
    $('seedCount').textContent = state.seeds.toLocaleString();
    $('scoreCount').textContent = state.score.toLocaleString();
    const span = Math.max(1, state.nextMilestone - state.lastMilestone);
    const progress = (state.seeds - state.lastMilestone) / span * 100;
    $('seedProgress').style.width = `${clamp(progress, 0, 100)}%`;
    $('seedNext').textContent = `Next party at ${state.nextMilestone.toLocaleString()}`;
    $('lifeCount').textContent = state.lives ? '♥ '.repeat(state.lives).trim() : '0';
    $('lifeCount').setAttribute('aria-label', `${state.lives} hearts remaining`);
    $('comboCount').textContent = state.combo >= 2 ? `${state.combo}×` : '0';
    const power = state.shield > 0 ? `Petal shield ${Math.ceil(state.shield)}s` : state.magnet > 0 ? `Seed magnet ${Math.ceil(state.magnet)}s` : '';
    $('powerStatus').textContent = power;
    $('powerStatus').classList.toggle('is-active', Boolean(power));
    $('zoneLabel').textContent = biomes[state.biome].name;
  }

  function clearMilestoneCelebration() {
    window.clearTimeout(state.milestoneTimer);
    $('party')?.classList.remove('is-visible');
  }

  // Every so many seeds a short party appears over the game. The run goes on underneath.
  function showMilestoneCelebration(milestone) {
    let party = $('party');
    if (!party) {
      party = document.createElement('div');
      party.id = 'party';
      party.className = 'party';
      party.setAttribute('role', 'status');
      party.innerHTML = '<span aria-hidden="true"></span><strong></strong><em></em>';
      canvas.parentElement.appendChild(party);
    }
    const next = milestone === FIRST_MILESTONE ? 100 : milestone + MILESTONE_GAP;
    party.querySelector('span').innerHTML = window.BloomFlowers.svg(flowerKey(), { stem: false });
    party.querySelector('strong').textContent = `${milestone.toLocaleString()} seeds!`;
    party.querySelector('em').textContent = `Next party at ${next.toLocaleString()}`;
    party.classList.add('is-visible');
    window.clearTimeout(state.milestoneTimer);
    state.milestoneTimer = window.setTimeout(() => party.classList.remove('is-visible'), 3000);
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
    state.elapsed = 0; state.distance = 0; state.biome = 0; state.envFrom = 0; state.envT = 1;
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
    state.envFrom = 0;
    state.envT = 1;
    state.shake = 0;
    state.flash = 0;
    state.freeze = 0;
    state.distance = 0;
    state.hudTimer = 0;
    state.lastObstacle = '';
    state.player = {
      x: Math.max(state.size * 1.25, state.width * .155), height: 0, vy: 0,
      onGround: true, slide: 0, run: 0, blink: 2.1, happy: 0,
      squash: 0, tilt: 0, hit: 0, squashV: 0, held: false, buffer: 0, dive: false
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
    $('gameToast').classList.remove('is-visible');
    updateHud();
    state.phase = 'playing';
    state.last = performance.now();
    cancelAnimationFrame(state.raf);
    state.raf = requestAnimationFrame(loop);
  }

  function launch() {
    const p = state.player;
    p.vy = Math.sqrt(2 * GRAVITY * state.size * 2.15);
    p.onGround = false;
    p.slide = 0;
    p.buffer = 0;
    p.squashV = -7;
    puff(p.x, 5);
    playSfx('jump');
  }

  // held = the button is still down: the jump floats higher until released.
  function jump(held = false) {
    if (state.phase !== 'playing') return;
    const p = state.player;
    p.held = held === true;
    if (p.onGround) launch();
    else p.buffer = JUMP_BUFFER;
  }

  function releaseJump() {
    state.player.held = false;
  }

  function slide() {
    if (state.phase !== 'playing') return;
    const p = state.player;
    p.buffer = 0;
    if (p.onGround) {
      p.slide = Math.max(p.slide, .72);
    } else {
      // Dive back to the ground and roll straight into a slide.
      p.held = false;
      p.dive = true;
      p.vy = Math.min(p.vy, -900);
    }
  }

  function puff(x, amount, spread = 1) {
    if (reducedMotion) return;
    for (let i = 0; i < amount; i++) {
      state.particles.push({
        x: x + rand(-.3, .2) * state.size, y: state.ground - rand(0, 5),
        vx: rand(-150, -30) * spread, vy: rand(-55, -8) * spread,
        life: rand(.3, .6), maxLife: .6, size: rand(3, 6), rot: 0, spin: 0,
        color: '#e6cba0', type: 'dust'
      });
    }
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
    showToast(seed.golden ? 'Golden seed! +3' : state.combo >= 3 ? `${state.combo}× sunshine streak!` : '+1 seed');
    playSfx('collect');
    checkSeedMilestones();
  }

  function collectPower(power) {
    power.got = true;
    if (power.type === 'shield') {
      state.shield = 7;
      showToast('Petal shield is protecting you');
      playSfx('shield');
    } else {
      state.magnet = 8;
      showToast('Seed magnet activated');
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
      showToast('Your petal shield saved you!');
      playSfx('shield');
      addParticle(state.player.x, state.ground - state.size, '#fff0a0', 'star', 18);
      updateHud();
      return;
    }
    state.lives -= 1;
    state.freeze = reducedMotion ? 0 : .09; // short hit-stop so the bump lands
    state.invulnerable = 1.25;
    state.shake = .28;
    state.flash = .18;
    state.player.hit = .55;
    state.player.squashV = 9;
    state.combo = 0;
    state.comboTimer = 0;
    showToast(state.lives ? 'Just a bump. Keep going!' : 'Out of hearts');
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
    window.clearTimeout(state.toastTimer);
    $('gameToast').classList.remove('is-visible');
    if (state.score > state.best) {
      state.best = state.score;
      try {
        localStorage.setItem(bestStorageKey(), String(state.best));
      } catch (_) { /* storage is optional */ }
    }
    const facts = FACTS[flowerKey()] || FACTS.sunflower;
    const fact = facts[state.factIndex % facts.length];
    state.factIndex += 1;
    try { localStorage.setItem('sunrun-fact', String(state.factIndex)); } catch (_) {}
    $('resultFact').textContent = `Did you know? ${fact}`;
    $('resultMessage').textContent = state.lastMilestone > 0
      ? `You made it past ${state.lastMilestone.toLocaleString()} seeds. The next party is at ${state.nextMilestone.toLocaleString()}.`
      : 'The first party is at 20 seeds.';
    $('resultSeeds').textContent = state.seeds.toLocaleString();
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
    state.envT = Math.min(1, state.envT + dt / 4);
    if (nextBiome !== state.biome) {
      state.envFrom = state.biome;
      state.envT = 0;
      state.biome = nextBiome;
      $('zoneLabel').textContent = biomes[state.biome].name;
      showToast(state.biome === 0 ? 'A fresh sunrise over the meadow!' : state.biome === 1 ? 'The golden grove awaits!' : 'Welcome to Twilight Bloom');
    }

    const p = state.player;
    if (!p.onGround) {
      const gravity = p.vy > 0 ? GRAVITY * (p.held ? .81 : 1) : GRAVITY * 1.15;
      p.vy -= gravity * dt;
      p.height += p.vy * dt;
      if (p.height <= 0) {
        const impact = Math.min(1.4, -p.vy / 750);
        p.height = 0;
        p.vy = 0;
        p.onGround = true;
        p.squashV = 6 * impact;
        puff(p.x + state.size * .2, Math.round(9 * impact), 1.2);
        if (p.dive) { p.dive = false; p.slide = .6; }
        else if (p.buffer > 0) launch();
      }
    }
    p.buffer = Math.max(0, p.buffer - dt);
    p.slide = Math.max(0, p.slide - dt);
    p.run += dt * (10 + state.speed * .018);
    p.blink -= dt;
    if (p.blink < -.12) p.blink = rand(1.5, 3.8);
    p.happy = Math.max(0, p.happy - dt);
    // Damped spring: stretch on take-off, squash on landing, then settle.
    p.squashV += (-p.squash * 260 - p.squashV * 18) * dt;
    p.squash = clamp(p.squash + p.squashV * dt, -1.6, 1.8);
    p.hit = Math.max(0, p.hit - dt);
    p.tilt = p.onGround ? Math.sin(p.run * 2) * .018 : clamp(-p.vy / 2600, -.14, .18);
    state.dustTimer -= dt;
    if (state.dustTimer <= 0 && p.onGround) {
      puff(p.x, p.slide > 0 ? 3 : 1, p.slide > 0 ? 1.3 : .7);
      state.dustTimer = p.slide > 0 ? .05 : .17;
    }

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
      const overlapX = heroX + state.size * .26 > obstacle.x + obstacle.w * .12 && heroX - state.size * .26 < obstacle.x + obstacle.w * .88;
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
          showToast('Beautiful jump! +35');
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
      particle.vy += (particle.type === 'dust' ? 30 : 230) * dt;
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
  function drawSeed(seed) {
    const y = seed.y + Math.sin(seed.bob) * state.size * .045;
    ctx.save(); ctx.translate(seed.x, y); ctx.rotate(Math.sin(seed.spin) * .18);
    // Bright halo and rim so seeds stay easy to spot against the field.
    const halo = ctx.createRadialGradient(0, 0, seed.r * .5, 0, 0, seed.r * 2.3);
    halo.addColorStop(0, 'rgba(255,246,190,.85)'); halo.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, seed.r * 2.3, 0, Math.PI * 2); ctx.fill();
    if (seed.golden) {
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, seed.r * 3.5);
      glow.addColorStop(0, 'rgba(255,244,165,.7)'); glow.addColorStop(1, 'rgba(255,220,80,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, seed.r * 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = seed.golden ? '#ffcf4c' : '#4a2c17';
    ctx.beginPath(); ctx.ellipse(0, 0, seed.r * .78, seed.r * 1.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,238,160,.95)'; ctx.lineWidth = 1.6; ctx.stroke();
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

  // The character's head is the chosen flower, with the face drawn on top.
  function flowerKey() {
    return document.documentElement.dataset.flower || 'sunflower';
  }

  function drawFlowerFace(x, y, size, mood) {
    const key = flowerKey();
    const head = window.BloomFlowers.raster(key);
    const face = window.BloomFlowers.face(key);
    const w = size * 2.05;
    ctx.save();
    ctx.translate(x, y);
    if (head) {
      ctx.save();
      ctx.shadowColor = 'rgba(40,24,6,.35)'; ctx.shadowBlur = 9; ctx.shadowOffsetX = -4; ctx.shadowOffsetY = 4;
      const sway = 1 + .02 * Math.sin(state.elapsed * 5);
      ctx.drawImage(head, -w / 2 * sway, -w / 2, w * sway, w);
      ctx.restore();
    }
    ctx.translate((face.x - 100) / 200 * w, (face.y - 100) / 200 * w);
    const r = face.r / 200 * w;
    if (face.disc) {
      const soft = ctx.createRadialGradient(0, 0, r * .6, 0, 0, r * 1.08);
      soft.addColorStop(0, face.disc); soft.addColorStop(.8, face.disc); soft.addColorStop(1, `${face.disc}00`);
      ctx.fillStyle = soft;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.08, 0, Math.PI * 2); ctx.fill();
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

  // Two-bone leg: returns the knee for a hip and foot position.
  function knee(hx, hy, fx, fy, bone) {
    const dx = fx - hx, dy = fy - hy;
    const d = clamp(Math.hypot(dx, dy), .01, bone * 1.999);
    const out = Math.sqrt(Math.max(0, bone * bone - d * d / 4));
    const len = Math.hypot(dx, dy) || 1;
    return [hx + dx / 2 + (dy / len) * out, hy + dy / 2 - (dx / len) * out];
  }

  function drawLeg(hip, foot, color, footTilt) {
    const s = state.size;
    const k = knee(hip[0], hip[1], foot[0], foot[1], s * .29);
    ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = s * .105;
    ctx.beginPath(); ctx.moveTo(hip[0], hip[1]); ctx.lineTo(k[0], k[1]); ctx.lineTo(foot[0], foot[1]); ctx.stroke();
    ctx.save(); ctx.translate(foot[0], foot[1]); ctx.rotate(footTilt);
    ctx.fillStyle = '#5a3517';
    ctx.beginPath(); ctx.ellipse(s * .07, -s * .015, s * .17, s * .085, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,150,.4)';
    ctx.beginPath(); ctx.ellipse(s * .1, -s * .05, s * .09, s * .028, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawArm(x, y, angle, light) {
    const s = state.size;
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    const leaf = ctx.createLinearGradient(0, -s * .15, 0, s * .15);
    leaf.addColorStop(0, light ? '#8fc765' : '#5f9a48'); leaf.addColorStop(1, light ? '#3f8a3c' : '#2c642f');
    ctx.fillStyle = leaf;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.bezierCurveTo(s * .14, -s * .2, s * .4, -s * .14, s * .52, s * .02);
    ctx.bezierCurveTo(s * .34, s * .15, s * .14, s * .14, 0, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(225,245,170,.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s * .25, -s * .03, s * .46, s * .015); ctx.stroke();
    ctx.restore();
  }

  function drawHero() {
    const p = state.player, s = state.size, baseY = state.ground - p.height;
    const airborne = !p.onGround;
    const sliding = p.slide > 0 && p.onGround;
    const running = state.phase === 'playing' || state.phase === 'paused';
    const phase = running ? p.run * .9 : 0;
    art.shadow(ctx, p.x, state.ground + 4, s * 1.45 * clamp(1 - p.height / (s * 4), .35, 1), clamp(1 - p.height / (s * 3.6), .25, 1));

    ctx.save();
    if (state.invulnerable > 0 && Math.floor(state.elapsed * 13) % 2 === 0) ctx.globalAlpha = .55;
    ctx.translate(p.x, baseY + 2);
    ctx.rotate(p.tilt + (p.hit > 0 ? -.24 : 0));
    ctx.scale(1 + p.squash * .09, 1 - p.squash * .09);

    // Pose: hips, neck and head for running, jumping and sliding.
    const bob = airborne || sliding || !running ? 0 : Math.abs(Math.cos(phase)) * s * .07;
    const hip = sliding ? [-s * .14, -s * .2] : [0, -s * .52 - bob];
    const head = sliding ? [s * .2, -s * .5] : [s * (running ? .13 : 0), -s * 1.17 - bob];
    const shoulder = sliding ? [s * .02, -s * .3] : [hip[0] + (head[0] - hip[0]) * .42, hip[1] + (head[1] - hip[1]) * .42];

    const feet = [0, Math.PI].map((offset, i) => {
      if (sliding) return { foot: [s * (.46 + i * .14), -s * (.03 + i * .07)], tilt: -.35 };
      if (airborne) {
        const rising = p.vy > 0;
        return { foot: [s * (i ? (rising ? -.3 : .26) : (rising ? .24 : -.08)), -s * (i ? (rising ? .2 : .04) : (rising ? .26 : .1))], tilt: i && rising ? .6 : -.1 };
      }
      if (!running) return { foot: [s * (i ? .15 : -.19), 0], tilt: 0 };
      const a = phase + offset;
      const lift = Math.max(0, -Math.sin(a));
      return { foot: [Math.cos(a) * s * .36, -lift * s * .25], tilt: lift * .7 * (Math.cos(a) < 0 ? 1 : -.5) };
    });

    const swing = airborne || sliding || !running ? 0 : Math.cos(phase);
    const cheering = airborne || p.happy > 0;
    const backArm = sliding ? Math.PI + .35 : cheering ? -2.55 : 2.45 + swing * .75;
    const frontArm = sliding ? Math.PI - .15 : cheering ? -.1 : .8 + swing * .7;

    drawLeg(hip, feet[1].foot, '#2c5f2c', feet[1].tilt);
    drawArm(shoulder[0], shoulder[1], backArm, false);

    const stem = ctx.createLinearGradient(-s * .12, 0, s * .16, 0);
    stem.addColorStop(0, '#2b6a37'); stem.addColorStop(.55, '#74b65a'); stem.addColorStop(1, '#3a8240');
    ctx.strokeStyle = stem; ctx.lineWidth = s * .19; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(hip[0], hip[1]); ctx.quadraticCurveTo(hip[0] - s * .06, (hip[1] + head[1]) / 2, head[0], head[1]); ctx.stroke();

    drawLeg(hip, feet[0].foot, '#408a3a', feet[0].tilt);

    const mood = p.hit > 0 ? 'dizzy' : p.happy > 0 ? 'happy' : airborne ? 'air' : 'idle';
    const headSize = s * (sliding ? .5 : .7);
    ctx.save();
    ctx.shadowColor = 'rgba(40,24,6,.35)'; ctx.shadowBlur = 9; ctx.shadowOffsetX = -4; ctx.shadowOffsetY = 4;
    const aura = ctx.createRadialGradient(head[0], head[1], headSize * .5, head[0], head[1], headSize * 1.5);
    aura.addColorStop(0, 'rgba(255,252,225,.6)'); aura.addColorStop(1, 'rgba(255,245,190,0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(head[0], head[1], headSize * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    drawFlowerFace(head[0], head[1], headSize, mood);
    drawArm(shoulder[0], shoulder[1], frontArm, true);

    if (state.shield > 0) {
      const cy = sliding ? -s * .5 : -s * .9;
      const rx = s * .88, ry = sliding ? s * .78 : s * 1.1;
      const bubble = ctx.createRadialGradient(0, cy, s * .4, 0, cy, ry);
      bubble.addColorStop(0, 'rgba(255,246,180,0)'); bubble.addColorStop(1, 'rgba(255,238,150,.3)');
      ctx.fillStyle = bubble;
      ctx.beginPath(); ctx.ellipse(0, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,250,205,.85)'; ctx.lineWidth = 1.8; ctx.stroke();
    }
    if (state.phase === 'over') {
      ctx.fillStyle = '#ffe16a'; ctx.font = `bold ${s * .3}px system-ui`; ctx.textAlign = 'center';
      ctx.fillText('✦', -s * .54, head[1] - s * .65); ctx.fillText('✦', s * .55, head[1] - s * .58);
    }
    ctx.restore();
  }

  function drawParticles() {
    for (const p of state.particles) {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      if (p.type === 'dust') {
        ctx.globalAlpha = alpha * .5;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (2 - alpha), 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        continue;
      }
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
    if (!state.width || !state.height || modal.hidden) return;
    art.build(state.width, state.height, state.ground, state.size, state.dpr);
    const env = art.mixEnv(state.envFrom, state.biome, state.envT);
    ctx.save();
    if (state.shake > 0 && !reducedMotion) {
      // Smooth shake, slightly zoomed so no edge ever shows.
      const k = state.shake / .28;
      ctx.translate(state.width / 2, state.height / 2);
      ctx.scale(1 + .025 * k, 1 + .025 * k);
      ctx.translate(-state.width / 2 + Math.sin(state.clock * 63) * 6 * k, -state.height / 2 + Math.cos(state.clock * 51) * 4 * k);
    }
    art.background(ctx, env, state.distance, state.clock, state.clouds);
    for (const obstacle of state.obstacles) art.obstacle(ctx, obstacle);
    art.grade(ctx, env);
    for (const seed of state.collectibles) if (!seed.got) drawSeed(seed);
    for (const power of state.powerups) if (!power.got) drawPower(power);
    drawHero();
    drawParticles();
    art.foreground(ctx, env, state.distance, state.clock);
    ctx.restore();
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,245,225,${state.flash * .65})`;
      ctx.fillRect(0, 0, state.width, state.height);
    }
  }

  // One frame of the game, painted into the picture on the page.
  function poster() {
    const target = $('runPicture');
    const w = target?.clientWidth, h = target?.clientHeight;
    if (!w || !h || state.phase !== 'closed') return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const kept = { ...state };
    canvas.width = target.width = Math.round(w * dpr);
    canvas.height = target.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const size = clamp(Math.min(h * .15, w * .2), 60, 118);
    Object.assign(state, { width: w, height: h, dpr, ground: h * .785, size, phase: 'playing', elapsed: 1, distance: 900, obstacles: [], powerups: [], particles: [], clouds: [.08, .3, .52, .74, .95].map((x, i) => ({ x: x * w, y: h * (.1 + (i % 3) * .09), w: 90 + (i * 37) % 60, alpha: .9 })) });
    state.player = { ...kept.player, x: w * (w < 700 ? .26 : .6), height: size * .95, vy: 260, onGround: false, slide: 0, run: 1, blink: 2, happy: 1, squash: -.3, tilt: -.06, hit: 0 };
    state.collectibles = Array.from({ length: 5 }, (_, i) => ({ x: state.player.x + size * (1.5 + i * .72), y: state.ground - size * (2.1 + Math.sin((i + .6) / 4.6 * Math.PI) * .75), r: size * .16, golden: i === 2, spin: i, bob: 0 }));
    state.obstacles = [{ type: 'log', x: state.player.x + size * .1, w: size * 1.5, h: size * .55, wobble: 0 }];
    art.build(w, h, state.ground, size, dpr);
    const env = art.mixEnv(0, 0, 1);
    art.background(ctx, env, state.distance, 0, state.clouds);
    for (const obstacle of state.obstacles) art.obstacle(ctx, obstacle);
    art.grade(ctx, env);
    state.collectibles.forEach(drawSeed);
    drawHero();
    art.foreground(ctx, env, state.distance, 0);
    target.getContext('2d').drawImage(canvas, 0, 0);
    Object.assign(state, kept);
  }

  function loop(now) {
    if (state.phase !== 'playing') return;
    const frame = now - state.last;
    const dt = Math.min(.033, Math.max(0, frame / 1000));
    // If the device averages under about 40 fps, switch the extra effects off.
    state.frameAvg += (Math.min(100, frame) - state.frameAvg) * .03;
    if (state.frameAvg > 25) art.setLite(true);
    state.last = now;
    state.clock += dt;
    if (state.freeze > 0) state.freeze -= dt;
    else update(dt);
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
    jump(true);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!pointerStart || pointerStart.swiped || state.phase !== 'playing') return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    if (dy > 25 && dy > Math.abs(dx)) { pointerStart.swiped = true; slide(); }
  });
  canvas.addEventListener('pointerup', () => { pointerStart = null; releaseJump(); });
  canvas.addEventListener('pointercancel', () => { pointerStart = null; releaseJump(); });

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
    if (event.key === ' ' || event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') { if (!event.repeat) jump(true); }
    else if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') slide();
  });

  window.addEventListener('keyup', (event) => {
    if ([' ', 'ArrowUp', 'w', 'W'].includes(event.key)) releaseJump();
  });
  $('jumpButton').addEventListener('pointerdown', (event) => { event.preventDefault(); jump(true); });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) $('jumpButton').addEventListener(type, releaseJump);
  $('slideButton').addEventListener('pointerdown', (event) => { event.preventDefault(); slide(); });
  $('startGame').addEventListener('click', resetRun);
  $('pauseGame').addEventListener('click', pauseGame);
  $('resumeGame').addEventListener('click', resumeGame);
  $('restartFromPause').addEventListener('click', resetRun);
  $('playAgain').addEventListener('click', resetRun);
  $('exitGame').addEventListener('click', closeGame);
  $('backToBirthday').addEventListener('click', closeGame);
  window.addEventListener('birthday:open-game', openGame);
  let resizing = 0;
  window.addEventListener('resize', () => {
    if (state.phase !== 'closed') { resize(); render(); return; }
    window.clearTimeout(resizing);
    resizing = window.setTimeout(poster, 200);
  }, { passive: true });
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
    poster();
  });
  window.BloomFlowers.onReady((id, size) => {
    if (size !== 256 || id !== flowerKey()) return;
    if (state.phase === 'closed') poster(); else if (state.phase !== 'playing') render();
  });
  window.addEventListener('bloomwish:personalized', () => window.BloomFlowers.raster(flowerKey()));
  window.BloomFlowers.raster(flowerKey());
  prepareGameCopy();
  resize();
  render();
})();
