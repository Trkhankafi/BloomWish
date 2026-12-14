(() => {
  const builder = document.getElementById('wishBuilder');
  if (!builder) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  builder.insertAdjacentHTML('afterbegin', '<div class="fx-aurora" aria-hidden="true"><i></i><i></i><i></i></div>');

  const title = document.getElementById('builderTitle');
  if (title) title.innerHTML = title.innerHTML.split(/<br\s*\/?>/i)
    .map(line => `<span class="fx-line"><span>${line}</span></span>`).join(' ');
  if (still) return;

  // Sections rise in as they scroll into view
  const targets = builder.querySelectorAll('.quote-suggestion,.builder-flower-heading,.flower-choice-grid,.palette-choice-grid,.font-choice-grid,.builder-create-button');
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('fx-in');
    io.unobserve(e.target);
    setTimeout(() => e.target.classList.remove('fx-reveal', 'fx-in'), 900);
  }), { threshold: .12 });
  targets.forEach(el => { el.classList.add('fx-reveal'); io.observe(el); });

  // Falling petals
  const canvas = document.createElement('canvas');
  canvas.id = 'fxPetals';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const colors = ['#f6ca64', '#f2a7b5', '#ffe5a0', '#e98f9f'];
  let w, h;
  const resize = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * d; canvas.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  resize(); addEventListener('resize', resize);
  const make = (x, y, burst) => ({
    x, y, burst, life: 1, r: 4 + Math.random() * 6, a: Math.random() * 6.3, s: Math.random() * .04 - .02,
    vx: burst ? Math.random() * 7 - 3.5 : Math.random() * .6 - .3,
    vy: burst ? -Math.random() * 6 - 1 : .35 + Math.random() * .8,
    c: colors[Math.random() * colors.length | 0]
  });
  const petals = Array.from({ length: w < 700 ? 12 : 26 }, () => make(Math.random() * w, Math.random() * h));
  const tick = () => {
    requestAnimationFrame(tick);
    if (!document.body.classList.contains('builder-view')) return;
    ctx.clearRect(0, 0, w, h);
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      if (p.burst) { p.vy += .18; p.life -= .016; if (p.life <= 0) { petals.splice(i, 1); continue; } }
      else if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w; }
      p.a += p.s; p.x += p.vx + Math.sin(p.a) * .4; p.y += p.vy;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.globalAlpha = p.burst ? p.life : .55; ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * .55, 0, 0, 6.3); ctx.fill(); ctx.restore();
    }
  };
  tick();

  // Pop + petal burst on every choice
  builder.addEventListener('click', e => {
    const btn = e.target.closest('.flower-choice,.palette-choice,.font-choice');
    if (!btn) return;
    btn.classList.remove('fx-pop'); void btn.offsetWidth; btn.classList.add('fx-pop');
    const r = btn.getBoundingClientRect();
    for (let i = 0; i < 16; i++) petals.push(make(r.left + r.width / 2, r.top + r.height / 2, true));
  });

  // Preview flower spins in when it changes
  const flower = document.getElementById('previewFlower');
  if (flower) new MutationObserver(() => {
    flower.classList.remove('fx-swap'); void flower.offsetWidth; flower.classList.add('fx-swap');
  }).observe(flower, { childList: true, characterData: true, subtree: true });

  // 3D tilt on the preview card (mouse only)
  const card = document.getElementById('wishPreviewCard');
  if (card && matchMedia('(pointer: fine)').matches) {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 12 + 'deg');
      card.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 10 + 'deg');
    });
    card.addEventListener('pointerleave', () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); });
  }
})();
