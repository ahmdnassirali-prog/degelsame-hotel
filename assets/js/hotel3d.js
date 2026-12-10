/* Degelsame Hotel: 3D scroll runtime.
   Publishes --p (0 → 1) on every [data-pin] section, drives the walk-through
   corridor and the gallery ring, and loads the WebGL towers (with a photo fallback). */
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]motion=reduce/.test(location.search);
const root = document.documentElement;
if (RM) root.classList.add('rm');
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const C = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const SS = (a, b, v) => { const t = C((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const pins = $$('[data-pin]');
const P = {};
const hero = $('#h3');

function measure() {
  const vh = innerHeight;
  for (const s of pins) {
    let p;
    if (RM) p = s.id === 'h3' ? 0 : 1;
    else {
      const r = s.getBoundingClientRect(), span = r.height - vh;
      p = span > 1 ? C(-r.top / span) : C((vh - r.top) / (vh + r.height));
    }
    if (P[s.id] !== p) { P[s.id] = p; s.style.setProperty('--p', p.toFixed(4)); }
  }
  hero.style.setProperty('--n', SS(0.12, 0.6, P.h3).toFixed(3));
  hero.classList.toggle('past', P.h3 > 0.2);
}

/* ---------- corridor: photos at depth, the camera walks past them ---------- */
const cfs = $$('#corw .cf');
const GAP = 1150;
function corridor(p) {
  if (RM) return;
  const W = innerWidth, mob = W < 760, total = cfs.length * GAP + 600, off = p * total;
  cfs.forEach((el, i) => {
    const side = i % 2 ? 1 : -1;
    const z = -(i + 1) * GAP + off + 300;
    const x = side * (mob ? W * 0.13 : Math.min(W * 0.23, 360));
    const ry = -side * (mob ? 12 : 22);
    const o = (mob ? C((z + 1150) / 700) : C((z + 4300) / 1500)) * C((820 - z) / 520);
    el.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${ry}deg)`;
    el.style.opacity = o.toFixed(3);
    el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
  });
}

/* ---------- gallery ring: scroll to spin, drag to turn ---------- */
const ring = $('#gal'), ringWrap = $('.ring-wrap'), rb = ring ? [...ring.querySelectorAll('button')] : [];
let drag = 0, vel = 0;
function spin(p) {
  if (RM || !rb.length) return;
  const N = rb.length, w = rb[0].offsetWidth || 250;
  const R = Math.round((w / (2 * Math.tan(Math.PI / N))) * 1.3);
  const base = -p * 290 + drag;
  rb.forEach((b, k) => {
    const a = k * (360 / N) + base, c = Math.cos((a * Math.PI) / 180);
    b.style.transform = `rotateY(${a.toFixed(2)}deg) translateZ(${R}px)`;
    b.style.opacity = (0.22 + 0.78 * C((c + 0.35) / 1.35)).toFixed(3);
    b.style.zIndex = String(Math.round(c * 100) + 100);
  });
  ring.style.transform = `translateZ(${-R}px)`;
}
if (ringWrap && !RM) {
  let down = false, lastX = 0, moved = 0;
  ringWrap.addEventListener('pointerdown', (e) => { down = true; lastX = e.clientX; moved = 0; vel = 0; ringWrap.classList.add('grab'); });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx);
    drag += dx * 0.28; vel = dx * 0.28; schedule();
  });
  addEventListener('pointerup', () => {
    if (!down) return; down = false; ringWrap.classList.remove('grab');
    const coast = () => { if (Math.abs(vel) < 0.05) return; drag += vel; vel *= 0.93; spin(P.gallery || 0); requestAnimationFrame(coast); };
    requestAnimationFrame(coast);
  });
  // a drag is not a click: stop it from opening the photo viewer
  ring.addEventListener('click', (e) => { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } }, true);
}

/* ---------- room cards tilt toward the pointer ---------- */
const deck = $('.deck');
if (deck && !RM && matchMedia('(hover: hover)').matches) {
  deck.addEventListener('pointermove', (e) => {
    const r = deck.getBoundingClientRect();
    deck.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    deck.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  });
  deck.addEventListener('pointerleave', () => { deck.style.setProperty('--mx', 0); deck.style.setProperty('--my', 0); });
}

/* ---------- frame scheduling ---------- */
let queued = false;
function frame() { queued = false; measure(); corridor(P.inside || 0); spin(P.gallery || 0); }
function schedule() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', () => { schedule(); towers && towers.resize(); });
frame();

/* ---------- the WebGL towers ---------- */
const canvas = $('#towers');
let towers = null, heroVisible = true, mx = 0, my = 0, smx = 0, smy = 0;
function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
function fallback() { const f = $('.h3-fallback'); if (f && f.dataset.src) f.src = f.dataset.src; root.classList.add('no3d'); }

if (!webglOK()) fallback();
else {
  import('./towers.js?v=20261210b')
    .then(({ createTowers }) => {
      towers = createTowers(canvas);
      canvas.classList.add('on');
      if (RM) { towers.update(0, 0); return; }
      new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; if (heroVisible) loop(); }).observe(hero);
      addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth) * 2 - 1; my = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });
      document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });
      loop();
    })
    .catch((err) => { console.warn('3D towers unavailable, showing the photo instead.', err); fallback(); });
}
let looping = false;
function loop() {
  if (looping) return; looping = true;
  const tick = (now) => {
    if (!heroVisible || document.hidden) { looping = false; return; }
    smx += (mx - smx) * 0.05; smy += (my - smy) * 0.05;
    towers.update(P.h3 || 0, now / 1000, smx, smy);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
