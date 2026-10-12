# PLAN v0.1.3 — selection-popbar

## 목표
- 바 3행 고정 (복사·Duck·>>) + >> 아래 드롭다운(복사·Duck). 검색은 진짜 링크로 항상 새탭.
- 우클릭 메뉴(`global-context-menu`) 삭제 — 드래그 바로 일원화.

## 변경
- `src/selection-popbar.user.js` v0.1.2 → v0.1.3 (패치만 증가).
- 바: 복사(버튼) · Duck(진짜 링크 `target=_blank`) · >>(드롭다운 토글).
- 신규 `spop-drop`: 바 아래 레이어, 아래 넘치면 위로. 항목 복사·Duck.
- `window.open` + `location.href` 폴백 삭제 → `<a target=_blank rel=noopener>`로 교체 (팝업 차단 시 현재 페이지 바뀌던 문제 원천 제거).
- 삭제: `src/global-context-menu.user.js`, `docs/global-context-menu.md` (PLAN 기록은 `docs/plans/`에 보관).
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 드래그→복사·Duck·>> / >> 드롭다운 / Duck 클릭 새탭 + 기존 페이지 유지
