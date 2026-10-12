# PLAN v0.1.14 — selection-popbar

## 목표
- 가짜 자동감지(한/영 휴리스틱) + 언어 선택 UI 제거. `한국어로 번역` 단일 동작으로.
- 러시아어 등 비영어 원문이 에코되던 문제 수정 (문자 체계 판정으로 정확한 langpair 전달).

## 변경
- `src/selection-popbar.user.js` v0.1.13 → v0.1.14 (패치만 증가).
- `dropItems()`: `한국어로 번역` 단일 항목.
- 신규 `detectLang()`: 문자 체계 다수결 (한글→ko, 키릴→ru, 가나→ja, 한자→zh-CN, 그 외→en). `hasHangul`/`xlatePair`/`XLATE_LANGS` 삭제.
- 레이어 헤더에서 select 제거 → `한국어로 번역` + `감지: X` 표시.
- `runXlate()`: `pair = detect + '|ko'` 고정. 한국어 원문이면 그대로.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 잔재 검사: 구 식별자 0건. 감지 하네스 8건 통과 (러·영·한·혼합·일·중한·한자·한)
- [ ] 수동: 러시아어 드래그→`pair=ru|ko`→한국어 결과
