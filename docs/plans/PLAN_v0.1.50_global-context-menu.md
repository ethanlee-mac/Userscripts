# PLAN v0.1.50 — global-context-menu: oMLX 묶음 요청 성능 개선

## 목표
v0.1.49 에서 추가한 oMLX 로컬 번역 엔진이 페이지 하나에 1분 가까이 걸리는 문제를 줄인다. 문단 여러 개를 한 요청으로 묶어 요청 수와 서버 오버헤드를 줄이고, 배치·동시성을 조정해 체감 속도를 높인다.

## 배경 (실측)
- 서버 로그 `00:15:56~00:18:14`: 요청 440건 / 138초, 출력 8,238토큰, 평균 동시 4.2개(최대 7, 상한 8).
- 요청마다 서버 캐시 저장 `store_cache_main_boundary` 약 500ms — 요청 수가 곧 지연.
- 기본 문단당 요청 1회. 구글·엣지는 `q` 여러 개로 40문단/4,000자를 1요청에 보낸다.
- PLaMo 는 `\n\n` 로 이은 여러 문단의 빈 줄·`[[GCTXTn]]`/`[[GCTXNn]]` 마커·문단별 언어(영/일/러 혼합)를 보존한다(실측 3회, 4문단 모두 마커 유지·혼합 언어 한국어 번역 확인).
- 문단별 32문단 벤치: 11.0초(135 tok/s) → 4문단 묶음 8요청 7.8초(193 tok/s) → 약 1.4배.

## 범위
1. **묶음 요청 (`omlxOne`)** — 그룹 안 문단을 `OMLX_PACK_UNITS=4`·`OMLX_PACK_CHARS=1200` 상한으로 빈 줄(`\n\n`)로 이어 한 요청에 보낸다. 묶음 크기는 `round(문단수 / OMLX_PARALLEL)` 로 조절(4문단 이하는 문단별 병렬 유지, 12문단→3개씩 4묶음, 40문단→4개씩 10묶음).
2. **응답 분할 (`omlxPackSplit`/`omlxPackOne`)** — 응답을 줄바꿈 연속으로 나눠 문단 수와 맞으면 적용하고, 어긋나면 그 묶음만 문단별 요청으로 재시도(로그 `omlx pack split mismatch`). 취소 시 응답 폐기·거부로 캐시 오염 방지 유지.
3. **배치·동시성** — `BATCH_LIMITS.omlx` 4노드/1,200자 → **40노드/4,000자**(구글과 같은 그룹 수), `TR_PARALLEL.omlx=2` × `OMLX_PARALLEL=4` = 최대 8묶음 요청 동시 전송(서버 `scheduler.max_concurrent_requests=8` 과 일치).
4. **버전·문서** — `@version`·`VERSION` `0.1.50`, docs/CHANGELOG/PLAN/SESSION 갱신.

## 검증
- `node --check src/global-context-menu.user.js` PASS.
- `_workspace/gctx-test/omlx-test.js` **39/39 PASS**
  - Mock 31: 기존 계약·설정·오류·캐시 유지. 12문단이 3개씩 4요청으로 묶이고 동시성 3~8. `badsplit` 모드(응답을 한 줄로 합침)에서 문단별 재시도로 12문단 전부 번역.
  - 실서버 8: en/ja/ru→ko, `--enable-logging`·링크 유지, 마커 폴백 0. 9문단 묶음 5요청 **3.7초**, `pack split mismatch` 없음.
- `_workspace/gctx-test/autosite-test.js` PASS.
- 직접 벤치(32문단, 8동시): 문단별 11.0초/135 tok/s → 4문단 묶음 7.8초/193 tok/s.

## 한계·후속
- 로컬 2B 모델 처리량(8묶음 동시 약 190~200 tok/s)이 상한이라 아주 긴 페이지(약 8,000출력토큰)는 여전히 40~50초대가 된다. 서버 `scheduler.max_concurrent_requests` 8→16 실험은 서버 설정 변경이라 사용자 확인 후 진행.
- `unit split failed` 노드별 순차 폴백이 실제 페이지에서 얼마나 일어나는지는 브라우저 콘솔 로그로 확인 필요.
