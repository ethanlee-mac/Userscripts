# PLAN v0.1.31 — selection-popbar

## 목표
- 비영어 단어가 영어 풀이로만 나오던 문제 수정 (키 불일치 + ko판 미사용).

## 변경
- `src/selection-popbar.user.js` v0.1.30 → v0.1.31 (패치만 증가).
- `wikiKeysFor()`: zh-CN → zh/cmn 별칭. `WIKI_HOST`: 모국어판 매핑.
- `dictTextFromWiki(data, langs)`: 우선순위 키 배열로 선택.
- `runDict()` 체인: en판 해당언어 → 모국어판 → ko판(한국어 풀이) → 영어만 dictionaryapi → 실패 문구.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 체인 하네스 (키 별칭·兼容 zh 선택·ko 풀이·en 폴백 표시)
- [ ] 수동: 兼容 → 한국어 풀이, 영어 단어 → 뜻풀이
