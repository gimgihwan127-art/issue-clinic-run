// 게임 규칙과 화면. 숫자를 바꾸면 밸런스가 바뀝니다.
const CHARS = {
  rabbit: {
    name: '원콩이', role: '원정 실장', desk: '이번주 이슈 데스크', home: 'city', color: '#2f4a73', hp: 100, speed: 1.1, jumps: 3,
    mult: { flash: 2 },
    line: '속보는 발로 뛰는 거예요!',
    skill: ['발빠른 속보', '기본 속도 +10%, 속보 점수 2배, 3단 점프까지 가능'],
  },
  capy: {
    name: '새약이', role: '한새 약재상', desk: '메인 이슈', home: 'herb', color: '#3c6152', hp: 115, speed: 1, jumps: 2,
    mult: { herb: 2 }, potion: 1.3, regen: 20,
    line: '천천히, 꼭 맞는 걸로 처방해 드릴게요.',
    skill: ['든든한 처방', '최대 기력 +15%, 탕약 회복 1.3배, 약재 점수 2배'],
  },
  owl: {
    name: '기밀이', role: '기환 감별사', desk: '히든 이슈', home: 'night', color: '#6a4427', hp: 100, speed: 1, jumps: 2,
    mult: { scroll: 2 }, glide: true, hidden: 2.5, burn: 1.4,
    line: '다들 잘 때, 진짜 이슈가 보이지.',
    skill: ['야행성 감별', '히든 두루마리 2.5배 출현·점수 2배, 점프를 꾹 누르면 활공, 버닝 시간 +40%'],
  },
};
const PTS = { issue: 50, flash: 300, herb: 300, scroll: 400 };
const LABEL = { flash: '속보', herb: '약재', scroll: '히든 이슈' };
const G = 2700, JUMP = 960, JUMP2 = 860, STAGE_M = 450, M = 40; // M: 1미터 = 40유닛
const BURN_TIME = 6, BURN_SPEED = 1.75, CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;

const $ = id => document.getElementById(id), cv = $('view'), out = cv.getContext('2d'), low = document.createElement('canvas'), lowG = low.getContext('2d');
let g = lowG, DOT = 2; // DOT: 도트 하나가 차지하는 실제 픽셀 수
const IMG = {};
let VW = 960, VH = 540, GY = 430, S = 1;
let mode = 'title', pick = 'rabbit', stagePick = 'yard', R = null, clock = 0, ready = false;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('issuerun.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('issuerun.' + k, JSON.stringify(v)); } catch {} } };
if (CHARS[store.get('char')]) pick = store.get('char');
if (STAGES[store.get('stage')]) stagePick = store.get('stage');

function resize() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w * d); cv.height = Math.round(h * d);
  let s = Math.min(w / 620, h / 480); if (w / s > 1150) s = w / 1150;
  DOT = Math.max(1, Math.round(s * d * PX)); S = DOT / PX; low.width = Math.ceil(cv.width / DOT); low.height = Math.ceil(cv.height / DOT); VW = low.width * PX; VH = low.height * PX; setGround();
}
function setGround() { GY = snap(VH > 640 ? VH * .62 : VH - 118); }

/* ---------- 한 판 ---------- */
function newRun() {
  const c = CHARS[pick];
  R = {
    c, id: pick, start: stagePick, stage: stagePick, prev: null, fade: 0, cam: 0, t: 0, u: 390 * c.speed, speed: 390 * c.speed, px: Math.max(110, VW * .2),
    y: 0, vy: 0, jumps: 0, ground: true, slide: false, hold: false, glideT: 0, hp: c.hp, inv: 0, grace: 0, shield: false, magnet: 0,
    gauge: 0, burn: 0, burnMax: 1, letters: '', score: 0, issues: 0, burns: 0, smash: 0, stages: 1, nextX: VW + 260, obs: [], items: [], pits: [], plats: [], fx: [], pops: [],
    lastPotion: 0, lastPower: 0, lastLetter: 0, regenT: 0, dying: 0, shake: 0, squash: 0, lastPat: ''
  };
}
const meters = () => Math.floor(R.cam / M);
const stageAt = x => ORDER[(ORDER.indexOf(R.start) + Math.floor(x / M / STAGE_M)) % ORDER.length];

function special(x, y) { // 특별 아이템 자리: 무엇이 나올지 고른다
  if (R.tut) return; // 연습에서는 정해 둔 아이템만
  const t = R.t, need = '기새원'[R.letters.length], st = STAGES[stageAt(x)].mix;
  let k;
  if (t - R.lastPotion > 13) { k = 'potion'; R.lastPotion = t; }
  else if (t - R.lastPower > 17) { k = Math.random() < .55 ? 'magnet' : 'shield'; R.lastPower = t; }
  else if (t - R.lastLetter > 8 && need && !R.items.some(i => i.k === need) && !R.burn) { k = need; R.lastLetter = t; }
  else {
    const w = { flash: st.flash, herb: st.herb, scroll: st.scroll * (R.c.hidden || 1) }; let r = Math.random() * Object.values(w).reduce((a, b) => a + b);
    for (k in w) if ((r -= w[k]) < 0) break;
  }
  R.items.push({ k, x, y });
}
const issue = (x, y) => R.items.push({ k: 'issue', x, y });
function ob(k, x, y = 0) { R.obs.push({ k, x, y, st: stageAt(x) }); }
function arc(x, u, H, T, n) { for (let i = 0; i <= n; i++) { const q = i / n, y = 34 + H * 4 * q * (1 - q), ix = x + (q - .5) * T * u; i * 2 === n && Math.random() < .75 ? special(ix, y + 6) : issue(ix, y); } }
function row(x, u, T, y = 34) { const n = Math.round(T / .115); for (let i = 0; i < n; i++) issue(x + i * T / n * u, y); }

const PATTERNS = { // 길이는 초 단위 → 속도가 올라가도 반응 시간이 유지된다
  flat(x, u) { row(x, u, .8); special(x + .95 * u, 60); return 1.1; },
  low(x, u) { ob('low', x + .4 * u); arc(x + .4 * u, u, 150, .62, 6); return .95; },
  tall(x, u) { ob('tall', x + .55 * u); arc(x + .55 * u, u, 240, .95, 8); return 1.25; },
  hang(x, u) { ob('hang', x + .3 * u); ob('hang', x + .3 * u + 150); row(x, u, .6 + 150 / u, 30); return .9 + 150 / u; },
  pit(x, u) { const w = .42 * u; R.pits.push({ x: x + .2 * u, w }); arc(x + .2 * u + w / 2, u, 150, .62, 6); return 1; },
  twice(x, u) { ob('low', x + .35 * u); arc(x + .35 * u, u, 140, .55, 4); ob('low', x + 1.2 * u); arc(x + 1.2 * u, u, 140, .55, 4); return 1.7; },
  duckHop(x, u) { ob('hang', x + .25 * u); row(x, u, .5, 30); ob('low', x + 1.1 * u); arc(x + 1.1 * u, u, 150, .6, 6); return 1.6; },
  hopDuck(x, u) { ob('low', x + .35 * u); arc(x + .35 * u, u, 150, .6, 6); ob('hang', x + 1.2 * u); row(x + u, u, .5, 30); return 1.7; },
  bridge(x, u) { // 구덩이 위 발판
    const w = 1.75 * u; R.pits.push({ x: x + .3 * u, w });
    for (const [a, h] of [[.48, 60], [1.2, 105]]) { R.plats.push({ x: x + (.0 + a) * u, w: .48 * u, y: h, st: stageAt(x) }); for (let i = 0; i < 4; i++) issue(x + (a + .06 + i * .11) * u, h + 34); }
    special(x + 2.2 * u, 110); return 2.55;
  },
  roof(x, u) { // 위쪽 길: 아이템 많고 아래는 장애물
    R.plats.push({ x: x + .3 * u, w: 1.2 * u, y: 118, st: stageAt(x) }); for (let i = 0; i < 9; i++) i === 5 ? special(x + (.4 + i * .12) * u, 158) : issue(x + (.4 + i * .12) * u, 152);
    ob('low', x + .95 * u); row(x + 1.6 * u, u, .4); return 2.1;
  },
  rumorHi(x, u) { ob('rumor', x + .9 * u, 98); row(x + .2 * u, u, .7, 30); return 1.3; },
  rumorLo(x, u) { ob('rumor', x + .9 * u, 34); arc(x + .6 * u, u, 150, .62, 6); return 1.3; },
};
function spawn() {
  if (R.tut) return;
  const far = R.cam + VW + 300;
  while (R.nextX < far) {
    const u = R.u, m = R.nextX / M, pool = ['flat', 'low', 'low', 'hang', 'pit'];
    if (m > 90) pool.push('tall', 'roof', 'twice'); if (m > 220) pool.push('duckHop', 'hopDuck', 'bridge', 'rumorLo'); if (m > 420) pool.push('rumorHi', 'rumorLo', 'tall', 'bridge', 'duckHop');
    let p; do p = pool[Math.random() * pool.length | 0]; while (p === R.lastPat); R.lastPat = p;
    R.nextX += PATTERNS[p](R.nextX, u) * u + u * Math.max(.16, .42 - m / 5000);
  }
}

const mult = () => (R.burn > 0 ? 2 : 1);
function pop(s, x, y, col = '#fff', size = 24) { if (R.pops.length < 14) R.pops.push({ s, x, y, col, size, t: 0 }); }
function dust(x, y, n, col, v = 160) { if (R.fx.length < 90) for (let i = 0; i < n; i++) R.fx.push({ x, y, vx: (Math.random() - .5) * v * 2, vy: Math.random() * v * 1.5, r: 4 + Math.random() * 6, t: 0, col }); }
function gain(n) { if (R.burn <= 0 && !R.tut) { R.gauge = Math.min(100, R.gauge + n); if (R.gauge >= 100) startBurn(); } }
function startBurn() { R.burnMax = R.burn = BURN_TIME * (R.c.burn || 1); R.gauge = 100; R.burns++; R.slide = false; banner('이슈 버닝!', '무적 질주 · 점수 2배'); sfx('burn'); }
function take(it) {
  const k = it.k, x = it.x, y = it.y;
  if (PTS[k]) {
    const homeB = R.stage === R.c.home ? 1.2 : 1, p = Math.round(PTS[k] * (R.c.mult[k] || 1) * homeB * mult());
    R.score += p; R.issues++;
    if (k === 'issue') { gain(1.1); sfx('coin'); } else { gain(4); sfx('gem'); pop(`${LABEL[k]} +${p}`, x, y + 30, { flash: '#ffd0c4', herb: '#ffeaa8', scroll: '#e3ccff' }[k]); }
  } else if (k === 'potion') { const h = Math.round(24 * (R.c.potion || 1)); R.hp = Math.min(R.c.hp, R.hp + h); pop(`기력 +${h}`, x, y + 30, '#c9f7c0', 28); sfx('heal'); }
  else if (k === 'magnet') { R.magnet = 8; pop('이슈 자석!', x, y + 30, '#bfe0ff', 28); sfx('power'); }
  else if (k === 'shield') { R.shield = true; pop('액막이 부적!', x, y + 30, '#ffe06a', 28); sfx('power'); }
  else { if (k === '기새원'[R.letters.length]) R.letters += k; sfx('power'); pop(k + '!', x, y + 30, '#fff', 40); if (R.letters === '기새원') { R.letters = ''; R.score += 3000; pop('기새원 완성 +3000', x, y + 80, '#ffe06a', 34); if (R.burn > 0) R.burn = R.burnMax; else startBurn(); } }
  dust(x, y, k === 'issue' ? 2 : 6, '#fff3cf', 90);
}
function hurt(n, why) {
  if (R.inv > 0 || R.burn > 0 || R.grace > 0) return;
  if (R.tut) { R.tut.fail = true; n = 0; }
  if (R.shield) { R.shield = false; R.inv = 1.4; pop('부적이 막았다!', R.cam + R.px, R.y + 150, '#ffe06a', 28); sfx('smash'); return; }
  R.hp -= n; R.inv = 1.7; R.shake = .3; pop(n ? `${why} −${n}` : '콩!', R.cam + R.px, R.y + 150, '#ffb3a6', 28); sfx('hit');
}
function jump() {
  if (mode !== 'run' || R.dying) return;
  if (R.jumps >= R.c.jumps) return;
  if (R.tut?.i === 1 && R.jumps === 1 && R.vy > 430) return; // 2단 점프 연습: 너무 이른 두 번째 입력은 기다린다
  R.vy = R.jumps ? JUMP2 : JUMP; R.jumps++; R.ground = false; R.slide = false; R.glideT = 1.1; R.squash = -.16; dust(R.cam + R.px, R.y, 4, '#fff3cf', 80); sfx(R.jumps > 1 ? 'jump2' : 'jump');
}
const BOX = { low: [28, 0, 54], tall: [31, 0, 172], hang: [40, 86, 9999] };

function step(dt) {
  if (R.tut && lesson()) { clock += dt; return; } // 연습 중에는 알맞은 동작을 할 때까지 멈춰 기다린다
  const c = R.c; R.t += dt; clock += dt;
  if (R.dying) { R.dying += dt; R.speed *= Math.pow(.04, dt); }
  else {
    const base = Math.min(700, 390 + meters() * .105) * c.speed; R.u = base;
    R.speed += (base * (R.burn > 0 ? BURN_SPEED : 1) - R.speed) * Math.min(1, dt * 5);
    if (!R.tut) R.hp -= (1.7 + Math.min(6, R.t / 55)) * dt * (R.burn > 0 ? .3 : 1);
    if (c.regen && (R.regenT += dt) > c.regen) { R.regenT = 0; if (R.hp < c.hp) { R.hp = Math.min(c.hp, R.hp + 5); pop('자가 처방 +5', R.cam + R.px, R.y + 150, '#c9f7c0'); } }
  }
  const m0 = meters(), old = R.cam; R.cam += R.speed * dt; R.score += (R.cam - old) / M * 10 * mult();
  const st = stageAt(R.cam + R.px);
  if (st !== R.stage) { R.prev = R.stage; R.stage = st; R.fade = 1; R.stages++; R.score += 2000; R.hp = Math.min(c.hp, R.hp + 10); banner(STAGES[st].name, `스테이지 ${R.stages} · 보너스 +2000`); sfx('stage'); }
  if (R.fade > 0) R.fade -= dt / 1.2;
  for (const k of ['inv', 'grace', 'magnet', 'shake']) R[k] = Math.max(0, R[k] - dt);
  if (R.burn > 0) { R.burn -= dt; R.gauge = Math.max(0, R.burn / R.burnMax * 100); if (R.burn <= 0) { R.burn = 0; R.gauge = 0; R.grace = 1.5; } }

  // 플레이어
  const X = R.cam + R.px, safe = R.burn > 0 || R.grace > 0, wasY = R.y;
  R.vy -= G * dt; if (c.glide && R.hold && R.vy < -150 && R.glideT > 0) { R.vy = -150; R.glideT -= dt; R.gliding = true; } else R.gliding = false;
  R.y += R.vy * dt;
  let floor = R.pits.some(p => X > p.x + 14 && X < p.x + p.w - 14) && !safe && !R.dying ? -999 : 0;
  if (floor === 0 && wasY < -30) floor = -999;
  for (const p of R.plats) if (X > p.x - 22 && X < p.x + p.w + 22 && wasY >= p.y - 3 && R.vy <= 0) floor = Math.max(floor, p.y);
  if (R.y <= floor && R.vy <= 0) { if (!R.ground) { R.squash = .2; dust(X, floor, 4, '#fff3cf', 70); } R.y = floor; R.vy = 0; R.ground = true; R.jumps = 0; } else if (R.y > floor) { if (R.ground && R.vy < -80) { R.ground = false; R.jumps = Math.max(1, R.jumps); } }
  if (R.y < -190) { const n = R.tut ? 0 : 22; if (R.tut) R.tut.fail = true; if (R.shield) { R.shield = false; pop('부적이 구했다!', X, 190, '#ffe06a', 28); } else { R.hp -= n; pop(n ? `구덩이 −${n}` : '풍덩!', X, 190, '#ffb3a6', 28); } R.y = 0; R.vy = 1080; R.jumps = 1; R.ground = false; R.inv = 1.8; R.grace = 1.3; R.shake = .25; sfx('hit'); }
  R.squash *= Math.pow(.002, dt);
  const sliding = R.slide && R.ground && !R.dying, ph = sliding ? 60 : 104, pw = 25;

  // 장애물
  for (const o of R.obs) {
    if (o.k === 'rumor') o.x -= 130 * dt;
    if (o.dead) { o.dead += dt; continue; }
    if (o.hit || R.dying) continue;
    let bw, y0, y1; if (o.k === 'rumor') { bw = 28; y0 = o.y - 20; y1 = o.y + 20; } else [bw, y0, y1] = BOX[o.k];
    if (Math.abs(o.x - X) < bw + pw && R.y < y1 && R.y + ph > y0) {
      if (R.burn > 0) { o.dead = .001; R.smash++; const p = 300 * mult(); R.score += p; pop(`격파 +${p}`, o.x, 150, '#ffe06a'); dust(o.x, 60, 10, '#ffb45a', 260); sfx('smash'); }
      else if (R.inv <= 0 && R.grace <= 0) { o.hit = true; hurt(20, o.k === 'rumor' ? '루머' : '충돌'); }
    }
  }
  // 아이템
  const pull = R.burn > 0 ? 330 : R.magnet > 0 ? 260 : 0, cy = R.y + ph / 2;
  for (const i of R.items) {
    const dx = X - i.x, dy = cy - i.y, d = Math.hypot(dx, dy);
    if (R.dying) continue;
    if (pull && d < pull) { const v = (R.speed + 500) * dt / (d || 1); i.x += dx * Math.min(1, v); i.y += dy * Math.min(1, v); }
    if (Math.abs(dx) < pw + 24 && i.y > R.y - 18 && i.y < R.y + ph + 22) { i.got = true; take(i); }
  }
  const cut = R.cam - 260;
  R.items = R.items.filter(i => !i.got && i.x > cut); R.obs = R.obs.filter(o => o.x > cut && !(o.dead > .6));
  R.pits = R.pits.filter(p => p.x + p.w > cut); R.plats = R.plats.filter(p => p.x + p.w > cut);
  for (const f of R.fx) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vy -= 500 * dt; } R.fx = R.fx.filter(f => f.t < .55);
  for (const p of R.pops) { p.t += dt; p.y += 70 * dt; p.x += R.speed * dt * .92; } R.pops = R.pops.filter(p => p.t < .95);
  spawn();
  if (R.hp <= 0 && !R.dying) { R.hp = 0; R.dying = .001; R.burn = 0; R.slide = false; sfx('over'); }
  if (R.dying > 1.5) finish();
}

/* ---------- 그리기 ---------- */
function drawHero(x, y) { if (R.inv > 0 && R.inv < 1.25 && R.burn <= 0 && Math.floor(R.inv * 12) % 2) g.globalAlpha = .45; drawPuppet(g, x, y); g.globalAlpha = 1; }
function heroProps(x, y) { // 캐릭터 둘레의 도트 효과
  if (R.slide && R.ground && !R.dying) { // 슬라이딩: 뒤로 흐르는 속도선과 앞발에서 튀는 흙먼지
    for (const i of [0, 1, 2, 3]) box(g, '#ffffffcc', snap(x - 84 - (clock * 260 + i * 37) % 90), snap(y - 18 - i * 21), 26 + i % 2 * 22, 4);
    for (const i of [0, 1, 2, 3, 4]) { const u = (clock * 3.2 + i * .2) % 1, w = snap(6 + Math.sin(u * Math.PI) * 14); box(g, i % 2 ? '#fff6e0dd' : '#e6cfa8dd', snap(x + 88 - u * 170), snap(y - 4 - Math.sin(u * 2.4) * (14 + i * 5) - w / 2), w, w); }
  }
  if (R.gliding) for (const i of [0, 1, 2]) box(g, '#ffffff', snap(x - 96 - (clock * 90 + i * 30) % 60), snap(y - 40 - i * 30), 32, 4);
  if (R.shield) { put(g, MISC.ring, x, y - 72); put(g, ITEMS.shield, x + 66, y - 146 + Math.sin(clock * 5) * 4); }
  if (R.magnet > 0 && (R.magnet > 2 || Math.floor(R.magnet * 6) % 2)) put(g, ITEMS.magnet, x - 70, y - 146 + Math.sin(clock * 5 + 1) * 4);
}
function plat(p) { // 떠 있는 발판
  const x = snap(p.x - R.cam), y = snap(GY - p.y), w = snap(p.w), n = p.st === 'night', h = p.st === 'herb', c = n ? ['#7f9ae8', '#3f55a8', '#22306e'] : h ? ['#a8d65c', '#a87848', '#6e4630'] : ['#fff1ea', '#c97a50', '#7a3f38'];
  box(g, INK, x - 2, y - 2, w + 4, 28); box(g, c[1], x, y, w, 24); box(g, c[0], x, y, w, 8); box(g, c[2], x, y + 18, w, 6); for (let i = 14; i < w; i += 34) { box(g, c[2], x + i, y + 8, 2, 10); box(g, c[2], x + i + 16, y + 13, 8, 2); }
}
function drawWorld() { // 저해상도 캔버스(g)에 한 장면
  const cam = R.cam;
  drawStage(g, R.stage, cam, VW, GY, VH, clock);
  if (R.fade > 0 && R.prev) { g.globalAlpha = Math.max(0, R.fade); drawStage(g, R.prev, cam, VW, GY, VH, clock); g.globalAlpha = 1; }
  if (R.burn > 0) { g.globalAlpha = .22; box(g, '#ff6a1e', 0, 0, VW, GY); g.globalAlpha = 1; for (let i = 0; i < 16; i++) { const w = 90 + i * 37 % 180; box(g, i % 3 ? '#ffe9b8' : '#ffffff', snap(VW + 200 - ((cam * 1.6 + i * 271) % (VW + 500))), snap(GY - 30 - (i * 97 % 400)), snap(w), 2 + i % 2 * 2); } }
  let x = -20; const ps = R.pits.filter(p => p.x - cam < VW + 20).sort((a, b) => a.x - b.x);
  for (const p of [...ps, { x: cam + VW + 20, w: 0 }]) {
    const a = p.x - cam; if (a > x) drawGround(g, R.stage, cam, x, a, GY);
    if (p.w) { const l = snap(a), w = snap(p.w), [c] = STAGES[R.stage].water; box(g, INK, l, GY, w, 80); box(g, c, l + 6, GY + 34, w - 12, 46); box(g, '#ffffff66', l + 6, GY + 34, w - 12, 2); for (let i = 0; i < w - 40; i += 46) box(g, '#ffffff55', l + 16 + snap(i + Math.sin(clock * 3 + i) * 6), GY + 44 + i % 3 * 10, 18, 2); for (const [q, d] of [[l, 1], [l + w, -1]]) for (let i = 0; i < 5; i++) box(g, i % 2 ? '#6e4a58' : '#8a6070', q + (d < 0 ? -6 - i % 3 * 4 : 0), GY + i * 8, 6 + i % 3 * 4, 8); if (R.burn > 0 || R.grace > 0) { box(g, '#ffd84a', l, GY - 2, w, 8); box(g, '#ffffff', l, GY - 2, w, 2); } }
    x = a + p.w;
  }
  R.plats.forEach(plat);
  for (const o of R.obs) {
    const ox = o.x - cam; if (ox > VW + 120) continue; const p = o.k === 'rumor' ? RUMOR[clock * 6 & 1] : OBS[o.st][o.k], y = o.k === 'rumor' ? GY - o.y + Math.sin(clock * 6 + o.y) * 4 : GY;
    if (o.dead) { g.save(); g.translate(ox + o.dead * 700, y - o.dead * 520); g.rotate(o.dead * 9); g.globalAlpha = Math.max(0, 1 - o.dead * 1.8); g.drawImage(p.c, -p.ox, -p.oy, p.w, p.h); g.restore(); g.globalAlpha = 1; continue; }
    if (o.hit) g.globalAlpha = .5; if (o.k === 'low' || o.k === 'tall') { const a = g.globalAlpha; g.globalAlpha = a * .4; put(g, MISC.shadow, ox + 4, GY + 6); g.globalAlpha = a; } put(g, p, ox, o.k === 'hang' ? y - 16 : y); g.globalAlpha = 1;
  }
  for (const i of R.items) { const ix = i.x - cam; if (ix < VW + 40) put(g, ITEMS[i.k], ix, GY - i.y + Math.sin(clock * 5 + i.x * .02) * 4); }
  const hy = GY - R.y; if (R.y > -5) { g.globalAlpha = Math.max(.15, .5 - R.y / 700); put(g, MISC.shadow, R.px, GY + 8); g.globalAlpha = 1; }
  if (R.burn > 0) put(g, FLAME[Math.floor(clock * 14) % 4], R.px, hy + 8);
  heroProps(R.px, hy + 10); drawHero(R.px, hy + 8);
  for (const f of R.fx) { const z = Math.max(2, snap(f.r * (1 - f.t))); box(g, f.col, snap(f.x - cam), snap(GY - f.y), z, z); }
  drawWater(g, g.canvas, R.stage, VW, GY, VH, clock);
  for (const p of R.pops) { if (p.t > .75 && Math.floor(p.t * 24) % 2) continue; text(g, p.s, Math.max(110, Math.min(VW - 110, p.x - cam)), GY - p.y, p.col, { font: p.size > 32 ? 'bold 48px "Galmuri11",monospace' : B12, out: INK }); }
}
function draw() {
  if (mode === 'title' || mode === 'select' || !R) { if (TITLE.c) { out.setTransform(1, 0, 0, 1, 0, 0); drawTitle(out, cv.width, cv.height, clock, pick); } return; }
  g = lowG; g.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0); g.imageSmoothingEnabled = false; g.globalAlpha = 1; drawWorld();
  const q = R.shake > 0 && !CALM ? R.shake * 3 : 0, r = () => Math.round((Math.random() - .5) * 6 * q) * DOT, sx = r(), sy = r(); out.setTransform(1, 0, 0, 1, 0, 0); out.imageSmoothingEnabled = false; out.drawImage(low, sx, sy, low.width * DOT, low.height * DOT);
}

/* ---------- 화면 표시 ---------- */
const nf = new Intl.NumberFormat('ko-KR'), num = n => nf.format(Math.floor(n));
const last = {}; function set(id, prop, v) { const k = id + prop; if (last[k] !== v) { last[k] = v; if (prop === 'text') $(id).textContent = v; else $(id).style.setProperty(prop, v); } }
function hud() {
  set('score', 'text', num(R.score)); set('dist', 'text', num(meters()) + 'm');
  set('hp', '--v', (R.hp / R.c.hp * 100).toFixed(1) + '%'); set('burn', '--v', R.gauge.toFixed(1) + '%');
  document.body.classList.toggle('burning', R.burn > 0); $('hp').classList.toggle('low', R.hp < R.c.hp * .28);
  [...$('letters').children].forEach((e, i) => e.classList.toggle('on', i < R.letters.length));
}
let bt; function banner(a, b) { $('banner').innerHTML = ''; const h = document.createElement('b'), s = document.createElement('span'); h.textContent = a; s.textContent = b; $('banner').append(h, s); $('banner').classList.remove('show'); void $('banner').offsetWidth; $('banner').classList.add('show'); clearTimeout(bt); bt = setTimeout(() => $('banner').classList.remove('show'), 1900); }
function go(m) { mode = m; document.body.dataset.mode = m; document.body.classList.remove('burning'); $('coach').hidden = true; if (m === 'title' || m === 'select') { R = null; if (ready) draw(); } }

function renderPick() {
  $('cast').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === pick));
  const c = CHARS[pick]; $('cname').textContent = c.name; $('crole').textContent = `${c.desk} · ${c.role}`; $('cline').textContent = `“${c.line}”`;
  $('sname').textContent = c.skill[0]; $('sdesc').textContent = c.skill[1]; $('shome').textContent = `${STAGES[c.home].name}에서 아이템 점수 +20%`;
  $('stages').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === stagePick)); $('snote').textContent = STAGES[stagePick].note;
}
$('cast').innerHTML = Object.entries(CHARS).map(([k, c]) => `<button id="pick-${k}" class="card" data-c="${k}"><img src="img/${k}-front.webp" alt=""><span>${c.name}</span></button>`).join('');
$('stages').innerHTML = ORDER.map(k => `<button id="stage-${k}" data-s="${k}"><canvas width="150" height="76"></canvas><span>${STAGES[k].name}</span></button>`).join('');
$('cast').onclick = e => { const b = e.target.closest('button'); if (b) { pick = b.dataset.c; store.set('char', pick); sfx('coin'); renderPick(); } };
$('stages').onclick = e => { const b = e.target.closest('button'); if (b) { stagePick = b.dataset.s; store.set('stage', stagePick); sfx('coin'); renderPick(); } };

function start(practice) {
  if (!ready) return; const tut = practice === true || !store.get('taught'); document.querySelectorAll('dialog[open]').forEach(d => d.close()); buildStage(stagePick); newRun(); mode = 'run'; go('run');
  if (tut) beginLessons(); else banner(STAGES[R.stage].name, '달려!'); hud(); music(true); document.activeElement?.blur();
}
function pause(on = true) { if (on && mode === 'run') { mode = 'pause'; release(); $('pause').showModal(); music(false); } else if (!on && mode === 'pause') { mode = 'run'; if ($('pause').open) $('pause').close(); music(true); } }
const RX = [[0, '이슈 결핍', '새 소식이 많이 부족해요. 하루 한 판, 이슈를 꾸준히 복용하세요.'], [15000, '이슈 회복기', '감이 돌아오고 있어요. 약재와 속보를 함께 챙겨 드세요.'], [40000, '이슈 순환 양호', '소식이 온몸에 잘 돌고 있어요. 버닝을 한 번 더 노려 보세요.'], [90000, '이슈 체질', '타고난 체질이에요. 주변에도 이슈를 나눠 처방해 주세요.'], [180000, '이슈 명의', '더 처방할 것이 없습니다. 이제 처방을 내리실 차례예요.']];
let lastRun = null;
function finish() {
  music(false); lastRun = { c: R.id, s: Math.floor(R.score), d: meters(), i: R.issues, m: R.start };
  go('over'); const r = RX.filter(x => lastRun.s >= x[0]).pop(), best = store.get('best', 0); if (lastRun.s > best) store.set('best', lastRun.s);
  $('rx-face').src = `img/${R.id}-face.webp`; $('rx-score').textContent = num(lastRun.s); $('rx-best').textContent = lastRun.s > best ? '내 최고 기록!' : `내 최고 ${num(best)}`;
  $('rx-name').textContent = r[1]; $('rx-text').textContent = r[2];
  $('rx-stats').innerHTML = [['거리', num(lastRun.d) + 'm'], ['모은 이슈', num(lastRun.i) + '개'], ['버닝', R.burns + '회'], ['가짜뉴스 격파', R.smash + '개']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('nick').value = store.get('nick', ''); $('save').disabled = false; $('save').textContent = '랭킹 등록'; $('save-msg').textContent = ''; $('over').showModal();
}

/* ---------- 조작 ---------- */
function release() { if (R) { R.slide = false; R.hold = false; } }
addEventListener('keydown', e => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (mode === 'run') { e.preventDefault(); pause(); } return; }
  if (mode !== 'run') return;
  if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); if (!e.repeat) { R.hold = true; jump(); } }
  if (['ArrowDown', 'KeyS', 'ShiftLeft'].includes(e.code)) { e.preventDefault(); if (!e.repeat) { R.slide = true; sfx('slide'); } }
});
addEventListener('keyup', e => { if (!R) return; if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) R.hold = false; if (['ArrowDown', 'KeyS', 'ShiftLeft'].includes(e.code)) R.slide = false; });
const touches = {};
$('play').addEventListener('pointerdown', e => { if (mode !== 'run' || e.target.closest('button')) return; e.preventDefault(); const s = e.clientX > innerWidth / 2; touches[e.pointerId] = s; if (s) { R.slide = true; sfx('slide'); } else { R.hold = true; jump(); } $(s ? 'b-slide' : 'b-jump').classList.add('on'); });
const up = e => { if (!(e.pointerId in touches)) return; const s = touches[e.pointerId]; delete touches[e.pointerId]; if (R) R[s ? 'slide' : 'hold'] = false; $(s ? 'b-slide' : 'b-jump').classList.remove('on'); };
addEventListener('pointerup', up); addEventListener('pointercancel', up); $('play').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => pause()); document.addEventListener('visibilitychange', () => document.hidden && pause());
$('b-start').onclick = () => start(); $('b-pause').onclick = () => pause(); $('b-resume').onclick = () => pause(false); $('pause').addEventListener('cancel', e => { e.preventDefault(); pause(false); });
$('b-quit').onclick = () => { $('pause').close(); music(false); go('title'); }; $('b-again').onclick = () => { $('over').close(); start(); };
$('b-change').onclick = () => { $('over').close(); go('select'); renderPick(); }; $('over').addEventListener('cancel', e => e.preventDefault());
document.querySelectorAll('[data-rank]').forEach(b => b.onclick = () => openBoard());
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());

/* 타이틀 메뉴: 방향키로 고르고 Enter */
const menu = [...$('menu').children]; const light = b => menu.forEach(x => x.classList.toggle('on', x === b)); menu.forEach(b => { b.onpointerenter = b.onfocus = () => light(b); });
$('m-play').onclick = () => { go('select'); renderPick(); sfx('gem'); }; $('m-try').onclick = () => start(true); $('b-back').onclick = () => go('title');
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return;
  if (mode === 'select' && e.code === 'Escape') { go('title'); return; }
  if (mode !== 'title') return; const i = menu.findIndex(b => b.classList.contains('on'));
  if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { e.preventDefault(); menu[(i + (e.code === 'ArrowDown' ? 1 : menu.length - 1)) % menu.length].focus(); sfx('coin'); } else if (e.code === 'Enter' && !menu.includes(document.activeElement) && document.activeElement === document.body) { e.preventDefault(); menu[i].click(); }
});

/* ---------- 소리 ---------- */
let AC, muted = store.get('mute', false), beat = 0, nextT = 0, tune;
function tone(f, d, type = 'triangle', v = .12, to, at = 0) { const t = Math.max(AC.currentTime, at), o = AC.createOscillator(), a = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(a).connect(AC.destination); o.start(t); o.stop(t + d + .02); }
let lastCoin = 0, coinN = 0;
function sfx(k) {
  if (muted) return; try { AC ||= new AudioContext(); if (AC.state === 'suspended') AC.resume(); } catch { return; }
  const n = AC.currentTime;
  if (k === 'coin') { if (n - lastCoin < .04) return; coinN = n - lastCoin < .35 ? Math.min(coinN + 1, 9) : 0; lastCoin = n; tone(780 * Math.pow(1.06, coinN), .09, 'triangle', .07); }
  else if (k === 'jump') tone(330, .16, 'sine', .16, 660); else if (k === 'jump2') tone(440, .18, 'sine', .16, 990); else if (k === 'slide') tone(300, .16, 'sawtooth', .04, 120);
  else if (k === 'gem') { tone(990, .1, 'triangle', .12); tone(1480, .16, 'triangle', .1, 0, n + .07); } else if (k === 'heal') [523, 659, 784].forEach((f, i) => tone(f, .2, 'sine', .13, 0, n + i * .07));
  else if (k === 'power') [587, 880, 1175].forEach((f, i) => tone(f, .14, 'triangle', .13, 0, n + i * .06)); else if (k === 'hit') { tone(200, .28, 'sawtooth', .14, 60); } else if (k === 'smash') tone(170, .14, 'square', .07, 50);
  else if (k === 'burn') [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, .24, 'sawtooth', .07, 0, n + i * .07)); else if (k === 'stage') [523, 587, 784, 880].forEach((f, i) => tone(f, .22, 'triangle', .13, 0, n + i * .1)); else if (k === 'over') [523, 440, 349, 262].forEach((f, i) => tone(f, .34, 'triangle', .14, 0, n + i * .17));
}
const PEN = [0, 2, 4, 7, 9, 12, 14, 16], MEL = { yard: '4.5.7.5.4.2.0.2.4.4.5.4.2...0.', herb: '0.2.4.2.5.4.2.0.7.5.4.5.2.4.0.', city: '7.75.4.57.4.2.4.75.4.2.0.2.4.0.', night: '4...2.0.5...4.2.0.2.4...2...0.' }, ROOT = { yard: 262, herb: 294, city: 330, night: 220 };
function music(on) { clearInterval(tune); if (!on || muted) return; try { AC ||= new AudioContext(); AC.resume(); } catch { return; } nextT = AC.currentTime + .1;
  tune = setInterval(() => { if (mode !== 'run') return; const q = R.burn > 0 ? .105 : .15; if (nextT < AC.currentTime - .3) nextT = AC.currentTime; while (nextT < AC.currentTime + .25) { const s = R.stage, m = MEL[s], c = m[beat % m.length], f = ROOT[s]; if (c && c !== '.') tone(f * 2 ** (PEN[+c] / 12) * (R.burn > 0 ? 2 : 1), .26, 'triangle', .055, 0, nextT); if (beat % 4 === 0) tone(f / 2 * (beat % 16 < 8 ? 1 : .75), .24, 'sine', .11, 0, nextT); if (beat % 4 === 2) tone(1800, .03, 'square', .012, 0, nextT); beat++; nextT += q; } }, 60); }
function showMute() { document.querySelectorAll('[data-mute]').forEach(b => b.textContent = muted ? '소리 켜기' : '소리 끄기'); }
document.querySelectorAll('[data-mute]').forEach(b => b.onclick = () => { muted = !muted; store.set('mute', muted); if (muted) clearInterval(tune); showMute(); }); showMute();

/* ---------- 시작 ---------- */
let prevT = 0, still = 0;
function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(.04, (t - prevT) / 1000 || 0); prevT = t; if (!ready) return;
  if (mode === 'title' || mode === 'select') { if (document.querySelector('dialog[open]')) return; clock += dt; if (!CALM || still++ < 3) draw(); }
  else if (mode === 'run') { step(dt / 2); if (mode === 'run') step(dt / 2); if (R) { draw(); if (mode === 'run') hud(); } }
}
function thumb(c, k) { const t = c.getContext('2d'); t.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0); t.imageSmoothingEnabled = false; const s = STAGES[k].thumb[0] * 2; t.translate(0, -90); drawStage(t, k, s, 300, 216, 300, 1); drawGround(t, k, s, 0, 300, 216); t.setTransform(1, 0, 0, 1, 0, 0); }
(async () => {
  renderPick(); resize(); addEventListener('resize', () => { resize(); still = 0; if (ready && mode !== 'run') draw(); });
  const load = (k, f) => new Promise(ok => { const i = new Image(); i.onload = i.onerror = ok; i.src = 'img/' + f; IMG[k] = i; }), imgs = Object.keys(CHARS).flatMap(k => [load(k + '-front', k + '-front.webp'), load('rig-' + k, 'rig-' + k + '.webp'), load(k + '-slide', k + '-slide.webp'), load(k + '-jump', k + '-jump.webp')]);
  await Promise.race([Promise.all([document.fonts.load('24px Galmuri11', '가'), document.fonts.load('bold 24px Galmuri11', '가'), document.fonts.load('30px Jua', '이슈한의원오늘의처방')]).catch(() => {}), new Promise(r => setTimeout(r, 6000))]);
  await Promise.all(imgs); paintTitle(); buildCommon(); ready = true; draw(); document.body.classList.add('ready');
  for (const k of ORDER) { await new Promise(r => setTimeout(r, 40)); buildStage(k); thumb($('stage-' + k).firstChild, k); }
  document.body.classList.add('built');
})();

