# PLAN v0.1.6 — banner-ad-hider

- 작성일: 2026-12-25
- 대상: `src/banner-ad-hider.user.js`

## 변경 1줄
- 사이트 이름과 무관하게 ① `html`/`body` 직속에 주입되는 고정·고z-index·빈 src 광고 iframe/래퍼와 ② 퍼스트파티 이미지에 외부 제휴/광고 링크를 건 배너(표준 배너 크기·`nofollow`/추적 파라미터 조합)를 자동으로 감지해 숨긴다.

## 영향 3줄
- 참조 지점: `scanFloatingPopups()` 후보 선택자(`html > iframe`, `html > div/section/aside` 추가), 신규 `isInjectedAdFrame()`·`isInjectedAdWrapper()`·`isNamedInjectedAdFrame()`·`isBlankSrcFrame()`·`isFixedHighZ()`·`hasSiteContent()`, 신규 `scanAffiliateBanners()`·`isExternalHref()`·`isStandardBannerSize()`·`AFFILIATE_LINK_SELECTOR`·`AFFILIATE_TRACKING_RE`·`AD_BANNER_SIZES`·`AD_MEDIA_HINT_RE`, `@version`·`VERSION` 상수.
- 정본 위치: `docs/banner-ad-hider.md`, `docs/CHANGELOG.md`, `docs/plans/PLAN_v0.1.6_banner-ad-hider.md`, `src/banner-ad-hider.user.js`.
- 예외 조항: 없음 — `@grant none`, 단일 파일 Plain JS, DOM 화면 숨김만 수행(네트워크 요청 차단 없음), 최상위 프레임만.

## 진단 (downsub.com "축하합니다!" 카운트다운 팝업 + Aiarty 배너)
- downsub.com `main.js` Footer 컴포넌트는 첫 사용자 상호작용(`pointerdown`/`touchstart`/`keydown`/`scroll`/`mousemove`) 뒤 `localStorage ds_exp_ads`가 `on`이면 3초 후 `https://bellnewyork.org/14/dee4f2455ab43dc9f44a5f28fcc0dfe7`(Adsterra Social Bar) 스크립트를 footer에 추가한다.
- WebKit 재현(`ds_exp_ads=on` + 클릭): `html` 직속 자식으로 `<iframe id="container-<37hex>" class="container-<37hex>" style="display:none; ... position:fixed; z-index:2147483646; width:100%; height:100%">`가 먼저 삽입됐다가 몇 초 뒤 `display:block`으로 켜지며 그 안에 전면 광고(`축하합니다! 00:13`)가 렌더된다. 같은 방식은 Adsterra Social Bar를 쓰는 다른 사이트에서도 동일하게 나타난다.
- downsub.com 홈의 Aiarty 배너는 `<a href="https://www.aiarty.com/ai-denoise-image/?ttref=..." rel="nofollow"><picture><img src="/img/banner-aiarty-video.jpg" width="728" height="90" alt="Upscale Images to 4K Free"></picture></a>` 구조의 퍼스트파티 이미지 + 외부 제휴 링크(표준 728×90 배너)다.
- 기존 `scanFloatingPopups()`는 ① `body > iframe`만 조회해 `html > iframe`을 놓치고 ② `isFloatingAdPopup()`이 화면 90% 이상 크기·모서리 고정만 허용해 전면 iframe을 제외하며 ③ 이미지 전용 외부 제휴 배너를 감지하지 못했다.

## 구현
- `scanFloatingPopups()` 후보에 `html > iframe, html > div, html > section, html > aside` 추가.
- `isInjectedAdFrame(el)`: `IFRAME` + 부모가 `html`/`body` + `src` 없음/`about:blank` + computed `position:fixed` + `z-index >= 1000`이면 숨김. `container-<20자 이상 hex>` 이름 규칙은 즉시 판정하고, 이름이 달라도 같은 구조면 폼·본문을 품지 않은 경우 광고 주입 오버레이로 판정한다. `display:none`으로 먼저 삽입 후 켜는 변형도 삽입 시점에 잡도록 크기 검사는 하지 않는다.
- `isInjectedAdWrapper(el)`: `html`/`body` 직속 고정·고z-index `div`/`section`/`aside`가 빈 src iframe만 품고 사이트 콘텐츠(폼·본문)가 없으면 숨김.
- `scanAffiliateBanners(root)`: 이미지 전용 외부 링크 + (`nofollow`/`sponsored` 또는 추적 파라미터) + 표준 배너 크기(728×90 등 IAB 규격 또는 4:1 이상 와이드) 또는 (추적 파라미터 + 배너/광고 힌트 + 200×40 이상)이면 링크를 숨기고 빈 래퍼를 정리한다. 내부 링크·작은 아이콘 링크·추적/rel 없는 일반 외부 이미지 링크는 유지한다.
- `@version`·`VERSION`을 `0.1.6`으로 갱신.

## 검증
- `node --check src/banner-ad-hider.user.js`
- `_workspace/bah-test/test.js` **90/90 PASS**: Adsterra iframe 모의 케이스(이름 규칙 유무, `about:blank`, `display:none` 후 표시, 래퍼 div, 일반 고정 iframe·낮은 z-index·`src` 있음·폼 품은 모달 유지) + Aiarty 제휴 배너 모의 케이스(숨김 및 래퍼 정리, 작은 외부 아이콘·내부 링크·일반 외부 이미지 링크 유지) + 기존 회귀.
- 실제 downsub.com WebKit 재현(`ds_exp_ads=on` + 클릭 후 20초): 주입 iframe `display:none`·`data-bah="injected-frame"`, Aiarty 배너 `data-bah="affiliate-banner"` 및 래퍼 `affiliate-banner-wrapper` 숨김, 페이지 본문·입력창 유지, `[BAH]` 오류 없음.
- Safari 실기 확인은 사용자 몫.
