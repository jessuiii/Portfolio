/* jesu.devs
   The sky over Bangalore (here) or Kochi (home), drawn from live weather.
   Time of day comes from real sunrise and sunset; the weather from Open-Meteo.
   The whole page takes its palette from whatever the sky is doing. */
(() => {
"use strict";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);
const root = document.documentElement;
const hero = $("#hero");
const FONTS = {
  funnel: ["Funnel+Display:wght@400..800", '"Funnel Display"'],
  familjen: ["Familjen+Grotesk:wght@400..700", '"Familjen Grotesk"'],
  system: [null, "-apple-system"],
};
if (FONTS[params.get("font")]) {
  const [fam, name] = FONTS[params.get("font")];
  if (fam) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = `https://fonts.googleapis.com/css2?family=${fam}&display=swap`; document.head.appendChild(l); }
  root.style.setProperty("--font", `${name}, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif`);
}

/* ================= places and live data ================= */
const PLACES = {
  here: { name: "Bangalore", lat: 12.97, lon: 77.59, scene: "city" },
  home: { name: "Kochi", lat: 9.93, lon: 76.27, scene: "palms" },
};
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const ist = (s) => new Date(s + ":00+05:30");
function fallback(code) {
  const d = today();
  return { code, temp: null, sunrise: ist(d + "T06:20"), sunset: ist(d + "T18:10"), nextSunrise: ist(d + "T06:20"), rain: null, aqi: null, wave: null, live: false };
}
const data = { here: fallback(3), home: fallback(63) };
let current = params.get("city") === "home" ? "home" : "here";
let forced = null;            // "summon lightning" turns the current sky into a storm

async function getJSON(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
async function loadLive() {
  const lat = `${PLACES.here.lat},${PLACES.home.lat}`, lon = `${PLACES.here.lon},${PLACES.home.lon}`;
  const tz = "timezone=Asia%2FKolkata";
  const jobs = [
    getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&daily=sunrise,sunset,precipitation_sum&forecast_days=2&${tz}`)
      .then((arr) => ["here", "home"].forEach((k, i) => {
        const j = arr[i];
        Object.assign(data[k], {
          code: j.current.weather_code, temp: Math.round(j.current.temperature_2m),
          sunrise: ist(j.daily.sunrise[0]), sunset: ist(j.daily.sunset[0]), nextSunrise: ist(j.daily.sunrise[1]),
          rain: j.daily.precipitation_sum[0], live: true,
        });
      })),
    getJSON(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi&${tz}`)
      .then((arr) => { data.here.aqi = arr[0].current.us_aqi; data.home.aqi = arr[1].current.us_aqi; }),
    getJSON(`https://marine-api.open-meteo.com/v1/marine?latitude=9.97&longitude=76.15&current=wave_height&${tz}`)
      .then((j) => { data.home.wave = j.current.wave_height; }),
  ];
  await Promise.allSettled(jobs);
  render();
}

/* ================= reading the sky ================= */
function modeOf(code) {
  if (code >= 95) return "storm";
  if (code >= 80) return code >= 81 ? "rain" : "drizzle";
  if (code >= 61) return "rain";
  if (code >= 51) return "drizzle";
  if (code >= 45) return "fog";
  if (code >= 2) return "cloudy";
  return "clear";
}
const LABEL = { clear: "clear skies", cloudy: "cloudy", fog: "foggy", drizzle: "drizzling", rain: "raining", storm: "a thunderstorm" };
function phaseOf(d, now = new Date()) {
  const m = 60e3;
  if (now >= d.sunrise - 30 * m && now < +d.sunrise + 40 * m) return "dawn";
  if (now >= d.sunset - 40 * m && now < +d.sunset + 30 * m) return "dusk";
  if (now > d.sunrise && now < d.sunset) return "day";
  return "night";
}
function skyOf(k) {
  const d = data[k];
  let mode = modeOf(d.code), phase = phaseOf(d);
  if (params.get("weather")) mode = params.get("weather");
  if (params.get("time")) phase = params.get("time");
  if (forced && forced.city === k) mode = "storm";
  return { mode, phase };
}

/* ================= palettes: the sky sets the mood of the whole page ================= */
const P = (sky, sil, page, hero = "light", extras = {}) => ({ sky, sil, page, hero, ...extras });
const DARK = (bg, acc, ink = "#e8edf4", dim = "#8792a3") => ({ bg, ink, dim, faint: "#4a5566", line: "rgba(232,237,244,.1)", card: "rgba(255,255,255,.035)", acc });
function paletteOf({ mode, phase }) {
  const wet = mode === "rain" || mode === "drizzle" || mode === "storm";
  if (phase === "night") {
    if (mode === "clear") return P(["#04071a", "#0a1433", "#18234a"], "#03050a", DARK("#060a18", "#a9c4ff"), "light", { stars: 1, moon: 1 });
    if (mode === "cloudy" || mode === "fog") return P(["#080b12", "#10161f", "#1b2330"], "#04060a", DARK("#080b11", "#b3c2d6"), "light", { stars: .25, moon: .5 });
    return P(["#05070b", "#0b1019", "#141b26"], "#020305", DARK("#05070b", "#8fc3ff"));
  }
  if (phase === "dawn" || phase === "dusk") {
    const warm = phase === "dawn" ? "#ffb070" : "#ff8a5c";
    if (wet) return P(["#221c2b", "#4b3e4b", "#7e6560"], "#0e0a10", DARK("#140f17", warm, "#f3e9e4", "#a8949a"));
    return P(["#251b45", phase === "dawn" ? "#a95b82" : "#9c4a6e", phase === "dawn" ? "#f7b26a" : "#f08a55"], "#120a15", DARK("#150d1a", warm, "#f6ece6", "#b49aa4"), "light", { sun: phase, stars: phase === "dusk" ? .3 : .15 });
  }
  // day
  if (mode === "clear") return P(["#2f78cf", "#76addf", "#cfe4f5"], "#1e2b38", { bg: "#eef4fa", ink: "#0d1824", dim: "#53616f", faint: "#9aa8b6", line: "rgba(13,24,36,.12)", card: "rgba(255,255,255,.65)", acc: "#1f63c4" }, "dark", { sun: "day" });
  if (mode === "cloudy" || mode === "fog") return P(["#7f8c9a", "#a7b1bc", "#ccd3da"], "#343d47", { bg: "#e8eaed", ink: "#161a20", dim: "#59616c", faint: "#9aa1aa", line: "rgba(22,26,32,.12)", card: "rgba(255,255,255,.55)", acc: "#3f5a78" }, "dark", { sunGlow: 1 });
  if (mode === "storm") return P(["#20272f", "#323b45", "#48525d"], "#0b0f13", DARK("#11161b", "#c9d8ff", "#e7ecf1", "#8e98a3"));
  return P(["#44515e", "#61707d", "#86939e"], "#141b21", DARK("#1a2128", "#94d2e8", "#e7ecf0", "#93a0ab"));
}
const RAIN = { clear: 0, cloudy: 0, fog: 0, drizzle: .28, rain: .65, storm: 1 };

function applyPalette(pal) {
  for (const [k, v] of Object.entries(pal.page)) root.style.setProperty("--" + k, v);
  const heroInk = pal.hero === "dark" ? "#0d1824" : "#eef2f7";
  root.style.setProperty("--hero-ink", heroInk);
  root.style.setProperty("--hero-bg", pal.hero === "dark" ? "#eef4fa" : "#05070b");
  hero.dataset.theme = pal.hero;
  document.querySelector('meta[name="theme-color"]').setAttribute("content", pal.page.bg);
}

/* ================= words ================= */
const t12 = (d) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const clock = $("#clock");
const tickClock = () => (clock.textContent = t12(new Date()));
function traffic() {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const h = now.getHours() + now.getMinutes() / 60, wk = now.getDay() % 6 !== 0;
  if (h >= 23 || h < 5.5) return ["Empty, for once", "the only quiet hour"];
  if (wk && h >= 8 && h < 11) return ["Morning rush", "bring a podcast"];
  if (wk && h >= 17 && h < 21) return ["Bumper to bumper", "evening rush hour"];
  if (!wk && h >= 12 && h < 21) return ["Busy, but moving", "weekend traffic"];
  return ["Moving, mostly", "by Silk Board standards"];
}
function aqiWord(a) { return a <= 50 ? "good" : a <= 100 ? "moderate" : a <= 150 ? "poor for some" : a <= 200 ? "unhealthy" : "very unhealthy"; }
function sunNext(d) {
  const now = new Date();
  if (now < d.sunrise) return ["Sunrise", t12(d.sunrise)];
  if (now < d.sunset) return ["Sunset", t12(d.sunset)];
  return ["Sunrise", t12(d.nextSunrise) + " tomorrow"];
}
const set = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
function words() {
  const PH = { night: "night", dawn: "sunrise", dusk: "sunset", day: "daytime" };
  for (const k of ["here", "home"]) {
    const d = data[k], s = skyOf(k), p = k === "here" ? "b" : "k";
    set(`${p}-sky`, `${d.temp != null ? d.temp + "° · " : ""}${LABEL[s.mode]}<small>${PH[s.phase]}${d.live ? "" : " · estimated"}</small>`);
    const [sl, st] = sunNext(d); set(`${p}-sun`, `${st}<small>${sl.toLowerCase()}</small>`);
  }
  set("b-aqi", data.here.aqi != null ? `${data.here.aqi} · ${aqiWord(data.here.aqi)}<small>US AQI, live</small>` : `—<small>no reading right now</small>`);
  const [tr, why] = traffic(); set("b-traffic", `${tr}<small>${why} · estimated from the clock</small>`);
  set("k-rain", data.home.rain != null ? `${data.home.rain.toFixed(1)} mm<small>today's total, forecast included</small>` : `—<small>no reading right now</small>`);
  set("k-wave", data.home.wave != null ? `${data.home.wave.toFixed(1)} m<small>Arabian Sea, live</small>` : `—<small>no reading right now</small>`);

  const d = data[current], s = skyOf(current), name = PLACES[current].name;
  const temp = d.temp != null ? `${d.temp}° and ` : "";
  const other = current === "here" ? "home" : "here", os = skyOf(other), od = data[other];
  let line = forced && forced.city === current ? `you summoned a storm over ${name}` : `${temp}${LABEL[s.mode]} in ${name} right now`;
  line += ` · ${PLACES[other].name}: ${od.temp != null ? od.temp + "°, " : ""}${LABEL[os.mode]}`;
  set("skyLine", line);
  set("footSky", `sky: ${name}, ${LABEL[s.mode]}`);
  document.querySelectorAll(".place").forEach((el) => el.classList.toggle("on", el.dataset.place === current));
}

/* ================= the scene ================= */
const sky = $("#sky"), sx = sky.getContext("2d");
const rain = $("#rain"), rx = rain.getContext("2d");
const flashEl = $("#flash"), fogEl = $("#fog");
let W = 0, H = 0;
const DPR = Math.min(devicePixelRatio || 1, 2);

function seeded(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let palms = [], towers = [], trees = [], stars = [], clouds = [], flies = [];
function build() {
  let r = seeded(11);
  palms = [];
  const n = Math.max(4, Math.round(W / 240));
  for (let i = 0; i < n; i++) {
    const x = (i + .3 + r() * .5) / n * W;
    palms.push({ x, h: H * (.42 + r() * .28) * (i % 3 === 1 ? .8 : 1), lean: (r() - .5) * .5 + (x < W / 2 ? -.08 : .08), ph: r() * 6.28, fronds: 11 + (r() * 4 | 0), far: i % 3 === 1 });
  }
  r = seeded(5);
  towers = [];
  for (let x = -20; x < W + 40;) {
    const w = 34 + r() * 70, tall = r() < .12;
    const side = Math.min(1, Math.max(0, (x / W - .1) * 1.6)) * .7 + .3;   // keep the left low, behind the words
    const h = H * (tall && x > W * .45 ? .42 + r() * .16 : .1 + r() * .18) * (tall && x > W * .45 ? 1 : side);
    const t = { x, w, h, far: r() < .45, spire: tall && r() < .7, win: [] };
    const cols = Math.max(2, Math.floor(w / 11)), rows = Math.floor(h / 13);
    for (let cy = 0; cy < rows; cy++) for (let cx = 0; cx < cols; cx++) if (r() < .9) t.win.push([cx, cy, r(), r()]);
    t.cols = cols; towers.push(t);
    x += w + (r() < .3 ? 6 + r() * 30 : -1);
  }
  towers.sort((a, b) => b.far - a.far);
  trees = Array.from({ length: Math.ceil(W / 120) }, (_, i) => ({ x: i * 120 + r() * 80, r: 30 + r() * 34 }));
  r = seeded(9);
  stars = Array.from({ length: 170 }, () => ({ x: r() * W, y: r() * H * .62, s: r() * 1.2 + .2, p: r() * 6.28 }));
  clouds = Array.from({ length: 16 }, () => ({ x: r() * W, y: r() * H * .42, r: (.16 + r() * .24) * Math.max(W, 700), v: .4 + r() }));
  flies = Array.from({ length: 24 }, () => ({ x: r() * W, y: H * (.62 + r() * .33), p: r() * 6.28, s: .3 + r() * .5 }));
}

/* color helpers */
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mixC = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`; };
const toHex = (rgb) => "#" + rgb.match(/\d+/g).map((n) => (+n).toString(16).padStart(2, "0")).join("");

/* scene state, eased between cities */
let mix = current === "home" ? 1 : 0;          // 0 = Bangalore skyline, 1 = Kochi palms
let fromPal = null, toPal = null, palT = 1, rainLevel = 0, flash = 0, bolt = null, nextBolt = 2000;
let palNow = null;

function render() {
  const s = skyOf(current);
  const pal = paletteOf(s);
  fromPal = palNow || pal; toPal = pal; palT = palNow ? 0 : 1;
  applyPalette(pal);
  fogEl.style.opacity = s.mode === "fog" ? 1 : (s.mode === "rain" || s.mode === "drizzle") && s.phase === "day" ? .25 : 0;
  words();
  if (sound.on) sound.level();
}
function lerpPal(a, b, t) {
  return {
    sky: a.sky.map((c, i) => toHex(mixC(c, b.sky[i], t))),
    sil: toHex(mixC(a.sil, b.sil, t)),
    stars: (a.stars || 0) * (1 - t) + (b.stars || 0) * t,
    moon: (a.moon || 0) * (1 - t) + (b.moon || 0) * t,
    sunGlow: (a.sunGlow || 0) * (1 - t) + (b.sunGlow || 0) * t,
    sun: t < .5 ? a.sun : b.sun, sunA: t < .5 ? 1 - t * 2 : (t - .5) * 2,
    hero: b.hero,
  };
}

function drawPalm(p, t, wind, col) {
  const sway = Math.sin(t * .0006 + p.ph) * (4 + wind * 22);
  const base = H + 8, topX = p.x + p.lean * p.h + sway, topY = H - p.h;
  const c1x = p.x + p.lean * p.h * .05, c1y = H - p.h * .45, c2x = p.x + p.lean * p.h * .75, c2y = H - p.h * .8;
  sx.fillStyle = col; sx.strokeStyle = col;
  const w0 = p.far ? 7 : 11, w1 = p.far ? 3 : 4.5;
  sx.beginPath();
  sx.moveTo(p.x - w0, base);
  sx.bezierCurveTo(c1x - w0 * .8, c1y, c2x - w1, c2y, topX - w1, topY);
  sx.lineTo(topX + w1, topY);
  sx.bezierCurveTo(c2x + w1, c2y, c1x + w0 * .8, c1y, p.x + w0, base);
  sx.fill();
  for (let f = 0; f < p.fronds; f++) {
    const a = Math.PI * (-.08 + 1.16 * f / (p.fronds - 1)), up = Math.sin(a), out = Math.cos(a);
    const gust = wind * .5 + Math.sin(t * .0013 + f * 1.7 + p.ph) * (.04 + wind * .12);
    const len = Math.min(p.h * .34, W * .2 + 40) * (1 - Math.abs(up) * .3) * (p.far ? .9 : 1);
    const cx = topX + (out + gust) * len * .55, cy = topY - (up * .6 + .12) * len;
    const ex = topX + (out + gust * 1.4) * len, ey = topY + (.5 - up * .25) * len;
    sx.lineWidth = p.far ? 1.6 : 2.4;
    sx.beginPath(); sx.moveTo(topX, topY); sx.quadraticCurveTo(cx, cy, ex, ey); sx.stroke();
    sx.lineWidth = p.far ? .9 : 1.25; sx.beginPath();
    for (let k = 2; k < 22; k++) {
      const u = k / 22, iu = 1 - u;
      const px = iu * iu * topX + 2 * iu * u * cx + u * u * ex, py = iu * iu * topY + 2 * iu * u * cy + u * u * ey;
      const tx = 2 * iu * (cx - topX) + 2 * u * (ex - cx), ty = 2 * iu * (cy - topY) + 2 * u * (ey - cy);
      const L = Math.hypot(tx, ty) || 1, ux = tx / L, uy = ty / L;
      const ll = len * .23 * Math.pow(Math.sin(u * Math.PI), .6) + 3;
      for (const side of [-1, 1]) {
        let dx = -uy * side * .45 + ux * .35, dy = ux * side * .45 + uy * .35 + .85;
        const m = Math.hypot(dx, dy); dx /= m; dy /= m;
        sx.moveTo(px, py); sx.lineTo(px + dx * ll, py + dy * ll);
      }
    }
    sx.stroke();
  }
  if (!p.far) for (let k = 0; k < 4; k++) { sx.beginPath(); sx.arc(topX - 7 + k * 4.5, topY + 7 + (k % 2) * 4, 4.2, 0, 7); sx.fill(); }
}

function drawCity(t, col, lights) {
  for (const b of towers) {
    const top = H - b.h;
    sx.fillStyle = b.far ? mixC(col, "#56606c", .28) : col;
    sx.fillRect(b.x, top, b.w, b.h + 2);
    if (b.spire) { sx.fillRect(b.x + b.w / 2 - 1.5, top - 40, 3, 40); if (lights > .2) { sx.fillStyle = `rgba(255,70,60,${.5 + .5 * Math.sin(t * .004)})`; sx.fillRect(b.x + b.w / 2 - 2, top - 44, 4, 4); } }
    if (lights > 0) {
      for (const [cx, cy, on, tone] of b.win) {
        if (on > .42) continue;
        const flick = on < .015 ? (Math.sin(t * .002 + tone * 40) > 0 ? 1 : .3) : 1;
        sx.fillStyle = tone < .7 ? `rgba(255,210,130,${.75 * lights * flick})` : `rgba(190,215,255,${.6 * lights * flick})`;
        sx.fillRect(b.x + 5 + cx * 11, top + 8 + cy * 13, 5, 7);
      }
    } else {
      sx.fillStyle = "rgba(255,255,255,.07)";
      for (const [cx, cy, on] of b.win) if (on < .5) sx.fillRect(b.x + 5 + cx * 11, top + 8 + cy * 13, 5, 7);
    }
  }
  // Bangalore's rain trees along the road
  sx.fillStyle = col;
  for (const tr of trees) {
    sx.beginPath();
    sx.ellipse(tr.x, H - tr.r * .9, tr.r * 1.35, tr.r * .8, 0, 0, 7);
    sx.ellipse(tr.x - tr.r * .7, H - tr.r * .55, tr.r * .8, tr.r * .55, 0, 0, 7);
    sx.ellipse(tr.x + tr.r * .8, H - tr.r * .6, tr.r * .85, tr.r * .55, 0, 0, 7);
    sx.fill();
  }
  sx.fillRect(0, H - 14, W, 14);
}

function makeBolt(x0) {
  const segs = [], branch = [];
  let x = x0, y = -10;
  const end = H * (.45 + Math.random() * .3);
  while (y < end) {
    const nx = x + (Math.random() - .5) * 46, ny = y + 14 + Math.random() * 22;
    segs.push([x, y, nx, ny]);
    if (Math.random() < .12) { let bx = nx, by = ny; const d = Math.random() < .5 ? -1 : 1; for (let k = 0; k < 6 + Math.random() * 8; k++) { const ex = bx + d * (6 + Math.random() * 18), ey = by + 10 + Math.random() * 16; branch.push([bx, by, ex, ey]); bx = ex; by = ey; } }
    x = nx; y = ny;
  }
  return { segs, branch, life: 1 };
}
function strike() {
  const x = W * (.15 + Math.random() * .7);
  bolt = makeBolt(x);
  flashEl.style.setProperty("--fx", (x / W * 100) + "%");
  [[0, .9], [70, .15], [130, .75], [260, .05], [330, .45], [600, 0]].forEach(([ms, v]) => setTimeout(() => {
    flash = v; flashEl.style.opacity = v; hero.classList.toggle("lit", v > .3);
  }, ms));
  sound.thunder(.4 + Math.random() * 1.6);
}

let drops = [], splashes = [];
const newDrop = (any) => { const z = Math.random(); return { x: Math.random() * (W + 200) - 100, y: any ? Math.random() * H : -20 - Math.random() * 80, z, v: 900 + z * 1100, l: 10 + z * 26 }; };

let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  const s = skyOf(current);
  palT = Math.min(1, palT + dt / 1.2);
  palNow = lerpPal(fromPal, toPal, palT);
  const pal = palNow;
  mix += ((current === "home" ? 1 : 0) - mix) * Math.min(1, dt * 2.5);
  rainLevel += (RAIN[s.mode] - rainLevel) * Math.min(1, dt * .9);
  const wind = .18 * rainLevel, t = now;

  // sky
  const g = sx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, pal.sky[0]); g.addColorStop(.55, pal.sky[1]); g.addColorStop(1, pal.sky[2]);
  sx.fillStyle = g; sx.fillRect(0, 0, W, H);

  if (pal.stars > .01) {
    sx.fillStyle = "#e4ecff";
    for (const st of stars) { sx.globalAlpha = pal.stars * (.3 + .7 * Math.abs(Math.sin(t * .0007 + st.p))); sx.fillRect(st.x, st.y, st.s, st.s); }
    sx.globalAlpha = 1;
  }
  if (pal.moon > .01) {
    const mx = W * .8, my = H * .19;
    sx.globalAlpha = pal.moon;
    const mg = sx.createRadialGradient(mx, my, 0, mx, my, 170); mg.addColorStop(0, "rgba(220,230,255,.25)"); mg.addColorStop(1, "rgba(220,230,255,0)");
    sx.fillStyle = mg; sx.fillRect(mx - 170, my - 170, 340, 340);
    sx.fillStyle = "#eef2fd"; sx.beginPath(); sx.arc(mx, my, 26, 0, 7); sx.fill();
    sx.globalAlpha = 1;
  }
  if (pal.sun) {
    const low = pal.sun !== "day";
    const mx = W * (low ? .7 : .8), my = low ? H * .74 : H * .18, R = low ? 70 : 46;
    sx.globalAlpha = pal.sunA;
    const sg = sx.createRadialGradient(mx, my, 0, mx, my, R * 6);
    sg.addColorStop(0, low ? "rgba(255,200,130,.6)" : "rgba(255,250,225,.55)"); sg.addColorStop(1, "rgba(255,220,160,0)");
    sx.fillStyle = sg; sx.fillRect(mx - R * 6, my - R * 6, R * 12, R * 12);
    sx.fillStyle = low ? "#ffd08a" : "#fffbea"; sx.beginPath(); sx.arc(mx, my, R, 0, 7); sx.fill();
    sx.globalAlpha = 1;
  }
  if (pal.sunGlow > .01) {
    const mx = W * .75, my = H * .2;
    const sg = sx.createRadialGradient(mx, my, 0, mx, my, 300);
    sg.addColorStop(0, `rgba(255,255,255,${.35 * pal.sunGlow})`); sg.addColorStop(1, "rgba(255,255,255,0)");
    sx.fillStyle = sg; sx.fillRect(mx - 300, my - 300, 600, 600);
  }

  // clouds
  const light = pal.hero === "dark";
  const cloudA = { clear: .02, cloudy: .2, fog: .2, drizzle: .2, rain: .24, storm: .3 }[s.mode] ?? .1;
  const cc = s.phase === "day" ? (light ? [250, 252, 255] : [150, 160, 170]) : s.phase === "night" ? [70, 82, 100] : [220, 140, 140];
  for (const c of clouds) {
    c.x += c.v * dt * (8 + wind * 40); if (c.x - c.r > W) c.x = -c.r;
    const cg = sx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r);
    const a = cloudA + flash * .45;
    cg.addColorStop(0, `rgba(${cc[0] + flash * 100},${cc[1] + flash * 100},${cc[2] + flash * 90},${a})`); cg.addColorStop(1, `rgba(${cc[0]},${cc[1]},${cc[2]},0)`);
    sx.fillStyle = cg; sx.fillRect(c.x - c.r, c.y - c.r, c.r * 2, c.r * 2);
  }

  if (bolt) {
    sx.save(); sx.lineCap = "round"; sx.shadowColor = "rgba(170,200,255,1)"; sx.shadowBlur = 40;
    sx.strokeStyle = `rgba(160,190,255,${bolt.life * .35})`; sx.lineWidth = 12;
    sx.beginPath(); for (const q of bolt.segs) { sx.moveTo(q[0], q[1]); sx.lineTo(q[2], q[3]); } sx.stroke();
    sx.strokeStyle = `rgba(250,252,255,${bolt.life})`; sx.lineWidth = 3.2;
    sx.beginPath(); for (const q of bolt.segs) { sx.moveTo(q[0], q[1]); sx.lineTo(q[2], q[3]); } sx.stroke();
    sx.lineWidth = 1.1; sx.beginPath(); for (const q of bolt.branch) { sx.moveTo(q[0], q[1]); sx.lineTo(q[2], q[3]); } sx.stroke();
    sx.restore();
    bolt.life -= dt * 1.8; if (bolt.life <= 0) bolt = null;
  }
  if (s.mode === "storm" && !reduce) { nextBolt -= dt * 1000; if (nextBolt <= 0) { strike(); nextBolt = 5000 + Math.random() * 9000; } }

  // haze near the horizon
  const hz = sx.createLinearGradient(0, H * .55, 0, H);
  hz.addColorStop(0, "rgba(255,255,255,0)"); hz.addColorStop(1, `rgba(255,255,255,${(light ? .18 : .05) + flash * .25})`);
  sx.fillStyle = hz; sx.fillRect(0, H * .55, W, H * .45);

  // silhouettes: Bangalore skyline fades into Kochi palms
  const lights = s.phase === "day" ? 0 : s.phase === "night" ? 1 : .6;
  const sil = flash > .3 ? mixC(pal.sil, "#3a4658", .5) : pal.sil;
  if (mix < .99) { sx.globalAlpha = 1 - mix; drawCity(t, sil, lights); }
  if (mix > .01) {
    sx.globalAlpha = mix;
    // backwater shine under the palms
    const wg = sx.createLinearGradient(0, H - 40, 0, H);
    wg.addColorStop(0, "rgba(255,255,255,0)"); wg.addColorStop(1, `rgba(255,255,255,${light ? .25 : .08})`);
    sx.fillStyle = wg; sx.fillRect(0, H - 40, W, 40);
    for (const p of palms) if (p.far) drawPalm(p, t, wind, mixC(sil, pal.sky[2], .3));
    for (const p of palms) if (!p.far) drawPalm(p, t, wind, sil);
  }
  sx.globalAlpha = 1;

  // fireflies on clear nights in Kochi
  if (pal.stars > .5 && mix > .5) {
    for (const f of flies) {
      f.p += dt * f.s; const x = f.x + Math.sin(f.p * 1.3) * 30, y = f.y + Math.cos(f.p) * 18;
      const a = Math.max(0, Math.sin(f.p * 2.1)) * mix;
      const fg = sx.createRadialGradient(x, y, 0, x, y, 10); fg.addColorStop(0, `rgba(230,240,140,${a})`); fg.addColorStop(1, "rgba(230,240,140,0)");
      sx.fillStyle = fg; sx.fillRect(x - 10, y - 10, 20, 20);
    }
  }

  // rain
  rx.clearRect(0, 0, W, H);
  const active = Math.round(drops.length * rainLevel);
  const rc = light ? "70,85,100" : "200,212,228";
  rx.lineCap = "round";
  for (let i = 0; i < active; i++) {
    const d = drops[i];
    d.y += d.v * dt; d.x += d.v * dt * wind * .35;
    if (d.y > H * (.86 + d.z * .14)) {
      if (d.z > .55 && splashes.length < 400) for (let k = 0; k < 2; k++) splashes.push({ x: d.x, y: d.y, vx: (Math.random() - .5) * 90, vy: -60 - Math.random() * 90, life: .35 });
      drops[i] = newDrop(false); continue;
    }
    rx.strokeStyle = `rgba(${rc},${Math.min(.9, (.12 + d.z * .38) * (1 + flash * 1.5))})`;
    rx.lineWidth = .6 + d.z * 1.1;
    rx.beginPath(); rx.moveTo(d.x, d.y); rx.lineTo(d.x - d.l * wind * .35, d.y - d.l); rx.stroke();
  }
  rx.fillStyle = `rgba(${rc},.5)`;
  for (let i = splashes.length - 1; i >= 0; i--) {
    const q = splashes[i]; q.life -= dt; if (q.life <= 0) { splashes.splice(i, 1); continue; }
    q.vy += 600 * dt; q.x += q.vx * dt; q.y += q.vy * dt; rx.fillRect(q.x, q.y, 1.4, 1.4);
  }

  if (!reduce && heroVisible) requestAnimationFrame(frame);
  else running = false;
}
let heroVisible = true, running = false;
function run() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }
new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; if (heroVisible) run(); }).observe(hero);

function resize() {
  W = hero.clientWidth; H = hero.clientHeight;
  for (const c of [sky, rain]) { c.width = W * DPR; c.height = H * DPR; c.getContext("2d").setTransform(DPR, 0, 0, DPR, 0, 0); }
  build();
  drops = Array.from({ length: Math.round(W * H / 1700) }, () => newDrop(true));
  if (reduce) { running = false; run(); }
}
addEventListener("resize", resize);

/* ================= controls ================= */
function choose(k) {
  if (k === current) return;
  current = k;
  document.querySelectorAll(".city").forEach((b) => b.setAttribute("aria-pressed", b.dataset.city === k));
  render(); run();
}
document.querySelectorAll(".city").forEach((b) => b.addEventListener("click", () => choose(b.dataset.city)));
document.querySelectorAll(".place").forEach((el) => el.addEventListener("click", () => { choose(el.dataset.place); hero.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }));
$("#storm").addEventListener("click", () => {
  if (skyOf(current).mode !== "storm") { forced = { city: current }; render(); }
  run(); strike();
});

/* sound, generated in the browser: rain is filtered noise, thunder is a low rumble */
const sound = {
  on: false, ac: null, gain: null,
  noise(secs, brown) {
    const ac = this.ac, b = ac.createBuffer(1, ac.sampleRate * secs, ac.sampleRate), d = b.getChannelData(0);
    let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; }
    return b;
  },
  start() {
    this.ac = new (window.AudioContext || window.webkitAudioContext)();
    const src = this.ac.createBufferSource(); src.buffer = this.noise(4); src.loop = true;
    const hp = this.ac.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 500;
    const lp = this.ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 5200;
    this.gain = this.ac.createGain(); this.gain.gain.value = 0;
    src.connect(hp).connect(lp).connect(this.gain).connect(this.ac.destination); src.start();
  },
  level() { if (this.gain) this.gain.gain.linearRampToValueAtTime(.14 * RAIN[skyOf(current).mode] + .01, this.ac.currentTime + 1.2); },
  thunder(delay) {
    if (!this.on || !this.ac) return;
    const ac = this.ac, src = ac.createBufferSource(); src.buffer = this.noise(6, true);
    const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 160;
    const g = ac.createGain(), t0 = ac.currentTime + delay;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1.1, t0 + .08); g.gain.exponentialRampToValueAtTime(.001, t0 + 5);
    src.connect(lp).connect(g).connect(ac.destination); src.start(t0); src.stop(t0 + 6);
  },
};
const sb = $("#sound");
sb.addEventListener("click", () => {
  sound.on = !sound.on;
  sb.setAttribute("aria-pressed", sound.on); sb.textContent = sound.on ? "Sound on" : "Sound off";
  if (sound.on) { if (!sound.ac) sound.start(); else sound.ac.resume(); sound.level(); } else if (sound.ac) sound.ac.suspend();
});

/* ================= the rest of the page ================= */
const video = $("#flVideo");
if (video && !reduce) new IntersectionObserver(([e]) => { if (e.isIntersecting) video.play().catch(() => {}); else video.pause(); }, { threshold: .3 }).observe(video);

let z = 10;
document.querySelectorAll("[data-drag]").forEach((el) => {
  let sx0 = 0, sy0 = 0, ox = 0, oy = 0, on = false;
  el.addEventListener("pointerdown", (e) => {
    if (matchMedia("(max-width: 900px)").matches) return;
    on = true; el.setPointerCapture(e.pointerId); el.classList.add("is-dragging"); el.style.zIndex = ++z;
    sx0 = e.clientX; sy0 = e.clientY;
    const tr = (el.style.translate || "0px 0px").split(" "); ox = parseFloat(tr[0]) || 0; oy = parseFloat(tr[1]) || 0;
  });
  el.addEventListener("pointermove", (e) => { if (on) el.style.translate = `${ox + e.clientX - sx0}px ${oy + e.clientY - sy0}px`; });
  const up = () => { on = false; el.classList.remove("is-dragging"); };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
});

const mail = $("#copyEmail"), hint = $("#copyHint");
let ht = 0;
mail.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(mail.dataset.email); hint.textContent = "Copied to your clipboard."; clearTimeout(ht); ht = setTimeout(() => (hint.textContent = "Click the address to copy it."), 2000); }
  catch { location.href = "mailto:" + mail.dataset.email; }
});

/* ================= go ================= */
document.querySelectorAll(".city").forEach((b) => b.setAttribute("aria-pressed", b.dataset.city === current));
resize();
render();
run();
tickClock(); setInterval(tickClock, 15000);
setInterval(() => { words(); render(); }, 60000);   // phases change with the clock
loadLive();
setInterval(loadLive, 10 * 60000);
})();
