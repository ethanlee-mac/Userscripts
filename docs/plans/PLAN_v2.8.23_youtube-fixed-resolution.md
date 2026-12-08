# PLAN v2.8.23 — youtube-fixed-resolution

## 목표
- 사용자 실기 피드백: 광고 16배속은 동작하지만 스킵 버튼이 자동으로 눌리지 않고, 플레이어 좌하단 광고 레이어가 남는다.
- v2.8.22의 스킵 버튼 클릭 경로를 Safari에서도 확실히 동작하도록 보강한다.
- 스킵 버튼은 보존하면서 신형 광고 오버레이의 하위 컨테이너(광고 정보·채널 카드·CTA·고지 배너)만 CSS로 숨긴다.

## 변경
- `@version 2.8.23`, 로드 로그 `script loaded (v2.8.23)`.
- `adClickSkip` 셀렉터 보강: `.ytp-ad-skip-button-slot button`, `.ytp-skip-ad-button-container button`, `button[class*="skip-ad"]` 추가. 기존 5종 + 배너 X 유지.
- `adClickVisible`: 클릭 전에 `pointerdown` → `pointerup` → `mousedown` → `mouseup`을 요소 중앙 좌표로 디스패치한 뒤 `.click()` 호출. Safari에서 합성 `click`만으로 무시되는 경우를 우회한다(`isTrusted`는 아니며 YT 핸들러는 click을 받는다). 이벤트 생성 실패는 조용히 무시.
- `dsCss` 광고 숨김(=`blockYtAds` ON일 때)에 신형 하위 컨테이너 추가:
  - `.ytp-ad-player-overlay-layout__ad-info-container`
  - `.ytp-ad-player-overlay-layout__player-card-container`
  - `.ytp-ad-player-overlay-layout__ad-disclosure-banner-container`
  - `.ytp-ad-player-overlay-layout__action-button-container`
  - `.ytp-ad-player-overlay-flyout-cta`
- 숨기지 않는 것: `.ytp-ad-player-overlay` 전체(광고 감지·스킵 버튼 보존), `.ytp-ad-player-overlay-layout` 루트, 스킵 버튼 슬롯/컨테이너.

## 검증
- `node --check src/youtube-fixed-resolution.user.js` 통과.
- Safari 실기(사용자): 스킵 버튼이 뜨는 광고에서 즉시 넘어감 / 콘솔 `[YTSub] ad skip click` 로그 확인 / 스킵 불가 광고는 종전처럼 음소거·16배속 / 좌하단 광고 정보·CTA 레이어 미표시 / 광고 종료 후 원래 음량·배속 복원.
- 스킵이 여전히 안 되면 광고 중 콘솔에서 `document.querySelectorAll('[class*="skip"]')` 결과를 받아 셀렉터를 갱신한다.

## 범위
- `AGENTS.local.md` §6.1 한정 예외 유지 — 재생 감지 후 스킵·음소거·고배속·CSS 숨김만. 네트워크 차단 없음, 광고 영상 대체·가리기 없음.
- AdGuard 유저스크립트 2종(`adguard-extra`, `popupblocker`)은 건드리지 않는다(untracked, 사용자 추가분).
