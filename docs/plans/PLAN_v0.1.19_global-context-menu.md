# PLAN v0.1.19 — global-context-menu

## 목표
- 모바일 항목 2개로 분리: `모바일 창으로 보기` (레이어) · `모바일 창으로 보기 (새창)` (팝업+툴바).

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.18 → v0.1.19.
- `ITEMS`: `mobile-view` (레이어, `openMobile`) + `mobile-view-popup` (새창, `openMobilePopup(mvW, mvH)`). 새창 안에서는 둘 다 비활성.
- 새창: `window.open(url, 'gctx-mobile-WxH', ...)` 이름 재사용(중복 창 방지). 팝업은 `window.name` 정규식으로 감지 → `#gctx-mvbar` 툴바 주입 (프리셋·실측치수·가로/세로·✕). `body` 상단 여백으로 가림 방지.
- 크기: `resizeTo(w + (outerW-innerW), h + (outerH-innerH))` 크롬 보정 → 콘텐츠 영역이 프리셋과 일치. 로드 300ms 후 1회 자동 보정. 치수는 실측 `innerWidth × innerHeight` 표시, `resize` 시 갱신. 가로 토글은 세로 기준 유지 + 표시만 swap.
- 레이어 푸터 `새 창으로 열기` → `openMobilePopup(현재크기)` 재사용.
- 번역 수집·`inUI` 제외에 팝업 바 ID 추가. 팝업에서도 컨텍스트 메뉴·번역 정상 동작.
- 갱신: `docs/global-context-menu.md` (living doc).

## 설계
- `window.name`은 opener만 지정, 일반 탭은 빈 문자열이라 오탐 없음. SPA 내부 이동 시 이름 유지 → 툴바 유지.
- 탭으로 열린 경우·최소창 클램프는 브라우저 제한 → 실측 표시로 정직하게 노출.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 메뉴 4항목·레이어·새창(프리셋 선택 시 창 크기 변경+실측 일치·가로·✕)·새창 내 항목 비활성 (툴바 팝업 1회 후, 팝업 허용)
