# PLAN v0.1.24 — global-context-menu

## 목표
- `모바일 창으로 보기` 아래 구분선 추가 (보기→화면 그룹 분리).

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.23 → v0.1.24.
- `ITEMS`: `{ sep: true }` (`sep-view`)를 모바일 항목 뒤에 추가. 메뉴: 번역 2 + 구분선 + 모바일 + 구분선 + 어둡게 + 읽기폭.
- 갱신: `docs/global-context-menu.md` (living doc).

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 구분선 2개·5버튼 확인 (툴바 팝업 1회 후)
