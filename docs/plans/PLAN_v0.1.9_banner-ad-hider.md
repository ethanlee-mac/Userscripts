# PLAN v0.1.9 — banner-ad-hider (Reddit Shreddit 커스텀 엘리먼트 광고 감지)

## 요청
- Reddit 글 `https://www.reddit.com/r/opencode/comments/1yty7u9/iceman_more_like_claude_man/` 중간(본문과 댓글 입력창 사이)에 Airbnb 가입 프로모션 카드가 노출된다.
- 스크린샷에는 `광고`/`Promoted` 배지가 보이지 않고 일반 카드처럼 렌더링된다.

## 원인
- Reddit Shreddit은 피드·댓글 중간 광고를 `shreddit-ad-post`·`shreddit-comments-page-ad`처럼 태그명에 `ad` 세그먼트가 들어간 커스텀 엘리먼트로 렌더링한다(스크린샷 카드는 별도 배지 없이 일반 카드처럼 보임).
- v0.1.8은 `AUTO_SELECTORS`(클래스/속성/iframe), 배지 텍스트, id/class 토큰(`isAdLike`)만 검사해 태그명 기반 커스텀 엘리먼트 광고를 감지하지 못했다.
- Reddit 실페이지는 JS 챌린지로 headless WebKit에서 광고 DOM을 직접 캡처하지 못해 공개 필터·알려진 Shreddit 태그 기준과 모의 DOM으로 검증했다.

## 변경 1줄
- `banner-ad-hider` v0.1.9 — 커스텀 엘리먼트 태그명 세그먼트에 `ad`/`sponsor`/`promoted` 토큰이 있는 광고 호스트(예: `shreddit-ad-post`)를 자동 숨김 대상으로 감지한다.

## 영향 3줄
- 참조: `src/banner-ad-hider.user.js`의 `AUTO_SELECTORS`/후보 판별·태그 검사 지점, 신규 커스텀 엘리먼트 태그 토큰 검사, `@version`/`VERSION`.
- 정본: `docs/banner-ad-hider.md`, `docs/CHANGELOG.md`, `docs/plans/PLAN_v0.1.9_banner-ad-hider.md`.
- 예외: `@grant none` 유지, DOM 숨김만 수행(네트워크 차단 없음), 사이트명 하드코딩 없이 커스텀 엘리먼트 토큰 규칙으로 처리.

## 구현
- `hasAdNameTokens(raw)` — id/class의 camelCase·구분자 분리 후 `AD_TOKEN_RE` 검사. 기존 `isAdLike()`와 새 태그/속성 검사가 공유한다.
- `hasAdTagName(el)` — 하이픈이 포함된 커스텀 엘리먼트 태그명(SVG 제외 아님, 태그 전체 세그먼트 검사)에 `ad`·`ads`·`advert`·`sponsor`·`promoted`·`banner`·`promo` 등 광고 토큰이 있으면 true. `my-address-card`의 `address`나 `shreddit-post`는 통과하지 않는다.
- `hasAdDataMarker(el)` — `data-testid`/`data-test-id`/`data-before-content`/`data-ad-type` 값을 엄격 토큰 `AD_STRICT_TOKEN_RE`(`ad`·`ads`·`advert`·`advertisement`·`sponsor`·`promoted` 등)로 검사해 사이트 자체 프로모션 UI 오탐을 줄인다(Reddit `data-before-content="advertisement"` 포함).
- `scanAdCustomElements(root)` — `processAuto(root)`에서 호출. 루트 및 서브트리의 `*` 중 custom tag 또는 testid 후보를 모아 `SKIP_TAGS`·`STOP_WRAPPER_TAGS`·보호 콘텐츠·`main`/`[role="main"]` 품은 레이아웃 래퍼를 제외하고 `hideNodeLogged(el, 'ad-element', '광고 엘리먼트 숨김')`로 숨긴다. `cleanupWrappers`가 빈 광고 래퍼를 정리한다.
- `@version`·`VERSION`을 `0.1.9`로 갱신, `@description`에 광고 커스텀 엘리먼트 추가. `@grant none`·단일 파일 Plain JS·DOM 화면 숨김만(네트워크 차단 없음)·사이트명 하드코딩 없음 유지.
- 테스트: `_workspace/bah-test/test.js`에 Reddit Shreddit 모의 DOM 11건 추가(`shreddit-ad-post`, `shreddit-comments-page-ad`, `data-testid="ad-slot"`, `data-before-content="advertisement"`, 지연 추가 `shreddit-ad-post` 숨김 / `shreddit-post`, `data-before-content="comments"`, `my-address-card`, `data-testid="read-more"`, `main` 품은 레이아웃 래퍼 유지 / 오류 없음). 버전 확인 0.1.9 갱신.
- [NEXT] Safari 실기 확인: 툴바 팝업 1회 열어 v0.1.9 반영 후 Reddit 글 새로고침 → 중간 Airbnb 카드 사라짐, 콘솔 `[BAH]` 로그에 `광고 엘리먼트 숨김 [ad-element]: shreddit-...` 확인. 남으면 카드의 `outerHTML` 앞부분(태그/속성) 회신.

## 검증
- `node --check src/banner-ad-hider.user.js` PASS.
- `_workspace/bah-test/test.js` **116 PASS / 9 FAILED** — 신규 custom ad element 검사 11/11 PASS. FAILED 9개는 clien 모바일·데스크톱 임시 픽스처 환경 문제(v0.1.8 HEAD에서도 동일).
- 실제 Reddit 페이지 headless WebKit 캡처는 Reddit JS 챌린지로 차단됨(광고 DOM 미확인). Safari 실기 미확인 — 사용자 확인 필요.
