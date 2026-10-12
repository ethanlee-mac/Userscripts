# PLAN v0.1.30 — selection-popbar

## 목표
- 사전을 새탭 링크에서 인레이어 뜻풀이로 변경 (Wiktionary 1순위).

## 변경
- `src/selection-popbar.user.js` v0.1.29 → v0.1.30 (패치만 증가).
- `dictUrl()` 삭제 → `dictShowable()` 게이트로 교체. `사전` 항목이 레이어(`openDict`)를 염.
- 신규: `stripHtml`·`dictTextFromWiki`(언어 선택·en·첫 섹션 폴백, 품사3·뜻3 상한)·`fetchWiki`·`dictTextFromDev`·`fetchDev`(영어 전용)·`runDict`·`openDict`.
- 레이어 모드 분리: 번역 모드(셀렉트 표시·원문/번역문·구글 링크) ↔ 사전 모드(셀렉트 숨김·단어/뜻풀이·Wiktionary 링크). 푸터 복사 버튼은 모드별 결과 복사.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 파서 하네스 (위키 선택·폴백·HTML 제거·상한·dev 파서·게이트)
- [ ] 수동: 영어 단어→뜻풀이, 한국어→Wiktionary 한국어 섹션, 없는 단어→실패 문구+링크
