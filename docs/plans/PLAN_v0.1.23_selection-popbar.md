# PLAN v0.1.23 — selection-popbar

## 목표
- 바 좌하단=포인터 → 복사 버튼 중심=포인터 바로 위로 변경.

## 변경
- `src/selection-popbar.user.js` v0.1.22 → v0.1.23 (패치만 증가).
- `placeBarAtPointer()`: 첫 버튼(복사) 실측 폭으로 중심 계산 (`4 + offsetWidth/2`), 뒤집음 제거·클램프만.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 배치 하네스 3건 (복사 중심 정렬·우측 클램프·아래 폴백)
- [ ] 수동: 위로 올리면 복사에 닿는지 확인
