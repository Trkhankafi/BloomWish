/* =========================================================================
   BLOOMWISH — Game Module
   3D Sunflower World Runner with enhanced graphics and animations
   ========================================================================= */

/* --- Game Configuration --- */
const GameConfig = {
  // Player settings
  player: {
    speed: 8,
    laneWidth: 140,
    lanes: [-1, 0, 1], // -1 = left, 0 = center, 1 = right
    gravity: 0.8,
    jumpForce: -15,
    slideForce: -5
  },
  
  // Obstacle settings
  obstacles: {
    frequency: 1.5, // seconds between obstacles
    minSpeed: 5,
    maxSpeed: 12,
    types: ['log', 'crate', 'ice', 'shield', 'magnet']
  },
  
  // Collectible settings
  collectibles: {
    sunToken: {
      value: 1,
      spawnChance: 0.3,
      minSpeed: 3,
      maxSpeed: 8
    }
  },
  
  // Power-up settings
  powerUps: {
    shield: { duration: 5000, color: '#ff6b6b' },
    magnet: { duration: 5000, color: '#4ecdc4' }
  },
  
  // Visual settings
  visual: {
    gravityMultiplier: 0.98,
    friction: 0.99,
    groundLevel: 0.75
  }
};

/* --- Game State --- */
const GameState = {
  // Current state
  isPlaying: false,
  isPaused: false,
  isGameOver: false,
  
  // Score
  score: 0,
  bestScore: parseInt(localStorage.getItem('bloomWishBestScore') || '0'),
  seedsCollected: 0,
  seedsRequired: 20,
  
  // Player
  player: {
    x: 0,
    y: 0,
    velocityY: 0,
    isJumping: false,
    isSliding: false,
    isAlive: true,
    currentLane: 0,
    shields: 0,
    magnets: 0
  },
  
  // Game world
  obstacles: [],
  collectibles: [],
  powerUps: [],
  particles: [],
  
  // Timing
  lastObstacleTime: 0,
  lastCollectibleTime: 0,
  lastPowerUpTime: 0,
  lastUpdate: 0
};

/* --- DOM Elements --- */
const Elements = {
  gameCanvas: document.getElementById('gameCanvas'),
  gameCanvasCtx: null,
  gameHud: document.getElementById('gameHud'),
  seedCount: document.getElementById('seedCount'),
  seedProgress: document.getElementById('seedProgress'),
  lifeCount: document.getElementById('lifeCount'),
  comboCount: document.getElementById('comboCount'),
  scoreCount: document.getElementById('scoreCount'),
  zoneLabel: document.getElementById('zoneLabel'),
  powerStatus: document.getElementById('powerStatus'),
  gameToast: document.getElementById('gameToast'),
  
  mobileControls: document.getElementById('mobileControls'),
  moveLeft: document.getElementById('moveLeft'),
  moveRight: document.getElementById('moveRight'),
  jumpButton: document.getElementById('jumpButton'),
  slideButton: document.getElementById('slideButton'),
  
  startButton: document.getElementById('startGame'),
  resumeButton: document.getElementById('resumeGame'),
  restartButton: document.getElementById('restartFromPause'),
  playAgainButton: document.getElementById('playAgain'),
  backToBirthdayButton: document.getElementById('backToBirthday'),
  exitButton: document.getElementById('exitGame'),
  pauseButton: document.getElementById('pauseGame')
};

/* --- Initialization --- */
function init() {
  // Check if canvas is supported
  if (!Elements.gameCanvas || !Elements.gameCanvas.getContext) {
    showGameToast('Game not supported on this device');
    return;
  }
  
  // Get canvas context
  Elements.gameCanvasCtx = Elements.gameCanvas.getContext('2d');
  if (!Elements.gameCanvasCtx) {
    showGameToast('Failed to get canvas context');
    return;
  }
  
  // Set canvas dimensions
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  
  // Initialize game elements
  initPlayer();
  initParticles();
  initEventListeners();
  
  // Update HUD
  updateHUD();
  
  showGameToast('Get ready!', 'success');
}

/* --- Resize Canvas --- */
function resizeCanvas() {
  const canvas = Elements.gameCanvas;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  
  // Set canvas to fill the game viewport
  canvas.width = Math.min(800, viewportWidth - 40);
  canvas.height = Math.min(400, viewportHeight * 0.6);
  
  // Adjust UI elements
  updateHUDPosition();
}

/* --- Update HUD Position --- */
function updateHUDPosition() {
  const canvas = Elements.gameCanvas;
  const hud = Elements.gameHud;
  
  if (hud) {
    hud.style.top = `${canvas.height + 20}px`;
    hud.style.left = '15px';
    hud.style.right = '15px';
  }
}

/* --- Initialize Player --- */
function initPlayer() {
  GameState.player = {
    x: 0,
    y: 0,
    velocityY: 0,
    isJumping: false,
    isSliding: false,
    isAlive: true,
    currentLane: 0,
    shields: 0,
    magnets: 0
  };
  
  // Position player at center bottom
  GameState.player.x = GameConfig.player.lanes[0] * GameConfig.player.laneWidth;
  GameState.player.y = GameConfig.visual.groundLevel * canvas.height;
}

/* --- Initialize Particles --- */
function initParticles() {
  GameState.particles = [];
  
  // Create some initial particles for visual appeal
  for (let i = 0; i < 20; i++) {
    GameState.particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 3 + 1,
      speedY: Math.random() * 0.5 + 0.1,
      opacity: Math.random() * 0.5 + 0.2,
      color: Math.random() > 0.5 ? '#ffe5a0' : '#ff6b6b'
    });
  }
}

/* --- Initialize Event Listeners --- */
function initEventListeners() {
  // Keyboard controls
  window.addEventListener('keydown', handleKeyDown);
  
  // Mobile controls
  if (Elements.moveLeft) {
    Elements.moveLeft.addEventListener('touchstart', (e) => {
      e.preventDefault();
      changeLane(-1);
    });
    
    Elements.moveRight.addEventListener('touchstart', (e) => {
      e.preventDefault();
      changeLane(1);
    });
    
    Elements.jumpButton.addEventListener('touchstart', (e) => {
      e.preventDefault();
      jump();
    });
    
    Elements.slideButton.addEventListener('touchstart', (e) => {
      e.preventDefault();
      slide();
    });
  }
  
  // Start button
  if (Elements.startButton) {
    Elements.startButton.addEventListener('click', startGame);
  }
  
  // Resume button
  if (Elements.resumeButton) {
    Elements.resumeButton.addEventListener('click', resumeGame);
  }
  
  // Restart from pause
  if (Elements.restartButton) {
    Elements.restartButton.addEventListener('click', restartFromPause);
  }
  
  // Play again
  if (Elements.playAgainButton) {
    Elements.playAgainButton.addEventListener('click', startGame);
  }
  
  // Back to birthday
  if (Elements.backToBirthdayButton) {
    Elements.backToBirthdayButton.addEventListener('click', () => {
      document.getElementById('gameModal').hidden = true;
      document.querySelector('.site-atmosphere').style.display = 'block';
    });
  }
  
  // Exit game
  if (Elements.exitButton) {
    Elements.exitButton.addEventListener('click', exitGame);
  }
  
  // Pause button
  if (Elements.pauseButton) {
    Elements.pauseButton.addEventListener('click', togglePause);
  }
}

/* --- Handle Key Down --- */
function handleKeyDown(e) {
  switch(e.key) {
    case 'ArrowLeft':
      e.preventDefault();
      changeLane(-1);
      break;
    case 'ArrowRight':
      e.preventDefault();
      changeLane(1);
      break;
    case ' ': // Space
      e.preventDefault();
      jump();
      break;
    case 'ArrowDown':
      e.preventDefault();
      slide();
      break;
  }
}

/* --- Change Lane --- */
function changeLane(direction) {
  if (!GameState.isPlaying || GameState.isPaused || !GameState.player.isAlive) return;
  
  const newLane = GameState.player.currentLane + direction;
  
  // Clamp to valid lanes
  const validLanes = GameConfig.player.lanes;
  const clampedLane = Math.max(0, Math.min(validLanes.length - 1, newLane));
  
  if (clampedLane !== GameState.player.currentLane) {
    GameState.player.currentLane = clampedLane;
    GameState.player.x = GameState.player.x + (direction * GameConfig.player.laneWidth);
    
    // Visual feedback - slight shake
    shakeCamera(5);
  }
}

/* --- Jump --- */
function jump() {
  if (!GameState.isPlaying || GameState.isPaused || !GameState.player.isAlive) return;
  if (GameState.player.isJumping) return;
  
  GameState.player.isJumping = true;
  GameState.player.velocityY = GameConfig.player.jumpForce;
  
  // Particle effect
  createJumpParticles();
}

/* --- Slide --- */
function slide() {
  if (!GameState.isPlaying || GameState.isPaused || !GameState.player.isAlive) return;
  
  GameState.player.isSliding = true;
  GameState.player.y = GameConfig.visual.groundLevel * canvas.height - 30;
  
  // Reset after a short time
  setTimeout(() => {
    if (GameState.player.isAlive) {
      GameState.player.y = GameConfig.visual.groundLevel * canvas.height;
      GameState.player.isSliding = false;
    }
  }, 500);
}

/* --- Start Game --- */
function startGame() {
  // Hide intro, show game
  const gameIntro = document.getElementById('gameIntro');
  const gameViewport = document.getElementById('gameViewport');
  const mobileControls = document.getElementById('mobileControls');
  const zoneLabel = document.getElementById('zoneLabel');
  const powerStatus = document.getElementById('powerStatus');
  
  if (gameIntro) gameIntro.hidden = true;
  if (gameViewport) gameViewport.hidden = false;
  if (mobileControls) mobileControls.hidden = false;
  if (zoneLabel) zoneLabel.hidden = false;
  if (powerStatus) powerStatus.hidden = false;
  
  // Initialize game state
  GameState.isPlaying = true;
  GameState.isPaused = false;
  GameState.isGameOver = false;
  GameState.score = 0;
  GameState.seedsCollected = 0;
  GameState.player.isAlive = true;
  GameState.player.currentLane = 0;
  GameState.player.velocityY = 0;
  GameState.player.isJumping = false;
  GameState.player.isSliding = false;
  
  // Reset HUD
  GameState.lifeCount = 3;
  updateLivesDisplay();
  updateScoreDisplay(0);
  updateSeedDisplay(0);
  
  // Clear existing obstacles and collectibles
  GameState.obstacles = [];
  GameState.collectibles = [];
  GameState.powerUps = [];
  
  // Start game loop
  GameState.lastUpdate = performance.now();
  gameLoop();
}

/* --- Resume Game --- */
function resumeGame() {
  GameState.isPaused = false;
  document.getElementById('gamePause').hidden = true;
  document.getElementById('gameView').hidden = false;
  
  // Resume game loop
  lastTime = performance.now();
  gameLoop();
}

/* --- Restart From Pause --- */
function restartFromPause() {
  document.getElementById('gamePause').hidden = true;
  document.getElementById('gameView').hidden = false;
  
  // Reset everything and start fresh
  GameState.score = 0;
  GameState.seedsCollected = 0;
  GameState.lifeCount = 3;
  GameState.player.isAlive = true;
  GameState.player.currentLane = 0;
  GameState.player.velocityY = 0;
  GameState.player.isJumping = false;
  GameState.player.isSliding = false;
  
  GameState.obstacles = [];
  GameState.collectibles = [];
  GameState.powerUps = [];
  
  updateLivesDisplay();
  updateScoreDisplay(0);
  updateSeedDisplay(0);
  
  const gameIntro = document.getElementById('gameIntro');
  const gameViewport = document.getElementById('gameViewport');
  
  if (gameIntro) gameIntro.hidden = true;
  if (gameViewport) gameViewport.hidden = false;
  
  lastTime = performance.now();
  gameLoop();
}

/* --- Exit Game --- */
function exitGame() {
  document.getElementById('gameModal').hidden = true;
  document.querySelector('.site-atmosphere').style.display = 'block';
  resetGame();
}

/* --- Toggle Pause --- */
function togglePause() {
  GameState.isPaused = !GameState.isPaused;
  
  const gamePause = document.getElementById('gamePause');
  const gameView = document.getElementById('gameView');
  
  if (gamePause) gamePause.hidden = !GameState.isPaused;
  if (gameView) gameView.hidden = !GameState.isPaused;
  
  if (GameState.isPaused) {
    showGamePauseOverlay();
  } else {
    resumeGame();
  }
}

/* --- Show Pause Overlay --- */
function showGamePauseOverlay() {
  const pauseOverlay = document.getElementById('gamePause');
  if (pauseOverlay) {
    pauseOverlay.hidden = false;
  }
  
  // Show resume and restart options
  const resumeBtn = document.getElementById('resumeGame');
  const restartBtn = document.getElementById('restartFromPause');
  
  if (resumeBtn) resumeBtn.style.display = 'block';
  if (restartBtn) restartBtn.style.display = 'block';
}

/* --- Game Loop --- */
function gameLoop() {
  if (!GameState.isPlaying || GameState.isPaused || GameState.isGameOver) return;
  
  const now = performance.now();
  const delta = now - GameState.lastUpdate;
  GameState.lastUpdate = now;
  
  // Update player physics
  updatePlayer(delta);
  
  // Spawn obstacles
  spawnObstacles(delta);
  
  // Spawn collectibles
  spawnCollectibles(delta);
  
  // Spawn power-ups
  spawnPowerUps(delta);
  
  // Update obstacles
  updateObstacles(delta);
  
  // Update collectibles
  updateCollectibles(delta);
  
  // Update power-ups
  updatePowerUps(delta);
  
  // Update particles
  updateParticles(delta);
  
  // Check collisions
  checkCollisions();
  
  // Update HUD
  updateHUD();
  
  // Continue loop
  requestAnimationFrame(gameLoop);
}

/* --- Update Player --- */
function updatePlayer(delta) {
  if (!GameState.player.isAlive) return;
  
  // Apply gravity
  GameState.player.velocityY += GameConfig.player.gravity * GameConfig.visual.gravityMultiplier;
  GameState.player.velocityY *= GameConfig.visual.friction;
  
  // Update position
  GameState.player.y += GameState.player.velocityY;
  
  // Ground collision
  const groundY = GameConfig.visual.groundLevel * canvas.height;
  if (GameState.player.y > groundY) {
    GameState.player.y = groundY;
    GameState.player.isJumping = false;
    GameState.player.isSliding = false;
    GameState.player.velocityY = 0;
  }
  
  // Apply player position to camera/visual
  // This would update the 3D view in a real implementation
}

/* --- Spawn Obstacles --- */
function spawnObstacles(delta) {
  if (!GameState.isPlaying || !GameState.player.isAlive) return;
  
  GameState.lastObstacleTime += delta;
  
  if (GameState.lastObstacleTime >= GameConfig.obstacles.frequency * 1000) {
    spawnSingleObstacle();
    GameState.lastObstacleTime = 0;
  }
}

/* --- Spawn Single Obstacle --- */
function spawnSingleObstacle() {
  if (!GameState.player.isAlive) return;
  
  const lane = GameConfig.player.lanes[GameState.player.currentLane + 1] || 0;
  const obstacleX = canvas.width + 50; // Start off-screen right
  const obstacleY = groundLevel * canvas.height;
  
  const obstacleTypes = ['log', 'crate', 'ice'];
  const type = obstacleTypes[Math.floor(Math.random() * obstacleTypes.length)];
  
  const speed = Math.random() * (GameConfig.obstacles.maxSpeed - GameConfig.obstacles.minSpeed) + GameConfig.obstacles.minSpeed;
  
  GameState.obstacles.push({
    x: obstacleX,
    y: obstacleY,
    width: 40,
    height: 40,
    type: type,
    speed: speed,
    rotation: Math.random() * 20 - 10
  });
  
  // Spawn another after a bit
  setTimeout(spawnSingleObstacle, 800 + Math.random() * 400);
}

/* --- Update Obstacles --- */
function updateObstacles(delta) {
  GameState.obstacles.forEach((obs, index) => {
    obs.x -= obs.speed * (delta / 16);
    
    // Remove if off-screen
    if (obs.x + obs.width < 0) {
      GameState.obstacles.splice(index, 1);
    }
  });
}

/* --- Spawn Collectibles --- */
function spawnCollectibles(delta) {
  if (!GameState.isPlaying || !GameState.player.isAlive) return;
  
  GameState.lastCollectibleTime += delta;
  
  if (GameState.lastCollectibleTime >= 2000) {
    spawnSingleCollectible();
    GameState.lastCollectibleTime = 0;
  }
}

/* --- Spawn Single Collectible --- */
function spawnSingleCollectible() {
  if (!GameState.player.isAlive) return;
  
  const lanes = GameConfig.player.lanes;
  const lane = lanes[Math.floor(Math.random() * lanes.length)];
  const collectibleX = lane * GameConfig.player.laneWidth;
  const collectibleY = groundLevel * canvas.height - 20;
  
  // 30% chance of sun token
  if (Math.random() < GameConfig.collectibles.sunToken.spawnChance) {
    GameState.collectibles.push({
      x: collectibleX,
      y: collectibleY,
      width: 25,
      height: 25,
      type: 'sunToken',
      value: GameConfig.collectibles.sunToken.value,
      rotation: 0,
      spinSpeed: Math.random() * 2 + 0.5
    });
  }
  
  // Schedule next
  setTimeout(spawnSingleCollectible, 1500 + Math.random() * 2000);
}

/* --- Update Collectibles --- */
function updateCollectibles(delta) {
  GameState.collectibles.forEach((col, index) => {
    col.x -= col.value * 2; // slower than obstacles
    col.rotation += col.spinSpeed;
    
    // Remove if off-screen
    if (col.x + col.width < 0) {
      GameState.collectibles.splice(index, 1);
    }
  });
}

/* --- Spawn Power-Ups --- */
function spawnPowerUps(delta) {
  if (!GameState.isPlaying || !GameState.player.isAlive) return;
  
  GameState.lastPowerUpTime += delta;
  
  if (GameState.lastPowerUpTime >= 5000 + Math.random() * 3000) {
    spawnSinglePowerUp();
    GameState.lastPowerUpTime = 0;
  }
}

/* --- Spawn Single Power-Up --- */
function spawnSinglePowerUp() {
  if (!GameState.player.isAlive) return;
  
  const powerUpTypes = Object.keys(GameState.visual);
  const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
  
  const lane = GameConfig.player.lanes[GameState.player.currentLane];
  const powerUpX = lane * GameConfig.player.laneWidth;
  const powerUpY = groundLevel * canvas.height - 50;
  
  GameState.powerUps.push({
    x: powerUpX,
    y: powerUpY,
    width: 35,
    height: 35,
    type: type,
    speed: 3,
    collected: false,
    startTime: performance.now()
  });
  
  // Schedule next
  setTimeout(spawnSinglePowerUp, 8000 + Math.random() * 4000);
}

/* --- Update Power-Ups --- */
function updatePowerUps(delta) {
  GameState.powerUps.forEach((pu, index) => {
    pu.x -= pu.speed;
    
    // Check collection
    if (!pu.collected && GameState.player.isAlive) {
      const distance = Math.hypot(pu.x - GameState.player.x, pu.y - GameState.player.y);
      if (distance < 40) {
        collectPowerUp(pu.type);
        GameState.powerUps.splice(index, 1);
      }
    }
    
    // Remove if off-screen
    if (pu.x + pu.width < 0) {
      GameState.powerUps.splice(index, 1);
    }
  });
}

/* --- Collect Power-Up --- */
function collectPowerUp(type) {
  switch(type) {
    case 'shield':
      GameState.player.shields = GameConfig.visual.shields || 3000;
      showGameToast('Shield activated!', 'success');
      break;
    case 'magnet':
      GameState.player.magnets = GameConfig.visual.magnetDuration || 5000;
      showGameToast('Magnet activated!', 'success');
      break;
  }
  
  // Update HUD
  updatePowerStatus();
  
  // Auto-expire power-ups
  setTimeout(() => {
    if (type === 'shield') GameState.player.shields = 0;
    if (type === 'magnet') GameState.player.magnets = 0;
    updatePowerStatus();
  }, type === 'shield' ? 3000 : 5000);
}

/* --- Update Power Status --- */
function updatePowerStatus() {
  const powerStatus = document.getElementById('powerStatus');
  if (!powerStatus) return;
  
  if (GameState.player.shields > 0) {
    powerStatus.textContent = 'SHIELD';
    powerStatus.style.background = `rgba(255, 107, 107, .2)`;
    powerStatus.style.color = '#ff6b6b';
  } else if (GameState.player.magnets > 0) {
    powerStatus.textContent = 'MAGNET';
    powerStatus.style.background = `rgba(78, 205, 196, .2)`;
    powerStatus.style.color = '#4ecdc4';
  } else {
    powerStatus.textContent = '';
    powerStatus.style.background = 'transparent';
    powerStatus.style.color = 'transparent';
  }
}

/* --- Update HUD --- */
function updateHUD() {
  updateScoreDisplay(GameState.score);
  updateSeedDisplay(GameState.seedsCollected);
  updateLivesDisplay();
  updateComboDisplay();
}

/* --- Update Score Display --- */
function updateScoreDisplay(score) {
  const count = document.getElementById('scoreCount');
  if (count) {
    count.textContent = String(score).padStart(4, '0');
  }
}

/* --- Update Seed Display --- */
function updateSeedDisplay(seeds) {
  const count = document.getElementById('seedCount');
  const progress = document.getElementById('seedProgress');
  
  if (count) count.textContent = seeds;
  if (progress) {
    const percentage = (seeds / GameState.seedsRequired) * 100;
    progress.style.width = `${Math.min(percentage, 100)}%`;
  }
  
  // Check if level complete
  if (seeds >= GameState.seedsRequired && !GameState.isGameOver) {
    completeLevel();
  }
}

/* --- Update Lives Display --- */
function updateLivesDisplay() {
  const lifeCount = document.getElementById('lifeCount');
  if (!lifeCount) return;
  
  // Create heart icons
  let hearts = '';
  for (let i = 0; i < 3; i++) {
    if (i < GameState.lifeCount) {
      hearts += '♥';
    } else {
      hearts += '▫';
    }
  }
  lifeCount.innerHTML = hearts;
}

/* --- Update Combo Display --- */
function updateComboDisplay() {
  const combo = document.getElementById('comboCount');
  if (combo) {
    // Simple combo based on consecutive collections
    const currentCombo = Math.min(GameState.seedsCollected, 10);
    combo.textContent = currentCombo > 1 ? currentCombo : '—';
  }
}

/* --- Complete Level --- */
function completeLevel() {
  GameState.isPlaying = false;
  GameState.isGameOver = true;
  
  // Show result overlay
  const gameResult = document.getElementById('gameResult');
  const resultKicker = document.getElementById('resultKicker');
  const resultTitle = document.getElementById('resultTitle');
  const resultMessage = document.getElementById('resultMessage');
  const resultSeeds = document.getElementById('resultSeeds');
  const resultScore = document.getElementById('resultScore');
  const resultBest = document.getElementById('resultBest');
  const playAgainBtn = document.getElementById('playAgain');
  const backBtn = document.getElementById('backToBirthday');
  
  if (resultKicker) resultKicker.textContent = 'A SUNNY LITTLE VICTORY';
  if (resultTitle) resultTitle.textContent = `You did it, ${getRandomFlicker()} friend!`;
  if (resultMessage) resultMessage.textContent = 'Twenty sunflower seeds and a field full of sunshine. Happy birthday!';
  if (resultSeeds) resultSeeds.textContent = GameState.seedsCollected;
  if (resultScore) resultScore.textContent = GameState.score;
  
  // Update best score
  if (GameState.score > GameState.bestScore) {
    GameState.bestScore = GameState.score;
    localStorage.setItem('bloomWishBestScore', GameState.bestScore.toString());
    if (resultBest) resultBest.textContent = GameState.bestScore;
  }
  
  if (gameResult) gameResult.hidden = false;
  if (playAgainBtn) playAgainBtn.hidden = false;
  if (backBtn) backBtn.hidden = false;
  
  GameState.isPlaying = false;
}

/* --- Get Random Flicker --- */
function getRandomFlicker() {
  const flickers = ['flower', 'sunshine', 'buddy', 'friend', 'pal'];
  return flickers[Math.floor(Math.random() * flickers.length)];
}

/* --- Create Jump Particles --- */
function createJumpParticles() {
  const canvas = Elements.gameCanvas;
  if (!canvas) return;
  
  for (let i = 0; i < 10; i++) {
    GameState.particles.push({
      x: GameState.player.x,
      y: GameState.player.y,
      size: Math.random() * 5 + 2,
      speedY: Math.random() * -5 - 2,
      speedX: Math.random() * 4 - 2,
      opacity: 1,
      color: '#ffe5a0',
      friction: 0.99
    });
  }
}

/* --- Update Particles --- */
function updateParticles(delta) {
  GameState.particles.forEach((part, pIndex) => {
    part.y += part.speedY * (delta / 16);
    part.x += part.speedX * (delta / 16);
    part.opacity -= 0.01 * (delta / 16);
    part.speedX *= part.friction;
    part.speedY *= part.friction;
    
    if (part.opacity <= 0) {
      GameState.particles.splice(pIndex, 1);
    }
  });
}

/* --- Check Collisions --- */
function checkCollisions() {
  if (!GameState.player.isAlive) return;
  
  // Check obstacle collisions
  GameState.obstacles.forEach(obs => {
    // Simple AABB collision
    if (GameState.player.x + 30 > obs.x &&
        GameState.player.x - 30 < obs.x + obs.width &&
        GameState.player.y + 50 > obs.y &&
        GameState.player.y - 50 < obs.y + obs.height) {
      
      // Check if player has shield
      if (GameState.player.shields > 0) {
        // Shield absorbs impact
        GameState.player.shields -= 1000;
        updatePowerStatus();
        return;
      }
      
      // Game over
      GameState.player.isAlive = false;
      GameState.isGameOver = true;
      showGameOver();
    }
  });
  
  // Check collectible collisions
  GameState.collectibles.forEach(col => {
    const distance = Math.hypot(col.x - GameState.player.x, col.y - GameState.player.y);
    if (distance < 35) {
      collectSunToken(col.value);
      GameState.collectibles = GameState.collectibles.filter(c => c !== col);
    }
  });
  
  // Check power-up collisions
  GameState.powerUps.forEach(pu => {
    if (!pu.collected) {
      const distance = Math.hypot(pu.x - GameState.player.x, pu.y - GameState.player.y);
      if (distance < 40) {
        collectPowerUp(pu.type);
        pu.collected = true;
      }
    }
  });
}

/* --- Collect Sun Token --- */
function collectSunToken(value) {
  GameState.seedsCollected += value;
  GameState.score += 100 * value;
  
  // Create particle explosion
  createCollectionParticles(GameState.player.x, GameState.player.y);
  
  // Update displays
  updateSeedDisplay(GameState.seedsCollected);
  updateScoreDisplay(GameState.score);
  updateComboDisplay();
  
  // Show toast
  showGameToast(`+${value} seeds collected!`, 'success');
}

/* --- Create Collection Particles --- */
function createCollectionParticles(x, y) {
  const canvas = Elements.gameCanvas;
  if (!canvas) return;
  
  for (let i = 0; i < 15; i++) {
    GameState.particles.push({
      x: x,
      y: y,
      size: Math.random() * 4 + 2,
      speedY: (Math.random() - 0.5) * 10,
      speedX: (Math.random() - 0.5) * 10,
      opacity: 1,
      color: '#ffe5a0',
      friction: 0.98
    });
  }
}

/* --- Show Game Over --- */
function showGameOver() {
  GameState.isPlaying = false;
  GameState.isGameOver = true;
  
  // Hide gameplay, show result
  const gameViewport = document.getElementById('gameViewport');
  const gameResult = document.getElementById('gameResult');
  
  if (gameViewport) gameViewport.hidden = true;
  if (gameResult) gameResult.hidden = false;
  
  // Update result display
  const resultSeeds = document.getElementById('resultSeeds');
  const resultScore = document.getElementById('resultScore');
  const resultBest = document.getElementById('resultBest');
  const playAgainBtn = document.getElementById('playAgain');
  const backBtn = document.getElementById('backToBirthday');
  
  if (resultSeeds) resultSeeds.textContent = GameState.seedsCollected;
  if (resultScore) resultScore.textContent = GameState.score;
  
  if (GameState.score > GameState.bestScore) {
    GameState.bestScore = GameState.score;
    localStorage.setItem('bloomWishBestScore', GameState.bestScore.toString());
    if (resultBest) resultBest.textContent = GameState.bestScore;
  } else if (resultBest) {
    resultBest.textContent = GameState.bestScore;
  }
  
  if (playAgainBtn) playAgainBtn.hidden = false;
  if (backBtn) backBtn.hidden = false;
}

/* --- Show Game Toast --- */
function showGameToast(message, type = 'info') {
  const toast = document.getElementById('gameToast');
  if (!toast) return;
  
  toast.textContent = message;
  toast.className = 'game-toast is-visible';
  
  // Set background color based on type
  const typeColors = {
    success: '#4ecdc4',
    info: '#ffe5a0',
    error: '#ff6b6b'
  };
  
  toast.style.background = `rgba(${typeColors[type] || typeColors.info}, .8)`;
  
  setTimeout(() => {
    toast.className = 'game-toast';
  }, 3000);
}

/* --- Show Game Start --- */
function showGameStart() {
  const gameIntro = document.getElementById('gameIntro');
  const gameViewport = document.getElementById('gameViewport');
  
  if (gameIntro) gameIntro.hidden = false;
  if (gameViewport) gameViewport.hidden = true;
  
  // Reset game state
  resetGame();
}

/* --- Reset Game --- */
function resetGame() {
  GameState.isPlaying = false;
  GameState.isPaused = false;
  GameState.isGameOver = false;
  GameState.score = 0;
  GameState.seedsCollected = 0;
  GameState.lifeCount = 3;
  GameState.player.isAlive = true;
  GameState.player.currentLane = 0;
  GameState.player.velocityY = 0;
  GameState.player.isJumping = false;
  GameState.player.isSliding = false;
  GameState.player.shields = 0;
  GameState.player.magnets = 0;
  
  GameState.obstacles = [];
  GameState.collectibles = [];
  GameState.powerUps = [];
  GameState.particles = [];
  
  updateLivesDisplay();
  updateScoreDisplay(0);
  updateSeedDisplay(0);
  updatePowerStatus();
  
  const gameResult = document.getElementById('gameResult');
  if (gameResult) gameResult.hidden = true;
}

/* --- Initialization on DOMContentLoaded --- */
document.addEventListener('DOMContentLoaded', init);
