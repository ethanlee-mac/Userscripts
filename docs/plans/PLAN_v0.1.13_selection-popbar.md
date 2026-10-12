# PLAN v0.1.13 — selection-popbar

## 목표
- 번역 항목 클릭 여파(mouseup·selectionchange → refresh)가 레이어를 즉시 닫던 문제 수정.

## 변경
- `src/selection-popbar.user.js` v0.1.12 → v0.1.13 (패치만 증가).
- v0.1.12에 mouseup/mousedown UI-내-클릭 제외 가드 추가됨 (툴바 팝업·페이지 새로고침 후 적용).
- `refresh()`: 레이어가 열려 있고 현재 선택이 번역 원문과 같으면 레이어 유지 후 복귀 (바 재표시 안 함). 진짜 새 선택일 때만 레이어 닫고 바 표시.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 번역 클릭 → `refresh: same selection, keep layer` → fetch 완료 후 번역문 표시, 바 재등장 없음
