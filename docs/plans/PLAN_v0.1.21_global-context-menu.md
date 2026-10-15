# PLAN v0.1.21 — global-context-menu

## 목표
- 메뉴 `(새창)` 중복 항목 제거. 새창 진입은 레이어 푸터로 일원화.

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.20 → v0.1.21.
- `ITEMS`: `mobile-view-popup` 삭제 → 메뉴 3항목 (번역 2 + 구분선 + 모바일 1).
- 유지: `openMobilePopup`·팝업 툴바·판 표시는 레이어 푸터 `새 창으로 열기` 경로로 동작.
- 실측 반영: etoland는 레이어에서 표시 이상·새창 정상, 수동 iOS UA로 모바일판 확인. clien은 레이어 정상. UA 수동 전환이 천장.
- 갱신: `docs/global-context-menu.md` (living doc).

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 메뉴 3항목·레이어→푸터 새창 진입·팝업 툴바 (툴바 팝업 1회 후, 팝업 허용)
