# PLAN v0.1.16 — global-context-menu

## 목표
- 메뉴 2항목 분리 (일반 / 같이 보기). 구글 새탭 항목 삭제 (리전 차단 실측).

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.15 → v0.1.16.
- `ITEMS`: `page-translate` (툴팁 OFF) + `page-translate-side` (툴팁 ON). `translateMode(side)`로 통합, `sideView` 플래그.
- 삭제: `open-google`·`openLink`·`googleUrl`. 차단 토스트는 링크 없이 `인페이지 번역 차단됨`.
- 상태바 완료 문구에 모드 표시 (`번역됨 (같이 보기)`).
- 갱신: `docs/global-context-menu.md` (living doc).

## 설계
- 실측: `translate.goog` 프록시가 "your region에서 불가" → 구글 우회는 한국에서 무용. CSP 차단 사이트는 인페이지 불가 고지.
- 툴팁 적용부는 `sideView` 게이트 1줄.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [x] google/openLink 잔재 0건
- [ ] 수동: 2항목 분리·같이 보기 호버·차단 토스트 (툴바 팝업 1회 후)
