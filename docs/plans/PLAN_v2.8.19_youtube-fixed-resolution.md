# PLAN v2.8.19 youtube-fixed-resolution

## 목표
- YouTube에 남아 있는 **스폰서 표시 3종**을 없앤다.
  1. 플레이어의 `유료 광고 포함` 배지
  2. 홈·검색·관련 영상의 스폰서·프로모션 카드
  3. 영상 속 스폰서 구간 자동 건너뛰기
- 셋 다 `⚙ → 스폰서`에서 항목별로 끌 수 있고, 기본값은 `true`.
- 버전: v2.8.18 → **v2.8.19**(패치).

## 배경
- 사용자 요청: "Youtube 스폰서 뜨는거 있잖아 이거 없애는 기능 넣어줘" → "아니 3가지 다 인데..".
- 사용자는 AdGuard로 YouTube 광고는 차단 중이나, 광고가 아닌 **스폰서 표시·피드 스폰서 카드·영상 속 스폰서 구간**이 남아 불편하다고 보고.
- `AGENTS.local.md` §6.1 [HARD] 예외: 사용자가 3종 전부를 명시 승인(2026-12-05, 1회). YouTube 광고 시스템(광고 스킵·광고 네트워크 차단)은 계속 범위 밖이며 `docs/CHANGELOG.md`에 범위를 못 박았다.
- 영상 속 구간은 YouTube가 공개 API로 알려주지 않으므로 **SponsorBlock 공개 API**를 페이지 컨텍스트 `fetch`로 조회한다. `@grant` 추가 없이 CORS(`access-control-allow-origin: *`)로 동작한다.

## 변경
- `cfg` 기본값 3종 추가(`dataSaver`와 무관):
  - `hidePaidPromotion: true` — 플레이어 `유료 광고 포함` 배지
  - `hideSponsoredCards: true` — 피드·검색·관련 영상의 스폰서·프로모션 카드
  - `skipSponsor: true` — 영상 속 스폰서 구간 건너뛰기
- `⚙` 패널에 `스폰서` 섹션과 체크박스 3개 추가. CSS 2종은 `dsCss()` 재생성 경로로 토글 즉시 반영, 구간 건너뛰기는 다음 `timeupdate`부터 반영.
- `dsCss()` 규칙(v2.8.19):
  ```css
  /* 유료 광고 포함 배지 */
  .ytp-paid-content-overlay,
  .ytp-paid-content-overlay-container { display: none !important; }

  /* 피드·검색·관련 영상 스폰서 카드 */
  ytd-ad-slot-renderer,
  ytd-in-feed-ad-layout-renderer,
  ytd-promoted-sparkles-web-renderer,
  ytd-promoted-video-renderer,
  ytd-compact-promoted-video-renderer { display: none !important; }
  ```
  - 배지 컨테이너째 숨겨 자식 텍스트·아이콘이 남지 않게 한다.
  - 일반 영상 카드(`ytd-rich-item-renderer`·`ytd-video-renderer`·`ytd-compact-video-renderer`)는 건드리지 않는다.
- 스폰서 구간 모듈(8.1):
  - `SB_API = 'https://sponsor.ajay.app/api/skipSegments'`, `SB_CATS = ['sponsor']`.
  - `sbEnsure(vid)` — 영상당 1회 조회. `categories` 지정 응답(`[{videoID, segments}]`)과 평면 배열을 모두 `sbCollect`로 정규화하고 시간순 정렬. `actionType`이 `skip`이거나 없는 구간만 사용(`mute` 제외). `404`는 스폰서 없음(`[]`).
  - `sbBind()` — `document`에 `timeupdate` 캡처 리스너 등록(미디어 이벤트는 버블링하지 않음).
  - `sbTick(v)` — 현재 시간이 `[start, end - 0.4)` 안이면 `currentTime = end`, `스폰서 구간 건너뜀` 토스트. `isAdPlaying()` 중에는 seek하지 않고, 같은 끝점으로 3초 내 반복 점프를 막아 시킹 루프를 방지한다.
  - `dsMediaTick`에서 영상이 바뀔 때 `sbEnsure(vid)`, `yt-navigate-finish`에서 `sbReset()` 후 새 영상 기준 재조회. 캐시는 메모리에만 둔다.
  - 조회 실패·네트워크 오류는 조용히 스폰서 없음으로 처리하고 `[YTSub] SB …` 로그만 남긴다.
- `@version` 2.8.19, `@description`·패널 버전 라벨·로드 로그 갱신, 예외 주석 갱신.

## 검증
- [x] `node --check src/youtube-fixed-resolution.user.js` 통과
- [x] SponsorBlock 실응답 확인: `access-control-allow-origin: *`, DB에 없는 영상은 HTTP 404 → `[]` 처리 경로와 일치
- [x] `sbCollect` 정규화: `[{videoID, segments:[…]}]`·평면 배열 모두 처리, `actionType: 'mute'` 제외
- [ ] Safari 실기(사용자 확인 필요):
  - `유료 광고 포함` 배지가 뜨는 영상에서 배지가 보이지 않음(OFF면 다시 보임)
  - 홈·검색·관련 영상에서 스폰서 카드가 보이지 않음(OFF면 다시 보임)
  - 스폰서 구간이 있는 영상에서 구간 진입 시 `스폰서 구간 건너뜀` 토스트와 함께 끝으로 이동(OFF면 건너뛰지 않음)
  - 콘솔 `[YTSub] SB <videoId> 스폰서 구간 N개` / `script loaded (v2.8.19)` 확인

## 롤백
- 항목별 체크박스 OFF → CSS는 즉시, 구간 건너뛰기는 다음 `timeupdate`부터 원복.
- 코드 롤백은 v2.8.18.
