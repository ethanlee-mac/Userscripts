# PLAN v0.1.16 — selection-popbar

## 목표
- 언어 목록 5개 → 25개 확대 (MyMemory langpair 코드).
- 감지 표시 두 줄 랩 제거: 감지 결과를 소스 셀렉트의 자동감지 옵션에 표시.

## 변경
- `src/selection-popbar.user.js` v0.1.15 → v0.1.16 (패치만 증가).
- `XLATE_LANGS` 25개 (한·영·일·중간번체·러·독·프·서·이·葡·화·베·태·인니·터·폴·우·아·힌·스웨·체·루·그리스·히브리).
- 감지 텍스트 줄 삭제. `runXlate()`가 자동감지 옵션 라벨을 `자동감지 (중국어)` 형식으로 갱신. 수동 선택 시 원래대로.
- 백엔드 변경 없음 (MyMemory 유지, 구글은 실패 시 폴백 링크만).
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 구조 검사: titleWrap 단일, 구 잔재 0건, 25개 언어, MyMemory 유지·구글 백엔드 없음
- [ ] 수동: 헤더 한 줄, 자동감지 옵션에 감지 언어 표시, 타겟 변경 재번역
