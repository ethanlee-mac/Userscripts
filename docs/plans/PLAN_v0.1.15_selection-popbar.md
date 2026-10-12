# PLAN v0.1.15 — selection-popbar

## 목표
- v0.1.14에서 잘못 제거한 소스/타겟 언어 선택 복구. 메뉴명은 `한국어로 번역` 유지.

## 변경
- `src/selection-popbar.user.js` v0.1.14 → v0.1.15 (패치만 증가).
- 레이어 헤더에 [소스 ▾(자동감지 기본)]→[번역 ▾(한국어 기본)] + 감지 표시 복구. 언어 목록에 러시아어 추가 (한·영·일·중·러).
- `XLATE_NAMES` → `XLATE_LANGS` + `xlateName()`으로 통합.
- `runXlate()`: 소스 auto면 `detectLang()` 판정, 타겟은 선택값. 변경 시 재번역.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 구조 검사: 셀렉트·러시아어·메뉴명 존재, 구 잔재 0건
- [ ] 수동: 러시아어→`감지: 러시아어 → 한국어`, 타겟 영어로 변경 시 `ru|en` 재번역
