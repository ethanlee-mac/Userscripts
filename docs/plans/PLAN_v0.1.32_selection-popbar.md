# PLAN v0.1.32 — selection-popbar

## 목표
- 사전 실패 폴백 링크를 ko.wiktionary로 변경.

## 변경
- `src/selection-popbar.user.js` v0.1.31 → v0.1.32 (패치만 증가).
- `openDict()` 폴백 링크 `https://ko.wiktionary.org/wiki/{단어}`.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 실패 시 ko.wiktionary 새탭
