# PLAN v0.1.20 — selection-popbar

## 목표
- 드래그 중 팝업 금지 + `mouseup` 0.5초 후 표시 + 포인터 좌상단 배치.

## 변경
- `src/selection-popbar.user.js` v0.1.19 → v0.1.20 (패치만 증가).
- `showBar()` → `buildBar()` + `placeBarCenter()`(키보드용, 기존 방식) + `placeBarAtPointer()`(바 우하단=포인터, 클램프).
- `isDown` 추적: 드래그 중 `selectionchange` 무시. `mouseup` 좌표 저장 후 500ms 뒤 `refreshMouse()`로 표시, 새 `mousedown`에 취소.
- `inUI()`로 바·드롭다운·레이어 내 클릭 통합 판정 (mouseup/mousedown/touchend).
- 터치: `touchstart`/`touchend`도 동일 지연 표시.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 배치 하네스 4건 (중앙·좌상단·우측·하단 클램프) + 구조 검사
- [ ] 수동: 드래그 중 미표시, 뗀 뒤 0.5초 후 포인터 좌상단에 표시
