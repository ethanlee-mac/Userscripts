# PLAN v0.1.12 — selection-popbar

## 목표
- 콘솔 로그로 확인된 `ko|ko` 에코 버그 수정 (한글 드래그 시 번역 미수행).
- 레이어 가시성 진단 로그 + CSS 호환성 강화.

## 변경
- `src/selection-popbar.user.js` v0.1.11 → v0.1.12 (패치만 증가).
- `openXlate()`: 번역 언어 기본값을 `ko` 고정이 아닌 감지된 원문 반대로 (`hasHangul` → `en`, 아니면 `ko`). 드롭다운 약속(한국어→영어)과 일치.
- 레이어 CSS `inset:0` → `top/left/right/bottom:0` 명시.
- 레이어 표시 직후 `getComputedStyle` display/visibility + bounding rect 로그 (`layer check:`).
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 로직 하네스: 기본 타깃 방향, inset 제거, layer check 존재
- [ ] 수동: 한글 드래그→`pair=ko|en` + 영문 결과, `layer check: display=flex` 확인
