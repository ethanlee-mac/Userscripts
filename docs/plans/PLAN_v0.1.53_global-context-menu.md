# PLAN v0.1.53 — global-context-menu: Google 번역 속도 개선 + 타 엔진 확장

## 변경 1줄
구글 번역 엔진의 뷰포트 우선 번역·그룹 동시성/배치 상한 상향·숨김 노드 제외·캐시 상한 확대·그룹 실패 분할 재시도를 적용하고, 실측 A/B에서 빠르면 실사용으로 확정한 뒤 엣지·파파고·애플·oMLX에도 전이 가능한 항목을 확장한다.

## 영향 3줄
- 참조 지점: `src/global-context-menu.user.js`의 `collect()`·`trUnits()`·`translateNodes()`·`trInView()`·`translateOne()`·`googleOne()`·`trFallback()`·`BATCH_LIMITS`·`TR_PARALLEL`·`CACHE_MAX`, `_workspace/gctx-test/*` 테스트 harness, `docs/global-context-menu.md`·`docs/CHANGELOG.md`.
- 정본/규칙: `docs/global-context-menu.md` 번역 엔진·설정 표, `docs/CHANGELOG.md`, `AGENTS.local.md` §8(`@version`·`VERSION` 0.1.53 ↔ PLAN v0.1.53), `@grant GM.getValue/GM.setValue`·`@inject-into content` 유지.
- 예외/제약: Google 비공식 엔드포인트 429·Safari 연결 한도 때문에 상향값은 실측에서만 채택, 숨김 노드는 표시 전환 시 재스캔으로 복구, 파파고·애플 동시성은 기존 1 유지(업스트림 민감), 네트워크 차단·외부 서버 변경 없음.

## 배경
- v0.1.51 기준 Google은 `BATCH_LIMITS.google = 40노드/4,000자`, `TR_PARALLEL.google = 2`, `CACHE_MAX = 400`으로 동작한다.
- oMLX 전용으로 넣은 `trInView()` 뷰포트 우선 2단계 번역, 내부 병렬·패킹, 폴백 병렬화 중 Google에 전이 가능한 것은 ①뷰포트 우선 ②그룹 동시성 상향 ③배치 상한 확대 ④숨김 노드 제외 ⑤캐시 상한 확대 ⑥그룹 실패 분할 재시도다(패킹은 Google이 이미 `q` 반복 1요청이라 해당 없음).
- `_workspace` 테스트와 실 Google 엔드포인트로 baseline v0.1.51 대비 A/B 측정 후에만 상향값을 확정한다.

## 범위
### Phase A — Google 속도 개선
1. **뷰포트 우선**: `translateNodes`의 `trInView` 분리를 `omlx` 한정에서 `google`까지 확장(설정/상수로 엔진별 제어). 보이는 문단은 1단계로 먼저 끝내고 나머지는 2단계.
2. **동시성**: `TR_PARALLEL.google` 상향 후보(2→4) — 429·실패율 A/B 통과 시 채택.
3. **배치 상한**: `BATCH_LIMITS.google` 확대 후보(40/4,000 → 80/8,000 등) — 응답 지연·실패율 A/B 후 채택.
4. **숨김 노드 제외**: `collect()`에서 `display:none`·`visibility:hidden`·`option/script` 등 비표시 노드 스킵(또는 지연). 표시 전환 시 재스캔 경로 확인.
5. **캐시 상한**: `CACHE_MAX` 400→확대 후보(예: 1,200~2,000) — 저장 크기·재방문 적중률 확인.
6. **분할 재시도**: `googleOne` 응답 개수 불일치/네트워크 실패 시 그룹을 절반으로 쪼개 재시도(재귀 1~2단계), 전체 실패 전파 방지.
### Phase B — 실측 A/B
- Mock/실페이지 harness: 긴 페이지(예: 200~500 텍스트 노드, 뷰포트 밖 다수)에서 baseline(v0.1.51) vs 변경본의 첫 화면 표시 시간·전체 완료 시간·요청 수·429/실패율 비교. 실 Google 호출은 소량 캐시·간격으로 제한.
- 기존 `_workspace/gctx-test` 회귀(omlx-test, autosite-test 등) PASS 유지.
### Phase C — 타 엔진 확장(Google 실사용 확정 후)
- 엣지: 뷰포트 우선 + 동시성/배치 상향 A/B(구글과 같은 직접 호출).
- 파파고·애플: 뷰포트 우선·캐시 상한 등 안전한 항목만(동시성 1 유지).
- oMLX: 이미 뷰포트 우선·병렬 적용 중, 공통 로직 회귀만 확인.

## 검증
- `node --check src/global-context-menu.user.js`
- `_workspace/gctx-test` 관련 테스트 PASS + `node _workspace/gctx-test/google-live.js` 실호출 확인.
- A/B 수치 기록(첫 화면·전체·요청 수·실패율). 채택 기준: 실패·429 증가 없이 첫 화면 또는 전체 시간 개선.
- Safari 실기 확인은 사용자.

## 결과
- **Phase A 구현(2026-12-28)**: `src/global-context-menu.user.js` v0.1.53.
  - ① 뷰포트 우선: `VIEWPORT_FIRST` 로 전체 엔진 확장. 한 배치(그룹 1개)에 들어가는 짧은 페이지는 쪼개지 않고 기존 1요청 유지.
  - ② 동시성: `TR_PARALLEL.google/edge` 2→4 (테스트 override `__gctxParallel`).
  - ③ 배치: `BATCH_LIMITS.google/edge` 40/4,000 → 80/8,000.
  - ④ 숨김 노드 제외: `trHiddenCheck()` (`display:none`·`visibility:hidden/collapse`·`getClientRects()` 0, `display:contents` 재귀). `trHiddenParents` 로 숨겨서 건너뛴 부모를 추적하고 observer attributes(`class`,`style`,`hidden`,`open`)는 그 부모가 변경 범위에 포함될 때만 `scheduleScan` → 동적 노출 복구 + 애니메이션 속성 변경으로 인한 불필요 재수집 방지.
  - ⑤ 캐시: `CACHE_MAX` 400→2,000.
  - ⑥ 분할 재시도: `googleOne`/`edgeOne` 이 응답 개수 불일치·HTTP 오류·네트워크 실패 시 그룹을 절반으로 재귀 분할(깊이 2), 429는 재시도 없이 그대로 전파.
- **실측 A/B (실 translate.googleapis.com / edge.microsoft.com, Playwright WebKit, 360문단·뷰포트 22문단)**:
  - Google: baseline v0.1.51 첫 화면 379ms·전체 1,765ms·요청 11 → v0.1.53 첫 화면 342ms·전체 748ms·요청 6 (실패 0, 모두 200). 1회차는 baseline 전체 5,538ms → 후보 619/676ms.
  - Edge: baseline 첫 화면 508ms·전체 1,754ms·요청 11 → 후보 첫 화면 485ms·전체 994ms·요청 6 (실패 0, 모두 200).
  - Edge 80항목(9,351자) 실호출 200 OK.
- **검증**:
  - `node --check src/global-context-menu.user.js` PASS
  - `_workspace/gctx-test/speed-test.js` 12/12 PASS — 뷰포트 우선·80 배치·동시성 4·숨김/노출 복구·짧은 페이지 1요청·개수 불일치/500 분할·429 비분할·캐시 450 유지.
  - `shared-engines-test.js` 4/4 PASS — Apple·Papago·ZenChat 뷰포트 우선+숨김 제외+동시성 1, Edge 분할 재시도.
  - `google-live.js` PASS / `omlx-test.js` 46/46 PASS / `autosite-test.js` PASS / `papago-check.js` PASS / `apple-check.js` SKIP(로컬 브리지 꺼짐).
  - 회귀: translate-units·quality-pack·corpus-check·loading-test·token-tail·inline-code·menu-meta·menu-meta-state 모두 PASS.
- **Phase C**: 엣지 동시성 4·배치 80/8,000 채택(A/B 개선). 파파고·애플·ZenChat·oMLX는 뷰포트 우선·숨김 제외·캐시 2,000 공통 적용(동시성 유지: 파파고/애플/ZenChat 1, oMLX 2). oMLX 회귀 46/46 PASS.
- **문서**: `docs/global-context-menu.md`, `docs/CHANGELOG.md` 갱신. 버전 0.1.52는 작업 트리의 사용자 PLAN(`PLAN_v0.1.52_quality-compare.md`)과 번호가 겹쳐 0.1.53 사용.

## [NEXT]
- 사용자 Safari 실기 확인: 긴 영문 페이지에서 우클릭 → `한국어로 번역` 체감 속도·첫 화면 표시, 숨김 탭/접힌 메뉴를 열었을 때 번역 채워짐, 429 없음 확인.
