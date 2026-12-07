(() => {
  const root = document.documentElement;
  const button = document.querySelector('.theme-toggle');
  const icon = button.querySelector('.theme-icon');
  const label = button.querySelector('.theme-label');
  let savedTheme;
  try { savedTheme = localStorage.getItem('portfolio-theme'); } catch (_) {}
  function applyTheme(theme) {
    root.dataset.theme = theme;
    const isDark = theme === 'dark';
    button.setAttribute('aria-label', isDark ? 'Ativar tema claro' : 'Ativar tema escuro');
    icon.textContent = isDark ? '\u2600' : '\u263e';
    label.textContent = isDark ? 'CLARO' : 'ESCURO';
    document.querySelector('meta[name="theme-color"]').content = isDark ? '#0b0c0e' : '#f4f4ee';
  }
  applyTheme(savedTheme === 'light' ? 'light' : 'dark');
  button.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('portfolio-theme', next); } catch (_) {}
  });
  document.getElementById('year').textContent = new Date().getFullYear();
})();

(() => {
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.querySelector('.nav');
  if (!toggle || !nav) return;
  const mobile = matchMedia('(max-width: 720px)');
  const symbol = toggle.querySelector('span');
  const label = toggle.firstChild;
  function setOpen(open, restoreFocus = false) {
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    if (label && label.nodeType === Node.TEXT_NODE) label.textContent = open ? 'FECHAR ' : 'MENU ';
    if (symbol) symbol.textContent = open ? '\u00d7' : '\u2630';
    if (open) nav.querySelector('a')?.focus({ preventScroll: true });
    else if (restoreFocus) toggle.focus({ preventScroll: true });
  }
  toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', event => { if (event.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', event => {
    if (toggle.getAttribute('aria-expanded') !== 'true') return;
    if (event.key === 'Escape') { event.preventDefault(); setOpen(false, true); return; }
    if (event.key !== 'Tab') return;
    const focusable = [toggle, ...nav.querySelectorAll('a[href]')];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
  mobile.addEventListener('change', event => { if (!event.matches && toggle.getAttribute('aria-expanded') === 'true') setOpen(false); });
})();

(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = document.querySelectorAll('.section-heading, .about-grid > *, .career-heading, .career-item, .expertise-card, .project-card, .contact-inner > *');
  if ('IntersectionObserver' in window) {
    document.documentElement.classList.add('reveal-ready');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { threshold: 0.1 });
    targets.forEach((item, index) => { item.classList.add('reveal'); item.style.setProperty('--reveal-delay', `${(index % 3) * 80}ms`); observer.observe(item); });
  }
  const hero = document.querySelector('.portrait-art');
  if (!hero) return;
  let pending = false;
  const update = () => { const rect = hero.getBoundingClientRect(); if (rect.bottom > 0 && rect.top < innerHeight) hero.style.setProperty('--parallax', `${Math.max(-30, Math.min(30, (innerHeight / 2 - (rect.top + rect.height / 2)) * 0.08))}px`); pending = false; };
  addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(update); } }, { passive: true });
  update();
})();

(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return;
  const hero = document.querySelector('.hero');
  if (!hero) return;
  let frame = 0;
  hero.addEventListener('pointermove', event => {
    if (frame) cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const box = hero.getBoundingClientRect();
      hero.style.setProperty('--mouse-x', `${event.clientX - box.left}px`);
      hero.style.setProperty('--mouse-y', `${event.clientY - box.top}px`);
    });
  }, { passive: true });
})();

/* Rastro de partículas, pausado em telas sensíveis ao toque e movimento reduzido. */
(() => {
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = {
    inicio: [200, 251, 71],
    sobre: [197, 163, 255],
    experiencia: [255, 231, 128],
    expertise: [138, 212, 255],
    projetos: [197, 163, 255],
    contato: [255, 231, 128]
  };
  let canvas, ctx, animation = 0, points = [], sparks = [], width = 0, height = 0;
  let lastX = 0, lastY = 0, lastTime = 0;
  function resize() {
    if (!canvas) return;
    width = innerWidth; height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  function colorAt(x, y) {
    const target = document.elementFromPoint(x, y);
    const section = target && target.closest('section[id]');
    return colors[section && section.id] || colors.inicio;
  }
  function draw(time) {
    animation = 0;
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    points = points.filter(point => time - point.time < 650);
    for (let i = 0; i < points.length; i++) {
      const point = points[i];
      const life = Math.max(0, 1 - (time - point.time) / 650);
      const [r, g, b] = point.color;
      if (i && point.connect) {
        const previous = points[i - 1];
        ctx.beginPath();
        ctx.moveTo(previous.x, previous.y);
        ctx.lineTo(point.x, point.y);
        ctx.strokeStyle = `rgba(${r},${g},${b},${life * .50})`;
        ctx.lineWidth = Math.max(.35, life * 1.4);
        ctx.stroke();
      }
      ctx.fillStyle = `rgba(${r},${g},${b},${life * .8})`;
      ctx.fillRect(point.x - 1, point.y - 1, life * 2 + .5, life * 2 + .5);
      if (i % 4 === 0) {
        const drift = (1 - life) * 12;
        ctx.fillStyle = `rgba(${r},${g},${b},${life * .45})`;
        ctx.fillRect(point.x + drift, point.y - drift, 2, 2);
        ctx.fillRect(point.x - drift, point.y + drift * .7, 1.5, 1.5);
      }
    }
    sparks = sparks.filter(spark => time - spark.time < spark.duration);
    for (const spark of sparks) {
      const age = (time - spark.time) / spark.duration;
      const life = Math.max(0, 1 - age);
      const distance = spark.speed * age;
      const x = spark.x + Math.cos(spark.angle) * distance;
      const y = spark.y + Math.sin(spark.angle) * distance;
      const [r, g, b] = spark.color;
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(spark.angle) * 9 * life, y - Math.sin(spark.angle) * 9 * life);
      ctx.lineTo(x, y);
      ctx.strokeStyle = `rgba(${r},${g},${b},${life * .9})`;
      ctx.lineWidth = 1 + life;
      ctx.stroke();
      ctx.fillStyle = `rgba(${r},${g},${b},${life})`;
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
    if (points.length || sparks.length) animation = requestAnimationFrame(draw);
  }
  function move(event) {
    if (event.pointerType === 'touch') return;
    const now = performance.now();

    const x = event.clientX, y = event.clientY;
    const connect = lastTime && now - lastTime < 100 && Math.hypot(x - lastX, y - lastY) < 100;
    points.push({ x, y, color: colorAt(x, y), time: now, connect });
    if (points.length > 42) points.shift();
    lastX = x; lastY = y; lastTime = now;
    if (!animation) animation = requestAnimationFrame(draw);
  }
  function burst(event) {
    if (event.detail === 0) return;
    const now = performance.now();
    const color = colorAt(event.clientX, event.clientY);
    for (let i = 0; i < 18; i++) {
      sparks.push({ x: event.clientX, y: event.clientY, color, time: now,
        angle: (i / 18) * Math.PI * 2 + (Math.random() - .5) * .2,
        speed: 32 + Math.random() * 46, duration: 380 + Math.random() * 240 });
    }
    if (sparks.length > 108) sparks.splice(0, sparks.length - 108);
    if (!animation) animation = requestAnimationFrame(draw);
  }
  function stop() {
    removeEventListener('pointermove', move);
    removeEventListener('click', burst);
    removeEventListener('resize', resize);
    if (animation) cancelAnimationFrame(animation);
    animation = 0; points = []; sparks = []; lastTime = 0;
    canvas?.remove(); canvas = null; ctx = null;
  }
  function update() {
    if (!hover.matches || reduced.matches) { stop(); return; }
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.className = 'cyber-trail';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    ctx = canvas.getContext('2d');
    if (!ctx) { canvas.remove(); canvas = null; return; }
    resize();
    addEventListener('resize', resize, { passive: true });
    addEventListener('pointermove', move, { passive: true });
    addEventListener('click', burst, { passive: true });
  }
  hover.addEventListener('change', update);
  reduced.addEventListener('change', update);
  update();
})();

// Ícones Lucide embutidos para funcionar também ao abrir o HTML localmente.
(() => {
  const svg = (content, cls = '') => `<svg class="lucide-icon ${cls}" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
  const arrow = svg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>');
  const user = svg('<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>');
  const navUser = document.querySelector('.nav a[href="#sobre"] svg');
  if (navUser) navUser.outerHTML = user;
  document.querySelectorAll('.hero-actions a > span, .nav-cta > span, .project-content a > span, .contact-side a > span, .contact-button > span, .inline-link > span').forEach(el => { el.innerHTML = arrow; el.setAttribute('aria-hidden', 'true'); });
  const cv = document.querySelector('.cv-download > span');
  if (cv) cv.innerHTML = svg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', 'icon-down');
  const cue = document.querySelector('.scroll-cue > span:last-child');
  if (cue) { cue.innerHTML = svg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', 'icon-down'); cue.setAttribute('aria-hidden', 'true'); }
})();