# PLAN v0.1.37 — selection-popbar

## 목표
- `읽기` 버튼을 검색 뒤(맨 뒤, `>>` 앞)로 이동.

## 변경
- 수정: `src/selection-popbar.user.js` v0.1.36 → v0.1.37.
- `buildBar` 순서: 복사 · [이동] · 검색 · 읽기 · >>.
- 갱신: `docs/selection-popbar.md` (living doc, v0.1.38에서 최종 반영).

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 바 순서 확인 (v0.1.38과 함께 검증)
