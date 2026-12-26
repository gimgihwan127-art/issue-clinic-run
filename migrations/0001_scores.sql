-- 기기(uid) + 닉네임 + 캐릭터마다 한 줄. 항목별 최고 기록만 남긴다.
CREATE TABLE scores (
  uid TEXT NOT NULL,
  n TEXT NOT NULL,
  c TEXT NOT NULL,
  s INTEGER NOT NULL,
  d INTEGER NOT NULL,
  i INTEGER NOT NULL,
  m TEXT NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (uid, n, c)
);
CREATE INDEX scores_s ON scores (c, s DESC);
CREATE INDEX scores_d ON scores (c, d DESC);
CREATE INDEX scores_i ON scores (c, i DESC);
