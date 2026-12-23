# PLAN v0.1.5 — banner-ad-hider

- 작성일: 2026-12-23
- 대상: `src/banner-ad-hider.user.js`

## 변경 1줄
- MediaFire 파일 다운로드 페이지에서 다운로드 영역이 광고로 오인돼 숨겨지는 오탐을 수정한다.

## 영향 3줄
- 참조 지점: `AUTO_SELECTORS`/`AUTO_LIST`, `isProtectedContent()`·`containsProtectedContent()`, `isAdLike()`, `canHideWrapper()`, `scanBadges()`.
- 정본 위치: `docs/banner-ad-hider.md`, `docs/CHANGELOG.md`, `docs/plans/PLAN_v0.1.5_banner-ad-hider.md`, `src/banner-ad-hider.user.js`(`@version 0.1.5`).
- 예외 조항: `AGENTS.local.md` §4 — `@grant none`, 단일 파일 Plain JS, 네트워크 차단 없이 DOM 숨김만 수행하며 MediaFire 다운로드 영역은 보존한다.

## 진단 (실제 페이지 WebKit 조회)
- URL: `https://www.mediafire.com/file/yf5h65ws5g4b37k/Fates+of+Ort+v1.4.1-56484+GOG+macOS.dmg/file`
- v0.1.4 주입 시 다운로드 박스가 `class="ads dl-box"`여서 자동 CSS `[class~="ads"]:not(.adn)`에 매칭돼 `display:none !important`가 걸렸고, 빈 래퍼 정리까지 부모 `div.center`를 함께 숨김(`div.ads.dl-box` → `div.center` `bah-hidden`). 실제 다운로드 버튼(`#downloadButton`, `#download_link`)이 화면에서 사라짐.
- `.ads`는 MediaFire 페이지 레이아웃 클래스에 넓게 쓰이므로(예: `main.mf-dlr.page.ads-alternate.ads-enabled`) 호스트 단위로 클래스 토큰 선택자를 끄는 것이 안전하다.

## 구현
- `IS_MEDIAFIRE_HOST = /(^|\.)mediafire\.com$/i` 추가. Gmail과 동일하게 `AUTO_LIST`에서 `[class~="ad"]:not(.adn)`·`[class~="ads"]:not(.adn)`를 제외한다.
- `isProtectedContent(el)`: Gmail `.adn` / MediaFire `.dl-box, #download_link, #downloadButton, .dl-btn-form`과 그 하위 요소를 보호. 기존 Gmail 전용 분기를 공통 헬퍼로 정리.
- `containsProtectedContent(el)`: MediaFire 보호 조상을 품은 래퍼(`div.center` 등)는 오탐 숨김 대상에서 제외.
- `isAdLike()`·`canHideWrapper()`·`scanBadges()`에서 보호 콘텐츠 제외. 표준 `google_ad_unit` GPT 슬롯은 계속 숨김.
- `@version`·`VERSION`을 `0.1.5`로 갱신.

## 검증
- `node --check src/banner-ad-hider.user.js` 통과.
- Playwright WebKit `_workspace/bah-test/test.js` **74/74 PASS** — MediaFire 모의 DOM에서 `.ads.dl-box`, `.center`, `#download_link`, `#downloadButton` visible 유지 + `#div-gpt-ad-1-wrapper` hidden, 기존 69개 회귀 유지.
- 실제 MediaFire 페이지 WebKit 주입 재확인: 숨김 노드는 `div#div-gpt-ad-*-wrapper.google_ad_unit` 5개뿐, `#download_link`·`#downloadButton` 표시(버튼 위치 140px, 폭 250px).
- Safari 실기 확인은 사용자 몫.
