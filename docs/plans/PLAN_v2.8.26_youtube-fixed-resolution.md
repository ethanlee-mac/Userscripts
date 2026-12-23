# PLAN v2.8.26 — youtube-fixed-resolution

## 목표
- YouTube 중간광고에서 **스킵 버튼 클릭이 안 되고 1배속으로 대기하는 문제**를 고친다. (사용자: "보통 영상 중간에 광고가 나오는 경우에 증상이 나타남 광고 건너띄기 그거 클릭 안되고 대기 타는거")
- 스킵 버튼이 보이지 않거나 비활성일 때는 클릭한 것으로 처리하지 않고 바로 음소거·고배속으로 넘어간다.
- 타 사이트 임베드 YouTube 영상에서 해상도·자막 옵션이 어디까지 적용되는지 테스트하고, 구현 전 적용 범위를 제안한다.

## 원인
- 기존 `adClickSkip()`은 숨김·비활성 스킵 버튼이나 숨은 배너 닫기 버튼을 찾아도 `adClickVisible()`이 성공으로 반환했다.
- `adTick()`은 스킵 클릭이 성공한 것으로 보이면 그 틱에서 바로 반환해 고배속 경로로 가지 않았다.
  → 실제 클릭이 먹히지 않은 중간광고가 1배속으로 끝까지 재생되며 "대기"처럼 보였다.
- 숨김 판정이 `getClientRects()`·`display:none` 중심이라 `opacity:0`·`visibility:hidden`·비활성 컨테이너를 충분히 거르지 못했다.
- 컨테이너 셀렉터가 바깥 `div`를 잡으면 실제 클릭 핸들러가 있는 안쪽 `button`을 누르지 못할 수 있었다.

## 변경
- `@version 2.8.26`, 로드 로그·`⚙` 패널 헤더 버전 갱신.
- **광고 가시성 판정**:
  - `adBoxVisible(el)` 추가 — `hidden`, `aria-hidden`, `display:none`, `visibility:hidden/collapse`, `opacity<=0.05`, 2px 미만 크기, 화면 밖을 제외.
  - `isAdPlaying()`은 `.ad-showing`/`.ad-interrupting` 클래스가 없을 때 보이는 `.ytp-ad-player-overlay`만 광고로 인정한다.
  - `adStyleVisible(el)`은 위 판정에 더해 `disabled`, `aria-disabled`, `pointer-events:none`, 조상의 숨김·투명도, 스킵 비활성 클래스(`/skip[^ ]*disabled|disabled[^ ]*skip/i`)를 거른다.
- **스킵 클릭 분리**:
  - 실제로 보이고 눌릴 수 있는 버튼만 클릭한다. 컨테이너가 잡히면 안쪽 `button`/`[role="button"]`/`a`를 우선 누른다.
  - 셀렉터에 `.ytp-ad-skip-button-container button`·`.ytp-ad-skip-button-slot button`·`.ytp-skip-ad-button-container button`·`button[class*="skip-ad"]`·`[id^="skip-ad"] button`·`[id^="skip-button"]`를 추가.
  - 클래스가 바뀐 UI를 위해 버튼 텍스트·`aria-label`이 `건너뛰기`/`스킵`/`Skip` 계열이면 클릭하는 폴백 추가.
  - 이벤트 순서를 `pointerdown → mousedown → pointerup → mouseup → click`으로 맞췄다.
- **클릭 실패 시 고배속 폴백**:
  - `AD_SKIP_GRACE_MS = 450` — 스킵 클릭 직후 450ms 동안은 배속을 건드리지 않고 본편 전환을 기다린다.
  - 유예 후에도 광고가 계속되면 클릭 실패로 보고 음소거 + 16배속을 적용한다. 스킵 버튼 재시도는 2초 간격.
  - 숨김/비활성 버튼은 클릭 성공으로 처리하지 않으므로 처음부터 바로 16배속으로 간다.
  - `adTick` 간격을 500ms → 250ms로 줄이고, 유예 종료 시 `adScheduleRecheck()`로 즉시 재확인한다. `adRestore()`에서 예약 타이머·대기 상태를 정리한다.
- 기본값 `blockYtAds: false`(v2.8.24부터), `@grant none`, 단일 파일 ES5 스타일은 유지.

## 검증
- `node --check src/youtube-fixed-resolution.user.js` 통과.
- `_workspace/yt-ad-test/test.js` (Playwright WebKit 목 하네스) **27/27 PASS**:
  - 숨김(`opacity:0`·`visibility:hidden`) 스킵/닫기 버튼은 클릭하지 않고 고배속 적용
  - 보이는 스킵 버튼 클릭 성공 시 광고 종료·본편 복원, 클릭 실패 시 450ms 뒤 16배속 폴백
  - 지연 전환(250ms) 시 본편에 16배속이 남지 않음
  - 스킵 불가 광고 16배속·종료 후 배속/음소거/음량 복원
  - 텍스트 폴백, 비활성 카운트다운 컨테이너, 컨테이너 안쪽 버튼 클릭
  - `blockYtAds` OFF 시 클릭·고배속 없음, 로드 로그 `v2.8.26`
- 실제 YouTube 헤드리스 프로브에서는 광고가 송출되지 않아 실제 중간광고 DOM을 직접 캡처하지 못했다. **Safari 실기 확인은 사용자 몫**(중간광고에서 즉시 넘어가는지, 콘솔 `[YTSub] ad skip click`·`ad skip no effect — fast fallback`·`ad end — restore` 확인).

## 임베드 조사 (구현 안 함, 제안용)
- 테스트 환경: Playwright WebKit, 로컬 호스트 페이지에 `<iframe src="https://www.youtube.com/embed/M7lc1UVf-VE?autoplay=1&mute=1">` (및 `www.youtube-nocookie.com`) 삽입 후 스크립트를 iframe에 직접 주입.
- 확인 결과:
  - `www.youtube.com/embed/…`·`www.youtube-nocookie.com/embed/…` 모두 iframe 안에서 `#movie_player` API(`getAvailableQualityLevels`·`setPlaybackQualityRange`·`getPlayerResponse`·`getOption`/`setOption`) 사용 가능.
  - `targetHeight: 240` 설정 시 `[YTQual] set 240p` 후 `getPlaybackQuality()` = `small`; `144` 설정 시 `tiny`까지 전환.
  - 외국어 음성 + `prefSubLang:'ko'`에서 `[YTSub] action=ON reason=foreign+ko` 로그 확인.
  - 임베드에서는 `⚙` 설정·`✦` 요약·채팅 버튼이 의도적으로 숨겨지고(`ensureSettingsButton`·`ensureSumButton`·채팅 분기), `⧉` PIP·`ⓘ` 로그 버튼은 생성됨.
  - 스크립트의 현재 `@match`는 `youtube.com`·`youtu.be`만 포함하고 **`youtube-nocookie.com`은 포함하지 않는다**. 테스트는 수동 주입으로 동작을 확인한 것이며 Safari Userscripts가 서드파티 iframe에 실제로 주입하는지는 실기 확인이 필요하다.
- 제안(다음 작업 후보):
  1. `*://*.youtube-nocookie.com/*` `@match` 추가 — 코드 로직은 이미 `/embed/` 분기와 플레이어 API만으로 동작하므로 매치 한 줄로 확장 가능.
  2. 임베드에서는 화질·자막·광고 처리만 적용하고 설정 패널·요약·채팅은 현재처럼 숨김 유지. 설정은 youtube.com에서 저장한 `ytTweaks.cfg.v1`을 공유하되, Safari ITP의 서드파티 iframe 저장소 제한으로 기본값(240p·자막 자동 ON)으로 동작할 수 있음을 안내.
  3. 실제 Safari에서 임베드 iframe 주입 여부·설정 공유를 먼저 검증한 뒤, 필요하면 임베드 전용 최소 설정 버튼을 검토.
