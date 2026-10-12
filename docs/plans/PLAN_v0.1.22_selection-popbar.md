# PLAN v0.1.22 — selection-popbar

## 목표
- 바 배치 변경: 포인터 좌상단(바 우하단=포인터) → 포인터 우상단(바 좌하단=포인터).

## 변경
- `src/selection-popbar.user.js` v0.1.21 → v0.1.22 (패치만 증가).
- `placeBarAtPointer()`: `lx = px + 4`, 우측 넘침 시 `lx = px - bw - 4`로 뒤집음.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 배치 하네스 4건 (우상단·뒤집음·좌측·하단)
- [ ] 수동: 복사 버튼이 포인터 바로 옆에 뜨는지 확인
