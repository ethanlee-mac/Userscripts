# PLAN v0.1.55 — global-context-menu: 자동 번역 사이트별 엔진 선택

## 변경 1줄
자동 번역 사이트 목록의 각 사이트에 번역 엔진 선택(기본=전역 엔진 / 구글·엣지·파파고·젠챗·애플·oMLX)을 추가해, 사이트마다 다른 엔진으로 자동 번역할 수 있게 한다.

## 영향 3줄
- 참조 지점: `src/global-context-menu.user.js`의 `CFG_DEFAULT.autoSites`·`cfgMerge`·`cfgAutoSites`·`autoSiteMatch`·`engineId`·설정 패널 `사이트 자동 번역` 섹션, `_workspace/gctx-test/autosite-test.js`, `docs/global-context-menu.md`·`docs/CHANGELOG.md`.
- 정본/규칙: `docs/global-context-menu.md` 설정·사이트 자동 번역 절, `docs/CHANGELOG.md`, `AGENTS.local.md` §8(0.1.55 ↔ PLAN v0.1.55), `@version`·`VERSION` 0.1.55, `@grant`·`@inject-into content` 유지.
- 예외/제약: 기존 `autoSites`(호스트 문자열 배열)와 하위 호환 — 새 저장 키 `autoSiteEngines`(host→engine)는 선택한 사이트만 보관, 미지정·삭제 사이트는 전역 엔진. 기존 캐시 키는 엔진 포함이라 충돌 없음. 자동 번역 등록 외 동작·네트워크 차단 변경 없음.

## 배경
- v0.1.48 사이트 자동 번역은 등록한 호스트에 들어가면 전역 `bridge.engine`으로 번역한다.
- 사용자가 사이트별로 품질이 다른 엔진(예: note.com은 엣지, 나머지는 구글)을 쓰고 싶어 한다.

## 범위
1. 설정 정규화: `autoSiteEngines` 는 `autoSites` 에 등록된 호스트 중 유효한 엔진 값만 유지.
2. `engineId()`: 현재 호스트와 일치하는 자동 번역 사이트(하위 도메인 포함, 가장 구체적인 호스트 우선)에 엔진이 지정돼 있으면 그 엔진, 없으면 전역 `bridge.engine`.
3. 설정 UI `사이트 자동 번역` 목록 각 행에 엔진 `<select>`(기본 (전역 엔진) + 6개 엔진) 추가. 삭제 시 매핑도 정리. 안내 문구 갱신.
4. `autosite-test.js`: 저장 전 draft·저장 후 GM/localStorage에 `autoSiteEngines` 유지, 삭제 시 정리, 사이트별 지정 엔진(전역 젠챗 + 사이트 애플) 실제 요청 포트 확인, 기존 자동 번역 테스트 유지.

## 검증
- `node --check src/global-context-menu.user.js`
- `autosite-test.js` 전체 PASS, 기존 회귀(`speed-test.js`, `shared-engines-test.js`, `omlx-test.js --mock-only`, `menu-meta*`, `loading-test.js`) PASS.
- Safari 실기 확인은 사용자.

## 결과
- `CFG_DEFAULT.autoSiteEngines = {}`, `cfgAutoSiteEngines(v, sites)` 정규화, `cfgMerge` 병합.
- `autoSiteHost(host)`(하위 도메인 포함 최장 일치) 추가, `engineId()` 가 사이트별 지정 엔진 우선 → 없으면 전역 `bridge.engine`.
- 설정 `사이트 자동 번역` 각 사이트 행에 엔진 `<select>`(기본 (전역 엔진) + 6개) 추가, 삭제 시 매핑 제거, 안내 문구 갱신.
- 검증: `node --check` PASS, `autosite-test.js` 40 PASS(선택 UI 노출·변경 상태·저장 `autoSiteEngines` GM/localStorage·잘못된/미등록 매핑 폐기·전역 젠챗 + 사이트 애플 8794 요청 확인), 회귀 `speed-test.js`·`shared-engines-test.js`·`loading-test.js`·`menu-meta.js`·`menu-meta-state.js`·`translate-units.js`·`omlx-test.js --mock-only` PASS.
- Safari 실기 확인은 사용자 대기.

## [NEXT]
- Safari 툴바 팝업으로 v0.1.55 반영 후 설정 → 사이트 자동 번역에서 사이트별 엔진 선택·저장 확인.
