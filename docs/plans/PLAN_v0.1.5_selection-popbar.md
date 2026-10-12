# PLAN v0.1.5 — selection-popbar

## 목표
- 바 3행 구조 (복사·Duck·>>) + >> 드롭다운에 번역 2종. 검색 새탭 보장. 우클릭 메뉴 삭제 일원화.

## 변경
- `src/selection-popbar.user.js` v0.1.2 → v0.1.5 (패치만 증가).
- 바: 복사(버튼) · Duck(진짜 링크 `target=_blank`, 항상 새탭) · >>(상시 표시).
- `dropItems()`: 추가 기능 한 줄씩 등록 구조. 현재 번역(선택→ko) · 페이지 번역(전체→ko) — 사용자 직접 지시 항목.
- `toggleDrop`: >> 버튼 바로 아래 우측 정렬, 아래 넘치면 위로.
- `window.open` 폴백 삭제 (팝업 차단 시 현재 페이지 바뀌던 문제 제거).
- 삭제: `src/global-context-menu.user.js`, `docs/global-context-menu.md` (PLAN 기록은 `docs/plans/` 보관).
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 드래그→복사·Duck·>> / >> 드롭다운(번역·페이지 번역) / Duck 새탭 + 기존 페이지 유지
