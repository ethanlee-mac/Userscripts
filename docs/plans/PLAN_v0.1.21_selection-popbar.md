# PLAN v0.1.21 — selection-popbar

## 목표
- 표시 지연 0.5초 → 0.2초.

## 변경
- `src/selection-popbar.user.js` v0.1.20 → v0.1.21 (패치만 증가).
- `SHOW_DELAY = 500` → `200`.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 뗀 뒤 0.2초 후 표시 체감
