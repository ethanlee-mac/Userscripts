# PLAN v0.1.2 — global-context-menu

## 목표
- 칩이 네이티브 메뉴(OS 레벨, 항상 웹콘텐츠 위)에 가려져 안 보이는 문제 수정.

## 변경
- `src/global-context-menu.user.js` v0.1.1 → v0.1.2 (패치만 증가).
- `showChip` 위치: 커서 아래(+10/+12) → 커서 위(-10/-h-10). 상단 엣지에서만 커서 아래 폴백.
- `docs/global-context-menu.md` 현행 갱신.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 우클릭 시 네이티브 메뉴 위쪽에 `⚡ 빠른 메뉴` 칩이 보이는지
