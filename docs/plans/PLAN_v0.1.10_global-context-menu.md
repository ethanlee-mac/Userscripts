# PLAN v0.1.10 — global-context-menu

## 목표
- 아이콘·메뉴 항목 1클릭 무반응 버그 수정 (글리프 텍스트 클릭이 self-dismiss로 씹힘).

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.9 → v0.1.10 (`inUI` 순회를 `parentElement`→`parentNode`로).
- 갱신: `docs/global-context-menu.md` (living doc).

## 설계
- 클릭 타겟이 글리프 텍스트 노드면 `parentElement`가 `undefined`라 루프가 즉시 탈출 → `inUI=false` → 문서 `mousedown` 핸들러가 `hideAll()`로 아이콘을 숨기고 `click`이 소실. `parentNode` 순회로 전 노드 타입 대응.
- 아이콘 클릭=메뉴 열기 유지 (승인 없는 즉시실행 변경 없음).

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [x] 모의 노드 대조 (글리프 클릭 구=false·신=true)
- [ ] 수동: 아이콘 글리프 정중앙 1클릭→메뉴, 항목 글자 위 1클릭→실행 (툴바 팝업 1회 후)
