# PLAN v0.1.2 — selection-popbar

## 목표
- 항목 축소: 복사 유지, 검색은 DuckDuckGo만, 나머지·번역 삭제.

## 변경
- `src/selection-popbar.user.js` v0.1.1 → v0.1.2 (패치만 증가).
- `actions`: 복사 + DuckDuckGo(`https://duckduckgo.com/?q=`) 2개로 축소.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 드래그 시 복사·DuckDuckGo 2개 표시, DuckDuckGo 새탭 검색 확인
