# youtube-fixed-resolution
> 스크립트: `src/youtube-fixed-resolution.user.js` (v2.7.27) | PLAN: `docs/plans/PLAN_v0.37_youtube-fixed-resolution.md`

## 개요
YouTube 240p 고정 + H.264 강제 + 외국어 영상 한국어 자막 자동 ON + 네이티브 PIP. IIFE, `@run-at document-start`, `@grant none`.

## 설정값 (스크립트 상단)
- `TARGET_HEIGHT = 240` — 144/240/360/480/720/1080/1440/2160/4320 중 선택
- `PREF_SUB_LANG = 'ko'` — 외국어 음성일 때 켤 자막 언어
- `AUTO_SUBTITLES = true` — 자동 자막 전체 ON/OFF
- `AUTO_THEATER = true` — 영화관 모드 자동 적용 ON/OFF
- `SHOW_PIP_BUTTON = true` — PIP 버튼 표시 ON/OFF (false면 제거)
- `BLOCK_VP9 = true` — VP9 차단 → H.264 폴백 (발열 감소, 1440p/4K 포기)
- `BLOCK_AV1 = true` — AV1 차단 → H.264 폴백 (M1 Max AV1 하드웨어 디코더 없음)
- 자막 로직은 영상 ID 있는 페이지(`watch?v=`·Shorts·embed·live·youtu.be)에서만 동작. 홈·검색 등에서는 스킵.

## 기능
0. **코덱 강제** — `HTMLVideoElement.canPlayType` + `MediaSource`/`ManagedMediaSource.isTypeSupported`를 속여 VP9/AV1을 미지원으로 보고 → H.264 폴백. `document-start`에서 플레이어보다 먼저 설치, 재진입 가드. 240p 고정이면 H.264 240p는 항상 있어 재생 실패 없음.
1. **해상도 고정** — 품질 목록에서 `TARGET_HEIGHT`와 일치하는 레벨 선택, 없으면 가장 가까운 레벨. `setPlaybackQualityRange` + `setPlaybackQuality`로 잠금. 1초마다 재적용.
2. **오디오 언어 감지** — `getAudioTrack` → `getPlayerResponse` 오디오 트랙(`audioTrackId` 위주). `und/mul/zxx`는 스킵하고 다음 수단으로 폴백. 구형 탐색은 오디오 기술자(`isAutoDubbed`·`audioTrackId` 보유, `zO`류)만 인정 — `captionTracks`·`V` 같은 비오디오 키의 `languageCode` 무시. 자막으로 음성 추정은 전면 폐기 (수동은 물론 ASR도 한국 음성에 붙는 사례 확인). 확정은 스무딩: 첫 유효값 즉시 확정, 이후 변경은 연속 3회(≈6초) 일치해야 반영 (다국어 더빙 다중트랙 깜빡임 진동 방지).
3. **자동 자막 (ON만 영상당 15초 윈도우, OFF는 꺼질 때까지)**
   - 영상 교체 엣지(`emptied`·`loadedmetadata`·`onApiChange` 1차, URL+src 폴링 백업)에서 상태 리셋 + 무조건 OFF 선행, 이후 조건 재평가.
   - 음성 언어 판단 불가 → OFF (꺼진 미확인 시 streak 캡 ≈60초까지 재시도, 초과 시 GIVEUP 후 수동 존중). 단, 이번 윈도우에 스크립트가 켠 자막은 유지 (und 깜빡임 진동 방지).
   - 한국어 음성 → OFF (윈도우 밖에서도 streak 캡까지 재시도, `off-ko` 항상 기록).
   - 외국어 음성 + 한국어 가능 트랙(한국어 수동·ASR·ko 번역 가능) → ON (ko 우선, 없으면 번역 가능 영어 트랙을 한국어로 자동번역). v2.7.20: 목록 객체에 번역 플래그가 없어도 응답 기준 번역 가능이면 ko 자동번역으로 조정, 둘 다 아니면 ON 스킵 (en 원문 오ON 방지). ON만 15초 윈도우 게이트.
   - 외국어 음성인데 ko 트랙 없음 → OFF.
   - OFF 수단 로그(`off how=`·`off ckey`)로 토글 역주행 vs 헛손질 구분.
   - OFF 수단 순서: `aria-pressed=true` 버튼만 클릭, 그 외(꺼진 표시·버튼 없음)는 절대값 해제(`setOption` track `{}`) 우선. 버튼 없는 UI에서만 토글 API 보조 허용.
   - 광고 재생 중엔 개입 정지, 광고 종료 시 상태 리셋 후 본편에 재적용.
    - 자막 결정은 세대 카운터(`subSeq`)로 관리. 새 결정이 나면 이전에 예약된 300ms 재시도·800ms 강제 ON·`c`키가 취소돼 ON/OFF 경합으로 켜짐이 고착되지 않음.
4. **PIP** — 플레이어 우상단 `⧉` 버튼(유튜브 컨트롤 숨김 시 같이 숨김, 평상시 opacity 0.35). 원본 비디오 네이티브 시스템 PIP라 탭 전환 후에도 재생. 자막 오버레이는 PiP창에 안 따라옴. 활성 중엔 파란 하이라이트. 진입 시도 중 `…`, 실패 시 1회 자동 재시도 후 `⚠` 2.5초 표시. 상태는 현행 `<video>` 기준 판정 + `enter/leavepictureinpicture`·`webkitpresentationmodechanged`·영상교체·인페이지 이동 시 리셋 (옛 요소 잔재로 끄기 오판 방지). 진입 실패 이유는 `[YTPIP]` 로그에 기록. 그 아래 `ⓘ` 배지: 클릭 시 로그 팝업 레이어 (다크 카드, `[YTPIP]` 하늘색·실패 빨강 하이라이트, 줄 수 표시, `복사하기`+`닫기` 버튼, 바깥 클릭·ESC로 닫힘). `복사하기`는 `[YTSub]`+`[YTPIP]` 최근 300줄을 시각 prefix와 함께 클립보드에 복사.

5. **영화관 모드 자동** — `ytd-watch-flexy[theater]` 없으면 `.ytp-size-button` 클릭. Shorts·임베드·전체화면 중에는 적용 안 함. `wide=1` 쿠키로 첫 진입부터 유지. 2초마다 재적용.

## 적용 범위
- `youtube.com` / `youtu.be` 전역. Shorts(`#shorts-player`) 별도 대응: 자막 ON 판정은 렌더 여부 포함, OFF는 aria 버튼·양 모듈 track 초기화·`c` 키 순 폴백, 스크롤 감지는 URL+영상 src 병행.
- SPA 인페이지 이동(`yt-navigate-finish`) 시 재적용. 모든 플레이어 API 호출은 try/catch.

## 검증
- `node --check src/youtube-fixed-resolution.user.js`
- 수동: 비한국어 영상(자막 ON) / 한국어 영상(자막 OFF) / 인페이지 이동 / `⧉` 토글 / 타탭 전환 후 PiP 재생 지속
