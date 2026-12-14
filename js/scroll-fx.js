/* BloomWish — scroll effects for the wish page.
   Pinned scenes get a --p value (0 to 1) as you scroll through them,
   the statement lights up word by word, numbers count up and blocks rise in. */
(() => {
  'use strict';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const pins = [...document.querySelectorAll('[data-pin]')];
  const views = [...document.querySelectorAll('[data-view]')];
  const bar = document.querySelector('#scrollProgress span');
  const statement = document.getElementById('statementText');
  let words = [];

  const clamp = (v) => Math.min(1, Math.max(0, v));

  function splitStatement() {
    if (!statement) return;
    const text = statement.textContent.trim();
    statement.setAttribute('aria-label', text);
    statement.innerHTML = text.split(/\s+/).map((w) => `<span aria-hidden="true">${w.replace(/[<>&]/g, '')}</span>`).join(' ');
    words = [...statement.children];
    if (still) words.forEach((w) => w.classList.add('lit'));
  }

  function personalize() {
    const config = window.BloomWishConfig || {};
    if (statement && config.to) {
      statement.textContent = `${config.to}, this is not just a message. It is a little world, made only for you. Every detail is here to make you smile.`;
      splitStatement();
    }
    const key = document.documentElement.dataset.flower || 'sunflower';
    if (window.BloomFlowers) document.querySelectorAll('.moment-flower').forEach((el) => { el.innerHTML = window.BloomFlowers.svg(key, { stem: false }); });
    const seeds = document.getElementById('statSeeds');
    if (seeds && config.flowerName) seeds.textContent = `Waiting in the ${config.flowerName.toLowerCase()} field.`;
    frame();
  }

  let queued = false;
  function frame() {
    queued = false;
    if (!document.body.classList.contains('wish-view')) return;
    const vh = innerHeight;
    document.body.classList.toggle('is-scrolled', scrollY > 24);
    if (bar) {
      const max = document.documentElement.scrollHeight - vh;
      bar.style.width = `${max > 0 ? clamp(scrollY / max) * 100 : 0}%`;
    }
    if (still) return;
    pins.forEach((el) => {
      const r = el.getBoundingClientRect();
      const span = Math.max(1, r.height - vh);
      el.style.setProperty('--p', clamp(-r.top / span).toFixed(4));
    });
    views.forEach((el) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--v', clamp((vh - r.top) / (vh + r.height)).toFixed(4));
    });
    if (words.length && statement) {
      const p = Number(statement.closest('[data-pin]')?.style.getPropertyValue('--p') || 0);
      const lit = Math.round(clamp((p - 0.08) / 0.7) * words.length);
      words.forEach((w, i) => w.classList.toggle('lit', i < lit));
    }
  }
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);

  // Blocks rise in once, the first time they appear.
  const revealSelector = '.rv, .story-reveal';
  const autoReveal = '.section-heading, .moments-heading, .finale-content > *, .site-footer > *';
  document.querySelectorAll(autoReveal).forEach((el) => el.classList.add('rv'));
  const count = (el) => {
    const end = Number(el.dataset.count);
    if (!end || still) return;
    const t0 = performance.now();
    const step = (t) => {
      const k = clamp((t - t0) / 1400);
      el.textContent = String(Math.round(end * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const show = (el) => {
    el.classList.add('in', 'is-visible');
    el.querySelectorAll('.stat-num[data-count]').forEach(count);
  };
  if ('IntersectionObserver' in window && !still) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      show(e.target);
      io.unobserve(e.target);
    }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll(revealSelector).forEach((el, i) => {
      const siblings = el.parentElement ? [...el.parentElement.children].filter((c) => c.matches(revealSelector)) : [];
      el.style.setProperty('--d', `${Math.max(0, siblings.indexOf(el)) * 90}ms`);
      io.observe(el);
    });
  } else {
    document.querySelectorAll(revealSelector).forEach(show);
  }

  root.classList.add('fx-ready');
  splitStatement();
  addEventListener('bloomwish:personalized', personalize);
  if (window.BloomWishConfig?.to && document.body.classList.contains('wish-view')) personalize();
  frame();
})();
