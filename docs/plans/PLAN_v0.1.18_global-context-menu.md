# PLAN v0.1.18 — global-context-menu

## 목표
- 모바일 창 상단바: `가로 ⟳`·`✕` 오른쪽 정렬.

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.17 → v0.1.18.
- 회전 버튼에 `gctx-mrot` 클래스 + `margin-left:auto` (flex 우측 밀착). `✕`는 그 뒤에 붙음.
- 갱신: `docs/global-context-menu.md` (living doc).

## 설계
- 상단바 flex 구조 유지, CSS 1줄 추가. 동작 변경 없음.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 모바일 창 상단바에서 프리셋·치수는 좌측, 가로·✕는 우측 (툴바 팝업 1회 후)
