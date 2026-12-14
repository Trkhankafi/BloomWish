/* =========================================================================
   BLOOMWISH — Main Module
   Handles page interactions, animations, and game integration
   ========================================================================= */

/* --- Smooth Scroll for anchor links --- */
document.addEventListener('DOMContentLoaded', () => {
  // Smooth scroll for internal links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      
      const targetElement = document.querySelector(targetId);
      if (targetElement) {
        e.preventDefault();
        
        // Calculate position accounting for header
        const headerHeight = 80;
        const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - headerHeight;
        
        window.scrollTo({
          top: targetPosition,
          behavior: 'smooth'
        });
      }
    });
  });
  
  // Header scroll effect
  const siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    let lastScroll = 0;
    
    window.addEventListener('scroll', () => {
      const currentScroll = window.pageYOffset;
      
      // Add scrolled class when user scrolls down
      if (currentScroll > 100) {
        siteHeader.classList.add('scrolled');
      } else {
        siteHeader.classList.remove('scrolled');
      }
      
      lastScroll = currentScroll;
    });
  }
  
  // Mobile menu toggle (for future responsiveness)
  const hamburger = document.querySelector('.mobile-hamburger');
  const navLinks = document.querySelector('.nav-links');
  
  // We'll add this later for mobile
  
  // Parallax on hero section
  initHeroParallax();
  
  // Countdown timer if present
  initCountdown();
  
  // Initialize share functionality
  initShare();
});

/* --- Hero Parallax Effect --- */
function initHeroParallax() {
  const heroSection = document.querySelector('.hero');
  if (!heroSection) return;
  
  let ticking = false;
  
  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(() => {
        const scrollY = window.pageYOffset;
        const heroHeight = heroSection.offsetHeight;
        
        // Only apply parallax when user is in hero section
        if (scrollY > 0 && scrollY < heroHeight) {
          // Parallax effect on floating elements
          const floatingElements = heroSection.querySelectorAll('.floating-element');
          
          floatingElements.forEach((el, index) => {
            const speed = (index + 1) * 0.05;
            const yPos = -(scrollY * speed);
            el.style.transform = `translateY(${yPos}px)`;
          });
        }
        
        ticking = false;
      });
      
      ticking = true;
    }
  });
}

/* --- Countdown Timer --- */
function initCountdown() {
  const countdownElement = document.getElementById('countdown');
  if (!countdownElement) return;
  
  // Set target date (e.g., next birthday - one year from now)
  const targetDate = new Date();
  targetDate.setFullYear(targetDate.getFullYear() + 1);
  targetDate.setMonth(11, 31); // December 31st
  
  // Or you could set a specific date
  // const targetDate = new Date('2025-12-31T23:59:59');
  
  function updateCountdown() {
    const now = new Date().getTime();
    const distance = targetDate.getTime() - now;
    
    // Time calculations
    const days = Math.floor(distance / (1000 * 60 * 60 * 24));
    const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);
    
    // Display result
    countdownElement.innerHTML = `
      <div>
        <b>${days}</b><span>Days</span>
      </div>
      <div>
        <b>${hours}</b><span>Hours</span>
      </div>
      <div>
        <b>${minutes}</b><span>Min</span>
      </div>
      <div>
        <b>${seconds}</b><span>Sec</span>
      </div>
    `;
    
    // If the countdown is over
    if (distance < 0) {
      clearInterval(countdownInterval);
      countdownElement.innerHTML = '<div><b>00</b><span>Happy Birthday!</span></div>';
    }
  }
  
  // Update every 1 second
  const countdownInterval = setInterval(updateCountdown, 1000);
  
  // Run once immediately
  updateCountdown();
}

/* --- Share Functionality --- */
function initShare() {
  const shareBtn = document.getElementById('shareWishButton');
  if (!shareBtn) return;
  
  shareBtn.addEventListener('click', () => {
    // Find the current wish card content
    const card = document.querySelector('.birthday-card');
    if (!card) return;
    
    // Get the message from the card
    const messageElement = card.querySelector('.letter-message');
    if (!messageElement) return;
    
    const message = messageElement.textContent.trim();
    const title = '🌸 A beautiful birthday wish for you!';
    
    // Try to use Web Share API
    if (navigator.share) {
      navigator.share({
        title: title,
        text: message,
        url: window.location.href
      }).then(() => {
        showToast('Wish shared successfully!');
      }).catch((error) => {
        fallbackShare(title, message);
      });
    } else {
      fallbackShare(title, message);
    }
  });
}

function fallbackShare(title, message) {
  // Create a shareable link with the message embedded
  const shareData = {
    title: title,
    text: message,
    url: window.location.href
  };
  
  // Copy to clipboard as fallback
  navigator.clipboard.writeText(`${title}: ${message}\n${window.location.href}`).then(() => {
    showToast('Link copied to clipboard!');
  });
  
  // Also show the native share prompt
  if (window.confirm(`Share "${title}" via your preferred method?`)) {
    // User clicked share - in a real app, this would trigger native sharing
    showToast('Share initiated!');
  }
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

/* --- Reveal on Scroll Animations --- */
const revealElements = document.querySelectorAll('.reveal');

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
});

revealElements.forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(30px)';
  el.style.transition = 'opacity .6s cubic-bezier(.4, 0, .2, 1), transform .6s cubic-bezier(.4, 0, .2, 1)';
  revealObserver.observe(el);
});

/* --- Hover Ripple Effect on Buttons --- */
const rippleButtons = document.querySelectorAll('.btn-primary, .btn-secondary');

rippleButtons.forEach(btn => {
  btn.addEventListener('click', function(e) {
    const ripple = this.querySelector('.ripple') || createRipple(this);
    
    const rect = this.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    
    ripple.style.width = size + 'px';
    ripple.style.height = size + 'px';
    
    const x = e.clientX - rect.left - ripple.offsetLeft;
    const y = e.clientY - rect.top - ripple.offsetTop;
    
    ripple.style.top = y + 'px';
    ripple.style.left = x + 'px';
    
    ripple.classList.add('active');
    
    setTimeout(() => {
      ripple.classList.remove('active');
    }, 600);
  });
});

function createRipple(button) {
  const ripple = document.createElement('span');
  ripple.classList.add('ripple');
  ripple.style.position = 'absolute';
  ripple.style.top = '0';
  ripple.style.left = '0';
  ripple.style.width = '0';
  ripple.style.height = '0';
  ripple.style.background = 'rgba(232, 173, 55, .3)';
  ripple.style.borderRadius = '50%';
  ripple.style.pointerEvents = 'none';
  ripple.style.transition = 'width .5s, height .5s, opacity .5s';
  
  button.style.position = 'relative';
  button.style.overflow = 'hidden';
  button.appendChild(ripple);
  
  return ripple;
}

/* --- CSS Variable Animation for Color Themes --- */
function initColorThemeAnimations() {
  const paletteBtns = document.querySelectorAll('.palette-choice');
  
  paletteBtns.forEach(btn => {
    btn.addEventListener('click', function() {
      const palette = this.dataset.palette;
      
      // Add click animation
      this.style.transform = 'scale(.95)';
      
      setTimeout(() => {
        this.style.transform = '';
      }, 150);
      
      // Trigger CSS variable transition
      document.documentElement.style.transition = '--swatch-a .4s ease, --swatch-b .4s ease, --swatch-c .4s ease';
    });
  });
}

initColorThemeAnimations();

/* --- Mouse Follower Effect (subtle) --- */
function initMouseFollower() {
  const follower = document.createElement('div');
  follower.classList.add('mouse-follower');
  follower.style.cssText = `
    position: fixed;
    width: 20px;
    height: 20px;
    background: radial-gradient(circle, var(--accent-gold), transparent);
    border-radius: 50%;
    pointer-events: none;
    z-index: 9999;
    transform: translate(-50%, -50%);
    mix-blend-mode: overlay;
    transition: opacity .2s;
  `;
  follower.style.opacity = '0';
  document.body.appendChild(follower);
  
  let mouseX = 0;
  let mouseY = 0;
  let followerX = 0;
  let followerY = 0;
  
  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });
  
  function animateFollower() {
    followerX += (mouseX - 40 - followerX) * 0.15;
    followerY += (mouseY - 120 - followerY) * 0.15;
    
    follower.style.left = `${followerX}px`;
    follower.style.top = `${followerY}px`;
    
    requestAnimationFrame(animateFollower);
  }
  
  animateFollower();
  
  // Hide on touch devices
  if ('ontouchstart' in window) {
    follower.style.display = 'none';
  }
}

initMouseFollower();
