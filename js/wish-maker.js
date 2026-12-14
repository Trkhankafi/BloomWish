/* =========================================================================
   BLOOMWISH — Wish Maker Module
   Creates personalized birthday wish websites with premium animations
   ========================================================================= */

/* --- State Management --- */
const State = {
  // Current wish data
  to: '',
  from: '',
  occasion: 'birthday',
  message: '',
  selectedFlower: 'sunflower',
  selectedPalette: 'auto',
  selectedFont: 'editorial',
  
  // Initialize state from URL params or defaults
  init() {
    // Try to restore from share link
    const urlParams = new URLSearchParams(window.location.search);
    const to = urlParams.get('to');
    const from = urlParams.get('from');
    const occasion = urlParams.get('occasion');
    const message = urlParams.get('message');
    const flower = urlParams.get('flower');
    const palette = urlParams.get('palette');
    const font = urlParams.get('font');
    
    if (to) this.to = to;
    if (from) this.from = from;
    if (occasion) this.occasion = occasion;
    if (message) this.message = message;
    if (flower) this.selectedFlower = flower;
    if (palette) this.selectedPalette = palette;
    if (font) this.selectedFont = font;
    
    // Update URL with current state
    this.updateURL();
  },
  
  updateURL() {
    const params = new URLSearchParams({
      to: this.to,
      from: this.from,
      occasion: this.occasion,
      message: this.message,
      flower: this.selectedFlower,
      palette: this.selectedPalette,
      font: this.selectedFont
    });
    const newUrl = `${window.location.pathname}?${params.toString()}`;
    // Don't replace history on every change, only on create
    // window.history.pushState({}, '', newUrl);
  }
};

/* --- DOM Elements --- */
const Elements = {
  // Form elements
  wishForm: document.getElementById('wishForm'),
  wishTo: document.getElementById('wishTo'),
  wishFrom: document.getElementById('wishFrom'),
  wishOccasion: document.getElementById('wishOccasion'),
  customOccasionField: document.getElementById('customOccasionField'),
  wishMessage: document.getElementById('wishMessage'),
  messageCount: document.getElementById('messageCount'),
  
  // Flower choice elements
  flowerChoices: document.getElementById('flowerChoices'),
  
  // Palette choice elements
  paletteChoices: document.getElementById('paletteChoices'),
  
  // Font choice elements
  fontChoices: document.getElementById('fontChoices'),
  
  // Create button
  createButton: document.querySelector('.builder-create-button'),
  
  // Status element
  builderStatus: document.getElementById('builderStatus')
};

/* --- Initialization --- */
document.addEventListener('DOMContentLoaded', () => {
  State.init();
  
  // Set up event listeners
  Elements.wishForm.addEventListener('submit', handleFormSubmit);
  
  // Flower choices
  Elements.flowerChoices.addEventListener('click', (e) => {
    if (e.target.closest('.flower-choice')) {
      const flowerBtn = e.target.closest('.flower-choice');
      selectFlower(flowerBtn.dataset.flower);
    }
  });
  
  // Palette choices
  Elements.paletteChoices.addEventListener('click', (e) => {
    if (e.target.closest('.palette-choice')) {
      const paletteBtn = e.target.closest('.palette-choice');
      selectPalette(paletteBtn.dataset.palette);
    }
  });
  
  // Font choices
  Elements.fontChoices.addEventListener('click', (e) => {
    if (e.target.closest('.font-choice')) {
      const fontBtn = e.target.closest('.font-choice');
      selectFont(fontBtn.dataset.font);
    }
  });
  
  // Custom occasion toggle
  Elements.wishOccasion.addEventListener('change', toggleCustomOccasion);
  
  // Initial selection
  selectFlower('sunflower');
  selectPalette('auto');
  selectFont('editorial');
  
  // Update message count
  updateMessageCount();
});

/* --- Flower Selection --- */
function selectFlower(flowerName) {
  // Update state
  State.selectedFlower = flowerName;
  
  // Update button states
  const buttons = document.querySelectorAll('.flower-choice');
  buttons.forEach(btn => {
    if (btn.dataset.flower === flowerName) {
      btn.classList.add('is-selected');
      btn.setAttribute('aria-pressed', 'true');
    } else {
      btn.classList.remove('is-selected');
      btn.setAttribute('aria-pressed', 'false');
    }
  });
  
  // Update preview
  updatePreview();
  
  // Update URL
  State.updateURL();
}

/* --- Palette Selection --- */
function selectPalette(paletteName) {
  // Update state
  State.selectedPalette = paletteName;
  
  // Update button states
  const buttons = document.querySelectorAll('.palette-choice');
  buttons.forEach(btn => {
    if (btn.dataset.palette === paletteName) {
      btn.classList.add('is-selected');
      btn.setAttribute('aria-pressed', 'true');
    } else {
      btn.classList.remove('is-selected');
      btn.setAttribute('aria-pressed', 'false');
    }
  });
  
  // Apply palette to root variables
  applyPalette(paletteName);
  
  // Update preview
  updatePreview();
  
  // Update URL
  State.updateURL();
}

/* --- Apply Palette CSS Variables --- */
function applyPalette(paletteName) {
  const palettes = {
    'auto': {
      '--swatch-a': '#e8ad37',
      '--swatch-b': '#254b32',
      '--swatch-c': '#fff7e5'
    },
    'royal-garden': {
      '--swatch-a': '#d7ad55',
      '--swatch-b': '#8f233d',
      '--swatch-c': '#fff4df'
    },
    'emerald-noir': {
      '--swatch-a': '#071710',
      '--swatch-b': '#2d7754',
      '--swatch-c': '#c7e2c5'
    },
    'blush-champagne': {
      '--swatch-a': '#f0c9c7',
      '--swatch-b': '#9b6577',
      '--swatch-c': '#fff8ef'
    },
    'midnight-lavender': {
      '--swatch-a': '#17152d',
      '--swatch-b': '#7966aa',
      '--swatch-c': '#e7ddff'
    },
    'ocean-silver': {
      '--swatch-a': '#102d43',
      '--swatch-b': '#5f9ba7',
      '--swatch-c': '#e4edf0'
    },
    'terracotta-olive': {
      '--swatch-a': '#a95338',
      '--swatch-b': '#66734a',
      '--swatch-c': '#f4e5ce'
    }
  };
  
  const palette = palettes[paletteName] || palettes['auto'];
  
  document.documentElement.style.setProperty('--swatch-a', palette['--swatch-a']);
  document.documentElement.style.setProperty('--swatch-b', palette['--swatch-b']);
  document.documentElement.style.setProperty('--swatch-c', palette['--swatch-c']);
}

/* --- Font Selection --- */
function selectFont(fontName) {
  // Update state
  State.selectedFont = fontName;
  
  // Update button states
  const buttons = document.querySelectorAll('.font-choice');
  buttons.forEach(btn => {
    if (btn.dataset.font === fontName) {
      btn.classList.add('is-selected');
      btn.setAttribute('aria-pressed', 'true');
    } else {
      btn.classList.remove('is-selected');
      btn.setAttribute('aria-pressed', 'false');
    }
  });
  
  // Update preview
  updatePreview();
  
  // Update URL
  State.updateURL();
}

/* --- Custom Occasion Toggle --- */
function toggleCustomOccasion(e) {
  const customField = document.getElementById('customOccasionField');
  const isCustom = e.target.value === 'custom';
  
  if (isCustom) {
    customField.hidden = false;
    customField.querySelector('input').focus();
  } else {
    customField.hidden = true;
    customField.querySelector('input').value = '';
  }
}

/* --- Message Count --- */
function updateMessageCount() {
  const remaining = 900 - State.message.length;
  Elements.messageCount.textContent = `${remaining}/900`;
  
  if (remaining < 50) {
    Elements.messageCount.style.color = '#ff5f57';
  } else {
    Elements.messageCount.style.color = var(--fg-muted);
  }
}

/* --- Form Submission --- */
function handleFormSubmit(e) {
  e.preventDefault();
  
  // Collect form data
  State.to = Elements.wishTo.value.trim() || 'Someone special';
  State.from = Elements.wishFrom.value.trim() || 'You';
  State.occasion = Elements.wishOccasion.value;
  State.message = Elements.wishMessage.value.trim();
  
  // Handle custom occasion
  if (State.occasion === 'custom') {
    const customInput = document.getElementById('customOccasion').value.trim();
    State.occasion = customInput || 'birthday';
  }
  
  // Show loading state
  Elements.builderStatus.textContent = 'Creating your wish...';
  Elements.builderStatus.className = 'builder-status';
  
  // Simulate creation (in real app, this would generate the share link)
  setTimeout(() => {
    // Generate share link with all parameters
    const params = {
      to: State.to,
      from: State.from,
      occasion: State.occasion,
      message: State.message,
      flower: State.selectedFlower,
      palette: State.selectedPalette,
      font: State.selectedFont
    };
    
    const queryString = Object.entries(params)
      .filter(([key, value]) => value)
      .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
      .join('&');
    
    const shareLink = `${window.location.pathname}?${queryString}`;
    
    // Update preview and show result
    Elements.builderStatus.innerHTML = `
      <div style="text-align: center; padding: 2rem;">
        <h3 style="margin-bottom: 1rem; color: var(--accent-gold);">Your wish is ready!</h3>
        <p style="margin-bottom: 1.5rem; color: var(--fg-muted);">Share this link with someone special:</p>
        <input type="text" value="${shareLink}" class="share-input" readonly>
        <button class="btn btn-primary" style="margin-top: 1rem;" onclick="navigator.clipboard.writeText('${shareLink}'); showToast('Link copied to clipboard!')">Copy Link</button>
      </div>
    `;
    
    // Update preview with the created wish
    updateWishPreview();
    
  }, 1500);
}

/* --- Live Preview Updates --- */
function updatePreview() {
  const previewCard = document.getElementById('wishPreviewCard');
  if (!previewCard) return;
  
  // Update flower
  const flowerEl = previewCard.querySelector('#previewFlower');
  if (flowerEl) {
    flowerEl.textContent = getFlowerEmoji(State.selectedFlower);
  }
  
  // Update message
  const messageEl = document.getElementById('previewMessage');
  if (messageEl && State.message) {
    messageEl.textContent = State.message.slice(0, 50) + (State.message.length > 50 ? '...' : '');
  }
  
  // Update to name
  const toEl = document.getElementById('previewTo');
  if (toEl) {
    toEl.textContent = State.to || 'Someone special';
  }
  
  // Update from name
  const fromEl = previewCard.querySelector('#previewFrom');
  if (fromEl) {
    fromEl.textContent = State.from || 'Your name';
  }
  
  // Update kicker
  const kickerEl = document.getElementById('previewKicker');
  if (kickerEl) {
    kickerEl.textContent = `A LITTLE ${State.occasion.toUpperCase()} WISH FOR`;
  }
}

function getFlowerEmoji(flowerName) {
  const emojis = {
    sunflower: '🌻',
    rose: '🌹',
    tulip: '🌷',
    lily: '🪷',
    lavender: '🪻',
    daisy: '🌼',
    cherry: '🌸',
    hydrangea: '💠'
  };
  return emojis[flowerName] || '🌻';
}

/* --- Wish Preview Update --- */
function updateWishPreview() {
  const previewCard = document.getElementById('wishPreviewCard');
  if (!previewCard) return;
  
  // Animate in the preview
  previewCard.style.transition = 'all .4s cubic-bezier(.4, 0, .2, 1)';
  previewCard.style.transform = 'scale(1.02)';
  previewCard.style.opacity = '1';
  
  // Update all preview elements
  updatePreview();
  
  // Reset animation after a moment
  setTimeout(() => {
    previewCard.style.transform = 'scale(1)';
  }, 400);
}

/* --- Toast Notification --- */
function showToast(message) {
  const toast = document.getElementById('bloomwishToast');
  if (!toast) return;
  
  toast.textContent = message;
  toast.className = 'bloomwish-toast is-visible';
  
  setTimeout(() => {
    toast.className = 'bloomwish-toast';
  }, 3000);
}

/* --- Scroll Reveal Animation --- */
const revealElements = document.querySelectorAll('.reveal');

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
    }
  });
}, {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
});

revealElements.forEach(el => revealObserver.observe(el));

/* --- Parallax Effect on Hero --- */
const heroArt = document.querySelector('.hero-art');
if (heroArt) {
  document.addEventListener('mousemove', (e) => {
    if (!heroArt) return;
    const { clientX, clientY } = e;
    const maxMove = 20; // maximum tilt in pixels
    const xPercent = (clientX / window.innerWidth - 0.5) * maxMove * 2;
    const yPercent = (clientY / window.innerHeight - 0.5) * maxMove * 2;
    
    heroArt.style.transform = `translate(${xPercent}px, ${yPercent}px) perspective(1000px)`;
  });
  
  // Reset on mouse leave
  heroArt.addEventListener('mouseleave', () => {
    heroArt.style.transform = '';
  });
}
