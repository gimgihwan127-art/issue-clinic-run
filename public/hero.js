// 캐릭터: 옆모습 원본을 관절별 조각으로 나눈 인형. 자세(숫자 묶음)를 매 순간 부드럽게 이어서 그린다.
// 좌표는 원본 그림의 픽셀. 원점(0,0)은 두 발 사이 바닥, 오른쪽을 본다.
const OUT = '#34180e', RIG = {rabbit:{head:[0,243,227,46,96],ear1:[247,108,109,56,50],ear2:[359,69,136,149,3],ribbon:[432,35,81,255,350],torso:[471,275,229,3,275],arm:[750,139,120,100,322]},capy:{hat:[0,155,113,118,3],head:[159,310,260,53,48],ribbon:[473,37,88,308,355],torso:[514,330,247,3,236],arm:[848,104,119,71,293]},owl:{hat:[0,162,104,111,3],head:[166,317,284,63,43],ribbon:[487,39,82,319,355],torso:[530,350,219,3,262],arm:[884,161,172,110,279]}};
const LOOK = { // cx: 원본에서 몸 중심, gy: 바닥, hip/neck/arm…: 원본 좌표의 관절
  rabbit: { k: .285, cx: 163, gy: 532, hip: 440, neck: [158, 286], arm: [138, 335], arm2: [222, 345], ear1: [128, 146], ear2: [184, 130], rib: [268, 356], hem: 494, leg: '#fbeee2', far: '#e4d3c6', sleeve: '#f1e3d6', shirt: '#fdf1e6', rest: [80, 60], cuff: '#33496b', w: 40,
    foot: [92, 32], eye: [[237, 215, 12, 13], [232, 190, 14, 9]], eyeC: '#fbeee3', mark: [237, 212] },
  capy: { k: .285, cx: 182, gy: 518, hip: 425, neck: [170, 268], arm: [128, 312], arm2: [250, 330], hat: [190, 82], rib: [322, 362], hem: 470, leg: '#a97750', far: '#8d5f40', sleeve: '#efdfca', shirt: '#fff0dc', rest: [-3, 73], cuff: null, w: 46,
    foot: [98, 36], eye: [[240, 157, 25, 11]], eyeC: '#e5b27f', mark: [240, 157] },
  owl: { k: .28, cx: 200, gy: 518, hip: 425, neck: [205, 280], arm: [172, 306], arm2: [268, 335], hat: [185, 92], rib: [330, 362], hem: 472, leg: '#ffcb7d', far: '#e0a95c', sleeve: null, rest: [0, 74], cuff: null, w: 24,
    foot: [92, 30], eye: [[318, 195, 11, 15], [298, 151, 15, 11]], eyeC: '#f9ecdd', mark: [317, 195] },
};
const POSE = { k: 1, x: 0, y: 0, rot: 0, sx: 1, sy: 1, skew: 0, head: 0, hx: 0, hy: 0, ear1: 0, ear2: 0, hat: 0, hatY: 0, arm: 0, ax: 0, arm2: .5, rib: 0, fx: 26, fy: 0, fr: 0, bx: -26, by: 0, br: 0, wing: 0, flap: 0, reach: 0, nx: 0, ny: 74, mx: 0, my: 84, seg: 56, kn: 0, al: 104 }; // seg: 다리 마디 길이, kn: 가까운 다리 무릎을 또렷하게 접기, al: 팔 길이
const KEYS = Object.keys(POSE);
const pathOf = (g, col, f, w = 8) => { g.beginPath(); f(g); g.lineJoin = g.lineCap = 'round'; if (w) { g.lineWidth = w * 2; g.strokeStyle = OUT; g.stroke(); } g.fillStyle = col; g.fill(); };
const tube = (g, col, w, p) => { g.lineJoin = g.lineCap = 'round'; for (const [c, k] of [[OUT, w + 16], [col, w]]) { g.strokeStyle = c; g.lineWidth = k; g.beginPath(); g.moveTo(p[0], p[1]); if (p.length > 4) g.quadraticCurveTo(p[2], p[3], p[4], p[5]); else g.lineTo(p[2], p[3]); g.stroke(); } };
function piece(g, id, name, px, py, rot, x, y) { // 원본 (px,py)를 축으로 돌려 (x,y)에 놓는다
  const m = RIG[id][name]; g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(IMG['rig-' + id], m[0], 0, m[1], m[2], m[3] - px, m[4] - py, m[1], m[2]); g.restore();
}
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
function limbArm(g, L, id, x, y, tx, ty, far, al = 104) { // 소매와 앞발이 있는 팔. 어깨(x,y)에서 손(tx,ty)까지
  const m = Math.min(1, al / (Math.hypot(tx, ty) || 1)); tx *= m; ty *= m; const [bx, by] = bone(0, 0, tx, ty, al / 2, al / 2 + 2), ex = tx / 2 - bx, ey = ty / 2 - by, paw = far ? (id === 'rabbit' ? '#efe0d3' : L.far) : L.leg, sl = far ? L.sleeve : L.shirt, f = (a, u, v) => [u + (tx - u) * a, v + (ty - v) * a];
  g.save(); g.translate(x, y);
  if (id === 'rabbit' && !far) { g.save(); g.translate(tx, ty); g.rotate(Math.atan2(ty - ey, tx - ex) + 1.4); pathOf(g, '#5d4139', q => q.rect(-22, -40, 44, 74), 6); g.fillStyle = '#fbeee0'; g.fillRect(13, -36, 7, 66); g.restore(); }
  tube(g, paw, 33, [ex, ey, tx, ty]); if (L.cuff) { const a = f(.42, ex, ey), b = f(.5, ex, ey); g.lineCap = 'butt'; tube(g, L.cuff, 33, [a[0], a[1], b[0], b[1]]); }
  tube(g, sl, 42, [0, 0, ex * .9, ey * .9]); if (!far) { g.fillStyle = L.shirt; g.beginPath(); g.arc(-ex * .12, -ey * .12, 31, 0, TAU); g.fill(); }
  g.strokeStyle = OUT; g.lineWidth = 5; const n = Math.atan2(ty - ey, tx - ex); for (const o of [-.35, .35]) { g.beginPath(); g.moveTo(tx + Math.cos(n + o) * 9, ty + Math.sin(n + o) * 9); g.lineTo(tx + Math.cos(n + o) * 19, ty + Math.sin(n + o) * 19); g.stroke(); } g.restore();
}
function face(g, L, id, mood) { // 눈만 바꾼다. 평소에는 원본 얼굴 그대로
  if (!mood) { // 도트로 줄여도 또렷하도록 눈만 살짝 키운다
    const x = L.mark[0] - L.neck[0], y = L.mark[1] - L.neck[1], E = (c, a, b, u = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x + u, y, a, b, 0, 0, TAU); g.fill(); };
    if (id === 'rabbit') E(OUT, 11, 16); else if (id === 'capy') { g.fillStyle = OUT; g.fillRect(x - 27, y - 7, 54, 14); } else { E(OUT, 34, 41, -4); E('#fcf4e9', 24, 31, -4); E(OUT, 10, 16, 1); } return;
  }
  const C = (x, y) => [x - L.neck[0], y - L.neck[1]]; g.fillStyle = L.eyeC; L.eye.forEach(([x, y, a, b], i) => { if (i && mood === 'blink') return; const [u, v] = C(x, y); g.beginPath(); g.ellipse(u, v, a + 3, b + 3, i ? .25 : 0, 0, TAU); g.fill(); });
  const [x, y] = C(...L.mark), s = id === 'owl' ? .72 : 1; g.strokeStyle = OUT; g.lineWidth = 12 * s; g.lineCap = g.lineJoin = 'round'; g.beginPath(); const l = (...p) => { g.moveTo(x + p[0] * s, y + p[1] * s); for (let i = 2; i < p.length; i += 2) g.lineTo(x + p[i] * s, y + p[i + 1] * s); };
  if (mood === 'blink') l(-11, 1, 11, 1); else if (mood === 'happy') { g.moveTo(x - 13 * s, y + 6 * s); g.quadraticCurveTo(x, y - 14 * s, x + 13 * s, y + 6 * s); } else if (mood === 'ouch') l(-11, -12, 10, 0, -11, 12); else { l(-11, -11, 11, 11); l(11, -11, -11, 11); } g.stroke();
}
function puppet(g, id, P, mood, turn = 0, flat = false) {
  const L = LOOK[id], hx = P.x, hy = L.hip - L.gy + P.y, X = x => x - L.cx, Y = y => y - L.hip; // 엉덩이 기준
  g.save(); g.scale(L.k * P.k, L.k * P.k); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  if (turn) { g.translate(0, -190); g.rotate(turn); g.translate(0, 190); }
  const body = f => { g.save(); g.translate(hx, hy); g.rotate(P.rot); g.transform(P.sx, 0, P.skew, P.sy, 0, 0); f(); g.restore(); };
  const c = Math.cos(P.rot), s = Math.sin(P.rot), w = (x, y) => [hx + x * c - y * s, hy + x * s + y * c]; // 몸 좌표 → 바깥 좌표
  const rel = (x, y) => [x * c + y * s, y * c - x * s]; // 바깥 방향 → 몸 방향
  const leg = (fx, fy, fr, far) => { const h = w(far ? -30 : 22, L.hem - L.hip - 44), a = [fx, fy - L.foot[1] * .8], dx = a[0] - h[0], dy = a[1] - h[1], [kx, ky] = bone(h[0], h[1], a[0], a[1], P.seg, P.seg); if (!far && P.kn > .5) { const k = [(h[0] + a[0]) / 2 + kx, (h[1] + a[1]) / 2 + ky]; g.lineJoin = g.lineCap = 'round'; for (const [q, v] of [[OUT, L.w + 16], [L.leg, L.w]]) { g.strokeStyle = q; g.lineWidth = v; g.beginPath(); g.moveTo(h[0], h[1]); g.lineTo(k[0], k[1]); g.lineTo(a[0], a[1]); g.stroke(); } } else tube(g, far ? L.far : L.leg, L.w, [h[0], h[1], (h[0] + a[0]) / 2 + kx * 1.5, (h[1] + a[1]) / 2 + ky * 1.5, a[0], a[1]]); footAt(g, L, id, fx, fy, fr, far); };
  const head = () => { const n = w(X(L.neck[0]) * P.sx, Y(L.neck[1]) * P.sy); g.save(); g.translate(n[0] + P.hx, n[1] + P.hy); g.rotate(P.head + P.rot * .0); const q = (nm, p, r, dy = 0) => piece(g, id, nm, p[0], p[1], r, p[0] - L.neck[0], p[1] - L.neck[1] + dy);
    if (id === 'rabbit') q('ear2', L.ear2, P.ear2); if (id === 'owl') q('hat', L.hat, P.hat, P.hatY); q('head', L.neck, 0); if (id === 'rabbit') q('ear1', L.ear1, P.ear1); if (id === 'capy') q('hat', L.hat, P.hat, P.hatY); face(g, L, id, mood); g.restore(); };
  const arm2 = () => body(() => { g.translate(X(L.arm2[0]), Y(L.arm2[1])); if (id === 'owl') { if (P.wing > .02) { g.save(); g.scale(-P.wing, P.wing); g.rotate(.35); wing(g, true, P.flap); g.restore(); } else { g.rotate(Math.atan2(P.my, P.mx) - Math.PI / 2 - P.rot); g.scale(Math.min(1.2, P.al / 104), P.al / 104); pathOf(g, '#94643f', q => { q.moveTo(-26, -6); q.quadraticCurveTo(-34, 52, -8, 88); q.quadraticCurveTo(4, 98, 12, 84); q.quadraticCurveTo(28, 82, 26, 60); q.quadraticCurveTo(40, 20, 22, -8); q.closePath(); }); } return; }
    const u = rel(P.mx, P.my); limbArm(g, L, id, 0, 0, u[0], u[1], true, P.al); });
  const torso = () => body(() => { g.save(); g.translate(X(L.rib[0]), Y(L.rib[1])); g.restore(); piece(g, id, 'torso', L.cx, L.hip, 0, 0, 0); piece(g, id, 'ribbon', L.rib[0], L.rib[1], P.rib, X(L.rib[0]), Y(L.rib[1])); });
  const arm = () => body(() => { if (id === 'owl' && P.wing > .02) { g.translate(X(190), Y(330)); g.scale(P.wing, P.wing); wing(g, false, P.flap); } else if (id === 'capy' && P.reach > .3) { const u = rel(P.nx, P.ny); limbArm(g, L, id, X(L.arm[0]), Y(L.arm[1]), u[0], u[1], false); } else piece(g, id, 'arm', L.arm[0], L.arm[1], P.arm, X(L.arm[0]) + P.ax, Y(L.arm[1])); });
  arm2(); leg(P.bx, P.by, P.br, true); leg(P.fx, P.fy, P.fr, false);
  if (flat) { torso(); arm(); head(); } else { head(); torso(); arm(); }
  g.restore();
}
/* ---------- 슬라이딩: 몸을 비튼 자세 ---------- */
// 정면 원본을 비스듬히 돌린 얼굴과 비튼 몸통(img/twist-*)으로 그린다. 좌표는 정면 원본 픽셀.
const TWR = {"rabbit":{"head":[0,292,258,40,36],"torso":[296,339,241,4,264]},"capy":{"head":[0,314,262,41,15],"torso":[318,367,243,5,232]},"owl":{"head":[0,342,268,36,15],"torso":[346,370,229,4,250]}}, TWP = {
  rabbit: { k: .258, cx: 187, neck: 262, hip: 440, sh: [100, 306], x: 34, y: -104, rot: -1.16, sx: .76, head: -.42, hd: [6, 22], arm: [132, -84], foot: [150, 318] },
  capy: { k: .236, cx: 196, neck: 246, hip: 412, sh: [112, 296], x: 40, y: -112, rot: -1.14, sx: .74, head: -.4, hd: [8, 20], arm: [150, -78], foot: [166, 336] },
  owl: { k: .234, cx: 204, neck: 250, hip: 415, sh: [112, 300], x: 40, y: -110, rot: -1.14, sx: .72, head: -.38, hd: [8, 18], arm: [150, -92], foot: [160, 332] },
};
function twist(g, id, t, e) { // e: 0→1 주저앉으며 들어가는 정도
  const L = LOOK[id], T = TWP[id], M = TWR[id], im = IMG['twist-' + id], v = Math.sin(t * 26), w = Math.sin(t * 19 + 1), k = 1 - e, rot = T.rot + k * .42, x = T.x - k * 22, y = T.y - k * 34 + v * 2, c = Math.cos(rot), s = Math.sin(rot);
  const at = (a, b) => [x + a * T.sx * c - b * s, y + a * T.sx * s + b * c], part = (n, px, py) => { const m = M[n]; g.drawImage(im, m[0], 0, m[1], m[2], m[3] - px, m[4] - py, m[1], m[2]); };
  g.save(); g.scale(T.k, T.k); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const leg = (h, fx, fy, fr, far, seg) => { const a = [fx, fy - L.foot[1] * .8], [kx, ky] = bone(h[0], h[1], a[0], a[1], seg, seg), n = [(h[0] + a[0]) / 2 + kx, (h[1] + a[1]) / 2 + ky]; g.lineJoin = g.lineCap = 'round'; for (const [q, b] of [[OUT, L.w + 24], [far ? L.far : L.leg, L.w + 8]]) { g.strokeStyle = q; g.lineWidth = b; g.beginPath(); g.moveTo(h[0], h[1]); g.lineTo(n[0], n[1]); g.lineTo(a[0], a[1]); g.stroke(); } footAt(g, L, id, fx, fy, fr, far); };
  leg(at(-70, 20), T.foot[1] - k * 60, -16 + v * 2, -.95, true, 100); // 바닥에 깔아 쭉 뻗은 다리
  leg(at(70, 20), T.foot[0] - k * 20, -4 - k * 20, .08, false, 104); // 무릎을 세워 접은 다리
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(T.sx, 1); part('torso', T.cx, T.hip); g.restore();
  const a = at(T.sh[0], T.sh[1] - T.hip), tx = T.arm[0], ty = T.arm[1] + v * 6 + k * 60;
  if (id === 'owl') { g.save(); g.translate(a[0], a[1]); g.rotate(Math.atan2(ty, tx) - Math.PI / 2); pathOf(g, '#b98058', q => { q.moveTo(-34, -14); q.quadraticCurveTo(-52, 60, -24, 128); q.quadraticCurveTo(-8, 156, 8, 132); q.quadraticCurveTo(34, 128, 32, 96); q.quadraticCurveTo(56, 40, 30, -14); q.closePath(); }); g.fillStyle = '#fbf0e2'; g.beginPath(); g.moveTo(-40, 62); g.quadraticCurveTo(0, 84, 40, 58); g.lineTo(34, 86); g.quadraticCurveTo(0, 108, -34, 90); g.closePath(); g.fill(); g.restore(); }
  else limbArm(g, L, id, a[0], a[1], tx, ty, false, 165);
  const n = at(0, T.neck - T.hip); g.save(); g.translate(n[0] + T.hd[0], n[1] + T.hd[1]); g.rotate(T.head + k * .2 + w * .02); part('head', T.cx, T.neck); g.restore();
  g.restore();
}
/* ---------- 동작 ---------- */
const wav = Math.sin, STEP = 30, STRIDE = { rabbit: 86, capy: 76, owl: 78 }; // STEP: 걸음 위상 1라디안에 달리는 거리
const MOVE = {
  run(p, t, id) { // 디딘 발은 땅과 같은 속도로 뒤로 밀리고(미끄러지지 않게), 두 발 사이에는 몸이 떠오른다
    const st = STRIDE[id], d = 2 * st * LOOK[id].k / (TAU * STEP), foot = a => {
      const u = ((a / TAU) % 1 + 1) % 1; if (u < d) { const v = u / d; return [st * (1 - 2 * v), 0, v < .15 ? -.2 * (1 - v / .15) : v > .6 ? (v - .6) * 1.3 : 0]; }
      const v = (u - d) / (1 - d) * 4, i = Math.min(3, v | 0), f = v - i, K = q => { const [A, B, C, D] = [q[Math.max(0, i - 1)], q[i], q[i + 1], q[Math.min(4, i + 2)]]; return .5 * (2 * B + (C - A) * f + (2 * A - 5 * B + 4 * C - D) * f * f + (3 * B - A - 3 * C + D) * f * f * f); };
      return [K([-st, -st * 1.08, -st * .2, st * .8, st]), Math.min(0, K([0, -46, -60, -36, 0])), K([.52, 1.3, .85, -.05, -.2])];
    }, A = foot(p), B = foot(p + Math.PI), low = Math.cos(2 * (p - Math.PI * d)), lag = Math.cos(2 * (p - Math.PI * d) - .9), c = Math.cos(p - Math.PI * d);
    return { x: 2, y: -25 + low * 14, rot: .17 - low * .02, sy: 1 - low * .035, sx: 1 + low * .03, skew: -.025 * lag, head: .01 + lag * .03, hy: lag * 6, hx: 8, ear1: -.16 + lag * .16, ear2: -.14 + Math.cos(2 * (p - Math.PI * d) - 1.2) * .11, hat: lag * .04, hatY: -4 + lag * 5, arm: (id === 'rabbit' ? .11 : .08) * c, reach: id === 'capy' ? 1 : 0, nx: -8 - c * 56, ny: 58 - Math.abs(c) * 14, mx: 18 + c * 54, my: 50 - Math.max(0, c) * 34, rib: .45 + lag * .28, fx: A[0], fy: A[1], fr: A[2], bx: B[0], by: B[1], br: B[2] };
  },
  push: (p, t, id) => ({ x: 8, y: -30, rot: .2, sy: 1.08, sx: .95, head: -.12, hy: 6, hx: 6, ear1: -.34, ear2: -.26, hatY: 4, reach: 1, nx: -58, ny: 48, mx: -20, my: 74, rib: -.1, arm: .1, fx: -14, fy: 8, fr: .8, bx: -56, by: 4, br: 1 }), // 박차기
  up: (p, t, id) => ({ x: 2, y: -40, rot: .02, sy: 1.05, sx: .97, head: -.06, hy: 3, hx: 4, ear1: -.26, ear2: -.18, reach: id === 'capy' ? 1 : 0, nx: -34, ny: 66, mx: 52, my: 48, arm: -.1, rib: -.1, fx: 58, fy: -66, fr: .2, bx: -18, by: 8, br: .95 }), // 한쪽 무릎을 끌어올리고 반대 다리는 쭉
  top: (p, t, id) => ({ y: -26, rot: .12, head: .02, hy: -2, ear1: .02, ear2: 0, hatY: -4, reach: 1, nx: -78, ny: 4, mx: 82, my: -2, rib: -.5, wing: .72, flap: -.1, fx: 66, fy: -34, fr: .1, bx: -10, by: -24, br: .6 }), // 팔을 벌리고 웅크리기
  fall: (p, t, id) => ({ y: -40, rot: .03 + wav(t * 14) * .012, sy: 1.04, sx: .98, head: .1, hy: -8, ear1: .3 + wav(t * 16) * .06, ear2: .1 + wav(t * 16 + 1) * .04, hat: .06, hatY: -10, reach: 1, nx: -56 + wav(t * 15) * 5, ny: -76, mx: 62, my: -80 + wav(t * 15 + 1) * 5, rib: -2.3 + wav(t * 15) * .15, wing: .85, flap: .85 + wav(t * 15) * .15, skew: -.03, fx: 56, fy: -56, fr: .25, bx: -8, by: 8, br: .8 }), // 두 팔을 들고 한 발부터 디딜 준비
  land: () => ({ x: 4, y: 26, rot: .3, sy: .93, sx: 1.05, head: .04, hy: 16, hx: 10, ear1: .2, ear2: .06, hatY: 4, reach: 1, nx: -52, ny: 42, mx: 44, my: 52, rib: .3, arm: .1, fx: 58, fy: 0, bx: -62, by: -6, br: .55 }), // 한쪽 무릎으로 받아내기
  kick: (p, t, id) => ({ k: .95, x: 20, y: -4, rot: -.55, sx: .95, head: -.2, hx: 6, hy: 6, ear1: -.3, ear2: -.35, mx: 96, my: -60, al: 130, rib: .4, arm: .2, seg: 84, kn: 1, fx: 104, fy: -40, fr: -.1, bx: 206, by: -30, br: -.7 }), // 앞발을 차 넣으며 주저앉기
  spin: (p, t, id) => ({ y: 16, rot: .3, sy: .93, sx: 1.04, head: .3, hx: 12, hy: 26, ear1: -.4, ear2: -.3, arm: -.05, arm2: -1.2, rib: .5, fx: 52, fy: -48, fr: .3, bx: 2, by: -40, br: .5 }),
  slide: (p, t, id) => { // 야구 슬라이딩: 몸은 뒤로 낮게, 얼굴은 비스듬히 앞을 보고, 한 다리는 쭉 뻗고 한 다리는 무릎을 세워 접는다
    const v = wav(t * 26), w = wav(t * 19 + 1), S = { rabbit: { k: .92, y: -8, rot: -1.12, sx: .86, head: -.5, hx: 4, hy: 10, fx: 112, fy: -4, bx: 296, mx: 124, my: -92, al: 158 }, capy: { k: .84, y: -26, rot: -1.1, sx: .76, head: -.5, hx: 2, hy: 14, fx: 126, fy: -4, bx: 312, mx: 176, my: -74, al: 190 }, owl: { k: .84, y: -20, rot: -1.1, sx: .78, head: -.46, hx: -2, hy: 14, fx: 122, fy: -4, bx: 306, mx: 150, my: -96, al: 165 } }[id];
    return { ...S, x: 24, y: S.y + v * 2, head: S.head + w * .02, ear1: -.5 + v * .08, ear2: -.6 + w * .07, hat: -.1 + v * .03, hatY: 2, arm: .42, my: S.my + v * 6, rib: 1 + v * .2, seg: 104, kn: 1, fr: .1, by: -20 + v * 2, br: -1 };
  },
  glide: (p, t) => ({ y: -10 + wav(t * 7) * 6, rot: .42, head: .1, hx: 8, hy: 6, hat: -.05, rib: .9 + wav(t * 14) * .15, wing: 1, flap: wav(t * 9) * .75, arm2: 0, fx: -52, fy: -34, fr: .9, bx: -88, by: -44, br: 1 }),
  hurt: (p, t, id) => ({ x: -6, y: -8, rot: -.24, head: -.08 + wav(t * 40) * .03, hx: -4, hy: 2, ear1: .2, ear2: .1, hat: -.08, hatY: -6, arm: id === 'capy' ? -1 : -.28, arm2: -2, rib: -.6, fx: 56, fy: -30, fr: -.5, bx: -8, by: -4 }),
  down: (p, t) => ({ y: 0, rot: -.1, head: -.1, hx: 0, hy: 6, ear1: -.1, ear2: -.05, hat: -.18, hatY: -5, arm: .12, arm2: -1.3, rib: -.2, fx: 48, fy: -20, fr: -.4, bx: -4, by: -8, br: -.2 }),
};
const pose = (m, p, t, id) => { const M = MOVE[m](p, t, id), a = M.arm2 ?? .5, L = LOOK[id]; return { ...POSE, nx: L.rest[0], ny: L.rest[1], mx: -Math.sin(a) * 84, my: Math.cos(a) * 84, ...M }; };
function posePuppet(g, x, y) { // 지금 상태 → 자세. 앞 자세에서 이어지도록 섞는다
  const id = R.id, A = R.anim ||= { t: clock, P: null }, t = clock; let m = 'run', q = 26, mood = (t * .31 % 1) > .965 ? 'blink' : '', turn = 0;
  if (R.dying) { m = R.dying < .22 ? 'hurt' : 'down'; q = 12; mood = R.dying < .22 ? 'ouch' : 'dizzy'; const e = Math.min(1, Math.max(0, (R.dying - .1) / .4)); turn = -1.5 * (1 - (1 - e) ** 3); }
  else if (R.gliding) { m = 'glide'; q = 16; } else if (R.inv > 1.3 && R.burn <= 0) { m = 'hurt'; mood = 'ouch'; }
  else if (!R.ground) { if (R.jumps > 1 && R.vy > 40) { m = 'spin'; mood = 'happy'; const e = 1 - Math.min(1, (R.vy - 40) / 820); turn = TAU * e * e * (3 - 2 * e); } else m = R.vy > 800 && R.jumps < 2 ? 'push' : R.vy > 240 ? 'up' : R.vy > -170 ? 'top' : 'fall'; q = m === 'push' ? 40 : m === 'up' ? 22 : 14; }
  else if (R.slide) { A.in ??= t; m = t - A.in < .07 ? 'kick' : 'slide'; q = 30; mood = ''; } else if (R.squash > .05 || t - A.out < .1) { m = 'land'; q = 32; }
  if (A.in != null && !(R.slide && R.ground)) { A.in = null; A.out = t; }
  const T = pose(m, R.cam / STEP, t, id), dt = Math.max(0, t - A.t); A.t = t; if (R.burn > 0 && !mood) mood = 'happy';
  if (!A.P) A.P = T; else { const f = 1 - Math.exp(-dt * (m === A.m && m === 'run' && t - A.at > .16 ? 400 : q)); for (const k of KEYS) A.P[k] += (T[k] - A.P[k]) * f; } if (A.m !== m) { A.m = m; A.at = t; }
  g.save(); g.translate(x, y); if (turn && R.dying) { const L = LOOK[id], e = -turn / 1.5; g.translate(0, (id === 'rabbit' ? 66 : 62) * L.k * e); } if (m === 'slide' || m === 'kick') twist(g, id, t, 1 - (1 - Math.min(1, (t - A.in) / .14)) ** 2); else puppet(g, id, A.P, mood, turn); g.restore();
}

/* ---------- 도트로 굽기 ---------- */
// 완성된 자세 전체를 크게 그린 뒤 배경과 같은 도트로 줄이고, 바깥 윤곽선을 한 줄로 다시 긋는다. 그래서 조각 경계가 남지 않는다.
const PAL = {"rabbit": ["#34180e", "#41424c", "#604537", "#3c4b60", "#a03a33", "#766254", "#957f72", "#b2998b", "#c9b7aa", "#fcccb6", "#e1d6cd", "#f9f0e4", "#fbeee2", "#e4d3c6", "#33496b"], "capy": ["#34180e", "#4b5c51", "#755940", "#71814b", "#9b6e4d", "#aa7b59", "#b69471", "#c7ae93", "#e4b585", "#e1ccb5", "#f8d89e", "#fcedda", "#a97750", "#8d5f40", "#efdfca"], "owl": ["#34180e", "#3b3437", "#323f52", "#795741", "#a87554", "#bf8962", "#bf9476", "#ccb39e", "#f9c599", "#ebcfb6", "#f7eadb", "#fcf4e9", "#ffcb7d", "#e0a95c", "#94643f", "#b98058"]}, LUT = {}, DW = 150, DH = 128, DX = 74, DY = 104, HS = 4, FPS = 24;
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
function drawPuppet(g, x, y) { // 초당 24장으로 끊어 도트 애니메이션답게
  const A = R.anim ||= { t: clock, P: null }, f = Math.floor(clock * FPS); if (!A.cv) A.cv = Object.assign(document.createElement('canvas'), { width: DW, height: DH });
  if (A.f !== f) { A.f = f; bigG.setTransform(1, 0, 0, 1, 0, 0); bigG.clearRect(0, 0, big.width, big.height); const s = HS / PX; bigG.setTransform(s, 0, 0, s, 0, 0); posePuppet(bigG, DX * PX, DY * PX); toDots(R.id, bigG.getImageData(0, 0, big.width, big.height).data, A.cv); }
  g.imageSmoothingEnabled = false; g.drawImage(A.cv, snap(x) - DX * PX, snap(y) - DY * PX, DW * PX, DH * PX);
}
