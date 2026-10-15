# PLAN v0.1.22 — global-context-menu

## 목표
- `어둡게 보기` 추가 (invert 강제 다크 토글, 사이트별 기억).

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.21 → v0.1.22.
- `ITEMS`: `dark-mode` (`밝게 보기`/`어둡게 보기` 토글). 메뉴 4항목.
- `html.gctx-dark{filter:invert(1) hue-rotate(180deg)}`. img·video·picture·canvas와 우리 UI(`[data-gctx-ui]`)는 재반전으로 원색.
- `localStorage gctx-dark`로 사이트별 기억, init 시 조용히 복원.
- `docs/global-context-menu.md` 기능 번호 재정렬 (중복 3/4 → 1~9).
- 수정 중 `];` 중복 syntax 오류 1건 → `node --check`로 확인 후 수정.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 흰 배경 사이트에서 반전·이미지 원색·재방문 자동 적용·메뉴 라벨 토글 (툴바 팝업 1회 후)
