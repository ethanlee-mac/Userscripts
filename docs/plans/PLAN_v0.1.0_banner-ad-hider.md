# PLAN v0.1.0 — banner-ad-hider

- 날짜: 2026-12-23
- 스크립트: `src/banner-ad-hider.user.js`
- 버전: `0.1.0` (신규)

## 요청 / 배경

- Safari에는 uBlock Origin Lite가 있어 배너 광고가 가려지지만, 그 외 브라우저·환경에는 막아 주는 것이 없어 유저스크립트가 필요하다.
- 클리앙 모바일 글 하단처럼 `AD` 배지가 붙은 네이티브 배너, 표준 광고 슬롯을 사이트 공통으로 숨긴다.
- 사용자 지시로 `AGENTS.local.md`의 YouTube 광고 처리 한정 규칙(§6.1)을 제거한다.

## 변경 1줄

`banner-ad-hider.user.js` 신규 추가 — 자동 광고 감지(표준 선택자 + 배지 카드)와 `Alt+클릭` 수동 숨김, 사이트별 기억.

## 설계

- **메타**: `@match *://*/*`, `@run-at document-start`, `@grant none`. 단일 파일·빌드 없음·네트워크 요청 차단 없음(화면에서만 숨김).
- **자동 감지 1 — 표준 선택자**: `ins.adsbygoogle`, Google 광고 iframe(`google_ads_iframe`·`aswift_`·`doubleclick.net`·`googlesyndication.com`), Naver 광고(`#naverAd`·`.naver_ad`·`naverads`), Kakao AdFit(`ins.kakao_ad_area`·`adfit`), `div-gpt-ad`, `data-ad-slot` 등. `adoptedStyleSheets`(미지원 시 `<style>`)로 document-start부터 숨겨 깜빡임을 줄인다.
- **자동 감지 2 — 배지 카드**: 텍스트가 `AD`·`광고`·`Sponsored`·`스폰서`·`Promoted`·`협찬` 등 짧은 배지를 찾아, 크기·구조를 보수적으로 확인한 뒤 가장 가까운 광고 카드/래퍼를 숨긴다. 검색창·댓글에도 쓰이는 `.ad_banner` 같은 넓은 클래스는 사용하지 않는다.
- **빈 래퍼 정리**: 광고 요소를 숨긴 뒤 내용이 숨은 광고·스크립트뿐인 상위 래퍼만 추가로 숨긴다.
- **수동 보완**: `Alt+클릭`으로 클릭한 배너 카드를 숨기고 host별 CSS 선택자를 `localStorage: bah.manual.v1`에 저장한다. `Alt+Shift+클릭`은 현재 사이트의 수동 규칙을 초기화한다. 저장소를 못 쓰면 현재 문서 메모리에서만 동작한다.
- **동적 처리**: `MutationObserver`(디바운스)로 늦게 삽입되는 광고를 처리하고, DOM 준비 후 초기 스캔을 1회 수행한다. 처리한 요소는 `data-bah`/`.bah-hidden`으로 표시해 반복 작업을 피한다.
- **UI**: 숨김/초기화 시 우하단 짧은 토스트(`[BAH]` 콘솔 로그 포함).

## 영향 3줄

- 참조: `src/banner-ad-hider.user.js` 신규 / `AGENTS.local.md` §3 구조 추가·§6.1 삭제.
- 정본: `docs/banner-ad-hider.md`, 이 PLAN, `docs/CHANGELOG.md`, `README.md`, `README.ko.md`.
- 예외 없음 — `@grant none`, 기존 스크립트 미수정, untracked 사용자 스크립트 2개 제외.

## 검증

- `node --check src/banner-ad-hider.user.js`
- `_workspace/bah-test/test.js` (Playwright WebKit 목 페이지): 표준 슬롯 숨김, `AD` 배지 카드 숨김, 검색/댓글 오탐 없음, `Alt+클릭` 숨김·새로고침 유지, `Alt+Shift+클릭` 초기화, MutationObserver 동적 광고 숨김.
- 실제 클리앙 모바일·데스크톱 HTML 로컬 로드 확인(광고 슬롯 숨김 + 검색/댓글 유지).
- Safari 실기 확인은 사용자 몫.
