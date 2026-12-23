{
const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)');

/* top bar gets a ground once it leaves the first sky */
const top_ = document.querySelector('.top');
const onScroll = () => top_.classList.toggle('solid', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---- the lab ---- */
const DB = 'beacon-tour-bookings';
const desk = $('desk'), out = $('out'), cmd = $('cmd'), status = $('status'), done = $('done');
const steps = [...$('steps').children];
const CMDS = {
  standby: `aws rds modify-db-instance --db-instance-identifier ${DB} --multi-az --apply-immediately`,
  lock: `aws rds modify-db-instance --db-instance-identifier ${DB} --deletion-protection --apply-immediately`,
};
const SAYS = {
  cut: 'It all looks fine from here. That’s what worries me.',
  standby: 'Two buildings rarely lose power on the same day.',
  lock: 'Now it can lose a building. Can it survive a tired person?',
  again: 'Go on. This is the good part.',
};
let lab, typing = 0;

const print = (text, cls) => {
  const line = document.createElement('div');
  line.textContent = text;
  if (cls) line.className = cls;
  out.append(line);
  out.scrollTop = out.scrollHeight;
};

const draw = () => {
  desk.dataset.power = lab.power ? 'on' : 'off';
  desk.dataset.standby = lab.standby ? 'on' : 'off';
  desk.dataset.lock = lab.lock ? 'on' : 'off';
  const open = lab.power || lab.standby;
  status.classList.toggle('bad', !open);
  status.lastElementChild.textContent = lab.power ? 'Bookings are open'
    : lab.standby ? 'Moved to us-east-1b. Bookings are open' : 'Bookings are down';
  const now = steps.find((s) => !lab.did[s.dataset.s]);
  for (const s of steps) {
    s.classList.toggle('ok', !!lab.did[s.dataset.s]);
    s.classList.toggle('now', s === now);
  }
  const n = steps.filter((s) => lab.did[s.dataset.s]).length;
  $('count').textContent = `${n} of 4 steps done`;
  done.hidden = !!now;
  $('says').textContent = !now ? 'Three stars. The lamp stayed on this time.'
    : !open ? 'No power, no database, no tours. One copy was never enough.'
    : SAYS[now.dataset.s];
};

const reset = () => {
  typing++;
  lab = { power: true, standby: false, lock: false, did: {} };
  out.textContent = '';
  cmd.value = '';
  print('Try these commands to get started:\nhelp  or  aws rds describe-db-instances', 'n');
  draw();
};

const describe = () => JSON.stringify({
  DBInstanceIdentifier: DB,
  DBInstanceStatus: lab.power || lab.standby ? 'available' : 'unreachable',
  AvailabilityZone: lab.power ? 'us-east-1a' : lab.standby ? 'us-east-1b' : 'us-east-1a',
  MultiAZ: lab.standby,
  DeletionProtection: lab.lock,
}, null, 2);

/* the button that was pressed goes away with its step, so hand focus on */
const toNext = () => (steps.find((s) => s.classList.contains('now'))?.querySelector('button') || done).focus({ preventScroll: true });

const cutPower = () => {
  lab.power = false;
  if (lab.standby) {
    print('us-east-1a lost power. The standby in us-east-1b took over.', 'n');
    lab.did.cut = true;
    if (lab.lock) lab.did.again = true;
  } else {
    print('us-east-1a lost power. There is no other copy of the database.', 'e');
    lab.did.cut = true;
  }
  draw();
  toNext();
};

const run = (raw) => {
  const text = raw.trim().replace(/\s+/g, ' ');
  if (!text) return;
  print(text, 'c');
  const has = (flag) => text.split(' ').includes(flag);
  const id = (text.match(/--db-instance-identifier[ =](\S+)/) || [])[1];
  const missing = () => {
    if (!id) { print('aws: error: the following arguments are required: --db-instance-identifier', 'e'); return true; }
    if (id !== DB) { print(`An error occurred (DBInstanceNotFound): DBInstance ${id} not found.`, 'e'); return true; }
    return false;
  };
  if (text === 'clear') { out.textContent = ''; return; }
  if (text === 'help' || text === 'aws help') {
    print('This small copy knows:\naws rds describe-db-instances\naws rds modify-db-instance\naws rds delete-db-instance\nclear', 'n');
  } else if (text.startsWith('aws rds describe-db-instances')) {
    print(describe());
  } else if (text.startsWith('aws rds delete-db-instance')) {
    if (missing()) return;
    if (lab.lock) print('An error occurred (InvalidParameterCombination): Cannot delete protected DB Instance, please disable deletion protection and try again.', 'e');
    else print('That would have deleted every booking. I stopped it this once. Deletion protection stops it every time.', 'e');
  } else if (text.startsWith('aws rds modify-db-instance')) {
    if (missing()) return;
    const flags = ['--multi-az', '--no-multi-az', '--deletion-protection', '--no-deletion-protection'];
    if (!flags.some(has)) { print('Nothing to change. Try --multi-az or --deletion-protection.', 'e'); return; }
    if (!has('--apply-immediately') && (has('--multi-az') || has('--no-multi-az'))) {
      print('Accepted, but it waits for the maintenance window. Add --apply-immediately to do it now.', 'n');
      return;
    }
    if (!lab.power) { lab.power = true; print('Power is back in us-east-1a.', 'n'); }
    if (has('--multi-az')) { lab.standby = true; lab.did.standby = true; }
    if (has('--no-multi-az')) { lab.standby = false; delete lab.did.standby; delete lab.did.again; }
    if (has('--deletion-protection')) { lab.lock = true; lab.did.lock = true; }
    if (has('--no-deletion-protection')) { lab.lock = false; delete lab.did.lock; delete lab.did.again; }
    print(describe());
    draw();
  } else {
    print(`${text.split(' ')[0]}: not in this small copy. Type help to see what is.`, 'e');
  }
};

const typeOut = (text) => {
  const mine = ++typing;
  if (calm.matches) { run(text); toNext(); return; }
  let i = 0;
  const tick = () => {
    if (mine !== typing) return;
    i += 3;
    cmd.value = text.slice(0, i);
    cmd.scrollLeft = cmd.scrollWidth;
    if (i < text.length) setTimeout(tick, 14);
    else setTimeout(() => { if (mine === typing) { cmd.value = ''; run(text); toNext(); } }, 260);
  };
  tick();
};

$('cli').addEventListener('submit', (e) => {
  e.preventDefault();
  typing++;
  run(cmd.value);
  cmd.value = '';
});
desk.addEventListener('click', (e) => {
  const act = e.target.closest('[data-act]')?.dataset.act;
  if (act === 'power') cutPower();
  if (act === 'reset') { reset(); steps[0].querySelector('button').focus({ preventScroll: true }); }
  if (CMDS[act]) typeOut(CMDS[act]);
});
reset();

/* ---- five fingers, five levels ---- */
const fingers = [...document.querySelectorAll('#lhand .finger')];
const rungs = [...document.querySelectorAll('#rungs button')];
const level = (n) => {
  fingers.forEach((f, i) => { f.classList.toggle('on', i < n); f.classList.toggle('hot', i === n); });
  rungs.forEach((r, i) => r.setAttribute('aria-pressed', i === n));
};
rungs.forEach((r, i) => {
  r.addEventListener('click', () => level(i));
  r.addEventListener('focus', () => level(i));
  r.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') level(i); });
});
level(0);

/* ---- screens ---- */
const tabs = [...document.querySelectorAll('[role=tab]')];
const show = (tab) => {
  const { img, sky, alt, cap } = tab.dataset, pic = $('shot-img');
  tabs.forEach((t) => { t.setAttribute('aria-selected', t === tab); t.tabIndex = t === tab ? 0 : -1; });
  pic.srcset = `assets/screens/${img}-s.webp 960w, assets/screens/${img}.webp 1920w`;
  pic.src = `assets/screens/${img}.webp`;
  pic.alt = alt;
  $('shot-cap').textContent = cap;
  $('shot').setAttribute('aria-labelledby', tab.id);
  $('product').dataset.sky = sky;
};
tabs.forEach((t, i) => {
  t.addEventListener('click', () => show(t));
  t.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = tabs[(i + step + tabs.length) % tabs.length];
    show(next);
    next.focus();
  });
});

/* ---- email ---- */
$('copy').addEventListener('click', async (e) => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('jesujoelgeorge@gmail.com'); b.textContent = 'Copied'; }
  catch { b.textContent = 'Select it above'; }
  setTimeout(() => { b.textContent = 'Copy address'; }, 1800);
});
}
