# PLAN v0.1.0 — selection-popbar

## 목표
- PopClip 기본형 신규: 텍스트 선택 시 플로팅 바 (복사+검색+번역).

## 변경
- 신규: `src/selection-popbar.user.js` v0.1.0 (전역, document-start, grant none).
- 신규: `docs/selection-popbar.md` (living doc).

## 설계
- `mouseup`+`selectionchange` 감지 → Range rect 배치 → `mousedown` 차단으로 선택 유지 → 실행 후 숨김.
- input/textarea·편집영역 제외 (좌표·비밀번호 문제).

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 드래그/키보드 선택·上下 배치·input 제외·닫힘 5케이스 (툴바 팝업 1회 후)
