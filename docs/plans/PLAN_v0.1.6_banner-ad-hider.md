# PLAN v0.1.6 — banner-ad-hider

- 작성일: 2026-12-25
- 대상: `src/banner-ad-hider.user.js`

## 변경 1줄
- Adsterra Social Bar가 `html`/`body` 직속에 주입하는 전체 화면 고정 광고 iframe(`#container-<hex>` / `.container-<hex>`)을 자동으로 감지해 숨긴다.

## 영향 3줄
- 참조 지점: `scanFloatingPopups()` 후보 선택자(`html > iframe` 추가), 신규 `isInjectedAdFrame()`·`INJECTED_FRAME_RE`, `@version`·`VERSION` 상수.
- 정본 위치: `docs/banner-ad-hider.md`, `docs/CHANGELOG.md`, `docs/plans/PLAN_v0.1.6_banner-ad-hider.md`, `src/banner-ad-hider.user.js`.
- 예외 조항: 없음 — `@grant none`, 단일 파일 Plain JS, DOM 화면 숨김만 수행(네트워크 요청 차단 없음), 최상위 프레임만.

## 진단 (downsub.com "축하합니다!" 카운트다운 팝업)
- downsub.com `main.js` Footer 컴포넌트는 첫 사용자 상호작용(`pointerdown`/`touchstart`/`keydown`/`scroll`/`mousemove`) 뒤 `localStorage ds_exp_ads`가 `on`이면 3초 후 `https://bellnewyork.org/14/dee4f2455ab43dc9f44a5f28fcc0dfe7`(Adsterra Social Bar) 스크립트를 footer에 추가한다.
- WebKit 재현(`ds_exp_ads=on` + 클릭): `bellnewyork.org` → `accountut.com` → `cdn.show-creative1.com`/`cdn.bittenjuxtaposition.com` 크리에이티브가 로드되며, `html` 직속 자식으로 `<iframe id="container-dee4f2455ab43dc9f44a5f28fcc0dfe770487" class="container-dee4f2455ab43dc9f44a5f28fcc0dfe770487" width="1000px" height="1000px" style="display:block; border:medium; position:fixed; z-index:2147483646; max-width:100%; margin:auto; width:100%; height:100%; inset:0px 0px auto;">`가 추가되고 그 안에 전면 광고(스크린샷의 `축하합니다! 00:13` 크리에이티브)가 렌더된다.
- 기존 `scanFloatingPopups()`는 ① `fullScan` 후보가 `body > iframe`만 조회해 `html > iframe`을 놓치고 ② `isFloatingAdPopup()`이 화면 90% 이상 크기·모서리 고정만 허용해 전면 iframe을 제외한다.

## 구현
- `scanFloatingPopups()` 후보에 `html > iframe` 추가.
- `isInjectedAdFrame(el)` 추가: `IFRAME` + 부모가 `document.documentElement`/`body` + `id` 또는 class 토큰이 `/^container-[0-9a-f]{20,}$/i` + `src` 없음/`about:blank` + computed `position:fixed` + `z-index >= 1000`이면 광고 주입 프레임으로 판정, `hideNodeLogged(el, 'injected-frame', '광고 네트워크 주입 iframe 숨김')`.
- `@version`·`VERSION`을 `0.1.6`으로 갱신.

## 검증
- `node --check src/banner-ad-hider.user.js`
- `_workspace/bah-test/test.js`에 Adsterra iframe 목 케이스 추가(동적 삽입 시 hidden, 일반 iframe·`container-` 아닌 고정 요소 유지).
- 실제 downsub.com WebKit 재현(`ds_exp_ads=on` + 클릭 후 14초): 주입 iframe `display:none`, 페이지 본문·폰트·다운로드 UI 유지, `[BAH]` 로그 확인.
- 기존 74개 bah 테스트 회귀 통과.
- Safari 실기 확인은 사용자 몫.
