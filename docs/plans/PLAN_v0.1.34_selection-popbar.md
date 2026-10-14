# PLAN v0.1.34 — selection-popbar

## 목표
- 상시 하단 버튼 없이 페이지 번역 실행: `>>` 드롭다운에 `페이지 번역`/`원문 복원` 통합. 단독 `page-translator` 스크립트 삭제.

## 변경
- 수정: `src/selection-popbar.user.js` v0.1.33 → v0.1.34 (`ptrState`·`runPageTranslate`·`edgeBatch`·`pageIsKoreanPage` 추가, `dropItems`에 항목 추가).
- 삭제: `src/page-translator.user.js` (v0.1.1까지 존재, 상시 버튼 방식 폐기).
- 갱신: `docs/selection-popbar.md` (living doc), `docs/page-translator.md`는 통합 포인터로 유지.

## 설계
- Edge 배치 API 직접 호출 (외부 라이브러리 없음, `from=` 빈값=자동감지). 40노드/4000자 배치 순차, 원문 Map 보관 후 토글 복원.
- 한국어 페이지는 플래시 후 스킵. spop 자체 UI 노드 제외. 실행 중 재클릭 무시.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 드래그→>>→페이지 번역→원문 복원 / 한국어 페이지→스킵 (툴바 팝업 1회 후)
