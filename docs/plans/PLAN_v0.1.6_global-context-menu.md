# PLAN v0.1.6 — global-context-menu

## 목표
- 드래그 선택 전용으로 축소. 메뉴 3행(복사·검색·>>) + >>만 옆 드롭다운(복사·검색).

## 변경
- `src/global-context-menu.user.js` v0.1.5 → v0.1.6 (패치만 증가).
- 삭제: 번역·페이지 번역·열기·보호 해제·새로고침·링크·이미지·영상·빈공간 처리, `buildGroups`·`overflowItems`·`toggleUnlock` 잔재 일괄 제거.
- `onContextMenu`: 선택 텍스트 있을 때만 칩 표시, 없으면 네이티브만.
- 주행 고정: 복사(선택 복사) · 검색(Duck) · >>(옆 레이어에 복사·검색).
- `docs/global-context-menu.md` 현행 갱신.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 드래그 후 우클릭(칩→복사·검색·>>) / >> 옆 드롭다운 / 선택 없이 우클릭(네이티브만)
