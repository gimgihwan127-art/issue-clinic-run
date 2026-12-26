// 랭킹. 서버(/api/scores)에 기록하고, 닿지 않으면 이 기기의 기록만 보여준다.
const UID = store.get('device') || crypto.randomUUID(); store.set('device', UID);
let rows = [], live = false, tab = 's', who = 'all';
const mine = () => store.get('records', []);
const okRow = r => r && typeof r.n === 'string' && CHARS[r.c] && [r.s, r.d, r.i].every(Number.isFinite);
function merge(list, r) { // 닉네임+캐릭터마다 항목별 최고 기록만 남긴다
  const out = list.filter(okRow).map(x => ({ ...x })), o = out.find(x => x.n === r.n && x.c === r.c);
  if (o) { if (r.s > o.s) { o.s = r.s; o.m = r.m; } o.d = Math.max(o.d, r.d); o.i = Math.max(o.i, r.i); } else out.push(r);
  return out.sort((a, b) => b.s - a.s).slice(0, 40);
}
async function api(body) { // 이 기기 값은 내 기록을 알아보는 데만 쓰고, 화면이나 목록에는 나오지 않는다
  const r = await fetch('/api/scores', { method: body ? 'POST' : 'GET', headers: { 'x-device': UID, ...(body && { 'content-type': 'application/json' }) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw Object.assign(new Error('ranking'), { status: r.status }); return r.json();
}
async function loadBoard() { try { rows = (await api()).rows.filter(okRow); live = true; note(''); } catch { live = false; } paint(); }
let noteText = ''; function note(s) { noteText = s; $('board-note').textContent = s; }
async function saveScore(r) {
  store.set('records', merge(mine(), r));
  try { await api(r); await loadBoard(); return ''; } catch (e) { return e.status === 429 ? '등록이 몰리고 있어요. 1분 뒤에 다시 달려 주세요. 이 기기에는 저장했어요.' : '랭킹 서버에 닿지 않아 이 기기에만 저장했어요.'; }
}
function paint() {
  const src = live ? rows : mine().map(r => ({ ...r, me: true })), list = src.filter(r => who === 'all' || r.c === who);
  const best = {}; if (who === 'all') for (const r of list) { const k = (r.me ? 'me:' : '') + r.n; if (!best[k] || r[tab] > best[k][tab]) best[k] = r; }
  const out = (who === 'all' ? Object.values(best) : list).sort((a, b) => b[tab] - a[tab]).slice(0, 100), ul = $('board-list'); ul.textContent = '';
  out.forEach((r, i) => {
    const li = document.createElement('li'); if (r.me) li.className = 'me'; const el = (t, s, c) => { const e = document.createElement(t); if (s != null) e.textContent = s; if (c) e.className = c; li.append(e); return e; };
    el('b', i + 1, 'rank r' + (i + 1)); const im = el('img'); im.src = `img/${r.c}-face.webp`; im.alt = CHARS[r.c].name; const n = el('span', r.n, 'who'), sm = document.createElement('small'); sm.textContent = `${CHARS[r.c].name} · ${STAGES[r.m]?.name || ''} 출발`; n.append(sm);
    el('strong', num(r[tab]) + { s: '점', d: 'm', i: '개' }[tab]);
    ul.append(li);
  });
  $('board-empty').hidden = out.length > 0;
  if (!live && !noteText) $('board-note').textContent = '지금은 이 기기의 기록만 보여요.';
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tab)); document.querySelectorAll('#whos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.w === who));
}
function openBoard() { paint(); loadBoard(); $('board').showModal(); $('board-list').scrollTop = 0; }
$('whos').innerHTML = `<button id="who-all" data-w="all">전체</button>` + Object.entries(CHARS).map(([k, c]) => `<button id="who-${k}" data-w="${k}">${c.name}</button>`).join('');
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.t; paint(); } }; $('whos').onclick = e => { const b = e.target.closest('button'); if (b) { who = b.dataset.w; paint(); } };
$('rx-form').onsubmit = async e => {
  e.preventDefault(); const n = $('nick').value.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, 10); if (!n) { $('save-msg').textContent = '닉네임을 적어 주세요.'; $('nick').focus(); return; }
  store.set('nick', n); $('save').disabled = true; $('save').textContent = '등록 중…'; const err = await saveScore({ n, ...lastRun });
  $('save').textContent = err ? '기기에 저장' : '등록 완료'; $('save-msg').textContent = err; if (!err) { tab = 's'; who = 'all'; openBoard(); }
};
