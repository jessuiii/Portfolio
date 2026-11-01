const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
document.documentElement.classList.add("js");

/* ── ticker: two identical groups, the track moves exactly one of them ── */
const STACK = ["Python", "TypeScript", "Next.js", "Django", "Llama 3.2 fine-tuning", "PyTorch", "AWS certified", "Azure AI", "FastAPI", "vLLM", "faster-whisper", "IndicTrans2", "MCP", "LangGraph", "Postgres", "MySQL", "Supabase", "Docker", "Vercel"];
function buildTicker() {
  const t = $("#ticker");
  const one = STACK.map((s) => `<span>${s}</span><i>/</i>`).join("");
  t.innerHTML = `<div class="ticker__group">${one}</div>`;
  const g = t.firstChild;
  while (g.getBoundingClientRect().width < innerWidth) g.innerHTML += one;
  t.appendChild(g.cloneNode(true));
  t.style.setProperty("--dur", g.getBoundingClientRect().width / 50 + "s");
}

/* the name runs edge to edge on one line, like a film title */
function fitName() {
  const n = $("#name");
  n.style.fontSize = "";
  if (innerWidth <= 820) return;
  const room = n.parentElement.clientWidth - parseFloat(getComputedStyle(n.parentElement).paddingLeft) * 2;
  const size = parseFloat(getComputedStyle(n).fontSize);
  const w = $$("span", n).reduce((a, s) => Math.max(a, s.getBoundingClientRect().right), 0) - n.getBoundingClientRect().left;
  n.style.fontSize = Math.min(size * room / w, innerHeight * 0.42) + "px";
}

const rvIO = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("in"); rvIO.unobserve(e.target); }
}), { rootMargin: "0px 0px -6% 0px" });
$$(".rv").forEach((el) => rvIO.observe(el));

/* ── the plates: one shader, one long exposure per system ── */
const SCENES = { silk: 0, calm: 1, pot: 2, voice: 3, gauge: 4, ripple: 5, knock: 6, stairs: 7, board: 8, leaf: 9, helix: 10, ember: 12, low: 13 };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16) / 255);
const INKS = {
  silk: ["#07100d", "#1b5a45", "#f3b777"], calm: ["#070b10", "#1f3a52", "#b9cdd0"],
  pot: ["#0f0705", "#823217", "#f6ae68"], voice: ["#0e0508", "#7a1c31", "#f4bfa9"],
  gauge: ["#060e0e", "#17494e", "#dbe8ae"], ripple: ["#0c0a04", "#62500f", "#f3de91"],
  knock: ["#05070d", "#1a2c64", "#e9f0ff"], stairs: ["#0e0705", "#8a3a10", "#ffc680"],
  board: ["#090c09", "#39482a", "#e6e2ba"], leaf: ["#050c07", "#1a5a2b", "#d3ec92"],
  helix: ["#0a080d", "#4a3558", "#f2cbc1"], ember: ["#0c0504", "#8c2a10", "#ffb765"], low: ["#070b10", "#1f3a52", "#b9cdd0"],
};

const VERT = `attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const FRAG = `
precision highp float;
uniform vec2 uRes, uP; uniform float uT, uA, uB, uM, uSA, uSB;
uniform vec3 uCA[3], uCB[3];
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for(int i = 0; i < 4; i++){ v += a*n(p); p = p*2.03 + 17.3; a *= .5; } return v; }
float g(float d, float k){ return exp(-d*d*k); }

float field(float id, vec2 p, vec2 w, float t){
  if(id > 12.5){ // low: a line of light far below the words
    return g(w.y + 1.02 + .18*fbm(vec2(w.x*.7 + t*.03, 2.)), 7.) * (.45 + .8*fbm(vec2(w.x*.9, w.y*16.)));
  }
  if(id < .5){ // silk: folds of light
    float f = sin(5.5*(w.x + 1.9*fbm(w*.8 + t*.035)));
    return pow(.5+.5*f, 2.6) * (.5 + .9*fbm(vec2(w.x*9., w.y*.8 - t*.04)));
  }
  if(id < 1.5){ // calm: a low horizon
    float f = g(w.y + .15 + .3*fbm(vec2(w.x*.7 + t*.03, 2.)), 7.);
    return f * (.45 + .8*fbm(vec2(w.x*.9, w.y*16.)));
  }
  if(id < 2.5){ // pot: a vessel turned on a wheel, its walls drawn in light
    float y = w.y/.95; float r = .34 + .5*sqrt(max(0., 1.-pow(y+.12, 2.)*1.25));
    float wall = g(abs(w.x) - r*step(abs(y), 1.), 14.) * smoothstep(1.02,.86,abs(y));
    float rings = (.5+.5*sin(y*40. + 3.*fbm(w*2.))) * smoothstep(r+.02, r-.3, abs(w.x)) * smoothstep(1.,.8,abs(y));
    return wall*(.5+.8*fbm(vec2(w.x*2., y*24.+t*.2))) + .26*rings;
  }
  if(id < 3.5){ // voice: ribbons of a waveform
    float s = 0.;
    for(int i = 0; i < 6; i++){ float k = float(i);
      float env = pow(abs(sin(p.x*1.3 + k*.12 + t*.12)), 1.6);
      float y = env*.62*sin(p.x*(3.1+k*.22) + t*.55 + k*.5) * (1.-k*.09);
      s += g(w.y - y, 52. + k*30.) * (.34 - k*.03);
    }
    return s * 1.9;
  }
  if(id < 4.5){ // gauge: one long sweep of a needle
    float r = length(w + vec2(0., .28)), a = atan(w.x, w.y + .28);
    float arc = smoothstep(2.2, 1.5, abs(a)) * g(r - .95, 22.);
    float fa = fract(a/6.283 + .5 + t*.018);
    float sw = pow(fa, 7.) * smoothstep(1., .93, fa) * smoothstep(1.2, .2, r) * smoothstep(.0,.2,r);
    return arc*(.55+.9*fbm(vec2(a*14., r*2.))) + sw*1.4 + .3*g(r, 22.);
  }
  if(id < 5.5){ // ripple: two calls spreading
    float a = length(w - vec2(-.22, .18)), b = length(w - vec2(.5, -.3));
    float f = sin(a*19. - t*.7)*exp(-a*1.5) + .7*sin(b*24. - t*.9)*exp(-b*1.8);
    return pow(max(0., f), 1.5) * 1.5;
  }
  if(id < 6.5){ // knock: traffic streaks past, one line keeps coming back and burns in
    float rows = 9., yy = w.y*rows*.5, row = floor(yy), fy = fract(yy) - .5;
    float seed = h(vec2(row, 3.)), sp = .04 + .1*seed;
    float head = fract(p.x*.18 - t*sp + seed*7.);
    float line = pow(head, 9.) * smoothstep(1., .9, head) * g(fy, 18.) * (.5 + .7*seed);
    float mem = g(w.y - .16, 120.) * (.9 + .3*sin(p.x*2. - t*.7));
    return line*1.3 + mem*1.2;
  }
  if(id < 7.5){ // stairs: bars that climb
    float cols = 8., xx = (w.x + 1.6)/3.2*cols, c = floor(xx), fx = fract(xx) - .5;
    float top = -1. + (c + 1.)/cols*1.75 + .03*sin(t*.5 + c);
    float side = smoothstep(.5, .36, abs(fx));
    float body = smoothstep(top + .02, top - .9, w.y) * smoothstep(top + .03, top, w.y);
    return side * (body*.55 + 1.1*g(w.y - top, 240.)) * (.5 + .8*fbm(vec2(w.x*22., w.y*1.2)));
  }
  if(id < 8.5){ // board: three columns, cards drifting through them
    float s = 0.;
    for(int i = 0; i < 3; i++){ float k = float(i), cx = (k-1.)*.82;
      for(int j = 0; j < 3; j++){ float q = float(j), sd = h(vec2(k, q)),
        y = mod(q*.86 - t*.03*(1.+k*.4) + sd, 2.58) - 1.29;
        vec2 d = abs(w - vec2(cx, y)) - vec2(.27, .19);
        s += smoothstep(.1, -.08, max(d.x, d.y)) * (.3 + .55*sd);
      }
    }
    return s * (1. + .9*fbm(vec2(w.x*1.2, w.y*14.)));
  }
  if(id < 9.5){ // leaf: rib and veins, seen against the light
    vec2 q = vec2(w.x*.82 + w.y*.56, w.y*.82 - w.x*.56);
    float out_ = (1. - q.x*q.x*.72)*.7, ins = smoothstep(.04, -.1, abs(q.y) - out_) * smoothstep(1.45, 1.1, abs(q.x));
    float vein = pow(1. - abs(fract(q.x*3.2 - abs(q.y)*1.75) - .5)*2., 9.);
    return ins*(.17 + .6*vein*(.55+.6*fbm(q*5.)) + .95*g(q.y, 300.));
  }
  if(id < 10.5){ // helix: one call becoming an agent
    float a = sin(p.x*3.2 + t*.35), b = -a;
    float za = cos(p.x*3.2 + t*.35);
    float rung = pow(.5+.5*cos(p.x*19.), 22.) * smoothstep(abs(a)*.62+.03, abs(a)*.62-.03, abs(w.y));
    return g(w.y - a*.62, 34.)*(.65+.45*za) + g(w.y - b*.62, 34.)*(.65-.45*za) + rung*.5;
  }
  // ember
  float f = sin(6.*(w.x*.7 + w.y*.4 + 2.2*fbm(w*.9 + t*.05)));
  return pow(.5+.5*f, 3.2) * (.32 + .52*fbm(vec2(w.x*8., w.y*2.)));
}
vec3 ink(float f, vec3 c0, vec3 c1, vec3 c2){
  vec3 c = mix(c0, c1, smoothstep(.02, .55, f));
  return mix(c, c2, smoothstep(.5, 1.15, f));
}
vec3 render(float id, float side, vec3 c0, vec3 c1, vec3 c2, vec2 p, vec2 warp, float t){
  float asp = uRes.x/uRes.y, off = asp < 1. ? 0. : -side * min(asp, 1.6) * .42;
  bool plate = id > 1.5 && id < 10.5;
  vec2 o = p - vec2(off, plate ? (asp < 1. ? .56 : .3) : 0.);
  float sc = asp < 1. ? asp*1.28 : (plate ? .74 : 1.);   // tall screens: draw the form smaller so it fits
  vec3 c = ink(field(id, o/sc, (o + warp)/sc, t), c0, c1, c2);
  // the words live low on the page, so the light fades out before it reaches them
  float ys = smoothstep(-1., -.08, p.y);
  float q = plate ? mix(.16, 1., ys) : id < .5 ? mix(.5, 1., ys) : 1.;
  return mix(c0, c, q);
}
void main(){
  vec2 p = (gl_FragCoord.xy*2. - uRes)/uRes.y;
  float t = uT;
  // everything is seen through moving air, and the pointer stirs it
  vec2 warp = .22*vec2(fbm(p*1.1 + t*.04), fbm(p*1.1 + 9.2 - t*.03)) - .11;
  vec2 d = p - uP; warp += d*.16*exp(-dot(d, d)*2.2);
  vec3 c = render(uA, uSA, uCA[0], uCA[1], uCA[2], p, warp, t);
  if(uM > .001){ // one plate burns through into the next, through dark, so two pictures never sit on top of each other
    vec3 b = render(uB, uSB, uCB[0], uCB[1], uCB[2], p, warp, t);
    float k = clamp((fbm(p*1.15 + 7.3) - .22)/.56, 0., 1.);
    float e = smoothstep(k - .13, k + .13, uM*1.26 - .13);
    c = mix(c, b, e) * (1. - .8*4.*e*(1.-e));
  }
  float asp = uRes.x/uRes.y;
  c *= 1. - .34*smoothstep(.55, 1.5, length(p/vec2(max(asp,1.),1.)));
  gl_FragColor = vec4(c, 1.);
}`;

function plates() {
  const cv = $("#plate");
  const gl = cv.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return false;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "a"); gl.linkProgram(pr); gl.useProgram(pr);
  gl.vertexAttribPointer(gl.getAttribLocation(pr, "a"), 2, gl.FLOAT, false, 0, 0);
  const U = {}; ["uRes", "uP", "uT", "uA", "uB", "uM", "uSA", "uSB", "uCA", "uCB"].forEach((n) => (U[n] = gl.getUniformLocation(pr, n)));

  // the image is soft on purpose, so it can render small: this is what keeps weak laptops smooth
  let scale = 0.6;
  const size = () => {
    const w = Math.round(Math.min(innerWidth * Math.min(devicePixelRatio || 1, 2) * scale, 1100));
    const h = Math.round(w * (cv.clientHeight / cv.clientWidth));
    cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(U.uRes, w, h);
  };
  size();

  const secs = $$("[data-s]");
  let geo = [];
  const measure = () => { geo = secs.map((s) => { const r = s.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height, id: SCENES[s.dataset.s], side: +s.dataset.side, ink: INKS[s.dataset.s].flatMap(hex) }; }); };
  measure();
  const ptr = { x: 9, y: 9, sx: 9, sy: 9 };
  addEventListener("pointermove", (e) => {
    ptr.x = (e.clientX * 2 - innerWidth) / innerHeight; ptr.y = (innerHeight - e.clientY * 2) / innerHeight;
    if (ptr.sx === 9) { ptr.sx = ptr.x; ptr.sy = ptr.y; }
  }, { passive: true });

  // words leave before they reach the nav
  const fades = $$(".sheet > .col:not(.about .col), .hero__top, .about > .col > *");
  let lastY = -1;
  function fadeOut() {
    lastY = scrollY;
    const vh = innerHeight;
    fades.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -40 || r.top > vh) return;
      // the hero copy starts near the top, so it fades by how far it has travelled, not where it sits
      el.style.opacity = (el.classList.contains("hero__top") ? clamp(1 - scrollY / Math.max(1, r.top + scrollY - 20)) : clamp((r.bottom - 60) / (vh * 0.26))).toFixed(3);
    });
  }

  let raf = 0, slowN = 0, last = 0, skip = false, frame = 0;
  function draw(now) {
    raf = requestAnimationFrame(draw);
    const dt = now - last; last = now;
    if (document.hidden) return;
    // step down once if the machine can't keep up
    if (dt < 200 && dt > 30) slowN++; else if (slowN > 0 && dt < 24) slowN -= 0.2;
    if (slowN > 45 && !skip) { skip = true; scale = 0.4; size(); }
    if (skip && frame++ & 1) return;
    ptr.sx += (ptr.x - ptr.sx) * 0.07; ptr.sy += (ptr.y - ptr.sy) * 0.07;
    const c = scrollY + innerHeight / 2;
    let i = geo.findIndex((g) => c < g.top + g.h); if (i < 0) i = geo.length - 1;
    // the change happens while the seam between two sections crosses the middle of the screen
    const span = innerHeight * 0.24, cur = geo[i], next = geo[i + 1], prev = geo[i - 1];
    let a = cur, b = cur, m = 0;
    if (next && c > cur.top + cur.h - span) { b = next; m = smooth((c - (cur.top + cur.h - span)) / (span * 2)); }
    else if (prev && c < cur.top + span) { a = prev; m = smooth((c - (cur.top - span)) / (span * 2)); }
    if (fades.length && (scrollY !== lastY)) fadeOut();
    gl.uniform1f(U.uT, now / 1000 + 40);
    gl.uniform1f(U.uA, a.id); gl.uniform1f(U.uB, b.id); gl.uniform1f(U.uM, m);
    gl.uniform1f(U.uSA, a.side); gl.uniform1f(U.uSB, b.side);
    gl.uniform3fv(U.uCA, a.ink); gl.uniform3fv(U.uCB, b.ink);
    gl.uniform2f(U.uP, ptr.sx, ptr.sy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (reduce) { cancelAnimationFrame(raf); raf = 0; }
  }
  raf = requestAnimationFrame(draw);
  if (reduce) addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(draw); }, { passive: true });
  return { size, measure };
}

/* film grain: one small tile, laid over everything */
function grain() {
  const c = document.createElement("canvas"); c.width = c.height = 160;
  const x = c.getContext("2d"), d = x.createImageData(160, 160);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0);
  $("#grain").style.backgroundImage = `url(${c.toDataURL()})`;
}

let scene = null, lastW = innerWidth, rz;
function start() {
  buildTicker(); fitName(); grain();
  scene = plates();
  if (scene) scene.measure();
}
addEventListener("resize", () => {
  if (innerWidth === lastW) { if (scene) { scene.size(); scene.measure(); } return; } // phone address bar
  lastW = innerWidth;
  clearTimeout(rz);
  rz = setTimeout(() => { buildTicker(); fitName(); if (scene) { scene.size(); scene.measure(); } }, 160);
});
addEventListener("load", () => scene && scene.measure());
(document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start);
