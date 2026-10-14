# PLAN v0.1.2 — page-translator

## 목표
- 상시 버튼 제거 → 우클릭 호출 독립 스크립트. 페이지 단위 한국어 판정 제거 (혼합 페이지 오차단). CSP 차단 사이트 새탭 폴백.

## 변경
- 신규(재생성): `src/page-translator.user.js` v0.1.2 (전역, document-idle, grant none).
- 갱신: `docs/page-translator.md` (living doc).

## 설계
- `contextmenu` 캡처 감지, `preventDefault` 없이 커스텀 메뉴만 커서 위쪽에 표시 (`y-h-10`, 위 공간 없으면 아래). 6초 자동 숨김.
- 페이지 게이트 삭제, 노드 단위 `koreanHeavy`만 유지. `old.reddit` 실측: lang=en-US·화면 한국어 0자 → 이전 오탐은 로그인 한국어 UI 등 혼합 페이지가 유력.
- 레딧 실측: same-origin/redditstatic 성공 vs edge/google 실패 → CSP `connect-src` 차단 확정. 실패 시 구글 번역 새탭 링크 토스트.

## 검증
- [x] `node --check src/page-translator.user.js`
- [x] 레딧 CSP·Edge/GTX API 실측 (브라우저 컨텍스트 fetch)
- [ ] 수동: 우클릭 번역→복원·차단 토스트·ESC/스크롤 숨김 (툴바 팝업 1회 후)
