# PLAN v0.1.33 — global-context-menu 구글 번역 엔진 추가

## 목표
- 번역 엔진에 **구글**(Chrome 번역과 같은 Google 번역 서비스)을 추가한다.
- 기본값을 `zenchat` → **`google`** 로 바꾼다. 설치 없이 첫 실행부터 번역이 된다.
- 기존에 저장된 엔진(`zenchat`/`edge`)은 그대로 유지한다.

## 배경
- 지금까지 “설치 없이 바로 되는” 엔진은 엣지 하나뿐이었다. 젠챗은 맥 앱·휴대폰이 필요하다.
- Chrome/Safari 의 내장 번역은 JS에 노출된 API가 없다. 대신 Chrome 번역 페이지가 쓰는 비공식 웹 엔드포인트를 호출하면 같은 서비스로 번역할 수 있다.
- 실측: `POST https://translate.googleapis.com/translate_a/t?client=gtx&sl=auto&tl=ko` — 키 없음, `access-control-allow-origin: *`, 40개·5,850자 배치 200 OK, 응답 `[[번역, 감지언어], …]` 순서 보존. `sl=auto` 라 문단별 감지 언어를 받아 `ko` 문단은 원문 유지가 가능하다.

## 범위
1. 상수: `GOOGLE_API`, `ENGINE_DEFAULT='google'`, `BATCH_LIMITS.google={nodes:40,chars:4000}`.
2. `cfgEngine` 화이트리스트를 `google|edge|zenchat` 로 넓힌다(기존 저장값 보존). 잘못된 값은 구글로 보정.
3. `googleOne(texts)` — `URLSearchParams` 로 `q` 를 반복해 POST(사파리 폼 인코딩은 CORS safelisted → 프리플라이트 없음). 응답이 `[번역, 언어]` 쌍/문자열 둘 다 오는 경우를 처리.
   - 감지 언어 `ko` → 원문 유지 + `skipped++`
   - 빈 번역 → 원문 유지 + `skipped++`
   - 429 → `요청이 몰렸습니다 · 잠시 뒤 다시 시도`
4. `translateOne` 디스패치에 구글 분기 추가.
5. 설정 `엔진` select: `구글 (Chrome 번역)` / `엣지 (Edge 번역)` / `젠챗 (ZenChat Bridge)`. 구글·엣지는 “문단이 서비스로 전송됨”, 구글은 “비공식 엔드포인트” 안내 행.
6. 실패 토스트의 대안 안내를 엔진별로(젠챗→구글·엣지, 구글→엣지, 엣지→구글).
7. 버전 `0.1.33`, 문서·README 갱신.

## 비범위
- Google Cloud Translation 공식 API(키·과금) 연동. 문단 단위 캐시·재시도 정책 변경.
- 엣지 엔진 제거(대비책으로 유지).

## 검증
- `node --check src/global-context-menu.user.js`
- 하네스 39/39 — 젠챗 경로는 테스트에서 엔진을 `zenchat` 으로 고정해 검증.
- `_workspace/shot/google-check.js` 7/7 — 기본값 구글, 엔드포인트·POST·`q`, 치환, 완료 문구, `ko` 감지 시 원문 유지 + `원문 유지` 집계.
- `_workspace/gctx-test/google-live.js`(WebKit, 실서버): PASS — 실제 Google 호출로 문단 치환.
- `_workspace/shot/edge-check.js`: PASS (회귀 없음).
- 수동(Safari): 설정에서 구글/엣지/젠챗 전환, 구글 번역 1회, 429·차단 시 원문 유지 + 안내.

## 리스크
- 비공식 엔드포인트라 예고 없이 차단·과금 정책 변경·캡차가 생길 수 있다. 실패하면 문단은 원문 유지되고 토스트로 엣지 전환을 안내한다.
- 기본값이 클라우드가 되면서 첫 번역부터 페이지 문단이 Google로 전송된다. 설정 안내 행과 문서에 명시하고, 젠챗(로컬)은 그대로 선택 가능하다.
- `sl=auto` 응답이 문자열 배열로 오는 변형도 있어 두 형태를 모두 처리한다.
