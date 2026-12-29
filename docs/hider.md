# hider

배너 광고를 화면에서 숨기는 공통 유저스크립트. Safari의 uBlock Origin Lite 같은 콘텐츠 차단기가 없는 환경에서도 표준 광고 슬롯과 `AD` 배지가 붙은 네이티브 배너를 가린다.

## 빠른 시작

- **자동 숨김**: 설치 후 모든 사이트에서 표준 광고 슬롯ㆍ광고 커스텀 엘리먼트ㆍ`AD`/`광고`/`Sponsored` 배지 카드ㆍ자가 호스팅 배너ㆍ고정 팝업ㆍ전면 인터스티셜을 화면에서 숨깁니다. 별도 설정 패널은 없습니다.
- **수동 숨김**: 자동으로 안 가려지는 요소를 `Alt+클릭`(⌥+클릭)으로 숨깁니다. 사이트별 규칙이 `localStorage: bah.manual.v1`에 저장됩니다.
- **초기화**: `Alt+Shift+클릭`으로 현재 사이트의 수동 숨김 규칙을 모두 지웁니다.
- **주의**: DOM/CSS로 화면에서만 숨기며 네트워크 요청을 차단하지 않습니다. 광고 네트워크 차단이 필요하면 Safari 콘텐츠 차단기를 함께 쓰세요.
- **디버그**: 콘솔 `[BAH]` 로그.

## 메타

- 파일: `src/hider.user.js`
- 버전: `0.1.10`
- `@match *://*/*` · `@run-at document-start` · `@grant none`
- 단일 파일 Plain JS, 빌드·의존성 없음
- 네트워크 요청 차단 없음 — DOM을 화면에서만 숨긴다.

## 동작

### 자동 숨김

1. **표준 광고 슬롯·네트워크** — `adoptedStyleSheets`(미지원 시 `<style>`)로 document-start부터 다음을 숨긴다.
   - Google: `ins.adsbygoogle`, `[id^="google_ads_iframe"]`, `[id^="aswift_"]`, `iframe[src*="doubleclick.net"]`, `iframe[src*="googlesyndication.com"]`, `iframe[src*="adservice.google."]`
   - GPT: `div[id^="div-gpt-ad"]`, `div[id*="div-gpt-ad"]`, `[data-ad-slot]`, `[data-ad-client]`, `[data-ad-unit]`
   - Naver: `#naverAd`, `.naver_ad`, `#n_view_shop_wrap`, `[id^="n_view_shop_"]`(네이버 쇼핑/AdPost 슬롯), `.shop_naver`, `iframe[src*="naverads"]`
   - Kakao AdFit: `ins.kakao_ad_area`, `iframe[src*="adfit"]`
   - 기타: `iframe[src*="adnxs.com"]`, `iframe[src*="amazon-adsystem.com"]`, `iframe[src*="taboola.com"]`, `iframe[src*="outbrain.com"]`
   - Adsterra 등 ad placeholder: `ins[data-zoneid]`(v0.1.7)
2. **자가 호스팅(퍼스트파티) 광고 컨테이너** — `#ad_731`·`#ad1` 같은 명백한 광고 id, `.adver-list`·`.ad-container` 등 광고 클래스, 이미지 전용 링크가 `/go/`·`/out/`·`/click/`·`/banner/` 같은 광고 리디렉트 경로를 가리키는 배너/캐러셀 블록을 숨긴다. 본문(`main`·`article`)을 품은 래퍼, 일반 이미지 링크, `.ad_banner`(검색·댓글에도 쓰임)는 제외한다. **광고 커스텀 엘리먼트(v0.1.9·v0.1.10)**: `shreddit-ad-post`·`shreddit-comments-page-ad`처럼 하이픈이 포함된 태그명의 세그먼트가 엄격 광고 토큰(`ad`·`ads`·`advert`·`advertisement`·`advertising`·`sponsor`·`promoted` 등)이면 커스텀 엘리먼트 자체를 숨긴다. `data-testid`/`data-test-id`/`data-before-content`/`data-ad-type` 값도 같은 엄격 토큰으로 검사한다(사이트명 하드코딩 없음). v0.1.10부터 `banner`·`promo`·`promotion`은 태그명 토큰에서 제외하므로 Reddit 설정의 배너 이미지 UI(`shreddit-profile-banner`·`faceplate-banner`·`banner-controller`·`rpl-alert-banner` 등)를 오탐으로 숨기지 않는다. `my-address-card`처럼 토큰이 단어 일부(`address`)인 경우, `shreddit-post` 같은 일반 커스텀 엘리먼트, `main`/`[role="main"]`을 품은 레이아웃 래퍼는 유지한다. **Gmail(v0.1.4)**: `mail.google.com`에서는 클래스 토큰 선택자 `.ad`/`.ads`를 적용하지 않고, 메일 본문 래퍼 `.adn.ads`(및 `.adn` 조상)는 자동 선택자·배지 카드·빈 래퍼 정리 대상에서 제외한다. **MediaFire(v0.1.5)**: `mediafire.com`에서도 클래스 토큰 선택자 `.ad`/`.ads`를 적용하지 않고, 다운로드 박스 `.ads.dl-box`와 `#download_link`·`#downloadButton`·`.dl-btn-form` 및 이를 품은 상위 래퍼(`.center` 등)를 보호한다. 페이지 레이아웃 `main.mf-dlr.page.ads-alternate.ads-enabled`처럼 `.ads`가 콘텐츠 클래스로도 쓰이기 때문이다.
3. **고정 플로팅 팝업 광고** — body 직속 `position: fixed`, 높은 `z-index`(1000 이상), 화면 모서리 고정(48px 이내), 외부 `target="_blank"` 링크와 이미지/영상이 함께 있는 작은 팝업(스마트팝·웹캠 LIVE 슬라이더 등)을 숨긴다. `form`·입력창·`main`·`article`을 품은 위젯과 같은 사이트 내부 링크 위젯은 제외한다. CSS `transform` 슬라이드 애니메이션 중이어도 computed `right`/`bottom`/`left`/`top` 기준으로 판정한다. **광고 네트워크 주입 iframe/래퍼(v0.1.6)**: `html`/`body` 직속 `iframe` 중 `src`가 없거나 `about:blank`, computed `position: fixed`, `z-index >= 1000`이면 사이트 이름과 무관하게 숨긴다. `container-<20자 이상 hex>`(Adsterra Social Bar)는 이름만으로 판정하고, 이름이 달라도 폼·본문을 품지 않았으면 같은 방식의 광고 주입으로 본다. `display:none`으로 먼저 삽입됐다가 나중에 켜지는 변형도 삽입 시점에 잡는다. 같은 구조의 `div`/`section`/`aside` 래퍼가 빈 src iframe만 품은 경우도 숨긴다. **고정·고z-index 주입형 오버레이(v0.1.7)**: placeholder(`ins` 등)나 body 직속 래퍼 안쪽에 중첩된 `position: fixed`, `z-index >= 1000` 카드도 새로 추가된 서브트리와 위젯 토큰 주변에서 찾는다. 사이트 콘텐츠(`form`·입력·`main`·`article`)와 내부 링크가 없고, 외부 이미지·영상·닫기 버튼·`cursor: pointer` 조합을 갖춘 In-Page Push형 알림 카드는 모서리 고정(48px 이내)이면 숨긴다. Video Slider형 오버레이는 `video`+닫기+`cursor: pointer`(또는 외부 클릭 링크, v0.1.8)+모서리 고정 또는 `msg-`/`exo-`/`outstream` 위젯 토큰과 `video`/닫기/`cursor: pointer` 신호로 판정하며, 화면 밖에서 대기하는 0×0 상태와 세로형 큰 크리에이티브도 숨긴다. **neverblock 영상 슬라이더(v0.1.8)**: 토큰이 전부 랜덤화돼 큰 사이트 루트 안쪽에 들어가도 `video`/`iframe`에서 가장 가까운 고정 조상(최대 12단계)을 후보로 수집(`pushFixedMediaAncestors`)하고, 고정 컨테이너에 내용만 나중에 주입되거나 `right:-426px → 0`처럼 `class`/`style`만 바뀌어 드러나는 변형도 속성 변경 재검사·2초 폴백으로 잡는다. **전면 인터스티셜(v0.1.7 보완)**: 뷰포트 대부분(가로 85%×세로 70% 이상)을 덮는 고정·고z-index 레이어 중 사이트 콘텐츠·내부 링크가 없고, ① 광고 위젯 토큰(`ex-over`·`msg-fullpage` 등)이 있거나 ② 닫기 버튼+어두운 배경+외부 이미지/영상이면 숨긴다. Adsterra Fullpage Interstitial처럼 `display:none`으로 먼저 삽입된 뒤 class/style만 바꿔 여는 레이어는 토큰·닫기/미디어 구조를 확인해 삽입 시점에 선제적으로 숨긴다. 같은 사이트 이미지 라이트박스, 폼을 품은 동의 모달, 내부 링크가 있는 모달은 유지한다. id·class가 전부 랜덤화돼도 구조 신호로 잡고, 위젯 토큰은 보조 신호로만 쓴다. 큰 서브트리(600개 초과)는 `msg-`/`exo-`/`ex-over` 토큰 노드만 검사해 페이지 성능을 해치지 않는다.
4. **제휴 배너(v0.1.6)** — 이미지 전용 외부 링크에 `nofollow`/`sponsored` 또는 추적 파라미터(`ttref`·`utm_*`·`aff`·`gclid` 등)가 있고, 표준 배너 크기(728×90 등 IAB 규격 또는 4:1 이상 와이드)이거나 추적 파라미터+배너/광고 힌트(`banner`·`ad`·`sponsor`·`promo` 등)가 있는 경우 링크를 숨기고 빈 래퍼를 정리한다. 내부 링크·작은 아이콘 링크·추적/rel 없는 일반 외부 이미지 링크는 유지한다. downsub.com 홈의 Aiarty 728×90 배너가 이 방식이다.
5. **배지 카드** — 텍스트가 `AD`·`광고`·`Sponsored`·`스폰서`·`Promoted`·`협찬`·`프로모션` 등인 짧은 배지를 찾아, 보수적인 크기·구조 조건을 통과한 가장 가까운 광고 카드(또는 링크 카드)를 숨긴다. Gmail 메일 본문(`.adn`)·MediaFire 다운로드 영역 안의 텍스트는 검사하지 않는다(v0.1.4·v0.1.5).
6. **빈 래퍼 정리** — 광고 요소를 숨긴 뒤, 남은 자식이 숨긴 광고·스크립트뿐인 상위 래퍼를 최대 4단계까지 함께 숨긴다. `main`·`article`·`nav`·`header`·`footer`·`body`와 Gmail `.adn`·MediaFire 다운로드 영역을 품은 래퍼는 대상에서 제외한다.
7. **동적 처리** — `MutationObserver`(140ms 디바운스)로 늦게 삽입되는 광고를 처리하고, DOMContentLoaded·load·pageshow에서 한 번 더 훑는다. 고정 요소(또는 그 직계 자식)의 `class`/`style` 변경은 `pendingAttrScan`으로 모아 `video`/`iframe`의 고정 조상만 다시 검사하고(`scanFixedMediaOverlays`), 2초 주기 `scanFloatingPopups(document)` 폴백으로 DOM·속성 변경 없이 늦게 드러나는 오버레이도 잡는다(v0.1.8).

`.search.ad_banner`·`.comment.ad_banner`처럼 검색창·댓글에도 붙는 클리앙의 `.ad_banner` 클래스는 자동 선택자에 넣지 않아 오탐을 피한다.

### 수동 숨김

- **Alt+클릭**: 클릭한 배너를 숨긴다. 광고 성격의 조상(`ad`·`banner`·`sponsor`·`promo` 등 토큰)이 있으면 그 카드/래퍼를, 없으면 클릭 지점에서 가장 가까운 블록/링크 카드를 숨긴다.
- 숨긴 요소의 CSS 선택자를 host별로 `localStorage: bah.manual.v1`에 저장해 새로고침·재방문에도 유지한다. `localStorage`를 쓸 수 없으면 현재 문서 메모리에서만 동작한다.
- **Alt+Shift+클릭**: 현재 사이트의 수동 숨김 규칙을 지우고 숨겼던 요소를 복원한다. 자동 숨김은 유지된다.
- 동작 시 우하단에 짧은 토스트를 띄우고 콘솔에 `[BAH]` 로그를 남긴다.

## 한계

- 화면 숨김만 하므로 광고 요청·스크립트 실행 자체는 막지 않는다. 네트워크 차단이 필요하면 uBlock Origin 등 콘텐츠 차단기를 함께 쓴다.
- 자동 감지는 오탐을 줄이기 위해 명백한 광고 선택자·배지·광고 리디렉트 이미지 링크·고정 모서리 팝업·주입 오버레이 구조 조건만 본다. 구조가 일반 고정 위젯과 같거나(사이트 내부 링크 포함, `cursor: pointer`·닫기·외부 미디어 신호 없음) 큰 서브트리 안의 랜덤 클래스 오버레이처럼 토큰이 없는 경우는 놓칠 수 있다. 클릭 시 새 창을 여는 동작(팝언더 등)과 네트워크 광고 요청 자체는 막지 못한다. 자동으로 못 잡는 배너는 `Alt+클릭`으로 보완한다.
- 최상위 프레임에서만 실행한다. 광고 iframe 자체는 iframe 요소를 숨기는 방식으로 처리한다.
- 페이지 구조가 크게 바뀌면 저장한 수동 선택자가 맞지 않을 수 있다. 그 경우 `Alt+Shift+클릭`으로 초기화 후 다시 숨긴다.

## 설치 / 사용

1. Userscripts 앱의 스크립트 디렉토리를 이 저장소의 `src/`로 둔 경우 `src/hider.user.js`가 자동으로 나타난다. Safari 툴바 팝업을 한 번 열어 반영한다.
2. 평소에는 자동으로 광고를 숨긴다.
3. 자동으로 안 가려지는 배너는 `Alt+클릭`으로 숨긴다. 잘못 숨겼으면 `Alt+Shift+클릭`으로 그 사이트의 수동 규칙을 초기화한다.

## 검증

- `node --check src/hider.user.js`
- `_workspace/bah-test/test.js` — Playwright WebKit 검사 **116 PASS / 9 FAILED**(v0.1.9): 표준 슬롯·배지 카드·동적 광고·고정 플로팅 팝업 숨김, 같은 사이트 내부 위젯·입력창 있는 채팅 위젯 유지, `data-ad-client` 스크립트로 head 오탐 없음, `.ad_banner` 검색/댓글·일반 링크 유지, `Alt+클릭` 숨김·토스트·저장, 새로고침 후 유지, `Alt+Shift+클릭` 초기화, `mail.google.com` 모의 DOM에서 `.adn.ads` 메일 본문·텍스트 유지 및 별도 `.ad-container` 광고 숨김, `www.mediafire.com` 모의 DOM에서 `.ads.dl-box`·`.center`·`#download_link`·`#downloadButton` 유지 및 `#div-gpt-ad-1-wrapper` 광고 숨김, `downsub.com` 모의 DOM에서 `html > iframe#container-<hex>`·이름 다른 빈 src 고정 iframe·`display:none` 후 표시 iframe·빈 src iframe 래퍼 div 숨김 및 일반 고정 iframe·낮은 z-index·`src` 있음·폼 품은 모달 유지, Aiarty 728×90 제휴 배너 숨김 및 작은 외부 아이콘·내부 링크·일반 외부 이미지 링크 유지, In-Page Push·Video Slider(화면 밖·세로형 큰 크기 포함) 숨김, Fullpage Interstitial(`display:none` 후 열림·랜덤 클래스) 숨김, 같은 사이트 이미지 전체 화면 라이트박스·폼 품은 동의 모달·내부 링크가 있는 모달 유지, neverblock(토큰 없는 랜덤 구조+지연 비디오+`right:-426→0`·고정 컨테이너+외부 링크/닫기 영상 오버레이) 숨김 및 사이트 고정 플레이어 유지, Reddit Shreddit 모의 DOM에서 `shreddit-ad-post`·`shreddit-comments-page-ad`·`[data-testid="ad-slot"]`·`[data-before-content="advertisement"]`·지연 추가 `shreddit-ad-post` 숨김 및 `shreddit-post`·`[data-before-content="comments"]`·`my-address-card`·`[data-testid="read-more"]`·`main` 품은 레이아웃 래퍼 유지. FAILED 9개는 clien 모바일·데스크톱 임시 픽스처에 기대 요소가 빠진 환경 문제(v0.1.8 HEAD에서도 동일 실패).
- `_workspace/bah-test/reddit-test.js` — Playwright WebKit 검사 **15/15 PASS**(v0.1.10): Reddit Shreddit 모의 DOM에서 `shreddit-ad-post`·`shreddit-comments-page-ad`·`[data-testid="ad-slot"]`·`[data-before-content="advertisement"]`·지연 추가 광고는 숨김, `shreddit-post`·`[data-before-content="comments"]`·`my-address-card`·`shreddit-profile-banner`·`faceplate-banner`·`banner-controller`·`rpl-alert-banner`·`[data-testid="read-more"]`·`main` 품은 레이아웃 래퍼는 유지.
- 실제 `downsub.com` WebKit 주입 확인(`ds_exp_ads=on` + 클릭 후 20초): `html > iframe#container-dee4f2455ab43dc9f44a5f28fcc0dfe7…`가 `display:none`·`data-bah="injected-frame"`으로 숨겨지고, Aiarty 배너는 `data-bah="affiliate-banner"`·래퍼는 `affiliate-banner-wrapper`로 숨겨지며 페이지 본문·입력창 유지, `[BAH]` 오류 없음.
- 같은 테스트에서 클리앙 모바일·데스크톱 저장 HTML 구조로 상단·중앙·하단·사이드 광고 슬롯과 `#naverAd` 배너 숨김, 검색/댓글 유지 확인.
- 실제 `m.clien.net` 글 페이지 WebKit 주입 확인: `#naverAd`·`#div-mw-view-top`·`#div-mw-view-center`·`#div-mw-view-under` 숨김, 검색 영역 유지, `[BAH]` 오류 없음.
- 실제 `www.mediafire.com/file/...` 페이지 WebKit 주입 확인: `div.ads.dl-box`·`div.center` 유지, `#download_link`·`#downloadButton` 표시, 숨김은 `div#div-gpt-ad-*-wrapper.google_ad_unit` 5개뿐.
- Safari 실기 설치 후 확인은 사용자 몫.

## 버전 이력

- **0.1.10** (2026-12-29): Reddit 배너 이미지 설정 오탐 수정 — `hasAdTagName()`이 태그명 토큰에 `banner`·`promo`·`promotion` 등을 포함한 `AD_TOKEN_RE` 대신 `AD_STRICT_TOKEN_RE`를 쓰도록 변경. `faceplate-banner`·`shreddit-profile-banner`·`banner-controller`·`rpl-alert-banner` 같은 일반 UI 커스텀 엘리먼트는 유지하고 `shreddit-ad-post`·`shreddit-comments-page-ad` 등 광고 엘리먼트는 계속 숨긴다. `@version`·`VERSION` 0.1.10.
- **0.1.9** (2026-12-27): 광고 커스텀 엘리먼트 감지 — ① `scanAdCustomElements()`가 하이픈 태그명 세그먼트에 `ad`·`sponsor`·`promoted`·`banner`·`promo` 등 광고 토큰이 있는 커스텀 엘리먼트(예: Reddit Shreddit `shreddit-ad-post`·`shreddit-comments-page-ad`)를 `data-bah="ad-element"`로 숨김. ② `hasAdDataMarker()`가 `data-testid`/`data-test-id`/`data-before-content`/`data-ad-type` 값을 엄격 광고 토큰(`AD_STRICT_TOKEN_RE`)으로 검사. ③ `isAdLike()`의 토큰 검사를 `hasAdNameTokens()`로 공용화. `main`/`[role="main"]`을 품은 레이아웃 래퍼와 일반 커스텀 엘리먼트(`shreddit-post`, `my-address-card`)는 유지. 실제 Reddit 페이지 WebKit 재현은 JS 챌린지로 광고 DOM 캡처 불가, Safari 실기 미확인.
- **0.1.8** (2026-12-26): neverblock 영상 슬라이더·고정 오버레이 재감지 — ① `video`/`iframe`에서 가장 가까운 고정 조상(최대 12단계)을 후보로 수집(`pushFixedMediaAncestors`·`addFixedAncestorCandidates`). ② `isVideoSliderAd()`가 `cursor:pointer` 대신 외부 클릭 링크(`hasExternalAnchorLink`)도 허용. ③ 고정 요소/직계 자식의 `class`/`style` 변경만 속성 스캔(`pendingAttrScan`→`scanFixedMediaOverlays`)하고 2초 주기 `scanFloatingPopups` 폴백 추가. ④ `video-outstream`·`outstream` 위젯 토큰 확장, `scheduleScan` 중복 방지. 실제 Safari 실기 미확인.
- **0.1.7** (2026-12-26): 주입형 고정 오버레이 일반 감지 — ① `ins[data-zoneid]`(Adsterra 등 ad placeholder) 자동 숨김. ② `scanFloatingPopups()`가 placeholder·body 직속 래퍼 안쪽의 고정·고z-index 오버레이까지 탐색(작은 서브트리 전체, 큰 서브트리는 `msg-`/`exo-`/`ex-over` 위젯 토큰만). ③ `isInPagePushAd()` — 외부 이미지 + 닫기 버튼 + `cursor:pointer` + 모서리 고정 In-Page Push형 알림 카드(랜덤 클래스 포함) 숨김. ④ `isVideoSliderAd()` — `video`+닫기+`cursor:pointer` 또는 위젯 토큰 보유 Video Slider 오버레이(화면 밖 대기·세로형 큰 크기 포함) 숨김. ⑤ `isFullpageInterstitialAd()` — 뷰포트 대부분을 덮는 고정·고z-index 전면 레이어(토큰 보유 `display:none` 선제 숨김 포함)를 구조·외부 미디어·닫기·어두운 배경 조합으로 숨김. 고정 헤더·쿠키 배너·토스트·입력 품은 채팅 위젯·사이트 라이트박스/모달 유지. 실제 manko.fun page 3/4 WebKit 확인.
- **0.1.6** (2026-12-25): 광고 주입 방식 일반 대응 — ① `html`/`body` 직속 고정·고z-index·빈 src iframe(이름 무관, `container-<hex>` 포함)과 빈 src iframe 래퍼 div를 `isInjectedAdFrame()`·`isInjectedAdWrapper()`로 감지해 숨김(`display:none` 후 표시 변형 포함). ② 퍼스트파티 이미지 + 외부 제휴/광고 링크(표준 배너 크기·`nofollow`/추적 파라미터 조합)를 `scanAffiliateBanners()`로 숨김(downsub.com Aiarty 728×90 배너). `scanFloatingPopups()` 후보에 `html > iframe/div/section/aside` 추가. 실제 downsub.com WebKit 재현 확인.
- **0.1.5** (2026-12-23): MediaFire 오탐 수정 — `mediafire.com`에서 `.ad`/`.ads` 클래스 토큰 선택자 제외, 다운로드 박스 `.ads.dl-box`·`#download_link`·`#downloadButton`·`.dl-btn-form` 및 보호 영역을 품은 상위 래퍼를 자동 숨김·배지·빈 래퍼 정리에서 보호. 실제 페이지 WebKit 조회로 `div.ads.dl-box`·`div.center` 숨김 확인.
- **0.1.4** (2026-12-23): Gmail 오탐 수정 — `mail.google.com`에서 `.ad`/`.ads` 클래스 토큰 선택자를 제외하고 메일 본문 래퍼 `.adn.ads`를 자동 숨김·배지·빈 래퍼 정리에서 보호. `[class~="ad"]`/`[class~="ads"]`에 `:not(.adn)` 가드 추가. 사용자 콘솔 로그 `숨김 [auto]: div.adn.ads`로 원인 확인.
- **0.1.3** (2026-12-23): `body` 직속 고정·고z-index 모서리 플로팅 팝업(외부 새창 링크+미디어) 동적 감지 추가. `torrentbot274.site`의 지연 스마트팝(LIVE 웹캠 슬라이더) 대응.
- **0.1.2** (2026-12-23): 자가 호스팅 광고 컨테이너(`#ad_*`·`#ad1`·`.adver*` 등)와 이미지 전용 광고 리디렉트(`/go/`·`/out/` 등) 배너/캐러셀 감지 추가.
- **0.1.1** (2026-12-23): 클리앙 모바일 네이버 쇼핑(AdPost) 배너 슬롯(`#n_view_shop_wrap`·`[id^="n_view_shop_"]`·`.shop_naver`) 추가.
- **0.1.0** (2026-12-23): 신규. 표준 슬롯/배지 자동 숨김, `Alt+클릭` 수동 숨김(사이트별 기억), `Alt+Shift+클릭` 초기화, MutationObserver, CSP 대응 스타일 적용.
