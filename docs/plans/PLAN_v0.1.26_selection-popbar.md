# PLAN v0.1.26 — selection-popbar

## 목표
- 사이트 `a:hover` 색상이 검색 링크에만 새어들어 호버 모양이 달라지던 문제 수정.

## 변경
- `src/selection-popbar.user.js` v0.1.25 → v0.1.26 (패치만 증가).
- 바·드롭다운·레이어의 `.spop-btn` 전 상태에 ID 셀렉터 + `!important` (색상·밑줄·호버 배경).
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] CSS 하드닝 규칙 존재
- [ ] 수동: 해당 사이트에서 검색 호버 시 흰색 유지 확인
