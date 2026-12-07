/* ---------------------------------------------------------
   Shared state: one scroll value, one rAF loop.
   --------------------------------------------------------- */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer  = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const state = {
  scrollY: 0,
  progress: 0,
  launchT: -1,
  clutter: 1,
  mouseX: 0,
  mouseY: 0
};

const root = document.documentElement;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const range = (v, from, to) => clamp01((v - from) / (to - from));

/* ---------------------------------------------------------
   Inertia scrolling (keeps position:sticky & anchor links intact)
   --------------------------------------------------------- */
const smooth = {
  enabled: finePointer && !reduceMotion,
  target: 0, current: 0, ease: 0.09, lastSet: -1, running: false
};

function maxScroll() {
  return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
}

function smoothTick() {
  const diff = smooth.target - smooth.current;
  if (Math.abs(diff) < 0.35) { smooth.current = smooth.target; smooth.running = false; }
  else smooth.current += diff * smooth.ease;
  smooth.lastSet = Math.round(smooth.current);
  window.scrollTo(0, smooth.current);
  if (smooth.running) requestAnimationFrame(smoothTick);
}

function startSmooth() {
  if (!smooth.running) { smooth.running = true; requestAnimationFrame(smoothTick); }
}

if (smooth.enabled) {
  smooth.target = smooth.current = window.scrollY;
  window.addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? window.innerHeight : 1;
    smooth.target = Math.min(maxScroll(), Math.max(0, smooth.target + e.deltaY * unit));
    startSmooth();
  }, { passive: false });

  window.addEventListener('scroll', () => {
    if (Math.abs(window.scrollY - smooth.lastSet) > 2) {
      smooth.target = smooth.current = window.scrollY;
    }
  }, { passive: true });
}

function scrollToY(y) {
  const dest = Math.min(maxScroll(), Math.max(0, y));
  if (smooth.enabled) { smooth.target = dest; startSmooth(); }
  else window.scrollTo({ top: dest, behavior: reduceMotion ? 'auto' : 'smooth' });
}

document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const el = document.querySelector(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    scrollToY(el.getBoundingClientRect().top + window.scrollY - 10);
  });
});

/* ---------------------------------------------------------
   Targeting reticle cursor
   --------------------------------------------------------- */
if (finePointer) {
  const dot = document.getElementById('cursor-dot');
  const ret = document.getElementById('reticle');

  const R = { x: 0, y: 0, w: 26, h: 26 };
  const T = { x: 0, y: 0, w: 26, h: 26 };
  let locked = null;

  window.addEventListener('pointermove', e => {
    dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
    document.body.classList.add('cursor-on');
    if (!locked) { T.x = e.clientX; T.y = e.clientY; T.w = 26; T.h = 26; }
  });

  document.addEventListener('pointerover', e => {
    const hit = e.target.closest('a, button');
    if (!hit) return;
    locked = hit;
    ret.classList.add('locked');
  });

  document.addEventListener('pointerout', e => {
    if (locked && !e.relatedTarget?.closest?.('a, button')) {
      locked = null;
      ret.classList.remove('locked');
    }
  });

  document.addEventListener('pointerleave', () => document.body.classList.remove('cursor-on'));

  (function reticleTick() {
    if (locked) {
      const b = locked.getBoundingClientRect();
      T.x = b.left + b.width / 2;
      T.y = b.top + b.height / 2;
      T.w = b.width + 16;
      T.h = b.height + 16;
    }
    R.x = lerp(R.x, T.x, 0.34);
    R.y = lerp(R.y, T.y, 0.34);
    R.w = lerp(R.w, T.w, 0.28);
    R.h = lerp(R.h, T.h, 0.28);

    ret.style.width = R.w + 'px';
    ret.style.height = R.h + 'px';
    ret.style.transform = `translate(${R.x - R.w / 2}px, ${R.y - R.h / 2}px)`;
    requestAnimationFrame(reticleTick);
  })();
}

window.addEventListener('pointermove', e => {
  state.mouseX = (e.clientX / window.innerWidth) * 2 - 1;
  state.mouseY = (e.clientY / window.innerHeight) * 2 - 1;
}, { passive: true });

/* ---------------------------------------------------------
   Hero name letter assembly + orbiting satellite
   --------------------------------------------------------- */
const heroName = document.getElementById('hero-name');
const heroInner = document.querySelector('.hero-inner');
(function buildName() {
  heroName.dataset.text.split('').forEach((c, i) => {
    const span = document.createElement('span');
    span.className = c === ' ' ? 'sp' : 'ch';
    span.textContent = c === ' ' ? ' ' : c;
    span.style.transitionDelay = (i * 0.045).toFixed(3) + 's';
    heroName.appendChild(span);
  });
})();

const nameWrap = document.getElementById('hero-name-wrap');
const nameSat = document.getElementById('name-sat');

function renderNameSat(t) {
  if (!nameWrap.offsetWidth) return;
  const w = nameWrap.offsetWidth, h = nameWrap.offsetHeight;
  const a = t * 0.5;
  const depth = (Math.cos(a) + 1) / 2;
  const x = w / 2 + Math.sin(a) * (w * 0.56);
  const y = h / 2 + Math.cos(a) * (h * 0.62);
  const scale = 0.65 + depth * 0.5;

  nameSat.style.transform =
    `translate(${x}px, ${y}px) scale(${scale.toFixed(3)}) rotate(${(Math.sin(a) * 16).toFixed(2)}deg)`;
  nameSat.style.zIndex = depth > 0.5 ? 3 : 1;
  nameSat.style.filter = `brightness(${(0.55 + depth * 0.45).toFixed(2)})`;
}

if (finePointer) {
  const wrap = document.getElementById('porthole-wrap');
  const port = document.getElementById('porthole');
  wrap.addEventListener('pointermove', e => {
    const r = wrap.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    port.style.transform = `rotateX(${(-py * 13).toFixed(2)}deg) rotateY(${(px * 13).toFixed(2)}deg)`;
  });
  wrap.addEventListener('pointerleave', () => { port.style.transform = ''; });
}

/* ---------------------------------------------------------
   Scroll reveal sweep & active navigation highlight
   --------------------------------------------------------- */
let pendingReveals = Array.from(document.querySelectorAll('.reveal'));
const navLinks = Array.from(document.querySelectorAll('.nav-links a'));
const navSections = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);

function sweepReveals() {
  if (!pendingReveals.length) return;
  const line = window.innerHeight * 0.88;
  pendingReveals = pendingReveals.filter(el => {
    if (el.getBoundingClientRect().top > line) return true;
    el.classList.add('show');
    return false;
  });
}

function updateNavActive() {
  let active = '';
  const marker = window.scrollY + 220;
  for (const sec of navSections) {
    if (sec.offsetTop <= marker) active = '#' + sec.id;
  }
  if (window.scrollY < 180) active = '';
  navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === active));
}

/* ---------------------------------------------------------
   Reports: seeded seamless scrolling signal traces
   --------------------------------------------------------- */
document.querySelectorAll('.dsn-wave').forEach((wave, i) => {
  const STEP = 2, HALF = 100, MID = 11;
  let seed = (i + 1) * 9301;
  const rand = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;

  const vals = [];
  for (let x = 0; x <= HALF - STEP; x += STEP) {
    const burst = rand() > 0.86 ? 1 : 0.28;
    vals.push(MID + (rand() - 0.5) * 17 * burst);
  }

  const pts = [];
  for (let copy = 0; copy < 2; copy++) {
    vals.forEach((v, k) => pts.push((copy * HALF + k * STEP) + ',' + v.toFixed(1)));
  }
  pts.push((2 * HALF) + ',' + vals[0].toFixed(1));

  wave.innerHTML =
    '<svg viewBox="0 0 200 22" preserveAspectRatio="none">' +
      '<polyline points="' + pts.join(' ') + '"/>' +
    '</svg>';
});

/* ---------------------------------------------------------
   Experience: 5 real star formations morphing smoothly
   --------------------------------------------------------- */
const JOBS = [
  { org: 'DRDO',                           role: 'Software Engineering Intern · Hyperledger Fabric on GCP', when: 'May 2025 – Jun 2025' },
  { org: 'MP Police Cybercrime Division',  role: 'Data Analytics Intern · Pandas & SQL',                    when: 'Sep 2025 – Dec 2025' },
  { org: 'National CyberShield Hackathon', role: 'Top 10 of 750+ Teams',                                    when: '2025' },
  { org: 'MP Police Cybersecurity Hack',   role: 'Finalist',                                                when: '2025' },
  // TODO: Replace with exact IEEE OTCON 5.0 paper title & presentation date
  { org: 'IEEE OTCON 5.0',                 role: 'Research Presenter',                                      when: '2025' }
];

/* Five real astronomical star formations with crisp vector celestia-plate geometry */
const FORMATIONS = [
  {
    name: 'Orion',
    stars: [
      [0.100, 0.100], [0.685, 0.149], [0.549, 0.461], [0.471, 0.503],
      [0.374, 0.538], [0.237, 0.900], [0.900, 0.831]
    ],
    lines: [[0,1],[0,4],[1,2],[2,3],[3,4],[4,5],[2,6]],
    jobs: [0, 1, 3, 5, 6],
    motif: '<circle cx="200" cy="150" r="112" fill="none" stroke="#8fcaff" stroke-width="0.6" stroke-dasharray="3 5"/><ellipse cx="200" cy="150" rx="145" ry="62" transform="rotate(-18 200 150)" fill="none" stroke="#ffffff" stroke-width="0.5"/>'
  },
  {
    name: 'Vega',
    stars: [
      [0.140, 0.160], [0.360, 0.420], [0.560, 0.340], [0.700, 0.820], [0.880, 0.560]
    ],
    lines: [[0,1],[1,2],[2,3],[3,4],[1,3]],
    jobs: [0, 1, 2, 3, 4],
    motif: '<circle cx="200" cy="150" r="95" fill="none" stroke="#8fcaff" stroke-width="0.6" stroke-dasharray="4 6"/><polygon points="200,32 308,150 200,268 92,150" fill="none" stroke="#ffffff" stroke-width="0.45"/>'
  },
  {
    name: 'Lyra',
    stars: [
      [0.860, 0.120], [0.880, 0.440], [0.640, 0.620], [0.540, 0.400],
      [0.356, 0.472], [0.210, 0.538], [0.100, 0.880]
    ],
    lines: [[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]],
    jobs: [0, 2, 3, 5, 6],
    motif: '<ellipse cx="200" cy="150" rx="135" ry="96" fill="none" stroke="#8fcaff" stroke-width="0.6" stroke-dasharray="2 5"/><line x1="65" y1="150" x2="335" y2="150" stroke="#ffffff" stroke-width="0.4"/>'
  },
  {
    name: 'Sirius',
    stars: [
      [0.880, 0.120], [0.609, 0.315], [0.328, 0.439], [0.852, 0.844], [0.110, 0.880]
    ],
    lines: [[0,1],[1,2],[2,4],[1,3]],
    jobs: [0, 1, 2, 3, 4],
    motif: '<circle cx="200" cy="150" r="122" fill="none" stroke="#ffffff" stroke-width="0.45" stroke-dasharray="6 6"/><circle cx="200" cy="150" r="64" fill="none" stroke="#8fcaff" stroke-width="0.6"/>'
  },
  {
    name: 'Andromeda',
    stars: [
      [0.890, 0.110], [0.679, 0.367], [0.755, 0.880], [0.327, 0.320], [0.100, 0.724]
    ],
    lines: [[0,1],[1,2],[1,3],[3,4],[4,2]],
    jobs: [0, 1, 2, 3, 4],
    motif: '<ellipse cx="200" cy="150" rx="152" ry="52" transform="rotate(24 200 150)" fill="none" stroke="#8fcaff" stroke-width="0.65"/><ellipse cx="200" cy="150" rx="100" ry="32" transform="rotate(24 200 150)" fill="none" stroke="#ffffff" stroke-width="0.45" stroke-dasharray="3 4"/>'
  }
];

const constStage = document.getElementById('const-stage');
const constLines = document.getElementById('const-lines');
const constTies = document.getElementById('const-ties');
const constMinor = document.getElementById('const-minor');
const constFig = document.getElementById('const-fig');
const constNameEl = document.getElementById('const-name');
const constSubEl = document.getElementById('const-sub');
const constDots = document.getElementById('const-dots');
const SVGNS = 'http://www.w3.org/2000/svg';

let formIndex = 0;
let figTimer = 0;
const stars = [];
const pos = JOBS.map(() => ({ x: 0, y: 0, tx: 0, ty: 0 }));
const labelOff = JOBS.map(() => ({ dx: 16, dy: -20, w: 0, h: 0 }));

JOBS.forEach((job, i) => {
  const star = document.createElement('div');
  star.className = 'star';
  star.innerHTML =
    '<button class="star-hit" aria-label="' + job.org + '"></button>' +
    '<span class="star-dot"></span>' +
    '<span class="star-label"><span class="star-org"></span>' +
    '<span class="star-role"></span><span class="star-when"></span></span>';
  star.querySelector('.star-org').textContent = job.org;
  star.querySelector('.star-role').textContent = job.role;
  star.querySelector('.star-when').textContent = job.when;
  const hit = star.querySelector('.star-hit');
  const on = () => stars.forEach((s, n) => s.classList.toggle('on', n === i));
  hit.addEventListener('pointerenter', on);
  hit.addEventListener('focus', on);
  constStage.appendChild(star);
  stars.push(star);
});

FORMATIONS.forEach((f, i) => {
  const d = document.createElement('button');
  d.setAttribute('aria-label', f.name);
  d.addEventListener('click', () => setFormation(i));
  constDots.appendChild(d);
});

function constBox() {
  const r = constStage.getBoundingClientRect();
  const padX = Math.min(170, r.width * 0.17);
  const padY = Math.min(70, r.height * 0.11);
  const availW = Math.max(60, r.width - padX * 2);
  const availH = Math.max(60, r.height - padY * 2);
  let w = availW, h = w * 0.75;
  if (h > availH) { h = availH; w = h / 0.75; }
  return { x: (r.width - w) / 2, y: (r.height - h) / 2, w, h, sw: r.width, sh: r.height };
}

function layoutLabels(box) {
  const placed = [];
  const order = stars.map((_, i) => i).sort((a, b) => pos[a].ty - pos[b].ty);

  for (const i of order) {
    const el = stars[i].querySelector('.star-label');
    const lw = el.offsetWidth, lh = el.offsetHeight;
    const sx = pos[i].tx, sy = pos[i].ty;
    const gap = 16;
    const sides = sx > box.sw / 2 ? ['left', 'right'] : ['right', 'left'];

    const cands = [];
    for (const side of sides) {
      for (const dy of [0, -0.55, 0.55, -1.05, 1.05, -1.6, 1.6, -2.2, 2.2, -2.9, 2.9]) {
        cands.push({
          side,
          lx: side === 'right' ? sx + gap : sx - gap - lw,
          ly: sy - lh / 2 + dy * lh
        });
      }
    }
    for (const dx of [0, -0.3, 0.3]) {
      cands.push({ side: 'right', lx: sx - lw / 2 + dx * lw, ly: sy - lh - 20 });
      cands.push({ side: 'right', lx: sx - lw / 2 + dx * lw, ly: sy + 20 });
    }

    const overlapArea = c => placed.reduce((sum, p) => {
      const ox = Math.min(c.lx + lw, p.x + p.w) - Math.max(c.lx, p.x);
      const oy = Math.min(c.ly + lh, p.y + p.h) - Math.max(c.ly, p.y);
      return sum + (ox > 0 && oy > 0 ? ox * oy : 0);
    }, 0);

    let best = null, bestScore = Infinity;
    for (const c of cands) {
      if (c.lx < 2 || c.lx + lw > box.sw - 2 || c.ly < 2 || c.ly + lh > box.sh - 2) continue;
      const score = overlapArea(c);
      if (score === 0) { best = c; break; }
      if (score < bestScore) { bestScore = score; best = c; }
    }
    if (!best) {
      best = { ...cands[0] };
      best.lx = Math.max(2, Math.min(best.lx, box.sw - lw - 2));
      best.ly = Math.max(2, Math.min(best.ly, box.sh - lh - 2));
    }

    placed.push({ x: best.lx, y: best.ly, w: lw, h: lh });
    stars[i].dataset.side = best.side;
    el.style.setProperty('--lx', (best.lx - sx).toFixed(1) + 'px');
    el.style.setProperty('--ly', (best.ly - sy).toFixed(1) + 'px');
    labelOff[i] = { dx: best.lx - sx, dy: best.ly - sy, w: lw, h: lh };
  }
}

function setFormation(i) {
  formIndex = (i + FORMATIONS.length) % FORMATIONS.length;
  const f = FORMATIONS[formIndex];
  constNameEl.textContent = f.name;
  constSubEl.textContent = (formIndex + 1) + ' of ' + FORMATIONS.length;
  Array.from(constDots.children).forEach((d, n) =>
    d.setAttribute('aria-current', n === formIndex ? 'true' : 'false'));
  stars.forEach((s, n) => s.classList.toggle('on', n === formIndex));

  constFig.style.opacity = '0';
  clearTimeout(figTimer);
  figTimer = setTimeout(() => {
    constFig.innerHTML = f.motif;
    constFig.style.opacity = '';
  }, 180);

  const box = constBox();
  const grow = 0.22;
  constFig.style.left = (box.x - box.w * grow / 2) + 'px';
  constFig.style.top = (box.y - box.h * grow / 2) + 'px';
  constFig.style.width = (box.w * (1 + grow)) + 'px';
  constFig.style.height = (box.h * (1 + grow)) + 'px';

  f.jobs.forEach((si, n) => {
    pos[n].tx = box.x + f.stars[si][0] * box.w;
    pos[n].ty = box.y + f.stars[si][1] * box.h;
    if (pos[n].x === 0 && pos[n].y === 0) { pos[n].x = pos[n].tx; pos[n].y = pos[n].ty; }
  });

  constMinor.replaceChildren();
  f.stars.forEach((pt, si) => {
    if (f.jobs.includes(si)) return;
    const c = document.createElementNS(SVGNS, 'circle');
    c.setAttribute('cx', box.x + pt[0] * box.w);
    c.setAttribute('cy', box.y + pt[1] * box.h);
    c.setAttribute('r', 2.6);
    c.setAttribute('class', 'const-minor-star');
    constMinor.appendChild(c);
  });

  constTies.replaceChildren();
  stars.forEach(() => {
    const l = document.createElementNS(SVGNS, 'line');
    l.setAttribute('class', 'const-tie');
    constTies.appendChild(l);
  });

  constLines.replaceChildren();
  f.lines.forEach(() => {
    const l = document.createElementNS(SVGNS, 'line');
    l.setAttribute('class', 'const-line');
    constLines.appendChild(l);
  });

  constStage.dataset.box = JSON.stringify(box);
  layoutLabels(box);
}

function starXY(f, si, box) {
  const j = f.jobs.indexOf(si);
  if (j >= 0) return [pos[j].x, pos[j].y];
  return [box.x + f.stars[si][0] * box.w, box.y + f.stars[si][1] * box.h];
}

function renderConstellation() {
  if (!constStage.offsetWidth) return;
  for (const p of pos) {
    p.x = lerp(p.x, p.tx, 0.09);
    p.y = lerp(p.y, p.ty, 0.09);
  }
  stars.forEach((s, i) => { s.style.transform = `translate(${pos[i].x}px, ${pos[i].y}px)`; });

  const f = FORMATIONS[formIndex];
  const box = constStage.dataset.box ? JSON.parse(constStage.dataset.box) : constBox();

  const ties = constTies.children;
  stars.forEach((_, i) => {
    const t = ties[i];
    if (!t) return;
    const o = labelOff[i];
    const sx = pos[i].x, sy = pos[i].y;
    const cx = Math.max(sx + o.dx, Math.min(sx, sx + o.dx + o.w));
    const cy = Math.max(sy + o.dy, Math.min(sy, sy + o.dy + o.h));
    const far = Math.hypot(cx - sx, cy - sy) > 13;
    t.setAttribute('x1', sx); t.setAttribute('y1', sy);
    t.setAttribute('x2', cx); t.setAttribute('y2', cy);
    t.style.opacity = far ? 1 : 0;
  });

  const segs = constLines.children;
  f.lines.forEach((seg, n) => {
    const a = starXY(f, seg[0], box), b = starXY(f, seg[1], box);
    const l = segs[n];
    if (!l) return;
    l.setAttribute('x1', a[0]); l.setAttribute('y1', a[1]);
    l.setAttribute('x2', b[0]); l.setAttribute('y2', b[1]);
  });
}

document.getElementById('const-prev').addEventListener('click', () => setFormation(formIndex - 1));
document.getElementById('const-next').addEventListener('click', () => setFormation(formIndex + 1));

(function swipe() {
  let startX = null, startY = null, done = false;
  constStage.addEventListener('pointerdown', e => { startX = e.clientX; startY = e.clientY; done = false; });
  constStage.addEventListener('pointermove', e => {
    if (startX === null || done) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
      setFormation(formIndex + (dx < 0 ? 1 : -1));
      done = true;
    }
  });
  const end = () => { startX = null; };
  constStage.addEventListener('pointerup', end);
  constStage.addEventListener('pointercancel', end);
  constStage.addEventListener('pointerleave', end);
  constStage.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') setFormation(formIndex - 1);
    if (e.key === 'ArrowRight') setFormation(formIndex + 1);
  });
})();

/* ---------------------------------------------------------
   Skills constellation — draggable 3D sphere of tags
   --------------------------------------------------------- */
const stage = document.getElementById('cloud-stage');
const tags = Array.from(document.querySelectorAll('.cloud-tag'));
const cloud = {
  rx: 200, ry: 200, maxHalf: 110, angleX: -0.25, angleY: 0,
  velX: 0.0012, velY: 0.0028,
  dragging: false, flat: false, lastX: 0, lastY: 0, points: []
};

const FONT = { 3: 0.9, 2: 0.7, 1: 0.56 };

function buildCloud(activeCat = 'all') {
  const n = tags.length;
  cloud.points = tags.map((tag, i) => {
    const phi = Math.acos(-1 + (2 * i + 1) / n);
    const theta = Math.sqrt(n * Math.PI) * phi;
    tag.style.fontSize = FONT[tag.dataset.weight] + 'rem';
    const matches = activeCat === 'all' || tag.dataset.cat === activeCat;
    tag.classList.toggle('dim', !matches);
    tag.classList.toggle('match', matches && activeCat !== 'all');
    return { el: tag, x: Math.cos(theta) * Math.sin(phi), y: Math.sin(theta) * Math.sin(phi), z: Math.cos(phi) };
  });
  cloud.maxHalf = Math.max(...tags.map(t => t.offsetWidth)) / 2;
  sizeCloud();
}

function sizeCloud() {
  cloud.flat = stage.clientWidth < 560;
  stage.classList.toggle('flat', cloud.flat);
  if (cloud.flat) {
    for (const p of cloud.points) p.el.style.cssText = 'font-size:' + FONT[p.el.dataset.weight] + 'rem';
    return;
  }
  const r = stage.getBoundingClientRect();
  const K = 1.2, OVAL = 1.18;
  const roomX = (r.width / 2 - (cloud.maxHalf || 110) - 8) / (K * OVAL);
  const roomY = (r.height / 2 - 16) / K;
  const rad = Math.max(110, Math.min(r.width * 0.36, roomX, roomY));
  cloud.rx = rad * OVAL;
  cloud.ry = rad;
}

let cloudOnScreen = false;
new IntersectionObserver(([e]) => { cloudOnScreen = e.isIntersecting; },
  { rootMargin: '15% 0px' }).observe(stage);

function renderCloud() {
  if (!cloudOnScreen || cloud.flat) return;
  const w = stage.clientWidth, h = stage.clientHeight;
  const cx = w / 2, cy = h / 2;
  const fov = cloud.rx * 1.9;

  if (!cloud.dragging) {
    cloud.angleY += cloud.velY;
    cloud.angleX += cloud.velX;
    cloud.velY = lerp(cloud.velY, 0.0028, 0.02);
    cloud.velX = lerp(cloud.velX, 0.0012, 0.02);
  }

  const cosY = Math.cos(cloud.angleY), sinY = Math.sin(cloud.angleY);
  const cosX = Math.cos(cloud.angleX), sinX = Math.sin(cloud.angleX);

  for (const p of cloud.points) {
    const x1 = p.x * cosY - p.z * sinY;
    const z1 = p.x * sinY + p.z * cosY;
    const y2 = p.y * cosX - z1 * sinX;
    const z2 = p.y * sinX + z1 * cosX;
    const X = x1 * cloud.rx, Y = y2 * cloud.ry, Z = z2 * cloud.rx;
    const scale = fov / (fov + Z);

    p.el.style.left = (cx + X * scale) + 'px';
    p.el.style.top  = (cy + Y * scale) + 'px';
    p.el.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(3)})`;
    p.el.style.zIndex = Math.round(scale * 200);
    if (!p.el.classList.contains('dim')) {
      const depth = clamp01((scale - 0.5) / 0.85);
      p.el.style.opacity = (0.12 + 0.88 * depth * depth).toFixed(3);
    }
  }
}

(function cloudInput() {
  stage.addEventListener('pointerdown', e => {
    if (cloud.flat) return;
    cloud.dragging = true;
    cloud.lastX = e.clientX; cloud.lastY = e.clientY;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', e => {
    if (!cloud.dragging) return;
    const dx = e.clientX - cloud.lastX, dy = e.clientY - cloud.lastY;
    cloud.lastX = e.clientX; cloud.lastY = e.clientY;
    cloud.angleY += dx * 0.005;
    cloud.angleX -= dy * 0.005;
    cloud.velY = dx * 0.0016;
    cloud.velX = -dy * 0.0016;
  });
  const stop = () => { cloud.dragging = false; };
  stage.addEventListener('pointerup', stop);
  stage.addEventListener('pointercancel', stop);
  stage.addEventListener('pointerleave', stop);
})();

document.querySelectorAll('.skills-filter').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.skills-filter').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const cat = btn.dataset.filter;
    tags.forEach(tag => {
      const matches = cat === 'all' || tag.dataset.cat === cat;
      tag.classList.toggle('dim', !matches);
      tag.classList.toggle('match', matches && cat !== 'all');
    });
    cloud.velY = 0.015;
  });
});

/* ---------------------------------------------------------
   Main scroll & animation loop
   --------------------------------------------------------- */
const heroPin = document.getElementById('hero-pin');
const skillsSection = document.getElementById('skills');
let skyUpdate = null;

function tick() {
  state.scrollY = window.scrollY;
  const max = maxScroll();
  state.progress = max > 0 ? clamp01(state.scrollY / max) : 0;
  root.style.setProperty('--p', state.progress.toFixed(4));

  const hp = heroPin.getBoundingClientRect();
  root.style.setProperty('--hero-out',
    clamp01(-hp.top / (hp.height - window.innerHeight || 1)).toFixed(4));

  const skillsTop = skillsSection.getBoundingClientRect().top + state.scrollY;
  state.clutter = 1 - range(state.scrollY,
                            skillsTop - window.innerHeight * 1.4,
                            skillsTop - window.innerHeight * 0.35);

  renderNameSat(performance.now() * 0.00042);
  renderConstellation();
  sweepReveals();
  updateNavActive();
  renderCloud();
  if (skyUpdate) skyUpdate(state);

  requestAnimationFrame(tick);
}

window.addEventListener('resize', () => {
  sizeCloud();
  setFormation(formIndex);
}, { passive: true });

/* ---------------------------------------------------------
   Launch sequence preloader (rocket blastoff -> orbit reveal)
   --------------------------------------------------------- */
const preloader = document.getElementById('preloader');
const preFill = document.getElementById('pre-bar-fill');
const preCount = document.getElementById('pre-count');
const preStatus = document.getElementById('pre-status');

let loaded = 0, shown = 0;
const bump = () => { loaded = Math.min(100, loaded + 100 / 3); };

(document.fonts ? document.fonts.ready : Promise.resolve()).then(bump);
Promise.all(
  Array.from(document.images).map(img =>
    img.complete ? Promise.resolve() : new Promise(res => {
      img.addEventListener('load', res, { once: true });
      img.addEventListener('error', res, { once: true });
    })
  )
).then(bump);
window.addEventListener('sky-ready', bump, { once: true });
setTimeout(() => { loaded = 100; }, 5000);

const LAUNCH_MS = 2400;
let counting = true;

function beginLaunch() {
  counting = false;
  const t0 = performance.now();
  preCount.textContent = '100';
  preStatus.textContent = 'Ignition';

  if (reduceMotion) {
    state.launchT = 1;
    preloader.style.display = 'none';
    document.body.classList.remove('loading');
    heroName.classList.add('lit');
    heroInner.classList.add('lit');
    return;
  }

  requestAnimationFrame(function fly(now) {
    const t = Math.min(1, (now - t0) / LAUNCH_MS);
    state.launchT = t;
    if (t > 0.12 && preStatus.textContent !== 'Liftoff') preStatus.textContent = 'Liftoff';
    if (t > 0.5) {
      preloader.classList.add('done');
      document.body.classList.remove('loading');
      heroName.classList.add('lit');
      heroInner.classList.add('lit');
    }
    if (t < 1) requestAnimationFrame(fly);
    else { state.launchT = 1; preloader.style.display = 'none'; }
  });
}

(function preTick() {
  if (!counting) return;
  shown = lerp(shown, loaded, 0.08);
  if (loaded >= 100 && shown > 99) shown = 100;
  preFill.style.right = (100 - shown) + '%';
  preCount.textContent = String(Math.min(99, Math.round(shown))).padStart(2, '0');
  if (shown >= 99.5) setTimeout(beginLaunch, 220);
  else requestAnimationFrame(preTick);
})();

window.addEventListener('sky-ready', () => { skyUpdate = window.__skyUpdate; });
setTimeout(() => {
  if (!window.__skyUpdate) document.body.classList.add('no-webgl');
}, 6500);

(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
  buildCloud();
  setFormation(0);
  tick();
});
