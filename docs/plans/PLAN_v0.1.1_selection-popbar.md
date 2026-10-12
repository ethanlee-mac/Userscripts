# PLAN v0.1.1 — selection-popbar

## 목표
- 복사 버튼 파랑 강조 제거. 전 버튼 균일 스타일.

## 변경
- `src/selection-popbar.user.js` v0.1.0 → v0.1.1 (패치만 증가).
- `actions` 복사 항목 `act` 플래그 삭제, `spop-act` CSS·클래스 분기 삭제.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 드래그 시 5개 버튼 균일 표시 확인
