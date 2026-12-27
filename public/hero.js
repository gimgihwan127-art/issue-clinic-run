// 캐릭터: 그려 둔 그림(달리기 조각, 점프, 슬라이드)을 움직인 뒤 도트로 바꿔 그린다.
// 원점(0,0)은 두 발 사이 바닥, 오른쪽을 본다.
const OUT = '#34180e';
const LOOK = { // k: 발과 걸음의 배율, leg·far: 가까운 발과 먼 발 색, foot: 발 크기
  rabbit: { k: .285, leg: '#fbeee2', far: '#e4d3c6', foot: [92, 32] },
  capy: { k: .285, leg: '#a97750', far: '#8d5f40', foot: [98, 36] },
  owl: { k: .28, leg: '#ffcb7d', far: '#e0a95c', foot: [92, 30] },
};
const pathOf = (g, col, f, w = 8) => { g.beginPath(); f(g); g.lineJoin = g.lineCap = 'round'; if (w) { g.lineWidth = w * 2; g.strokeStyle = OUT; g.stroke(); } g.fillStyle = col; g.fill(); };
function footAt(g, L, id, x, y, r, far) { // 원본의 둥근 발: 발가락 자국까지
  const [w, h] = L.foot, c = far ? L.far : L.leg; g.save(); g.translate(x, y); g.rotate(r); const a = -w * .42, b = w * .58;
  pathOf(g, c, q => { q.moveTo(a + 8, -h + 2); q.quadraticCurveTo(a - 5, -h * .4, a + 10, -5); q.quadraticCurveTo(0, 0, b - 18, -3); q.quadraticCurveTo(b + 4, -5, b - 1, -h * .55); q.quadraticCurveTo(b - 6, -h + 3, b - 26, -h + 3); q.closePath(); }, 7);
  g.strokeStyle = OUT; g.lineWidth = 6; g.beginPath(); if (id === 'owl') { g.moveTo(b - 24, -h * .66); g.quadraticCurveTo(b - 10, -h * .6, b - 17, -5); } else { g.moveTo(b - 17, -13); g.lineTo(b - 15, -5); if (id === 'capy') { g.moveTo(b - 38, -11); g.lineTo(b - 37, -4); } } g.stroke(); g.restore();
}
function wing(g, far, flap) { // 기밀이 활공 날개. 어깨(0,0)에서 뒤쪽 위로 펼친다
  const c = far ? '#94643f' : '#b98058', up = flap * 46; pathOf(g, c, q => { q.moveTo(26, -8); q.bezierCurveTo(-10, -56 - up * .4, -90, -92 - up, -176, -70 - up); q.quadraticCurveTo(-196, -58 - up, -178, -42 - up); q.quadraticCurveTo(-186, -20 - up * .9, -154, -18 - up * .8); q.quadraticCurveTo(-154, 8 - up * .6, -116, 6 - up * .6); q.quadraticCurveTo(-108, 34 - up * .3, -70, 28 - up * .3); q.quadraticCurveTo(-46, 58, 2, 44); q.quadraticCurveTo(34, 26, 26, -8); }, 8); if (far) return;
  g.fillStyle = '#fbf0e2'; g.beginPath(); g.moveTo(-14, 42); g.bezierCurveTo(-40, 4, -92, -34 - up * .6, -150, -48 - up); g.lineTo(-166, -22 - up * .85); g.quadraticCurveTo(-150, -22 - up * .8, -148, -10 - up * .7); g.bezierCurveTo(-104, -6 - up * .5, -72, 14 - up * .2, -48, 40); g.closePath(); g.fill(); g.strokeStyle = '#94643f'; g.lineWidth = 6; g.beginPath(); g.moveTo(-8, -10); g.quadraticCurveTo(-18, 6, -28, -14 - up * .1); g.quadraticCurveTo(-40, 0, -52, -26 - up * .3); g.stroke();
}
function bone(x0, y0, x1, y1, a, b) { // 두 마디: 끝점이 정해지면 무릎·팔꿈치가 앞쪽으로 굽는다
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, h = d < a + b ? Math.sqrt(Math.max(0, a * a - ((a * a - b * b + d * d) / (2 * d)) ** 2)) : 0; return [h * dy / d, -h * dx / d];
}
/* ---------- 점프·슬라이드: 그림 한 장을 통째로 ---------- */
// k: 달릴 때와 머리 크기가 같아지는 배율, x·y: 바닥 가운데에서 밀어 놓는 정도
const SHOT = { rabbit: { slide: [.3, 6, 4], jump: [.41, 0, 0] }, capy: { slide: [.3, 8, 4], jump: [.425, 0, 0] }, owl: { slide: [.305, 8, 4], jump: [.41, 0, 0] } };
function shot(g, id, kind, rot, sx, sy, dx = 0, dy = 0, turn = 0) { // 발밑을 축으로 기울이고 늘인다. turn은 몸 한가운데를 축으로 돈다
  const im = IMG[id + '-' + kind], [k, x, y] = SHOT[id][kind], w = im.naturalWidth * k, h = im.naturalHeight * k; g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.translate(x + dx, y + dy);
  if (turn) { g.translate(0, -h * .5); g.rotate(turn); g.translate(0, h * .5); } g.rotate(rot); g.scale(sx, sy); g.drawImage(im, -w / 2, -h, w, h); g.restore();
}
function artSlide(g, id, t, e) { const v = Math.sin(t * 26), k = (1 - Math.min(1, e / .13)) ** 2; shot(g, id, 'slide', .26 * k + v * .008, 1 - k * .16, 1 + k * .2 + v * .012, -10 * k, -6 * k); } // 몸을 던지며 눕고, 달리는 진동으로 살짝 떨린다
function artJump(g, id, vy, t, turn) { const u = Math.max(-1, Math.min(1, vy / 700)), a = Math.abs(u); shot(g, id, 'jump', -u * .13 + Math.sin(t * 12) * .015, 1 - a * .05, 1 + a * .06, 0, 0, turn); } // 오를 때는 젖히고 내려올 때는 앞으로
/* ---------- 걸음 ---------- */
const STEP = 30, STRIDE = { rabbit: 86, capy: 76, owl: 78 }; // STEP: 걸음 위상 1라디안에 달리는 거리
function gait(p, id) { // 한 발의 [앞뒤, 높이, 기울기]. 디딘 발은 땅과 같은 속도로 뒤로 밀린다(미끄러지지 않게)
    const st = STRIDE[id], d = 2 * st * LOOK[id].k / (TAU * STEP), foot = a => {
      const u = ((a / TAU) % 1 + 1) % 1; if (u < d) { const v = u / d; return [st * (1 - 2 * v), 0, v < .15 ? -.2 * (1 - v / .15) : v > .6 ? (v - .6) * 1.3 : 0]; }
      const v = (u - d) / (1 - d) * 4, i = Math.min(3, v | 0), f = v - i, K = q => { const [A, B, C, D] = [q[Math.max(0, i - 1)], q[i], q[i + 1], q[Math.min(4, i + 2)]]; return .5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - D) * f * f + (3 * B - A - 3 * C + D) * f * f * f); };
      return [K([-st, -st * 1.08, -st * .2, st * .8, st]), Math.min(0, K([0, -46, -60, -36, 0])), K([.52, 1.3, .85, -.05, -.2])];
    }; return [foot(p), foot(p + Math.PI)];
}
/* ---------- 달리기: 몸·앞팔·뒷팔 조각과 땅을 딛는 발 ---------- */
// 좌표는 달리는 원본 그림의 픽셀(조각은 .8배로 저장). gy: 바닥, cx: 몸 중심, hem: 옷자락 끝, top: 귀·인삼·모자가 흔들리는 경계
const RUNP = {"rabbit":{"body":[0,236,350,117,24],"arm1":[240,61,82,107,249],"arm2":[305,47,71,377,278]},"capy":{"body":[0,270,320,92,525],"arm1":[274,68,82,88,699],"arm2":[346,46,68,382,733]},"owl":{"body":[0,283,321,97,1002],"arm1":[287,112,85,69,1206]}}, RUNL = {
  rabbit: { k: .328, cx: 270, gy: 486, hem: 440, top: 140, a1: [176, 300], a2: [380, 335], hip: [212, 338], w: 46, thigh: '#3c4b60' },
  capy: { k: .34, cx: 262, gy: 950, hem: 895, top: 598, a1: [168, 765], a2: [384, 785], hip: [196, 330], w: 40, thigh: null },
  owl: { k: .328, cx: 262, gy: 1436, hem: 1376, top: 1078, a1: [196, 1246], a2: null, hip: [206, 330], w: 34, thigh: '#a87554' },
};
function runner(g, id, S) { // S: { x, y, rot, sx, sy, a1, a2, lag, feet: [먼 발, 가까운 발], wing }
  const L = LOOK[id], T = RUNL[id], M = RUNP[id], im = IMG[id + '-run'], c = Math.cos(S.rot), s = Math.sin(S.rot), q = 1 / .8;
  g.save(); g.scale(T.k, T.k); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const X = x => x - T.cx, Y = y => y - T.hem, at = (x, y) => [S.x + X(x) * S.sx * c - Y(y) * S.sy * s, T.hem - T.gy + S.y + X(x) * S.sx * s + Y(y) * S.sy * c];
  const body = f => { g.save(); g.translate(S.x, T.hem - T.gy + S.y); g.rotate(S.rot); g.scale(S.sx, S.sy); f(); g.restore(); };
  const part = (n, y0 = 0, y1 = 1e9) => { const m = M[n], t = Math.max(0, (y0 - m[4]) * .8), b = Math.min(m[2], (y1 - m[4]) * .8); if (b > t) g.drawImage(im, m[0], t, m[1], b - t, X(m[3]), Y(m[4] + t * q), m[1] * q, (b - t) * q); };
  const swing = (n, p, r) => { g.save(); g.translate(X(p[0]), Y(p[1])); g.rotate(r); g.translate(-X(p[0]), -Y(p[1])); part(n); g.restore(); };
  const leg = (f, i) => { const h = at(T.hip[i], T.hem - 26), a = [f[0], f[1] - L.foot[1] * .7], [kx, ky] = bone(h[0], h[1], a[0], a[1], 44, 44); g.lineJoin = g.lineCap = 'round'; for (const [col, w] of [[OUT, T.w + 16], [T.thigh || (i ? L.leg : L.far), T.w]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(h[0], h[1]); g.quadraticCurveTo((h[0] + a[0]) / 2 + kx * 1.6, (h[1] + a[1]) / 2 + ky * 1.6, a[0], a[1]); g.stroke(); } footAt(g, L, id, f[0], f[1], f[2], !i); };
  if (T.a2) body(() => swing('arm2', T.a2, S.a2)); else if (S.wing) body(() => { g.translate(X(350), Y(1250)); g.scale(-1, 1); g.rotate(.35); wing(g, true, S.flap); });
  leg(S.feet[0], 1); leg(S.feet[1], 0);
  body(() => { part('body', T.top); g.save(); g.translate(0, Y(T.top)); g.transform(1, 0, S.lag, 1 + S.lag * .3, 0, 0); g.translate(0, -Y(T.top)); part('body', 0, T.top + 1.5); g.restore(); if (S.wing) { g.translate(X(200), Y(1250)); wing(g, false, S.flap); } else swing('arm1', T.a1, S.a1); });
  g.restore();
}
function drawRun(g, id, p) {
  const [F, B] = gait(p, id), r = LOOK[id].k / RUNL[id].k, d = 2 * STRIDE[id] * LOOK[id].k / (TAU * STEP), a = p - Math.PI * d, low = Math.cos(2 * a), lag = Math.cos(2 * a - .9), c = Math.cos(a);
  runner(g, id, { x: 0, y: -22 + low * 11, rot: .05 + c * .025, sx: 1 + low * .022, sy: 1 - low * .03, a1: c * .24, a2: -c * .26, lag: .05 + lag * .07, feet: [[B[0] * r - 4, B[1] * r, B[2]], [F[0] * r + 4, F[1] * r, F[2]]] });
}
const drawLand = (g, id, e) => { const k = 1 - Math.min(1, e / .16); runner(g, id, { x: 4, y: -10 + k * 20, rot: .07 + k * .06, sx: 1 + k * .07, sy: 1 - k * .11, a1: .3 * k, a2: -.3 * k, lag: -.12 * k, feet: [[-52, 0, .3], [50, 0, 0]] }); };
const drawGlide = (g, id, t) => runner(g, id, { x: 0, y: -14 + Math.sin(t * 7) * 6, rot: .2, sx: 1, sy: 1, a1: 0, a2: 0, lag: .1 + Math.sin(t * 14) * .03, wing: true, flap: Math.sin(t * 9) * .75, feet: [[-46, -30, .7], [-86, -34, .8]] });
/* ---------- 상태에 맞는 동작 고르기 ---------- */
function poseHero(g, x, y) {
  const id = R.id, A = R.anim ||= {}, t = clock; let turn = 0; g.save(); g.translate(x, y);
  if (R.slide && R.ground && !R.dying) A.in ??= t; else if (A.in != null) { A.in = null; A.out = t; }
  if (R.dying) { const e = Math.min(1, Math.max(0, (R.dying - .1) / .4)); turn = -1.5 * (1 - (1 - e) ** 3); g.translate(0, -turn * 13); shot(g, id, 'jump', -.1, 1, 1, 0, 0, turn); }
  else if (R.gliding) drawGlide(g, id, t);
  else if (R.inv > 1.3 && R.burn <= 0) shot(g, id, 'jump', -.24 + Math.sin(t * 40) * .02, 1, 1); // 부딪혀 뒤로 젖혀짐
  else if (!R.ground) { if (R.jumps > 1 && R.vy > 40) { const e = 1 - Math.min(1, (R.vy - 40) / 820); turn = TAU * e * e * (3 - 2 * e); } artJump(g, id, R.vy, t, turn); A.air = t; }
  else if (R.slide) artSlide(g, id, t, t - A.in);
  else { const e = t - Math.max(A.air ?? -9, A.out ?? -9); if (e < .11) drawLand(g, id, e); else drawRun(g, id, R.cam / STEP); }
  g.restore();
}

/* ---------- 도트로 굽기 ---------- */
// 완성된 자세 전체를 크게 그린 뒤 배경과 같은 도트로 줄이고, 바깥 윤곽선을 한 줄로 다시 긋는다. 그래서 조각 경계가 남지 않는다.
const PAL = {"rabbit": ["#34180e", "#604537", "#3c4b60", "#a03a33", "#766254", "#957f72", "#b2998b", "#c9b7aa", "#fcccb6", "#e1d6cd", "#f9f0e4", "#fbeee2", "#e4d3c6", "#33496b"], "capy": ["#34180e", "#4b5c51", "#755940", "#71814b", "#9b6e4d", "#aa7b59", "#b69471", "#c7ae93", "#e4b585", "#e1ccb5", "#f8d89e", "#fcedda", "#a97750", "#8d5f40", "#efdfca"], "owl": ["#34180e", "#3e3c3d", "#323f52", "#795741", "#a87554", "#bf8962", "#bf9476", "#ccb39e", "#f9c599", "#ebcfb6", "#f7eadb", "#fcf4e9", "#ffcb7d", "#e0a95c", "#94643f", "#b98058"]}, LUT = {}, DW = 150, DH = 128, DX = 74, DY = 104, HS = 4, FPS = 24;
const big = Object.assign(document.createElement('canvas'), { width: DW * HS, height: DH * HS }), bigG = big.getContext('2d', { willReadFrequently: true });
const palette = id => LUT[id] ||= (() => { const P = PAL[id].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), t = new Uint8Array(32768); for (let i = 0; i < 32768; i++) { const r = (i >> 10) * 8 + 4, g = (i >> 5 & 31) * 8 + 4, b = (i & 31) * 8 + 4; let m = 1e9; P.forEach((c, k) => { const d = (c[0] - r) ** 2 * 2 + (c[1] - g) ** 2 * 4 + (c[2] - b) ** 2 * 3; if (d < m) { m = d; t[i] = k; } }); } return { t, P }; })();
function toDots(id, src, c) {
  const { t, P } = palette(id), n = P.length, idx = new Int16Array(DW * DH).fill(-1), vote = new Float32Array(n), W = DW * HS;
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
    let on = 0; vote.fill(0); for (let v = 0; v < HS; v++) for (let u = 0; u < HS; u++) { const i = ((y * HS + v) * W + x * HS + u) * 4; if (src[i + 3] > 127) { on++; const k = t[(src[i] >> 3) << 10 | (src[i + 1] >> 3) << 5 | src[i + 2] >> 3]; vote[k] += k ? 1 : .82; } }
    if (on * 2 >= HS * HS) { let b = 0; for (let k = 1; k < n; k++) if (vote[k] > vote[b]) b = k; idx[y * DW + x] = b; }
  }
  const at = (x, y) => x < 0 || y < 0 || x >= DW || y >= DH ? -1 : idx[y * DW + x], g = c.getContext('2d'), out = g.createImageData(DW, DH);
  for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
    let k = at(x, y); if (k < 0) continue; const N = [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)];
    if (N.every(q => q < 0)) continue; if (N.some(q => q < 0)) k = 0; // 바깥 윤곽선
    else if (N.every(q => q !== k)) { k = N[0] === N[1] || N[0] === N[2] || N[0] === N[3] ? N[0] : N[1] === N[2] || N[1] === N[3] ? N[1] : N[2] === N[3] ? N[2] : k; } // 외톨이 도트 정리
    const i = (y * DW + x) * 4, p = P[k]; out.data[i] = p[0]; out.data[i + 1] = p[1]; out.data[i + 2] = p[2]; out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
}
function drawFrame(g, x, y) { // 초당 24장으로 끊어 도트 애니메이션답게
  const A = R.anim ||= {}, f = Math.floor(clock * FPS); if (!A.cv) A.cv = Object.assign(document.createElement('canvas'), { width: DW, height: DH });
  if (A.f !== f) { A.f = f; bigG.setTransform(1, 0, 0, 1, 0, 0); bigG.clearRect(0, 0, big.width, big.height); const s = HS / PX; bigG.setTransform(s, 0, 0, s, 0, 0); poseHero(bigG, DX * PX, DY * PX); toDots(R.id, bigG.getImageData(0, 0, big.width, big.height).data, A.cv); }
  g.imageSmoothingEnabled = false; g.drawImage(A.cv, snap(x) - DX * PX, snap(y) - DY * PX, DW * PX, DH * PX);
}
