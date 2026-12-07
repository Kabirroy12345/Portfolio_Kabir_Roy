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

/* Five real astronomical star formations with crisp celestial star-atlas line art */
const FORMATIONS = [
  {
    name: 'Orion',
    stars: [
      [0.14, 0.14], [0.68, 0.18], [0.54, 0.47], [0.46, 0.51],
      [0.37, 0.55], [0.24, 0.87], [0.84, 0.82]
    ],
    lines: [[0,1],[0,4],[1,2],[2,3],[3,4],[4,5],[2,6]],
    jobs: [0, 1, 3, 5, 6],
    motif:
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="200" cy="150" r="126" stroke="#8fcaff" stroke-width="0.65" stroke-dasharray="3 6" opacity="0.7"/>' +
      '<circle cx="200" cy="150" r="108" stroke="#ffffff" stroke-width="0.4" opacity="0.45"/>' +
      '<path d="M164 42 C178 24 218 24 232 44 C216 56 182 56 164 42 Z" stroke="#8fcaff" stroke-width="0.9"/>' +
      '<path d="M98 58 C136 46 248 50 282 64" stroke="#ffffff" stroke-width="1.0"/>' +
      '<path d="M98 58 C78 92 70 132 82 172 C104 152 132 146 154 152" stroke="#8fcaff" stroke-width="0.9"/>' +
      '<path d="M282 64 C324 88 342 138 332 196" stroke="#ffffff" stroke-width="1.05"/>' +
      '<path d="M282 64 C312 96 322 144 310 190" stroke="#8fcaff" stroke-width="0.75" stroke-dasharray="4 4"/>' +
      '<path d="M276 68 L314 140 L292 174" stroke="#8fcaff" stroke-width="0.7"/>' +
      '<path d="M148 156 L224 140 L248 238 L194 216 L132 252 Z" stroke="#ffffff" stroke-width="0.85" opacity="0.75"/>' +
      '<path d="M188 150 L176 206 L186 218 L196 204 Z" stroke="#8fcaff" stroke-width="1.0"/>' +
      '<path d="M62 42 L98 58 L74 28" stroke="#8fcaff" stroke-width="0.9"/>' +
      '<line x1="60" y1="150" x2="340" y2="150" stroke="#8fcaff" stroke-width="0.4" stroke-dasharray="2 6" opacity="0.5"/>' +
      '<line x1="200" y1="16" x2="200" y2="284" stroke="#8fcaff" stroke-width="0.4" stroke-dasharray="2 6" opacity="0.5"/>' +
      '</g>'
  },
  {
    name: 'Vega',
    stars: [
      [0.16, 0.18], [0.37, 0.44], [0.56, 0.34], [0.70, 0.80], [0.86, 0.56]
    ],
    lines: [[0,1],[1,2],[2,3],[3,4],[1,3]],
    jobs: [0, 1, 2, 3, 4],
    motif:
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="200" cy="150" r="118" stroke="#8fcaff" stroke-width="0.65" stroke-dasharray="4 6" opacity="0.75"/>' +
      '<circle cx="200" cy="150" r="82" stroke="#ffffff" stroke-width="0.55" opacity="0.55"/>' +
      '<polygon points="200,26 220,126 324,150 220,174 200,274 180,174 76,150 180,126" stroke="#8fcaff" stroke-width="0.85" opacity="0.85"/>' +
      '<polygon points="200,56 214,136 294,150 214,164 200,244 186,164 106,150 186,136" stroke="#ffffff" stroke-width="0.6" opacity="0.55"/>' +
      '<path d="M84 96 C132 118 164 128 200 112 C236 128 268 118 316 96" stroke="#ffffff" stroke-width="0.9"/>' +
      '<path d="M98 118 C140 136 170 140 200 128 C230 140 260 136 302 118" stroke="#8fcaff" stroke-width="0.75"/>' +
      '<path d="M122 142 C156 154 178 156 200 146 C222 156 244 154 278 142" stroke="#8fcaff" stroke-width="0.6" opacity="0.7"/>' +
      '<circle cx="200" cy="150" r="22" stroke="#ffffff" stroke-width="0.8"/>' +
      '</g>'
  },
  {
    name: 'Lyra',
    stars: [
      [0.82, 0.14], [0.85, 0.44], [0.64, 0.62], [0.54, 0.40],
      [0.37, 0.48], [0.22, 0.56], [0.14, 0.84]
    ],
    lines: [[0,1],[1,2],[2,3],[3,0],[3,4],[4,5],[5,6]],
    jobs: [0, 2, 3, 5, 6],
    motif:
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<ellipse cx="200" cy="150" rx="134" ry="102" stroke="#8fcaff" stroke-width="0.6" stroke-dasharray="3 6" opacity="0.65"/>' +
      '<path d="M148 228 C122 198 116 144 128 96 C136 66 152 54 166 56 C150 82 146 132 158 176" stroke="#ffffff" stroke-width="1.1"/>' +
      '<path d="M252 228 C278 198 284 144 272 96 C264 66 248 54 234 56 C250 82 254 132 242 176" stroke="#ffffff" stroke-width="1.1"/>' +
      '<path d="M128 84 Q200 68 272 84" stroke="#8fcaff" stroke-width="1.2"/>' +
      '<path d="M132 94 Q200 78 268 94" stroke="#ffffff" stroke-width="0.7" opacity="0.7"/>' +
      '<path d="M146 202 C146 246 172 266 200 266 C228 266 254 246 254 202 C236 186 164 186 146 202 Z" stroke="#8fcaff" stroke-width="1.05"/>' +
      '<circle cx="200" cy="226" r="16" stroke="#ffffff" stroke-width="0.75" opacity="0.8"/>' +
      '<line x1="176" y1="84" x2="178" y2="196" stroke="#8fcaff" stroke-width="0.7"/>' +
      '<line x1="188" y1="82" x2="189" y2="194" stroke="#ffffff" stroke-width="0.7"/>' +
      '<line x1="200" y1="80" x2="200" y2="192" stroke="#8fcaff" stroke-width="0.85"/>' +
      '<line x1="212" y1="82" x2="211" y2="194" stroke="#ffffff" stroke-width="0.7"/>' +
      '<line x1="224" y1="84" x2="222" y2="196" stroke="#8fcaff" stroke-width="0.7"/>' +
      '</g>'
  },
  {
    name: 'Sirius',
    stars: [
      [0.84, 0.16], [0.60, 0.34], [0.34, 0.46], [0.82, 0.82], [0.16, 0.84]
    ],
    lines: [[0,1],[1,2],[2,4],[1,3]],
    jobs: [0, 1, 2, 3, 4],
    motif:
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="200" cy="150" r="122" stroke="#ffffff" stroke-width="0.5" stroke-dasharray="6 6" opacity="0.55"/>' +
      '<circle cx="200" cy="150" r="76" stroke="#8fcaff" stroke-width="0.65" opacity="0.65"/>' +
      '<path d="M292 66 L320 56 L306 86 L318 112 L276 116 L248 136 L264 214 L298 242" stroke="#ffffff" stroke-width="1.05"/>' +
      '<path d="M248 136 C210 124 166 128 132 152 L92 178 L78 238" stroke="#8fcaff" stroke-width="1.05"/>' +
      '<path d="M132 152 L116 126 L90 112" stroke="#8fcaff" stroke-width="0.85"/>' +
      '<path d="M248 136 L216 174 L168 184 L126 238" stroke="#ffffff" stroke-width="0.75" opacity="0.7"/>' +
      '<circle cx="292" cy="70" r="24" stroke="#8fcaff" stroke-width="0.8" stroke-dasharray="3 4"/>' +
      '<line x1="292" y1="34" x2="292" y2="106" stroke="#ffffff" stroke-width="0.75"/>' +
      '<line x1="256" y1="70" x2="328" y2="70" stroke="#ffffff" stroke-width="0.75"/>' +
      '<line x1="268" y1="46" x2="316" y2="94" stroke="#8fcaff" stroke-width="0.6"/>' +
      '<line x1="316" y1="46" x2="268" y2="94" stroke="#8fcaff" stroke-width="0.6"/>' +
      '</g>'
  },
  {
    name: 'Andromeda',
    stars: [
      [0.85, 0.14], [0.66, 0.38], [0.74, 0.85], [0.34, 0.34], [0.14, 0.72]
    ],
    lines: [[0,1],[1,2],[1,3],[3,4],[4,2]],
    jobs: [0, 1, 2, 3, 4],
    motif:
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<ellipse cx="200" cy="150" rx="154" ry="54" transform="rotate(-22 200 150)" stroke="#8fcaff" stroke-width="0.9"/>' +
      '<ellipse cx="200" cy="150" rx="120" ry="40" transform="rotate(-22 200 150)" stroke="#ffffff" stroke-width="0.65" stroke-dasharray="5 5" opacity="0.75"/>' +
      '<ellipse cx="200" cy="150" rx="82" ry="26" transform="rotate(-22 200 150)" stroke="#8fcaff" stroke-width="0.75" opacity="0.8"/>' +
      '<ellipse cx="200" cy="150" rx="40" ry="13" transform="rotate(-22 200 150)" stroke="#ffffff" stroke-width="0.85"/>' +
      '<path d="M76 206 C112 146 184 102 268 104 C310 105 338 118 344 134" stroke="#ffffff" stroke-width="0.95" opacity="0.8"/>' +
      '<path d="M324 94 C288 154 216 198 132 196 C90 195 62 182 56 166" stroke="#8fcaff" stroke-width="0.95" opacity="0.8"/>' +
      '<circle cx="200" cy="150" r="118" stroke="#ffffff" stroke-width="0.4" stroke-dasharray="2 7" opacity="0.45"/>' +
      '<circle cx="200" cy="150" r="8" stroke="#ffffff" stroke-width="0.9"/>' +
      '</g>'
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
  hit.addEventListener('click', on);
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
  const padX = r.width < 680 ? Math.min(90, r.width * 0.12) : Math.min(250, r.width * 0.24);
  const padY = Math.min(64, r.height * 0.12);
  const availW = Math.max(60, r.width - padX * 2);
  const availH = Math.max(60, r.height - padY * 2);
  let w = availW, h = w * 0.74;
  if (h > availH) { h = availH; w = h / 0.74; }
  return { x: (r.width - w) / 2, y: (r.height - h) / 2, w, h, sw: r.width, sh: r.height };
}

function layoutLabels(box) {
  const f = FORMATIONS[formIndex];
  const allPts = f.stars.map(pt => [box.x + pt[0] * box.w, box.y + pt[1] * box.h]);
  const segs = f.lines.map(seg => [allPts[seg[0]], allPts[seg[1]]]);
  const placed = [];
  const order = stars.map((_, i) => i).sort((a, b) => pos[a].ty - pos[b].ty);
  const centerX = box.x + box.w * 0.5;

  for (const i of order) {
    const el = stars[i].querySelector('.star-label');
    const lw = el.offsetWidth || 160, lh = el.offsetHeight || 54;
    const sx = pos[i].tx, sy = pos[i].ty;
    const gap = 22;
    // Radiate OUTWARD away from constellation center so labels sit in open sky, not across lines
    const preferLeft = sx < centerX;
    const sides = preferLeft ? ['left', 'right'] : ['right', 'left'];

    const cands = [];
    for (const side of sides) {
      for (const dy of [0, -0.5, 0.5, -1.0, 1.0, -1.55, 1.55, -2.1, 2.1]) {
        cands.push({
          side,
          lx: side === 'right' ? sx + gap : sx - gap - lw,
          ly: sy - lh / 2 + dy * lh
        });
      }
    }
    for (const dx of [0, -0.35, 0.35]) {
      cands.push({ side: preferLeft ? 'left' : 'right', lx: sx - lw / 2 + dx * lw, ly: sy - lh - 22 });
      cands.push({ side: preferLeft ? 'left' : 'right', lx: sx - lw / 2 + dx * lw, ly: sy + 22 });
    }

    const scoreCandidate = c => {
      const pad = 8;
      // 1. Overlap against previously placed labels (strict)
      let score = placed.reduce((sum, p) => {
        const ox = Math.min(c.lx + lw + pad, p.x + p.w + pad) - Math.max(c.lx - pad, p.x - pad);
        const oy = Math.min(c.ly + lh + pad, p.y + p.h + pad) - Math.max(c.ly - pad, p.y - pad);
        return sum + (ox > 0 && oy > 0 ? ox * oy * 140 : 0);
      }, 0);

      // 2. Overlap against ANY star dot
      for (const [px, py] of allPts) {
        if (px >= c.lx - 18 && px <= c.lx + lw + 18 && py >= c.ly - 18 && py <= c.ly + lh + 18) {
          score += 9000;
        }
      }

      // 3. Intersections with constellation lines (keep lines crystal-clear!)
      for (const [[ax, ay], [bx, by]] of segs) {
        for (let k = 1; k < 10; k++) {
          const t = k / 10;
          const qx = ax + (bx - ax) * t;
          const qy = ay + (by - ay) * t;
          if (qx >= c.lx - 6 && qx <= c.lx + lw + 6 && qy >= c.ly - 6 && qy <= c.ly + lh + 6) {
            score += 2400;
          }
        }
      }

      // 4. Mild preference for keeping label close to its own star & outward side
      const cx = c.lx + lw / 2, cy = c.ly + lh / 2;
      score += Math.hypot(cx - sx, cy - sy) * 0.6;
      if ((preferLeft && c.side !== 'left') || (!preferLeft && c.side !== 'right')) score += 120;
      return score;
    };

    let best = null, bestScore = Infinity;
    for (const c of cands) {
      if (c.lx < 8 || c.lx + lw > box.sw - 8 || c.ly < 6 || c.ly + lh > box.sh - 6) continue;
      const sc = scoreCandidate(c);
      if (sc < bestScore) { bestScore = sc; best = c; }
    }
    if (!best) {
      best = { ...cands[0] };
      best.lx = Math.max(8, Math.min(best.lx, box.sw - lw - 8));
      best.ly = Math.max(6, Math.min(best.ly, box.sh - lh - 6));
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
