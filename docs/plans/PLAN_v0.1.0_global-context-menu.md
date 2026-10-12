# PLAN v0.1.0 — global-context-menu

## 목표
- 전역 우클릭 커스텀 메뉴 신규. 선택텍스트·링크·이미지·영상 문맥별 복사+검색.

## 변경
- 신규: `src/global-context-menu.user.js` v0.1.0 (`@match *://*/*`, `document-start`, `grant none`).
- 신규: `docs/global-context-menu.md` (living doc).

## 설계
- `contextmenu` 캡처 리스너 1회 등록, 중복가드 `__gctxLoaded`.
- 문맥 수집 → 섹션 빌드 → 고정 div 렌더 → 뷰포트 보정.
- Shift/Alt+우클릭·입력창은 네이티브 유지 (탈출구).
- 복사/열기 모두 폴백 포함 (클립보드·팝업 차단 대비).

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 선택/링크/이미지/빈공간/Shift/입력창 6케이스 (Safari Userscripts, 전체 웹사이트 허용 후 툴바 팝업 1회 열기)
