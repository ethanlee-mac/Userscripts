# PLAN v0.1.54 — global-context-menu: 뷰포트 우선 단계 장벽 제거(파이프라인)

## 변경 1줄
뷰포트 우선 번역에서 보이는 그룹 수가 동시성보다 적을 때 남는 워커로 아래 그룹을 바로 시작하도록 단계 장벽을 없애, 느린 요청 하나가 전체 번역을 막지 않게 한다.

## 영향 3줄
- 참조 지점: `src/global-context-menu.user.js`의 `translateNodes()` 그룹 스케줄러(`runGroups`·`firstGroups`/`laterGroups`·`allGroups`), `@version`·`VERSION`, `_workspace/gctx-test/speed-test.js`·`reddit-ab.js`, `docs/global-context-menu.md`·`docs/CHANGELOG.md`.
- 정본/규칙: `docs/global-context-menu.md` 병렬 배치 절, `docs/CHANGELOG.md`, `AGENTS.local.md` §8(0.1.54 ↔ PLAN v0.1.54), `@grant`·`@inject-into content`·배치/동시성 상한 유지.
- 예외/제약: oMLX는 기존 2단계 동작 유지(로컬 서버 테스트 기준), 보이는 그룹은 큐 선두로 우선순위 유지, 동시성 상한(구글·엣지 4, 기타 1, oMLX 2)은 그대로라 429 위험 증가 없음. 실패 시 분할 재시도·중단 경로 유지.

## 배경
- note.com 긴 글 실측에서 보이는 문단이 13단위(그룹 1개)뿐일 때 Google 요청 하나가 1.5~1.7초로 튀면, v0.1.53은 "보이는 그룹 완료 → 나머지 시작" 장벽 때문에 나머지 341단위가 그 요청을 다 기다린 뒤에야 시작했다.
- 구글·엣지 동시성은 4인데 보이는 그룹이 1~3개면 워커가 놀게 된다. 큐 순서(보이는 그룹 → 나머지)만 유지하고 워커가 빈 자리를 바로 채우면 우선순위는 지키면서 장벽을 없앨 수 있다.

## 범위
1. `translateNodes()`에서 oMLX를 제외한 엔진은 `allGroups`(보이는 그룹 먼저 + 나머지)를 단일 큐로 `runGroups(allGroups)` 1회 실행. oMLX는 기존 `runGroups(firstGroups).then(runGroups(laterGroups))` 유지.
2. 그룹 로그·진행 표시(`groups=`,`group done n/N`) 유지.
3. `speed-test.js`에 파이프라인 동시 출발 검증 추가(보이는 그룹 1개가 느려도 나머지 그룹이 같은 시각에 출발, 동시성 상한 4 유지).
4. 실제 note.com 긴 글에서 v0.1.53 vs v0.1.54 A/B + 기존 회귀(omlx-test·shared-engines-test·autosite 등) PASS 확인.

## 검증
- `node --check src/global-context-menu.user.js`
- 신규 Mock 테스트: 보이는 그룹 1개 + 느린 응답(예: 900ms)일 때 나머지 그룹이 t0에서 함께 출발하고 총 완료가 장벽 버전보다 단축되는지.
- `omlx-test.js`(46/46 유지, 뷰포트 2단계 순서 유지), `speed-test.js`(12/12+신규), `shared-engines-test.js`, `google-live.js`, `autosite-test.js`, `papago-check.js` 및 회귀 PASS.
- 실 note.com 글 A/B는 Google 응답 지연 변동을 함께 기록.
- Safari 실기 확인은 사용자.

## 결과
- `translateNodes()`에서 `eng === 'omlx'`만 기존 `runGroups(firstGroups).then(runGroups(laterGroups))`를 유지하고, 그 외 엔진은 `runGroups(allGroups)` 단일 큐로 변경.
- 테스트: `node --check` PASS, `speed-test.js` 13/13 PASS(신규 `pipeline: spare workers start rest while slow visible group is in flight` — 보이는 그룹 1개 700ms 지연 중 나머지 4그룹이 250ms 내 출발, `maxInflight=4`), `shared-engines-test.js` 4/4, `omlx-test.js --mock-only` PASS, `autosite-test.js` PASS.
- 실 note.com 긴 글 A/B(실 Google, WebKit, v0.1.53 baseline): v0.1.53 1,052ms / 1,009ms, v0.1.54 920ms / 992ms. 두 회차 모두 보이는 13단위 요청이 ~320~380ms로 정상이어서 장벽 효과가 드러나지 않았고 차이는 오차 범위. 스파이크 시 최악 지연이 개선되는 구조로, 상시 지연 변화는 없음. 요청 수 6·노드 358·실패 0 동일.
- Safari 실기 확인은 사용자 대기.

## [NEXT]
- Safari 툴바 팝업으로 v0.1.54 반영 후 note.com 긴 글에서 번역 확인(체감·429 없음).
