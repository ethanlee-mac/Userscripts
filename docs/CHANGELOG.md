# CHANGELOG

## 2026-12-08 — 설명 자동 번역 중단 수정 (v2.8.23 → v2.8.24)

- **실기 피드백**: 영상 설명 자동 번역이 첫 문단만 되고 나머지 문단은 원문으로 남는다.
- **원인**: `metaApply()`의 `meta.tries`가 영상당 수명 카운터였다. 번역 세션마다 증가하고 성공해도 리셋되지 않아, 4회 누적 뒤에는 설명 펼침·DOM 재렌더로 새로 생긴 문단이 영구히 번역되지 않았다.
- **수정**: `meta.tries`는 연속 네트워크 실패만 세고 성공 시 0으로 리셋한다(4연속 실패 시 60초 후 재시도). 문장별 시도 카운터 `meta.att`를 추가해 MT가 원문을 돌려준 문장만 3회에서 포기하고, 새 문단·다른 문장은 계속 번역한다.
- **보조**: `metaSoon()`으로 busy·디바운스·Observer 재호출을 통합했고, 번역 완료 300ms 뒤 새로 렌더된 노드를 회수한다. 설정에서 번역을 껐다 켜면 문장별 카운터도 초기화한다.
- **광고 기능 기본 OFF**: 사용자 결정에 따라 `blockYtAds` 기본값을 `false`로 바꿨다. YouTube 광고는 uBlock Origin이 담당하며, 스크립트의 광고 코드는 패널에서 켤 수 있게 유지한다. 기존 저장 설정은 자동으로 바뀌지 않으므로 패널에서 한 번 직접 꺼야 한다.
- **검증**: `node --check` 통과 / Safari 실기 미확인(사용자 확인 필요: 설명 펼침 후 모든 문단 번역, 콘솔 `meta translate` 재발생, 광고 설정 기본 OFF 표시).

## 2026-12-08 — YouTube 광고 스킵 클릭·신형 레이어 보강 (v2.8.22 → v2.8.23)

- **실기 피드백**: 광고 16배속은 동작하지만 스킵 버튼이 자동으로 눌리지 않고, 플레이어 좌하단 광고 레이어(광고 정보·채널 카드·CTA)가 남는다.
- **스킵 클릭 보강**: `adClickVisible`이 클릭 전에 `pointerdown`·`pointerup`·`mousedown`·`mouseup`을 요소 중앙 좌표로 디스패치한 뒤 `.click()`을 호출한다. Safari에서 합성 `click`만으로 무시되는 경우를 우회한다. 셀렉터에 `.ytp-ad-skip-button-slot button`·`.ytp-skip-ad-button-container button`·`button[class*="skip-ad"]`를 추가했다.
- **신형 광고 레이어 숨김**: `blockYtAds` ON일 때 `.ytp-ad-player-overlay-layout__ad-info-container`·`__player-card-container`·`__ad-disclosure-banner-container`·`__action-button-container`·`.ytp-ad-player-overlay-flyout-cta`를 CSS로 숨긴다. `.ytp-ad-player-overlay` 전체·스킵 버튼 컨테이너는 숨기지 않는다(광고 감지·스킵 보존).
- **범위**: `AGENTS.local.md` §6.1 한정 예외 그대로 — 네트워크 차단 없음. 스킵이 계속 안 되면 콘솔 `[YTSub] ad skip click` 유무와 광고 중 `[class*="skip"]` DOM을 확인해 셀렉터를 갱신한다.
- **검증**: `node --check` 통과 / Safari 실기 미확인(사용자 확인 필요).

## 2026-12-05 — [HARD] 예외 확대: YouTube 광고 자동 건너뛰기 (v2.8.21 → v2.8.22)

- **규칙**: `AGENTS.local.md` §6.1을 "YouTube 광고 처리 — `youtube-fixed-resolution` 한정 허용 [HARD]"로 개정했다. 종전 "광고 차단·스킵 영구 제외"를 해제한다.
- **승인**: 사용자 명시 지시(2026-12-05). AdGuard Mini를 끄고 `youtube-fixed-resolution`으로 YouTube 광고를 처리하라고 요청했으며, "다시 AdGuard를 쓰려면 Off 하면 된다"고 확인했다.
- **예외 대상**: `blockYtAds`(기본 `true`, `⚙ → YouTube 광고 → 광고 자동 건너뛰기`)
  - 프리롤·미드롤 광고의 스킵 버튼을 0.5초 주기로 감시해 자동 클릭.
  - 스킵 불가 광고는 음소거 + 16배속으로 재생하고, 광고 종료 시 사용자가 쓰던 배속·음소거·음량을 그대로 복원.
  - 광고 슬롯·배너(`#masthead-ad`, `#player-ads`, `.ytp-ad-overlay-container`, `ytd-ad-slot-renderer`, `ytd-promoted-*` 등) CSS 숨김.
- **범위 제한**:
  - **네트워크 수준 광고 차단은 하지 않는다.** 광고 요청 가로채기·프록시는 Safari 콘텐츠 차단기 영역이며, `@grant none` 유저스크립트는 재생 감지 후 스킵·숨김만 담당한다.
  - 광고 중에는 화질 강제·SponsorBlock seek·자막 결정·기억된 배속/음량 적용이 개입하지 않는다. 광고용 16배속·음소거가 `ytTweaks.rate.v1`·`ytTweaks.vol.v1`에 저장되지 않도록 저장 경로도 건너뛴다.
  - `.ytp-ad-player-overlay` 전체는 숨기지 않는다(스킵 버튼 보존). 광고 영상 자체를 가리거나 대체 재생하지 않는다.
- **부가(범위 확대 아님)**: 스폰서 카드 판별 보강 — `div.ytBadgeShapeText` 배지 추가, 프로브에서 `display:none` 노드 제외(숨긴 뒤 로그 반복 방지).
- **이력**: 아래 2026-12-05 v2.8.19 항목의 "YouTube 광고 시스템은 계속 건드리지 않는다" 제한은 이 항목으로 superseded. v2.8.18 `hideProductCard`, v2.8.19~v2.8.21 스폰서 3종은 그대로 유지된다.

## 2026-12-05 — [HARD] 예외 승인: 스폰서 제거 3종 (v2.8.18 → v2.8.19)

- **규칙**: `AGENTS.local.md` §6.1 — 광고 차단·광고 스킵·광고 네트워크 차단은 어떤 스크립트에서도 구현하지 않는다.
- **예외 대상**: `youtube-fixed-resolution` — ① 플레이어 `유료 광고 포함` 배지 숨김(`hidePaidPromotion`) ② 피드·검색·관련 영상의 스폰서·프로모션 카드 숨김(`hideSponsoredCards`) ③ 영상 속 스폰서 구간 자동 건너뛰기(`skipSponsor`, SponsorBlock 공개 API).
- **승인**: 사용자 명시 승인(2026-12-05, "Youtube 스폰서 뜨는거 있잖아 이거 없애는 기능 넣어줘" → "아니 3가지 다"). 1회 예외.
- **범위 제한**:
  - YouTube 광고 시스템은 계속 건드리지 않는다. 광고 스킵·광고 네트워크 차단·광고 감지 확장 없음. `isAdPlaying()`은 종전대로 자막·화질·미터 로직 일시 정지 용도이며, 스폰서 스킵에서는 광고 중 seek을 막는 가드로만 참조한다.
  - `hidePaidPromotion`은 플레이어의 `.ytp-paid-content-overlay*` 배지만, `hideSponsoredCards`는 스폰서·프로모션 라벨이 붙는 인피드 카드 계열(`ytd-ad-slot-renderer`, `ytd-in-feed-ad-layout-renderer`, `ytd-promoted-*`)만 대상으로 한다.
  - `skipSponsor`는 SponsorBlock 공개 데이터에서 `sponsor` 카테고리·`actionType: skip` 구간만 건너뛴다(`mute`는 소리만 줄이는 액션이라 건너뛰지 않음). 조회는 영상당 1회, 404/실패는 조용히 스폰서 없음으로 처리한다.
  - 셋 다 기본값 `true`, `⚙ → 스폰서`에서 항목별로 끌 수 있다.
- **근거**: 사용자가 AdGuard로 YouTube 광고는 차단 중이나 스폰서 표시·피드 스폰서 카드·영상 속 스폰서 구간이 남아 불편하다고 보고.
- **v2.8.20 보강 (범위 확대 아님)**: 실기 피드백에서 시청 페이지 오른쪽 관련 영상의 `스폰서 · adobe.co… / 구매하기` 카드가 `ytd-display-ad-renderer`로 확인되어 `hideSponsoredCards` 셀렉터에 `ytd-display-ad-renderer`·`ytd-banner-promo-renderer`·`ytd-companion-slot-renderer`·광고를 품은 `ytd-rich-item-renderer`를 추가했다. 같은 스폰서 카드 계열의 누락 보강이며 광고 차단·스킵으로 범위가 넓어지지 않는다. 함께 `sbEnsure`에 `hasVideoId()` 가드를 넣어 홈·검색에서 URL을 videoID로 보내던 헛조회를 제거했다.
- **v2.8.21 보강 (범위 확대 아님)**: 셀렉터에 잡히지 않는 스폰서 카드를 위해 카드 컨테이너 내부 배지·메타 텍스트가 `스폰서`/`Sponsored`인 경우 JS로 숨기는 경로를 추가했다. 미탐지 시 페이지당 최대 4회(6초 간격) `[YTData] SPONSOR probe` 진단 로그만 남긴다. 광고 차단·스킵 동작은 추가하지 않았다.

## 2026-11-27 — [HARD] 예외 승인: 상품·쇼핑 카드 가리기 (v2.8.17 → v2.8.18)

- **규칙**: `AGENTS.local.md` §6.1 — 광고 차단·스킵·광고 네트워크 차단은 어떤 스크립트에서도 구현하지 않는다.
- **예외 대상**: `youtube-fixed-resolution` `hideProductCard` — 재생 중 플레이어 좌하단에 유튜브가 띄우는 **제휴 상품 오버레이 카드**만 CSS로 숨긴다.
- **승인**: 사용자 명시 승인(2026-11-27, "있으면 안뜨게 해줘"). 1회 예외.
- **범위 제한**:
  - 광고 스킵·광고 네트워크 차단·광고 감지 확장은 하지 않는다. `isAdPlaying()`은 종전대로 자막·화질·미터 로직 일시 정지 용도만.
  - `.ytp-suggested-action-badge` 전체가 아니라 카드 전용 id/클래스(`#shopping-timely-shelf`, `.ytp-timely-shelf-overlay`, `yt-shopping-timely-shelf-content-view-model…PlayerHost`, `.ytp-featured-product`)만 대상으로 한다(스크립트가 쓰는 AI 요약 진입 버튼 보호).
  - 기본값 `true`, `⚙ → 플레이어 UI`에서 끌 수 있다.
- **근거**: 사용자가 카드가 재생 중 계속 시야를 가린다고 보고. 스크립트가 만든 요소가 아니라 유튜브 자체 오버레이임을 실측으로 확인.
- **이력**: v2.8.17은 구 UI 셀렉터(`#movie_player .ytp-featured-product`)로 실기 실패 → v2.8.18에서 새 UI 컨테이너(`#shopping-timely-shelf`)를 추가.
