# 이슈 한의원 런

기새원 「이슈 한의원」 캐릭터로 달리는 횡스크롤 러닝 게임. 게임은 `public/`의 정적 파일이고, 랭킹은 Cloudflare Worker와 D1이 맡습니다.

## 내 컴퓨터에서 실행

```bash
npm install
npm run dev
```

## 배포 (Cloudflare)

처음 한 번은 D1 데이터베이스를 만들고 표를 준비합니다.

```bash
npx wrangler deploy
npx wrangler d1 migrations apply DB --remote
```

이후에는 `npm run deploy`만 하면 됩니다.

## 조작

- 점프: 스페이스, ↑ 또는 화면 왼쪽
- 슬라이드: ↓ 또는 화면 오른쪽을 꾹

## 파일 (`public/` 기준)

| 파일 | 내용 |
|---|---|
| `game.js` | 달리기, 장애물, 아이템, 버닝, 화면 전환 |
| `hero.js` | 캐릭터 동작과 도트 변환 |
| `art.js`, `title.js` | 배경·장애물 도트 그림, 타이틀 화면 |
| `guide.js` | 플레이 가이드와 연습 달리기 |
| `board.js` | 랭킹 화면 |
| `../src/worker.js` | 랭킹 서버 (`/api/scores`) |

## 랭킹

- 기기·닉네임·캐릭터마다 항목별 최고 기록 하나만 남습니다.
- 로그인이 없으므로 닉네임은 겹칠 수 있습니다. 말이 안 되는 점수와 지나치게 잦은 등록은 서버가 거릅니다.
- 서버에 닿지 않으면 그 기기에만 저장됩니다.

## 글꼴

Galmuri11 (SIL Open Font License, `public/font/OFL.txt`). Jua와 IBM Plex Sans KR은 Google Fonts에서 불러옵니다.
