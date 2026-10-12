# PLAN v0.1.7 — selection-popbar

## 목표
- >> 드롭다운 위치 수정: 우정렬 → 좌정렬 (버튼 바로 아래).

## 변경
- `src/selection-popbar.user.js` v0.1.6 → v0.1.7 (패치만 증가).
- `toggleDrop()`: `lx = ar.right - dw` → `lx = ar.left` (뷰포트 클램프 유지). 우측 넘침 시에만 클램프로 당김.
- 주석 "우측 정렬" → "좌측 정렬".
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: >> 클릭 시 드롭다운이 버튼 바로 아래 좌정렬로 표시
