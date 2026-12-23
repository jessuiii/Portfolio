{
const root = document.documentElement;
const $ = (id) => document.getElementById(id);
const name = $('name'), letters = [...name.children], ask = $('ask');
const radios = [...document.querySelectorAll('#dial input')];
const TIMES = {
  10: { hash: '#10-seconds', color: '#FFC629', over: 'Got 20 more?' },
  30: { hash: '#30-seconds', color: '#FF9FBC', over: 'Stay for a minute?' },
  60: { hash: '#1-minute', color: '#8CC4FF', over: 'Thanks for staying.' },
};

/* Stretch the name until it fills its box: height sets the size, width sets the stretch. */
let base = 100;
const stretch = (list) => letters.forEach((l, i) => { l.style.fontStretch = `${list[i]}%`; });
const wide = () => letters.reduce((sum, l) => sum + l.getBoundingClientRect().width, 0);
const fit = () => {
  letters.forEach((l) => { l.style.transition = 'none'; });
  const { width, height } = name.getBoundingClientRect();
  const at = (w) => { stretch(letters.map(() => w)); return wide(); };
  let size = height / .74;
  name.style.fontSize = `${size}px`;
  const thin = at(50);
  if (thin > width) { size *= width / thin; name.style.fontSize = `${size}px`; base = 50; at(50); }
  else {
    let lo = 50, hi = 150;
    for (let i = 0; i < 9; i++) { const mid = (lo + hi) / 2; if (at(mid) > width) hi = mid; else lo = mid; }
    base = lo;
    at(base);
  }
  $('stage').style.setProperty('--nh', `${size * .74}px`);
  name.offsetWidth;
  letters.forEach((l) => { l.style.transition = ''; });
};

/* The letter you touch takes room from its neighbours. */
const squeeze = (e) => {
  const hit = letters.findIndex((l) => { const r = l.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right; });
  if (hit < 0) return;
  const give = Math.min(150 - base, (base - 50) * 3, 60);
  stretch(letters.map((_, i) => (i === hit ? base + give : base - give / 3)));
};
name.addEventListener('pointermove', squeeze);
name.addEventListener('pointerdown', squeeze);
name.addEventListener('pointerleave', () => stretch(letters.map(() => base)));

/* The clock is only a hint. Nothing moves until the reader says so. */
let clock;
const start = (t) => {
  clearTimeout(clock);
  ask.textContent = 'How long have you got?';
  root.style.setProperty('--secs', `${t}s`);
  clock = setTimeout(() => { ask.textContent = TIMES[t].over; }, t * 1000);
};
const apply = (t) => {
  root.dataset.time = t;
  radios.forEach((r) => { r.checked = r.value === t; });
  document.querySelector('meta[name=theme-color]').content = TIMES[t].color;
  scrollTo(0, 0);
  fit();
};
const choose = (t) => {
  if (root.dataset.time === t) return;
  history.replaceState(null, '', TIMES[t].hash);
  start(t);
  if (document.startViewTransition) document.startViewTransition(() => apply(t));
  else apply(t);
};
radios.forEach((r) => r.addEventListener('change', () => choose(r.value)));
$('dial').addEventListener('submit', (e) => e.preventDefault());

/* Scrolling past the end of a short version is asking for the longer one. */
let pull = 0, last = 0;
const next = () => ({ 10: '30', 30: '60' })[root.dataset.time];
const atEnd = () => scrollY + innerHeight >= root.scrollHeight - 2;
addEventListener('wheel', (e) => {
  const now = performance.now();
  if (now - last > 260) pull = atEnd() ? 0 : -1; // a new gesture only counts if it starts at the end
  last = now;
  if (pull < 0 || e.deltaY <= 0 || e.ctrlKey || !next()) return;
  pull += e.deltaY;
  if (pull > 90) { pull = -1; choose(next()); }
}, { passive: true });
let y0 = null;
addEventListener('touchstart', (e) => { y0 = atEnd() && e.touches.length === 1 ? e.touches[0].clientY : null; }, { passive: true });
addEventListener('touchend', (e) => {
  if (y0 !== null && y0 - e.changedTouches[0].clientY > 70 && next()) choose(next());
  y0 = null;
}, { passive: true });

$('copy').addEventListener('click', async (e) => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('jesujoelgeorge@gmail.com'); b.textContent = 'Copied'; }
  catch { b.textContent = 'Select it above'; }
  setTimeout(() => { b.textContent = 'Copy address'; }, 1800);
});

const t0 = root.dataset.time;
apply(t0);
start(t0);
/* Opening move: the letters arrive thin and push out to the edges, one after another. */
document.fonts.load('900 40px Anybody').then(() => {
  fit();
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const full = base;
  letters.forEach((l) => { l.style.transition = 'none'; });
  stretch(letters.map(() => 50));
  name.offsetWidth;
  letters.forEach((l, i) => {
    l.style.transition = `font-stretch .9s cubic-bezier(.3,1.35,.4,1) ${.15 + i * .11}s`;
  });
  stretch(letters.map(() => full));
  setTimeout(() => letters.forEach((l) => { l.style.transition = ''; }), 1500);
});
new ResizeObserver(fit).observe($('stage'));
}
