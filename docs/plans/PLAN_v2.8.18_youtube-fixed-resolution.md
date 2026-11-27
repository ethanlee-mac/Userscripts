# PLAN v2.8.18 youtube-fixed-resolution

## 목표
- 재생 중 플레이어 좌하단에 뜨는 **제휴 상품 카드**(썸네일 + 상품명 + `보기` + ⋮ + `수수료 지급` 고지)를 숨긴다.
- 카드가 있는 영상에서만 사라지고, 없는 영상·다른 플레이어 요소(AI 요약 진입 등)는 그대로 둔다.
- 버전: v2.8.16 → **v2.8.18** (패치, v2.8.17 시도 후 셀렉터 교정).

## 배경
- 사용자 보고: "본편 재생 중 계속 떠 있음", "있는것도 있고 없는 것도 있는 모양이네.. 있으면 안뜨게 해줘".
- 진단 1: 우리 스크립트에 카드를 삽입·표시하는 코드는 없다. 광고 관련 코드는 `isAdPlaying()`(광고 중 자막·화질·미터 로직 일시 정지)뿐 → 유튜브 자체 쇼핑 카드.
- v2.8.17: 구 UI 셀렉터 `#movie_player .ytp-featured-product` 로 숨김 시도 → **실기에서 실패**(AI 요약은 정상, 카드는 그대로).
- 진단 2(사용자 DOM 제공 + WebKit 실측, `watch?v=UksDAg7Y31Q`): 현재 카드는 **`#movie_player` 밖**에 그려진다.
  - 새 UI: `ytd-watch-flexy #shopping-timely-shelf > yt-shopping-timely-shelf-content-view-model.ytShoppingTimelyShelfContentViewModelHost.ytShoppingTimelyShelfContentViewModelPlayerHost`
  - 플레이어 위에 겹칠 때는 `div.ytp-timely-shelf-overlay[data-overlay-order]` 로 감싼다.
  - 카드 내부: `yt-shopping-content-line-view-model`(상품명·`수수료 지급`·판매처) + `button[aria-label="보기"]` + `button[aria-label="작업 메뉴"]`(⋮).
  - `#movie_player` 안의 `.ytp-featured-product`는 구 UI 잔재로, 이 영상에서는 `display:none` 상태였다.
  - 카드는 영상 시작 직후엔 없고 **33초쯤부터** 나타난다(사용자 확인).
- `AGENTS.local.md` §6.1 [HARD] 예외: 사용자가 명시 승인했고, 광고 스킵·광고 네트워크 차단이 아닌 **정보 카드 숨김**이므로 `docs/CHANGELOG.md`에 기록한다.

## 변경
- `cfg` 기본값 `hideProductCard: true`(`dataSaver`와 무관).
- `⚙ → 플레이어 UI`에 `상품·쇼핑 카드 가리기` 체크박스. `dsCss()` 재생성 경로를 타므로 토글 즉시 반영.
- `dsCss()` 규칙(v2.8.18):
  ```css
  #shopping-timely-shelf,
  .ytp-timely-shelf-overlay,
  yt-shopping-timely-shelf-content-view-model.ytShoppingTimelyShelfContentViewModelPlayerHost,
  .ytp-featured-product { display: none !important; }
  ```
  - 새 UI(컨테이너 id·플레이어 오버레이 래퍼)와 구 UI(`.ytp-featured-product`)를 함께 덮어 A/B 양쪽 대응.
  - 카드 전용 id/클래스만 사용 → AI 요약 진입 버튼(`.ytp-suggested-action`, `-with-controls`)·일반 제안 배지는 유지.
  - 카드가 없으면 규칙이 무시되고, 늦게 그려져도 CSS라 즉시 적용된다.
- `@version` 2.8.18, `@description`·설정 패널 버전 라벨·로드 로그 갱신.

## 검증
- [x] `node --check src/youtube-fixed-resolution.user.js` 통과
- [x] WebKit 실측(`watch?v=UksDAg7Y31Q`, 재생 33초 이후): 규칙 주입 시 `#shopping-timely-shelf` → `display:none`(box 0), 규칙 제거 시 `display:block` 원복
- [x] `.ytp-suggested-action-badge` / `.ytp-suggested-action`(AI 요약 계열)은 새 규칙에 매칭되지 않음
- [x] Safari 실기: 카드가 뜨는 영상(33초 이후)에서 카드가 보이지 않고, `⚙ → 상품·쇼핑 카드 가리기`를 끄면 다시 나타남. `✦` AI 요약은 그대로 동작. (v2.8.18, 2026-11-27 사용자 확인: 카드 사라짐)

## 롤백
- `hideProductCard: false` 또는 체크박스 OFF → CSS 규칙이 빠져 원래대로. 코드 롤백은 v2.8.16.
