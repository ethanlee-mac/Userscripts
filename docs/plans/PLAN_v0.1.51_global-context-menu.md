# PLAN v0.1.51 — global-context-menu: oMLX 묶음·폴백 최적화 + 뷰포트 우선 번역 + 서버 동시성

## 목표
v0.1.50(oMLX 묶음 요청) 이후에도 남은 대기 시간을 줄인다. (A) 묶음 분배·실패 폴백·진단 로그, (B) 화면에 보이는 문단부터 먼저 번역, (D) oMLX 서버 동시 요청 상한 8→16.

## 배경 (2026-12-24 로그 분석)
- v0.1.49 → v0.1.50 처리량: 56~73 tok/s → 90~106 tok/s(약 1.5배). 묶음 요청(출력 150~300토큰)은 정상 동작.
- 남은 문제: 실사용 최대 동시 요청 6~7(서버 상한 8, Safari 연결 상한 추정), 단일 문단 요청 다수(예: 00:35:40 버스트 50요청 중 36개), `maxPack = round(n/4)` 로 5문단 그룹이 전부 단일 요청, 그룹 나머지 1문단, 폴백(`unit split failed`) 직렬 실행.
- 로컬 2B 모델 천장: 32문단 벤치 193 tok/s(8동시) — 긴 페이지는 여전히 수십 초. 체감 속도를 위해 첫 화면을 먼저 번역.

## 범위
### A. 묶음·폴백·진단 (omlx)
1. `omlxOne` 묶음 분배를 **균등 분할**로: `n<=4` 는 문단별 병렬, `n>=5` 는 `ceil(n/4)` 묶음 수로 나눠 `4,3,3,3` 처럼 균등하게 묶는다(`4,4,4,1` 같은 꼬리 단일 요청 방지). `OMLX_PACK_UNITS=4`·`OMLX_PACK_CHARS=1200` 유지.
2. `omlxOne` 시작 시 진단 로그 `omlx pack n=.. max=.. chunks=.. single=..`; 기존 `omlx pack split mismatch`·`unit split failed` 유지.
3. 실패 폴백 병렬화: `translateNodes` 의 `unit split failed` 재시도 단위를 순차 `forEach` → 동시 2개 풀. `trFallback` 노드 재시도도 동시 2개 풀(실패 시 새 요청 중단).
### B. 뷰포트 우선 번역 (omlx 한정)
1. `translateNodes` 에서 `trInView(unit)` 로 현재 뷰포트(±25% 여유, 80~300px) 안 문단을 먼저 그룹으로 묶어 **1단계로 끝까지 번역·적용**한 뒤, 나머지 문단 그룹을 2단계로 진행.
2. 진행 표시(`statusProgress`)는 두 단계 합산 그룹 수 기준. 다른 엔진은 기존 동작 그대로(영향 없음).
3. 로그 `viewport visible=.. rest=..` 추가.
### D. oMLX 서버 동시성
- `~/.omlx/settings.json` `scheduler.max_concurrent_requests` 8→16. 실행 중 서버에는 admin API(`POST /admin/api/global-settings`, Bearer API key)로 즉시 적용 시도, 실패 시 JSON 편집 후 재시작 필요 여부 보고.

## 검증
- `node --check src/global-context-menu.user.js`
- `_workspace/gctx-test/omlx-test.js`: 기존 + 신규(5문단 3요청 균등 묶음, 뷰포트 우선으로 보이는 문단이 먼저 번역됨, 마커 손실 시 폴백 병렬 동작, 진단 로그). 실서버 9문단은 3요청(3,3,3)으로 변경 확인.
- `_workspace/gctx-test/autosite-test.js` 회귀.
- oMLX 로그·직접 벤치로 동시성 16 적용 확인(가능하면 8 vs 16 비교).
- Safari 실기 확인은 사용자.

## 결과 (2026-12-24)
- A 구현: `omlxOne` 균등 분할(5문단 2,2,1 3요청, 9문단 3,3,3 3요청, 13문단 4,3,3,3) + `omlx pack` 진단 로그. `unit split failed`·`trFallback` 동시 2개 병렬.
- B 구현: `trInView`(뷰포트 ±80~300px)·`translateNodes` 2단계 실행(oMLX 한정). 뷰포트 우선 로그 `viewport visible=.. rest=..`.
- D 적용: 실행 중 oMLX 서버 `POST /admin/api/global-settings {"max_concurrent_requests":16}` → `runtime_applied` 즉시 적용, `~/.omlx/settings.json` 도 16 저장. 서버 재시작 불필요.
- 검증: `node --check` PASS / `omlx-test.js` **46/46 PASS**(Mock 38 + 실서버 8; 실서버 9문단 3요청 3.9초, 마커 폴백 0) / `autosite-test.js` PASS / **Safari 실기 미확인**.
- 참고: 클라이언트 한 페이지의 동시 묶음 요청 상한은 기존처럼 `TR_PARALLEL.omlx=2 × OMLX_PARALLEL=4 = 8` 이라 서버 16은 여러 탭·다른 클라이언트와 공유할 때 효과가 있다. Safari 호스트 연결 상한(6~7 추정)이 남아 있으면 단일 페이지 체감에는 뷰포트 우선이 더 직접적이다.

## 한계
- Safari 연결 상한(실측 6~7)이 원인이면 서버 16 상향만으로는 체감 향상이 제한적일 수 있다.
- 로컬 2B 모델의 처리량 한계로 긴 페이지 전체 시간은 여전히 수십 초. 뷰포트 우선은 첫 화면 체감 속도 개선이다.
