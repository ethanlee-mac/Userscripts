# PLAN v0.1.25 — selection-popbar

## 목표
- 버튼(`<button>`)과 링크(`<a>`)의 호버 모양 불일치 수정.

## 변경
- `src/selection-popbar.user.js` v0.1.24 → v0.1.25 (패치만 증가).
- `.spop-btn`에 `font-family:inherit;line-height:inherit;margin:0;-webkit-appearance:none;appearance:none` 추가 (UA 기본값 정규화).
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 복사·검색·>> 호버 모양 동일 확인
