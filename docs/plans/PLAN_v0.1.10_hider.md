# PLAN v0.1.10 — hider: Reddit 배너 이미지 설정 오탐 수정

## 변경 1줄
v0.1.9의 커스텀 엘리먼트 태그 토큰 검사에서 `banner`/`promo` 같은 비광고성 토큰을 제거해 Reddit 설정 페이지의 배너 이미지 UI가 숨지 않게 한다.

## 영향 3줄
- 참조 지점: `src/hider.user.js`의 `hasAdTagName()`·`AD_TOKEN_RE`/`AD_STRICT_TOKEN_RE`·`scanAdCustomElements()`, `docs/hider.md`, `docs/CHANGELOG.md`.
- 규칙/정본: `docs/hider.md` 광고 커스텀 엘리먼트 절, `AGENTS.local.md` §8(`@version` 0.1.10 ↔ PLAN v0.1.10), 단일 파일·`@grant none`·ES5 스타일 유지.
- 예외: `shreddit-ad-post`처럼 `ad`/`sponsor`/`promoted` 토큰이 있는 광고 태그는 계속 숨김. `shreddit-profile-banner`·`faceplate-banner`·`banner-controller` 같은 일반 UI는 유지.

## [DONE]
- `hasAdTagName()`을 엄격 토큰(`AD_STRICT_TOKEN_RE`) 기준으로 전환. `_workspace/bah-test/reddit-test.js`에 `shreddit-profile-banner`·`faceplate-banner`·`banner-controller`·`rpl-alert-banner` 유지 회귀 추가 — 15/15 PASS, `node --check` PASS. Safari 실기 확인 대기.
