# PLAN v2.8.22 — youtube-fixed-resolution

## 목표
- YouTube 프리롤·미드롤 광고를 자동으로 건너뛴다(사용자 명시 지시, `AGENTS.local.md` §6.1 예외).
- 스킵 버튼이 없는 광고는 음소거 + 고배속으로 빠르게 지나가게 하고, 끝나면 원래 재생 상태를 복원한다.
- 광고 슬롯·배너를 CSS로 숨긴다. 네트워크 수준 차단은 하지 않는다.
- 부가: 새 UI 스폰서 배지(`.ytBadgeShapeText`) 판별 보강, 프로브의 숨은 노드 반복 로그 제거.

## 변경
- `@version 2.8.22`, `@description`에 광고 자동 건너뛰기 추가.
- 설정 `blockYtAds: true`(기본 ON) + `⚙ → YouTube 광고 → 광고 자동 건너뛰기` 토글. OFF 시 즉시 원복.
- `isAdPlaying()` 보강: `.ytp-ad-player-overlay`가 실제로 보이는지(`getClientRects().length`) 확인 — 광고 종료 후 남은 숨은 오버레이 오탐 방지.
- `adTick`(500ms) / `adClickSkip` / `adClickVisible` / `adRestore` 추가.
  - 스킵 셀렉터: `.ytp-skip-ad-button`, `.ytp-ad-skip-button-modern`, `.ytp-ad-skip-button`, `.ytp-ad-skip-button-container button`, `.videoAdUiSkipButton`. 배너 X는 `.ytp-ad-overlay-close-button`.
  - 스킵 실패 시: 최초 1회 `playbackRate`·`muted`·`volume` 저장 → 음소거 + 16배속. 유튜브가 광고 중 rate를 되돌리므로 매 틱 재적용.
  - 광고 종료(`!isAdPlaying`)·토글 OFF 시 `adRestore`로 저장값 복원.
  - 로그: `ad skip click`(1초 스로틀), `ad start — mute + fast`, `ad fast x16`, `ad end — restore …`.
- 광고 중 가드: `dsSaveRate`/`dsApplyRate`/`dsSaveVolume`/`dsApplyVolume`이 개입하지 않아 16배속·음소거가 `ytTweaks.rate.v1`·`ytTweaks.vol.v1`을 오염시키지 않는다. 기존 `enforceQuality`·SponsorBlock seek 가드 유지.
- `dsCss` 광고 숨김: `#masthead-ad`, `#player-ads`, `.ytp-ad-overlay-container`, `.ytp-ad-slot`, 피드 광고 렌더러, 광고를 품은 `ytd-rich-item-renderer` 등. **`.ytp-ad-player-overlay`는 숨기지 않는다**(스킵 버튼 보존).
- 스폰서 보강: `DS_SP_BADGES`에 `.ytBadgeShapeText` 추가, `dsSpProbe`에서 `display:none`(getClientRects 0) 노드 제외.

## 검증
- `node --check src/youtube-fixed-resolution.user.js` 통과.
- Safari 실기(사용자): 프리롤·미드롤에서 스킵 버튼 자동 클릭 또는 음소거·고배속 재생 / 광고 종료 후 원래 음량·배속 복원 / `⚙ → YouTube 광고` OFF 시 광고가 평소처럼 재생 / 콘솔 `[YTSub] ad …` 로그 확인.

## 범위
- `AGENTS.local.md` §6.1 한정 예외 — 재생 감지 후 스킵·음소거·고배속·CSS 숨김만. 광고 요청 가로채기·프록시 등 네트워크 차단 없음.
- 광고 DOM·버튼 셀렉터가 개편되면 스킵이 멈출 수 있다 — `[YTSub] ad …` 로그로 확인 후 셀렉터 갱신.
- 스킵 불가 광고는 끝까지 재생된다(음소거·16배속으로 체감 시간만 단축).
