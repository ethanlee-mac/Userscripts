# PLAN v0.46 youtube-fixed-resolution

## 목표
1. **전체화면 축소 버그 수정** — Safari 네이티브 영상 전체화면에서 영상이 페이지 폭 기준으로 줄어드는 문제.
2. **데이터 절약(Tier 1~3)** — 미리보기·썸네일·자동재생·백그라운드 화질·버퍼링 강등·데이터 미터·관련 영상/종료 화면/Shorts/선반 숨김.
3. **시청 편의** — 재생 속도 기억·단축키, 볼륨 기억, A-B 구간 반복, 원본 오디오 강제, Shorts → 일반 플레이어.
4. **광고 차단 영구 제외** — 기능·문서·PLAN 어디에도 광고 차단을 넣지 않는다(사용자가 별도 수단 사용).

- 유지: 단일 `.user.js`, `@grant none`, ES5-style `var`·함수 선언, 빌드 없음.
- 버전: v2.8.7 → **v2.8.8** (패치).

## 버그 분석 (전체화면 축소)
- 증상: 전체화면(1920 폭) 안에서 영상이 1394×784, x=0에 붙고 오른쪽이 검게 남음. 자막은 영상 아래(페이지 좌표)에 그려짐.
- 가설 1: `enforceTheater()`가 `document.fullscreenElement`만 검사했다. Safari의 유튜브 전체화면은 `<video>` 네이티브 전체화면(`video.webkitDisplayingFullscreen`)이라 `fullscreenElement`가 `null` → 전체화면 중 `.ytp-size-button`을 클릭 → 유튜브가 페이지 폭 기준으로 플레이어를 재계산.
- 가설 2: `autoSummary`가 전체화면 중 AI 요약 패널을 자동으로 열어 유튜브가 패널 자리를 만들려고 플레이어를 축소. 로그상 축소 시점(12:19:02)과 `summary panel expanded`가 일치.
- 수정
  - `anyFullscreen()` 공통 판정: `fullscreenElement` · `webkitFullscreenElement` · `webkitCurrentFullScreenElement` · `video.webkitDisplayingFullscreen` · `.ytp-fullscreen`.
  - `enforceTheater()`는 `anyFullscreen()`이면 즉시 반환(클릭 금지).
  - 전체화면 진입 시: 자동 요약 타이머 중지 · 열린 패널 닫기 · 패널 고정 해제 · 그립 숨김.
  - `sumStart()`는 전체화면에서 자동 실행하지 않는다(수동 `✦` 클릭은 허용).
  - `sumGeom()`/`sumSync()`는 전체화면에서 패널을 건드리지 않는다.
  - 해제 시: `resize` 1회 + 1.5초 뒤 요약 재개(설정이 켜져 있으면 원본 오디오 재적용).
  - 안전망 `fitGuard`: 전체화면에서 1초마다 영상 중심이 화면 중심에서 32px 이상 벗어나면 `[YTFit] off-center` 로그 후 `resize`를 최대 4회 흘려 유튜브 레이아웃 재계산을 유도.

## 데이터 절약 설계
- **마스터 게이트** `dataSaver` — 아래 항목은 마스터가 켜져야 동작한다(설정 UI에서 한 번에 켜고 끄기).
  - `blockPreviews` 호버 미리보기 차단: `yt-open-video-preview-action`/`yt-video-preview-action` 이벤트를 캡처 단계에서 `stopImmediatePropagation`+`preventDefault`, 이미 만들어진 `#video-preview video`는 `pause()`+`muted`.
  - `lowThumbs` 썸네일 저해상도: `i.ytimg.com/vi/<id>/<variant>.jpg` → `mqdefault.jpg`(320×180). `src`·`srcset` 모두 처리.
  - `noAutoplay` 다음 영상 자동재생 끄기: `.ytp-autonav-toggle-button[aria-checked=true]`를 클릭해 유튜브 자체 토글을 OFF로 유지(강제 ON 없음).
  - `hideRelated` 시청 페이지 `#secondary`/`#related` 숨김.
  - `hideEndScreens` 종료 화면·카드·일시정지 오버레이 숨김.
  - `hideShorts` Shorts 선반·가이드 항목 숨김.
  - `slimFeed` 믹스·재생목록 선반 숨김(`:has()` 사용).
  - `bgQuality` 백그라운드 탭에서 144p: `visibilitychange` + 2초 폴링, PiP·전체화면은 제외, 복귀 시 원래 화질.
  - `slowGuard` 버퍼링 90초 안 3회 → 144p, 3분 쿨다운(`waiting`/`stalled` 캡처).
- **독립 항목** `dataMeter`: 화질별 비트레이트 표로 추정 MB를 플레이어 우하단에 표시(정확값 아님).
- 숨김은 CSS 한 장(`#ytko-ds-css`)으로 처리하고 끄면 규칙이 사라진다.

## 시청 편의 설계
- `rememberRate`/`rememberVolume`: `ratechange`·`volumechange`에서 `ytTweaks.rate.v1`·`ytTweaks.vol.v1` 저장, 영상 교체 시 복원.
- `rateKeys`: `Alt+[` / `Alt+]` 0.1 단위(0.25–4.0), 토스트 표시.
- `abLoop`: `Alt+A` 시작 · `Alt+B` 끝(0.3초 이상) · `Alt+X` 해제. `timeupdate`에서 B 도달 시 A로 이동. `hasA` 플래그로 0.0초 시작도 허용.
- `origAudio`: `getPlayerResponse().captions.playerCaptionsTrackListRenderer.defaultAudioTrackIndex` → `audioTracks[].audioTrackId`로 원본 트랙을 찾아 `setAudioTrack`. 실패 시 `isOriginalTrack`, 이름(`원본|original`) 순 폴백.
- `shortsToWatch`: `/shorts/<id>` → `/watch?v=<id>` (`location.replace`).

## 설정 (추가 키 20개)
```js
dataSaver: true, blockPreviews: true, lowThumbs: true, noAutoplay: true,
hideRelated: false, hideEndScreens: false, hideShorts: false, slimFeed: false,
bgQuality: true, slowGuard: true, dataMeter: false,
rememberRate: true, rateKeys: true, rememberVolume: true, abLoop: true,
origAudio: false, shortsToWatch: false, fitGuard: true
```
- 기존 `cfgMerge` 병합·클램프 규칙을 그대로 사용한다(불리언 타입 일치).
- `⚙` 패널 섹션: **데이터 절약**(11개) / **시청 편의**(7개). 마스터·CSS·미니 표시는 `applyCfg(prev)`에서 즉시 반영.
- 미니 플레이어 안에서는 데이터 미터를 숨긴다(`#yt-data-meter`).

## 구현 위치
- 새 블록 `§8 데이터 절약 · 시청 편의`(약 600줄): `dsOn`·`dsCss`·`dsPreviewInit`·`dsKillPreviews`·`dsThumbs`·`dsAutoplay`·`dsShortsRedirect`·`dsVisibility`·`dsSlowEvent`·`dsMeter*`·`dsStore*`·`dsRateKey`·`dsAbKey`·`dsAbTick`·`forceOriginalAudio`·`anyFullscreen`·`dsFsChanged`·`dsFitCheck`·`dsToast`·`dsScan`·`dsObserve`·`dsInit`.
- 전역 상태: `bgqActive`, `slowCap`, `ds*` 객체. `wantHeight()`가 백그라운드/버퍼링 강등을 반영.
- 실행 루프: `dsScan` 3s(2026-11 최적화, 구 1.5s) · `dsMeterTick` 1s · `dsFitCheck` 1s · `dsMediaTick` 1s, `dsInit` 600ms/2500ms(가드). 2초 유지보수 8종은 타이머 하나로 통합.
- SPA 이동(`yt-navigate-finish`) 시 A-B·미터·slowCap·원본 오디오 상태를 리셋하고 재적용.

## 검증
- [x] `node --check src/youtube-fixed-resolution.user.js`
- [x] 로컬 Chromium 하네스(`http://127.0.0.1:8899/index.html`, 1000×700, 스텁 DOM)
  - `[YTData] init saver=on`, 콘솔 에러 0
  - 썸네일 `hqdefault`/`hq720`/`maxresdefault` + `srcset` → `mqdefault` 치환
  - 설정 패널에 새 섹션 8개·키 21개 생성, 토글 → `localStorage` 저장 → CSS 즉시 반영(`#secondary` display none)
  - `dataSaver` OFF → 절약 CSS 전부 제거, `dataMeter`는 유지(독립)
  - 미리보기 이벤트 `defaultPrevented=true` + 다른 캡처 리스너 미수신
  - `Alt+]` → `playbackRate 1.1`, 토스트, `ytTweaks.rate.v1` 저장
  - A-B: 0.0s 시작 → 10.0s 종료 → `timeupdate`에서 0으로 복귀, `Alt+X` 해제
  - 전체화면(`.ytp-fullscreen`) 중 크기 버튼 클릭 0회(비전체화면에서는 1회)
  - 전체화면 오프센터 → `[YTFit] enter/off-center/repair poke` 로그, 해제 시 `exit`
  - 백그라운드 → `[YTData] bg 144p` / 복귀 `[YTData] bg restore 240p`
  - 타이머 통합 후에도 `⚙`·`✦` 버튼 생성, 썸네일 치환, `dsVisibility` 판정이 정상 동작(콘솔 에러 0)
- [x] 실기(Safari, 사용자, 2026-11-08): 전체화면 진입·해제 정상(영상 축소 없음), 전체화면 중 AI 요약 자동 실행 안 함·해제 후 실행, 데이터 절약·시청 편의 정상, **체감 부하 없음** 확인.

## 한계 (문서에도 기록)
- 광고 차단·광고 스킵은 **범위 밖**(HARD). 광고 감지는 자막·화질·미터를 잠시 멈추는 용도로만 쓴다.
- 스크린샷 저장, Stable Volume OFF는 구현하지 않았다(캔버스 오염·신뢰할 API 없음).
- 데이터 미터는 추정값(비트레이트 표), `slimFeed`는 `:has()` 지원 브라우저 필요.
- `noAutoplay`는 설정 메뉴 토글을 클릭하는 방식이라 YouTube DOM 개편 시 셀렉터가 깨질 수 있다.

## 머지
- `feat/safari-data-saver` → **PR #19** (main, merge commit).
- 커밋: `fa6a105` (기능·버그픽스) · `5f3bd72` (타이머 경량화) · `d95536e` (A-B 플래그 초기화).

## 버전
- v2.8.7 → **v2.8.8** (패치). 마이너 올림은 사용자 지시 시.
