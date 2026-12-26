// 픽셀 아트 엔진. 모든 그림은 코드로 그린다. y=0이 바닥선, 위쪽이 음수, 1도트 = 2유닛.
const PX = 2, SS = 3, TAU = Math.PI * 2, INK = '#1b1640';
const F12 = '24px "Galmuri11",monospace', B12 = 'bold 24px "Galmuri11",monospace';
const rng = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const u32 = (r, g, b) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
const mixc = (a, b, t) => { a = hex(a); b = hex(b); return a.map((v, i) => Math.round(v + (b[i] - v) * t)); };

/* 3배로 그린 뒤 3×3마다 가장 많은 색 하나만 남긴다 → 번짐 없는 도트. rim: 바깥 테두리 색들 */
function pic(w, h, ox, oy, draw, { grade, rim } = {}) {
  const W = Math.ceil(w / PX), H = Math.ceil(h / PX), c = document.createElement('canvas'); c.width = W * SS; c.height = H * SS;
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale(SS / PX, SS / PX); g.translate(ox, oy); g.lineCap = 'butt'; draw(g);
  const s = new Uint32Array(g.getImageData(0, 0, W * SS, H * SS).data.buffer), out = new ImageData(W, H), d = new Uint32Array(out.data.buffer), row = W * SS, v = new Uint32Array(9), memo = new Map();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let i = y * SS * row + x * SS, same = true; const a = s[i];
    for (let k = 0; k < 9; k++) { v[k] = s[i + (k / 3 | 0) * row + k % 3]; if (v[k] !== a) same = false; }
    let best = a; if (!same) { let bn = 0; for (const k of [4, 0, 1, 2, 3, 5, 6, 7, 8]) { let n = 0; for (let j = 0; j < 9; j++) if (v[j] === v[k]) n++; if (n > bn) { bn = n; best = v[k]; } } }
    if (best >>> 24 < 128) continue; best = (best | 0xff000000) >>> 0;
    if (grade) { let q = memo.get(best); if (q === undefined) { q = LIT.has(best) ? best : grade(best & 255, best >> 8 & 255, best >> 16 & 255); memo.set(best, q); } best = q; }
    d[y * W + x] = best;
  }
  for (const col of rim || []) { const [r, gg, b] = hex(col), k = u32(r, gg, b), src = d.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!src[i] && ((x && src[i - 1]) || (x < W - 1 && src[i + 1]) || (y && src[i - W]) || (y < H - 1 && src[i + W]))) d[i] = k; } }
  const o = document.createElement('canvas'); o.width = W; o.height = H; o.getContext('2d').putImageData(out, 0, 0);
  return { c: o, w: W * PX, h: H * PX, ox, oy };
}
const snap = v => Math.round(v / PX) * PX;
function put(g, p, x, y, flip) { x = snap(x - p.ox); y = snap(y - p.oy); if (flip) { g.save(); g.translate(x * 2 + p.w, 0); g.scale(-1, 1); } g.drawImage(p.c, x, y, p.w, p.h); if (flip) g.restore(); }
function text(g, s, x, y, col, { font = F12, out, align = 0 } = {}) { // 도트 격자에 맞춰 찍는다
  g.font = font; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const w = g.measureText(s).width; x = snap(x - (align === 0 ? w / 2 : align > 0 ? w : 0)); y = snap(y);
  if (out) { g.fillStyle = out; for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [2, -2], [-2, 2]]) g.fillText(s, x + a, y + b); }
  g.fillStyle = col; g.fillText(s, x, y);
}
const box = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const oval = (g, c, x, y, a, b = a) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); };
const line = (g, c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
function facet(g, c, x, y, rx, ry, r, n = 8) { const p = [], o = r() * TAU; for (let i = 0; i < n; i++) { const a = o + i / n * TAU, k = .78 + r() * .34; p.push(x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k); } poly(g, c, ...p); }

/* 밤에도 색이 그대로 남는 빛 */
const LIT = new Set(['#ffd68a', '#ffe9b8', '#f7b25a', '#fff6dc', '#ff9a4a', '#ffb870', '#8ff0ff'].map(h => u32(...hex(h))));
const L = { a: '#ffd68a', b: '#ffe9b8', c: '#f7b25a' };
const GRADE = {
  night: (r, g, b) => { const l = r * .3 + g * .59 + b * .11; return u32(8 + l * .2 + r * .06, 22 + l * .33 + g * .05, 74 + l * .5 + b * .06); },
  city: (r, g, b) => u32(Math.min(255, r * .9 + 40), Math.min(255, g * .78 + 22), Math.min(255, b * .74 + 38)),
};

/* ---------- 자연 ---------- */
const TW = 1600, TH = 460;
function cloud(g, x, y, w, h, seed, c) { // 각진 뭉게구름: 그늘 → 몸 → 빛
  const r = rng(seed), b = []; for (let i = 0; i < 16; i++) { const t = i / 15, e = Math.sin(Math.pow(t, .7) * Math.PI) * (.55 + r() * .5); b.push([x + t * w, y - e * h * .55, w * .075 + e * w * .055, h * .14 + e * h * .42]); }
  for (const [a, q, m, n] of b) facet(g, c[2], a + 6, q + 8, m, n, r, 7);
  for (const [a, q, m, n] of b) facet(g, c[1], a - 2, q - 3, m * .92, n * .88, r, 7);
  for (const [a, q, m, n] of b) { facet(g, c[0], a - m * .22, q - n * .28, m * .62, n * .58, r, 6); if (r() > .4) facet(g, c[2], a + m * .4, q + n * .4, m * .3, n * .2, r, 5); }
}
function mount(g, x, w, h, seed, c, snow = .4) { // c: 빛, 몸, 그늘, 눈, 눈그늘
  const r = rng(seed), l = [], q = [], n = 9; for (let i = 0; i <= n; i++) { const t = i / n, e = Math.pow(t, 1.35); l.push([x - w * .52 * (1 - t) - r() * 14, -h * e - 0]); q.push([x + w * .5 * t + 10 + r() * 14, -h * (1 - Math.pow(t, .78))]); }
  l[n][0] = x - 16; q[0] = [x + 22, -h + 4]; const all = [...l, [x + 2, -h - 6], ...q].flat(); poly(g, c[1], ...all);
  g.save(); g.beginPath(); g.moveTo(all[0], all[1]); for (let i = 2; i < all.length; i += 2) g.lineTo(all[i], all[i + 1]); g.closePath(); g.clip();
  poly(g, c[2], x + 8, -h - 8, x + 34, -h * .72, x + 14, -h * .5, x + 60, -h * .3, x + 40, 0, x + w, 0, x + w * .3, -h);
  for (let i = 0; i < 26; i++) { const t = r(), yy = -h * t * .85, s = r() > .5 ? 1 : -1, xx = x + s * w * .45 * (1 - t) * r(); poly(g, s < 0 ? c[r() > .5 ? 0 : 2] : c[r() > .6 ? 1 : 2], xx, yy, xx + 20 + r() * 26, yy + 18, xx + 10 + r() * 40, yy + 46 + r() * 30, xx - 12, yy + 34); }
  if (snow) { const s = [x - w * .4, -h * 1.1, x + w * .4, -h * 1.1], m = 15; for (let i = 0; i <= m; i++) { const t = i / m; s.push(x + w * .3 - t * w * .58, -h * (1 - snow) + (i % 2 ? -h * .13 : h * .05) - r() * h * .08 + Math.abs(t - .5) * h * .1); } poly(g, c[3], ...s);
    poly(g, c[4], x + 10, -h - 8, x + 30, -h * .8, x + 22, -h * .7, x + 58, -h * .62, x + w * .2, -h * .72, x + w * .16, -h);
    for (let i = 0; i < 34; i++) { const a = x + (r() - .52) * w * .52, y = -h * (1 - snow) + (r() - .1) * h * .2; box(g, c[r() > .35 ? 3 : 4], a, y, 2 + r() * 8, 2 + (r() * 2 | 0) * 2); } }
  g.restore();
}
function ridge(g, c, top, amp, n, seed, tex) { const r = rng(seed), h = Array.from({ length: n }, () => top + r() * amp), w = TW / n, p = [0, 4]; for (let i = 0; i <= n; i++) { const a = h[i % n]; p.push(i * w, -a); if (i < n) p.push(i * w + w * .3, -a - amp * .2, i * w + w * .55, -(a + h[(i + 1) % n]) / 2 - amp * .3 * r()); } p.push(TW, 4); poly(g, c, ...p); if (tex) for (let i = 0; i < 260; i++) { const x = r() * TW, k = Math.floor(x / w), m = Math.min(h[k], h[(k + 1) % n]); box(g, tex, x, -m * r() * .95, 4 + r() * 14, 2); } }
function leaves(g, x, y, rx, ry, c, r, n = 14) { // c: 그늘, 몸, 빛, 하이라이트
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * .72; facet(g, c[0], x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d + 3, rx * .42, ry * .42, r, 7); }
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.sqrt(r()) * .62; facet(g, c[1], x + Math.cos(a) * rx * d - 3, y + Math.sin(a) * ry * d - 4, rx * .34, ry * .3, r, 6); }
  for (let i = 0; i < n * .8; i++) facet(g, c[2], x - rx * .22 + (r() - .5) * rx * .9, y - ry * .34 + (r() - .5) * ry * .7, rx * .17, ry * .13, r, 5);
  for (let i = 0; i < n * 2.4; i++) box(g, c[r() > .5 ? 3 : 0], x + (r() - .5) * rx * 1.7, y + (r() - .62) * ry * 1.4, 2 + (r() * 2 | 0) * 2, 2);
}
const OLIVE = ['#4a4a1e', '#6d6b2a', '#8f8937', '#b9ab50'], GREEN = ['#1f5a46', '#2f7d4c', '#56a04f', '#93c95b'], TEAL = ['#174a55', '#23676a', '#3a8a7a', '#66b392'];
function tree(g, x, h, c, seed, bark = ['#5a3b34', '#85594a']) {
  const r = rng(seed); poly(g, bark[0], x - 6, 0, x - 3, -h * .55, x + 4, -h * .55, x + 8, 0); box(g, bark[1], x - 4, -h * .5, 3, h * .5);
  line(g, bark[0], 4, x, -h * .34, x - h * .16, -h * .56); line(g, bark[0], 4, x + 1, -h * .4, x + h * .15, -h * .62); leaves(g, x, -h * .7, h * .3, h * .32, c, r, 13); leaves(g, x - h * .16, -h * .56, h * .15, h * .13, c, r, 6); leaves(g, x + h * .17, -h * .6, h * .15, h * .14, c, r, 6);
}
function cypress(g, x, h, w, c, seed) {
  const r = rng(seed); box(g, '#4a3230', x - 3, -14, 6, 16);
  for (let i = -w; i <= w; i += 2) { const t = Math.abs(i / w), top = h * Math.pow(1 - t, .55) * (.9 + r() * .12) + 6, m = i < -w * .25 ? 2 : i < w * .3 ? 1 : 0; box(g, c[m], x + i, -top, 2, top - 8 - r() * 8 * t); for (let k = 0; k < h / 26; k++) box(g, c[r() > .5 ? Math.min(3, m + 1) : 0], x + i, -8 - r() * (top - 12), 2, 4 + r() * 10); }
}
function reeds(g, x0, x1, h, c, seed, d = 5) { const r = rng(seed); for (let x = x0; x < x1; x += d * (.4 + r())) { const k = h * (.35 + r() * .65), s = (r() - .5) * k * .5; line(g, c[r() * c.length | 0], 2, x, 2, x + s * .4, -k * .6, x + s, -k); if (r() > .82) box(g, '#e9dfb6', x + s - 1, -k - 4, 4, 6); } }
function lake(g, top, c, seed) { // c: 물, 밝은 물, 짙은 물, 흰 반짝임
  const r = rng(seed); box(g, c[0], 0, -top, TW, top + 4); for (let i = 0; i < 90; i++) { const y = -top + Math.pow(r(), 1.4) * top, w = 20 + r() * 130 * (1 + y / top); box(g, c[r() > .5 ? 1 : 2], r() * TW, y, w, 2 + (r() * 3 | 0) * 2); } for (let i = 0; i < 60; i++) box(g, c[3], r() * TW, -top + 4 + r() * (top - 4), 4 + r() * 22, 2);
}
function wires(g, y, c = '#2a2350') { for (let x = 0; x < TW; x += 400) { for (const [d, k] of [[0, 30], [10, 34]]) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + d); g.quadraticCurveTo(x + 200, y + d + k, x + 400, y + d); g.stroke(); } } }
function pole(g, x, h, c = ['#3b2c48', '#6a5466']) { box(g, c[0], x - 3, -h, 6, h); box(g, c[1], x - 3, -h, 2, h); for (const y of [6, 18]) { box(g, c[0], x - 24, -h + y, 48, 4); for (const d of [-22, -12, 10, 20]) box(g, '#c9c3d8', x + d, -h + y - 4, 3, 4); } box(g, '#8b8a9c', x + 4, -h + 32, 10, 18); box(g, '#b7b6c6', x + 4, -h + 32, 4, 18); }

/* ---------- 건물 ---------- */
function giwa(g, x, w, y, h, c, ov = 26) { // 기와지붕: 세로 골 하나하나를 도트 열로. c: 짙음, 중간, 밝음, 막새
  const X = x - ov, W = w + ov * 2; for (let i = 0; i < W; i += 2) {
    const t = i / W, e = 2 * t - 1, yb = y - 13 * e * e * e * e, m = Math.min(t, 1 - t), sag = 5 * (1 - e * e), top = m < .13 ? yb - (h + 2) * Math.pow(m / .13, 1.5) * .98 : y - h + sag, k = (i / 2) % 5;
    box(g, c[k === 0 ? 0 : k === 2 ? 2 : 1], X + i, Math.min(top, yb), 2, Math.max(2, yb - top)); if (k > 0 && k < 4) box(g, c[3], X + i, yb - 1, 2, 5); else box(g, c[0], X + i, yb - 1, 2, 3); if (m >= .13) { box(g, c[3], X + i, top - 5, 2, 3); box(g, c[0], X + i, top - 2, 2, 3); }
  }
  for (let q = 1; q < 4; q++) for (let i = W * .14; i < W * .86; i += 10) box(g, c[0], X + i, y - h * q / 4 + 3, 6, 2);
  for (const s of [0, 1]) { const a = X + W * (s ? .87 : .13); box(g, c[3], a - 5, y - h - 8, 10, 8); box(g, c[0], a - 3, y - h - 5, 6, 3); }
}
const ROOF = ['#2b3358', '#46527e', '#6675a3', '#aab6d4'], THATCH = ['#8a5e2c', '#b98a3f', '#d9ae5a', '#f0cf84'];
function lattice(g, x, y, w, h, wood, lit) { // 창호문
  box(g, wood[0], x - 3, y - 3, w + 6, h + 6); box(g, lit ? L.a : '#f6ead0', x, y, w, h); box(g, lit ? L.b : '#fffaf0', x + 2, y + 2, w - 8, h * .4); if (lit) box(g, L.c, x, y + h - 10, w, 10);
  for (let i = 8; i < w; i += 8) box(g, wood[1], x + i, y, 2, h); for (let i = 10; i < h; i += 10) box(g, wood[1], x, y + i, w, 2); box(g, wood[0], x + w / 2 - 2, y, 4, h); box(g, '#d9a441', x + w / 2 + 4, y + h / 2, 3, 6);
}
function signb(g, s, x, y, bg, fg, edge, font) { g.font = font || B12; const w = snap(g.measureText(s).width) + 18; box(g, edge, x - w / 2 - 3, y - 25, w + 6, 34); box(g, bg, x - w / 2, y - 22, w, 28); box(g, 'rgba(0,0,0,.12)', x - w / 2, y + 2, w, 4); text(g, s, x, y - 0, fg, { font: font || B12 }); }
function lamp(g, x, y, lit, ch) { box(g, '#5a2b2b', x - 1, y - 14, 2, 8); box(g, '#3a2030', x - 6, y - 6, 12, 3); oval(g, lit ? '#ff9a4a' : '#e2492f', x, y + 6, 11, 11); box(g, lit ? L.a : '#ff7a55', x - 7, y - 1, 5, 12); box(g, '#3a2030', x - 6, y + 15, 12, 3); box(g, '#d9a441', x - 1, y + 18, 2, 8); }
function jars(g, x, list) { for (const [d, r, k] of list) { const a = x + d, c = k ? ['#4b2a2c', '#7a4236', '#a8624a', '#d99a74'] : ['#3a2430', '#5f3734', '#8a5145', '#c98768']; oval(g, c[1], a, -r, r, r); oval(g, c[0], a + r * .4, -r * .8, r * .58, r * .76); oval(g, c[1], a - r * .1, -r, r * .74, r * .9); box(g, c[2], a - r * .62, -r * 1.4, r * .26, r * .7); box(g, c[3], a - r * .56, -r * 1.36, 3, r * .3); box(g, c[0], a - r * .74, -r * 2.05, r * 1.48, 6); box(g, c[2], a - r * .62, -r * 2.2, r * 1.24, 5); box(g, c[1], a - 3, -r * 2.36, 6, 4); } }
function vend(g, x, lit) { // 약재 자판기
  box(g, '#5b1f2a', x, -92, 50, 92); box(g, '#c23a34', x + 2, -90, 42, 88); box(g, '#e8604a', x + 2, -90, 4, 88); box(g, lit ? L.b : '#dff1ff', x + 8, -84, 32, 46); const cs = ['#7cc05f', '#f1b84a', '#e2553f', '#6f9ee8', '#b28be0', '#f4e3b0'];
  for (let r = 0; r < 3; r++) { for (let i = 0; i < 5; i++) { box(g, cs[(i + r * 2) % 6], x + 10 + i * 6, -82 + r * 15, 4, 9); box(g, '#ffffff', x + 10 + i * 6, -82 + r * 15, 1, 3); } box(g, '#7d8bb0', x + 8, -72 + r * 15, 32, 2); }
  box(g, '#2b1f3f', x + 10, -26, 28, 14); box(g, '#f4e3b0', x + 34, -34, 6, 5); box(g, '#8ff0ff', x + 10, -34, 12, 4);
}
function clinic(g, x, lit) { // 주인공 건물: 이슈 한의원 (폭 400)
  const w = 400, wd = ['#6b2f2a', '#a34a34'], H = 134;
  box(g, '#b9a5a8', x - 12, -12, w + 24, 14); box(g, '#e9dcd6', x - 12, -12, w + 24, 4); box(g, '#d8532c', x, -H, w, H - 10); box(g, '#ef7040', x, -H, 62, H - 10); box(g, '#b53c22', x + w - 26, -H, 26, H - 10);
  for (let i = 0; i < 40; i++) box(g, i % 3 ? '#e2602f' : '#f58a58', x + 4 + (i * 37 % 54), -H + 26 + (i * 53 % 90), 6, 2);
  box(g, '#fff3df', x + 66, -H + 22, w - 96, 92); // 유리 정면
  const gl = lit ? [L.a, L.b, L.c] : ['#29408f', '#4568c4', '#1f3177'];
  for (let i = 0; i < 4; i++) { const a = x + 72 + i * 77; if (i === 2) continue; box(g, gl[0], a, -H + 28, 70, 82); // 약장이 보이는 창
    if (lit) box(g, L.c, a, -36, 70, 12); for (let q = 0; q < 6; q++) for (let k = 0; k < 4; k++) { box(g, lit ? '#d98a45' : '#1c2b69', a + 5 + q * 11, -H + 54 + k * 12, 9, 10); box(g, lit ? '#fff6dc' : '#6f8fe0', a + 8 + q * 11, -H + 58 + k * 12, 3, 2); }
    if (!lit) { poly(g, gl[1], a + 8, -24, a + 38, -H + 28, a + 50, -H + 28, a + 20, -24); poly(g, '#7fa0ee', a + 44, -24, a + 66, -H + 48, a + 70, -H + 48, a + 70, -H + 58, a + 50, -24); } box(g, '#e8501f', a, -66, 70, 4); }
  lattice(g, x + 228, -H + 34, 66, 76, wd, lit); box(g, '#f3dfc2', x + 222, -H + 22, 78, 6);
  for (const a of [66, 144, 220, 298, 372]) { box(g, wd[0], x + a, -H + 20, 6, H - 32); box(g, wd[1], x + a, -H + 20, 2, H - 32); }
  box(g, '#fff6ea', x - 6, -H + 2, w + 12, 20); box(g, '#e8501f', x - 6, -H + 6, w + 12, 4); box(g, '#f28a3a', x - 6, -H + 13, w + 12, 4); box(g, '#b9a5a8', x - 6, -H + 20, w + 12, 3);
  giwa(g, x, w, -H + 2, 66, ROOF); signb(g, '이슈 한의원', x + 200, -H - 18, '#fff6dc', '#c23a22', '#6b2f2a'); 
  box(g, '#fffaf0', x + 14, -82, 34, 42); box(g, '#2b3358', x + 14, -82, 34, 3); text(g, '약', x + 31, -50, '#e2492f', { font: B12 }); // 벽 간판
  box(g, '#fffaf0', x + 84, -74, 24, 32); box(g, '#e2553f', x + 88, -70, 16, 8); for (let i = 0; i < 4; i++) box(g, '#8a93b8', x + 88, -58 + i * 4, 16 - i % 2 * 5, 2); // 이번주 이슈 벽보
  for (const a of [120, 312]) lamp(g, x + a, -H + 32, lit); vend(g, x + 10 - 72, lit);
  box(g, '#8b5a3c', x + 316, -26, 50, 5); box(g, '#5f3a2c', x + 320, -21, 4, 13); box(g, '#5f3a2c', x + 358, -21, 4, 13); box(g, '#6f8f3a', x + 322, -31, 10, 5); box(g, '#d9ae5a', x + 336, -31, 12, 5); box(g, '#b04a34', x + 352, -31, 9, 5);
  jars(g, x + w + 22, [[0, 15, 1], [30, 19, 0], [58, 13, 1]]); 
}
function house(g, x, w, h, o) { // 한옥 또는 초가
  const wd = o.wood || ['#5a3230', '#8c5340']; box(g, '#a99aa6', x - 8, -10, w + 16, 12); box(g, '#d6cacb', x - 8, -10, w + 16, 3); box(g, o.wall || '#f3e2c6', x, -h, w, h - 10); box(g, o.shade || '#d9c1a8', x + w - 18, -h, 18, h - 10); box(g, o.shade || '#d9c1a8', x, -h, w, 8);
  const n = Math.max(1, Math.round((w - 10) / 62)), b = w / n; for (let i = 0; i < n; i++) o.shop && i === o.shop ? (box(g, '#2a1f33', x + i * b + 9, -h + 16, b - 18, h - 26), box(g, '#3f6fc0', x + i * b + 9, -h + 16, b - 18, 22)) : lattice(g, x + i * b + 12, -h + 20, b - 24, h - 40, wd, o.lit); for (let i = 0; i <= n; i++) { box(g, wd[0], x + i * b - 3, -h, 6, h - 10); box(g, wd[1], x + i * b - 3, -h, 2, h - 10); } box(g, wd[0], x, -h + 2, w, 5);
  if (o.thatch) { g.save(); giwa(g, x, w, -h + 4, h * .56, THATCH, 20); g.restore(); const r = rng(x + 3); for (let i = 0; i < 40; i++) box(g, THATCH[r() * 4 | 0], x - 10 + r() * (w + 20), -h - 2 - r() * h * .4, 2, 8); } else giwa(g, x, w, -h + 4, h * .54, ROOF);
  if (o.sign) signb(g, o.sign, x + w / 2, -h - 6, '#33244a', '#ffe9b8', '#d9a441');
}
function shop(g, x, w, h, o) { // 납작지붕 상가
  const [a, b, d] = o.col; box(g, a, x, -h, w, h); box(g, b, x, -h, 10, h); box(g, d, x + w - 14, -h, 14, h); box(g, '#5c5672', x - 5, -h - 7, w + 10, 8); box(g, '#8e88a6', x - 5, -h - 7, w + 10, 2);
  for (let y = -h + 14, f = 0; y < -96; y += 36, f++) for (let q = x + 18, i = 0; q < x + w - 34; q += 34, i++) { const on = (i * 7 + f * 3) % 5 < 3; box(g, d, q - 2, y - 2, 24, 26); box(g, on ? L.a : '#34509e', q, y, 20, 22); box(g, on ? L.b : '#6b8ada', q, y, 8, 10); box(g, a, q + 9, y, 2, 22); if ((i + f) % 4 === 1) { box(g, '#c9c3d8', q - 1, y + 26, 22, 9); box(g, '#7c7892', q + 3, y + 28, 10, 5); } else box(g, d, q - 3, y + 24, 26, 3); }
  box(g, '#fff3df', x + 6, -74, w - 12, 66); box(g, L.a, x + 12, -66, w * .52, 50); box(g, L.b, x + 14, -64, w * .22, 24); box(g, L.c, x + 12, -26, w * .52, 10); for (let i = 0; i < 5; i++) box(g, ['#e2553f', '#3f6fc0', '#7cc05f', '#b28be0', '#f1b84a'][i], x + 18 + i * w * .09, -38, w * .055, 14); box(g, '#5a3230', x + 12 + w * .25, -66, 3, 50); box(g, '#31477f', x + w * .68, -64, w * .2, 56); box(g, '#6b8ada', x + w * .7, -60, 6, 30); box(g, '#ffd68a', x + w * .84, -34, 3, 8);
  for (let i = 0, q = x; q < x + w; q += 10, i++) { box(g, i % 2 ? '#fff6ea' : o.aw, q, -92, Math.min(10, x + w - q), 16); box(g, i % 2 ? '#e3cfc8' : d, q, -78, Math.min(10, x + w - q), 5); }
  if (o.roof) { const m = x + w / 2; g.font = B12; const tw = g.measureText(o.roof).width + 28; box(g, '#3b2c48', m - tw / 2 + 8, -h - 22, 4, 16); box(g, '#3b2c48', m + tw / 2 - 12, -h - 22, 4, 16); box(g, '#3b2c48', m - tw / 2 - 3, -h - 65, tw + 6, 46); box(g, o.rb, m - tw / 2, -h - 62, tw, 40); box(g, '#ffffff', m - tw / 2, -h - 34, tw, 3); text(g, o.roof, m, -h - 38, o.rf, { font: B12 }); for (let i = 0; i < tw - 8; i += 8) box(g, '#ffe9b8', m - tw / 2 + 4 + i, -h - 27, 3, 3); }
  else { box(g, '#9b95b3', x + 14, -h - 26, 30, 20); box(g, '#6e6988', x + 34, -h - 26, 10, 20); box(g, '#c9c3d8', x + 18, -h - 22, 12, 10); box(g, '#3b2c48', x + w - 30, -h - 56, 2, 50); for (const y of [50, 42, 34]) box(g, '#3b2c48', x + w - 40, -h - y, 22, 2); box(g, '#ff9a4a', x + w - 31, -h - 60, 4, 4); }
  if (o.name) signb(g, o.name, x + w * .4, -96, '#2b3370', '#fff6dc', '#fff6ea');
}

/* ---------- 스테이지 ---------- */
const DAYM = ['#3f86de', '#2464c8', '#184a9f', '#ffffff', '#c3d8fb'], WHITE = ['#ffffff', '#eaf2ff', '#b9d2f8'];
const STAGES = {
  yard: {
    name: '한의원 앞마당', note: '코발트빛 여름 낮, 기본 코스', sky: ['#1b2bb4', '#2c57e0', '#79b4f4', '#cfe8fb'], water: ['#2f63c9', .5], dark: 0, thumb: [300, 0], mix: { herb: .1, flash: .1, scroll: .05 },
    far: g => { cloud(g, 180, -110, 460, 260, 21, WHITE); cloud(g, 1080, -90, 380, 190, 8, WHITE); mount(g, 700, 620, 270, 5, DAYM); mount(g, 1420, 420, 170, 13, DAYM, .3); mount(g, 60, 420, 150, 19, DAYM, 0); },
    mid: g => { ridge(g, '#3a78cf', 96, 34, 9, 4, '#5a95de'); lake(g, 88, ['#5a9fe8', '#a4d2f8', '#3a7fd4', '#ffffff'], 6); ridge(g, '#d9c88a', 26, 8, 14, 7); ridge(g, '#8c8a3a', 18, 10, 16, 3, '#b9ab50'); reeds(g, 0, TW, 40, ['#6d6b2a', '#8f8937', '#4a4a1e'], 12, 7); for (const [x, h, w] of [[90, 270, 26], [134, 210, 20], [860, 250, 24], [1330, 300, 28], [1384, 230, 22]]) cypress(g, x, h, w, OLIVE, x); },
    near: g => { clinic(g, 210, false); house(g, 860, 190, 104, { sign: '탕전실' }); tree(g, 770, 190, OLIVE, 31); tree(g, 1130, 170, OLIVE, 47); house(g, 1210, 240, 112, {}); jars(g, 1066, [[0, 14, 1], [28, 17, 0]]); jars(g, 1476, [[0, 18, 0], [34, 14, 1], [62, 20, 1]]); reeds(g, 690, 850, 34, OLIVE, 5); reeds(g, 1100, 1190, 30, OLIVE, 9); reeds(g, 0, 130, 34, OLIVE, 15); tree(g, 60, 180, OLIVE, 71); wires(g, -262); pole(g, 0, 268); pole(g, 800, 268); pole(g, 1600, 268); }
  },
  herb: {
    name: '약초 산골', note: '약재가 많이 자라는 맑은 산길', sky: ['#0f63b8', '#2f9ad8', '#8ad9e6', '#e4f8e4'], water: ['#1f8a94', .45], dark: 0, thumb: [330, 0], mix: { herb: .28, flash: .05, scroll: .05 },
    far: g => { cloud(g, 760, -140, 420, 230, 33, WHITE); const m = ['#5cb3b8', '#2f8c9a', '#1f6a80', '#ffffff', '#cdeef0']; mount(g, 380, 560, 290, 27, m, .22); mount(g, 1040, 460, 210, 39, m, .15); mount(g, 1500, 380, 180, 3, m, 0);
      poly(g, '#eafcff', 1040, -128, 1054, -128, 1066, 4, 1034, 4); poly(g, '#a9e2ee', 1052, -128, 1056, -128, 1068, 4, 1060, 4); },
    mid: g => { ridge(g, '#3a9a7a', 120, 50, 7, 9, '#5cb886'); for (let k = 0; k < 5; k++) { ridge(g, ['#4fae6a', '#79c45f', '#4fa35a', '#8fce62', '#5aa84f'][k], 92 - k * 18, 14, 9, 20 + k, ['#8fd97a', '#b6e27a', '#7cc96c', '#c9ec8a', '#86cc62'][k]); } for (const [x, h, w] of [[120, 230, 26], [560, 270, 28], [612, 200, 20], [980, 240, 26], [1290, 280, 30], [1346, 210, 22]]) cypress(g, x, h, w, TEAL, x); },
    near: g => { house(g, 250, 180, 92, { thatch: 1, sign: '약초방' }); house(g, 1010, 150, 86, { thatch: 1 }); tree(g, 120, 200, GREEN, 5); tree(g, 520, 230, GREEN, 15); tree(g, 860, 190, GREEN, 25); tree(g, 1260, 230, GREEN, 35); tree(g, 1470, 180, GREEN, 45); jars(g, 452, [[0, 15, 1], [28, 12, 0]]);
      for (const x of [610, 1330]) { box(g, '#5a3b34', x, -92, 5, 92); box(g, '#5a3b34', x + 130, -92, 5, 92); box(g, '#85594a', x - 6, -92, 147, 5); box(g, '#85594a', x - 6, -60, 147, 4); for (let i = 0; i < 9; i++) { const c = [['#c98a3e', '#f0cf84'], ['#5a8f3a', '#93c95b'], ['#b04a34', '#e8705a']][i % 3]; box(g, c[0], x + 8 + i * 14, -86, 9, 22); box(g, c[1], x + 8 + i * 14, -86, 3, 22); box(g, c[0], x + 10 + i * 14, -56, 7, 16); } } // 약재 건조대
      for (let i = 0; i < 26; i++) { const x = 20 + i * 61 % TW, h = 34 + i * 13 % 26; line(g, '#2f7d4c', 3, x, 0, x, -h); for (const s of [-1, 1]) { oval(g, '#56a04f', x + s * 9, -h * .55, 9, 4); oval(g, '#93c95b', x + s * 8, -h * .8, 8, 3); } box(g, '#e2492f', x - 5, -h - 6, 5, 5); box(g, '#ff7a55', x + 1, -h - 8, 5, 5); box(g, '#c23a22', x - 2, -h - 2, 5, 4); } reeds(g, 0, TW, 24, ['#2f7d4c', '#56a04f', '#93c95b'], 18, 5); }
  },
  city: {
    name: '속보 도심', note: '전광판이 켜지는 해질녘 거리', sky: ['#4a3aa8', '#c65a9a', '#ff9a72', '#ffe0a0'], water: ['#a04a86', .45], dark: 0, grade: 'city', thumb: [30, 0], mix: { herb: .05, flash: .28, scroll: .05 },
    far: g => { cloud(g, 120, -150, 520, 200, 51, ['#fff0dc', '#ffc9b0', '#e88aa0']); cloud(g, 940, -130, 460, 230, 57, ['#fff0dc', '#ffc9b0', '#e88aa0']); mount(g, 760, 520, 190, 5, ['#9a7ac0', '#7a5aa8', '#5f4590', '#ffe9dc', '#e0a8c0'], .35); },
    mid: g => { const r = rng(41); for (let k = 0; k < 2; k++) for (let x = 0; x < TW; x += 62) { const h = (k ? 90 : 160) + r() * 120, w = 54 + r() * 12; box(g, k ? '#7a5f9c' : '#a57ab0', x, -h, w, h + 4); box(g, k ? '#5f4884' : '#8f66a0', x + w - 14, -h, 14, h + 4); for (let y = 10; y < h - 10; y += 14) for (let q = 6; q < w - 18; q += 10) if (r() > .45) box(g, r() > .5 ? L.a : k ? '#947ab8' : '#c094c0', x + q, -h + y, 5, 7); if (r() > .6) box(g, '#5f4884', x + 20, -h - 30, 3, 30); } },
    near: g => { shop(g, 40, 230, 214, { col: ['#e8885a', '#f7a878', '#b85a48'], aw: '#e8501f', roof: '실시간 속보', rb: '#e2402c', rf: '#fff6dc', name: '신문사' }); shop(g, 310, 190, 160, { col: ['#6f86c8', '#93a8e0', '#4c5f9f'], aw: '#3f6fc0', name: '다방' }); shop(g, 560, 240, 186, { col: ['#f0dcc0', '#fff3df', '#c9a99a'], aw: '#2f8a7a', roof: '이번주 이슈', rb: '#2b48c0', rf: '#fff6dc', name: '방송국' }); shop(g, 850, 170, 230, { col: ['#c9607a', '#e08298', '#96405f'], aw: '#f1b84a', name: '서점' }); shop(g, 1080, 220, 170, { col: ['#5f9a9a', '#82bcb8', '#407474'], aw: '#e8501f', roof: '단독', rb: '#fff6dc', rf: '#e2402c', name: '약국' }); shop(g, 1350, 200, 204, { col: ['#e0a858', '#f4c680', '#a8743c'], aw: '#6a4aa8', name: '문구점' }); vend(g, 508, true); vend(g, 1030, true); wires(g, -290); for (const x of [0, 400, 800, 1200, 1600]) pole(g, x + (x === 400 ? 134 : 0) * 0, 296); }
  },
  night: {
    name: '달빛 비밀서고', note: '히든 두루마리가 숨은 한밤의 서고', sky: ['#0c1a5e', '#1636a0', '#2458c4', '#3f7ad8'], water: ['#12308c', .5], dark: 1, grade: 'night', thumb: [120, 0], mix: { herb: .05, flash: .05, scroll: .24 },
    far: g => { cloud(g, 1000, -80, 420, 150, 61, ['#a9b8d8', '#8a9cc8', '#7086b8']); mount(g, 620, 640, 280, 5, ['#7f93bf', '#5f78ac', '#4a6296', '#e4ecff', '#b4c4e8']); mount(g, 60, 480, 170, 14, ['#7f93bf', '#5f78ac', '#4a6296', '#fff', '#fff'], 0); },
    mid: g => { lake(g, 92, ['#6f8fc4', '#93add8', '#5678b0', '#dfe9ff'], 26); ridge(g, '#3f5a4a', 34, 22, 12, 23, '#5a7560'); for (const [x, h, w] of [[70, 290, 30], [120, 220, 22], [830, 300, 30], [884, 230, 24], [1480, 270, 28]]) cypress(g, x, h, w, OLIVE, x); for (const x of [260, 300, 520, 1060, 1110, 1290]) { box(g, '#4a5a78', x, -46, 34, 46); poly(g, '#3a4666', x - 6, -44, x + 17, -62, x + 40, -44); box(g, L.a, x + 8, -32, 8, 10); box(g, L.c, x + 20, -32, 7, 10); } reeds(g, 0, TW, 38, ['#4a4a1e', '#6d6b2a'], 42, 8); },
    near: g => { house(g, 130, 330, 132, { lit: 1, sign: '비밀서고', wall: '#a5706a', shade: '#7c5058' }); house(g, 980, 250, 112, { lit: 1, wall: '#a5706a', shade: '#7c5058' });
      for (const [x, n] of [[540, 4], [700, 3], [1330, 4]]) { const w = 118, h = n * 48, r = rng(x); box(g, '#4a2f3a', x, -h - 12, w, h + 12); box(g, '#7c5058', x, -h - 12, w, 5); for (let k = 0; k < n; k++) { box(g, '#241a30', x + 7, -h + k * 48, w - 14, 40); for (let q = x + 10; q < x + w - 18;) { const bw = 6 + (r() * 3 | 0) * 2, bh = 22 + r() * 14; box(g, ['#6a4a5a', '#5a5470', '#74604a', '#4a6468'][r() * 4 | 0], q, -h + k * 48 + 40 - bh, bw, bh); box(g, '#9a8a90', q, -h + k * 48 + 46 - bh, bw, 2); q += bw + 1; } } lamp(g, x + w + 12, -h + 30, 1); box(g, '#4a2f3a', x + w, -h + 14, 14, 3); }
      for (const x of [500, 900, 1270, 1540]) { box(g, '#8a8f9f', x - 14, -8, 28, 9); box(g, '#a9afc0', x - 6, -52, 12, 44); box(g, '#8a8f9f', x - 18, -58, 36, 7); box(g, L.a, x - 12, -80, 24, 22); box(g, L.b, x - 8, -78, 8, 16); box(g, '#5a5f70', x - 14, -80, 4, 22); box(g, '#5a5f70', x + 10, -80, 4, 22); box(g, '#5a5f70', x - 1, -80, 2, 22); poly(g, '#8a8f9f', x - 26, -78, x - 10, -94, x + 10, -94, x + 26, -78); box(g, '#a9afc0', x - 4, -101, 8, 8); }
      tree(g, 860, 200, OLIVE, 88); tree(g, 40, 220, OLIVE, 91); reeds(g, 620, 700, 34, OLIVE, 77); reeds(g, 1450, 1600, 36, OLIVE, 78); }
  }
};
const ORDER = ['yard', 'herb', 'city', 'night'];
function groundTile(k) { return g => { // 보도 → 연석 → 차도(또는 흙길) → 물가. 폭 480
  const r = rng(k.length * 91 + 3), herb = k === 'herb', c = herb ? ['#a8d65c', '#7cb84a', '#5a8f3a', '#c99a62', '#a87848', '#8a5e3a'] : ['#fff1ea', '#e9d3d0', '#c0a6b0', '#8d7490', '#7a6382', '#64506e'];
  box(g, c[0], 0, 0, 480, 18); box(g, c[1], 0, 14, 480, 6); if (herb) for (let x = 0; x < 480; x += 6) { box(g, c[1], x, 16, 4, 6 + r() * 8); box(g, c[2], x + 2, 18, 2, 4 + r() * 8); if (r() > .8) box(g, ['#ffffff', '#ffe06a', '#ff8a7a'][r() * 3 | 0], x, 4 + r() * 8, 4, 4); }
  else { for (let x = 0; x < 480; x += 60) box(g, c[1], x, 2, 2, 14); for (let i = 0; i < 9; i++) { const x = r() * 470; line(g, c[2], 2, x, 4, x + 6, 8, x + 4, 14, x + 12, 17); } }
  box(g, c[2], 0, 20, 480, 6); box(g, herb ? c[2] : '#9c8296', 0, 26, 480, 3); box(g, c[3], 0, 29, 480, 38); box(g, c[4], 0, 29, 480, 5);
  for (let i = 0; i < 44; i++) box(g, c[r() > .5 ? 4 : 5], r() * 470, 34 + r() * 30, 4 + r() * 16, 2); if (herb) for (let i = 0; i < 12; i++) { const x = r() * 460, y = 38 + r() * 22; oval(g, '#8a7a70', x, y, 7, 4); oval(g, '#b5a596', x - 1, y - 1, 5, 2.5); } else { for (const x of [20, 180, 340]) { box(g, '#fff6ea', x, 48, 84, 4); box(g, c[3], x + 30 + r() * 20, 48, 6, 4); } for (let i = 0; i < 5; i++) { const x = r() * 460; line(g, c[5], 2, x, 32, x + 10, 42, x + 6, 52, x + 16, 64); } }
  box(g, herb ? c[1] : '#fff6ea', 0, 66, 480, 5); box(g, herb ? c[2] : '#b79cae', 0, 71, 480, 7); if (herb) reeds(g, 0, 480, 16, [c[1], c[2]], 8, 6); for (let i = 0; i < 6; i++) { const x = r() * 440; box(g, herb ? '#5a8f3a' : '#8f8937', x, 68, 26, 4); box(g, herb ? '#7cb84a' : '#6d6b2a', x + 4, 72, 34, 4); }
}; }

/* ---------- 장애물 (어두운 테두리는 자동) ---------- */
const barrel = (g, x, y, r, c) => { oval(g, c[1], x, y - r, r * 1.04, r); oval(g, c[0], x + r * .42, y - r * .85, r * .58, r * .72); oval(g, c[1], x - r * .05, y - r, r * .76, r * .92); oval(g, c[2], x - r * .3, y - r * 1.12, r * .4, r * .52); box(g, c[3], x - r * .62, y - r * 1.46, 4, r * .5); box(g, c[3], x - r * .5, y - r * 1.64, 4, 4); box(g, c[0], x - r * .7, y - r * 1.98, r * 1.4, 6); box(g, c[2], x - r * .62, y - r * 2.12, r * 1.24, 6); box(g, c[0], x - r * .9, y - r * .7, r * 1.8, 2); };
const JR = ['#4e2630', '#87443a', '#b5654c', '#efb58c'], JR2 = ['#5a2f2a', '#a0583c', '#cf8456', '#ffd0a0'];
const chain = (g, x, y) => { for (let i = y; i > -990; i -= 10) { box(g, '#3a3560', x - 2, i - 6, 4, 6); box(g, '#8f8ab8', x - 1, i - 10, 2, 4); } };
const ART = {
  yard: {
    low: g => { box(g, '#4a4562', -30, -12, 60, 12); box(g, '#6f6a8c', -30, -12, 60, 3); for (const [x, h] of [[-18, 12], [-6, 18], [6, 14], [16, 10]]) { poly(g, '#ff9a4a', x - 6, -10, x, -10 - h, x + 6, -10); box(g, '#ffe06a', x - 2, -14, 4, 5); } oval(g, JR2[1], 0, -36, 29, 23); oval(g, JR2[0], 10, -31, 19, 17); oval(g, JR2[1], -2, -36, 21, 20); oval(g, JR2[2], -9, -41, 11, 11); box(g, JR2[3], -18, -50, 4, 12); poly(g, JR2[1], 24, -44, 46, -56, 50, -48, 26, -30); poly(g, JR2[2], 26, -44, 46, -56, 47, -53, 27, -39); box(g, JR2[0], -22, -62, 44, 7); box(g, JR2[2], -18, -66, 36, 5); box(g, JR2[1], -4, -72, 8, 6); box(g, '#fff6dc', -14, -46, 26, 26); text(g, '약', -1, -24, '#c23a22', { font: B12 }); },
    tall: g => { barrel(g, 0, 0, 39, JR); barrel(g, 0, -80, 29, JR2); barrel(g, 0, -140, 20, JR); box(g, '#d9a441', -26, -62, 52, 3); box(g, '#fff6dc', -8, -58, 16, 20); box(g, '#c23a22', -4, -54, 8, 3); box(g, '#c23a22', -4, -48, 8, 3); },
    hang: g => { chain(g, -36, -138); chain(g, 36, -138); box(g, '#8c5340', -54, -140, 108, 10); box(g, '#c98a5e', -54, -140, 108, 3); box(g, '#f6e7c4', -48, -130, 96, 42); box(g, '#fffaf0', -48, -130, 96, 8); box(g, '#d8c29a', -48, -94, 96, 6); text(g, '가짜비방', 0, -104, '#c23a22', { font: B12 }); for (let x = -46; x < 46; x += 12) box(g, '#d9ae5a', x, -88, 4, 8); }
  },
  herb: {
    low: g => { poly(g, '#7a4a30', -34, 0, -28, -44, 28, -44, 38, 0); poly(g, '#a5683f', -30, 0, -26, -44, -4, -44, -8, 0); for (const x of [-20, -2, 14, 24]) line(g, '#55301f', 2, x, -2, x + 2, -20, x - 1, -40); oval(g, '#b98a5a', 0, -46, 29, 10); oval(g, '#f0d29a', 0, -48, 26, 8); oval(g, '#c99a62', 0, -48, 17, 5); oval(g, '#f0d29a', 0, -48, 11, 3); box(g, '#a87848', -2, -49, 4, 2); poly(g, '#7cb84a', -34, 0, -26, -14, -14, -8, -6, 0); box(g, '#fff6dc', 28, -14, 8, 14); poly(g, '#e2492f', 18, -12, 22, -26, 40, -28, 48, -12); box(g, '#fff', 25, -22, 5, 4); box(g, '#fff', 36, -20, 5, 4); },
    tall: g => { const s = (x, y, a, b, c) => { oval(g, c[0], x, y, a, b); oval(g, c[1], x - a * .12, y - b * .14, a * .84, b * .78); oval(g, c[2], x - a * .3, y - b * .34, a * .46, b * .36); box(g, c[0], x + a * .1, y, a * .4, 2); box(g, c[0], x - a * .5, y + b * .3, a * .3, 2); }, A = ['#56607a', '#828ca4', '#b4bccc'], B = ['#665f72', '#968fa0', '#c9c4d0']; s(0, -25, 45, 25, A); s(2, -69, 36, 21, B); s(-3, -106, 29, 18, A); s(2, -138, 21, 15, B); s(0, -162, 14, 11, A); for (const [x, y, w] of [[-34, -44, 22], [14, -84, 18], [-20, -120, 14]]) { box(g, '#5a8f3a', x, y, w, 6); box(g, '#93c95b', x + 2, y - 2, w - 6, 3); } box(g, '#e2492f', -30, -100, 60, 3); box(g, '#fff6dc', 10, -100, 6, 16); },
    hang: g => { for (let i = -150; i > -990; i -= 6) box(g, i % 4 ? '#3f6e34' : '#5a8f3a', Math.sin(i * .02) * 8 - 3, i, 6, 6); for (let i = -170; i > -990; i -= 46) { const s = i / 46 % 2 | 0 ? 1 : -1; oval(g, '#7cb84a', s * 12, i, 11, 5); } const y = [[-156, 18], [-144, 28], [-130, 35], [-114, 36], [-99, 28]]; y.forEach(([a, w], i) => { box(g, i % 2 ? '#d98a2e' : '#f0ae48', -w, a, w * 2, 15); box(g, '#ffd67a', -w + 4, a + 2, w * .7, 4); box(g, '#a8621f', -w, a + 12, w * 2, 3); }); oval(g, '#3a1f24', 6, -113, 10, 9); for (const [x, q] of [[-48, -152], [50, -128], [44, -164]]) { box(g, '#e8f6ff', x - 2, q - 8, 6, 5); box(g, '#ffd23f', x - 6, q - 3, 13, 7); box(g, '#2a1f33', x - 1, q - 3, 3, 7); } }
  },
  city: {
    low: g => { for (let i = 0; i < 4; i++) { const x = -38 + (i % 2) * 4, y = -16 - i * 15; box(g, '#d8cbb8', x, y, 74, 15); box(g, '#fffaf0', x, y, 74, 5); box(g, '#a89a90', x + 58, y + 5, 16, 10); for (let q = 0; q < 5; q++) box(g, '#b9aa9c', x + 4 + q * 10, y + 9, 7, 2); } box(g, '#e2402c', -6, -61, 12, 61); box(g, '#ff7a55', -6, -61, 4, 61); box(g, '#fffaf0', -31, -58, 64, 26); box(g, '#2b3370', -31, -58, 64, 3); text(g, '찌라시', 1, -36, '#c23a22', { font: B12 }); },
    tall: g => { box(g, '#4a4562', -34, -12, 68, 12); box(g, '#7a7596', -34, -12, 68, 3); box(g, '#6a6588', -8, -88, 16, 78); box(g, '#a9a4c6', -8, -88, 5, 78); box(g, '#f1b84a', -8, -46, 16, 6); box(g, '#2b2f66', -46, -184, 92, 98); box(g, '#4a55a8', -46, -184, 92, 5); box(g, '#e2402c', -38, -174, 76, 62); box(g, '#ff7a55', -38, -174, 76, 12); for (let i = -34; i < 34; i += 8) box(g, '#ffe9b8', i, -170, 4, 4); text(g, '루머', 0, -132, '#fff6dc', { font: B12 }); box(g, '#ffd68a', -32, -122, 64, 3); for (let i = 0; i < 6; i++) box(g, '#151a40', -36 + i * 9, -104, 5, 12); box(g, '#ff5a4d', 28, -104, 8, 8); box(g, '#8ff0ff', 20, -104, 4, 8); },
    hang: g => { chain(g, -40, -144); chain(g, 40, -144); box(g, '#5b1f2a', -56, -146, 112, 60); box(g, '#e2402c', -52, -142, 104, 52); box(g, '#ff7a55', -52, -142, 104, 5); for (let x = -50; x < 50; x += 10) { box(g, '#ffe9b8', x, -140, 4, 4); box(g, '#ffe9b8', x + 4, -96, 4, 4); } text(g, '가짜뉴스', 0, -107, '#fff6dc', { font: B12 }); }
  },
  night: {
    low: g => { for (const [y, x, w, c] of [[-20, -40, 80, ['#5a3a9a', '#8a62d0', '#b594f0']], [-40, -32, 66, ['#a8402f', '#dc6a4a', '#ff9a78']], [-60, -37, 72, ['#20706e', '#3aa09a', '#74d0c4']]]) { box(g, c[1], x, y, w, 20); box(g, c[2], x, y, w, 4); box(g, c[0], x, y + 16, w, 4); box(g, '#fff6dc', x + w - 16, y + 4, 16, 12); box(g, '#d8c29a', x + w - 16, y + 9, 16, 2); box(g, '#ffe06a', x + 10, y + 7, 4, 7); box(g, '#ffe06a', x + 18, y + 7, 16, 3); } },
    tall: g => { box(g, '#6a3f7a', -42, -186, 84, 186); box(g, '#9a64a8', -42, -186, 84, 6); box(g, '#9a64a8', -42, -186, 5, 186); box(g, '#452858', 34, -180, 8, 180); const cs = [['#f1b84a', '#ffe06a'], ['#e2553f', '#ff8a70'], ['#4a90d8', '#8ac4ff'], ['#5fb878', '#9ae8a4'], ['#f4e3c0', '#ffffff']]; for (let k = 0; k < 3; k++) { box(g, '#22143a', -33, -174 + k * 58, 64, 50); for (let i = 0; i < 6; i++) { const h = 30 + (i * 7 + k * 5) % 14, c = cs[(i * 2 + k) % 5]; box(g, c[0], -30 + i * 10, -124 + k * 58 - h, 9, h); box(g, c[1], -30 + i * 10, -124 + k * 58 - h, 3, h); box(g, '#22143a', -30 + i * 10, -118 + k * 58 - h, 9, 2); } box(g, '#9a64a8', -36, -124 + k * 58, 70, 4); } },
    hang: g => { for (let i = -160; i > -990; i -= 8) box(g, '#c9d4ff', -1, i, 2, 5); oval(g, '#f4f0ff', 0, -124, 40, 36); box(g, '#f4f0ff', -40, -124, 80, 30); for (let i = 0; i < 4; i++) box(g, '#f4f0ff', -40 + i * 22, -94, 14, 8); oval(g, '#c4bdf0', 24, -116, 15, 26); box(g, '#c4bdf0', 24, -118, 16, 28); oval(g, '#f4f0ff', 12, -118, 18, 30); oval(g, '#ffffff', -16, -140, 14, 9); box(g, '#1b1640', -18, -130, 9, 13); box(g, '#1b1640', 7, -130, 9, 13); box(g, '#ffffff', -16, -128, 3, 4); box(g, '#ffffff', 9, -128, 3, 4); oval(g, '#c23a55', -1, -108, 6, 6); box(g, '#ffb0c4', -26, -114, 8, 4); box(g, '#ffb0c4', 17, -114, 8, 4); }
  }
};
const rumor = f => g => { poly(g, '#5a3a9a', -26, 14, -34, -8, -20, -26, 8, -30, 32, -16, 32, 8, 12, 22, -8, 20, -24, 34); poly(g, '#7f5cc8', -26, 6, -30, -8, -18, -22, 8, -26, 26, -14, 24, 0); box(g, '#a88af0', -18, -20, 18, 3); for (const x of [-18, 5]) { box(g, '#ffffff', x, -14, 13, 15); box(g, '#1b1640', x + 1, -8, 6, 8); } poly(g, '#1b1640', -22, -22, -4, -16, -4, -12, -22, -18); poly(g, '#1b1640', 22, -22, 4, -16, 4, -12, 22, -18); box(g, '#1b1640', -8, 7, 16, 5); box(g, '#fff', -6, 7, 3, 3); box(g, '#fff', 3, 7, 3, 3); for (let i = 0; i < 3; i++) box(g, ['#c4b0ff', '#a88af0', '#7f5cc8'][i], 38 + i * 9 + f * 3, -10 + i * 8, 10 - i * 2, 3); };

/* ---------- 아이템 ---------- */
const coin = (g, a, b, c, ch) => { oval(g, a, 0, 0, 25); oval(g, b, 0, 0, 21); oval(g, a, 1, 1, 18); box(g, c, -16, -14, 5, 9); text(g, ch, 0, 9, '#fff', { font: B12, out: '#1b1640' }); };
const ITEM_ART = {
  issue: g => { box(g, '#fffaf0', -12, -14, 24, 28); box(g, '#d8c8b8', 8, -14, 4, 28); box(g, '#e2492f', -8, -10, 14, 6); for (let i = 0; i < 3; i++) box(g, '#8a93b8', -8, 0 + i * 5, 14 - i * 3, 2); },
  flash: g => { poly(g, '#c22a1c', ...Array.from({ length: 24 }, (_, i) => { const r = i % 2 ? 25 : 33, a = i / 24 * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; }).flat()); oval(g, '#f0452e', 0, 0, 25); box(g, '#ff8a6a', -14, -18, 16, 4); text(g, '속보', 0, 9, '#fff6dc', { font: B12 }); },
  herb: g => { oval(g, '#2f7d4c', -10, -22, 11, 6); oval(g, '#56a04f', 10, -24, 11, 6); box(g, '#93c95b', -16, -24, 8, 3); box(g, '#93c95b', 8, -27, 8, 3); box(g, '#5a8f3a', -2, -22, 4, 10); oval(g, '#d99a4a', 1, -4, 13, 13); oval(g, '#ffdc95', -1, -5, 11, 12); box(g, '#fff3cf', -7, -11, 5, 8); for (const [a, b, c, d] of [[-6, 6, -14, 24], [0, 8, -2, 28], [6, 6, 13, 22]]) { line(g, '#d99a4a', 7, a, b, (a + c) / 2 + 2, (b + d) / 2, c, d); line(g, '#ffdc95', 4, a - 1, b, (a + c) / 2 + 1, (b + d) / 2, c - 1, d); } box(g, '#d99a4a', -8, -2, 8, 2); box(g, '#d99a4a', 0, 3, 8, 2); },
  scroll: g => { box(g, '#f1e2ff', -16, -18, 32, 36); box(g, '#cbb2ec', 10, -18, 6, 36); for (const y of [-26, 16]) { box(g, '#5a2fa0', -20, y, 40, 10); box(g, '#9a6ae0', -20, y, 40, 4); box(g, '#ffd23f', -26, y + 1, 6, 8); box(g, '#ffd23f', 20, y + 1, 6, 8); } text(g, '秘', -1, 9, '#5a2fa0', { font: F12 }); },
  potion: g => { oval(g, '#6b2f2a', 0, -6, 26, 9); oval(g, '#3a1a1c', 0, -5, 21, 6); box(g, '#a3563c', -12, -7, 12, 2); poly(g, '#e9f0ff', -26, -5, -20, 16, -10, 22, 10, 22, 20, 16, 26, -5, 12, 3, -12, 3); poly(g, '#b4c4ec', 10, 22, 20, 16, 26, -5, 16, 1); box(g, '#e2492f', -16, 7, 32, 4); box(g, '#ff8a6a', -16, 7, 10, 2); oval(g, '#7cb84a', -6, -8, 7, 3); oval(g, '#93c95b', 6, -5, 6, 2); for (const x of [-10, 2, 12]) { box(g, '#ffffff', x, -24, 3, 6); box(g, '#ffffff', x + 3, -30, 3, 6); } },
  magnet: g => { g.fillStyle = '#2b48c0'; g.beginPath(); g.arc(0, 2, 24, 0, Math.PI); g.lineTo(-24, -22); g.lineTo(-9, -22); g.lineTo(-9, 2); g.arc(0, 2, 9, Math.PI, 0, true); g.lineTo(9, -22); g.lineTo(24, -22); g.closePath(); g.fill(); box(g, '#6a8cf0', -22, -10, 4, 18); box(g, '#fff', -24, -22, 15, 10); box(g, '#fff', 9, -22, 15, 10); box(g, '#c4cde8', 20, -22, 4, 10); box(g, '#ffe06a', -3, -26, 6, 4); box(g, '#ffe06a', -3, -14, 6, 4); },
  shield: g => { box(g, '#e8b72e', -18, -28, 36, 56); box(g, '#ffe06a', -18, -28, 31, 56); g.strokeStyle = '#d23a2a'; g.lineWidth = 2; g.strokeRect(-13, -23, 24, 46); text(g, '부', -1, -1, '#d23a2a'); text(g, '적', -1, 20, '#d23a2a'); },
  기: g => coin(g, '#6a3ac0', '#c4a0ff', '#e4d0ff', '기'), 새: g => coin(g, '#1f7a5a', '#8ae0b4', '#d0ffe4', '새'), 원: g => coin(g, '#d2402c', '#ffb09a', '#ffe0d4', '원')
};

let LAYERS = {}, OBS = {}, ITEMS = {}, RUMOR = [], FLAME = [], MISC = {}, GROUND = {}, SKY = {};
function buildCommon() {
  for (const k in ITEM_ART) ITEMS[k] = pic(80, 80, 40, 40, ITEM_ART[k], { rim: [INK, '#ffffff'] });
  RUMOR = [0, 1].map(f => pic(130, 90, 50, 44, rumor(f), { rim: [INK] }));
  FLAME = [0, 1, 2, 3].map(f => pic(270, 210, 185, 190, g => { for (const [c, s, o] of [['#d8301f', 1, 0], ['#ff7a2a', .8, 1], ['#ffc83a', .6, 2], ['#fff6c0', .38, 3]]) { const p = [54 * s, -14]; for (let i = 0; i < 7; i++) { const y = -4 - i * 25 * (.7 + s * .3), l = (62 + (i * 37 + f * 53 + o * 29) % 92) * s; p.push(-30 * s, y, -l - 26 * s, y - 12, -40 * s, y - 20); } p.push(-4, -178 * s, 40 * s, -148 * s, 66 * s, -90, 70 * s, -44); poly(g, c, ...p); } }));
  MISC.shadow = pic(110, 16, 55, 8, g => oval(g, '#241a44', 0, 0, 50, 6)); MISC.moon = pic(130, 130, 65, 65, g => { oval(g, '#fff6dc', 0, 0, 54); oval(g, '#e6dcc4', 12, 12, 40); oval(g, '#fff6dc', 6, 6, 40); for (const [x, y, r] of [[-20, -16, 11], [16, 8, 15], [-12, 26, 8], [24, -22, 6]]) { oval(g, '#e2d2b4', x, y, r); oval(g, '#f2e6cc', x + 2, y + 2, r * .7); } });
  MISC.sun = pic(140, 140, 70, 70, g => { oval(g, '#ffe9b8', 0, 0, 62); oval(g, '#fff6dc', 0, 0, 52); }); MISC.ring = pic(170, 190, 85, 95, g => { g.strokeStyle = '#ffe06a'; g.lineWidth = 4; g.beginPath(); g.ellipse(0, 0, 74, 86, 0, 0, TAU); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 74, 86, 0, 3.5, 4.4); g.stroke(); });
}
function buildStage(k) {
  if (LAYERS[k]) return; const s = STAGES[k], grade = GRADE[s.grade];
  LAYERS[k] = ['far', 'mid', 'near'].map(n => pic(TW, TH, 0, TH - 10, s[n], { grade: k === 'city' && n !== 'near' ? null : grade }));
  GROUND[k] = pic(480, 78, 0, 0, groundTile(k), { grade }); OBS[k] = {};
  for (const n of ['low', 'tall', 'hang']) OBS[k][n] = pic(152, n === 'hang' ? 1010 : 216, 76, n === 'hang' ? 1004 : 210, ART[k][n], { rim: s.dark ? [INK, '#a9c4ff'] : [INK] });
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function sky(k, H) { // 디더링으로 이은 하늘
  H = Math.max(8, Math.round(H / PX)); const id = k + H; if (SKY[k]?.id === id) return SKY[k]; const c = document.createElement('canvas'); c.width = 64; c.height = H; const x = c.getContext('2d'), d = x.createImageData(64, H), q = new Uint32Array(d.data.buffer), S0 = STAGES[k].sky, n = 22, band = Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 3, j = Math.min(2, t | 0); return u32(...mixc(S0[j], S0[j + 1], t - j)); });
  for (let y = 0; y < H; y++) { const t = Math.pow(y / H, .9) * n, b = Math.min(n - 1, t | 0), f = t - b; for (let i = 0; i < 64; i++) q[y * 64 + i] = band[f > (BAYER[(y & 3) * 4 + (i & 3)] + .5) / 16 ? b + 1 : b]; } x.putImageData(d, 0, 0); return SKY[k] = { id, c };
}
function drawStage(g, k, cam, VW, GY, VH, t) {
  const s = STAGES[k], q = sky(k, GY); for (let x = 0; x < VW; x += 128) g.drawImage(q.c, x, 0, 128, q.c.height * PX);
  if (s.dark) { const r = rng(7); for (let i = 0; i < 70; i++) { const x = snap(r() * VW), y = snap(r() * GY * .72), a = r(); if (Math.sin(t * 2 + i * 3) < -.75) continue; box(g, a > .6 ? '#ffffff' : '#a9c4ff', x, y, 2, 2); if (a > .93) { box(g, '#a9c4ff', x - 2, y, 6, 2); box(g, '#a9c4ff', x, y - 2, 2, 6); } } put(g, MISC.moon, VW * .78, Math.max(76, GY - 330)); }
  else if (k === 'city') put(g, MISC.sun, VW * .68, GY - 215);
  else { const w = VW + 700, a = (t * 5) % w; g.fillStyle = '#ffffff'; for (const [y, l, o, d] of [[-352, 300, 0, .1], [-322, 210, 260, .02], [-314, 150, 300, .0]]) for (let i = 0; i < l; i += 4) { if ((i * 7 + o) % 26 < 5 + (1 - i / l) * 10) continue; g.fillRect(snap((o + i - a + w) % w - 200), snap(GY + y + i * d), 4, i > l * .7 ? 4 : 2); } }
  [.07, .2, .5].forEach((p, i) => { const P = LAYERS[k][i]; for (let x = -snap(cam * p % TW); x < VW; x += TW) g.drawImage(P.c, x, snap(GY) - TH + 10, TW, TH); });
}
function drawGround(g, k, cam, x0, x1, GY) { g.save(); g.beginPath(); g.rect(snap(x0), 0, snap(x1) - snap(x0), 9999); g.clip(); for (let x = -snap(((cam % 480) + 480) % 480); x < x1; x += 480) if (x + 480 > x0) g.drawImage(GROUND[k].c, x, snap(GY), 480, 78); g.restore(); }
/* 물에 비친 풍경: 바닥 위 화면을 뒤집어 물결치게 */
let mir; function drawWater(g, low, k, VW, GY, VH, t) {
  const top = Math.round((GY + 78) / PX), H = low.height - top; if (H <= 0) return; const gy = Math.round(GY / PX); mir ||= document.createElement('canvas'); if (mir.width !== low.width || mir.height !== gy) { mir.width = low.width; mir.height = gy; }
  const m = mir.getContext('2d'); m.drawImage(low, 0, 0, low.width, gy, 0, 0, low.width, gy); const [tint, a] = STAGES[k].water;
  for (let r = 0; r < H; r += 2) { const sy = gy - 2 - (r * 1.15 | 0); if (sy < 0) break; const o = Math.round(Math.sin(r * .55 + t * 2.2) * (1 + r * .03)) * PX; g.drawImage(mir, 0, sy, low.width, 2, o, (top + r) * PX, low.width * PX, 2 * PX); }
  g.globalAlpha = a; box(g, tint, 0, top * PX, VW + 4, H * PX); g.globalAlpha = 1; const r = rng(5); for (let i = 0; i < 16 + H / 5; i++) { const x = r() * VW, y = snap((top + r() * H) * PX), w = 8 + r() * 40; if (Math.sin(t * 1.6 + i * 2.1) > .1) box(g, i % 3 ? '#ffffff55' : '#ffffffaa', snap(x), y, snap(w), 2); }
  box(g, '#1b164066', 0, top * PX, VW + 4, 4);
}
