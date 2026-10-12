# PLAN v0.1.11 — selection-popbar

## 목표
- 실행 중 버전 확인 수단을 콘솔 타이밍과 무관하게 제공 (`__spopVersion`).

## 변경
- `src/selection-popbar.user.js` v0.1.10 → v0.1.11 (패치만 증가).
- `globalThis.__spopVersion = VERSION` (콘솔에서 `__spopVersion` 입력 시 확인).
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 콘솔에 `__spopVersion` 입력 → `"0.1.11"` 확인
