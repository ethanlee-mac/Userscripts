# PLAN v0.1.24 — selection-popbar

## 목표
- 드롭다운 항목명 `한국어로 번역` → `번역…` (짧게 + 레이어 열림 예고).

## 변경
- `src/selection-popbar.user.js` v0.1.23 → v0.1.24 (패치만 증가).
- `dropItems()` 라벨 변경.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 신 라벨 존재·구 라벨 잔재 0건
- [ ] 수동: >> 드롭다운에 `번역…` 표시
