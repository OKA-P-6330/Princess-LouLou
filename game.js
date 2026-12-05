'use strict';
(() => {
// =====================================================================
//  Prinzessin Loulous Weihnachtsmarkt – ein Adventskalender-Spiel
//  Alles wird im Code gezeichnet (480 × 270 Pixel, hochskaliert).
// =====================================================================
const W = 480, H = 270;
const CFG = window.KALENDER || {};
const YEAR = CFG.jahr || 2026;
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const wrap = document.getElementById('wrap');
const $ = id => document.getElementById(id);

function resize() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  const si = (Math.floor(s) / s > 0.86) ? Math.floor(s) : s;
  wrap.style.width = W * si + 'px';
  wrap.style.height = H * si + 'px';
  wrap.style.setProperty('--s', si * 0.8);
}
addEventListener('resize', resize); resize();

// ---------------------------------------------------------------- Helfer
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rnd = mulberry32(20261201);
function hash2(x, y, s) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, y, sc, s) {
  const fx = x / sc, fy = y / sc, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
  const a = hash2(ix, iy, s), b = hash2(ix + 1, iy, s), c = hash2(ix, iy + 1, s), d = hash2(ix + 1, iy + 1, s);
  const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
function R(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
function P(g, x, y, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); }
function circ(g, cx, cy, r, c) { g.fillStyle = c; for (let dy = -r; dy <= r; dy++) { const hw = Math.floor(Math.sqrt(r * r - dy * dy + r * 0.5)); g.fillRect(Math.round(cx - hw), Math.round(cy + dy), hw * 2 + 1, 1); } }
function ell(g, cx, cy, rx, ry, c) { g.fillStyle = c; for (let dy = -ry; dy <= ry; dy++) { const hw = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry + 0.5)))); g.fillRect(Math.round(cx - hw), Math.round(cy + dy), hw * 2 + 1, 1); } }
function pmap(g, rows, pal, x, y, flip) {
  for (let j = 0; j < rows.length; j++) { const row = rows[j]; for (let i = 0; i < row.length; i++) { const c = pal[row[i]]; if (!c) continue; g.fillStyle = c; g.fillRect(Math.round(flip ? x + row.length - 1 - i : x + i), Math.round(y + j), 1, 1); } }
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Glühen (weicher Lichtkreis, additiv)
const glowCache = {};
function glowSprite(rgb, r) {
  const k = rgb + '|' + r; if (glowCache[k]) return glowCache[k];
  const [c, g] = canvas(r * 2, r * 2);
  const gr = g.createRadialGradient(r, r, 0, r, r, r);
  gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},.45)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); glowCache[k] = c; return c;
}
function glow(g, x, y, r, rgb, a, sy = 1) {
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = clamp(a, 0, 1);
  g.drawImage(glowSprite(rgb, r), Math.round(x - r), Math.round(y - r * sy), r * 2, Math.round(r * 2 * sy));
  g.restore();
}
const WARM = '255,180,90', GOLD = '255,215,130', PINK = '255,140,200', CANDLE = '255,170,70';

// ---------------------------------------------------------------- Pixel-Schrift 3×5
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', 'Ü': '101000101101111', 'Ä': '101010111101101', 'Ö': '101000111101111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110',
  6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  '!': '010010010000010', '.': '000000000000010', '-': '000000111000000', ':': '000010000010000', '?': '110001010000010', ' ': '000000000000000',
  '♥': '000101111111010', '&': '010101010101011'
};
function txtW(s, sc = 1) { return (s.length * 4 - 1) * sc; }
function txt(g, s, x, y, c, sc = 1, shadow) {
  s = String(s).toUpperCase();
  if (shadow) txt(g, s, x, y + sc, shadow, sc);
  g.fillStyle = c;
  for (let i = 0; i < s.length; i++) {
    const f = FONT[s[i]] || FONT[' '];
    for (let k = 0; k < 15; k++) if (f[k] === '1') g.fillRect(Math.round(x + i * 4 * sc + (k % 3) * sc), Math.round(y + Math.floor(k / 3) * sc), sc, sc);
  }
}
function txtC(g, s, cx, y, c, sc = 1, shadow) { txt(g, s, Math.round(cx - txtW(s, sc) / 2), y, c, sc, shadow); }

// ---------------------------------------------------------------- Datum & Speicher
const params = new URLSearchParams(location.search);
const TEST = params.has('test');
function todayZurich() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Zurich', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const get = t => +parts.find(p => p.type === t).value;
  return { y: get('year'), m: get('month'), d: get('day') };
}
let unlocked = 0;
const today = todayZurich();
if (TEST) unlocked = clamp(parseInt(params.get('test'), 10) || 0, 0, 24);
else if (today.y > YEAR) unlocked = 24;
else if (today.y === YEAR && today.m === 12) unlocked = Math.min(24, today.d);
const SAVE_KEY = TEST ? 'loulou_found_test' : 'loulou_found_' + YEAR;
let found = new Set();
try { found = new Set(JSON.parse(localStorage.getItem(SAVE_KEY) || '[]')); } catch (e) {}
function saveFound() { try { localStorage.setItem(SAVE_KEY, JSON.stringify([...found])); } catch (e) {} }

// =====================================================================
//  Loulou (Sprites 15 × 22)
// =====================================================================
const PAL_L = { K: '#2a1426', H: '#f0cd82', h: '#fff1c4', G: '#c8964e', S: '#f7cfb0', s: '#d98f78', E: '#2f5866', B: '#ff96b4', Y: '#ffd34d', y: '#d4971e', R: '#ff3f7f',
  P: '#ff8cc6', p: '#df559c', L: '#ffc8e6', W: '#fff4fb', F: '#a8306b' };
const L_DOWN = [
  '....Y..Y..Y....', '....YYYRYYY....', '...KyyyyyyyK...', '..KHHHHGHHHHK..', '.KHhHHHGHHHhHK.', '.KHHSSSSSSSHHK.', '.KHSSSSSSSSSHK.',
  '.KHSSESSSESSHK.', '.KHSBSSSSSBSHK.', '.KHHSSSsSSSHHK.', '.KHHHKSSSKHHHK.', '.KHHHLLPLLHHHK.', '.KHhHPPLPPHhHK.', '.KHSHPPPPPHSHK.',
  '.KGSPPPPPPPSGK.', '..KHPPPPPPPHK..', '..KPPpPPPpPPK..', '.KPPpPPPPPpPPK.', '.KPpPPPPPPPpPK.', '.KLWLWLWLWLWLK.', '..KKKKKKKKKKK..'];
const L_UP = [
  '....Y..Y..Y....', '....YYYYYYY....', '...KyyyyyyyK...', '..KHHHHGHHHHK..', '.KHhHHHGHHHhHK.', '.KHHHHHGHHHHHK.', '.KHHhHHHHHHhHK.',
  '.KHHHHHHHHHHHK.', '.KHHhHHHHHHHHK.', '.KHHHHHHHhHHHK.', '.KHHHHHHHHHHHK.', '.KHhHHHHHHHHHK.', '.KHHHHHHHHhHHK.', '.KSHHHHhHHHHSK.',
  '..KSHGHHHGHSK..', '...KPHWWWHPK...', '..KPPpPPPpPPK..', '.KPPpPPPPPpPPK.', '.KPpPPPPPPPpPK.', '.KLWLWLWLWLWLK.', '..KKKKKKKKKKK..'];
const L_SIDE = [
  '.....Y..Y..Y...', '.....YYYRYYY...', '....KyyyyyyyK..', '...KHHHHHHHHHK.', '..KHHHHHHHhhHHK', '..KHHHHHHSSSSK.', '..KHHHHHSSSESK.',
  '..KHHHHHSSBSSK.', '..KHHHHHHSSsK..', '..KHHHHHKSSK...', '..KHHHHKLPPK...', '..KHHHKPLLPK...', '..KHHKPPSPPK...', '..KHhKPPSPPK...',
  '...KGKPPPPPK...', '...KPPPPPPPPK..', '...KPpPPPPpPK..', '..KPPpPPPPPpPK.', '..KPpPPPPPPpPK.', '..KLWLWLWLWLWK.', '...KKKKKKKKKK..'];
const FEET = { stand: '.....FF.FF.....', a: '.....FF..FF....', b: '....FF..FF.....' };
const FEET_S = { stand: '.....FF.FF.....', a: '....FF....FF...', b: '......FFFF.....' };

const player = { x: 240, y: 228, dir: 'down', moving: false, anim: 0, trail: 0 };
const PAL_GLAM = Object.assign({}, PAL_L, { H: '#f6d68e', h: '#fff6d8', G: '#d9a45a' });
const curlCache = new Map();
function curly(rows) {
  if (curlCache.has(rows)) return curlCache.get(rows);
  const out = rows.map((r, j) => j < 3 ? r : r.split('').map((c, i) => c === 'H' && (i + j * 2) % 5 === 0 ? 'h' : (c === 'H' && (i + j * 2) % 5 === 2 ? 'G' : c)).join(''));
  curlCache.set(rows, out); return out;
}
function drawPlayer(g, t) {
  const x = Math.round(player.x - 7), bob = player.moving ? (Math.floor(player.anim * 8) % 2) : 0;
  const y = Math.round(player.y - 22) - bob;
  ell(g, player.x, player.y, 6, 1, 'rgba(10,5,20,.45)');
  const step = player.moving ? (Math.floor(player.anim * 8) % 4) : -1;
  const fk = step === -1 ? 'stand' : (step % 2 === 0 ? 'stand' : (step === 1 ? 'a' : 'b'));
  let rows, flip = false, feet;
  if (player.dir === 'up') { rows = L_UP; feet = FEET[fk]; }
  else if (player.dir === 'down') { rows = L_DOWN; feet = FEET[fk]; }
  else { rows = L_SIDE; flip = player.dir === 'left'; feet = FEET_S[fk]; }
  const glam = found.has(24);
  pmap(g, glam ? curly(rows) : rows, glam ? PAL_GLAM : PAL_L, x, y, flip);
  pmap(g, [feet], PAL_L, x, y + 21 + bob, flip);
  if (glam) {
    for (let i = 0; i < 2; i++) { const ph = (t * 0.9 + i * 0.5) % 1; if (ph < 0.25) { const sx = x + (i ? 2 : 11) + (flip ? 1 : 0), sy = y + 6 + i * 5; g.globalAlpha = 1 - ph * 4; P(g, sx, sy, '#ffffff'); P(g, sx - 1, sy, '#ffe8f4'); P(g, sx + 1, sy, '#ffe8f4'); P(g, sx, sy - 1, '#ffe8f4'); P(g, sx, sy + 1, '#ffe8f4'); g.globalAlpha = 1; } }
    glow(g, player.x, y + 10, 10, '255,220,200', 0.12);
  }
  // Krone funkelt
  const tw = Math.sin(t * 3.1) * 0.5 + 0.5;
  glow(g, player.x + (flip ? -1 : (player.dir === 'right' ? 1 : 0)), y + 1, 6, GOLD, 0.25 + tw * 0.2);
}

// =====================================================================
//  Szenen
// =====================================================================
const scenes = {};
function newScene(id, bounds) {
  const s = { id, bounds, solids: [], ents: [], interact: [], glows: [], flames: [], steam: [], bulbs: [], bg: null, decoDyn: [] };
  scenes[id] = s; return s;
}
function addSolid(s, x, y, w, h) { s.solids.push({ x, y, w, h }); }

// Lichterkette entlang einer Kurve
const BULB_COLS = ['255,210,120', '255,150,70', '255,95,95', '255,240,190', '255,180,110', '255,120,170'];
function bulbString(s, x0, y0, x1, y1, sag, gap = 7, wireCol = '#120d1c', g) {
  const n = Math.max(2, Math.round(Math.abs(x1 - x0)));
  let last = -999, idx = 0;
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = lerp(x0, x1, u), y = lerp(y0, y1, u) + sag * 4 * u * (1 - u);
    if (g) P(g, x, y, wireCol);
    if (i - last >= gap) { last = i; s.bulbs.push({ x: Math.round(x), y: Math.round(y) + 1, c: BULB_COLS[(idx + Math.floor(rnd() * 2)) % BULB_COLS.length], ph: rnd() * 6.28, sp: 1 + rnd() * 2, i: idx++ }); }
  }
}
function drawBulbs(g, s, t) {
  for (const b of s.bulbs) {
    const chase = 0.5 + 0.5 * Math.sin(t * 2.2 - b.i * 0.55);
    const fl = 0.75 + 0.25 * Math.sin(t * b.sp * 3 + b.ph);
    const br = clamp(0.45 + chase * 0.55, 0, 1) * fl;
    glow(g, b.x, b.y, 6, b.c, 0.38 * br);
    g.globalAlpha = 0.55 + br * 0.45; P(g, b.x, b.y, `rgb(${b.c})`); g.globalAlpha = 1;
  }
}

// =====================================================================
//  MARKT
// =====================================================================
const market = newScene('market', { x0: 6, x1: 474, y0: 172, y1: 264 });
const STALLS = [
  { id: 0, x: 8, name: 'GLÜHWEIN', aw: ['#b8283a', '#f3e6d2'], kind: 'gluehwein', cat: '#e08a3c' },
  { id: 1, x: 92, name: 'LEBKUCHEN', aw: ['#2f6b3f', '#f3e6d2'], kind: 'lebkuchen', cat: '#9a98ae' },
  { id: 2, x: 312, name: 'KERZEN', aw: ['#c98f2a', '#6a2a5e'], kind: 'kerzen', cat: '#f0e4d0' },
  { id: 3, x: 396, name: 'SPIELZEUG', aw: ['#3a4f9a', '#f3e6d2'], kind: 'spielzeug', cat: '#2e2838' },
];
const SW = 76;

function drawSky(g) {
  const cols = ['#06051a', '#0a0822', '#0f0c2b', '#151034', '#1c153d', '#261a46', '#31204e'];
  for (let y = 0; y < 128; y++) {
    const t = (y / 128) * (cols.length - 1), i = Math.floor(t), f = t - i;
    for (let x = 0; x < W; x++) {
      const c = f > BAYER[(y % 4) * 4 + (x % 4)] ? cols[Math.min(i + 1, cols.length - 1)] : cols[i];
      g.fillStyle = c; g.fillRect(x, y, 1, 1);
    }
  }
  for (let i = 0; i < 110; i++) {
    const x = Math.floor(rnd() * W), y = Math.floor(rnd() * 90), r = rnd();
    P(g, x, y, r > 0.9 ? '#d8d4ff' : r > 0.6 ? '#8f8ac4' : '#56518a');
  }
  // Mond
  const mx = 420, my = 32;
  const gr = g.createRadialGradient(mx, my, 4, mx, my, 46);
  gr.addColorStop(0, 'rgba(235,225,200,.28)'); gr.addColorStop(1, 'rgba(235,225,200,0)');
  g.fillStyle = gr; g.fillRect(mx - 46, my - 46, 92, 92);
  circ(g, mx, my, 10, '#d9cba4'); circ(g, mx - 1, my - 1, 9, '#f2e8c8');
  circ(g, mx + 3, my + 2, 2, '#ddd0aa'); circ(g, mx - 4, my - 3, 1, '#ddd0aa'); P(g, mx + 1, my - 5, '#ddd0aa'); P(g, mx - 3, my + 4, '#ddd0aa');
}
function drawMountains(g) {
  const ridge = (base, amp, sc, seed) => x => base - amp * (0.55 * vnoise(x, 0, sc, seed) + 0.3 * vnoise(x, 0, sc / 2.3, seed + 1) + 0.15 * vnoise(x, 0, sc / 5, seed + 2));
  const r1 = ridge(104, 56, 70, 11), r2 = ridge(112, 30, 45, 21);
  for (let x = 0; x < W; x++) {
    const y1 = Math.round(r1(x));
    for (let y = y1; y < 128; y++) P(g, x, y, y - y1 < 4 && y1 < 76 ? '#4a4680' : y - y1 < 9 && y1 < 70 ? '#38356a' : '#1d1940');
    const y2 = Math.round(r2(x));
    for (let y = y2; y < 128; y++) P(g, x, y, y - y2 < 2 ? '#2b2654' : '#16122f');
  }
}
function drawTown(g) {
  const col = '#0f0c24', win = ['#ffc861', '#ff9e4a', '#ffdf9a'];
  let x = -4;
  while (x < W) {
    const w = 12 + Math.floor(rnd() * 16), h = 14 + Math.floor(rnd() * 16), top = 120 - h;
    R(g, x, top, w, 128 - top, col);
    const peak = 6 + Math.floor(rnd() * 6);
    for (let i = 0; i < peak; i++) R(g, x + i * (w / 2) / peak, top - i, w - 2 * i * (w / 2) / peak, 1, col);
    for (let i = 0; i < peak; i += 2) { P(g, x + w / 2 - 1 - i * 0.8, top - peak + i + 1, '#3d3a68'); }
    if (rnd() > 0.4) R(g, x + w - 5, top - peak + 1, 2, 4, col);
    for (let wy = top + 3; wy < 118; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 4) {
      if (rnd() > 0.62) R(g, wx, wy, 2, 2, win[Math.floor(rnd() * 3)]);
    }
    x += w + Math.floor(rnd() * 3) - 1;
  }
  // Kirche
  const cx = 196; R(g, cx - 6, 56, 12, 72, col);
  for (let i = 0; i < 26; i++) R(g, cx - 6 + i * 6 / 26, 56 - i, 12 - i * 12 / 26, 1, col);
  circ(g, cx, 66, 3, '#ffe7a6'); P(g, cx, 64, '#5a3a1a'); P(g, cx, 65, '#5a3a1a'); P(g, cx + 1, 66, '#5a3a1a');
  R(g, cx - 2, 76, 4, 6, '#ffb860'); R(g, cx - 1, 31, 2, 3, '#ffd34d');
  // Schnee vorne
  for (let x2 = 0; x2 < W; x2++) for (let y = 120; y < 172; y++) {
    const n = vnoise(x2, y, 9, 5);
    const t = (y - 120) / 52;
    P(g, x2, y, n + t * 0.5 > 0.95 ? '#6f70a4' : n + t * 0.4 > 0.6 ? '#53548a' : '#3e3e72');
  }
}
function drawGround(g) {
  for (let y = 166; y < H; y++) for (let x = 0; x < W; x++) {
    const n = vnoise(x, y, 30, 1) * 0.7 + vnoise(x, y, 8, 2) * 0.3;
    const edge = Math.pow(Math.abs(x - 240) / 240, 2) * 0.45 + (y > 244 ? (y - 244) / 26 * 0.6 : 0) + (y < 182 ? (182 - y) / 16 * 0.3 : 0) - 0.08;
    const v = n + edge;
    let c;
    if (v > 0.8) c = '#9da2d0'; else if (v > 0.68) c = '#7c80b2'; else if (v > 0.6) c = '#55578a';
    else {
      const row = Math.floor(y / 4), off = (row % 2) * 3;
      if (y % 4 === 0 || (x + off) % 7 === 0) c = '#1c1830';
      else { const h = hash2(Math.floor((x + off) / 7), row, 9); c = h > 0.66 ? '#3d3658' : h > 0.33 ? '#352f4f' : '#2f2a47'; if (y % 4 === 1 && h > 0.5) c = '#463f64'; }
    }
    P(g, x, y, c);
  }
}

function stallGeom(s) {
  const x = s.x, cx = x + SW / 2;
  return { x, cx, top: 126, bot: 166, ox: x + 5, ow: 44, oy: 134, oh: 19, dx: x + 54, dw: 16, dy: 137 };
}
function drawStall(g, s, scene) {
  const G = stallGeom(s), { x, cx, top, bot } = G, k = (SW / 2 + 12) / 45;
  // Körper aus Brettern
  for (let i = 0; i < SW; i += 4) { R(g, x + i, top, 4, bot - top, (i / 4) % 2 ? '#5d3420' : '#673a24'); R(g, x + i, top, 1, bot - top, '#47271a'); }
  R(g, x, bot - 3, SW, 3, '#3a2015'); R(g, x - 1, top, 1, bot - top, '#2a160e'); R(g, x + SW, top, 1, bot - top, '#2a160e');
  // Theke / Öffnung
  const { ox, ow, oy, oh } = G;
  R(g, ox - 1, oy - 1, ow + 2, oh + 2, '#2a140c');
  for (let yy = 0; yy < oh; yy++) R(g, ox, oy + yy, ow, 1, yy < 4 ? '#8c4520' : yy < 10 ? '#b25c27' : '#cf7630');
  R(g, ox, oy + 8, ow, 1, '#6a3216');
  drawStallGoods(g, s, G, scene);
  R(g, ox - 3, oy + oh, ow + 6, 4, '#94603a'); R(g, ox - 3, oy + oh, ow + 6, 1, '#c48a55'); R(g, ox - 3, oy + oh + 4, ow + 6, 1, '#3a2015');
  // Markise
  for (let i = 0; i < ow + 6; i++) {
    const c = Math.floor(i / 4) % 2 ? s.aw[1] : s.aw[0];
    R(g, ox - 3 + i, oy - 5, 1, 5, c);
    if (i % 4 !== 3) P(g, ox - 3 + i, oy, c);
    if (i % 4 === 1 || i % 4 === 2) P(g, ox - 3 + i, oy + 1, c);
  }
  R(g, ox - 3, oy - 6, ow + 6, 1, '#3a2015');
  // Tür
  const { dx, dw, dy } = G;
  R(g, dx - 1, dy - 1, dw + 2, bot - dy - 2, '#2a140c');
  R(g, dx, dy, dw, bot - dy - 3, '#4b2817');
  for (let i = 3; i < dw; i += 4) R(g, dx + i, dy, 1, bot - dy - 3, '#3e2113');
  R(g, dx + 3, dy + 3, 10, 7, '#2a140c'); R(g, dx + 4, dy + 4, 8, 5, '#ffcf7a'); R(g, dx + 7, dy + 4, 1, 5, '#7a4a22'); R(g, dx + 4, dy + 6, 8, 1, '#7a4a22');
  scene.glows.push({ x: dx + 8, y: dy + 6, r: 9, c: WARM, a: 0.35 });
  P(g, dx + 12, dy + 17, '#ffd34d'); P(g, dx + 12, dy + 18, '#c08a20');
  // Türkranz
  for (let a = 0; a < 6.28; a += 0.3) { const px = dx + 8 + Math.cos(a) * 4, py = dy + 17 + Math.sin(a) * 4; P(g, px, py, rnd() > 0.3 ? '#2b6a3e' : '#1d4a2c'); }
  P(g, dx + 6, dy + 14, '#e03a4a'); P(g, dx + 10, dy + 19, '#e03a4a'); R(g, dx + 7, dy + 21, 3, 2, '#d12a3c'); P(g, dx + 8, dy + 23, '#a01c2c');
  // Giebel, Dach & Schnee
  for (let yy = 83; yy <= 129; yy++) {
    const sn = (yy - 83) * k, rf = (yy - 87) * k, gb = (yy - 92) * k;
    for (let dx2 = -Math.ceil(sn); dx2 <= Math.ceil(sn); dx2++) {
      const a = Math.abs(dx2 + 0.5);
      let c = null;
      if (yy <= 126 && a <= gb) c = (yy % 3 === 0) ? '#46271a' : ((Math.floor((dx2 + 40) / 9) % 2) ? '#56301e' : '#5c3420');
      else if (a <= rf) c = '#341c12';
      else if (a <= sn) c = (a > sn - 1.2) ? '#f2f4ff' : (a > rf + 2 ? '#dfe3fb' : '#aeb3df');
      if (c) P(g, cx + dx2, yy, c);
    }
  }
  // Eiszapfen
  for (const side of [-1, 1]) {
    const ex = cx + side * 46;
    for (let i = 0; i < 8; i++) { const ix = ex - side * i * 2, len = 1 + Math.floor(hash2(ix, 3, s.id) * 4); R(g, ix, 130, 1, len, '#cfe2ff'); }
  }
  // Tannengirlande unter dem Dach
  for (let yy = 92; yy <= 127; yy++) {
    const e = (yy - 92) * k;
    for (const side of [-1, 1]) { const px = Math.round(cx + side * e); P(g, px, yy + 1, (yy % 2) ? '#24573a' : '#1a4029'); P(g, px - side, yy + 2, '#1a4029'); }
  }
  for (let yy = 96; yy <= 126; yy += 5) {
    const e = (yy - 92) * k;
    for (const side of [-1, 1]) scene.bulbs.push({ x: Math.round(cx + side * e), y: yy + 2, c: BULB_COLS[(yy + side + 6) % BULB_COLS.length], ph: rnd() * 6.28, sp: 1 + rnd() * 2, i: yy / 5 + (side > 0 ? 0 : 6) });
  }
  // Schild
  const sw = 44, sx = cx - sw / 2, sy = 114;
  R(g, sx - 1, sy - 1, sw + 2, 11, '#c8924a'); R(g, sx, sy, sw, 9, '#3a1f14');
  txtC(g, s.name, cx, sy + 2, '#ffd78a', 1, '#1a0c06');
  R(g, cx - 12, sy - 4, 1, 3, '#2a140c'); R(g, cx + 11, sy - 4, 1, 3, '#2a140c');
  // Schnee am Fuss
  for (let i = -2; i < SW + 3; i++) { const h = 1 + Math.floor(vnoise(x + i, 0, 6, s.id + 30) * 4); R(g, x + i, bot - h + 1, 1, h, h > 2 ? '#c4c8ea' : '#9a9ecc'); }
  // Laterne in der Theke
  scene.glows.push({ x: ox + ow / 2, y: oy + 8, r: 26, c: WARM, a: 0.45, fl: 1 });
  scene.glows.push({ x: ox + ow / 2, y: 178, r: 44, c: WARM, a: 0.28, sy: 0.35, fl: 1 });
  // Tür-Interaktion
  scene.interact.push({ kind: 'door', stall: s.id, zone: { x: dx - 4, y: 168, w: dw + 8, h: 14 }, bx: dx + dw / 2, by: dy - 2 });
  addSolid(scene, x - 6, 120, SW + 12, 52);
}
function drawStallGoods(g, s, G, scene) {
  const { ox, ow, oy, oh } = G, shelf = oy + 8, ctr = oy + oh;
  if (s.kind === 'gluehwein') {
    for (let i = 0; i < 6; i++) { const mx = ox + 3 + i * 7; R(g, mx, shelf - 4, 4, 4, i % 2 ? '#e8e0d0' : '#b8283a'); P(g, mx + 4, shelf - 3, '#7a1a26'); }
    R(g, ox + 3, ctr - 7, 12, 7, '#b0602a'); R(g, ox + 3, ctr - 7, 12, 1, '#e09a50'); R(g, ox + 5, ctr - 9, 8, 2, '#8a4a20');
    for (let i = 0; i < 3; i++) { const mx = ox + 22 + i * 7; R(g, mx, ctr - 4, 4, 4, '#b8283a'); P(g, mx + 1, ctr - 3, '#ffffff'); P(g, mx + 4, ctr - 3, '#7a1a26'); }
    scene.steam.push({ x: ox + 9, y: ctr - 10, rate: 0.12 });
  } else if (s.kind === 'lebkuchen') {
    for (let i = 0; i < 5; i++) { const hx = ox + 3 + i * 9; R(g, hx + 3, oy, 1, 2, '#e03a4a'); pmap(g, ['.xx.xx.', 'xxxxxxx', 'xwxwxwx', '.xxxxx.', '..xxx..', '...x...'], { x: '#8a4a22', w: '#fff3e0' }, hx, oy + 2); }
    for (let i = 0; i < 5; i++) { const hx = ox + 3 + i * 9; circ(g, hx + 3, ctr - 2, 2, i % 2 ? '#a0602e' : '#c88a50'); P(g, hx + 3, ctr - 3, '#fff3e0'); }
  } else if (s.kind === 'kerzen') {
    for (let i = 0; i < 8; i++) { const kx = ox + 3 + i * 5, h = 3 + (i % 3); R(g, kx, shelf - h, 2, h, ['#f3e2c0', '#d8344c', '#e8b23a', '#7a2a6a'][i % 4]); scene.flames.push({ x: kx, y: shelf - h - 1, s: 0 }); }
    for (let i = 0; i < 5; i++) { const kx = ox + 4 + i * 8, h = 5 + (i % 2) * 3; R(g, kx, ctr - h, 3, h, ['#f3e2c0', '#d8344c', '#e8b23a'][i % 3]); scene.flames.push({ x: kx + 1, y: ctr - h - 1, s: 0 }); }
  } else {
    R(g, ox + 3, shelf - 5, 5, 5, '#d8344c'); R(g, ox + 9, shelf - 5, 5, 5, '#e8b23a'); R(g, ox + 15, shelf - 5, 5, 5, '#3a6ab8'); txt(g, 'A', ox + 4, shelf - 5, '#fff');
    circ(g, ox + 30, shelf - 3, 2, '#9a6a3a'); circ(g, ox + 28, shelf - 6, 1, '#9a6a3a'); circ(g, ox + 32, shelf - 6, 1, '#9a6a3a');
    R(g, ox + 37, shelf - 6, 3, 6, '#b8283a'); R(g, ox + 37, shelf - 7, 3, 1, '#2a1a3a');
    R(g, ox + 4, ctr - 4, 14, 3, '#3a4f9a'); circ(g, ox + 6, ctr - 1, 1, '#2a1a1a'); circ(g, ox + 15, ctr - 1, 1, '#2a1a1a'); R(g, ox + 14, ctr - 7, 3, 3, '#d8344c');
    R(g, ox + 26, ctr - 5, 6, 5, '#2f6b3f'); R(g, ox + 28, ctr - 5, 2, 5, '#e8b23a'); R(g, ox + 35, ctr - 4, 6, 4, '#7a2a6a'); R(g, ox + 37, ctr - 4, 2, 4, '#e8b23a');
  }
}

// ----------------------------------------------------- Weihnachtsbaum
const TREE = { cx: 240, base: 178 };
const treeLights = [];
const [treeC, treeG] = canvas(90, 120);
(function buildTree() {
  const g = treeG, cx = 45;
  const tiers = [[14, 30, 4, 11], [24, 44, 8, 17], [36, 60, 12, 24], [50, 78, 16, 31], [64, 96, 20, 38]];
  for (const [y0, y1, w0, w1] of tiers) {
    for (let y = y0; y <= y1; y++) {
      const t = (y - y0) / (y1 - y0), hw = Math.round(lerp(w0 * 0.3, w1, t));
      const jag = (y > y1 - 3) ? (y - (y1 - 3)) : 0;
      for (let dx = -hw; dx <= hw; dx++) {
        if (jag && ((dx + 40) % 4) < jag) continue;
        const shade = dx / (hw + 1);
        const n = hash2(dx + 50, y, 4);
        let c = shade < -0.35 ? '#2d6a4a' : shade < 0.25 ? '#1f4d36' : '#163a29';
        if (n > 0.88) c = '#0f2a1d';
        if (t < 0.12 && n > 0.7) c = '#c8cff0';
        P(g, cx + dx, y, c);
      }
      if (t > 0.92) for (let dx = -hw; dx <= hw; dx += 1) if (hash2(dx, y, 8) > 0.8 && ((dx + 40) % 4) >= jag) P(g, cx + dx, y - 1, '#e6eaff');
    }
  }
  R(g, cx - 4, 96, 8, 7, '#4a2a18'); R(g, cx - 4, 96, 2, 7, '#6a3d22');
  R(g, cx - 9, 102, 18, 10, '#8a4a28'); R(g, cx - 9, 102, 18, 2, '#b06a3a'); R(g, cx - 9, 106, 18, 1, '#5a2e16'); R(g, cx - 1, 102, 2, 10, '#d8344c');
  // Kugeln
  const orn = ['#d8344c', '#e8b23a', '#ff8cc6', '#c8d0ff'];
  for (let i = 0; i < 30; i++) {
    const y = 18 + Math.floor(rnd() * 76), tier = tiers.find(t => y >= t[0] && y <= t[1]) || tiers[4];
    const t = (y - tier[0]) / (tier[1] - tier[0]), hw = lerp(tier[2] * 0.3, tier[3], t) - 3;
    const x = cx + Math.round((rnd() * 2 - 1) * hw), c = orn[i % 4];
    R(g, x, y, 2, 2, c); P(g, x, y, '#ffffff');
  }
  // Lichter auf Girlanden-Spirale
  for (let i = 0; i < 60; i++) {
    const u = i / 60, y = 16 + u * 80, tier = tiers.find(t => y >= t[0] && y <= t[1]) || tiers[4];
    const t = (y - tier[0]) / (tier[1] - tier[0]), hw = lerp(tier[2] * 0.3, tier[3], t) - 1;
    const x = cx + Math.sin(u * 30) * hw;
    if (Math.cos(u * 30) < -0.2) continue;
    treeLights.push({ x: Math.round(x) - 45, y: Math.round(y) - 120, c: BULB_COLS[i % BULB_COLS.length], ph: rnd() * 6, sp: 1 + rnd() * 2, i });
  }
})();
const STAR = ['....y....', '...yYy...', 'yyyYWYyyy', '.yYYWYYy.', '..yYYYy..', '.yYy.yYy.', 'yy.....yy'];
function drawPresents(g, x, y) {
  const box = (bx, by, w, h, c, rb) => { R(g, bx, by, w, h, c); R(g, bx, by, w, 1, 'rgba(255,255,255,.25)'); R(g, bx + Math.floor(w / 2), by, 1, h, rb); R(g, bx, by + Math.floor(h / 2), w, 1, rb); P(g, bx + Math.floor(w / 2) - 1, by - 1, rb); P(g, bx + Math.floor(w / 2) + 1, by - 1, rb); };
  box(x, y - 8, 10, 8, '#b8283a', '#ffd34d'); box(x + 9, y - 6, 8, 6, '#2f6b3f', '#f3e6d2'); box(x + 3, y - 13, 7, 5, '#ff8cc6', '#fff4fb');
}
market.ents.push({ y: TREE.base, draw: (g, t) => {
  g.drawImage(treeC, TREE.cx - 45, TREE.base - 112);
  drawPresents(g, TREE.cx - 26, TREE.base); drawPresents(g, TREE.cx + 10, TREE.base + 1);
  for (const b of treeLights) {
    const br = 0.5 + 0.5 * Math.sin(t * 1.8 + b.ph + b.i * 0.3);
    const x = TREE.cx + b.x, y = TREE.base + 8 + b.y;
    glow(g, x, y, 5, b.c, 0.35 * br + 0.1); g.globalAlpha = 0.6 + 0.4 * br; P(g, x, y, `rgb(${b.c})`); g.globalAlpha = 1;
  }
  const sp = 0.75 + 0.25 * Math.sin(t * 2);
  glow(g, TREE.cx, TREE.base - 104, 22, GOLD, 0.45 * sp); glow(g, TREE.cx, TREE.base - 104, 8, '255,250,220', 0.6 * sp);
  pmap(g, STAR, { y: '#d4971e', Y: '#ffd34d', W: '#fffbe0' }, TREE.cx - 4, TREE.base - 108);
} });
addSolid(market, TREE.cx - 28, TREE.base - 12, 56, 15);

// ----------------------------------------------------- Laternen
function lampEnt(scene, x, base) {
  scene.ents.push({ y: base, draw: (g, t) => {
    ell(g, x, base, 5, 1, 'rgba(10,5,20,.5)');
    R(g, x - 3, base - 3, 6, 3, '#1a1626'); R(g, x - 1, base - 44, 2, 41, '#221d33'); R(g, x - 1, base - 44, 1, 41, '#3a3450');
    R(g, x - 2, base - 30, 4, 1, '#3a3450');
    R(g, x - 4, base - 53, 8, 9, '#1a1626'); R(g, x - 3, base - 52, 6, 7, '#ffd98a'); R(g, x - 1, base - 52, 2, 7, '#fff2c8');
    R(g, x - 5, base - 55, 10, 2, '#1a1626'); R(g, x - 1, base - 57, 2, 2, '#1a1626'); R(g, x - 5, base - 56, 10, 1, '#e6eaff');
    R(g, x - 3, base - 27, 6, 3, '#d12a3c'); P(g, x - 3, base - 24, '#a01c2c'); P(g, x + 2, base - 24, '#a01c2c');
    for (let i = 0; i < 5; i++) P(g, x - 2 + i, base - 28, '#2b6a3e');
    const side = x < 240 ? -1 : 1, ax = side < 0 ? x - 16 : x + 1;
    R(g, ax, base - 40, 15, 1, '#221d33'); R(g, side < 0 ? x - 16 : x + 15, base - 41, 1, 3, '#221d33');
    drawBanner(g, side < 0 ? x - 15 : x + 2, base - 38, t, side);
    const f = 0.85 + 0.15 * Math.sin(t * 9 + x) * Math.sin(t * 3.7);
    glow(g, x, base - 48, 30, WARM, 0.42 * f); glow(g, x, base - 48, 9, '255,240,200', 0.5 * f);
    glow(g, x, base + 2, 30, WARM, 0.22 * f, 0.35);
  } });
  addSolid(scene, x - 3, base - 3, 6, 4);
}
lampEnt(market, 188, 182); lampEnt(market, 292, 182);

// ----------------------------------------------------- Brunnen
const [fountC, fountG] = canvas(60, 50);
(function () {
  const g = fountG, cx = 30, b = 48;
  R(g, cx - 3, b - 40, 6, 30, '#58557a'); R(g, cx - 3, b - 40, 2, 30, '#74719a'); R(g, cx - 5, b - 42, 10, 3, '#74719a'); R(g, cx - 4, b - 45, 8, 3, '#e6eaff');
  circ(g, cx, b - 47, 2, '#8f8cb0'); R(g, cx - 2, b - 50, 4, 2, '#e6eaff');
  R(g, cx + 3, b - 30, 6, 2, '#3a3654'); R(g, cx + 8, b - 29, 1, 4, '#cfe2ff'); R(g, cx + 7, b - 28, 1, 2, '#cfe2ff');
  R(g, cx - 24, b - 14, 48, 14, '#4e4b6e'); R(g, cx - 24, b - 14, 48, 3, '#7b78a0'); R(g, cx - 22, b - 11, 44, 3, '#9fc3e0'); R(g, cx - 18, b - 11, 8, 1, '#d8ecff');
  R(g, cx - 24, b - 16, 48, 2, '#e6eaff'); for (let i = -24; i < 24; i += 3) P(g, cx + i, b - 17, '#e6eaff');
  for (let i = -22; i < 24; i += 8) R(g, cx + i, b - 8, 1, 7, '#3c3a58');
  R(g, cx - 24, b - 1, 48, 1, '#2a2840');
})();
market.ents.push({ y: 232, draw: (g) => { ell(g, 100, 232, 26, 2, 'rgba(10,5,20,.4)'); g.drawImage(fountC, 70, 184); } });
addSolid(market, 76, 218, 48, 15);

// ----------------------------------------------------- Schneemann
market.ents.push({ y: 214, draw: (g, t) => {
  const x = 392, b = 214;
  ell(g, x, b, 10, 2, 'rgba(10,5,20,.4)');
  circ(g, x, b - 8, 8, '#a9aedc'); circ(g, x - 1, b - 9, 7, '#eef0ff');
  circ(g, x, b - 20, 6, '#a9aedc'); circ(g, x - 1, b - 21, 5, '#eef0ff');
  circ(g, x, b - 30, 4, '#a9aedc'); circ(g, x - 1, b - 31, 4, '#eef0ff');
  P(g, x - 2, b - 32, '#1a1626'); P(g, x + 1, b - 32, '#1a1626'); R(g, x, b - 30, 3, 1, '#ff8a2a'); P(g, x + 3, b - 30, '#d86a1a');
  for (let i = -2; i <= 2; i++) P(g, x + i, b - 28 + (Math.abs(i) === 2 ? -1 : 0), '#1a1626');
  P(g, x, b - 22, '#1a1626'); P(g, x, b - 19, '#1a1626'); P(g, x, b - 11, '#1a1626');
  R(g, x - 5, b - 26, 10, 2, '#d12a3c'); R(g, x + 2, b - 25, 2, 6, '#d12a3c'); P(g, x + 2, b - 19, '#ffd34d'); P(g, x + 3, b - 19, '#ffd34d');
  R(g, x - 5, b - 36, 10, 1, '#1a1626'); R(g, x - 3, b - 42, 6, 6, '#1a1626'); R(g, x - 3, b - 38, 6, 1, '#b8283a');
  const wave = Math.sin(t * 1.5) > 0.6 ? -1 : 0;
  R(g, x - 13, b - 22 + wave, 7, 1, '#5a3420'); P(g, x - 14, b - 23 + wave, '#5a3420'); P(g, x - 14, b - 21 + wave, '#5a3420');
  R(g, x + 6, b - 21, 7, 1, '#5a3420'); P(g, x + 13, b - 22, '#5a3420');
} });
addSolid(market, 384, 205, 16, 10);

// ----------------------------------------------------- Bank
market.ents.push({ y: 252, draw: (g) => {
  const x = 150, b = 252;
  ell(g, x + 16, b, 18, 2, 'rgba(10,5,20,.4)');
  R(g, x + 2, b - 6, 2, 6, '#1a1626'); R(g, x + 28, b - 6, 2, 6, '#1a1626');
  R(g, x, b - 9, 32, 3, '#7a4a2a'); R(g, x, b - 9, 32, 1, '#a06a3e'); R(g, x, b - 11, 32, 2, '#e6eaff');
  R(g, x + 1, b - 18, 30, 2, '#6a3d22'); R(g, x + 1, b - 14, 30, 2, '#6a3d22'); R(g, x + 1, b - 18, 30, 1, '#e6eaff');
  R(g, x + 2, b - 18, 2, 9, '#1a1626'); R(g, x + 28, b - 18, 2, 9, '#1a1626');
  // Schal auf der Bank
  R(g, x + 18, b - 11, 8, 2, '#ff8cc6'); R(g, x + 24, b - 10, 2, 5, '#ff8cc6'); P(g, x + 24, b - 5, '#fff4fb'); P(g, x + 25, b - 5, '#fff4fb');
} });
addSolid(market, 150, 243, 32, 10);

// ----------------------------------------------------- Marroni-Wagen
market.ents.push({ y: 246, draw: (g, t) => {
  const x = 286, b = 246;
  ell(g, x + 16, b, 20, 2, 'rgba(10,5,20,.45)');
  R(g, x, b - 16, 32, 12, '#7a1e2a'); R(g, x, b - 16, 32, 2, '#a83242'); R(g, x, b - 6, 32, 2, '#4a121a');
  txtC(g, 'MARRONI', x + 16, b - 13, '#ffd78a', 1, '#3a0a10');
  circ(g, x + 6, b - 3, 3, '#1a1626'); circ(g, x + 6, b - 3, 1, '#7a6a5a'); circ(g, x + 26, b - 3, 3, '#1a1626'); circ(g, x + 26, b - 3, 1, '#7a6a5a');
  R(g, x + 8, b - 24, 16, 8, '#2a2438'); R(g, x + 10, b - 22, 12, 4, '#ff7a2a'); for (let i = 0; i < 6; i++) P(g, x + 11 + i * 2, b - 22 + (i % 2), '#ffd34d');
  R(g, x + 14, b - 32, 3, 8, '#2a2438');
  R(g, x - 2, b - 36, 36, 3, '#d8344c'); for (let i = 0; i < 36; i += 6) R(g, x - 2 + i, b - 36, 3, 3, '#f3e6d2'); R(g, x - 2, b - 37, 36, 1, '#e6eaff');
  R(g, x, b - 33, 1, 17, '#3a2015'); R(g, x + 31, b - 33, 1, 17, '#3a2015');
  for (let i = 0; i < 4; i++) { circ(g, x + 11 + i * 3, b - 25, 1, '#6a3418'); }
  const f = 0.8 + 0.2 * Math.sin(t * 11);
  glow(g, x + 16, b - 20, 20, '255,130,50', 0.45 * f); glow(g, x + 16, b + 1, 26, '255,130,50', 0.2 * f, 0.35);
} });
market.steam.push({ x: 301, y: 213, rate: 0.18 });
addSolid(market, 284, 236, 36, 11);

// ----------------------------------------------------- Schlitten (Samichlaus)
market.ents.push({ y: 252, draw: (g) => {
  const x = 420, b = 252;
  ell(g, x + 18, b, 22, 2, 'rgba(10,5,20,.45)');
  R(g, x, b - 2, 38, 2, '#d4971e'); P(g, x - 1, b - 3, '#d4971e'); P(g, x - 2, b - 4, '#d4971e'); P(g, x - 2, b - 5, '#d4971e'); P(g, x + 38, b - 3, '#d4971e');
  R(g, x + 6, b - 5, 1, 3, '#d4971e'); R(g, x + 30, b - 5, 1, 3, '#d4971e');
  R(g, x + 2, b - 16, 34, 11, '#b8283a'); R(g, x + 2, b - 16, 34, 1, '#ffd34d'); R(g, x + 2, b - 6, 34, 1, '#7a1a26');
  R(g, x + 30, b - 24, 6, 9, '#b8283a'); R(g, x + 30, b - 24, 6, 1, '#ffd34d'); R(g, x + 34, b - 26, 3, 2, '#ffd34d');
  for (let i = 0; i < 6; i++) P(g, x + 6 + i * 4, b - 11, '#ffd34d');
  // Sack mit Geschenken
  circ(g, x + 14, b - 20, 6, '#8a6a4a'); circ(g, x + 13, b - 21, 5, '#a8865e'); R(g, x + 12, b - 27, 4, 2, '#6a4a2a');
  R(g, x + 20, b - 23, 6, 6, '#2f6b3f'); R(g, x + 22, b - 23, 1, 6, '#ffd34d'); R(g, x + 4, b - 21, 5, 5, '#ff8cc6'); R(g, x + 6, b - 21, 1, 5, '#fff4fb');
  R(g, x + 2, b - 17, 34, 1, '#e6eaff');
} });
addSolid(market, 418, 240, 40, 13);

// ----------------------------------------------------- Briefkasten ans Christkind
market.ents.push({ y: 204, draw: (g, t) => {
  const x = 34, b = 204;
  ell(g, x, b, 6, 1, 'rgba(10,5,20,.45)');
  R(g, x - 1, b - 16, 2, 16, '#2a2438');
  R(g, x - 7, b - 30, 14, 15, '#c8283c'); R(g, x - 7, b - 30, 14, 2, '#e85060'); R(g, x - 7, b - 16, 14, 1, '#7a1424');
  R(g, x - 4, b - 26, 8, 2, '#3a0a12'); R(g, x - 3, b - 27, 5, 2, '#f3e6d2');
  pmap(g, ['.y.y.', 'yyyyy', '.yyy.', '..y..'], { y: '#ffd34d' }, x - 2, b - 22);
  R(g, x - 8, b - 32, 16, 2, '#e6eaff'); R(g, x - 6, b - 33, 12, 1, '#e6eaff');
  R(g, x - 15, b - 44, 30, 9, '#c8924a'); R(g, x - 14, b - 43, 28, 7, '#3a1f14'); R(g, x, b - 35, 1, 3, '#2a2438');
  txtC(g, 'BRIEFE', x, b - 42, '#ffd78a');
  glow(g, x, b - 23, 14, PINK, 0.12 + 0.06 * Math.sin(t * 2));
} });
addSolid(market, 26, 196, 16, 9);

// ----------------------------------------------------- Lichterketten über dem Platz
const [marketBG, mg] = canvas(W, H);
(function buildMarket() {
  drawSky(mg); drawMountains(mg); drawTown(mg); drawGround(mg);
  for (const s of STALLS) drawStall(mg, s, market);
  const g = mg;
  bulbString(market, -10, 14, 250, 6, 20, 7, '#120d1c', g);
  bulbString(market, 230, 6, 490, 16, 22, 7, '#120d1c', g);
  bulbString(market, -10, 44, TREE.cx, TREE.base - 106, 12, 7, '#120d1c', g);
  bulbString(market, TREE.cx, TREE.base - 106, 490, 44, 12, 7, '#120d1c', g);
  bulbString(market, 46, 85, 130, 85, 7, 7, '#120d1c', g);
  bulbString(market, 350, 85, 434, 85, 7, 7, '#120d1c', g);
  bulbString(market, 130, 85, 188, 128, 3, 7, '#120d1c', g);
  bulbString(market, 292, 128, 350, 85, 3, 7, '#120d1c', g);
  const dk = g.createLinearGradient(0, 0, 0, H); dk.addColorStop(0, 'rgba(6,3,20,0)'); dk.addColorStop(0.45, 'rgba(6,3,20,.12)'); dk.addColorStop(1, 'rgba(6,3,20,.38)');
  g.fillStyle = dk; g.fillRect(0, 0, W, H);
})();

// ----------------------------------------------------- Vignette
const [vignC, vg] = canvas(W, H);
(function () {
  const gr = vg.createRadialGradient(W / 2, H * 0.55, 90, W / 2, H * 0.55, 300);
  gr.addColorStop(0, 'rgba(6,3,16,0)'); gr.addColorStop(1, 'rgba(6,3,16,.6)');
  vg.fillStyle = gr; vg.fillRect(0, 0, W, H);
})();

// =====================================================================
//  LÄDEN (Innenansichten)
// =====================================================================
function heartMap() { return ['.xxx.xxx.', 'xxxxxxxxx', 'xwxwxwxwx', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '...xxx...', '....x....']; }
const CAT_SLEEP = ['.k.k..........', 'kckck..kkkk...', 'kccckkkcccckk.', 'kcEccccccccccK', 'kccccccccccccK', '.kcccccccccckt', '..kkkkkkkkkkkt'];

function buildShop(st) {
  const sc = newScene('shop' + st.id, { x0: 14, x1: 466, y0: 158, y1: 263 });
  sc.stall = st;
  const [c, g] = canvas(W, H); sc.bg = c;
  // Wand
  for (let x = 0; x < W; x += 6) { R(g, x, 0, 6, 152, (x / 6) % 2 ? '#5f3522' : '#683b25'); R(g, x, 0, 1, 152, '#4a2818'); }
  for (let i = 0; i < 160; i++) P(g, rnd() * W, rnd() * 140, '#53301e');
  R(g, 0, 0, W, 10, '#24130c'); for (let x = 20; x < W; x += 60) R(g, x, 0, 6, 12, '#1a0d08');
  R(g, 0, 136, W, 16, '#4a2818'); R(g, 0, 136, W, 2, '#7a4a2a'); for (let x = 0; x < W; x += 24) R(g, x, 138, 1, 14, '#3a1f12');
  // Boden
  for (let y = 152; y < H; y++) for (let x = 0; x < W; x++) {
    const row = Math.floor((y - 152) / 7), off = (row * 37) % 50;
    let col = (row % 2) ? '#7a4a2b' : '#83502e';
    if ((y - 152) % 7 === 0) col = '#5a321c'; else if ((x + off) % 50 === 0) col = '#5a321c';
    else if (hash2(x >> 2, y, 7) > 0.92) col = '#704226';
    P(g, x, y, col);
  }
  R(g, 0, 152, W, 2, '#3a1f12');
  // Teppich
  for (let y = 196; y < 246; y++) { const hw = 70; R(g, 240 - hw, y, hw * 2, 1, (y < 199 || y > 242) ? '#c8924a' : ((y >> 2) % 2 ? '#8a2434' : '#7a1e2c')); }
  for (let x = 174; x < 306; x += 8) { pmap(g, ['..y..', '.y.y.', 'y...y', '.y.y.', '..y..'], { y: '#c8924a' }, x, 217); }
  R(g, 168, 196, 2, 50, '#c8924a'); R(g, 310, 196, 2, 50, '#c8924a');
  // Fussmatte / Ausgang
  R(g, 220, 258, 40, 10, '#5a4a2a'); for (let x = 222; x < 258; x += 2) R(g, x, 259, 1, 8, '#6e5c34');
  txtC(g, 'AUSGANG', 240, 261, '#2a1a0a');
  // Fenster
  for (const wx of [24, 416]) {
    R(g, wx - 2, 38, 44, 54, '#2a160e'); R(g, wx, 40, 40, 50, '#121032');
    for (let y = 40; y < 90; y++) R(g, wx, y, 40, 1, y < 60 ? '#141136' : y < 76 ? '#1b1642' : '#251c4a');
    for (let i = 0; i < 6; i++) P(g, wx + 2 + rnd() * 36, 41 + rnd() * 20, '#8f8ac4');
    for (let x = 0; x < 40; x++) { const h = 3 + Math.floor(vnoise(x + wx, 0, 6, 3) * 6); R(g, wx + x, 90 - h, 1, h, '#2a2858'); }
    R(g, wx, 80, 40, 10, '#3a3870'); R(g, wx + 19, 40, 2, 50, '#2a160e'); R(g, wx, 64, 40, 2, '#2a160e');
    R(g, wx - 4, 90, 48, 4, '#7a4a2a'); R(g, wx - 4, 89, 48, 2, '#e6eaff');
    for (let i = 0; i < 40; i += 3) P(g, wx + i, 41, '#e6eaff');
    sc.decoDyn.push({ kind: 'window', x: wx, y: 40, w: 40, h: 50 });
    sc.glows.push({ x: wx + 20, y: 65, r: 30, c: '120,130,220', a: 0.12 });
  }
  // Schild
  const sname = st.name;
  R(g, 240 - 52, 16, 104, 20, '#c8924a'); R(g, 240 - 51, 17, 102, 18, '#3a1f14'); txtC(g, sname, 240, 21, '#ffd78a', 2, '#1a0c06');
  R(g, 240 - 40, 10, 1, 6, '#2a140c'); R(g, 240 + 39, 10, 1, 6, '#2a140c');
  // Girlande oben
  for (let x = 0; x < W; x++) { const y = 12 + Math.round(3 * Math.abs(Math.sin(x / 30 * Math.PI))); P(g, x, y, '#24573a'); P(g, x, y + 1, '#1a4029'); if (x % 3 === 0) P(g, x, y - 1, '#2d6a4a'); }
  for (let x = 6; x < W; x += 12) sc.bulbs.push({ x, y: 15 + Math.round(3 * Math.abs(Math.sin(x / 30 * Math.PI))), c: BULB_COLS[(x / 12 | 0) % BULB_COLS.length], ph: rnd() * 6, sp: 1 + rnd() * 2, i: x / 12 });
  // Regale
  for (const sy of [78, 118]) {
    R(g, 86, sy, 308, 4, '#9a6238'); R(g, 86, sy, 308, 1, '#c48a55'); R(g, 86, sy + 4, 308, 1, '#3a1f12');
    for (const bx of [92, 240, 386]) { R(g, bx, sy + 4, 3, 6, '#5a321c'); P(g, bx + 1, sy + 10, '#5a321c'); }
  }
  // Laternen
  for (const lx of [150, 330]) {
    R(g, lx, 10, 1, 22, '#1a0d08'); R(g, lx - 4, 32, 9, 2, '#1a1626'); R(g, lx - 3, 34, 7, 9, '#1a1626'); R(g, lx - 2, 35, 5, 7, '#ffd98a'); R(g, lx, 35, 1, 7, '#fff2c8'); R(g, lx - 4, 43, 9, 2, '#1a1626');
    sc.glows.push({ x: lx, y: 38, r: 80, c: WARM, a: 0.5, fl: 1 }); sc.glows.push({ x: lx, y: 175, r: 90, c: WARM, a: 0.22, sy: 0.4, fl: 1 }); sc.glows.push({ x: lx, y: 38, r: 10, c: '255,240,200', a: 0.5, fl: 1 });
  }
  // Katze
  const catX = 444, catY = 186;
  ell(g, catX, catY + 2, 13, 4, '#7a1e2c'); ell(g, catX, catY + 1, 12, 3, '#a83242');
  sc.cat = { x: catX, y: catY, col: st.cat };
  sc.ents.push({ y: catY + 3, draw: (gg, t) => {
    const br = Math.sin(t * 1.6) > 0 ? 0 : 1;
    pmap(gg, CAT_SLEEP, { k: '#1a1018', c: st.cat, K: '#1a1018', E: '#1a1018', t: st.cat }, catX - 7, catY - 6 + br);
    if (Math.sin(t * 0.8) > 0.3) { const zz = (t * 0.8) % 1; txt(gg, 'Z', catX + 6 + zz * 6, catY - 12 - zz * 10, `rgba(255,240,220,${1 - zz})`); }
  } });
  sc.interact.push({ kind: 'cat', zone: { x: catX - 22, y: catY - 6, w: 44, h: 26 }, bx: catX, by: catY - 14 });
  addSolid(sc, catX - 13, catY - 3, 26, 8);

  decorateShop(st, sc, g);
  const dk = g.createRadialGradient(240, 150, 60, 240, 150, 320); dk.addColorStop(0, 'rgba(10,4,18,.35)'); dk.addColorStop(1, 'rgba(10,4,18,.78)');
  g.fillStyle = dk; g.fillRect(0, 0, W, H);
  return sc;
}

// Gegenstand mit Zahl (Posten) registrieren
const SPOTS = [];
function spot(sceneId, day, px, py, zone) { SPOTS.push({ scene: sceneId, day, px, py, zone }); }
function shelfSpot(sceneId, day, x, shelfY, itemH) { spot(sceneId, day, x, shelfY - itemH - 9, { x: x - 16, y: 156, w: 32, h: 16 }); }
function floorSpot(sceneId, day, px, py, fx, fy, fw, fh) { spot(sceneId, day, px, py, { x: fx - 10, y: fy - 10, w: fw + 20, h: fh + 20 }); }

function decorateShop(st, sc, g) {
  const id = sc.id;
  if (st.kind === 'gluehwein') {
    for (let x = 100; x < 390; x += 13) { const red = (x / 13 | 0) % 3 !== 1; R(g, x, 70, 8, 8, red ? '#b8283a' : '#efe6d6'); R(g, x, 70, 8, 1, red ? '#e04a5a' : '#ffffff'); R(g, x + 8, 72, 2, 1, '#5a121a'); R(g, x + 9, 72, 1, 4, '#5a121a'); R(g, x + 8, 75, 2, 1, '#5a121a'); pmap(g, ['x.x', 'xxx', '.x.'], { x: red ? '#ffffff' : '#d8344c' }, x + 2, 72); }
    shelfSpot(id, 15, 256, 78, 8);
    for (let x = 100; x < 390; x += 18) { if (x > 300 && x < 340) continue; R(g, x + 2, 104, 4, 3, '#2a4a2a'); R(g, x, 107, 8, 11, '#1f4a2c'); R(g, x + 1, 108, 2, 9, '#3a7a4a'); R(g, x + 1, 111, 6, 4, '#e6d8b0'); }
    const jar = (x, c, lid) => { R(g, x, 106, 12, 12, '#9fb7c9'); R(g, x + 1, 109, 10, 8, c); R(g, x - 1, 104, 14, 3, lid); R(g, x + 2, 107, 2, 9, 'rgba(255,255,255,.4)'); };
    jar(304, '#8a4a22', '#d8344c'); jar(320, '#5a2a1a', '#e8b23a');
    shelfSpot(id, 21, 316, 118, 14);
    // Kessel auf Ofen
    const kx = 120, kb = 206;
    R(g, kx - 16, kb - 14, 32, 14, '#2a2438'); R(g, kx - 16, kb - 14, 32, 2, '#3e3854'); R(g, kx - 10, kb - 9, 20, 6, '#ff6a2a'); for (let i = 0; i < 9; i++) P(g, kx - 9 + i * 2, kb - 9 + (i % 2), '#ffd34d');
    ell(g, kx, kb - 24, 15, 10, '#8a4a20'); ell(g, kx - 1, kb - 25, 13, 8, '#c07038'); R(g, kx - 12, kb - 33, 24, 3, '#e09a50'); R(g, kx - 10, kb - 34, 20, 2, '#6a1a2a');
    R(g, kx - 18, kb - 30, 3, 2, '#5a3018'); R(g, kx + 15, kb - 30, 3, 2, '#5a3018');
    sc.glows.push({ x: kx, y: kb - 6, r: 34, c: '255,120,50', a: 0.4, fl: 1 });
    sc.steam.push({ x: kx, y: kb - 36, rate: 0.06 });
    addSolid(sc, kx - 17, kb - 10, 34, 11);
    floorSpot(id, 4, kx, kb - 50, kx - 17, kb - 14, 34, 14);
    // Fässer
    const barrel = (x, b) => { R(g, x - 9, b - 18, 18, 18, '#7a4a2a'); for (let i = -9; i < 9; i += 3) R(g, x + i, b - 18, 1, 18, '#5a321c'); R(g, x - 9, b - 15, 18, 2, '#3a3448'); R(g, x - 9, b - 5, 18, 2, '#3a3448'); R(g, x - 9, b - 18, 18, 1, '#a0683e'); };
    barrel(350, 210); barrel(370, 210); barrel(360, 192);
    addSolid(sc, 340, 200, 40, 11);
    floorSpot(id, 10, 360, 164, 340, 192, 40, 18);
  } else if (st.kind === 'lebkuchen') {
    for (let x = 100; x < 390; x += 22) {
      R(g, x + 4, 82, 1, 6, '#d8344c');
      pmap(g, heartMap(), { x: (x / 22 | 0) % 2 ? '#8a4a22' : '#a0602e', w: '#fff3e0' }, x, 88);
      if ((x / 22 | 0) % 3 === 0) R(g, x + 2, 92, 5, 1, '#ff8cc6');
    }
    spot(id, 2, 150, 86, { x: 134, y: 156, w: 32, h: 16 });
    for (let x = 98; x < 390; x += 20) { if (x > 200 && x < 250) continue; R(g, x, 106, 12, 12, '#cfe2ee'); R(g, x + 1, 108, 10, 9, ['#c88a50', '#e8d0a0', '#8a4a22'][(x / 20 | 0) % 3]); R(g, x - 1, 104, 14, 3, '#b8283a'); }
    R(g, 222, 100, 18, 18, '#cfe2ee'); R(g, 223, 104, 16, 13, '#c88a50'); for (let i = 0; i < 6; i++) circ(g, 226 + (i % 3) * 5, 108 + (i / 3 | 0) * 5, 1, '#7a3a1a'); R(g, 220, 97, 22, 4, '#2f6b3f'); R(g, 229, 95, 4, 2, '#2f6b3f');
    shelfSpot(id, 16, 231, 118, 22);
    for (let x = 100; x < 390; x += 9) { circ(g, x, 74, 3, (x / 9 | 0) % 2 ? '#c88a50' : '#e8c890'); P(g, x, 73, '#fff3e0'); }
    // Tisch mit Lebkuchenhaus
    const tx = 350, tb = 206;
    R(g, tx - 22, tb - 16, 44, 4, '#9a6238'); R(g, tx - 22, tb - 16, 44, 1, '#c48a55'); R(g, tx - 20, tb - 12, 3, 12, '#5a321c'); R(g, tx + 17, tb - 12, 3, 12, '#5a321c');
    R(g, tx - 12, tb - 30, 24, 14, '#a0602e'); for (let i = 0; i < 16; i++) { R(g, tx - 14 + i, tb - 31 - i * 0.7, 1, 2, '#fff3e0'); R(g, tx + 14 - i, tb - 31 - i * 0.7, 1, 2, '#fff3e0'); }
    for (let i = 0; i < 12; i++) R(g, tx - 12 + i, tb - 30 - i, 24 - i * 2, 1, '#8a4a22');
    R(g, tx - 3, tb - 24, 6, 8, '#5a2a12'); R(g, tx - 9, tb - 27, 4, 4, '#ffd98a'); R(g, tx + 5, tb - 27, 4, 4, '#ffd98a');
    for (let i = 0; i < 6; i++) P(g, tx - 11 + i * 4, tb - 17, ['#d8344c', '#2f6b3f', '#e8b23a'][i % 3]);
    sc.glows.push({ x: tx, y: tb - 24, r: 14, c: WARM, a: 0.3 });
    addSolid(sc, tx - 22, tb - 8, 44, 9);
    floorSpot(id, 9, tx, tb - 54, tx - 22, tb - 16, 44, 16);
    // Korb mit Mailänderli
    const bx = 130, bb = 214;
    ell(g, bx, bb - 6, 14, 6, '#8a5a2a'); for (let i = -12; i < 13; i += 3) R(g, bx + i, bb - 10, 1, 8, '#6a4220'); R(g, bx - 14, bb - 12, 28, 2, '#a87a42');
    for (let i = 0; i < 9; i++) { const cx2 = bx - 10 + (i % 5) * 5, cy2 = bb - 15 + (i / 5 | 0) * 3; pmap(g, ['.y.', 'yYy', '.y.'], { y: '#e8b23a', Y: '#ffd98a' }, cx2, cy2); }
    for (let a = 3.3; a < 6.2; a += 0.1) P(g, bx + Math.cos(a) * 12, bb - 14 + Math.sin(a) * 8, '#6a4220');
    addSolid(sc, bx - 14, bb - 10, 28, 11);
    floorSpot(id, 22, bx, bb - 34, bx - 14, bb - 12, 28, 12);
  } else if (st.kind === 'kerzen') {
    const candle = (x, b, w, h, c) => { R(g, x, b - h, w, h, c); R(g, x, b - h, 1, h, 'rgba(255,255,255,.3)'); R(g, x + (w >> 1), b - h - 1, 1, 1, '#2a1a1a'); sc.flames.push({ x: x + (w >> 1), y: b - h - 2, s: w > 4 ? 1 : 0 }); };
    const cols = ['#f3e2c0', '#d8344c', '#e8b23a', '#7a2a6a', '#ff8cc6', '#2f6b3f'];
    for (let x = 98, i = 0; x < 390; x += 10, i++) candle(x, 78, 4, 6 + (i * 7) % 9, cols[i % 6]);
    for (let x = 100, i = 0; x < 390; x += 14, i++) candle(x, 118, 6, 8 + (i * 5) % 8, cols[(i + 2) % 6]);
    shelfSpot(id, 5, 198, 78, 14); shelfSpot(id, 12, 296, 118, 16);
    // Kerzenleuchter
    const lx = 120, lb = 212;
    R(g, lx - 6, lb - 3, 12, 3, '#c98f2a'); R(g, lx - 1, lb - 30, 2, 27, '#c98f2a'); R(g, lx - 14, lb - 30, 28, 2, '#c98f2a'); R(g, lx - 14, lb - 34, 2, 4, '#c98f2a'); R(g, lx + 12, lb - 34, 2, 4, '#c98f2a'); R(g, lx - 7, lb - 33, 2, 3, '#c98f2a'); R(g, lx + 5, lb - 33, 2, 3, '#c98f2a');
    for (const ox of [-14, -7, 0, 6, 12]) candle(lx + ox - (ox === 0 ? 1 : 0), lb - 33 - (ox === 0 ? 3 : 0), 2, 8, '#f3e2c0');
    addSolid(sc, lx - 8, lb - 5, 16, 6);
    floorSpot(id, 18, lx, lb - 62, lx - 14, lb - 12, 28, 12);
    // Kiste mit grosser Kerze
    const kx = 350, kb = 210;
    R(g, kx - 16, kb - 14, 32, 14, '#8a5a2a'); R(g, kx - 16, kb - 14, 32, 1, '#b07a42'); R(g, kx - 16, kb - 8, 32, 1, '#5a3a1a'); R(g, kx - 16, kb - 14, 2, 14, '#5a3a1a'); R(g, kx + 14, kb - 14, 2, 14, '#5a3a1a');
    candle(kx - 5, kb - 14, 10, 22, '#d8344c'); candle(kx - 13, kb - 14, 5, 10, '#f3e2c0'); candle(kx + 8, kb - 14, 5, 13, '#e8b23a');
    for (let i = 0; i < 5; i++) P(g, kx - 4 + i * 2, kb - 30 + (i % 2) * 3, '#e8b23a');
    addSolid(sc, kx - 16, kb - 8, 32, 9);
    floorSpot(id, 23, kx, kb - 52, kx - 16, kb - 14, 32, 14);
  } else {
    // Teddy
    const ted = (x, b, c) => { circ(g, x, b - 6, 6, c); circ(g, x, b - 15, 5, c); circ(g, x - 4, b - 19, 2, c); circ(g, x + 4, b - 19, 2, c); circ(g, x, b - 13, 2, '#e8c890'); P(g, x, b - 14, '#1a1018'); P(g, x - 2, b - 16, '#1a1018'); P(g, x + 2, b - 16, '#1a1018'); R(g, x - 3, b - 10, 6, 1, '#d8344c'); P(g, x, b - 9, '#d8344c'); };
    ted(196, 78, '#9a6a3a'); ted(120, 78, '#c8a070'); ted(330, 78, '#7a4a2a');
    shelfSpot(id, 13, 196, 78, 20);
    for (let x = 140; x < 310; x += 9) { if (x > 175 && x < 215) continue; R(g, x, 70, 7, 8, ['#d8344c', '#e8b23a', '#3a6ab8', '#2f6b3f'][(x / 9 | 0) % 4]); txt(g, 'ABCD'[(x / 9 | 0) % 4], x + 2, 71, '#fff4e0'); }
    for (let x = 350; x < 392; x += 8) { circ(g, x, 74, 3, ['#ff8cc6', '#c8d0ff', '#ffd34d'][(x / 8 | 0) % 3]); }
    // Zug auf Regal 2
    R(g, 110, 108, 18, 8, '#b8283a'); R(g, 116, 102, 8, 6, '#b8283a'); R(g, 112, 104, 3, 4, '#2a2438'); R(g, 118, 104, 4, 3, '#ffd98a'); R(g, 128, 112, 4, 3, '#2a2438');
    for (const [wx, cc] of [[134, '#2f6b3f'], [156, '#3a6ab8'], [178, '#e8b23a']]) { R(g, wx, 108, 18, 8, cc); R(g, wx - 2, 112, 2, 1, '#2a2438'); }
    for (let x = 112; x < 196; x += 6) circ(g, x + 2, 117, 1, '#1a1018');
    for (let x = 220; x < 390; x += 16) { R(g, x, 104, 10, 14, ['#ff8cc6', '#c8d0ff', '#e8b23a'][(x / 16 | 0) % 3]); circ(g, x + 5, 101, 3, '#f7cfb0'); R(g, x + 2, 98, 6, 2, '#7a4526'); }
    // Schaukelpferd
    const hx = 130, hb = 214;
    for (let i = -16; i <= 16; i++) P(g, hx + i, hb - 2 - Math.round((i * i) / 50), '#7a4a2a'), P(g, hx + i, hb - 1 - Math.round((i * i) / 50), '#5a321c');
    R(g, hx - 10, hb - 10, 2, 7, '#5a321c'); R(g, hx + 8, hb - 10, 2, 7, '#5a321c');
    R(g, hx - 12, hb - 18, 24, 8, '#f3e6d2'); R(g, hx - 12, hb - 18, 24, 1, '#ffffff'); R(g, hx + 8, hb - 28, 6, 12, '#f3e6d2'); R(g, hx + 10, hb - 30, 9, 6, '#f3e6d2'); P(g, hx + 15, hb - 28, '#1a1018');
    for (let i = 0; i < 6; i++) R(g, hx + 7, hb - 29 + i * 2, 2, 2, '#d8344c'); R(g, hx - 15, hb - 18, 3, 8, '#d8344c'); R(g, hx - 4, hb - 18, 8, 3, '#3a6ab8'); R(g, hx - 4, hb - 15, 1, 4, '#ffd34d');
    addSolid(sc, hx - 16, hb - 8, 32, 9);
    floorSpot(id, 7, hx, hb - 44, hx - 16, hb - 18, 32, 18);
    // Nussknacker
    const nx = 350, nb = 214;
    R(g, nx - 6, nb - 3, 12, 3, '#2a2438'); R(g, nx - 4, nb - 14, 3, 11, '#1a1626'); R(g, nx + 1, nb - 14, 3, 11, '#1a1626');
    R(g, nx - 6, nb - 28, 12, 14, '#b8283a'); R(g, nx - 6, nb - 18, 12, 2, '#1a1626'); for (let i = 0; i < 3; i++) P(g, nx, nb - 26 + i * 3, '#ffd34d');
    R(g, nx - 8, nb - 27, 2, 10, '#b8283a'); R(g, nx + 6, nb - 27, 2, 10, '#b8283a');
    R(g, nx - 5, nb - 38, 10, 10, '#f7cfb0'); R(g, nx - 5, nb - 31, 10, 3, '#f3f3f3'); P(g, nx - 2, nb - 35, '#1a1018'); P(g, nx + 2, nb - 35, '#1a1018'); R(g, nx - 1, nb - 32, 2, 1, '#1a1018');
    R(g, nx - 6, nb - 46, 12, 8, '#1a1626'); R(g, nx - 6, nb - 40, 12, 2, '#ffd34d'); R(g, nx - 1, nb - 49, 2, 3, '#d8344c');
    addSolid(sc, nx - 7, nb - 5, 14, 6);
    floorSpot(id, 19, nx, nb - 60, nx - 8, nb - 14, 16, 14);
  }
}
for (const st of STALLS) buildShop(st);

// Posten auf dem Markt
floorSpot('market', 1, TREE.cx - 20, TREE.base - 28, TREE.cx - 30, TREE.base - 12, 22, 16);
spot('market', 24, TREE.cx + 10, TREE.base - 118, { x: TREE.cx - 6, y: TREE.base - 4, w: 34, h: 18 });
floorSpot('market', 3, 392, 160, 384, 205, 16, 10);
floorSpot('market', 6, 440, 218, 418, 240, 40, 13);
floorSpot('market', 8, 100, 176, 76, 218, 48, 15);
floorSpot('market', 11, 34, 146, 26, 196, 16, 9);
floorSpot('market', 14, 302, 196, 284, 236, 36, 11);
floorSpot('market', 17, 166, 226, 150, 243, 32, 10);
floorSpot('market', 20, 188, 114, 182, 176, 12, 8);

// =====================================================================
//  Hund (Haustier ab dem 6. Dezember) & Sternbild der Krone
// =====================================================================
const DOG_FROM = 6;
const DOG_KEY = TEST ? 'loulou_dog_test' : 'loulou_dog_' + YEAR;
const STAR_KEY = TEST ? 'loulou_stars_test' : 'loulou_stars_' + YEAR;
if (TEST && params.has('dogreset')) { try { localStorage.removeItem(DOG_KEY); localStorage.removeItem(STAR_KEY); } catch (e) {} }
const dogAvail = unlocked >= DOG_FROM;
const dogSave = { met: false, name: '', last: '', idx: -1 };
try { Object.assign(dogSave, JSON.parse(localStorage.getItem(DOG_KEY) || '{}')); } catch (e) {}
function saveDog() { try { localStorage.setItem(DOG_KEY, JSON.stringify(dogSave)); } catch (e) {} }
const STAR_DAYS = [6, 9, 12, 15, 18, 21, 24];
const starsGot = new Set();
try { for (const d of JSON.parse(localStorage.getItem(STAR_KEY) || '[]')) starsGot.add(d); } catch (e) {}
function saveStars() { try { localStorage.setItem(STAR_KEY, JSON.stringify([...starsGot])); } catch (e) {} }
const pendingStars = () => STAR_DAYS.filter(d => d <= unlocked && !starsGot.has(d));
function updateStarHud() { const e = $('hudStars'); if (!e) return; e.classList.toggle('hidden', !dogAvail); e.textContent = `⭐ ${starsGot.size} / 7`; }

const DOG_LINES = (CFG.hund && CFG.hund.sprueche) || [
  'Prinzessin {name}, du bist so toll!',
  'Heute siehst du richtig süss aus.',
  'Ich habe den schönsten Menschen auf dem ganzen Markt gefunden.',
  'Dein Lächeln wärmt mehr als Glühwein.',
  'Du bist klug, kreativ und liebenswert. Wuff!',
  'Ich bleibe bei dir, egal wohin du gehst.',
  'Prinzessin {name}, mit dir ist dieser Markt der schönste Ort der Welt.',
  'Wuff! Mit dir zusammen ist sogar der Schnee warm.'
];
const DOG_LINE_24 = (CFG.hund && CFG.hund.tag24) || 'Wuff! Schau mal unter dem Baum … da steht etwas für dich.';
const dogName = () => dogSave.name || 'Flocke';
const herName = () => CFG.name || 'Loulou';

// ---------------------------------------------------------------- Sprites
const PAL_D = { K: '#2a1426', c: '#f6e2b8', C: '#fff6e0', s: '#deb98c', e: '#d6aa6c', E: '#2a1426', n: '#2a1426', r: '#d8344c', R: '#a01e32', y: '#ffd34d' };
const DOG_SPR = {
 "STAND": [
  "..............KKKK....",
  ".............KccCcK...",
  "............KcCCCccK..",
  "...........KeKcCcEcK..",
  "..K.....KKKeKcccccccKK",
  ".KcK...KccKeKcccccccnK",
  ".KcK..KccccKKcccKKKKK.",
  "..KcKKcccccccKrrrrK...",
  "..KccccccCcccKrRrrK...",
  "...KcccccccccccKrrK...",
  "...KKcccsccscccKKyK...",
  "....KcK.KcKKcK.KcK....",
  "....KcK.KcKKcK.KcK....",
  "....KcK.KcKKcK.KcK....",
  "....KKK.KKKKKK.KKK...."
 ],
 "WALK_A": [
  "..............KKKK....",
  ".............KccCcK...",
  "............KcCCCccK..",
  "...........KeKcCcEcK..",
  "..K.....KKKeKcccccccKK",
  ".KcK...KccKeKcccccccnK",
  ".KcK..KccccKKcccKKKKK.",
  "..KcKKcccccccKrrrrK...",
  "..KccccccCcccKrRrrK...",
  "...KcccccccccccKrrK...",
  "...KKcccsccscccKKyK...",
  "........KcKKcK........",
  "....KcK.KcKKcK.KcK....",
  "....KcK.KcKKcK.KcK....",
  "....KKK.KKKKKK.KKK...."
 ],
 "WALK_B": [
  "..............KKKK....",
  ".............KccCcK...",
  "............KcCCCccK..",
  "...........KeKcCcEcK..",
  "..K.....KKKeKcccccccKK",
  ".KcK...KccKeKcccccccnK",
  ".KcK..KccccKKcccKKKKK.",
  "..KcKKcccccccKrrrrK...",
  "..KccccccCcccKrRrrK...",
  "...KcccccccccccKrrK...",
  "...KKcccsccscccKKyK...",
  "....KcK........KcK....",
  "....KcK.KcKKcK.KcK....",
  "....KcK.KcKKcK.KcK....",
  "....KKK.KKKKKK.KKK...."
 ],
 "SIT_A": [
  "........KKKK....",
  ".......KccCcK...",
  "......KcCCCccK..",
  ".....KeKcCcEcK..",
  "..KKKeKcccccccKK",
  ".KcKKeKcccccccnK",
  ".KcK.KKcccKKKKK.",
  "..KcKKcccKrrrrK.",
  "..KccccccKrRrrK.",
  "..KcccccccKrrK..",
  "..KcccccccccyK..",
  ".KccCcccccccKcK.",
  "KcccccccccccKcK.",
  "KccccccccccKKcK.",
  "KcccccsccccKcKcK",
  ".KcccccccccKcKcK",
  "..KKKKKKKKKKKKKK"
 ],
 "SIT_B": [
  "........KKKK....",
  ".......KccCcK...",
  "......KcCCCccK..",
  ".....KeKcCcEcK..",
  ".KKKKeKcccccccKK",
  "KcccKeKcccccccnK",
  ".KcK.KKcccKKKKK.",
  "..KcKKcccKrrrrK.",
  "..KccccccKrRrrK.",
  "..KcccccccKrrK..",
  "..KcccccccccyK..",
  ".KccCcccccccKcK.",
  "KcccccccccccKcK.",
  "KccccccccccKKcK.",
  "KcccccsccccKcKcK",
  ".KcccccccccKcKcK",
  "..KKKKKKKKKKKKKK"
 ],
 "SLEEP": [
  "..................",
  "...........KKK....",
  "..KKKKKKK.KccKK...",
  ".KcccccccKKeKcnK..",
  "KccCcccccccKcccK..",
  "KcccccccccKKKKK...",
  ".KcsccccscccK.....",
  "..KKKKKKKKKK......"
 ]
};
const HEART_S = ['.x.x.', 'xxxxx', 'xwxxx', '.xxx.', '..x..'];
const DSTAR = ['..y..', '.yYy.', 'yYWYy', '.yYy.', '.y.y.'];

let dog = dogAvail ? { x: dogSave.met ? 224 : 404, y: dogSave.met ? 232 : 256, dir: dogSave.met ? 'right' : 'left', mode: dogSave.met ? 'follow' : 'sleigh',
  anim: 0, still: 0, moving: false, sleeping: false, bark: 0, barkT: 4 } : null;
let hearts = [], playerIdle = 0;
const dogOn = () => !!dog && (dog.mode !== 'sleigh' || current === market);

// ---------------------------------------------------------------- Geräusche (alles synthetisch, folgt der Taste M)
let noiseBuf = null, noiseCtx = null;
function noiseB(a) {
  if (noiseCtx !== a) { const b = a.createBuffer(1, Math.floor(a.sampleRate * 0.6), a.sampleRate), dd = b.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1; noiseBuf = b; noiseCtx = a; }
  return noiseBuf;
}
function noiseHit(a, t, type, freq, q, vol, dur, rate = 1, att = 0.01) {
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = noiseB(a); s.playbackRate.value = rate; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(a.destination); s.start(t, Math.random() * 0.3, dur + 0.05);
}
function sfxStep(wood) {      // Prinzessin: Knirschen im Schnee, Tapsen auf Holz
  if (!musicOn) return;
  try {
    const a = audio(), t = a.currentTime;
    if (wood) { noiseHit(a, t, 'lowpass', 420 + Math.random() * 180, 0.8, 0.09, 0.08, 0.7); }
    else { noiseHit(a, t, 'bandpass', 1700 + Math.random() * 900, 0.9, 0.05, 0.1, 0.8 + Math.random() * 0.4); noiseHit(a, t + 0.05, 'bandpass', 2400 + Math.random() * 700, 1.1, 0.03, 0.08, 1.1); }
  } catch (e) {}
}
function sfxPitter(wood) {    // Hund: leises Trippeln
  if (!musicOn) return;
  try {
    const a = audio(), t = a.currentTime;
    noiseHit(a, t, wood ? 'lowpass' : 'bandpass', wood ? 700 : 2600 + Math.random() * 800, 1, wood ? 0.035 : 0.02, 0.05, 1.3);
  } catch (e) {}
}
function sfxBark(n = 1, pitch = 1) {   // Wuff!
  if (!musicOn) return;
  try {
    const a = audio();
    for (let i = 0; i < n; i++) {
      const t = a.currentTime + i * 0.5, p = pitch * (0.95 + Math.random() * 0.1);
      const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(250 * p, t); o.frequency.exponentialRampToValueAtTime(190 * p, t + 0.08); o.frequency.exponentialRampToValueAtTime(115 * p, t + 0.3);
      f.type = 'lowpass'; f.Q.value = 2; f.frequency.setValueAtTime(950, t); f.frequency.exponentialRampToValueAtTime(330, t + 0.3);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.13, t + 0.04); g.gain.setValueAtTime(0.13, t + 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      o.connect(f); f.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.38);
      noiseHit(a, t, 'bandpass', 700, 0.7, 0.04, 0.2, 0.8, 0.03);
    }
  } catch (e) {}
}
function sfxYip() {           // freudiges Fiepen beim Streicheln
  if (!musicOn) return;
  try {
    const a = audio();
    for (let i = 0; i < 2; i++) {
      const t = a.currentTime + i * 0.16, o = a.createOscillator(), g = a.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(980, t + 0.1);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.08, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.16);
    }
  } catch (e) {}
}
function sfxSnore() {         // leises Schnarchen
  if (!musicOn) return;
  try { const a = audio(), t = a.currentTime; noiseHit(a, t, 'lowpass', 260, 0.7, 0.05, 1.1, 0.6, 0.5); } catch (e) {}
}
function spawnHearts(x, y) { for (let i = 0; i < 5; i++) hearts.push({ x: x + (Math.random() - 0.5) * 14 - 2, y: y - Math.random() * 6, vx: (Math.random() - 0.5) * 8, life: -i * 0.12 }); }

function updateDog(dt) {
  if (!dog) return;
  const d = dog;
  for (const h of hearts) { h.life += dt; if (h.life > 0) { h.y -= 14 * dt; h.x += h.vx * dt; } }
  hearts = hearts.filter(h => h.life < 1.1);
  if (d.mode === 'sleigh' || fadeTo) return;
  if (!uiOpen) { if (player.moving) playerIdle = 0; else playerIdle += dt; }
  const pend = pendingStars().length > 0;
  const sleepWalk = !pend && current === market && playerIdle > 18;
  let tx, ty;
  if (sleepWalk) { tx = TREE.cx + 40; ty = TREE.base + 12; }
  else {
    const side = player.dir === 'left' || player.dir === 'right';
    const fx = side ? (player.dir === 'left' ? 18 : -18) : (d.x >= player.x ? 17 : -17);
    tx = player.x + fx; ty = player.y + (side ? 2 : 3);
  }
  const dx = tx - d.x, dy = ty - d.y, dist = Math.hypot(dx, dy), stop = sleepWalk ? 2 : 5;
  d.moving = false;
  if (dist > stop && !uiOpen) {
    const sp = sleepWalk ? 40 : (dist > 60 ? 105 : 66), st = Math.min(dist, sp * dt);
    d.x += dx / dist * st; d.y += dy / dist * st; d.moving = true; d.anim += dt;
    const dsn = Math.floor(d.anim * 5); if (dsn !== d.lastStep) { d.lastStep = dsn; sfxPitter(current !== market); }
    if (Math.abs(dx) > 1.5) d.dir = dx < 0 ? 'left' : 'right';
  }
  const b = current.bounds; d.x = clamp(d.x, b.x0, b.x1); d.y = clamp(d.y, b.y0 + 4, b.y1);
  if (d.moving) d.still = 0; else d.still += dt;
  if (!d.moving && Math.abs(player.x - d.x) > 3) d.dir = player.x < d.x ? 'left' : 'right';
  d.sleeping = !d.moving && playerIdle > 22 && !pend;
  if (d.sleeping && !uiOpen) { d.snoreT = (d.snoreT === undefined ? 0.5 : d.snoreT) - dt; if (d.snoreT <= 0) { d.snoreT = 3.6; sfxSnore(); } } else d.snoreT = undefined;
  if (!d.sleeping && !uiOpen) { d.barkT -= dt; if (d.barkT <= 0) { d.bark = 1.4; d.barkTxt = Math.random() < 0.5 ? 'WUFF!' : 'WUFF WUFF!'; sfxBark(d.barkTxt === 'WUFF!' ? 1 : 2); d.barkT = pend ? 9 : 16 + Math.random() * 20; } }
  if (d.bark > 0) d.bark -= dt;
}
function dogWarp() {
  if (!dog || dog.mode === 'sleigh') return;
  const b = current.bounds;
  dog.x = clamp(player.x - 16, b.x0, b.x1); dog.y = clamp(player.y + 2, b.y0 + 4, b.y1);
  dog.still = 0; dog.sleeping = false; dog.moving = false; playerIdle = 0;
}
function drawDog(g, t) {
  const d = dog, flip = d.dir === 'left', x = Math.round(d.x), y = Math.round(d.y);
  const sit = d.mode === 'sleigh' || (!d.moving && !d.sleeping && d.still > 0.6);
  if (d.sleeping) {
    ell(g, x, y, 10, 1, 'rgba(10,5,20,.45)');
    pmap(g, DOG_SPR.SLEEP, PAL_D, x - 9, y - 8 + (Math.sin(t * 1.6) > 0 ? 0 : 1), flip);
    if (Math.sin(t * 0.8) > 0.3) { const zz = (t * 0.8) % 1; txt(g, 'Z', x + (flip ? -10 : 6) + zz * 6, y - 14 - zz * 10, `rgba(255,240,220,${1 - zz})`); }
  } else if (sit) {
    ell(g, x, y, 8, 1, 'rgba(10,5,20,.45)');
    pmap(g, Math.floor(t * 5) % 2 ? DOG_SPR.SIT_B : DOG_SPR.SIT_A, PAL_D, x - 8, y - 17, flip);
  } else {
    ell(g, x, y, 9, 1, 'rgba(10,5,20,.45)');
    const step = d.moving ? Math.floor(d.anim * 8) % 4 : -1;
    const rows = step === 1 ? DOG_SPR.WALK_A : step === 3 ? DOG_SPR.WALK_B : DOG_SPR.STAND;
    pmap(g, rows, PAL_D, x - 11, y - 15 - (step === 1 || step === 3 ? 1 : 0), flip);
  }
  if (d.mode === 'sleigh') glow(g, x, y - 8, 16, GOLD, 0.12 + 0.06 * Math.sin(t * 3));
}
function drawDogFx(g, t) {
  if (!dogOn()) return;
  for (const h of hearts) { if (h.life < 0) continue; g.globalAlpha = clamp(1.1 - h.life, 0, 1); pmap(g, HEART_S, { x: '#ff5a8a', w: '#ffd0e0' }, Math.round(h.x), Math.round(h.y)); }
  g.globalAlpha = 1;
  if (dog.mode === 'sleigh') return;
  if (pendingStars().length && !starFly && !dog.sleeping) {
    const sx = Math.round(dog.x) - 2, sy = Math.round(dog.y - 31 + Math.sin(t * 3) * 1.5);
    glow(g, dog.x, sy + 2, 10, GOLD, 0.5 + 0.2 * Math.sin(t * 6));
    pmap(g, DSTAR, { y: '#d4971e', Y: '#ffd34d', W: '#fffbe0' }, sx, sy);
  }
  if (dog.bark > 0 && !dog.sleeping) {
    const bt = dog.barkTxt || 'WUFF!', w = txtW(bt) + 4, bx = Math.round(dog.x + (dog.dir === 'left' ? -w - 6 : 8)), by = Math.round(dog.y - 27);
    R(g, bx - 1, by - 1, w + 2, 9, '#2a1426'); R(g, bx, by, w, 7, '#fff4e0'); txt(g, bt, bx + 2, by + 1, '#b8283a');
    P(g, dog.dir === 'left' ? bx + w - 2 : bx + 2, by + 8, '#2a1426');
  }
}

// ---------------------------------------------------------------- Interaktion
function sayChain(items, then) {
  if (!items.length) { then && then(); return; }
  sayThen(items[0][0], () => sayChain(items.slice(1), then), items[0][1] || '');
}
function greetDog(base) {
  base();
  if (!dogAvail) return;
  if (!dogSave.met) dialogCb = () => say('Hörst du das? Beim Schlitten vom Samichlaus raschelt etwas … Schau doch mal nach! 🐾');
  else if (pendingStars().length) dialogCb = () => say('Wuff! Ich habe einen Stern für dich gefunden! Komm zu mir und drück E. ⭐', dogName());
}
function dogCandidate() {
  if (!dogOn()) return null;
  const d = dog, dist = Math.hypot(player.x - d.x, player.y - d.y);
  if (d.mode === 'sleigh') return (current === market && dist < 34) ? { kind: 'dogIntro' } : null;
  if (dist > 28) return null;
  return (d.sleeping || d.still > 0.5 || pendingStars().length > 0) ? { kind: 'dog' } : null;
}
function dogIntro() {
  sfxBark(1);
  player.dir = player.x < dog.x ? 'right' : 'left'; dog.dir = player.x < dog.x ? 'left' : 'right';
  sayChain([
    ['*Wuff!* Neben dem Schlitten sitzt ein grosser, flauschiger Hund. Um den Hals trägt er ein rotes Halstuch mit einem Glöckchen. 🔔'],
    ['Der Samichlaus hat wohl jemanden vergessen … Ob er zu dir möchte? 🎅'],
    ['Der Hund legt den Kopf schief, wedelt mit dem ganzen Hinterteil und stupst dich mit der Nase an. 🐾']
  ], openNameBox);
}
function openNameBox() {
  const box = $('nameBox'); if (!box) { finishNaming(''); return; }
  const c = $('nameDog'); if (c) { const g = c.getContext('2d'); g.clearRect(0, 0, 22, 15); pmap(g, DOG_SPR.STAND, PAL_D, 0, 0); }
  $('dogIn').value = ''; box.classList.remove('hidden'); uiOpen = 'name';
  setTimeout(() => $('dogIn').focus(), 60);
}
function finishNaming(raw) {
  const nm = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Flocke';
  dogSave.met = true; dogSave.name = nm; saveDog();
  const box = $('nameBox'); if (box) box.classList.add('hidden');
  try { $('dogIn').blur(); } catch (e) {}
  uiOpen = null; for (const k in keys) keys[k] = false;
  dog.mode = 'follow'; dog.still = 0; playerIdle = 0; spawnHearts(dog.x, dog.y - 18); sfxBark(2, 1.1); try { chime(); } catch (e) {}
  sayChain([[`Wuff! ${nm}! Der Name gefällt mir! Ab jetzt bleibe ich bei dir, Prinzessin ${herName()}. ♥`, nm]],
    () => { if (pendingStars().length) say('Und schau … ich habe schon etwas für dich gefunden! Setz dich kurz zu mir und drück E. ⭐', nm); });
}
if ($('nameForm')) $('nameForm').addEventListener('submit', e => { e.preventDefault(); finishNaming($('dogIn').value); });

function petDog() {
  const d = dog, nm = dogName();
  d.dir = player.x < d.x ? 'left' : 'right'; d.sleeping = false; d.still = 0.7; playerIdle = 0;
  spawnHearts(d.x, d.y - 18);
  const pend = pendingStars(); if (pend.length) { deliverStar(pend[0]); return; }
  const key = TEST ? 'test' : `${today.y}-${today.m}-${today.d}`, firstToday = dogSave.last !== key;
  let line;
  if (unlocked >= 24 && (firstToday || Math.random() < 0.3)) line = DOG_LINE_24;
  else {
    let i; do { i = Math.floor(Math.random() * DOG_LINES.length); } while (DOG_LINES.length > 1 && i === dogSave.idx);
    dogSave.idx = i; line = DOG_LINES[i].replace(/\{name\}/g, herName());
    if (Math.random() < 0.6) line = (Math.random() < 0.5 ? 'Wuff, wuff! ' : 'Wuff! ') + line;
  }
  if (firstToday) dogSave.last = key;
  saveDog(); say(line, nm);
  if (/^Wuff, wuff/.test(line)) sfxBark(2); else if (/^Wuff/.test(line)) sfxBark(1); else sfxYip();
}

// ---------------------------------------------------------------- Sternbild
const CROWN = { cx: 120, cy: 46, pts: [[-24, 10], [-24, -6], [-12, 3], [0, -12], [12, 3], [24, -6], [24, 10]] };
const crownPt = (i, cx = CROWN.cx, cy = CROWN.cy, k = 1) => [cx + CROWN.pts[i][0] * k, cy + CROWN.pts[i][1] * k];
function pline(g, x0, y0, x1, y1, c, sz = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const u = n ? i / n : 0; R(g, lerp(x0, x1, u), lerp(y0, y1, u), sz, sz, c); } }
function drawConstellation(g, t) {
  if (!dogSave.met && !starsGot.size) return;
  const got = STAR_DAYS.map(d => starsGot.has(d)), all = got.every(Boolean);
  g.globalAlpha = 0.55;
  for (let i = 0; i < 6; i++) if (got[i] && got[i + 1]) { const a = crownPt(i), b = crownPt(i + 1); pline(g, a[0], a[1], b[0], b[1], '#ffd98a'); }
  if (all) { const a = crownPt(6), b = crownPt(0); pline(g, a[0], a[1], b[0], b[1], '#ffd98a'); }
  g.globalAlpha = 1;
  if (all) { glow(g, CROWN.cx, CROWN.cy, 34, GOLD, 0.22 + 0.1 * Math.sin(t * 2)); }
  for (let i = 0; i < 7; i++) {
    const [x, y] = crownPt(i);
    if (got[i]) {
      const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
      glow(g, x, y, 9, GOLD, 0.35 + tw * 0.25);
      R(g, x - 1, y, 3, 1, '#ffd34d'); R(g, x, y - 1, 1, 3, '#ffd34d'); P(g, x, y, '#fffbe0');
      if (tw > 0.8) { P(g, x - 2, y, '#fff2b0'); P(g, x + 2, y, '#fff2b0'); P(g, x, y - 2, '#fff2b0'); P(g, x, y + 2, '#fff2b0'); }
    } else { g.globalAlpha = 0.5 + 0.2 * Math.sin(t * 2 + i); P(g, x, y, '#6a64a8'); g.globalAlpha = 1; }
  }
}

let starFly = null;
const SF_DUR = 1.7;
function starPos(f, u) {
  const e = u * u * (3 - 2 * u);
  if (current === market) return [lerp(f.sx, f.tx, e) + Math.sin(u * Math.PI * 3) * 6 * (1 - u), lerp(f.sy, f.ty, e) - Math.sin(u * Math.PI) * 26];
  return [f.sx + Math.sin(u * 9) * 5, lerp(f.sy, -10, e)];
}
function startStarFly(day, then) {
  const tg = crownPt(STAR_DAYS.indexOf(day));
  starFly = { day, t: 0, sx: dog.x, sy: dog.y - 24, tx: tg[0], ty: tg[1], then };
}
function updateStarFly(dt) {
  if (!starFly) return;
  const f = starFly; f.t += dt;
  if (f.t < SF_DUR) return;
  starsGot.add(f.day); saveStars(); updateHUD();
  if (current === market) spawnBurst(f.tx, f.ty);
  try { chime(); } catch (e) {}
  starFly = null; f.then && f.then();
}
function drawStarFly(g, t) {
  if (!starFly) return;
  const f = starFly, u = clamp(f.t / SF_DUR, 0, 1);
  for (let k = 6; k >= 1; k--) { const [x, y] = starPos(f, Math.max(0, u - k * 0.03)); g.globalAlpha = 0.6 - k * 0.09; P(g, x, y, k % 2 ? '#fff2b0' : '#ffd34d'); }
  g.globalAlpha = 1;
  const [x, y] = starPos(f, u);
  glow(g, x, y, 14, GOLD, 0.6 + 0.2 * Math.sin(t * 12));
  pmap(g, DSTAR, { y: '#d4971e', Y: '#ffd34d', W: '#fffbe0' }, Math.round(x) - 2, Math.round(y) - 2);
}
function deliverStar(day) {
  sfxBark(1);
  const nm = dogName(), first = starsGot.size === 0;
  const line = day === 24 ? 'Wuff! Der letzte Stern! Der gehört ganz nach oben … ⭐'
    : first ? 'Wuff! Schau mal, was ich gefunden habe: einen Stern, direkt vom Himmel gefallen! ⭐' : 'Wuff! Noch ein Stern für dich! ⭐';
  sayThen(line, () => startStarFly(day, () => {
    const n = starsGot.size, here = current === market;
    if (n >= 7) { say(DOG_LINE_24, nm); return; }
    if (first) say((here ? 'Schau, er leuchtet jetzt oben links über dem Markt.' : 'Er ist hoch zum Himmel über dem Markt geflogen. Schau draussen nach oben!')
      + ' Bis Weihnachten fällt alle drei Tage einer vom Himmel. ✨', nm);
    else say(`Das ist Stern ${n} von 7! ✨`, nm);
  }), nm);
}

// ---------------------------------------------------------------- Kronen-Szene (vor der grossen Enthüllung)
let crown = null;
function startCrown() { crown = { t: 0, done: false }; burst.length = 0; uiOpen = 'crown'; $('hud').style.opacity = '0'; }
function updateCrown(dt) {
  if (!crown) return;
  crown.t += dt;
  if (crown.t > 2.45 && !crown.done) {
    crown.done = true; for (const d of STAR_DAYS) starsGot.add(d); saveStars(); updateStarHud();
    spawnBurst(240, 112); spawnBurst(240, 112); try { chime(); } catch (e) {}
  }
  if (crown.t > 7) endCrown();
}
function endCrown() { if (!crown) return; crown = null; uiOpen = null; startReveal(); }
function drawCrown(g, t) {
  if (!crown) return;
  const ct = crown.t, cx = 240, cy = 112, k = 3.4;
  g.globalAlpha = clamp(ct * 2, 0, 0.82); R(g, 0, 0, W, H, '#07040f'); g.globalAlpha = 1;
  const shown = clamp(Math.floor((ct - 0.5) / 0.28) + 1, 0, 7);
  g.globalAlpha = 0.85;
  for (let i = 0; i < 6; i++) if (i + 1 < shown) { const a = crownPt(i, cx, cy, k), b = crownPt(i + 1, cx, cy, k); pline(g, a[0], a[1], b[0], b[1], '#ffd98a', 2); }
  if (ct > 2.3) { g.globalAlpha = clamp((ct - 2.3) * 2, 0, 0.85); const a = crownPt(6, cx, cy, k), b = crownPt(0, cx, cy, k); pline(g, a[0], a[1], b[0], b[1], '#ffd98a', 2); }
  g.globalAlpha = 1;
  if (ct > 2.45) glow(g, cx, cy, 90, GOLD, clamp((ct - 2.45) * 0.8, 0, 0.5) * (0.85 + 0.15 * Math.sin(t * 4)));
  for (let i = 0; i < shown; i++) {
    const [x, y] = crownPt(i, cx, cy, k), tw = 0.5 + 0.5 * Math.sin(t * 4 + i), pop = clamp((ct - 0.5 - i * 0.28) * 5, 0, 1);
    glow(g, x, y, 18, GOLD, (0.4 + tw * 0.3) * pop);
    R(g, x - 3, y - 1, 7, 3, '#ffd34d'); R(g, x - 1, y - 3, 3, 7, '#ffd34d'); R(g, x - 1, y - 1, 3, 3, '#fffbe0');
  }
  if (ct > 2.8) {
    g.globalAlpha = clamp((ct - 2.8) * 1.5, 0, 1);
    txtC(g, 'DIE KRONE LEUCHTET!', 240, 22, '#ffd98a', 2, '#5a1a3a');
    txtC(g, 'FÜR PRINZESSIN ' + herName(), 240, 40, '#ffb0dc', 1, '#3a0a20');
    if (ct > 3.4) txtC(g, 'E: WEITER', 240, 252, '#fff4e0');
    g.globalAlpha = 1;
  }
}

// =====================================================================
//  Partikel
// =====================================================================
const snow = [];
for (let i = 0; i < 140; i++) snow.push({ x: rnd() * W, y: rnd() * H, s: rnd() < 0.2 ? 2 : 1, v: 6 + rnd() * 14, ph: rnd() * 6 });
let steamP = [], sparks = [], burst = [];
function updateParticles(dt, sc) {
  for (const f of snow) { f.y += f.v * dt * (f.s === 2 ? 1.4 : 1); f.x += Math.sin(f.ph + f.y * 0.03) * 6 * dt; if (f.y > H) { f.y = -2; f.x = rnd() * W; } }
  for (const e of sc.steam) if (rnd() < e.rate) steamP.push({ x: e.x + (rnd() - 0.5) * 4, y: e.y, life: 0, max: 1.5 + rnd(), sc: sc.id });
  steamP = steamP.filter(p => { p.life += dt; p.y -= 9 * dt; p.x += Math.sin(p.life * 3 + p.y) * 4 * dt; return p.life < p.max; });
  if (player.moving && rnd() < 0.35) sparks.push({ x: player.x + (rnd() - 0.5) * 10, y: player.y - 4 - rnd() * 12, life: 0, c: rnd() > 0.5 ? '#ffd98a' : '#ffb0dc' });
  sparks = sparks.filter(p => { p.life += dt; p.y -= 6 * dt; return p.life < 0.6; });
  burst = burst.filter(p => { p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; return p.life < p.max; });
}
function spawnBurst(x, y) {
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, v = 30 + rnd() * 70; burst.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0, max: 0.8 + rnd() * 0.6, c: ['#ffd34d', '#ff8cc6', '#fff4e0', '#ff5a7a'][i % 4] }); }
}

// =====================================================================
//  Steuerung
// =====================================================================
const keys = {};
let current = market, fade = 0, fadeTo = null, uiOpen = null, started = false;
addEventListener('keydown', e => {
  if (!started) return;
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  const k = e.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
  if (uiOpen === 'angel' || uiOpen === 'name') return;
  if (uiOpen === 'crown') { if (['e', 'E', ' ', 'Enter', 'Escape'].includes(k) && !e.repeat && crown && crown.t > 3.4) endCrown(); return; }
  if (uiOpen === 'reveal') { if (['e', 'E', ' ', 'Enter', 'Escape'].includes(k) && !e.repeat && reveal && reveal.t > 2) endReveal(); return; }
  if (uiOpen === 'tut') { if (['e', 'E', ' ', 'Enter', 'ArrowRight'].includes(k) && !e.repeat) { e.preventDefault(); tutNext(); } return; }
  if (uiOpen === 'modal' && (k === 'ArrowDown' || k === 'ArrowUp')) { $('mCard').scrollBy({ top: (k === 'ArrowDown' ? 1 : -1) * $('mCard').clientHeight * 0.4, behavior: 'smooth' }); return; }
  if (uiOpen === 'modal' && (k === ' ' || k === 'e' || k === 'E' || k === 'Enter') && !e.repeat && moreBelow()) { $('mCard').scrollBy({ top: $('mCard').clientHeight * 0.6, behavior: 'smooth' }); return; }
  if (uiOpen) {
    if (['e', 'E', ' ', 'Enter', 'Escape'].includes(k) && !e.repeat) closeUI();
    return;
  }
  keys[k] = true;
  if ((k === 'e' || k === 'E' || k === ' ' || k === 'Enter') && !e.repeat) interact();
  if (k === 'Escape' && current !== market) leaveShop();
  if ((k === 'k' || k === 'K') && !e.repeat) openCalendar();
  if ((k === 'm' || k === 'M') && !e.repeat) toggleMusic();
  if ((k === 'h' || k === 'H') && !e.repeat) openTutorial();
});
addEventListener('keyup', e => { keys[e.key] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

function blocked(sc, x, y) {
  const b = sc.bounds;
  if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) return true;
  for (const s of sc.solids) if (x + 4 > s.x && x - 4 < s.x + s.w && y + 1 > s.y && y - 2 < s.y + s.h) return true;
  return false;
}
function inZone(z) { return player.x >= z.x && player.x <= z.x + z.w && player.y >= z.y && player.y <= z.y + z.h; }
function spotsIn(sc) { return SPOTS.filter(s => s.scene === sc.id); }
function nearest() {
  let best = null, bd = 1e9;
  const cands = current.interact.concat(spotsIn(current).map(s => ({ kind: 'spot', spot: s, zone: s.zone, bx: s.px, by: s.py })));
  for (const it of cands) {
    if (!inZone(it.zone)) continue;
    const cx = it.zone.x + it.zone.w / 2, cy = it.zone.y + it.zone.h / 2, d = (cx - player.x) ** 2 + (cy - player.y) ** 2;
    if (d < bd) { bd = d; best = it; }
  }
  if (!best) best = dogCandidate();
  return best;
}
function interact() {
  if (fadeTo) return;
  const it = nearest();
  if (!it) return;
  if (it.kind === 'door') enterShop(it.stall);
  else if (it.kind === 'dog') petDog();
  else if (it.kind === 'dogIntro') dogIntro();
  else if (it.kind === 'cat') {
    const days = spotsIn(current).filter(s => s.day <= unlocked && !found.has(s.day)).map(s => s.day);
    if (days.length) say(days.includes(unlocked) ? '*schnurr* … Psst! Hier drin ist heute etwas für dich versteckt.' : '*schnurr* … Hier liegt noch ein Türchen herum, das du verpasst hast!');
    else say(['*schnurr* … Heute nicht hier, Prinzessin.', 'Miau! Die Katze blinzelt dich verschlafen an.', '*schnurr* … Vielleicht draussen auf dem Markt?'][Math.floor(rnd() * 3)]);
  } else if (it.kind === 'spot') {
    const s = it.spot;
    if (s.day > unlocked) {
      const n = s.day - unlocked;
      say(['Hmm… hier glitzert noch nichts.', 'Da ist etwas versteckt… aber es ist noch zu früh!', 'Hier ist noch alles still. Vielleicht in ein paar Tagen?'][s.day % 3] + (n <= 3 ? ` (Noch ${n} ${n === 1 ? 'Tag' : 'Tage'}…)` : ''));
    } else {
      const first = !found.has(s.day);
      found.add(s.day); saveFound(); updateHUD();
      if (first && s.day === 24) { startCrown(); }
      else if (first) { spawnBurst(s.px, s.py + 4); chime(); setTimeout(() => openDoor(s.day), 700); }
      else openDoor(s.day);
    }
  }
}

function enterShop(id) { fadeTo = { scene: scenes['shop' + id], x: 240, y: 252, dir: 'up' }; }
function leaveShop() {
  if (fadeTo) return;
  const st = current.stall, G = stallGeom(st);
  fadeTo = { scene: market, x: G.dx + G.dw / 2, y: 176, dir: 'down' };
}

function update(dt) {
  if (fadeTo) {
    fade += dt * 4;
    if (fade >= 1) { current = fadeTo.scene; player.x = fadeTo.x; player.y = fadeTo.y; player.dir = fadeTo.dir; fadeTo = null; fade = 1; dogWarp(); }
    player.moving = false;
  } else if (fade > 0) fade = Math.max(0, fade - dt * 3);
  if (!fadeTo && !uiOpen && started) {
    let vx = 0, vy = 0;
    if (keys.ArrowLeft || keys.a || keys.A) vx -= 1;
    if (keys.ArrowRight || keys.d || keys.D) vx += 1;
    if (keys.ArrowUp || keys.w || keys.W) vy -= 1;
    if (keys.ArrowDown || keys.s || keys.S) vy += 1;
    player.moving = !!(vx || vy);
    if (player.moving) {
      const len = Math.hypot(vx, vy), sp = 62;
      vx = vx / len * sp * dt; vy = vy / len * sp * dt;
      if (Math.abs(vx) > 0.0001) player.dir = vx < 0 ? 'left' : 'right';
      if (Math.abs(vy) > Math.abs(vx) * 1.2) player.dir = vy < 0 ? 'up' : 'down';
      if (!blocked(current, player.x + vx, player.y)) player.x += vx;
      if (!blocked(current, player.x, player.y + vy)) player.y += vy;
      player.anim += dt;
      const sn = Math.floor(player.anim * 4); if (sn !== player.lastStep) { player.lastStep = sn; sfxStep(current !== market); }
      if (current !== market && player.y >= current.bounds.y1 - 3 && player.x > 214 && player.x < 266 && vy > 0) leaveShop();
    }
  }
  updateParticles(dt, current);
  updateReveal(dt);
  updateAngel(dt);
  updateDog(dt);
  updateStarFly(dt);
  updateCrown(dt);
}

// =====================================================================
//  Zeichnen
// =====================================================================
function drawGlows(g, sc, t) {
  for (const l of sc.glows) {
    const f = l.fl ? 0.88 + 0.12 * Math.sin(t * 7 + l.x) * Math.sin(t * 2.3 + l.y) : 1;
    glow(g, l.x, l.y, l.r, l.c, l.a * f, l.sy || 1);
  }
}
function drawFlames(g, sc, t) {
  for (const f of sc.flames) {
    const k = Math.sin(t * 13 + f.x * 1.7) * Math.sin(t * 7.3 + f.x), h = (f.s ? 3 : 2) + (k > 0.3 ? 1 : 0);
    R(g, f.x, f.y - h + 1, 1, h, '#ffb23c'); P(g, f.x, f.y, '#fff2b0'); if (f.s) { P(g, f.x - 1, f.y, '#ff8a2a'); P(g, f.x + 1, f.y, '#ff8a2a'); }
    glow(g, f.x, f.y - 1, f.s ? 12 : 8, CANDLE, 0.42 + k * 0.08);
  }
}
function drawSteam(g, sc) {
  for (const p of steamP) { if (p.sc !== sc.id) continue; g.globalAlpha = 0.35 * (1 - p.life / p.max); R(g, p.x, p.y, p.life > 0.8 ? 2 : 1, p.life > 0.8 ? 2 : 1, '#e8e4f8'); }
  g.globalAlpha = 1;
}
function drawPlaque(g, s, t) {
  const isFound = found.has(s.day), open = s.day <= unlocked;
  const d = Math.hypot(player.x - s.px, player.y - (s.py + 20));
  const str = String(s.day), w = txtW(str) + 6;
  if (!open) {
    const x = Math.round(s.px - w / 2), y = s.py;
    g.globalAlpha = clamp(1.3 - d / 160, 0.55, 0.9);
    R(g, x - 1, y - 1, w + 2, 9, '#6a5a6e'); R(g, x, y, w, 7, '#3a2c3c'); txt(g, str, x + 3, y + 1, '#a898aa');
    pmap(g, ['.kk.', 'k..k', 'kkkk', 'kLkk', 'kkkk'], { k: '#c8b8c8', L: '#3a2c3c' }, x + w - 2, y - 4);
    g.globalAlpha = 1; return;
  }
  const bob = isFound ? 0 : Math.round(Math.sin(t * 3 + s.day) * 1.2);
  const x = Math.round(s.px - w / 2), y = s.py + bob;
  if (!isFound) {
    const tw = 0.5 + 0.5 * Math.sin(t * 4 + s.day * 1.3);
    glow(g, s.px, y + 4, 14, GOLD, 0.3 + tw * 0.3);
    for (let i = 0; i < 3; i++) { const ang = t * 1.6 + i * 2.1 + s.day, rr = 9 + Math.sin(t * 2 + i) * 2; const sa = 0.5 + 0.5 * Math.sin(t * 5 + i * 2); g.globalAlpha = sa; P(g, s.px + Math.cos(ang) * rr, y + 4 + Math.sin(ang) * rr * 0.7, i % 2 ? '#ffd98a' : '#fff4e0'); }
    g.globalAlpha = 1;
  }
  R(g, x - 1, y - 1, w + 2, 9, '#ffd34d'); R(g, x, y, w, 7, isFound ? '#2f6b3f' : '#b8283a');
  R(g, x, y, w, 1, isFound ? '#4a9a5e' : '#e04a5a');
  txt(g, str, x + 3, y + 1, '#fff4e0');
  if (isFound) pmap(g, ['.y.', 'yyy', '.y.'], { y: '#ffd34d' }, x + w - 1, y - 3);
}
function drawPrompt(g, t) {
  if (fadeTo || uiOpen || angel) return;
  const it = nearest(); if (!it) return;
  const x = Math.round(player.x), y = Math.round(player.y - 36 + Math.sin(t * 5) * 1.2);
  R(g, x - 5, y, 11, 9, '#2a1426'); R(g, x - 4, y + 1, 9, 7, '#fff4e0'); R(g, x - 4, y + 7, 9, 1, '#d8c8b8'); P(g, x, y + 9, '#2a1426');
  txt(g, 'E', x - 1, y + 2, '#b8283a');
}
function drawWindowsDyn(g, sc, t) {
  for (const w of sc.decoDyn) if (w.kind === 'window') {
    for (let i = 0; i < 12; i++) { const fy = (t * (8 + i % 4 * 3) + i * 17) % w.h, fx = (i * 7.3 + Math.sin(t + i) * 3) % w.w; P(g, w.x + Math.abs(fx), w.y + fy, '#e6eaff'); }
  }
}

function render(t) {
  const g = ctx, sc = current;
  if (sc === market) {
    g.drawImage(marketBG, 0, 0);
    for (let i = 0; i < 14; i++) { const x = (i * 97 + 31) % W, y = (i * 53 + 7) % 84; const a = 0.5 + 0.5 * Math.sin(t * (1 + i % 3) + i); g.globalAlpha = a; P(g, x, y, '#fff8e0'); if (a > 0.9) { P(g, x - 1, y, '#8f8ac4'); P(g, x + 1, y, '#8f8ac4'); P(g, x, y - 1, '#8f8ac4'); P(g, x, y + 1, '#8f8ac4'); } }
    g.globalAlpha = 1;
    drawConstellation(g, t);
  } else {
    g.drawImage(sc.bg, 0, 0);
    drawWindowsDyn(g, sc, t);
  }
  drawFlames(g, sc, t);
  const ents = sc.ents.concat([{ y: player.y, draw: drawPlayer }]);
  if (dogOn()) ents.push({ y: dog.y, draw: drawDog });
  ents.sort((a, b) => a.y - b.y);
  for (const e of ents) e.draw(g, t);
  drawGlows(g, sc, t);
  drawSteam(g, sc);
  for (const p of sparks) { g.globalAlpha = 1 - p.life / 0.6; P(g, p.x, p.y, p.c); }
  g.globalAlpha = 1;
  for (const s of spotsIn(sc)) drawPlaque(g, s, t);
  drawBulbs(g, sc, t);
  if (sc === market) for (const f of snow) { g.globalAlpha = f.s === 2 ? 0.95 : 0.7; R(g, f.x, f.y, f.s, f.s, '#eef0ff'); }
  g.globalAlpha = 1;
  for (const p of burst) { g.globalAlpha = 1 - p.life / p.max; R(g, p.x, p.y, 2, 2, p.c); }
  g.globalAlpha = 1;
  drawDogFx(g, t);
  drawStarFly(g, t);
  g.drawImage(vignC, 0, 0);
  drawAngel(g, t);
  drawPrompt(g, t);
  drawReveal(g, t);
  drawCrown(g, t);
  if (reveal || crown) { for (const p of burst) { g.globalAlpha = 1 - p.life / p.max; R(g, p.x, p.y, 2, 2, p.c); } g.globalAlpha = 1; }
  if (fade > 0) { g.globalAlpha = clamp(fade, 0, 1); R(g, 0, 0, W, H, '#05030c'); g.globalAlpha = 1; }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); render(now / 1000);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// =====================================================================
//  UI: Dialog, Türchen, Kalender
// =====================================================================
// =====================================================================
//  Gutschein-Icons (24 × 24 Pixel)
// =====================================================================
const ICONS = {
  spiele(g) {
    R(g, 3, 6, 10, 14, '#2a1426'); R(g, 4, 7, 8, 12, '#d8344c'); ell(g, 8, 13, 3, 4, '#fff4e0'); txt(g, '1', 7, 11, '#d8344c');
    R(g, 9, 4, 10, 14, '#2a1426'); R(g, 10, 5, 8, 12, '#3a6ab8'); ell(g, 14, 11, 3, 4, '#fff4e0'); txt(g, '+', 13, 9, '#3a6ab8');
    R(g, 14, 15, 8, 8, '#2a1426'); R(g, 15, 16, 6, 6, '#fff4e0'); P(g, 16, 17, '#2a1426'); P(g, 18, 19, '#2a1426'); P(g, 20, 21, '#2a1426'); P(g, 20, 17, '#2a1426'); P(g, 16, 21, '#2a1426');
    circ(g, 5, 20, 2, '#8a4a22'); P(g, 4, 19, '#c88a50');
  },
  wald(g) {
    R(g, 0, 18, 24, 6, '#e6eaff'); R(g, 0, 18, 24, 1, '#ffffff');
    const pine = (x, y, s) => { for (let i = 0; i < s; i++) { R(g, x - Math.floor(i / 2), y + i, Math.floor(i / 2) * 2 + 1, 1, i % 4 === 0 ? '#e6eaff' : '#2d6a4a'); } R(g, x - 1, y + s, 2, 3, '#5a321c'); };
    pine(7, 3, 15); pine(17, 6, 12);
    for (const [x, y] of [[2, 3], [12, 2], [21, 4], [14, 12], [3, 12]]) P(g, x, y, '#ffffff');
  },
  kaffee(g) {
    R(g, 4, 10, 13, 11, '#2a1426'); R(g, 5, 10, 11, 10, '#fff4e0'); R(g, 5, 10, 11, 2, '#8a4a22'); pmap(g, ['x.x', 'xxx', '.x.'], { x: '#f3d9b8' }, 9, 10);
    R(g, 16, 12, 4, 6, '#2a1426'); R(g, 17, 13, 2, 4, '#fff4e0'); R(g, 3, 21, 16, 2, '#c8924a');
    for (const x of [7, 11, 14]) { P(g, x, 7, '#e8e4f8'); P(g, x + 1, 5, '#e8e4f8'); P(g, x, 3, '#e8e4f8'); }
  },
  brunch(g) {
    ell(g, 12, 19, 11, 3, '#e8e4f8'); ell(g, 12, 18, 10, 2, '#ffffff');
    R(g, 3, 9, 8, 8, '#2a1426'); R(g, 4, 9, 6, 7, '#fff4e0'); R(g, 4, 9, 6, 2, '#8a4a22'); R(g, 10, 11, 2, 3, '#2a1426');
    P(g, 6, 6, '#e8e4f8'); P(g, 7, 4, '#e8e4f8');
    for (let i = 0; i < 9; i++) { const h = 4 - Math.abs(i - 4) * 0.6; R(g, 13 + i, 16 - h, 1, h + 1, i % 2 ? '#d89a40' : '#f0c060'); }
    R(g, 13, 16, 9, 1, '#a0602e');
  },
  therme(g) {
    R(g, 1, 12, 22, 11, '#2a1426'); R(g, 2, 13, 20, 9, '#4ab8d8'); for (let x = 2; x < 22; x++) P(g, x, 14 + (x % 4 < 2 ? 0 : 1), '#a8ecff'); for (let x = 3; x < 21; x += 3) P(g, x, 18 + (x % 2), '#7ad8f0');
    for (const x of [6, 12, 18]) for (let y = 2; y < 11; y++) P(g, x + (Math.floor(y / 2) % 2 ? 1 : 0), y, 'rgba(255,255,255,.85)');
    R(g, 15, 9, 5, 3, '#f7cfb0'); circ(g, 17, 8, 2, '#f0cd82');
  },
  malen(g) {
    ell(g, 11, 13, 10, 8, '#2a1426'); ell(g, 11, 13, 9, 7, '#e8c890'); circ(g, 15, 16, 2, '#2a1426');
    for (const [x, y, c] of [[6, 10, '#d8344c'], [10, 8, '#ffd34d'], [15, 9, '#3a6ab8'], [6, 15, '#2f6b3f'], [10, 17, '#ff8cc6']]) circ(g, x, y, 1, c);
    for (let i = 0; i < 9; i++) P(g, 14 + i, 13 - i, '#8a4a22'); R(g, 22, 3, 1, 1, '#2a1426'); P(g, 13, 14, '#ff8cc6'); P(g, 14, 14, '#ff8cc6');
  },
  eislauf(g) {
    R(g, 6, 3, 8, 10, '#2a1426'); R(g, 7, 4, 6, 9, '#fff4e0'); for (let y = 5; y < 12; y += 2) { P(g, 9, y, '#d8344c'); P(g, 11, y, '#d8344c'); }
    R(g, 6, 12, 14, 5, '#2a1426'); R(g, 7, 13, 12, 3, '#fff4e0'); R(g, 7, 17, 2, 2, '#8a8aa0'); R(g, 16, 17, 2, 2, '#8a8aa0');
    R(g, 4, 19, 17, 2, '#c8d0ff'); P(g, 21, 18, '#c8d0ff'); P(g, 3, 20, '#ffffff');
  },
  kuchen(g) {
    R(g, 3, 11, 18, 10, '#2a1426'); R(g, 4, 12, 16, 3, '#fff4e0'); R(g, 4, 15, 16, 5, '#c88a50'); for (let x = 5; x < 20; x += 3) P(g, x, 17, '#e8a040');
    R(g, 10, 6, 5, 3, '#ff8a2a'); R(g, 11, 9, 3, 2, '#ff8a2a'); P(g, 12, 11, '#ff8a2a'); R(g, 11, 4, 1, 2, '#2f8a3f'); R(g, 13, 3, 1, 3, '#2f8a3f');
    R(g, 2, 21, 20, 1, '#c8924a');
  },
  film(g) {
    for (let i = 0; i < 10; i++) R(g, 5 + Math.floor(i / 5), 10 + i, 14 - Math.floor(i / 5) * 2, 1, (Math.floor((i + 0) / 1) % 2) ? '#d8344c' : '#d8344c');
    for (let x = 6; x < 18; x += 3) R(g, x, 10, 1, 10, '#fff4e0');
    for (const [x, y] of [[6, 8], [9, 6], [12, 7], [15, 6], [17, 8], [8, 4], [13, 4]]) circ(g, x, y, 2, '#fff4e0');
    for (const [x, y] of [[2, 3], [21, 5], [20, 14]]) { P(g, x, y, '#ffd34d'); P(g, x - 1, y, '#ffd34d'); P(g, x + 1, y, '#ffd34d'); P(g, x, y - 1, '#ffd34d'); P(g, x, y + 1, '#ffd34d'); }
  },
  joker(g) {
    R(g, 5, 2, 14, 20, '#2a1426'); R(g, 6, 3, 12, 18, '#fff4e0'); R(g, 7, 4, 10, 16, '#ffeaf4');
    pmap(g, ['....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '.yyy.yyy.', 'yy.....yy'], { y: '#ffd34d' }, 8, 6);
    txt(g, '?', 11, 14, '#d8344c'); P(g, 7, 4, '#d8344c'); P(g, 16, 19, '#d8344c');
  },
  buch(g) {
    R(g, 2, 7, 20, 13, '#2a1426'); R(g, 3, 8, 8, 11, '#fff4e0'); R(g, 13, 8, 8, 11, '#fff4e0'); R(g, 11, 7, 2, 13, '#8a4a22');
    for (let y = 10; y < 18; y += 2) { R(g, 4, y, 6, 1, '#c8b8a8'); R(g, 14, y, 6, 1, '#c8b8a8'); }
    pmap(g, ['.x.x.', 'xxxxx', '.xxx.', '..x..'], { x: '#ff5a8a' }, 10, 2);
  },
  fondue(g) {
    R(g, 4, 10, 16, 9, '#2a1426'); R(g, 5, 11, 14, 7, '#b8283a'); R(g, 5, 11, 14, 2, '#ffd970'); P(g, 8, 13, '#ffd970'); P(g, 14, 13, '#ffd970'); R(g, 8, 13, 1, 2, '#ffd970');
    R(g, 2, 11, 3, 2, '#2a1426'); R(g, 19, 11, 3, 2, '#2a1426'); R(g, 7, 19, 2, 3, '#2a1426'); R(g, 15, 19, 2, 3, '#2a1426');
    for (let i = 0; i < 9; i++) P(g, 15 + Math.floor(i * 0.6), 9 - i, '#8a8aa0'); R(g, 19, 1, 3, 2, '#e8c890');
    for (const x of [8, 11]) { P(g, x, 7, '#e8e4f8'); P(g, x + 1, 5, '#e8e4f8'); }
  },
  see(g) {
    R(g, 0, 0, 24, 13, '#ff9a6a'); R(g, 0, 0, 24, 4, '#c85a8a'); R(g, 0, 4, 24, 3, '#e8708a');
    circ(g, 12, 13, 5, '#ffe08a'); for (let x = 0; x < 24; x++) { const h = Math.round(3 + 2 * Math.sin(x / 3)); R(g, x, 13 - h, 1, h, '#5a3a6a'); }
    R(g, 0, 13, 24, 11, '#3a5a9a'); for (let y = 14; y < 24; y += 2) R(g, 9 + (y % 4), y, 6 - (y - 14) / 3, 1, '#ffd08a');
  },
  fruehstueck(g) {
    R(g, 1, 14, 22, 3, '#c8924a'); R(g, 3, 17, 2, 5, '#8a5a2a'); R(g, 19, 17, 2, 5, '#8a5a2a'); R(g, 1, 14, 22, 1, '#e8b060');
    R(g, 3, 8, 6, 6, '#fff4e0'); R(g, 3, 8, 6, 1, '#8a4a22'); R(g, 9, 9, 2, 3, '#fff4e0'); P(g, 5, 5, '#e8e4f8'); P(g, 6, 3, '#e8e4f8');
    ell(g, 15, 11, 3, 3, '#ffffff'); circ(g, 15, 11, 1, '#ffb020');
    pmap(g, ['x.x', 'xxx', '.x.'], { x: '#ff5a8a' }, 19, 5);
  },
  spa(g) {
    R(g, 3, 15, 12, 3, '#ff9ccf'); R(g, 2, 18, 14, 3, '#fff4e0'); R(g, 3, 21, 12, 2, '#c8e8d8');
    R(g, 17, 10, 4, 12, '#f3e2c0'); P(g, 19, 9, '#2a1426'); R(g, 19, 6, 1, 3, '#ffb23c'); P(g, 19, 5, '#fff2b0');
    ell(g, 8, 10, 4, 2, '#4a9a5e'); P(g, 8, 9, '#8ad89a'); ell(g, 6, 6, 2, 3, '#4a9a5e'); ell(g, 10, 6, 2, 3, '#4a9a5e');
  },
  kochen(g) {
    circ(g, 8, 5, 3, '#ffffff'); circ(g, 12, 4, 3, '#ffffff'); circ(g, 16, 5, 3, '#ffffff'); R(g, 7, 6, 11, 5, '#ffffff'); R(g, 7, 10, 11, 1, '#d8d0e0');
    R(g, 3, 14, 18, 8, '#2a1426'); R(g, 4, 15, 16, 6, '#8a8aa0'); R(g, 4, 15, 16, 1, '#c8c8d8'); R(g, 1, 15, 3, 2, '#2a1426'); R(g, 20, 15, 3, 2, '#2a1426');
    for (const x of [8, 12, 16]) P(g, x, 13, '#e8e4f8');
  },
  silvester(g) {
    const burst = (cx, cy, c) => { for (let a = 0; a < 6.28; a += 0.785) { P(g, cx + Math.round(Math.cos(a) * 4), cy + Math.round(Math.sin(a) * 4), c); P(g, cx + Math.round(Math.cos(a) * 2), cy + Math.round(Math.sin(a) * 2), c); } P(g, cx, cy, '#ffffff'); };
    burst(6, 6, '#ffd34d'); burst(17, 5, '#ff8cc6'); burst(12, 11, '#8ad8ff');
    const glass = (x, lean) => { R(g, x, 15, 4, 4, '#ffe08a'); R(g, x, 15, 4, 1, '#fff4e0'); R(g, x + 1, 19, 2, 3, '#e8e4f8'); R(g, x - 1, 22, 6, 1, '#e8e4f8'); };
    glass(6); glass(14); P(g, 11, 14, '#ffd34d'); P(g, 12, 13, '#ffd34d');
  },
  foto(g) {
    R(g, 2, 7, 20, 13, '#2a1426'); R(g, 3, 8, 18, 11, '#ff9ccf'); R(g, 7, 5, 6, 3, '#2a1426'); R(g, 17, 9, 3, 2, '#fff4e0');
    circ(g, 12, 13, 5, '#2a1426'); circ(g, 12, 13, 3, '#4a6a9a'); P(g, 11, 12, '#ffffff'); P(g, 10, 11, '#c8e0ff');
  },
  herz(g) { pmap(g, ['..xxx...xxx..', '.xxxxx.xxxxx.', 'xxwxxxxxxxxxx', 'xxwxxxxxxxxxx', 'xxxxxxxxxxxxx', '.xxxxxxxxxxx.', '..xxxxxxxxx..', '...xxxxxxx...', '....xxxxx....', '.....xxx.....', '......x......'], { x: '#ff5a8a', w: '#ffd0e0' }, 5, 6); },
  airwrap(g) { pmap(g, AIRWRAP, AIRWRAP_PAL, 7, -4); }
};
const ICON_NAMES = { spiele: 'Spiele', wald: 'Schnee & Wald', kaffee: 'Kaffee', brunch: 'Brunch', therme: 'Thermalbad', malen: 'Malen', eislauf: 'Schlittschuh', kuchen: 'Kuchen', film: 'Filmabend',
  joker: 'Joker', buch: 'Buch', fondue: 'Fondue', see: 'Sonnenuntergang', fruehstueck: 'Frühstück', spa: 'Spa', kochen: 'Kochen', silvester: 'Silvester', foto: 'Foto', herz: 'Herz', airwrap: 'Airwrap' };
function iconCanvas(key) {
  const c = el('canvas', { width: 24, height: 24, class: 'tIcon' });
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  (ICONS[key] || ICONS.herz)(g); return c;
}
function ticketEl(v) {
  const t = el('div', { class: 'ticket' });
  const stub = el('div', { class: 'tStub' }); stub.appendChild(iconCanvas(v.icon)); t.appendChild(stub);
  const m = el('div', { class: 'tMain' });
  m.appendChild(el('div', { class: 'tLabel' }, '✦ GUTSCHEIN ✦'));
  m.appendChild(el('div', { class: 'tWhat' }, v.what || ''));
  if (v.note) m.appendChild(el('div', { class: 'tNote' }, v.note));
  const f = el('div', { class: 'tFoot' });
  f.appendChild(el('span', {}, `Für: Prinzessin ${CFG.name || 'Loulou'} 👑`)); f.appendChild(el('span', {}, 'Gültig: für immer ♾'));
  m.appendChild(f); t.appendChild(m); return t;
}

// =====================================================================
//  Tag 24: die grosse Enthüllung
// =====================================================================
const AIRWRAP = [
  '..kkkkk..', '.kdrrRdk.', '.kdrRrdk.', '.kdRrrdk.', '.kdrrRdk.', '.kdrRrdk.', '.kdRrrdk.', '.kdrrRdk.', '.kdrRrdk.', '.kdRrrdk.',
  '.kkkkkkk.', '..kpppk..', '..kpPpk..', '.kdrRRdk.', '.kdrRRdk.', '.kdrRRdk.', '.kdrwRdk.', '.kdrRRdk.', '.kdrRRdk.', '.kdrRRdk.',
  '.kdrRRdk.', '.kdkkkdk.', '.kdrRRdk.', '.kdkkkdk.', '.kdrRRdk.', '.kdrRRdk.', '..kdddk..', '...kkk...', '....k....', '....k....'];
const AIRWRAP_PAL = { k: '#3a2026', d: '#b87462', r: '#e7a995', R: '#f9d6c8', p: '#ff9ccf', P: '#ffd0e8', w: '#ffffff' };
let reveal = null;
function startReveal() { reveal = { t: 0, opened: false }; burst.length = 0; uiOpen = 'reveal'; $('hud').style.opacity = '0'; }
function updateReveal(dt) {
  if (!reveal) return;
  reveal.t += dt;
  if (reveal.t > 1.25 && !reveal.popped) { reveal.popped = true; spawnBurst(240, 150); spawnBurst(240, 150); try { chime(); } catch (e) {} }
  if (reveal.t > 6.5) endReveal();
}
function endReveal() { if (!reveal) return; reveal = null; uiOpen = null; $('hud').style.opacity = ''; openDoor(24); }
function drawReveal(g, t) {
  if (!reveal) return;
  const rt = reveal.t, cx = 240;
  g.globalAlpha = clamp(rt * 1.5, 0, 0.78); R(g, 0, 0, W, H, '#07040f'); g.globalAlpha = 1;
  // Lichtstrahlen
  if (rt > 1.2) {
    const a = clamp((rt - 1.2) * 0.8, 0, 1);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 10; i++) {
      const ang = i / 10 * Math.PI * 2 + t * 0.25, len = 160;
      g.globalAlpha = 0.07 * a; g.fillStyle = i % 2 ? 'rgb(255,200,170)' : 'rgb(255,150,200)';
      g.beginPath(); g.moveTo(cx, 120); g.lineTo(cx + Math.cos(ang - 0.12) * len, 120 + Math.sin(ang - 0.12) * len); g.lineTo(cx + Math.cos(ang + 0.12) * len, 120 + Math.sin(ang + 0.12) * len); g.fill();
    }
    g.restore();
    glow(g, cx, 120, 70, '255,190,200', 0.5 * a);
  }
  // Geschenk
  const drop = clamp(rt / 0.6, 0, 1), by = Math.round(lerp(-40, 168, 1 - Math.pow(1 - drop, 3)));
  const wig = rt > 0.6 && rt < 1.2 ? Math.round(Math.sin(rt * 40) * 1.5) : 0;
  const bx = cx - 22 + wig;
  R(g, bx, by, 44, 30, '#7a1a3a'); R(g, bx + 1, by + 1, 42, 28, '#e04a8a'); R(g, bx + 1, by + 1, 42, 3, '#ff8cc6'); R(g, bx + 19, by, 6, 30, '#ffd34d'); R(g, bx + 20, by, 2, 30, '#fff2b0');
  const lidUp = rt > 1.2 ? Math.min(60, (rt - 1.2) * 120) : 0, lidX = rt > 1.2 ? Math.min(40, (rt - 1.2) * 70) : 0;
  const ly = by - 8 - lidUp, lx = bx - 3 + lidX;
  if (lidUp < 60) {
    R(g, lx, ly, 50, 9, '#7a1a3a'); R(g, lx + 1, ly + 1, 48, 7, '#ff6aa8'); R(g, lx + 22, ly, 6, 9, '#ffd34d');
    circ(g, lx + 19, ly - 3, 4, '#ffd34d'); circ(g, lx + 31, ly - 3, 4, '#ffd34d'); circ(g, lx + 19, ly - 3, 2, '#d4971e'); circ(g, lx + 31, ly - 3, 2, '#d4971e');
  }
  // Airwrap steigt auf
  if (rt > 1.4) {
    const up = clamp((rt - 1.4) / 1.3, 0, 1), ease = 1 - Math.pow(1 - up, 3);
    const ay = Math.round(lerp(by - 40, 52, ease) + Math.sin(t * 2.2) * 2);
    glow(g, cx, ay + 44, 44, '255,200,190', 0.55);
    g.save(); g.translate(cx - 13, ay); g.scale(3, 3); pmap(g, AIRWRAP, AIRWRAP_PAL, 0, 0); g.restore();
    for (let i = 0; i < 8; i++) { const a2 = t * 1.3 + i * 0.785, r2 = 34 + Math.sin(t * 3 + i) * 4; const sa = 0.5 + 0.5 * Math.sin(t * 6 + i); g.globalAlpha = sa; R(g, cx + Math.cos(a2) * r2, ay + 44 + Math.sin(a2) * r2 * 0.8, 2, 2, i % 2 ? '#ffd0e8' : '#fff2b0'); }
    g.globalAlpha = 1;
  }
  if (rt > 2.8) {
    const a = clamp((rt - 2.8) * 1.5, 0, 1); g.globalAlpha = a;
    txtC(g, 'FROHE WEIHNACHTEN!', cx, 18, '#ffd98a', 2, '#5a1a3a');
    txtC(g, 'PRINZESSIN ' + (CFG.name || 'LOULOU'), cx, 34, '#ffb0dc', 1, '#3a0a20');
    if (rt > 4) txtC(g, 'E: WEITER', cx, 252, '#fff4e0');
    g.globalAlpha = 1;
  }
}

// =====================================================================
//  Engel Stella – Begrüssung beim allerersten Start
// =====================================================================
const ANGEL_A = [
  '......OOOOO......', '.....O.....O.....', '......OOOOO......', '......KKKKK......', '.....KHHHHHK.....', '....KHSSSSSHK....',
  'WW..KHSESESHK..WW', 'WWW.KHSBSBSHK.WWW', '.WWWWKHSSSHKWWWW.', '.bWWWWKKKKKWWWWb.', '..bWWKwwwwwKWWb..', '...bbKwwwwwKbb...',
  '....KwwwwwwwK....', '....KwvwwwvwK....', '...KwwvwwwvwwK...', '...KwwwwwwwwwK...', '..KwvwwwwwwwvwK..', '..KwwwwwwwwwwwK..', '...KKKKKKKKKKK...'];
const ANGEL_B = ANGEL_A.slice();
ANGEL_B[6] = '....KHSESESHK....'; ANGEL_B[7] = '....KHSBSBSHK....'; ANGEL_B[8] = '.WWWWKHSSSHKWWWW.';
ANGEL_B[9] = 'WWWWWWKKKKKWWWWWW'; ANGEL_B[10] = 'WWbWWKwwwwwKWWbWW'; ANGEL_B[11] = 'bb.bbKwwwwwKbb.bb';
const ANGEL_PAL = { O: '#ffe066', K: '#2a1426', H: '#ffcf5a', S: '#f7d6bc', E: '#2a1426', B: '#ffa0b8', w: '#fff8f0', v: '#d8d4f0', W: '#f4f8ff', b: '#b8c8f0' };
const KEY = ['.OO......', 'O..OOOOOO', '.OO...O.O'];
let angel = null;
function angelTarget() { return { x: clamp(player.x + 26, 30, 450), y: clamp(player.y - 40, 40, 230) }; }
function startAngel(done) {
  angel = { x: 520, y: -30, phase: 'in', t: 0, done, keyT: -1, hasKey: true, trail: [] };
  uiOpen = 'angel';
}
function angelSay(lines, then) {
  if (!lines.length) { then && then(); return; }
  sayThen(lines[0], () => angelSay(lines.slice(1), then), 'Engel Stella ✨');
}
function updateAngel(dt) {
  if (!angel) return;
  const a = angel; a.t += dt;
  const tg = angelTarget();
  if (a.phase === 'in') {
    const u = clamp(a.t / 2.4, 0, 1), e = 1 - Math.pow(1 - u, 3);
    a.x = lerp(520, tg.x, e) + Math.sin(u * 9) * 10 * (1 - u); a.y = lerp(-30, tg.y, e) - Math.sin(u * Math.PI) * 30;
    if (u >= 1) {
      a.phase = 'talk1'; player.dir = 'right';
      angelSay([
        `Ah, da bist du ja, Prinzessin ${CFG.name || 'Loulou'}! ✨`,
        'Ich bin Stella, der Weihnachtsengel und die Hüterin dieses kleinen Marktes.',
        'Jemand, der dich sehr, sehr gern hat, hat hier 24 Türchen für dich versteckt. Eines für jeden Tag bis Weihnachten.',
        'Damit du sie öffnen kannst, bringe ich dir etwas Besonderes…'
      ], () => { a.phase = 'key'; a.keyT = 0; uiOpen = 'angel'; });
    }
  } else if (a.phase === 'key') {
    a.keyT += dt;
    if (a.keyT > 1 && a.hasKey) { a.hasKey = false; spawnBurst(player.x, player.y - 14); try { chime(); } catch (e) {} }
    if (a.keyT > 1.8) {
      a.phase = 'talk2';
      angelSay(['Der goldene Schlüssel! Mit ihm geht jeden Tag ein neues Türchen auf. 🗝️', 'Komm, ich zeige dir schnell, wie alles funktioniert!'],
        () => { a.phase = 'tut'; openTutorial(() => {
          a.phase = 'talk3';
          angelSay(['Jetzt weisst du alles. Viel Spass beim Suchen, Prinzessin! Ich schaue ab und zu vorbei. 💫'], () => { a.phase = 'out'; a.t = 0; a.ox = a.x; a.oy = a.y; uiOpen = 'angel'; });
        }, 1); });
    }
  } else if (a.phase === 'out') {
    const u = clamp(a.t / 1.8, 0, 1), e = u * u;
    a.x = lerp(a.ox, -40, e); a.y = lerp(a.oy, -40, e) + Math.sin(u * 10) * 6;
    if (u >= 1) { const d = a.done; angel = null; uiOpen = null; try { localStorage.setItem('loulou_angel', '1'); } catch (e2) {} d && d(); return; }
  } else if (a.phase !== 'tut') { a.x = lerp(a.x, tg.x, dt * 3); a.y = lerp(a.y, tg.y, dt * 3); }
  if (Math.random() < 0.6) a.trail.push({ x: a.x + (Math.random() - 0.5) * 10, y: a.y + 14 + Math.random() * 4, life: 0 });
  a.trail = a.trail.filter(p => (p.life += dt) < 0.9);
}
function drawAngel(g, t) {
  if (!angel) return;
  const a = angel, bob = Math.round(Math.sin(t * 3) * 2), x = Math.round(a.x - 8), y = Math.round(a.y - 10 + bob);
  for (const p of a.trail) { g.globalAlpha = 1 - p.life / 0.9; P(g, p.x, p.y + p.life * 8, p.life < 0.3 ? '#fff4c0' : '#ffd98a'); }
  g.globalAlpha = 1;
  glow(g, a.x, a.y, 26, '255,240,200', 0.35); glow(g, a.x, y + 1, 8, GOLD, 0.5);
  pmap(g, Math.floor(t * 6) % 2 ? ANGEL_B : ANGEL_A, ANGEL_PAL, x, y, a.x > player.x);
  if (a.phase === 'key' || a.phase === 'talk1' || a.phase === 'in') {
    let kx = a.x + (a.x > player.x ? -10 : 6), ky = a.y + 4;
    if (a.phase === 'key') { const u = clamp(a.keyT / 1, 0, 1); kx = lerp(kx, player.x - 4, u); ky = lerp(ky, player.y - 16, u) - Math.sin(u * Math.PI) * 16; }
    if (a.hasKey) { glow(g, kx + 4, ky + 1, 10, GOLD, 0.6 + 0.2 * Math.sin(t * 8)); pmap(g, KEY, { O: '#ffd34d' }, kx, ky); }
  }
}

// =====================================================================
//  Loulous Wappen (Fahnen an den Laternen)
// =====================================================================
const CREST_CROWN = ['y.y.y', 'yyyyy', 'yRyRy'];
function drawBanner(g, x, top, t, side) {
  R(g, x - 1, top - 2, 15, 2, '#1a1626'); P(g, x - 2, top - 2, '#ffd34d'); P(g, x + 14, top - 2, '#ffd34d');
  const sway = Math.sin(t * 1.4 + x) * 1.2;
  for (let j = 0; j < 22; j++) {
    const off = Math.round(sway * j / 22), w = 13;
    let x0 = x + off, x1 = x0 + w;
    if (j >= 18) { const n = j - 17; for (let i = 0; i < w; i++) { if (Math.abs(i - 6) < n) continue; P(g, x0 + i, top + j, i === 0 || i === w - 1 ? '#ffd34d' : '#d0407e'); } continue; }
    R(g, x0, top + j, w, 1, j % 2 ? '#e04a8a' : '#dd4688'); P(g, x0, top + j, '#ffd34d'); P(g, x1 - 1, top + j, '#ffd34d');
    if (j === 1) R(g, x0 + 1, top + j, w - 2, 1, '#ff8cc6');
  }
  const ox = Math.round(sway * 0.3);
  pmap(g, CREST_CROWN, { y: '#ffd34d', R: '#fff4fb' }, x + 4 + ox, top + 3);
  txt(g, 'L', x + 5 + ox, top + 8, '#fff4e0', 1, '#8a1a4a');
  pmap(g, ['x.x', 'xxx', '.x.'], { x: '#ffd34d' }, x + 5 + Math.round(sway * 0.6), top + 15);
}

let dialogCb = null;
function say(text, name) { dialogCb = null; $('dialogText').textContent = text; $('dialogName').textContent = name || ''; $('dialogName').classList.toggle('hidden', !name); $('dialog').classList.remove('hidden'); uiOpen = 'dialog'; }
function sayThen(text, cb, name) { say(text, name); dialogCb = cb; }
function closeUI() {
  if (uiOpen === 'dialog') $('dialog').classList.add('hidden');
  if (uiOpen === 'modal') { $('modal').classList.add('hidden'); $('mBody').innerHTML = ''; }
  if (uiOpen === 'cal') $('cal').classList.add('hidden');
  uiOpen = null; for (const k in keys) keys[k] = false;
  if (dialogCb) { const f = dialogCb; dialogCb = null; f(); }
}
$('dialog').addEventListener('click', closeUI);
$('mClose').addEventListener('click', closeUI);
$('calClose').addEventListener('click', closeUI);
$('hudRight').addEventListener('click', () => { if (started && !uiOpen) openCalendar(); });

let PASSWORD = null;
const doorCache = {};
async function loadDoor(day) {
  if (doorCache[day]) return doorCache[day];
  const r = await fetch(`tuerchen/${String(day).padStart(2, '0')}.bin`, { cache: 'no-cache' });
  if (!r.ok) throw new Error('missing');
  const data = await LOU.decrypt(await r.arrayBuffer(), PASSWORD || '');
  doorCache[day] = data; return data;
}
function el(tag, attrs = {}, text) { const e = document.createElement(tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
function moreBelow() { const c = $('mCard'); return c.scrollHeight - c.scrollTop - c.clientHeight > 6; }
function updateMore() { $('mMore').classList.toggle('hidden', !moreBelow()); }
$('mCard').addEventListener('scroll', updateMore);
addEventListener('resize', updateMore);
$('mMore').addEventListener('click', () => $('mCard').scrollBy({ top: $('mCard').clientHeight * 0.6, behavior: 'smooth' }));
async function openDoor(day) {
  if (uiOpen) closeUI();
  $('mNum').textContent = `${day}. Dezember`;
  $('mTitle').textContent = 'Wird geöffnet…';
  const body = $('mBody'); body.innerHTML = '';
  $('mCard').classList.remove('scroll'); $('mCard').scrollTop = 0; $('mMore').classList.add('hidden');
  $('modal').classList.remove('hidden'); uiOpen = 'modal';
  try {
    const d = await loadDoor(day);
    $('mTitle').textContent = d.title || `Türchen ${day}`;
    if (d.style === 'scroll' || /📜|Erlass/.test(d.title || '')) $('mCard').classList.add('scroll');
    if (d.image) { const im = el('img', { src: d.image, alt: '' }); im.addEventListener('load', updateMore); body.appendChild(im); }
    if (d.video) { const v = el('video', { src: d.video, controls: '' }); body.appendChild(v); }
    if (d.audio) body.appendChild(el('audio', { src: d.audio, controls: '' }));
    if (d.text) body.appendChild(el('p', {}, d.text));
    if (d.voucher && d.voucher.what) body.appendChild(ticketEl(d.voucher));
    if (d.file && d.file.data) {
      const a = el('a', { href: d.file.data, download: d.file.name || 'gutschein', class: 'btn pink' }, d.file.label || '🎁 Gutschein herunterladen');
      body.appendChild(a);
    }
    if (d.link) { const a = el('a', { href: d.link, target: '_blank', rel: 'noopener', class: 'btn pink' }, d.linkLabel || 'Öffnen ✨'); body.appendChild(el('div')).appendChild(a); }
    requestAnimationFrame(updateMore); setTimeout(updateMore, 400);
  } catch (e) {
    $('mTitle').textContent = `Türchen ${day}`;
    body.appendChild(el('p', {}, e.message === 'missing'
      ? 'Dieses Türchen wird gerade noch liebevoll vorbereitet… ✨\nSchau später nochmals vorbei!'
      : 'Hoppla, dieses Türchen klemmt. (Passwort falsch oder Datei beschädigt.)'));
  }
}
function openCalendar() {
  const grid = $('calGrid'); grid.innerHTML = '';
  for (let d = 1; d <= 24; d++) {
    const c = el('div', {}, String(d));
    if (found.has(d)) { c.className = 'found'; c.title = 'Nochmals öffnen'; c.addEventListener('click', () => openDoor(d)); }
    else if (d <= unlocked) { c.className = 'open'; c.textContent = '?'; c.title = 'Noch nicht gefunden'; }
    if (d === unlocked) c.classList.add('today');
    grid.appendChild(c);
  }
  $('cal').classList.remove('hidden'); uiOpen = 'cal';
}
const PORTRAIT = [
  '........Y...Y...Y........', '........YY.YYY.YY........', '........YYYYRYYYY........', '.......KyyyyyyyyyK.......', '......KHHHHHGHHHHHK......',
  '.....KHHhHHHGHHHhHHK.....', '....KHHhHHHSGSHHHhHHK....', '....KHHHHSSSSSSSHHHHK....', '...KHHHHSSSSSSSSSHHHHK...', '...KHHHSSSSSSSSSSSHHHK...',
  '...KHHHSSKKSSSKKSSHHHK...', '...KHHHSSWESSSWESSHHHK...', '...KHHHSSEESSSEESSHHHK...', '...KHHHSBBSSSSSBBSHHHK...', '...KHHHSSSSSsSSSSSHHHK...',
  '...KHHHHSSSMMMSSSHHHHK...', '...KHHHHHSSSSSSSHHHHHK...', '..KHHHHHHGSSSSSGHHHHHHK..', '..KHHHHhHHGSSSGHHhHHHHK..', '..KHHHhHHLLLSLLLHHhHHHK..',
  '.KHHHHHHPPPLLLPPPHHHHHHK.', '.KHHhHHPPPPPLPPPPPHHhHHK.', '.KHHHHPPpPPPPPPPpPPHHHHK.', 'KHHHGPPPpPPPPPPPpPPPGHHHK', 'KHHGPPPPPPPPPPPPPPPPPGHHK'];
function drawPortrait(c) { const g = c.getContext('2d'); g.clearRect(0, 0, 25, 25); pmap(g, PORTRAIT, Object.assign({}, PAL_L, { W: '#ffffff', E: '#3f8a9a', M: '#e8607e' }), 0, 0); }
drawPortrait($('portrait'));
$('hudName').textContent = CFG.name || 'Loulou';
const stepper = $('stepper');
for (let d = 1; d <= 24; d++) {
  if (d > 1) stepper.appendChild(el('i', { class: 'ln' }));
  stepper.appendChild(el('i', { class: 'st' + (d === 24 ? ' s24' : ''), title: d + '. Dezember' }));
}
function updateHUD() {
  const n = [...found].filter(d => d <= 24).length;
  $('hudDate').textContent = unlocked === 0 ? 'Bald geht\'s los!' : (unlocked >= 24 && !TEST && today.m !== 12 ? 'Frohe Weihnachten!' : `${unlocked}. Dezember`) + (TEST ? ' (Test)' : '');
  $('stepCount').textContent = `${n} / 24`;
  updateStarHud();
  const sts = stepper.querySelectorAll('.st'), lns = stepper.querySelectorAll('.ln');
  sts.forEach((e, i) => { const d = i + 1; e.classList.remove('found', 'open', 'today'); if (found.has(d)) e.classList.add('found'); else if (d === unlocked) e.classList.add('today'); else if (d < unlocked) e.classList.add('open'); });
  lns.forEach((e, i) => e.classList.toggle('done', found.has(i + 1) && found.has(i + 2)));
}
$('hudCenter').addEventListener('click', () => { if (started && !uiOpen) openCalendar(); });

// ---------- Tutorial
const TUT = [
  { icon: 'portrait', title: () => `Hallo, Prinzessin ${CFG.name || 'Loulou'}!`, text: 'Willkommen auf deinem eigenen Weihnachtsmarkt. Das bist du, mit Krone und rosa Kleid! 👑' },
  { icon: '<kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd>', title: 'Herumlaufen', text: 'Mit den Pfeiltasten spazierst du über den Markt und in die Läden hinein.' },
  { icon: '<kbd>E</kbd>', title: 'Anschauen', text: 'Erscheint über deinem Kopf ein kleines E, kannst du mit der Taste E (oder der Leertaste) etwas anschauen, eine Tür öffnen oder mit jemandem reden.' },
  { icon: '🎁', title: '24 Türchen', text: 'Überall auf dem Markt sind 24 Nummern versteckt. Jeden Tag geht eine neue auf: Sie glitzert golden. Die anderen sind noch mit einem Schloss verschlossen.' },
  { icon: '🐈', title: 'Ein kleiner Tipp', text: 'In jedem Laden schläft eine Katze. Weck sie mit E. Sie verrät dir, ob dort heute etwas versteckt ist.' },
  { icon: '<kbd>K</kbd><kbd>M</kbd><kbd>H</kbd>', title: 'Und sonst', text: 'K öffnet deinen Kalender mit allen gefundenen Türchen, M schaltet die Musik ein oder aus, und H zeigt diese Hilfe nochmals.\nViel Spass beim Suchen! ✨' }
];
let tutStep = 0, tutDone = null;
function showTut(step) {
  const s = TUT[step], ic = $('tutIcon'); ic.innerHTML = '';
  if (s.icon === 'portrait') { const c = el('canvas', { width: 25, height: 25 }); drawPortrait(c); ic.appendChild(c); } else ic.innerHTML = s.icon;
  $('tutTitle').textContent = typeof s.title === 'function' ? s.title() : s.title;
  $('tutText').textContent = s.text;
  $('tutDots').innerHTML = TUT.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('');
  $('tutNext').textContent = step === TUT.length - 1 ? 'Los geht\'s! ✨' : 'Weiter ▸';
}
function openTutorial(then, from) { tutStep = from || 0; tutDone = then || null; showTut(tutStep); $('tut').classList.remove('hidden'); uiOpen = 'tut'; }
function tutNext() {
  tutStep++;
  if (tutStep < TUT.length) { showTut(tutStep); return; }
  $('tut').classList.add('hidden'); uiOpen = null; try { localStorage.setItem('loulou_tut', '1'); } catch (e) {}
  const f = tutDone; tutDone = null; if (f) f();
}
$('tutNext').addEventListener('click', tutNext);

// =====================================================================
//  Musik (kleine Spieluhr mit «Stille Nacht»)
// =====================================================================
let actx = null, musicOn = false, musicTimer = null;
function audio() { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; }
function bell(freq, t0, dur, vol = 0.12, type = 'sine') {
  const a = audio(), o = a.createOscillator(), o2 = a.createOscillator(), gn = a.createGain();
  o.type = type; o.frequency.value = freq; o2.type = 'sine'; o2.frequency.value = freq * 2.01;
  const g2 = a.createGain(); g2.gain.value = 0.25;
  o.connect(gn); o2.connect(g2); g2.connect(gn); gn.connect(a.destination);
  gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.start(t0); o2.start(t0); o.stop(t0 + dur + 0.05); o2.stop(t0 + dur + 0.05);
}
function chime() { const a = audio(), t = a.currentTime; [784, 988, 1175, 1568].forEach((f, i) => bell(f, t + i * 0.08, 1.2, 0.1)); }
const N = { C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G3: 196, C3: 130.8, F3: 174.6 };
const SONG = [['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['D5', 2], ['D5', 1], ['B4', 3], ['C5', 2], ['C5', 1], ['G4', 3],
  ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1], ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['A4', 2], ['A4', 1], ['C5', 1.5], ['B4', .5], ['A4', 1],
  ['G4', 1.5], ['A4', .5], ['G4', 1], ['E4', 3], ['D5', 2], ['D5', 1], ['F5', 1.5], ['D5', .5], ['B4', 1], ['C5', 3], ['E5', 3], ['C5', 1], ['G4', 1], ['E4', 1], ['G4', 1.5], ['F4', .5], ['D4', 1], ['C4', 6]];
const BASS = ['C3', 'C3', 'C3', 'C3', 'G3', 'C3', 'F3', 'C3', 'F3', 'C3', 'G3', 'C3', 'G3', 'C3', 'C3', 'G3', 'C3'];
function playSong() {
  const a = audio(), beat = 0.62; let t = a.currentTime + 0.1, tot = 0;
  for (const [n, d] of SONG) { bell(N[n] * 2, t + tot * beat, d * beat + 1.2, 0.07); tot += d; }
  for (let i = 0; i < Math.ceil(tot / 3); i++) bell(N[BASS[i % BASS.length]] * 2, t + i * 3 * beat, 2.2, 0.035, 'triangle');
  musicTimer = setTimeout(() => { if (musicOn) playSong(); }, (tot * beat + 4) * 1000);
}
function toggleMusic() {
  musicOn = !musicOn;
  if (musicOn) playSong(); else { clearTimeout(musicTimer); if (actx) { actx.close(); actx = null; } }
}

// =====================================================================
//  Start
// =====================================================================
$('sName').textContent = CFG.name || 'Loulou';
$('sIntro').textContent = CFG.intro || '';
const go = $('go'), pwForm = $('pwForm'), pwIn = $('pw');
let needsPw = false;
async function tryPw(pw) {
  try { const r = await fetch('tuerchen/check.bin', { cache: 'no-cache' }); if (!r.ok) return 'none'; await LOU.decrypt(await r.arrayBuffer(), pw); return 'ok'; }
  catch (e) { return 'bad'; }
}
(async () => {
  const saved = (() => { try { return localStorage.getItem('loulou_pw'); } catch (e) { return null; } })();
  const res = await tryPw(saved || '');
  if (res === 'none') { needsPw = false; }
  else if (res === 'ok') { PASSWORD = saved || ''; needsPw = false; }
  else { needsPw = true; pwForm.classList.remove('hidden'); setTimeout(() => pwIn.focus(), 50); }
  go.disabled = false; go.textContent = 'Los geht\'s ✨';
})();
pwForm.addEventListener('submit', e => { e.preventDefault(); go.click(); });
go.addEventListener('click', async () => {
  if (needsPw) {
    go.disabled = true; go.textContent = '…';
    const res = await tryPw(pwIn.value);
    go.disabled = false; go.textContent = 'Los geht\'s ✨';
    if (res !== 'ok') { $('pwErr').classList.remove('hidden'); pwIn.select(); return; }
    PASSWORD = pwIn.value; try { localStorage.setItem('loulou_pw', PASSWORD); } catch (e) {}
    needsPw = false;
  }
  pwIn.blur();
  $('start').classList.add('hidden'); $('hud').classList.remove('hidden');
  started = true; updateHUD();
  try { toggleMusic(); } catch (e) {}
  const hint = (CFG.hinweise || {})[unlocked];
  const greet = () => greetDog(greetBase);
  const greetBase = () => {
    if (unlocked === 0) say('Das erste Türchen öffnet sich am 1. Dezember. Bis dahin kannst du dich schon mal umschauen! ✨');
    else if (!found.has(unlocked)) say(`Türchen ${unlocked} ist heute irgendwo auf dem Markt versteckt.` + (hint ? '\n' + hint : ''));
    else say('Das heutige Türchen hast du schon gefunden. Bis morgen, Prinzessin! ♥');
  };
  let seen = false, met = false; try { seen = localStorage.getItem('loulou_tut') === '1'; met = localStorage.getItem('loulou_angel') === '1'; } catch (e) {}
  const replay = TEST && params.has('intro');
  setTimeout(() => {
    if (!met || replay) startAngel(greet);
    else if (!seen || TEST && params.has('tutorial')) openTutorial(greet);
    else greet();
  }, 500);
});

// Für Tests von aussen
window.__game = { player, scenes, get dog() { return dog; }, starsGot, dogSave, get current() { return current; }, set current(s) { current = s; }, SPOTS, found, interact, openCalendar, unlocked };
})();
