# PLAN v0.1.7 — banner-ad-hider (In-Page Push·Video Slider 주입 오버레이 일반 감지)

## 요청
- `https://manko.fun/movie-info/6b2cb220f9f12b648d0bb747?series=false`에서
  - 우상단 흰색 알림 카드(`섹스파트너를 찾으세요? / Seoul 에서 섹스하기 가장 좋은 웹사이트`)
  - 우하단 성인 이미지/영상 카드(`#무료 #성인애니 #주주공개 / 주인님 제 보지 맘에 드세요? / VIEW MORE`, 음소거 아이콘·× 닫기)
  를 숨긴다.
- 사이트 한정 규칙이 아니라 광고 주입 방식·구조 기준으로 일반 감지한다.

## 원인
- manko.fun은 Adsterra `a.pemsrv.com/ad-provider.js`·`a.magsrv.com/ad-provider.js`를 로드한다.
- In-Page Push API 응답(zone 5825878)은 `div.msg-ipp-container.exo-ipp-container.h-right.v-top`를
  `position:fixed; top:20px; right:20px; width:384px; height:96px; z-index:2147483647; cursor:pointer`로
  주입한다. 내부는 외부 CDN 이미지 + 제목/설명 텍스트 + `alt="Close Button"` 닫기 이미지이며 `<a>` 없이
  `onclick`으로 이동한다. placeholder(`ins.eas6a97888e42[data-zoneid="5825878"]`) 안쪽에 중첩된다.
- Video Slider(zone 5824810)는 `div#<랜덤>-msg-video-slider-content`를
  `position:fixed; right:-426px; bottom:0; z-index:9999; cursor:pointer`로 화면 밖에 먼저 넣고
  VAST 로드 후 펼친다. 내부에 `video` 컨테이너와 닫기 SVG(`msg_close`)가 있다.
- provider는 `getRandomizedReference`·`scrambleStyleString`으로 id/class/style을 랜덤화할 수 있다.
- v0.1.6은 후보를 `html`/`body` 직속 요소로만 찾았고, `isInjectedAdWrapper`는 빈 src iframe만,
  `isFloatingAdPopup`은 외부 `a[target="_blank"]` 링크+미디어만 허용해 이 두 구조를 놓쳤다.

## 변경 1줄
- `banner-ad-hider` v0.1.7 — placeholder 안쪽까지 포함해 고정·고z-index 오버레이를 찾고,
  사이트 콘텐츠/내부 링크 없이 외부 이미지/영상·닫기 버튼·`cursor:pointer` 조합을 갖춘
  In-Page Push·Video Slider·Fullpage Interstitial형 주입 카드와 Adsterra placeholder(`ins[data-zoneid]`)를 숨긴다.

## 영향 3줄
- 참조: `AUTO_SELECTORS`(`ins[data-zoneid]`), `scanFloatingPopups`·`pushFixedCandidates`,
  신규 `isInPagePushAd`·`isVideoSliderAd`·`isFullpageInterstitialAd`, 보조 `hasAdOverlayMark`·`hasCloseControl`·
  `hasOverlayCloseControl`·`hasExternalImage`·`hasExternalMedia`·`hasDarkBackdrop`·`hasInternalAnchor`·`isCornerDocked`,
  `@version`/`VERSION`/`@description`.
- 정본: `docs/banner-ad-hider.md`, `docs/CHANGELOG.md`, `docs/plans/PLAN_v0.1.7_banner-ad-hider.md`.
- 예외: `@grant none` 유지, DOM 숨김만 수행(네트워크 차단·팝언더 클릭 가로채기 없음), 사이트명 하드코딩 없음.

## 추가 보완 (전면 인터스티셜 오버레이, page 3/4 제보)
- page 4 제보 스크린샷에서 페이지 콘텐츠 영역 전체를 덮는 어두운 고정 오버레이(상단 원형 × 버튼, 중앙 이미지/영상, 좌하단 음소거·진행바)가 확인됐다.
- Adsterra Fullpage Interstitial 계열은 `ad_<zone>`/`ex-over-top` 같은 전면 고정 레이어를 `display:none`으로 먼저 삽입한 뒤 클릭 시 class/style만 바꿔 연다. `ex-over-top`은 `position:fixed; width:100%; height:100%; z-index:99999999999; background:rgba(0,0,0,opacity)`이고 내부에 `alt="Close Button"` 이미지와 외부 이미지/영상/iframe을 둔다.
- v0.1.7 초안은 소형 카드·모서리 고정 기준만 있어 전면 레이어를 놓칠 수 있으므로 전면(뷰포트 85%×70% 이상) 고정 고z-index·사이트 콘텐츠/내부 링크 없음 조건에 ① 광고 위젯 토큰(`ex-over`·`msg-fullpage` 등) 또는 ② 닫기+어두운 배경+외부 미디어 조합을 더해 숨긴다. 토큰 보유 `display:none` 레이어는 삽입 시점에 선제적으로 숨긴다.
- 영상 슬라이더 카드가 세로형으로 커지는 크리에이티브도 놓치지 않도록 크기 상한을 완화하고, 토큰 보유 시 크기 상한을 적용하지 않는다.
- 같은 사이트 이미지 전체 화면 라이트박스, 폼을 품은 동의 모달, 내부 링크가 있는 모달은 오탐 대조군으로 유지한다.

## 구현
- `scanFloatingPopups()`: 새로 추가된 서브트리에서 computed `position:fixed` 후보를 수집한다.
  큰 서브트리(600개 초과)는 모든 노드의 style을 읽지 않고 `msg-`/`exo-` 위젯 토큰 노드와 그 고정 조상만 본다.
  초기 스캔에서는 `ins`·위젯 토큰 holder 주변의 고정 오버레이를 추가로 확인한다.
- `isInPagePushAd(el)`: `position:fixed`, `z-index >= 1000`, 카드 크기(560×360 이하), 사이트 콘텐츠
  (`form/input/textarea/select/main/article/[role=main]`) 없음, 내부 사이트 링크 없음, 짧은 텍스트 조건.
  · 위젯 토큰(`msg-ipp`·`exo-ipp` 등)이 있으면 모서리 고정·`cursor:pointer`·닫기·외부 이미지/iframe 중 신호로 판정.
  · 토큰이 전부 랜덤화돼도 모서리 고정(48px)·`cursor:pointer`·닫기 버튼(속성 또는 우상단 소형 아이콘)·외부 이미지 조합이면 판정.
  · `video`·`video-slider` 토큰은 Video Slider 판별로 넘긴다.
- `isVideoSliderAd(el)`: 위와 같은 고정·고z-index·사이트 콘텐츠·내부 링크 없음 조건에서
  · 위젯 토큰이 있으면 크기 상한 없이 `video`/닫기/`cursor:pointer` 중 신호로 판정(화면 밖 0×0 대기·세로형 큰 크리에이티브 포함).
  · 토큰이 없으면 `video`+닫기+`cursor:pointer`+모서리 고정 + 완화된 크기 상한(가로 720px·세로 760px 또는 뷰포트 90%×85%)일 때만 숨긴다.
- `isFullpageInterstitialAd(el)`: `position:fixed`, `z-index >= 1000`, 사이트 콘텐츠·내부 링크 없음, 텍스트 600자 이하 조건.
  · 표시 중이면 뷰포트 85%×70% 이상 전체 화면을 덮어야 하며, 위젯 토큰(`ex-over`·`msg-fullpage` 등)이 있으면 닫기/외부 미디어/어두운 배경 중 하나로 판정, 토큰이 없으면 닫기+외부 미디어+어두운 배경 모두 필요.
  · `display:none` 상태면 위젯 토큰 + 닫기/외부 미디어/자식 구조가 있을 때 삽입 시점에 선제적으로 숨긴다(제공자가 뒤에 class/style만 바꿔 여는 것을 차단).
  · In-Page Push·Video Slider 토큰 보유 요소는 각자 판별로 넘겨 로그 이유를 구분한다.
- 오탐 방지: 고정 헤더(전체 폭), `cursor:auto` 쿠키 배너, 토스트, 입력창을 품은 클릭형 채팅 위젯, 같은 사이트 이미지 전체 화면 라이트박스, 폼을 품은 동의 모달, 내부 링크가 있는 모달은 유지.

## 검증
- `node --check src/banner-ad-hider.user.js` 통과.
- `_workspace/bah-test/test.js` **105/105 PASS**. 추가 케이스:
  이름 있는 In-Page Push(중첩 wrapper) → `in-page-push`, 랜덤 클래스 In-Page Push → 구조 감지,
  랜덤 클래스 영상 오버레이·화면 밖 토큰 보유·세로형 큰 Video Slider → `video-slider`,
  `display:none` `ex-over-top` 전면 레이어(나중에 열림 시뮬레이션 포함)·랜덤 클래스 전면 오버레이 → `interstitial`,
  `ins[data-zoneid]` → `auto`, 고정 헤더·쿠키 배너·토스트·입력 품은 클릭형 채팅 위젯·같은 사이트 이미지 라이트박스·
  폼 품은 동의 모달·내부 링크 있는 모달 → 유지.
- 실제 `manko.fun` WebKit 주입(`/home?page=3`·`/home?page=4`, 1280×900, 클릭·스크롤 후 약 40초 대기):
  두 페이지 모두 `HIDDEN 13`, In-Page Push `data-bah="in-page-push"`, Video Slider `data-bah="video-slider"`·`display:none`,
  `ins[data-zoneid]` 4개 `auto`, 사이트 헤더·본문 정상 표시, `[BAH]` 오류 없음. 스크린샷 깨끗함.
  페이지 자체의 `TypeError: undefined is not an object`는 `[BAH]` 무관.
- 실제 Safari 확인은 사용자 몫. Safari는 Userscripts 툴바 팝업을 한 번 열어야 수정본을 읽으므로 `[BAH] v0.1.7` 로그·버전 확인 필요.
