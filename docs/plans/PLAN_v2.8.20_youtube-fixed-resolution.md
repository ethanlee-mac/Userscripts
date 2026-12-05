# PLAN v2.8.20 youtube-fixed-resolution

## 목표
- v2.8.19 스폰서 3종의 **실기 누락 2건**을 고친다. 새 기능·범위 확대가 아니다.
  1. 시청 페이지 오른쪽 관련 영상의 디스플레이 광고 카드(`스폰서 · 광고주 / 구매하기`)가 보임
  2. 홈·검색처럼 영상 ID가 없는 페이지에서 `SB https://www.youtube.com/ …` 헛조회
- 버전: v2.8.19 → **v2.8.20**(패치).

## 배경
- 사용자 실기 피드백: "뭔가 스폰서 관련된거 작업 한거 맞아?? 지금 스폰서 두개 보고 있음 / 영상 클릭 한 후 바로 나오는거" + 관련 영상 영역 Adobe 카드 스크린샷.
- 원인 1: 카드가 `ytd-display-ad-renderer`로 그려지는데 v2.8.19 `hideSponsoredCards` 목록에 이 태그가 없었다.
- 원인 2: `currentVideoId()`가 `?v=`·shorts/embed/live가 아니면 `location.href`를 반환하는 폴백이 있어, 홈에서 SponsorBlock에 URL을 videoID로 보냈다.
- 사용자가 본 영상 `qlEOxPstJg0`은 SponsorBlock DB에 데이터가 없어(HTTP 404) `스폰서 구간 0개`가 정상이다. 실제 구간이 있는 영상에서만 건너뛰기가 동작한다.
- 광고 시스템은 계속 범위 밖([HARD] `AGENTS.local.md` §6.1). 프리롤 광고는 대상이 아니다.

## 변경
- `dsCss()`의 `hideSponsoredCards` 목록 확장:
  ```css
  ytd-display-ad-renderer,
  ytd-banner-promo-renderer,
  ytd-companion-slot-renderer,
  ytd-rich-item-renderer:has(ytd-display-ad-renderer),
  ytd-rich-item-renderer:has(ytd-ad-slot-renderer) { display: none !important; }
  ```
  - `ytd-rich-item-renderer`는 내부에 광고 렌더러가 있을 때만 숨겨 홈 피드의 빈 칸을 막는다. `:has()`는 Safari 15.4+ 지원.
- `sbEnsure(vid)` 첫 줄에 `hasVideoId()` 가드 추가 — 홈·검색에서 조회하지 않는다.
- `@version` 2.8.20, 패널 버전 라벨·로드 로그 갱신. `CFG_DEFAULTS`·패널 UI 변경 없음.

## 검증
- [x] `node --check src/youtube-fixed-resolution.user.js`
- [x] SponsorBlock 404 = 데이터 없음 동작 유지 확인
- [ ] Safari 실기(사용자 확인)
  - 시청 페이지 오른쪽 관련 영상에서 `스폰서 · …` 디스플레이 광고 카드가 보이지 않음
  - 홈·검색 콘솔에 `SB https://www.youtube.com/ …` 로그가 더 이상 없음
  - 스폰서 구간이 있는 영상에서 `스폰서 구간 건너뜀` 토스트 + 끝으로 이동
  - `script loaded (v2.8.20)` 확인

## 롤백
- `⚙ → 스폰서 → 피드 스폰서 카드 가리기` OFF면 CSS 즉시 원복.
- 코드 롤백은 v2.8.18.
