/* ============================================================
   NORTH CONTRACTING GROUP — interaction engine
   preloader · cursor · split text · reveals · marquee · counters
   tilt cards · pipe-fill · testimonials · generative SVG scenes
   ============================================================ */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const lerp = (a, b, t) => a + (b - a) * t;

/* ============ PRELOADER ============ */
(function preloader() {
  const el = document.getElementById('preloader');
  if (!el) return;
  const count = document.getElementById('preloader-count');
  const ring = document.getElementById('preloader-ring');
  const CIRC = 339.3;
  document.body.style.overflow = 'hidden';

  const done = () => {
    el.classList.add('is-done');
    document.body.style.overflow = '';
    document.body.classList.add('is-loaded');
  };

  if (reduceMotion) { done(); return; }

  const t0 = performance.now();
  const DUR = 1500;
  function tick(now) {
    const p = Math.min(1, (now - t0) / DUR);
    const eased = 1 - Math.pow(1 - p, 3);
    const v = Math.round(eased * 100);
    count.textContent = v;
    ring.style.strokeDashoffset = CIRC * (1 - eased);
    if (p < 1) requestAnimationFrame(tick);
    else setTimeout(done, 250);
  }
  requestAnimationFrame(tick);
})();

/* ============ CURSOR ============ */
(function cursor() {
  const root = document.getElementById('cursor');
  if (!root || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const dot = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');
  const label = document.getElementById('cursor-label');
  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;

  window.addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; }, { passive: true });

  document.querySelectorAll('a, button, [data-cursor]').forEach((el) => {
    el.addEventListener('pointerenter', () => {
      root.classList.add('is-active');
      label.textContent = el.dataset.cursor || '';
    });
    el.addEventListener('pointerleave', () => {
      root.classList.remove('is-active');
      label.textContent = '';
    });
  });

  (function loop() {
    rx = lerp(rx, x, 0.16);
    ry = lerp(ry, y, 0.16);
    dot.style.transform = `translate(${x}px, ${y}px) translate(-50%,-50%)`;
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
    requestAnimationFrame(loop);
  })();
})();

/* ============ MAGNETIC ELEMENTS ============ */
(function magnetic() {
  if (reduceMotion || !window.matchMedia('(hover: hover)').matches) return;
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    const strength = 0.35;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${dx * strength}px, ${dy * strength}px)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transition = 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)';
      el.style.transform = '';
      setTimeout(() => (el.style.transition = ''), 500);
    });
  });
})();

/* ============ SPLIT TEXT (line masks) ============ */
(function splitLines() {
  document.querySelectorAll('[data-split]').forEach((el) => {
    const text = el.textContent;
    el.textContent = '';
    el.classList.add('split-line');
    const inner = document.createElement('span');
    inner.className = 'split-inner';
    inner.textContent = text;
    el.appendChild(inner);
  });
})();

/* ============ SPLIT TEXT (scroll-lit words) ============ */
(function splitWords() {
  const blocks = [];
  document.querySelectorAll('[data-split-words]').forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.textContent = '';
    const spans = words.map((w) => {
      const s = document.createElement('span');
      s.className = 'split-word';
      // *word* marks an emphasised (italic copper) word
      if (/^\*.+\*$/.test(w)) {
        s.classList.add('split-word--em');
        w = w.slice(1, -1);
      }
      s.textContent = w;
      el.appendChild(s);
      el.appendChild(document.createTextNode(' '));
      return s;
    });
    blocks.push({ el, spans });
  });
  if (!blocks.length) return;
  if (reduceMotion) {
    blocks.forEach(b => b.spans.forEach(s => s.classList.add('is-lit')));
    return;
  }
  function onScroll() {
    blocks.forEach(({ el, spans }) => {
      const r = el.getBoundingClientRect();
      // progress: 0 when element top hits 90% viewport, 1 at 40%
      const p = Math.min(1, Math.max(0, (innerHeight * 0.9 - r.top) / (innerHeight * 0.5)));
      const lit = Math.round(p * spans.length);
      spans.forEach((s, i) => s.classList.toggle('is-lit', i < lit));
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

/* ============ REVEALS ============ */
(function reveals() {
  const els = document.querySelectorAll('[data-reveal], [data-split]');
  // stagger siblings that share a parent
  const seen = new Map();
  els.forEach((el) => {
    const key = el.parentElement;
    const n = seen.get(key) || 0;
    el.style.setProperty('--d', `${n * 0.09}s`);
    seen.set(key, n + 1);
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  els.forEach((el) => io.observe(el));
})();

/* ============ NAV hide/show + PROGRESS + HERO PARALLAX ============ */
(function navScroll() {
  const nav = document.getElementById('nav');
  const bar = document.getElementById('progress-bar');
  const heroContent = document.querySelector('.hero__content');
  const heroMeta = document.querySelector('.hero__meta');
  let lastY = 0;
  window.addEventListener('scroll', () => {
    const y = scrollY;
    if (nav) nav.classList.toggle('is-hidden', y > 500 && y > lastY);
    lastY = y;
    if (bar) {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    }
    // hero content drifts up slower than the scroll and fades — depth without hijacking
    if (heroContent && !reduceMotion && y < innerHeight * 1.2) {
      heroContent.style.transform = `translateY(${y * 0.28}px)`;
      heroContent.style.opacity = Math.max(0, 1 - y / (innerHeight * 0.85));
      if (heroMeta) heroMeta.style.opacity = Math.max(0, 1 - y / (innerHeight * 0.4));
    }
  }, { passive: true });
})();

/* ============ MARQUEE ============ */
(function marquee() {
  const track = document.getElementById('marquee-track');
  if (!track) return;
  const content = track.innerHTML;
  // duplicate until at least 2x viewport so the loop is seamless
  while (track.scrollWidth < innerWidth * 2.2) track.innerHTML += content;
  if (reduceMotion) return;
  const half = track.scrollWidth / 2;
  let xPos = 0;
  (function loop() {
    xPos -= 0.55;
    if (-xPos >= half) xPos += half;
    track.style.transform = `translateX(${xPos}px)`;
    requestAnimationFrame(loop);
  })();
})();

/* ============ COUNTERS ============ */
(function counters() {
  const els = document.querySelectorAll('[data-count]');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      io.unobserve(entry.target);
      const el = entry.target;
      const target = parseInt(el.dataset.count, 10);
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      if (reduceMotion) { el.textContent = prefix + target.toLocaleString() + suffix; return; }
      const t0 = performance.now();
      const DUR = 1800;
      (function tick(now) {
        const p = Math.min(1, (now - t0) / DUR);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = prefix + Math.round(eased * target).toLocaleString() + suffix;
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    });
  }, { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
})();

/* ============ TILT CARDS + SPOTLIGHT ============ */
(function tilt() {
  if (!window.matchMedia('(hover: hover)').matches) return;
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${px * 100}%`);
      card.style.setProperty('--my', `${py * 100}%`);
      if (!reduceMotion) {
        card.style.transform =
          `perspective(900px) rotateX(${(0.5 - py) * 5}deg) rotateY(${(px - 0.5) * 5}deg)`;
      }
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
})();

/* ============ PROCESS PIPE FILL ============ */
(function pipe() {
  const svg = document.getElementById('process-pipe');
  const fill = document.getElementById('pipe-fill');
  if (!svg || !fill) return;
  // gradient definition, injected so the CSS can reference url(#pipe-grad)
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  defs.innerHTML = `
    <linearGradient id="pipe-grad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#8a4b22"/>
      <stop offset="0.55" stop-color="#c97c3f"/>
      <stop offset="1" stop-color="#f0a868"/>
    </linearGradient>`;
  svg.prepend(defs);
  const valves = [...svg.querySelectorAll('.pipe-valve')];
  const valveX = valves.map((v) => +v.getAttribute('transform').match(/\(([\d.]+)/)[1]);
  const len = fill.getTotalLength();
  fill.style.strokeDasharray = len;
  fill.style.strokeDashoffset = len;
  if (reduceMotion) {
    fill.style.strokeDashoffset = 0;
    valves.forEach((v) => v.classList.add('is-lit'));
    return;
  }
  const section = document.getElementById('process');
  function onScroll() {
    const r = section.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height * 0.9)));
    fill.style.strokeDashoffset = len * (1 - p);
    valves.forEach((v, i) => v.classList.toggle('is-lit', p * 1200 >= valveX[i]));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

/* ============ TESTIMONIALS ============ */
(function voices() {
  const stage = document.getElementById('voices-stage');
  const dotsWrap = document.getElementById('voices-dots');
  if (!stage || !dotsWrap) return;
  const quotes = [...stage.querySelectorAll('.voice')];
  let idx = 0, timer;

  quotes.forEach((_, i) => {
    const b = document.createElement('button');
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-label', `Testimonial ${i + 1}`);
    if (i === 0) b.classList.add('is-active');
    b.addEventListener('click', () => { go(i); restart(); });
    dotsWrap.appendChild(b);
  });
  const dots = [...dotsWrap.children];

  function go(i) {
    idx = i;
    quotes.forEach((q, j) => q.classList.toggle('is-active', j === i));
    dots.forEach((d, j) => d.classList.toggle('is-active', j === i));
  }
  function restart() {
    clearInterval(timer);
    if (!reduceMotion) timer = setInterval(() => go((idx + 1) % quotes.length), 5500);
  }
  restart();
})();

/* ============ GENERATIVE DUNES (manifesto backdrop) ============ */
(function dunes() {
  const svg = document.getElementById('dunes-svg');
  if (!svg) return;
  const W = 1440, H = 900, LINES = 9;
  let html = '';
  for (let i = 0; i < LINES; i++) {
    const yBase = 120 + (i / (LINES - 1)) * (H - 200);
    const amp = 26 + i * 9;
    const freq = 0.004 + i * 0.00045;
    const phase = i * 1.7;
    let d = `M0 ${yBase}`;
    for (let x = 0; x <= W; x += 24) {
      const y = yBase
        + Math.sin(x * freq + phase) * amp
        + Math.sin(x * freq * 2.7 + phase * 2.1) * amp * 0.35;
      d += ` L${x.toFixed(0)} ${y.toFixed(1)}`;
    }
    const o = (0.3 - i * 0.02).toFixed(3);
    html += `<path d="${d}" fill="none" stroke="#8a4b22" stroke-opacity="${o}" stroke-width="1.6" data-dune="${i}"/>`;
  }
  svg.innerHTML = html;
  if (reduceMotion) return;
  const paths = svg.querySelectorAll('path');
  window.addEventListener('scroll', () => {
    const r = svg.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = (innerHeight - r.top) / (innerHeight + r.height);
    paths.forEach((path, i) => {
      path.style.transform = `translateX(${(p - 0.5) * (i + 1) * 26}px)`;
    });
  }, { passive: true });
})();

/* ============ GENERATIVE COAST MAP ============ */
(function coastMap() {
  const svg = document.getElementById('coast-map');
  if (!svg) return;
  // stylised north-south run of the Turquoise Coast (not to scale)
  const towns = [
    { name: 'Jurien Bay', y: 60 },
    { name: 'Cervantes', y: 130 },
    { name: 'LANCELIN', y: 260, home: true },
    { name: 'Ledge Point', y: 315 },
    { name: 'Seabird', y: 370 },
    { name: 'Guilderton', y: 415 },
    { name: 'Two Rocks', y: 465 },
    { name: 'Yanchep', y: 510 },
  ];
  const coastX = (y) => 150 + Math.sin(y * 0.012) * 22 + y * 0.06;
  const pathAt = (offset) => {
    let d = `M ${(coastX(0) + offset).toFixed(1)} 0`;
    for (let y = 10; y <= 560; y += 10) d += ` L ${(coastX(y) + offset).toFixed(1)} ${y}`;
    return d;
  };
  const coast = pathAt(0);

  let html = `
    <path d="${coast} L 400 560 L 400 0 Z" fill="rgba(239,231,216,0.03)"/>
    <path d="${coast}" fill="none" stroke="rgba(239,231,216,0.35)" stroke-width="1.5"/>
    <path d="${pathAt(-46)}" fill="none" stroke="rgba(95,212,255,0.25)" stroke-width="1" stroke-dasharray="2 6"/>
    <path d="${pathAt(-24)}" fill="none" stroke="rgba(95,212,255,0.1)" stroke-width="1" stroke-dasharray="1 8"/>
    <path d="${pathAt(22)}" fill="none" stroke="rgba(138,75,34,0.28)" stroke-width="1"/>
    <path d="${pathAt(44)}" fill="none" stroke="rgba(138,75,34,0.18)" stroke-width="1"/>
    <path d="${pathAt(70)}" fill="none" stroke="rgba(138,75,34,0.1)" stroke-width="1"/>
    <text x="${coastX(548) + 14}" y="552" fill="rgba(216,205,184,0.4)"
          font-family="Space Mono, monospace" font-size="10" letter-spacing="1.5">PERTH · 127 KM ↓</text>
    <text x="20" y="26" fill="rgba(95,212,255,0.4)"
          font-family="Space Mono, monospace" font-size="10" letter-spacing="1.5">INDIAN OCEAN</text>`;

  towns.forEach((t) => {
    const x = coastX(t.y);
    if (t.home) {
      html += `
        <circle cx="${x}" cy="${t.y}" r="6" fill="#c97c3f"/>
        <circle cx="${x}" cy="${t.y}" r="6" fill="none" stroke="#f0a868" class="map-pulse"/>
        <text x="${x + 18}" y="${t.y + 4}" fill="#f0a868" font-family="Space Mono, monospace"
              font-size="12" letter-spacing="2">${t.name} ◆ HQ</text>`;
    } else {
      html += `
        <circle cx="${x}" cy="${t.y}" r="3" fill="rgba(239,231,216,0.6)"/>
        <text x="${x + 14}" y="${t.y + 4}" fill="rgba(216,205,184,0.65)"
              font-family="Space Mono, monospace" font-size="10" letter-spacing="1.5">${t.name}</text>`;
    }
  });
  // compass
  html += `
    <g transform="translate(348, 40)" stroke="rgba(216,205,184,0.5)" fill="none">
      <circle r="16"/>
      <path d="M0 -10 L4 6 L0 2 L-4 6 Z" fill="#c97c3f" stroke="none"/>
      <text y="-24" text-anchor="middle" fill="rgba(216,205,184,0.6)"
            font-family="Space Mono, monospace" font-size="10" stroke="none">N</text>
    </g>
    <style>
      .map-pulse { animation: map-pulse 2.6s ease-out infinite; transform-origin: center; transform-box: fill-box; }
      @keyframes map-pulse {
        0% { transform: scale(1); opacity: 0.9; }
        100% { transform: scale(3.4); opacity: 0; }
      }
    </style>`;
  svg.innerHTML = html;
})();

/* ============ FLAME PARTICLES ============ */
(function flame() {
  const canvas = document.getElementById('flame-canvas');
  if (!canvas || reduceMotion) return;
  const ctx = canvas.getContext('2d');
  let W, H, running = false;

  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * Math.min(devicePixelRatio, 1.5);
    canvas.height = H * Math.min(devicePixelRatio, 1.5);
    ctx.setTransform(Math.min(devicePixelRatio, 1.5), 0, 0, Math.min(devicePixelRatio, 1.5), 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  const N = 170;
  const parts = Array.from({ length: N }, () => spawn(true));
  function spawn(seed) {
    const base = H * 0.84;
    return {
      x: W * (0.5 + (Math.random() - 0.5) * 0.09),
      y: seed ? base - Math.random() * H * 0.5 : base + Math.random() * 6,
      r: 0.7 + Math.random() * 2.1,
      vy: 1.1 + Math.random() * 2.1,
      vx: (Math.random() - 0.5) * 0.2,
      life: 0.5 + Math.random() * 0.5,
      hue: Math.random() < 0.9 ? 199 : 27, // mostly flame-blue, rare copper spark
    };
  }

  const io = new IntersectionObserver(([e]) => { running = e.isIntersecting; });
  io.observe(canvas);

  (function loop() {
    if (running && !document.hidden) {
      ctx.clearRect(0, 0, W, H);

      // burner bar — the source the flame rises from
      const bw = W * 0.2, bx = W * 0.5 - bw / 2, by = H * 0.845;
      ctx.strokeStyle = 'rgba(201, 124, 63, 0.55)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bw, by); ctx.stroke();
      ctx.strokeStyle = 'rgba(201, 124, 63, 0.35)';
      ctx.lineWidth = 1.5;
      for (let j = 0; j <= 8; j++) {
        const jx = bx + (bw / 8) * j;
        ctx.beginPath(); ctx.moveTo(jx, by + 4); ctx.lineTo(jx, by + 10); ctx.stroke();
      }

      ctx.globalCompositeOperation = 'lighter';
      // ambient core glow at the base of the flame
      const glow = ctx.createRadialGradient(W / 2, by - 14, 0, W / 2, by - 14, bw * 0.85);
      glow.addColorStop(0, 'rgba(95, 212, 255, 0.16)');
      glow.addColorStop(1, 'rgba(95, 212, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      for (let i = 0; i < N; i++) {
        const p = parts[i];
        p.y -= p.vy;
        p.x += p.vx + Math.sin(p.y * 0.035 + i) * 0.22;
        p.life -= 0.005;
        if (p.life <= 0 || p.y < H * 0.18) { parts[i] = spawn(false); continue; }
        // taper: particles converge toward the centreline as they rise
        const rise = (by - p.y) / (H * 0.6);
        p.x += (W / 2 - p.x) * 0.004 * rise * 3;
        const a = Math.max(0, p.life) * 0.6 * (1 - rise * 0.55);
        const rad = p.r * 5 * (1 - rise * 0.4);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
        grad.addColorStop(0, `hsla(${p.hue}, 92%, 66%, ${a})`);
        grad.addColorStop(1, `hsla(${p.hue}, 92%, 56%, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    requestAnimationFrame(loop);
  })();
})();
