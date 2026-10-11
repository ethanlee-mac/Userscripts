# youtube-fixed-resolution
> 스크립트: `src/youtube-fixed-resolution.user.js` (v2.7.10) | PLAN: `docs/plans/PLAN_v0.20_youtube-fixed-resolution.md`

## 개요
YouTube 240p 고정 + 외국어 영상 한국어 자막 자동 ON + 네이티브 PIP. IIFE, `@run-at document-start`, `@grant none`.

## 설정값 (스크립트 상단)
- `TARGET_HEIGHT = 240` — 144/240/360/480/720/1080/1440/2160/4320 중 선택
- `PREF_SUB_LANG = 'ko'` — 외국어 음성일 때 켤 자막 언어
- `AUTO_SUBTITLES = true` — 자동 자막 전체 ON/OFF
- `AUTO_THEATER = true` — 영화관 모드 자동 적용 ON/OFF
- `SHOW_PIP_BUTTON = true` — PIP 버튼 표시 ON/OFF (false면 제거)

## 기능
1. **해상도 고정** — 품질 목록에서 `TARGET_HEIGHT`와 일치하는 레벨 선택, 없으면 가장 가까운 레벨. `setPlaybackQualityRange` + `setPlaybackQuality`로 잠금. 1초마다 재적용.
2. **오디오 언어 감지** — `getAudioTrack` → `getPlayerResponse` 오디오 트랙(`audioTrackId` 위주). `und/mul/zxx`는 스킵하고 다음 수단으로 폴백. ASR로 음성 추정은 폐기 (오판 원인).
3. **자동 자막 (ON만 영상당 15초 윈도우, OFF는 꺼질 때까지)**
   - 영상 교체 엣지(`emptied`·`loadedmetadata`·`onApiChange` 1차, URL+src 폴링 백업)에서 상태 리셋 + 무조건 OFF 선행, 이후 조건 재평가.
   - 음성 언어 판단 불가 → OFF (꺼진 미확인 시 streak 캡 ≈60초까지 재시도, 초과 시 GIVEUP 후 수동 존중). 단, 이번 윈도우에 스크립트가 켠 자막은 유지 (und 깜빡임 진동 방지).
   - 한국어 음성 → OFF (윈도우 밖에서도 streak 캡까지 재시도, `off-ko` 항상 기록).
   - 외국어 음성 + 한국어 가능 트랙(한국어 수동·ASR·ko 번역 가능) → ON (ko 우선, 없으면 번역 가능 영어 트랙을 한국어로 자동번역). ON만 15초 윈도우 게이트.
   - 외국어 음성인데 ko 트랙 없음 → OFF.
   - OFF 수단 로그(`off how=`·`off ckey`)로 토글 역주행 vs 헛손질 구분.
   - OFF 수단 순서: `aria-pressed=true` 버튼만 클릭, 그 외(꺼진 표시·버튼 없음)는 절대값 해제(`setOption` track `{}`) 우선. 버튼 없는 UI에서만 토글 API 보조 허용.
   - 광고 재생 중엔 개입 정지, 광고 종료 시 상태 리셋 후 본편에 재적용.
4. **PIP** — 플레이어 우상단 `PIP` 버튼(유튜브 컨트롤 숨김 시 같이 숨김, 평상시 반투명). 원본 비디오 네이티브 시스템 PIP라 탭 전환 후에도 재생. 자막 오버레이는 PiP창에 안 따라옴. 진입 실패 시 1회 자동 재시도 후 `PIP 실패` 2.5초 표시.

5. **영화관 모드 자동** — `ytd-watch-flexy[theater]` 없으면 `.ytp-size-button` 클릭. Shorts·임베드·전체화면 중에는 적용 안 함. `wide=1` 쿠키로 첫 진입부터 유지. 2초마다 재적용.

## 적용 범위
- `youtube.com` / `youtu.be` 전역. Shorts(`#shorts-player`) 별도 대응: 자막 ON 판정은 렌더 여부 포함, OFF는 aria 버튼·양 모듈 track 초기화·`c` 키 순 폴백, 스크롤 감지는 URL+영상 src 병행.
- SPA 인페이지 이동(`yt-navigate-finish`) 시 재적용. 모든 플레이어 API 호출은 try/catch.

## 검증
- `node --check src/youtube-fixed-resolution.user.js`
- 수동: 비한국어 영상(자막 ON) / 한국어 영상(자막 OFF) / 인페이지 이동 / `PIP` 토글 / 타탭 전환 후 PiP 재생 지속
