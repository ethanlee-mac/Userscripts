# PLAN v0.1.15 — global-context-menu

## 목표
- 원문 같이 보기 1안: 호버 툴팁 (네이티브 title).

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.14 → v0.1.15.
- 적용 시 단일 텍스트 자식 부모에 원문을 `title`로 설정 (`titled` Set 추적, 기존 title 있으면 스킵).
- 복원 시 설정한 `title`만 제거.
- 갱신: `docs/global-context-menu.md` (living doc).

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 번역문 호버→원문 툴팁·복원 후 title 제거 (툴바 팝업 1회 후)
