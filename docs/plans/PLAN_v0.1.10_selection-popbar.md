# PLAN v0.1.10 — selection-popbar

## 목표
- 로그를 유튜브(`[YTSub]`) 방식 고정 태그 + 버전 병기로 변경. 콘솔 필터 `[SPOP]`.

## 변경
- `src/selection-popbar.user.js` v0.1.9 → v0.1.10 (패치만 증가).
- `log()`: `'[SPOP ' + VERSION + ']'` → `'[SPOP] v' + VERSION` (태그 고정, 버전 별도 토큰).
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 콘솔 `[SPOP]` 필터에 `v0.1.10 loaded` 스탬프 확인 → 구버전 실행 여부 판정
