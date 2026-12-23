/* The name is one tube of chrome in front of a wall. Scrolling moves the sun, then the camera's
   attention along the name, and finally switches the studio lights on. Raw WebGL2, no library. */
{
const $ = (id) => document.getElementById(id);
const canvas = $('scene'), bar = $('bar');
const still = matchMedia('(prefers-reduced-motion:reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

$('copy').addEventListener('click', async (e) => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('jesujoelgeorge@gmail.com'); b.textContent = 'Copied'; }
  catch { b.textContent = 'Select it above'; }
  setTimeout(() => { b.textContent = 'Copy address'; }, 1800);
});

/* ---------- where we are in the day ---------- */
const shots = [...document.querySelectorAll('[data-shot]')], sunset = $('sunset');
/* on phones the letters live in whatever space the words leave above them */
const roomAbove = (el) => {
  const words = el.querySelector(':scope > :not(h1)');
  if (!words || el.dataset.shot === 'hero' || el.dataset.shot === 'end') return 0;
  return words.getBoundingClientRect().top - el.getBoundingClientRect().top - (el.offsetHeight - vh) / 2;
};
let vh = innerHeight, vw = innerWidth, stops = [], dusk = [0, 1];
const measure = () => {
  vh = innerHeight; vw = document.documentElement.clientWidth;
  const at = (el) => el.getBoundingClientRect().top + scrollY;
  stops = shots.map((el) => ({ shot: el.dataset.shot, room: roomAbove(el), y: el === sunset ? at(el) + el.offsetHeight / 2 - vh / 2 : Math.max(0, at(el) + (el.offsetHeight - vh) / 2) }));
  const last = document.documentElement.scrollHeight - vh;
  stops.at(-1).y = Math.min(stops.at(-1).y, last);
  dusk = [at(sunset) - vh * .3, at(sunset) + sunset.offsetHeight - vh * .9];
};
const night = () => clamp((scrollY - dusk[0]) / (dusk[1] - dusk[0]));
const blocks = [...document.querySelectorAll('section > div, .hero > p, .end > *')];
/* words fade as they leave the middle, so they never fight the letters moving behind them */
const paintBar = () => {
  bar.classList.toggle('dark', night() > .5);
  for (const [el, box] of blocks.map((el) => [el, el.getBoundingClientRect()])) {
    const off = Math.max(0, scrollY < 4 ? 0 : (box.top - vh * .9) / (vh * .1), (vh * .36 - box.bottom) / (vh * .24));
    el.style.opacity = clamp(1 - off).toFixed(2);
  }
};
addEventListener('scroll', paintBar, { passive: true });

/* ---------- WebGL ---------- */
const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
const start = () => {
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, `#version 300 es\nprecision highp float;\n${src}`);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  };

  /* the handwriting: "jesu" as one line, in units where the whole name is 1 wide */
  const raw = [[-.75,.25,0],[-.25,.62,0],[.18,1.06,.05],[.27,.6,.1],[.2,-.3,.12],[.05,-1,.08],[-.35,-1.32,0],[-.68,-1.02,-.15],[-.35,-.5,-.2],[.35,-.02,-.16],[.95,.38,-.05],[1.38,.78,.12],[1.22,1.08,.14],[.9,.82,.1],[.86,.36,.05],[1.12,.02,0],[1.58,.12,0],[2,.56,0],[2.32,1.1,.03],[2.5,.82,.12],[2.72,.38,.16],[2.56,.04,.14],[2.22,.05,.08],[2.3,-.12,-.08],[2.85,.06,-.1],[3.25,.55,-.02],[3.42,1.04,.04],[3.42,.5,.1],[3.62,.06,.1],[4,.12,.06],[4.28,.6,.02],[4.38,1.04,.02],[4.4,.5,.1],[4.62,.04,.08],[5.05,.16,0],[5.6,.62,-.1]];
  const W = 6.65, unit = ([x, y, z]) => [(x - 2.425) / W, (y - .12) / W, z / W];
  const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
  const len = (a) => Math.hypot(...a), norm = (a) => { const l = len(a) || 1; return a.map((v) => v / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const P = raw.map(unit);
  P.unshift(add(P[0], sub(P[0], P[1]))); P.push(add(P.at(-1), sub(P.at(-1), P.at(-2))));
  const line = [];
  for (let i = 1; i < P.length - 2; i++) { // centripetal Catmull-Rom
    const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    const t1 = Math.sqrt(len(sub(b, a))), t2 = t1 + Math.sqrt(len(sub(c, b))), t3 = t2 + Math.sqrt(len(sub(d, c)));
    const lerp = (p, q, s, e, t) => p.map((v, k) => (v * (e - t) + q[k] * (t - s)) / (e - s));
    for (let j = 0; j < 26; j++) {
      const t = mix(t1, t2, j / 26);
      const A = lerp(a, b, 0, t1, t), B = lerp(b, c, t1, t2, t), C = lerp(c, d, t2, t3, t);
      line.push(lerp(lerp(A, B, 0, t2, t), lerp(B, C, t1, t3, t), t1, t2, t));
    }
  }
  line.push(P.at(-2));
  const R = .15 / W, SIDES = 28, pos = [], nor = [], idx = [];
  const ring = (c, r, u, v, tan, lean) => {
    for (let k = 0; k <= SIDES; k++) {
      const a = k / SIDES * Math.PI * 2;
      const out = add(u.map((x) => x * Math.cos(a)), v, Math.sin(a));
      const n = norm(add(out.map((x) => x * Math.sqrt(1 - lean * lean)), tan, lean));
      pos.push(...add(c, out, r)); nor.push(...n);
    }
  };
  const stitch = (first, rings) => {
    const w = SIDES + 1;
    for (let i = 0; i < rings - 1; i++) for (let k = 0; k < SIDES; k++) {
      const a = first + i * w + k;
      idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
    }
  };
  let tan = norm(sub(line[1], line[0])), side = norm(cross(tan, [0, 0, 1])), rings = 0;
  const cap = (c, dir) => { for (let q = 0; q <= 9; q++) { const a = (dir < 0 ? 1 - q / 9 : q / 9) * Math.PI / 2; ring(add(c, tan, dir * Math.sin(a) * R), Math.max(1e-5, Math.cos(a) * R), side, cross(tan, side), tan, dir * Math.sin(a)); rings++; } };
  cap(line[0], -1);
  for (let i = 1; i < line.length - 1; i++) {
    tan = norm(sub(line[i + 1], line[i - 1]));
    side = norm(add(side, tan, -dot(side, tan)));
    ring(line[i], R, side, cross(tan, side), tan, 0); rings++;
  }
  cap(line.at(-1), 1);
  stitch(0, rings);
  const ball = unit([.32, 1.56, .1]), from = pos.length / 3; // the dot of the j
  for (let q = 0; q <= 30; q++) { const a = (q / 30 - .5) * Math.PI; ring(add(ball, [0, Math.sin(a) * .2 / W, 0]), Math.cos(a) * .2 / W, [1, 0, 0], [0, 0, 1], [0, 1, 0], Math.sin(a)); }
  stitch(from, 31);

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  [pos, nor].forEach((data, i) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0);
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
  const blank = gl.createVertexArray();

  /* palm leaves, drawn once: red is the near, sharp frond; green the far, soft one */
  const leaves = () => {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const frond = (g, x, y, a, length, curl, w) => {
      const n = 50;
      for (let i = 0; i < n; i++) {
        const t = i / n; a += curl / n; x += Math.cos(a) * length / n; y += Math.sin(a) * length / n;
        const s = length * .42 * Math.sin(Math.PI * Math.min(1, .12 + t * .92)) * (.9 + rnd() * .2);
        for (const d of [-1, 1]) {
          const b = a + d * (1.05 - t * .55) + (rnd() - .5) * .1, ex = x + Math.cos(b) * s, ey = y + Math.sin(b) * s + s * .16;
          const nx = -Math.sin(b) * w, ny = Math.cos(b) * w, mx = (x + ex) / 2, my = (y + ey) / 2;
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx + nx, my + ny, ex, ey); g.quadraticCurveTo(mx - nx, my - ny, x, y); g.fill();
        }
      }
    };
    const layer = (draw, blur) => {
      const a = document.createElement('canvas'); a.width = a.height = 1024;
      const g = a.getContext('2d'); g.fillStyle = '#fff'; draw(g);
      const small = document.createElement('canvas'); small.width = small.height = Math.round(1024 / blur);
      const s = small.getContext('2d'); s.imageSmoothingQuality = 'high'; s.drawImage(a, 0, 0, small.width, small.width);
      g.clearRect(0, 0, 1024, 1024); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, 1024, 1024);
      return g.getImageData(0, 0, 1024, 1024).data;
    };
    const near = layer((g) => { frond(g, 1040, 330, 3.15, 820, -.8, 8); frond(g, 1010, 960, 3.8, 620, .7, 7); }, 3);
    const far = layer((g) => { frond(g, 1040, 90, 2.7, 760, -.7, 11); frond(g, 760, -30, 1.75, 640, .6, 11); }, 11);
    const px = new Uint8Array(1024 * 1024 * 4);
    for (let i = 0; i < px.length; i += 4) { px[i] = near[i]; px[i + 1] = far[i]; px[i + 3] = 255; }
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1024, 1024, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    return t;
  };

  const MOVE = `
    uniform mat3 rot; uniform vec3 at; uniform float size, aspect;
    const float EYE = 5.2;
    vec4 lens(vec3 p){ float d = EYE - p.z; return vec4(p.x * EYE / aspect, p.y * EYE, (d - 5.) * .2 * d, d); }`;
  const chrome = program(`${MOVE}
    layout(location=0) in vec3 p; layout(location=1) in vec3 n; out vec3 N, V;
    void main(){ vec3 w = rot * p * size + at; N = rot * n; V = w - vec3(0., 0., EYE); gl_Position = lens(w); }`, `
    in vec3 N, V; out vec4 o; uniform float dark, warm; uniform vec2 mouse;
    float box(vec2 p, vec2 c, vec2 h, float s){ s += min(.2, .75 * max(fwidth(p.x), fwidth(p.y))); vec2 d = smoothstep(h + s, h - s, abs(p - c)); return d.x * d.y; }
    vec3 dayRoom(vec3 r){
      vec3 c = mix(vec3(1.02,.90,.70), vec3(.20,.29,.36), smoothstep(.0, .62, r.y));                       // warm haze up to a cool ceiling
      c = mix(c, vec3(.95,.97,1.), smoothstep(.66, .74, r.y));
      c = mix(c, vec3(.02,.024,.026), smoothstep(-.04, -.12, r.y));                                         // the floor, dark and close
      c = mix(c, vec3(.62,.44,.26), smoothstep(-.42, -.86, r.y));                                           // light bouncing back off it
      c = mix(c, vec3(.06,.065,.065), box(vec2(atan(r.x, r.z), r.y), vec2(1.25, .1), vec2(.22, .5), .05)); // a doorway
      vec2 q = vec2(atan(r.x, r.z) + .75 - mouse.x * .3, r.y - .32 + mouse.y * .15);
      vec2 g = abs(fract(q * vec2(3.2, 4.) + .5) - .5);
      float fw = 3. * max(fwidth(q.x), fwidth(q.y));
      float pane = box(q, vec2(0.), vec2(.62, .36), .02) * mix(smoothstep(.03 - fw, .06 + fw, min(g.x, g.y)), 1., smoothstep(.03, .12, fw));
      vec3 sun = mix(vec3(1., .93, .78), vec3(1., .52, .2), warm);
      return c * mix(vec3(1.), vec3(1.05, .86, .7), warm) + pane * sun * 2.6;
    }
    vec3 nightRoom(vec3 r){
      vec2 a = vec2(atan(r.x, r.z) - mouse.x * .35, r.y + mouse.y * .2);
      vec3 c = vec3(.004);
      c += vec3(.62) * smoothstep(.62, .95, r.y);
      c += vec3(3.) * box(a, vec2(.1, .62), vec2(.75, .06), .02);
      c += vec3(1., .36, .13) * (.62 * box(a, vec2(-1.75, .05), vec2(.42, .7), .05) + 2.2 * box(a, vec2(-1.28, .1), vec2(.05, .62), .015));
      c += vec3(.27, .5, 1.) * (.5 * box(a, vec2(1.75, .05), vec2(.4, .7), .05) + 1.8 * box(a, vec2(1.3, 0.), vec2(.04, .6), .015));
      c += vec3(1.6) * (box(a, vec2(-.42, .05), vec2(.03, .45), .02) + box(a, vec2(.52, .02), vec2(.03, .4), .02));
      c += vec3(1., .3, .12) * 1.4 * box(a, vec2(-.3, -.74), vec2(.5, .05), .03);
      return c;
    }
    void main(){
      vec3 v = normalize(V), n = normalize(N), r = reflect(v, n);
      vec3 c = mix(dayRoom(r), nightRoom(r), dark);
      float rim = pow(1. - max(0., dot(n, -v)), 4.);
      c = c * (1. - .25 * rim) + rim * mix(vec3(.25), vec3(.02), dark);
      c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14);
      o = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
    }`);
  const cast = program(`${MOVE}
    layout(location=0) in vec3 p; uniform vec2 sun;
    void main(){ vec3 w = rot * p * size + at; float d = w.z + .42; w = vec3(w.xy + sun * d, -.42); gl_Position = lens(w); }`,
    'out vec4 o; void main(){ o = vec4(1.); }');
  const wall = program(`
    out vec2 uv; void main(){ vec2 q = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = q; gl_Position = vec4(q * 2. - 1., .9999, 1.); }`, `
    in vec2 uv; out vec4 o;
    uniform sampler2D shade, palm; uniform float aspect, time, day, dark, dim; uniform vec2 mouse;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    float pane(vec2 q, float s){ // sunlight through a window, slanted across the wall
      vec2 c = q * vec2(1.55, 1.18), f = abs(fract(c) - .5), h = vec2(.455, .465);
      vec2 e = smoothstep(h + s, h - s, f);
      vec2 b = smoothstep(vec2(2.02, 1.52) + s, vec2(2.02, 1.52) - s, abs(c - vec2(0., .5)));
      return e.x * e.y * b.x * b.y;
    }
    void main(){
      vec2 p = (uv - .5) * vec2(aspect, 1.) * 2.;
      float grain = hash(gl_FragCoord.xy);
      vec2 q = p + mouse * .02;
      q = vec2(q.x - q.y * mix(.36, .95, day), q.y + q.x * mix(-.13, -.05, day)) + vec2(mix(-.1, .55, day), mix(0., -.35, day));
      float light = pane(q, .035 + .02 * day);
      vec2 l = vec2((p.x - aspect) / 2.05 + 1., .5 - p.y * .5);
      l += vec2(mix(0., -.12, day), mix(0., .16, day));
      float away = 1. - clamp(l.x, 0., 1.);
      vec2 s1 = l + vec2(sin(time * .55 + l.y * 2.), cos(time * .43 + l.x * 3.) * 1.3) * .012 * (.3 + away * 1.4);
      vec2 s2 = l + vec2(sin(time * .4 + 2. + l.y * 1.6), cos(time * .33 + 1.)) * .016 * (.3 + away * 1.4);
      float leaf = max(texture(palm, s1).r * .92, texture(palm, s2, 1.).g * .72);
      light *= 1. - leaf;
      float sh = 0.; // the name's own shadow, softened with a small spiral of taps
      float a0 = grain * 6.283;
      for (int i = 0; i < 14; i++){ float f = (float(i) + .5) / 14.; float a = a0 + f * 17.; sh += texture(shade, uv + vec2(cos(a) / aspect, sin(a)) * sqrt(f) * .0125).r; }
      light *= 1. - sh / 14.;
      vec3 low = mix(vec3(.665, .71, .73), vec3(.70, .665, .67), day);
      vec3 high = mix(vec3(.985, .925, .79), vec3(.985, .80, .56), day);
      low *= 1.04 - .10 * length(p) / aspect;
      vec3 c = mix(low, high, light);
      vec3 ember = mix(vec3(.15, .085, .12), vec3(1., .43, .16), light); // the last few minutes of sun
      c = mix(c, ember, smoothstep(0., .5, dark));
      vec3 black = vec3(.022) + vec3(.03, .024, .022) * smoothstep(1.5, 0., length(p - vec2(0., .2)));
      c = mix(c, black, smoothstep(.42, .95, dark));
      o = vec4(c * dim + (grain - .5) * .022, 1.);
    }`);

  gl.useProgram(wall.p);
  const palm = leaves();
  const shade = gl.createTexture(), fbo = gl.createFramebuffer();
  let sw = 1, sh = 1, dpr = Math.min(devicePixelRatio || 1, 1.75);
  const size = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    sw = Math.max(1, Math.round(w * .7)); sh = Math.max(1, Math.round(h * .7));
    gl.bindTexture(gl.TEXTURE_2D, shade);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, sw, sh, 0, gl.RED, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shade, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  /* Each shot: which point of the name to look at (f), where to put it on screen (t, -1 to 1),
     how wide the name is (w, in screen widths), and how it is turned (r). */
  const WIDE = {
    hero: { f: [0, 0], t: [0, .24], w: .8, r: [-.1, -.2, .05] },
    j: { f: [-.37, -.03], t: [.52, 0], w: 1.75, r: [.05, .42, 0] },
    e: { f: [.33, .06], t: [-.58, .04], w: 1.55, r: [-.12, -.35, .06] },
    s: { f: [.06, .0], t: [.55, 0], w: .95, r: [0, .25, 1.32], free: 1 },
    whole: { f: [0, 0], t: [0, 0], w: .86, r: [0, 0, 0] },
    u: { f: [-.05, -.02], t: [-.53, 0], w: .98, r: [.1, -.2, 1.25], free: 1 },
    dot: { f: [-.33, .06], t: [.6, .08], w: 1.62, r: [-.12, .5, .02] },
    end: { f: [0, 0], t: [0, .26], w: .74, r: [-.12, .2, .04] },
  };
  const TALL = {
    hero: { f: [0, 0], t: [0, .36], w: .9, r: [-.1, -.2, .05] },
    j: { f: [-.33, -.02], t: [.05, .44], w: 1.75, r: [.05, .4, 0] },
    e: { f: [-.2, .06], t: [.05, .58], w: 1.7, r: [-.12, -.4, .12] },
    s: { f: [.02, .06], t: [.05, .5], w: 2.1, r: [.12, .38, -.1] },
    whole: { f: [0, 0], t: [0, .1], w: .92, r: [0, 0, 0] },
    u: { f: [.24, .06], t: [0, .52], w: 1.9, r: [.1, -.45, .1] },
    dot: { f: [-.32, .06], t: [0, .56], w: 1.5, r: [-.15, .5, .05] },
    end: { f: [0, 0], t: [0, .3], w: .9, r: [-.12, .2, .04] },
  };
  // the whole name never outgrows a short window; close-ups may
  const widthOf = ({ w, free }) => { const wide = w * vw / vh * 2; return w < 1 && !free ? Math.min(wide, vw > vh ? 2.63 : 2.35) : wide; };
  const fit = (set, { shot, room }) => {
    const s = set[shot];
    if (set === WIDE || !room) return { ...s, w: widthOf(s) };
    const top = 64, space = Math.max(90, room - top - 10) * 2 / vh; // in scene units; the name is about .5 as tall as it is wide
    return { ...s, f: [s.f[0], .03], t: [s.t[0], 1 - top * 2 / vh - space / 2], w: Math.min(widthOf(s), space / .56) };
  };
  const pose = () => {
    const set = matchMedia("(max-width:820px),(max-aspect-ratio:1/1)").matches ? TALL : WIDE, y = scrollY;
    let i = 0;
    while (i < stops.length - 2 && y > stops[i + 1].y) i++;
    const a = fit(set, stops[i]), b = fit(set, stops[i + 1]);
    const k = ease(clamp((y - stops[i].y) / Math.max(1, stops[i + 1].y - stops[i].y)));
    const lerp = (p, q) => p.map((v, n) => mix(v, q[n], k));
    return [...lerp(a.f, b.f), ...lerp(a.t, b.t), mix(a.w, b.w, k), ...lerp(a.r, b.r), night(), clamp(y / Math.max(1, dusk[0]))];
  };

  let now = null, mouse = [0, 0], soft = [0, 0], intro = still.matches ? 1 : 0, last = 0, slow = 0;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || still.matches) return;
    mouse = [e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2];
  }, { passive: true });

  const spin = ([x, y, z]) => {
    const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
    return [c * e, a * f + b * d * e, b * f - a * d * e, -c * f, a * e - b * d * f, b * e + a * d * f, d, -b * c, a * c];
  };
  const draw = (t) => {
    const dt = Math.min(.05, (t - last) / 1000 || .016); last = t;
    const goal = pose(), k = still.matches || !now ? 1 : 1 - Math.exp(-dt * 7);
    now = now ? now.map((v, i) => mix(v, goal[i], k)) : goal;
    soft = soft.map((v, i) => mix(v, mouse[i], still.matches ? 0 : 1 - Math.exp(-dt * 4)));
    intro = Math.min(1, intro + dt / 1.8);
    const open = 1 - (1 - intro) ** 4, aspect = canvas.width / canvas.height, time = still.matches ? 0 : t / 1000;
    const [fx, fy, tx, ty, w, rx, ry, rz, dark, day] = now;
    const wide = w;
    const rot = spin([rx - soft[1] * .1 + Math.sin(time * .5) * .02, ry + soft[0] * .22 + Math.sin(time * .37) * .03 + (1 - open) * 1.1, rz]);
    const f = [fx * wide, fy * wide];
    const at = [tx * aspect - (rot[0] * f[0] + rot[3] * f[1]), ty - (rot[1] * f[0] + rot[4] * f[1]), 0];
    const common = ({ p, u }) => {
      gl.useProgram(p);
      gl.uniformMatrix3fv(u.rot, false, rot); gl.uniform3fv(u.at, at); gl.uniform1f(u.size, wide); gl.uniform1f(u.aspect, aspect);
    };
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, sw, sh);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (dark < .97) {
      common(cast);
      gl.uniform2f(cast.u.sun, mix(.36, .85, day) - soft[0] * .05, mix(-.52, -.2, day) - soft[1] * .05);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(wall.p);
    gl.bindVertexArray(blank);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shade); gl.uniform1i(wall.u.shade, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, palm); gl.uniform1i(wall.u.palm, 1);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1f(wall.u.aspect, aspect); gl.uniform1f(wall.u.time, time); gl.uniform1f(wall.u.day, day); gl.uniform1f(wall.u.dark, dark);
    gl.uniform1f(wall.u.dim, 1); gl.uniform2fv(wall.u.mouse, soft);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
    gl.bindVertexArray(vao);
    common(chrome);
    gl.uniform1f(chrome.u.dark, ease(clamp((dark - .25) / .6))); gl.uniform1f(chrome.u.warm, clamp(day * .6 + dark * 1.6)); gl.uniform2fv(chrome.u.mouse, soft);
    gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
    return dt;
  };

  measure(); size(); paintBar();
  let raf = 0;
  const loop = (t) => {
    const dt = draw(t);
    slow = dt > .03 ? slow + 1 : Math.max(0, slow - 1); // a struggling machine gets fewer pixels, not fewer frames
    if (slow > 24 && dpr > .75) { dpr = Math.max(.75, dpr * .75); slow = 0; size(); }
    raf = still.matches ? 0 : requestAnimationFrame(loop);
  };
  const kick = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(loop); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else kick(); });
  addEventListener('scroll', kick, { passive: true });
  still.addEventListener('change', kick);
  new ResizeObserver(() => { measure(); size(); paintBar(); if (still.matches) kick(); }).observe(document.body);
  addEventListener('resize', () => { measure(); size(); kick(); });
  document.fonts.ready.then(() => { measure(); kick(); });
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); flat(); });
  kick();
};
const flat = () => { canvas.hidden = true; canvas.style.display = 'none'; document.body.classList.add('flat'); };
measure(); paintBar();
try { if (!gl) throw new Error('no WebGL2'); start(); } catch (e) { console.warn(e.message); flat(); }
}
