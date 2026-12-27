// 정적 파일은 public/에서, 랭킹은 /api/scores에서 처리한다.
const CHARS = ['rabbit', 'capy', 'owl'], STAGES = ['yard', 'herb', 'city', 'night'], TOP = 100;
const json = (data, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
const hash = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const device = req => { const k = req.headers.get('x-device') || ''; return /^[\w-]{20,64}$/.test(k) ? hash(k) : null; };

async function list(req, env) {
  const uid = await device(req);
  const res = await env.DB.batch(CHARS.flatMap(c => ['s', 'd', 'i'].map(k => env.DB.prepare(`SELECT uid, n, c, s, d, i, m FROM scores WHERE c = ? ORDER BY ${k} DESC LIMIT ${TOP}`).bind(c))));
  const seen = new Map();
  for (const { results } of res) for (const r of results) seen.set(`${r.uid}\n${r.n}\n${r.c}`, r);
  return json({ rows: [...seen.values()].map(({ uid: u, ...r }) => ({ ...r, me: u === uid })) }); // 기기 값은 내보내지 않는다
}

async function save(req, env) {
  const uid = await device(req); if (!uid) return json({ error: 'device' }, 400);
  const { success } = await env.LIMIT.limit({ key: req.headers.get('cf-connecting-ip') || 'local' }); if (!success) return json({ error: 'busy' }, 429);
  const text = await req.text(); let r; try { r = text.length < 1000 && JSON.parse(text); } catch { /* 아래에서 거른다 */ }
  const n = typeof r?.n === 'string' ? r.n.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim() : '';
  // 달린 거리에 비해 터무니없는 점수는 받지 않는다(평소의 10배 정도로 넉넉하게)
  if (!n || n.length > 10 || !CHARS.includes(r.c) || !STAGES.includes(r.m) || !int(r.d, 1e6) || !int(r.s, 1e8) || !int(r.i, 1e6) || r.s > r.d * 700 + 20000 || r.i > r.d * 5 + 200) return json({ error: 'invalid' }, 400);
  await env.DB.prepare(`INSERT INTO scores (uid, n, c, s, d, i, m, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
    ON CONFLICT (uid, n, c) DO UPDATE SET m = CASE WHEN excluded.s > s THEN excluded.m ELSE m END, s = MAX(s, excluded.s), d = MAX(d, excluded.d), i = MAX(i, excluded.i), at = excluded.at`)
    .bind(uid, n, r.c, r.s, r.d, r.i, r.m, Date.now()).run();
  return json({ ok: true });
}

// 첫 요청에서 표를 스스로 만든다. 배포 뒤 따로 할 일이 없다.
const SETUP = [
  `CREATE TABLE IF NOT EXISTS scores (uid TEXT NOT NULL, n TEXT NOT NULL, c TEXT NOT NULL, s INTEGER NOT NULL, d INTEGER NOT NULL, i INTEGER NOT NULL, m TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (uid, n, c))`,
  ...['s', 'd', 'i'].map(k => `CREATE INDEX IF NOT EXISTS scores_${k} ON scores (c, ${k} DESC)`),
];
let ready = null;
const setup = env => ready ||= env.DB.batch(SETUP.map(q => env.DB.prepare(q))).catch(e => { ready = null; throw e; });

export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname !== '/api/scores') return json({ error: 'not found' }, 404);
    try {
      await setup(env);
      if (req.method === 'GET') return await list(req, env);
      if (req.method === 'POST') return await save(req, env);
      return json({ error: 'method' }, 405);
    } catch (e) { console.error(e); return json({ error: 'server' }, 500); }
  },
};
