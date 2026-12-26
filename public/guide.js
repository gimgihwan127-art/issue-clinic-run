// 연습 달리기(직접 해보는 가이드)와 움직이는 그림 가이드
const TOUCH = matchMedia('(pointer: coarse)').matches, K = TOUCH ? { j: '화면 왼쪽을 눌러', s: '화면 오른쪽을' } : { j: '스페이스를 눌러', s: '↓ 키를' };
const LESSONS = [
  { t: '점프', d: `${K.j} 약탕기를 뛰어넘어요`, len: 1, make: (x, u) => { ob('low', x); arc(x, u, 150, .62, 6); }, wait: d => d < .27 && R.ground && d > -.1 },
  { t: '2단 점프', d: '뛰어오른 다음 공중에서 한 번 더!', len: 1.1, make: (x, u) => { ob('tall', x); arc(x, u, 240, .95, 8); }, wait: d => (d < .46 && d > 0 && R.ground) || (R.jumps === 1 && R.vy < 430 && d > -.05) },
  { t: '슬라이드', d: `${K.s} 꾹 누르고 지나가요`, len: 1.5, make: (x, u) => { ob('hang', x); ob('hang', x + 150); row(x - .3 * u, u, .9, 30); }, wait: (d, X, x) => d < .24 && X < x + 226 && !R.slide },
  { t: '구덩이', d: '끊어진 길도 점프로 건너요', len: 1.3, make: (x, u) => { R.pits.push({ x, w: .42 * u }); arc(x + .21 * u, u, 150, .62, 6); }, wait: d => d < .1 && d > -.05 && R.ground },
  { t: '도움 아이템', d: '탕약은 기력 회복, 자석은 끌어당기기, 부적은 피해 막기', len: 2.4, make: (x, u) => { ['potion', 'magnet', 'shield'].forEach((k, i) => R.items.push({ k, x: x + i * .5 * u, y: 60 })); for (let i = 0; i < 12; i++) issue(x + (.4 + i * .12) * u, i % 2 ? 40 : 190); } },
  { t: '이슈 버닝', d: '기·새·원을 모으면 무적! 그대로 부딪혀 부숴 보세요', len: 6.4, make: (x, u) => { [...'기새원'].forEach((k, i) => R.items.push({ k, x: x + i * .4 * u, y: 60 })); for (let i = 0; i < 6; i++) ob(['low', 'hang', 'tall'][i % 3], x + (2.4 + i * .8) * u); } },
];
function beginLessons() { R.stage = R.start = 'yard'; R.nextX = 1e9; R.tut = { i: -1, end: 0 }; nextLesson(true); }
function nextLesson(ok) {
  const T = R.tut; if (ok) T.i++; const L = LESSONS[T.i]; if (!L) { endLessons(); return; }
  T.fail = false; T.wait = false; R.letters = ''; R.obs = R.obs.filter(o => o.x < R.cam + R.px); const u = R.u; T.x = R.cam + R.px + u * 1.9; T.end = T.x + L.len * u; L.make(T.x, u);
  $('coach').hidden = false; $('coach-n').textContent = `연습 ${T.i + 1}/${LESSONS.length}`; $('coach-t').textContent = L.t; $('coach-d').textContent = ok ? L.d : `괜찮아요, 다시! ${L.d}`; sfx('gem');
}
function lesson() { // true면 시간을 멈춘다
  const T = R.tut, L = LESSONS[T.i], X = R.cam + R.px; if (!L) return true; if (X > T.end && R.ground && !R.burn) { nextLesson(!T.fail); return false; }
  const w = !T.fail && !!L.wait?.((T.x - X) / R.u, X, T.x); if (w !== T.wait) { T.wait = w; $('coach').classList.toggle('wait', w); $('b-jump').classList.toggle('call', w && T.i !== 2); $('b-slide').classList.toggle('call', w && T.i === 2); } return w;
}
function endLessons() { store.set('taught', true); clearCall(); music(false); release(); go('done'); $('done').showModal(); }
function clearCall() { $('b-jump').classList.remove('call'); $('b-slide').classList.remove('call'); $('coach').classList.remove('wait'); }
$('b-skip').onclick = () => { store.set('taught', true); clearCall(); music(false); start(); };
$('b-go').onclick = () => { $('done').close(); start(); }; $('b-pickchar').onclick = () => { $('done').close(); go('select'); renderPick(); }; $('done').addEventListener('cancel', e => e.preventDefault());

/* ---------- 그림 가이드 ---------- */
const DEMOS = { // 짧은 장면을 반복 재생. q: 0→1
  jump: { stage: 'yard', id: 'rabbit', len: 1.7, at(q) { ob('low', 560); arc(560, 390, 150, .62, 6); const t = (q * 1.7 - .72) / .71; if (t > 0 && t < 1) { R.y = 170 * 4 * t * (1 - t); R.ground = false; R.jumps = 1; R.vy = 500 - t * 1000; press('점프'); } } },
  two: { stage: 'city', id: 'capy', len: 2, at(q) { ob('tall', 620); arc(620, 390, 200, .95, 8); const s = q * 2, t = (s - .72) / 1.06; if (t > 0 && t < 1) { R.y = 205 * Math.sin(t * Math.PI) ** .9; R.ground = false; R.jumps = t > .26 ? 2 : 1; R.vy = t > .26 ? Math.max(0, 860 - (t - .26) * 2300) : 400; press(t > .26 ? '점프 한 번 더' : '점프'); } } },
  slide: { stage: 'night', id: 'owl', len: 1.9, at(q) { ob('hang', 520); ob('hang', 670); row(420, 390, .8, 30); const s = 140 + q * 1.9 * 390; if (s > 440 && s < 740) { R.slide = true; press('슬라이드 꾹'); } } },
  burn: { stage: 'city', id: 'rabbit', len: 2, at(q) { R.burn = 3; const X = 140 + q * 2 * 640; [420, 700, 980, 1260].forEach((x, i) => { ob(['low', 'hang', 'tall', 'low'][i], x); const o = R.obs[i]; if (X > x - 50) o.dead = (X - x + 51) / 640; }); R.cam = q * 2 * 640; } },
  gap: { stage: 'herb', id: 'capy', len: 1.8, at(q) { R.pits.push({ x: 480, w: 170 }); arc(565, 390, 150, .62, 6); const t = (q * 1.8 - .8) / .71; if (t > 0 && t < 1) { R.y = 170 * 4 * t * (1 - t); R.ground = false; R.jumps = 1; R.vy = 500 - t * 1000; press('점프'); } } },
};
let pressed = ''; const press = s => { pressed = s; };
const demoLow = document.createElement('canvas');
function demo(c, k, t) { // 게임과 같은 그리기 함수를 작은 캔버스에서 돌린다
  const D = DEMOS[k], keep = [R, g, VW, VH, GY, pick, stagePick], q = (t / D.len) % 1, Z = 3, W = c.dataset.w ||= c.width, H = c.dataset.h ||= c.height; if (c.width !== W * Z) { c.width = W * Z; c.height = H * Z; }
  demoLow.width = W; demoLow.height = H; g = demoLow.getContext('2d'); g.setTransform(1 / PX, 0, 0, 1 / PX, 0, 0); g.imageSmoothingEnabled = false; VW = W * PX; VH = H * PX; GY = VH - 96; pick = D.id; stagePick = D.stage;
  newRun(); R.px = 140; R.cam = q * D.len * 390; pressed = ''; D.at(q); R.items = R.items.filter(i => i.x > R.cam + 150); R.anim = c.anim; if (R.anim && (clock - R.anim.t > .2 || clock < R.anim.t)) R.anim = null; drawWorld(); if (pressed) { g.font = B12; const w = snap(g.measureText(pressed).width) + 28; box(g, INK, 14, 14, w + 4, 40); box(g, '#fffaf0', 16, 16, w, 36); text(g, pressed, 16 + w / 2, 42, '#17406d', { font: B12 }); }
  const o = c.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.imageSmoothingEnabled = false; o.drawImage(demoLow, 0, 0, c.width, c.height); c.anim = R.anim; [R, g, VW, VH, GY, pick, stagePick] = keep;
}
const PAGES = [
  ['달리고, 뛰고, 숙이기', `<div class="two"><figure><canvas data-demo="jump" width="180" height="150"></canvas><figcaption><b>점프</b>${TOUCH ? '화면 왼쪽을 톡' : '스페이스 또는 ↑'}</figcaption></figure><figure><canvas data-demo="slide" width="180" height="150"></canvas><figcaption><b>슬라이드</b>${TOUCH ? '화면 오른쪽을 꾹' : '↓를 꾹'}</figcaption></figure></div><p>캐릭터는 저절로 달려요. 점프와 슬라이드, 두 가지만 기억하면 됩니다.</p>`],
  ['높은 장애물과 구덩이', `<div class="two"><figure><canvas data-demo="two" width="180" height="210"></canvas><figcaption><b>2단 점프</b>공중에서 한 번 더 점프</figcaption></figure><figure><canvas data-demo="gap" width="180" height="210"></canvas><figcaption><b>구덩이</b>끝에 닿기 전에 점프</figcaption></figure></div><p>부딪히면 기력 −20, 빠지면 −22. 기력은 달리는 동안에도 조금씩 줄고, 다 떨어지면 끝나요.</p>`],
  ['장애물 알아보기', `<div class="obs">${[['low', '뛰어넘기'], ['tall', '2단 점프'], ['hang', '숙이기']].map(([n, t]) => `<div><b>${t}</b>${ORDER.map(k => `<canvas data-ob="${k}-${n}" width="72" height="100"></canvas>`).join('')}</div>`).join('')}</div><p>어느 맵이든 이 셋 중 하나예요. 날아오는 루머는 높이를 보고 뛰거나 숙이세요.</p>`],
  ['아이템', `<ul class="items">${[['issue', '이슈 쪽지', '+50, 버닝 게이지 충전'], ['flash', '속보', '+300, 원콩이는 2배'], ['herb', '약재', '+300, 새약이는 2배'], ['scroll', '히든 두루마리', '+400, 기밀이는 2배'], ['potion', '탕약', '기력 +24'], ['magnet', '이슈 자석', '8초간 끌어당김'], ['shield', '액막이 부적', '피해 한 번 막기'], ['기', '기·새·원 글자', '다 모으면 +3,000과 버닝']].map(([k, a, b]) => `<li><canvas data-item="${k}" width="40" height="40"></canvas><b>${a}</b><span>${b}</span></li>`).join('')}</ul>`],
  ['이슈 버닝', `<figure class="wide"><canvas data-demo="burn" width="300" height="150"></canvas></figure><ul class="dots"><li>쪽지와 아이템으로 게이지를 채우거나 기·새·원을 모으면 바로 발동해요.</li><li>6초 동안 무적으로 빠르게 달리고 점수가 2배예요. 기밀이는 8.4초.</li><li>부딪히는 장애물은 부서지며 +600점. 피하지 말고 돌진하세요.</li></ul>`],
  ['누구로 달릴까요', `<ul class="who3">${Object.entries(CHARS).map(([k, c]) => `<li><img src="img/${k}-face.webp" alt=""><div><b>${c.name}</b><span>${c.skill[1]}</span><em>${STAGES[c.home].name}에서 +20%</em></div></li>`).join('')}</ul><p>450m마다 다음 스테이지로 넘어가며 +2,000점과 기력 10을 받아요. 빨라질수록 어려워집니다.</p>`],
];
$('pages').innerHTML = PAGES.map(([t, h], i) => `<section id="g${i}"><h2>${t}</h2>${h}</section>`).join(''); $('g-dots').innerHTML = PAGES.map((_, i) => `<i></i>`).join('');
let gp = 0, gRaf = 0; const pagesEl = $('pages');
const toPage = i => { gp = Math.max(0, Math.min(PAGES.length - 1, i)); pagesEl.scrollTo({ left: gp * pagesEl.clientWidth, behavior: CALM ? 'auto' : 'smooth' }); mark(); };
function mark() { [...$('g-dots').children].forEach((e, i) => e.classList.toggle('on', i === gp)); $('g-prev').disabled = !gp; $('g-next').textContent = gp === PAGES.length - 1 ? '연습하기' : '다음'; }
pagesEl.addEventListener('scroll', () => { const i = Math.round(pagesEl.scrollLeft / pagesEl.clientWidth); if (i !== gp && Math.abs(pagesEl.scrollLeft - i * pagesEl.clientWidth) < 4) { gp = i; mark(); } });
$('g-prev').onclick = () => toPage(gp - 1); $('g-next').onclick = () => gp === PAGES.length - 1 ? ($('how').close(), start(true)) : toPage(gp + 1);
$('how').addEventListener('keydown', e => { if (e.code === 'ArrowRight') { e.preventDefault(); toPage(gp + 1); } if (e.code === 'ArrowLeft') { e.preventDefault(); toPage(gp - 1); } });
function openGuide() {
  if (!ready) return; ORDER.forEach(buildStage); $('how').showModal(); gp = 0; pagesEl.scrollLeft = 0; mark();
  document.querySelectorAll('[data-ob]').forEach(c => { const [k, n] = c.dataset.ob.split('-'), q = c.getContext('2d'), p = OBS[k][n]; q.clearRect(0, 0, 72, 100); q.drawImage(p.c, 0, p.c.height - 100 - (n === 'hang' ? 34 : 0), 76, 100, -2, 0, 76, 100); });
  document.querySelectorAll('[data-item]').forEach(c => c.getContext('2d').drawImage(ITEMS[c.dataset.item].c, 0, 0));
  const tick = t => { if (!$('how').open) return; clock = t / 1000; document.querySelectorAll(`#g${gp} [data-demo]`).forEach(c => demo(c, c.dataset.demo, CALM ? 1 : t / 1000)); if (!CALM || t - gRaf > 400) gRaf = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
}
$('m-how').onclick = openGuide;
