# PLAN v0.1.29 — selection-popbar

## 목표
- >> 드롭다운에 네이버 사전 추가 (단어 조회용).

## 변경
- `src/selection-popbar.user.js` v0.1.28 → v0.1.29 (패치만 증가).
- 신규 `dictUrl()`: 한 줄·40자 이내·한영일중에만 네이버 사전 URL (국어·영한·일한·중항). 그 외·긴 글·러어 등은 항목 미표시.
- `dropItems()`: 번역… + 조건부 사전 (링크 새탭).
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 사전 하네스 9건 (4개 언어·러 제외·긴 글·개행·빈 값)
- [ ] 수동: 단어 드래그→사전 표시·새탭, 긴 글→사전 없음
