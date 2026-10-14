# PLAN v0.1.11 — global-context-menu

## 목표
- 아이콘·메뉴 클릭 시 포커스 스틸 방지 (입력창 포커스 유지).

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.10 → v0.1.11.
- 아이콘·메뉴 컨테이너 `mousedown`에 `preventDefault` 추가, 아이콘 `tabIndex = -1`.
- 갱신: `docs/global-context-menu.md` (living doc).

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 입력창 포커스 유지 확인 (툴바 팝업 1회 후)
