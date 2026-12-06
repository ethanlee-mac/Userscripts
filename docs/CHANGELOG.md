# CHANGELOG

## 2026-12-06 — food100-capture 신규 (v0.1.0)

- **신규 스크립트**: `src/food100-capture.user.js` — 식품백억 상품 상세 페이지에서 상세 API 응답을 JSON 파일로 내려받는다.
- **동작**: `fetch`/`XMLHttpRequest` 후크로 `/api/products/<숫자 idx>` 응답을 메모리에 보관하고, 패널을 열 때 `performance` 리소스 엔트리 기반으로 최대 6건 재요청 폴백. 사용자가 연 상품 1건만 캡처하며 목록 순회는 하지 않는다.
- **파일 형식**: `{ __mallbridge: { kind: "food100-detail", version: 1, sourceUrl, capturedAt }, detail: {...} }` 봉투. `sourceUrl`은 현재 페이지의 `/product/<hashid>`만 저장한다.
- **연동**: MallBridge `src/lib/supplier/detail/file.ts`가 봉투를 파싱하고, `src/lib/supplier/import/auto.ts` 감시 폴더가 `.json`을 자동 인제스트한다.
- **범위**: 공급처 로그인·세션 생성·목록 자동 순회·캡차 풀이 없음. 토큰·쿠키·요청 헤더는 읽거나 저장하지 않는다. 공급처 원문 HTML을 패널에 렌더링하지 않는다(`textContent`만 사용).
- **문서**: `docs/food100-capture.md`, `docs/plans/PLAN_v0.1.0_food100-capture.md`.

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
