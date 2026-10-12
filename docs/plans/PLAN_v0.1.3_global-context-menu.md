# PLAN v0.1.3 — global-context-menu

## 목표
- 메뉴를 복사·검색·열기 드롭다운 구조로 개편 + 보호 해제 기본 탑재.

## 변경
- `src/global-context-menu.user.js` v0.1.2 → v0.1.3 (패치만 증가).
- `buildItems` 섹션 → `buildGroups` 행 구조 (복사 ▸ / 검색 ▸ / 열기 ▸ / 보호 해제 / 새로고침).
- 검색은 Duck 단일 항목.
- 서브 레이어(`gctx-sub`): 행 옆 표시, 우측 넘치면 좌측. 행 클릭 토글.
- 보호 해제: `contextmenu·selectstart·copy·cut·dragstart` window 캡처 stopPropagation 토글 + `user-select` 강제 CSS + 인라인 핸들러 정리. 메뉴에 `보호 해제(✓)` 행 상시.
- `docs/global-context-menu.md` 현행 갱신.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 칩→메뉴→복사▸ 옆 레이어 / 검색▸ Duck / 보호 해제 ON 후 막힌 페이지 복사·우클릭
