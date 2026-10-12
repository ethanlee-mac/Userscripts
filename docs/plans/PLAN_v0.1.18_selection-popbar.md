# PLAN v0.1.18 — selection-popbar

## 목표
- 긴 번역문에서 카드가 밀리고 잘리던 문제 수정. 원문·번역문 영역별 스크롤.

## 변경
- `src/selection-popbar.user.js` v0.1.17 → v0.1.18 (패치만 증가).
- `.spop-xbody`: 전체 스크롤 → flex 컬럼 고정 (헤더·푸터 고정).
- `.spop-xorig`: 최대 90px 자체 스크롤 유지. `.spop-xres`: 남은 공간 + 자체 스크롤.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] CSS 검사: body flex 고정, 원문/번역문 영역 스크롤
- [ ] 수동: 긴 글 번역 시 헤더·푸터 고정 + 영역별 스크롤
