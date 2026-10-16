# PLAN v0.1.25 — global-context-menu

## 목표
- 메뉴가 위로만 쌓여 맨 위 항목까지 이동이 길던 문제 완화 (중간 앵커 + 2열 랩).

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.24 → v0.1.25.
- `showMenu`: 하단 앵커(`y - h - 10`) → 중간 앵커(`y - h/2`, 화면 끝 클램프). 최대 이동 h → h/2.
- 아이콘 클릭 시 우클릭 원점이 아닌 아이콘 클릭점(`ev.clientX/Y`) 기준 앵커 (2홉 동선 낭비 제거).
- `WRAP_AT = 7`: 실행 버튼 7개 이상이면 `gctx-2col` 2열 그리드 랩 (구분선은 전폭). `max-height: min(70vh, 420px)` + 스크롤로 높이 캡.
- `CURSOR_INSET = 16`: 메뉴 좌변을 커서 왼쪽으로 16px 파고들어 가로 이동 최소화.
- 갱신: `docs/global-context-menu.md` (living doc).

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [x] 앵커 수식 시뮬레이션 (h=180/350 × y=100/400/700): 기존 최대 190/360 → 변경 후 90/175, 화면 끝 클램프 확인
- [ ] 수동: 우클릭→아이콘→메뉴 중앙 앵커 확인, 항목 7개 이상 시 2열 랩 확인 (툴바 팝업 1회 후)
