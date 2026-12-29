# youtube-tweaks
> 스크립트: `src/youtube-tweaks.user.js` (v2.8.34) | PLAN: `docs/plans/PLAN_v2.8.34_youtube-tweaks.md`

## 빠른 시작

- **설치 후 바로**: `youtube.com`ㆍ`youtu.be`ㆍ`youtube-nocookie.com` 임베드에서 자동으로 동작합니다. 새로고침만 하면 기본값(240p, 데이터 절약, 외국어 영상 한국어 자막 자동 ON, 플레이어 내 광고 처리 ON)이 적용됩니다.
- **플레이어 버튼**: 우상단 `⧉`(PIP) · `ⓘ`(로그) · 채팅(보기/가리기) · `✦`(AI 요약) · `⚙`(설정). Shorts에서는 `⧉`ㆍ`ⓘ`ㆍ`⚙`만, 임베드에서는 `⧉`ㆍ`ⓘ`ㆍ`⚙`만 표시됩니다.
- **설정 열기**: 플레이어 우상단 `⚙`. Shorts에서도 같은 `⚙` 버튼으로 설정을 열 수 있습니다. 화질ㆍ자막ㆍ데이터 절약ㆍ광고 처리ㆍ스폰서ㆍ플레이어 UIㆍ시청 편의ㆍ자막 위치를 바꾸고 내보내기ㆍ가져오기ㆍ초기화할 수 있습니다. 값은 YouTube 오리진의 `localStorage: ytTweaks.cfg.v1`에 저장됩니다.
- **자주 바꾸는 값**: 목표 화질 `targetHeight`(기본 240), 자동 자막 `autoSubtitles`(기본 ON), YouTube 광고 처리 `blockYtAds`(기본 ON)와 세부 옵션 `adHideSlots`(기본 ON)ㆍ`adSkipClick`ㆍ`adFastMute`(v2.8.34부터 기본 OFF — YouTube 차단 화면 유발 확인), 데이터 절약 마스터 `dataSaver`(기본 ON).
- **디버그**: `ⓘ` 버튼으로 최근 로그를 복사하거나 콘솔에서 `[YTSub]`ㆍ`[YTQual]`ㆍ`[YTPIP]`ㆍ`[YTCfg]` 필터로 확인합니다.
- **외부 요청**: 제목ㆍ설명ㆍ댓글 한국어화는 Edge 번역 엔드포인트, 스폰서 구간 건너뛰기는 `sponsor.ajay.app`을 조회합니다. 광고 처리는 네트워크 차단이 아니라 플레이어 내 스킵/음소거ㆍ배속과 CSS 숨김입니다.

## 개요
YouTube 240p 고정 + H.264 강제 + 데이터 절약(미리보기 차단·썸네일 저해상도·자동재생 OFF) + 외국어 영상 한국어 자막 자동 ON + 자막 위치(가로·세로 저장·드래그 저장·현재 위치 고정·초기화) + 네이티브 PIP + 스크롤 시 좌상단 미니 플레이어 + 제목·설명·댓글 한국어화 + AI 요약 자동·고정 + 라이브 채팅 보기/가리기 + `⚙` 설정 패널(v2.8.33부터 Shorts에서도 표시). v2.8.27부터 `youtube.com`·`youtube-nocookie.com` 임베드에서도 화질·자막·광고·PIP와 최소 설정 패널을 지원한다. IIFE, `@run-at document-start`, `@grant none`.
> **YouTube 광고 처리는 사용자 명시 승인 예외다.** 2026-12-05 사용자가 AdGuard Mini를 끄고 이 스크립트로 YouTube 광고를 처리하라고 지시해 `AGENTS.local.md` §6.1을 개정했다. v2.8.22의 `blockYtAds`는 **재생 중 광고 스킵 버튼 클릭 + 스킵 불가 광고 음소거·고배속 + 광고 슬롯 CSS 숨김**만 담당한다. **v2.8.31부터 기본값은 ON**이며 uBlock Origin 없이 유저스크립트가 광고를 처리한다(기존 저장 설정은 `localStorage: ytTweaks.cfgRev.v1` 마이그레이션으로 1회 ON 전환, 이후 패널에서 끌 수 있다). **네트워크 수준 광고 차단(요청 가로채기·프록시)은 범위 밖**이며 Safari 콘텐츠 차단기 영역이다. 그 밖의 예외는 v2.8.18 `hideProductCard`(플레이어 좌하단 제휴 상품 오버레이 숨김, v2.8.29부터 Shorts 영상 위 제휴 상품 쇼핑 스티커 포함, v2.8.30부터 알약형 `제품 보기` 배지 포함), v2.8.19~v2.8.21 스폰서 3종(`hidePaidPromotion`·`hideSponsoredCards`·`skipSponsor`)이다. 상세 범위·날짜는 `docs/CHANGELOG.md`.

## 설정 (⚙ 패널)
파일 상단 상수를 직접 고치지 않고 플레이어의 `⚙` 버튼에서 바꾼다. 설정은 `localStorage: ytTweaks.cfg.v1`(youtube.com 오리진)에 저장되며 **기기·브라우저별**이다. 동기화는 없고 사이트 데이터를 지우면 기본값으로 돌아간다. 임베드에서는 해당 iframe 오리진의 localStorage를 쓰며 youtube.com 본사이트·`youtube-nocookie.com`과 별도일 수 있다. 브라우저가 서드파티 저장소를 막으면 기본값으로 시작하고 변경은 이번 세션에만 적용된다.

- **버튼 위치 (v2.8.13 → v2.8.33)**: 플레이어 우상단, 오른쪽 12px에서 시작. 버튼 모두 **32×32px 정사각형**에 같은 배경·테두리·글자 크기(16px)를 쓰고 **6px 간격**으로 쌓는다. PIP `⧉` → 로그 `ⓘ` → 채팅(말풍선) → 요약 `✦` → 설정 `⚙` 순서이며, 채팅 버튼은 채팅 패널이 있는 시청 페이지에서만 나타난다. 꺼진 버튼은 자리를 비우지 않고 아래 버튼이 당겨진다. Shorts에서는 채팅·요약을 숨기고 PIP·로그·설정 세 개를 세로 중앙에 배치한다(v2.8.33부터 설정 `⚙` 포함). 임베드에서는 채팅·요약을 숨기고 PIP·로그·설정 세 개를 빈칸 없이 쌓는다. PIP 버튼을 꺼도 `ⓘ`·`⚙`는 유지된다.
- **기본값**
  - `targetHeight: 240` — 144/240/360/480/720/1080/1440/2160/4320 중 선택
  - `prefSubLang: 'ko'` — 외국어 음성일 때 우선할 자막 언어
  - `autoSubtitles`, `autoTheater`, `showPipButton`, `blockVp9`, `blockAv1`, `autoCommentKo`, `autoMetaKo`, `autoSummary`, `showSumButton`, `autoMiniPlayer`: 모두 `true`
  - **YouTube 광고 세부 옵션 (v2.8.33 → v2.8.34)**: `blockYtAds`(마스터) `true`, `adHideSlots`(광고 슬롯 CSS 숨김) `true`, `adSkipClick`(스킵 버튼 자동 클릭) `false`, `adFastMute`(스킵 불가 광고 음소거 + 16배속) `false`
  - `miniW: 320`, `miniLeft: 16`, `miniTop: 64` — 높이는 16:9 자동 계산(180). 상단 64는 유튜브 상단바(56px) 아래
  - **데이터 절약 (v2.8.8)**: 마스터 `dataSaver: true` 아래 `blockPreviews`·`lowThumbs`·`noAutoplay`·`bgQuality`·`slowGuard`: `true`,
    `hideRelated`·`hideEndScreens`·`hideShorts`·`slimFeed`: `false`, `dataMeter`: `false`
  - **시청 편의 (v2.8.8)**: `rememberRate`·`rateKeys`·`rememberVolume`·`abLoop`·`fitGuard`: `true`, `origAudio`·`shortsToWatch`: `false`
  - **플레이어 UI (v2.8.13)**: `hideLiveChat: false` — 라이브 채팅 패널을 숨긴다. 플레이어 채팅 버튼과 설정 체크박스가 같은 값을 쓰며, 켜면 채팅 프레임에 파란 하이라이트가 들어온다. v2.8.15부터는 유튜브 자체 채팅 접기와도 동기화해 패널이 차지하던 폭을 플레이어가 돌려받는다.
  - **상품 카드 (v2.8.18 → v2.8.30)**: `hideProductCard: true` — 재생 중 플레이어 좌하단에 뜨는 제휴 상품 카드(썸네일·상품명·`보기`·⋮·`수수료 지급`), 알약형 `제품 보기` 배지, Shorts 영상 위에 뜨는 제휴 상품 쇼핑 스티커(제품 이미지 + `쇼핑하기`)를 숨긴다. 새 UI(`#shopping-timely-shelf`·`yt-shopping-timely-shelf-content-view-model`), 구 UI(`.ytp-featured-product`), 알약형 배지(`.ytp-suggested-action-badge-expanded`), Shorts 스티커(`.ytOverlayProductStickerHost`·`yt-product-sticker-action`·`yt-overlay-sticker:has(...)`)·쇼핑 선반(`ytd-reel-shopping-shelf-renderer`)을 함께 덮는다. 카드·스티커가 없는 영상에서는 규칙이 무시된다. `dataSaver`와 무관하게 동작한다.
  - **스폰서 (v2.8.19 → v2.8.28)**: `hidePaidPromotion`·`hideSponsoredCards`·`skipSponsor`: 모두 `true` — 각각 플레이어 `유료 광고 포함` 배지, 피드 스폰서·YouTube Premium 프로모션 카드·왼쪽 `프리미엄으로 가입하세요` 프롬프트, 영상 속 스폰서 구간 건너뛰기. 셋 다 `dataSaver`와 무관하게 동작한다.
  - **YouTube 광고 (v2.8.22 → v2.8.34)**: `blockYtAds: true`(마스터) 아래 세부 옵션 `adHideSlots: true`(광고 슬롯 CSS 숨김)ㆍ`adSkipClick: false`(스킵 버튼 자동 클릭)ㆍ`adFastMute: false`(음소거 + 16배속) — v2.8.31부터 마스터는 기본 ON이며 uBlock Origin 없이 유저스크립트가 광고 슬롯을 숨긴다. `localStorage: ytTweaks.cfgRev.v1` 마이그레이션으로 rev 0/1은 `blockYtAds`를 1회 ON으로, rev 0~2는 `adSkipClick`ㆍ`adFastMute`를 1회 OFF로 전환한다(→ rev 3). 이후 패널에서 바꾼 값은 유지된다. v2.8.33부터 세 동작을 각각 독립적으로 켜고 끌 수 있고, v2.8.34 Safari 실기에서 **합성 스킵 클릭과 음소거+16배속이 YouTube anti-adblock 차단 화면을 유발**하는 원인으로 확인돼 두 옵션을 기본 OFF로 내렸다(슬롯 CSS 숨김은 무관). 기본 상태에서는 광고가 정상 재생되며 필요하면 직접 스킵 버튼을 누른다. Shorts의 `⚙`로도 설정에 들어갈 수 있다. `dataSaver`와 무관하다.
  - **자막 위치 (v2.8.10 → v2.8.25)**: `captionBottom: 0`(아래에서 위로 %, 0 = 기본), `captionLeft: 0`(플레이어 왼쪽 끝에서 %, 0 = 기본 가운데, 1 = 왼쪽 끝) — 둘 다 0~90. 0은 유튜브 기본값이고, 자막을 직접 끌어 놓거나 **지금 자막 위치로 고정**을 눌러도 위치가 저장된다. **자막 위치 초기화**는 0/0으로 되돌린다.
- **즉시 적용**: 화질, PIP 버튼, 요약 버튼·자동 실행, 미니 플레이어 표시/크기/위치, 라이브 채팅 표시, 상품·쇼핑 카드 가리기, 스폰서 3종(배지·피드 카드는 CSS, 구간 건너뛰기는 다음 `timeupdate`부터), YouTube 광고 처리 및 세부 옵션(슬롯 CSS는 즉시, 재생 중 광고·음소거+고배속은 다음 0.25초 틱부터, 광고 도중 `adFastMute`를 끄면 즉시 원래 속도·음량 복원), 댓글 번역, 제목·설명 번역, 데이터 절약 CSS·토글, 자막 위치, 원본 오디오, Shorts 리다이렉트. 끄면 진행 중인 작업(요약 폴링, 댓글 큐, 번역 복원)도 정리한다.
- **다음 판정부터**: 자동 자막·영화관 모드는 다음 폴링/영상 판정부터 반영되며, 현재 켜진 자막을 강제로 끄지는 않는다. VP9/AV1 차단은 다음 영상 로드부터 적용된다.
- **`autoSummary` OFF + `showSumButton` ON**: 자동 실행만 멈추고 `✦` 수동 클릭은 허용한다.
- **내보내기**: 현재 설정 JSON을 클립보드에 복사하고 패널 안 텍스트 영역에도 표시한다(클립보드 차단 환경 대비).
- **가져오기**: 텍스트 영역에 JSON을 붙여넣고 `적용`. 빠진 키는 현재 값이 아니라 **기본값**으로 채운다. 숫자는 범위로 클램프하고 잘못된 타입은 무시한다.
- **초기화**: 3초 안에 한 번 더 눌러야 실행한다(`confirm()` 차단 환경 대응).
- **닫기**: `✕`·`닫기`·배경 클릭·ESC. 패널이 열린 동안 YouTube 단축키(space·k·j·l 등)는 전달하지 않는다. SPA 인페이지 이동 시 자동으로 닫힌다.
- 자막·번역·요약 로직은 영상 ID 있는 페이지(`watch?v=`·Shorts·embed·live·youtu.be)에서만 동작. 홈·검색 등에서는 스킵.
- **임베드 최소 설정 (v2.8.27)**: `/embed/`에서는 `⚙` 패널에 재생(고정 화질·VP9/AV1), 자막(자동·선호 언어·위치), 플레이어 UI(PIP 버튼), YouTube 광고(마스터 + v2.8.33 세부 옵션 3종), 저장(내보내기·가져오기·초기화)만 표시한다. 데이터 절약·한국어 읽기 보조·스폰서·미니 플레이어·시청 편의 섹션은 숨긴다. 패널은 카드 폭·패딩을 줄여 임베드 iframe이 작아도 화면 안에 들어오고 본문이 스크롤된다. 저장소가 막혀 저장에 실패하면 "저장 실패 — 이번 세션에만 적용"을 표시한다.
- **Shorts 설정 (v2.8.33)**: `/shorts/`에서도 `#shorts-player` 안에 `⚙` 버튼을 표시해 전체 설정 패널을 열 수 있다(PIP·로그와 함께 세로 중앙 정렬). 차단 화면처럼 플레이어가 교체된 페이지에서도 Shorts 탭에서 설정에 들어가 광고 세부 옵션을 조절할 수 있다.

## 기능
0. **코덱 강제** — `HTMLVideoElement.canPlayType` + `MediaSource`/`ManagedMediaSource.isTypeSupported`를 속여 VP9/AV1을 미지원으로 보고 → H.264 폴백. `document-start`에서 플레이어보다 먼저 설치, 재진입 가드. 240p 고정이면 H.264 240p는 항상 있어 재생 실패 없음.
1. **해상도 고정** — 품질 목록에서 설정한 화질(`targetHeight`, 기본 240)과 일치하는 레벨 선택, 없으면 가장 가까운 레벨. `setPlaybackQualityRange` + `setPlaybackQuality`로 잠금. **v2.8.11: 재생 시작 전(또는 일시정지 중)에만 지정**하고, 재생 중에는 바꾸지 않는다. 1초 폴링은 유지하되 재생 중이면 `hold playing` 로그만 남기고 건너뛴다.
   - **v2.8.11 이유**: 재생 중 화질을 바꾸면 유튜브가 미디어를 다시 붙이면서 **재생 위치를 0초로 되감는다**(실측: 2.9초 → 0초, `emptied`→`loadstart`→`playing`). 화면으로는 "1초 재생 → 다시 로딩 → 처음부터 재생"으로 보인다. 재생 시작 전에 지정하면 240p로 시작하고 재생 중 재시작이 없다(실측).
2. **오디오 언어 감지** — `getAudioTrack` → `getPlayerResponse` 오디오 트랙(`audioTrackId` 위주). `und/mul/zxx`는 스킵하고 다음 수단으로 폴백. 구형 탐색은 오디오 기술자(`isAutoDubbed`·`audioTrackId` 보유, `zO`류)만 인정 — `captionTracks`·`V` 같은 비오디오 키의 `languageCode` 무시. 자막으로 음성 추정은 전면 폐기 (수동은 물론 ASR도 한국 음성에 붙는 사례 확인). 확정은 스무딩: 첫 유효값 즉시 확정, 이후 변경은 연속 3회(≈6초) 일치해야 반영 (다국어 더빙 다중트랙 깜빡임 진동 방지).
   - **v2.8.10 und 추론**: 모든 수단이 `und`여도 **ASR 자막 언어가 하나뿐이면** 그 언어를 음성 언어로 추론한다(ASR은 실제 음성에서 생성됨). `x_gSSQXiT7A`처럼 오디오 id=und·ASR=en이면 영어 음성으로 보고 ko 자동번역을 켠다. ASR이 `ko`면 끄고, ASR 언어가 2개 이상(자동 더빙)이면 모호하므로 추론하지 않고 기존 OFF-safe를 유지한다. 수동 자막만 있으면 추론하지 않는다.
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
4. **PIP** — 플레이어 우상단 `⧉` 버튼(유튜브 컨트롤 숨김 시 같이 숨김, 평상시 opacity 0.5). 원본 비디오 네이티브 시스템 PIP라 탭 전환 후에도 재생. 자막 오버레이는 PiP창에 안 따라옴. 활성 중엔 파란 하이라이트. 진입 시도 중 `…`, 실패 시 1회 자동 재시도 후 `⚠` 2.5초 표시. 상태는 현행 `<video>` 기준 판정 + `enter/leavepictureinpicture`·`webkitpresentationmodechanged`·영상교체·인페이지 이동 시 리셋 (옛 요소 잔재로 끄기 오판 방지). 진입 실패 이유는 `[YTPIP]` 로그에 기록. 그 아래 `ⓘ` 배지: 클릭 시 로그 팝업 레이어 (다크 카드, `[YTPIP]` 하늘색·실패 빨강 하이라이트, 줄 수 표시, `복사하기`+`닫기` 버튼, 바깥 클릭·ESC로 닫힘). `복사하기`는 `[YTSub]`+`[YTPIP]` 최근 300줄을 시각 prefix와 함께 클립보드에 복사. 그 아래 채팅 토글, `✦`(AI 요약), `⚙`(설정)가 같은 32×32 버튼으로 이어진다 (v2.8.13).

4.1 **라이브 채팅 보기/가리기 (v2.8.13)** — 채팅 프레임(`#chat`·`ytd-live-chat-frame`)이 있는 시청 페이지에서만 플레이어 오버레이에 말풍선 버튼을 만든다. 클릭하면 `hideLiveChat`을 뒤집어 저장하고 `ytko-ds-css`를 즉시 다시 그린다. 숨김 상태는 파란 하이라이트 + `라이브 채팅 보기`, 표시 상태는 `라이브 채팅 가리기` 툴팁이다. CSS는 `ytd-watch-flexy #chat`·`#chat-container`·`ytd-live-chat-frame`만 `display:none`으로 숨기므로 관련 영상은 남고, `/live_chat` 단독 창은 `ytd-watch-flexy`가 없어 영향받지 않는다. `⚙ → 플레이어 UI → 라이브 채팅 가리기` 체크박스와 같은 값을 공유한다. 버튼은 Shorts·임베드·채팅 없는 영상에서는 표시하지 않는다.

   **패널 자리 반납 (v2.8.15)** — 극장 모드나 고정 패널 레이아웃에서는 CSS로 채팅만 숨기면 유튜브 레이아웃이 채팅 패널 폭(예: 402px)을 계속 잡아 두어 플레이어 오른쪽이 검게 비었다. 그래서 `hideLiveChat`을 켜면 유튜브 자체 `#show-hide-button` 토글도 함께 눌러 `ytd-live-chat-frame[collapsed]` 상태로 만든다. 유튜브가 직접 레이아웃을 다시 계산하므로 플레이어가 전체 폭을 되찾고(1349px 창에서 931→1333), 다시 보기로 돌리면 네이티브 채팅도 함께 펼친다. 네이티브 버튼이 없는 구형 UI에서는 기존 CSS 숨김만 동작한다. 2초 유지보수와 설정 변경(400/1400ms) 시 상태를 맞추며, `[YTCfg] chat native collapse/expand` 로그를 남긴다.

4.2 **플레이어 영역 자동 맞춤 (v2.8.14)** — `hideRelated`·`hideLiveChat` 등으로 오른쪽 사이드바를 숨기면 `#player-container`는 넓어지지만 `<video>` 레이어가 옛 크기에 머물러 플레이어 오른쪽에 검은 여백이 남았다. 1초 유지보수(`dsFitCheck`)에서 `#movie_player`와 `video.html5-main-video`의 `clientWidth/Height` 차이가 8px를 넘으면 유튜브 플레이어의 `setSize()`를 1회 호출해 영상 레이어를 상자에 다시 맞춘다. 설정 변경 직후(350ms), 영화관 전환(700/1800ms), 인페이지 이동(1200/2600ms), 창 크기 변경(300ms)에도 같은 보정을 건다. 전체화면·Shorts·임베드·미니 플레이어에서는 건드리지 않는다.
4.3 **상품·쇼핑 카드 가리기 (v2.8.18 → v2.8.30)** — 일부 영상은 재생 중(보통 30초 이후) 플레이어 좌하단에 제휴 상품 카드(썸네일 + 상품명 + `보기` + ⋮, 하단에 `수수료 지급 · 판매처` 고지)를 띄운다. v2.8.29부터 Shorts 영상 위에 뜨는 제휴 상품 쇼핑 스티커(제품 이미지 + `쇼핑하기`, `link.coupang.com` 등 제휴 링크)와 Shorts 쇼핑 선반도 같은 토글로 숨긴다. v2.8.30부터 플레이어 좌하단의 알약형 `제품 보기` + X 배지(`.ytp-suggested-action-badge-expanded`)도 숨긴다. `hideProductCard: true`면 아래 규칙을 `ytko-ds-css`에 추가해 숨긴다.

```css
#shopping-timely-shelf,
.ytp-timely-shelf-overlay,
yt-shopping-timely-shelf-content-view-model.ytShoppingTimelyShelfContentViewModelPlayerHost,
.ytp-featured-product,
.ytp-suggested-action-badge-expanded,
/* v2.8.29: Shorts 영상 위 제휴 상품 쇼핑 스티커·쇼핑 선반 */
.ytOverlayProductStickerHost,
yt-overlay-sticker:has(.ytOverlayProductStickerHost),
yt-overlay-sticker:has(yt-product-sticker-view-model),
yt-product-sticker-view-model,
yt-product-sticker-action,
ytd-reel-shopping-shelf-renderer { display: none !important; }
```

2026-11 현재 카드는 `#movie_player` 밖 `ytd-watch-flexy #shopping-timely-shelf` 아래에 그려지고, 플레이어 위에 겹칠 때는 `div.ytp-timely-shelf-overlay`로 감싼다. 구 UI 잔재인 `.ytp-featured-product`도 함께 덮어 A/B 양쪽에 대응한다. 카드 전용 id/클래스만 쓰므로 같은 `.ytp-suggested-action-badge` 계열을 공유하는 AI 요약 진입 버튼·일반 제안 배지는 건드리지 않는다. 카드가 없는 영상에서는 규칙이 그냥 무시되고, 유튜브가 카드를 늦게 그려도 CSS라서 즉시 적용된다.

**알약형 `제품 보기` 배지 (v2.8.30)** — 2026-12-25 사용자 스크린샷 기준 플레이어 좌하단의 제품 썸네일 + `제품 보기` + X 알약형 배지가 설정 ON 상태에서도 표시됐다. `.ytp-featured-product`/timely-shelf 변형이 아닌 `.ytp-suggested-action-badge-expanded` 변형이며, 공개 uBlock 필터(`yokoffing/filterlists` YouTube Clear View `! Hide View Products`)도 같은 셀렉터를 쓴다. AI 요약 진입 버튼은 `.ytp-suggested-action` 계열이라 이 클래스에는 매칭되지 않는다.

**Shorts 쇼핑 스티커 (v2.8.29)** — 2026-12-24 실제 `/shorts/WvWpR1v_e0M` WebKit DOM 기준 구조는 `ytd-reel-video-renderer > div#sticker-layer.sticker-layer > div > yt-overlay-sticker.ytOverlayStickerHost > div.ytOverlayProductStickerHost > a.ytOverlayProductStickerImageContainer`(제품 이미지) + `yt-product-sticker-action.ytProductStickerActionHost`(`쇼핑하기` 버튼)이다. `yt-overlay-sticker`는 다른 스티커(투표 등)도 감쌀 수 있어 전체를 숨기지 않고 상품 스티커 자손이 있을 때만 `:has()`로 숨긴다. 새 뷰모델(`yt-product-sticker-view-model`)과 쇼핑 선반(`ytd-reel-shopping-shelf-renderer`)도 함께 덮는다. `⚙ → 플레이어 UI → 상품·쇼핑 카드 가리기`에서 끌 수 있다. `⚙ → 스폰서`의 3종(아래 4.4)과 별개 항목이다.

4.4 **스폰서 3종 (v2.8.19 → v2.8.21)** — 사용자 요청([HARD] 예외, `docs/CHANGELOG.md`)으로 아래 셋을 `⚙ → 스폰서`에 추가했다. YouTube 광고 시스템 처리는 v2.8.22의 4.5에서 별도 항목(`blockYtAds`)으로 다룬다.

- `hidePaidPromotion` **플레이어 `유료 광고 포함` 배지 숨김** — CSS 한 줄: `.ytp-paid-content-overlay,.ytp-paid-content-overlay-container{display:none!important;}`. 배지가 없는 영상에서는 규칙이 무시된다.
- `hideSponsoredCards` **피드 스폰서·프로모션 카드 가리기** — 홈·검색·관련 영상에 섞이는 스폰서·프로모션 카드와 YouTube Premium 가입 유도 카드·배너·왼쪽 프롬프트를 덮는다.
  ```css
  ytd-ad-slot-renderer,
  ytd-in-feed-ad-layout-renderer,
  ytd-promoted-sparkles-web-renderer,
  ytd-promoted-video-renderer,
  ytd-compact-promoted-video-renderer,
  ytd-display-ad-renderer,
  ytd-banner-promo-renderer,
  ytd-companion-slot-renderer,
  ytd-rich-item-renderer:has(ytd-display-ad-renderer),
  ytd-rich-item-renderer:has(ytd-ad-slot-renderer),
  /* v2.8.28: YouTube Premium 프로모션 */
  yt-lockup-view-model:has(a[href^="/premium"]),
  ytd-rich-item-renderer:has(a[href^="/premium"]),
  ytd-rich-section-renderer:has(a[href^="/premium"]),
  yt-premium-spotlight-banner-renderer,
  ytd-premium-browse-footer-renderer,
  ytd-statement-banner-renderer,
  ytd-brand-video-shelf-renderer,
  ytd-brand-video-singleton-renderer,
  yt-mealbar-promo-renderer,
  .yt-mealbar-promo-renderer,
  ytd-mealbar-promo-renderer,
  ytd-guide-signin-promo-renderer,
  .ytd-guide-signin-promo-renderer,
  yt-guide-signin-promo-view-model,
  ytd-guide-entry-renderer:has(ytd-guide-signin-promo-renderer),
  ytd-guide-entry-renderer:has(a[href^="/premium"]),
  ytd-mini-guide-entry-renderer:has(a[href^="/premium"]),
  yt-guide-entry-view-model:has(a[href^="/premium"]) { display: none !important; }
  ```
  일반 영상 카드(`ytd-rich-item-renderer`·`ytd-video-renderer`·`ytd-compact-video-renderer`)는 그 자체로는 숨기지 않는다. `ytd-rich-item-renderer`는 **내부에 광고 렌더러가 있을 때만** `:has()`로 숨겨 홈 피드의 빈 칸을 막는다. `:has()`는 Safari 15.4+에서 동작한다.
  - **v2.8.20 추가**: 시청 페이지 오른쪽 관련 영상 영역의 `사이버 먼데이 60% 할인 / 스폰서 · adobe.co… / 구매하기` 카드는 `ytd-display-ad-renderer`로 그려져 v2.8.19 목록에서 빠져 있었다. 같은 계열의 `ytd-banner-promo-renderer`·`ytd-companion-slot-renderer`와 광고를 품은 `ytd-rich-item-renderer`까지 함께 덮는다.
  - **v2.8.21 추가**: 셀렉터에 잡히지 않는 카드 대응 — `ytd-rich-item-renderer`·`ytd-compact-video-renderer`·`yt-lockup-view-model` 등 카드 컨테이너 안의 배지·메타 텍스트(`ytd-badge-supported-renderer`, `yt-content-metadata-view-model`, `#metadata-line` 등)가 `스폰서`/`Sponsored`로 시작하면 JS로 `display:none` 처리한다(`data-ytds-sponsor="1"`). 설정을 끄면 즉시 원복한다. 그래도 못 찾으면 페이지당 최대 4회(6초 간격) `[YTData] SPONSOR probe …` 로그로 실제 태그·클래스·텍스트를 남겨 다음 셀렉터 보강에 쓴다. 탐지되면 프로브는 즉시 멈춘다. 가상 스크롤로 카드 노드가 일반 영상으로 재사용되면 `display`와 마커를 원복한다.
  - **v2.8.22 보강**: 새 UI 배지인 `div.ytBadgeShapeText`를 `DS_SP_BADGES`에 추가하고, 프로브가 `display:none` 노드까지 읽어 숨긴 뒤에도 로그를 반복하던 문제를 고쳤다(보이는 노드만 판정).
  - **v2.8.28 추가**: 홈 피드의 `YouTube 추천 / Premium으로 언제 어디서나 학습하세요 / ₩0에 1개월 체험하기` 카드와 왼쪽 `프리미엄으로 가입하세요` 프롬프트를 같은 `hideSponsoredCards` 스위치로 숨긴다(새 설정 키 없음). 새 UI 카드(`yt-lockup-view-model`)는 썸네일 링크 `/premium?...`와 `YouTube 추천`·`Premium`·`체험하기` 문구로 판별하고, 가이드·배너·mealbar·팝업 계열(`DS_PR_HOSTS`)은 문구·`/premium` 링크로 JS 숨김 처리한다. 일반 영상 제목에 `YouTube Premium`·`체험하기`가 있어도 카드 링크가 `/premium`이 아니고 `YouTube 추천`이 없으면 숨기지 않는다. 미탐지 시 프로브 로그는 `[YTData] PROMO/SPONSOR probe …`로 남기며, 설정 OFF·노드 재사용 시 `data-ytds-sponsor` 마커와 `display`를 원복한다.
  - 유튜브가 카드를 늦게 그려도 CSS·매 스캔 JS라서 즉시 적용된다.
- `skipSponsor` **영상 속 스폰서 구간 건너뛰기** — SponsorBlock 공개 API(`https://sponsor.ajay.app/api/skipSegments?videoID=…&categories=["sponsor"]`)를 `fetch`로 영상당 1회 조회한다. 페이지 컨텍스트 fetch라 `@grant` 추가가 필요 없고 CORS도 허용된다.
  - 응답은 `[{videoID, segments:[{category, segment:[start,end], actionType,…}]}]` 형태이며, 평면 배열 응답도 받아 정규화한다. `actionType`이 `skip`이거나 없는 구간만 사용하고 `mute`는 제외한다. `404`(DB에 없음)는 스폰서 없음으로 간주한다.
  - `timeupdate`(캡처 리스너, 문서 버블링 없음)에서 현재 시간이 구간 안(`t >= start && t < end - 0.4`)이면 `video.currentTime = end`로 이동하고 `스폰서 구간 건너뜀` 토스트를 띄운다. `isAdPlaying()` 중에는 seek하지 않는다(광고 스킵이 아니라 스폰서 스킵의 안전 가드).
  - 같은 끝점으로 3초 안에 반복 점프하지 않도록 막아 시킹 루프를 방지한다. `yt-navigate-finish`에서 캐시를 비우고 새 영상 ID로 다시 조회한다. 조회 실패·네트워크 오류는 조용히 스폰서 없음으로 처리하고 `[YTSub] SB …` 로그만 남긴다.
  - 캐시는 메모리(`sb`)에만 두므로 페이지를 새로 열면 다시 조회한다. 기본 카테고리는 `sponsor`만이며 `SB_CATS` 상수로 확장할 수 있다.
  - **v2.8.20 추가**: 홈·검색처럼 `?v=`가 없는 페이지에서는 `hasVideoId()` 가드로 조회 자체를 하지 않는다. v2.8.19는 `currentVideoId()`의 `location.href` 폴백 때문에 `SB https://www.youtube.com/ …`처럼 URL을 videoID로 보내는 헛조회가 있었다.
  - SponsorBlock에 데이터가 없는 영상은 `404`이며, 이때는 정상적으로 `스폰서 구간 0개`가 된다. 실제 스폰서 구간이 있는 영상에서만 건너뛰기가 동작하므로 실기 확인은 그런 영상으로 해야 한다.

4.5 **YouTube 광고 처리 (v2.8.22 → v2.8.34)** — 사용자 지시([HARD] 예외, `AGENTS.local.md` §6.1·`docs/CHANGELOG.md`)로 프리롤·미드롤 광고를 처리한다. `⚙ → YouTube 광고`의 마스터 `blockYtAds`(v2.8.31부터 기본 `true`) 아래 세부 옵션 3종이 있다. 모두 `@grant none` 페이지 컨텍스트에서 **재생 감지 후 스킵·음소거·숨김만** 한다. 저장 설정은 `ytTweaks.cfgRev.v1` 마이그레이션(→ rev 3)으로 `blockYtAds`는 1회 ON, `adSkipClick`ㆍ`adFastMute`는 1회 OFF로 정리된다.

- **세부 옵션 (v2.8.33 → v2.8.34)** — YouTube가 "광고 차단 프로그램은 허용되지 않습니다" 차단 화면을 띄웠을 때 Safari 실기로 원인을 가려냈다.
  - `blockYtAds` **광고 처리 사용 (마스터)** — 끄면 아래 옵션과 관계없이 `adTick`·광고 CSS가 모두 비활성되고, 광고 도중이면 저장해 둔 배속·음량을 복원한다.
  - `adSkipClick` **스킵 버튼 자동 클릭** (기본 `false`) — 재생 중 광고의 스킵 버튼과 배너 X를 자동으로 누른다. 자동 클릭이 YouTube 차단 화면을 유발하는 원인으로 확인돼 v2.8.34부터 기본 OFF.
  - `adFastMute` **스킵 불가 광고 음소거 + 16배속** (기본 `false`) — 스킵 버튼이 없거나 클릭이 실패하면 음소거 + 16배속으로 재생한다. 16배속 시청도 차단 화면 유발 원인으로 확인돼 v2.8.34부터 기본 OFF.
  - `adHideSlots` **광고 슬롯·배너 CSS 숨김** (기본 `true`) — `#masthead-ad`·`#player-ads`·컴패니언 광고 등 광고 슬롯을 `display:none`으로 숨긴다. 차단 화면과 무관함을 실기로 확인.
  - 기본값(마스터 ON + `adHideSlots`만 ON)에서는 플레이어 재생을 건드리지 않고 슬롯 CSS만 적용된다. 광고는 평소처럼 재생되고, 필요하면 사용자가 직접 스킵 버튼을 누른다. 세부 옵션은 기존 저장 설정에 없으면 새 기본값으로 병합된다.

- **실기 확인 결과 (v2.8.34)** — 사용자 Safari 테스트: ① `adSkipClick` ON + `adFastMute` ON → 광고 스킵 시 차단 화면이 간헐적으로 표시, ② `adFastMute` OFF + `adSkipClick` ON → 광고가 정상 재생되다 중간에 차단 메시지 표시, ③ 마스터만 ON(세부 옵션 3종 모두 OFF) → 광고가 정상 재생되고 직접 스킵하면 본편이 재생됨. 따라서 자동 스킵 클릭(합성 클릭)과 16배속 재생이 원인이며, 슬롯 CSS 숨김은 원인이 아니다.

- **감지** — `isAdPlaying()`이 `#movie_player.ad-showing`·`.ad-interrupting` 클래스를 먼저 보고, 없으면 `.ytp-ad-player-overlay`가 **실제로 보이는지**(`adBoxVisible`: `display`·`visibility`·`opacity`·크기·화면 밖) 확인한다. 광고 종료 후 DOM에 남은 숨은 오버레이를 광고로 오인해 음소거가 계속되는 것을 막는다.
- **스킵 (v2.8.26)** — 0.25초 주기 `adTick()`이 실제로 보이고 눌릴 수 있는 버튼만 클릭한다. `disabled`·`aria-disabled`·`pointer-events:none`·`opacity<=0.05`·숨김 조상·`ytp-ad-skip-button-disabled` 계열 클래스는 제외한다. 컨테이너가 잡히면 안쪽 `button`/`role=button`을 우선 누르고, 셀렉터는 `.ytp-skip-ad-button`, `.ytp-ad-skip-button-modern`, `.ytp-ad-skip-button`, `.ytp-ad-skip-button-container button`, `.ytp-ad-skip-button-slot button`, `.ytp-skip-ad-button-container button`, `button[class*="skip-ad"]`, `[id^="skip-ad"] button`, `[id^="skip-button"]`, `.videoAdUiSkipButton`을 사용한다. 클래스가 바뀐 UI는 버튼 텍스트·`aria-label`의 `건너뛰기`·`스킵`·`Skip`으로 찾는다. 이벤트는 `pointerdown → mousedown → pointerup → mouseup → click` 순서로 보낸다. 배너 광고의 X(`.ytp-ad-overlay-close-button`)도 같은 경로에서 누른다. 성공하면 `[YTSub] ad skip click` 로그(1초 스로틀).
- **클릭 실패 폴백 (v2.8.26)** — 스킵 클릭 직후 450ms(`AD_SKIP_GRACE_MS`)는 배속을 건드리지 않고 본편 전환을 기다린다. 유예 후에도 광고가 계속되면 클릭 실패로 보고 음소거 + 16배속으로 전환한다(`ad skip no effect — fast fallback`). 스킵 버튼은 2초 간격으로 재시도한다. 숨김·비활성 스킵 버튼은 클릭 성공으로 처리하지 않으므로 처음부터 고배속으로 간다.
- **스킵 불가 광고** — 스킵 버튼이 없으면 광고 시작 시점의 `playbackRate`·`muted`·`volume`을 한 번 저장하고 **음소거 + 16배속**으로 재생한다. 유튜브가 광고 중 배속을 1로 되돌리므로 매 틱 다시 적용한다. 로그: `ad start — click=Y/N fast=Y`, `ad fast x16`. `adFastMute`가 꺼져 있으면 이 단계를 건너뛰고, 광고 도중 끄면 즉시 원래 속도·음량으로 복원한다(`ad fast off — restored`).
- **종료 복원** — `isAdPlaying()`이 거짓이 되면 `adRestore()`가 예약된 유예·재시도 타이머를 지우고 저장해 둔 배속·음소거·음량을 그대로 되돌린 뒤 `ad end — restore rate=… muted=…`를 남긴다. 설정을 끄면 즉시 같은 복원 경로를 탄다.
- **기존 로직과의 경계** — 광고 중에는 `dsSaveRate`/`dsApplyRate`·`dsSaveVolume`/`dsApplyVolume`이 개입하지 않아 16배속·음소거가 사용자 저장값(`ytTweaks.rate.v1`·`ytTweaks.vol.v1`)을 오염시키지 않는다. `enforceQuality`·SponsorBlock `sbTick`은 기존 가드대로 광고 중 동작하지 않고, 자막의 `wasAd` 리셋 뒤 본편 상태가 재적용된다.
- **CSS 숨김** — `blockYtAds && adHideSlots`면 `#masthead-ad`, `#player-ads`, `.ytp-ad-overlay-container`, `.ytp-ad-image-overlay`, `.ytp-ad-text-overlay`, `.ytp-ad-slot`, `ytd-ad-slot-renderer`, `ytd-in-feed-ad-layout-renderer`, `ytd-promoted-*`, `ytd-display-ad-renderer`, `ytd-companion-slot-renderer`, `ytd-action-companion-ad-renderer`·`yt-action-companion-ad-renderer`(v2.8.31), 광고를 품은 `ytd-rich-item-renderer` 등을 `display:none`. **`.ytp-ad-player-overlay`는 숨기지 않는다** — 스킵 버튼이 그 안에 있다. v2.8.31의 컴패니언 광고 셀렉터는 시청 페이지 오른쪽 Google Antigravity 같은 액션 컴패니언 광고 카드를 덮는다. v2.8.33부터 `adHideSlots`를 끄면 규칙이 즉시 사라진다.
- **YouTube anti-adblock 차단 대응 (v2.8.33 → v2.8.34)** — `blockYtAds`가 켜져 있으면 YouTube가 "광고 차단 프로그램은 허용되지 않습니다" 화면으로 재생을 막을 수 있다. 차단은 스크립트 소스 판별이 아니라 광고 재생 중의 행동 신호로 보이며, v2.8.34 사용자 실기로 **합성 스킵 클릭과 음소거+16배속**이 원인임을 확인했다(슬롯 CSS 숨김은 무관). 두 옵션은 기본 OFF이고, 필요할 때만 `⚙ → YouTube 광고`에서 켠다. 차단 화면이 뜨면 Safari 개발자 콘솔로 `localStorage: ytTweaks.cfg.v1`의 `adSkipClick`·`adFastMute`(또는 `blockYtAds`)를 `false`로 바꿔 새로고침하거나 Shorts의 `⚙` 설정에서 끈다.
- **범위 밖** — 광고 요청을 가로채는 네트워크 차단은 하지 않는다(Safari 콘텐츠 차단기 영역). 광고 DOM·버튼 셀렉터가 바뀌면 스킵이 멈출 수 있으므로 `[YTSub] ad …` 로그로 확인하고 셀렉터를 갱신한다.

5. **영화관 모드 자동** — `ytd-watch-flexy[theater]` 없으면 `.ytp-size-button` 클릭. Shorts·임베드·**모든 전체화면**(`anyFullscreen()`: 표준·Safari 네이티브 `<video>` 전체화면·`.ytp-fullscreen`)에서는 적용하지 않는다. `wide=1` 쿠키로 첫 진입부터 유지. 2초마다 재적용.

6. **댓글·대댓글 자동 번역** — YouTube 자체 `번역` 링크를 클릭한다(별도 MT 호출 없음). watch는 `#comments`, Shorts는 댓글 패널(`target-id*=comment`) 또는 body를 감시해 패널이 열릴 때 처리한다. 셀렉터 `ytd-tri-state-button-view-model.translate-button[state="untoggled"]`(+`.translate-button`, `#translate-button` 폴백). `IntersectionObserver(rootMargin 600px)`로 화면 근처만 큐잉하고 700ms 간격으로 클릭(큐 상한 60). 한국어 스킵 판정은 **문자 종류 전체**를 센다 — 한글 음절·자모 + 라틴·그리스·키릴·히브리·아랍·가나·한자·태국 문자를 모두 `letters`로 집계하고, 한글이 1/3 이상일 때만 스킵(v2.8.2). 문자·숫자·기호·이모지만 있는 댓글, 이미 번역된 댓글(`state=toggled`), 내 댓글도 스킵하며 `data-ytko` 속성으로 중복 클릭을 막는다. 댓글 영역 MutationObserver(400ms 디바운스)로 스크롤·더보기로 추가된 댓글도 처리. 원문 복원은 YouTube가 붙이는 `원문 보기`를 그대로 쓴다. 원문 복원은 YouTube가 붙이는 `원문 보기`를 그대로 쓴다.

7. **제목·설명 자동 번역** — YouTube에는 시청자가 임의 영상의 제목·설명을 요청 번역하는 기능이 없어 Edge MT(`edge.microsoft.com/translate/translatetext`, `page-menu`와 동일 엔드포인트)를 쓴다. 제목(`ytd-watch-metadata h1 yt-formatted-string`)과 설명(`#description-inline-expander`)의 **텍스트 노드만** 20개씩 배치 번역해 링크·타임스탬프 구조를 보존한다. 한국어 우세면 스킵. 재시도는 **문장별 3회 상한**이며, MT가 원문을 그대로 돌려준 문장만 3회에서 포기한다(전역 실패 카운터는 **연속 네트워크 실패**만 세고 성공 시 0으로 리셋). 따라서 설명을 펼치거나 DOM이 다시 그려져 새 문단이 생겨도 계속 번역된다. YouTube가 설명/제목 DOM을 다시 그려도 **원문→번역 맵 + MutationObserver(500ms)** 로 네트워크 없이 즉시 재적용한다. 설명 아래 `원문 보기 (한국어 번역됨)` 버튼으로 복원(이후 재번역 중지).

8. **AI 요약 자동 + 고정 레이어** — 진입점 후보(`.you-chat-entrypoint-button` → 설명 youchat 섹션 button → `.ytp-suggested-action-badge`)를 수집해 **내부 실제 `button`을 클릭**하고, 1.8초부터 2.2초 간격으로 다음 후보를 재시도한다(최대 9초). 패널이 `EXPANDED` 되면(250ms 폴링·15초 컷). 정확 셀렉터 `[target-id="PAyouchat"]`이 없으면 열린 패널 중 youchat 흔적(`[class*="YouChat"]`·요약 칩)이 있는 것을 찾는다. 이어서 요약 칩을 누른다. **칩 탐색(v2.8.16)**: 유튜브가 칩 컴포넌트를 개편(`YouChatChips` → Spec 계열)해도 깨지지 않도록 클래스 대신 **패널 안에서 보이는 짧은 `<button>`** 을 모아 `/요약|Summar/` 문구로 고른다(1.2초 뒤에도 못 찾으면 문구 기반 마지막 수단). **응답 판정(v2.8.2)**: 칩 클릭 직전 패널의 기존 줄·칩 문구를 기준선으로 스냅샷하고, 기준선에 없던 신규 텍스트만 답변으로 인정한다. 60자 이상이면서 칩·UI 라벨(`질문하기`·`AI 요약`·`복사`·`닫기`·`AI도 실수를…`·`Gemini에게 물어보기` 등, v2.8.16 확장)을 걷어낸 뒤 40자 이상이어야 하고, 같은 텍스트가 3틱(≈1.8초) 유지되면 확정(45초 컷). 45초 안에 못 얻으면 텍스트를 확정하지 않고 `–`(미지원)로 둔다. 실패 시 `summary chip timeout btns=…`·`summary giveup … sample=…` 로그로 패널 구조를 남긴다.
   - **전체화면 가드 (v2.8.8)**: 자동 실행은 `anyFullscreen()`이면 스킵(`summary skip fullscreen`). 전체화면 진입 시 타이머 중지·열린 패널 닫기·고정 해제·그립 숨김, 해제 1.5초 뒤 재개. 패널이 열리면 유튜브가 패널 자리를 만들려고 전체화면 플레이어를 줄이기 때문이다. 수동 `✦` 클릭은 전체화면에서도 허용한다.
   - **위치 고정**: 패널 DOM을 옮기지 않고 CSS+인라인 `position:fixed`만 적용(Polymer 상태 보존). 좌표는 `sumClamp`가 창 안으로 보정한다(`top + h` 초과 시 높이 축소 후 위로 이동, v2.8.3). 요약 실행은 `sum.run` 토큰으로 소유권을 표시해, 영상이 바뀌면 이전 영상의 폴링·칩 클릭·답변 감시가 스스로 멈춘다(v2.8.4). 셀렉터는 `ytd-engagement-panel-section-list-renderer`와 `yt-engagement-panel-section-list-view-model` 두 태그를 모두 처리(target-id/태그 변형 대응). 사각형은 `localStorage: ytTweaks.sumRect`에 저장하며 다음 영상·재시작에도 같은 자리. 패널 헤더 드래그로 이동, 우하단 그립으로 리사이즈.
   - **`✦` 버튼**(PIP `⧉`·LOG `ⓘ` 아래): 열기/숨김 토글. 상태 `✦` 대기 · `…` 실행 · `✓` 준비 · `–` 미지원.
   - **캐시**: 영상별 결과를 `localStorage: ytTweaks.sumCache.v3`(스키마 `v:3`, 최대 12개·6KB)에 저장. 구 키(`sumCache`, `sumCache.v2`)는 읽지 않고 v2는 시작 시 1회 삭제한다 — v2.8.3까지는 늦게 끝난 이전 영상의 답변이 새 영상 키로 저장될 수 있었다. 지금은 저장 직전 `vid === currentVideoId()`를 다시 확인하고(`summary cache skip (vid mismatch)` 로그), `✦` 클릭 시점에도 영상 ID가 다르면 상태를 버린다. 재방문 시 자동 요청 없이 `✦` 클릭으로 카드(본문·`복사`·`원본 패널 열기`·`닫기`) 표시하며, 캐시도 응답 판정을 통과해야 쓰인다. 카드 스타일(v2.8.5): 열 때 다크/라이트를 판정해 표면색을 명시(다크 `#0f0f0f`/`#f1f1f1`, 라이트 `#fff`/`#0f0f0f`)하고, 헤더 18px/600 + `✕` 원형 닫기, 본문 15px/24px. 본문은 평문을 그대로 넣지 않고 `sumRenderBody`가 문단·`•` 글머리표로 렌더하며, 항목의 첫 `:` 앞부분(예: `채팅 AI와 AI 에이전트의 차이:`)을 굵게, 타임스탬프 `(01:46)`을 링크색으로 표시한다(텍스트 노드만 사용). 카드 사각형은 `sum.cardBase`에 보관하고 창 `resize`마다 `sumCardFit`으로 다시 클램프해 푸터가 화면 밖으로 밀리지 않게 한다.
   - Shorts·임베드에서는 버튼을 숨기고 자동 실행하지 않는다. `질문하기`는 로그인·18세 이상·자막 트랙이 있는 영상에서만 노출되며, 계정/영상별 차이가 있다 → 미노출 시 `–`.

9. **미니 플레이어 (v2.8.6)** — 댓글을 보려 스크롤해 플레이어가 화면 위로 빠지면 **좌상단(기본 320×180)**에 띄우고, 다시 올려 플레이어 자리가 보이면 원위치한다. 크기·위치는 `⚙` 패널에서 바꾼다.
   - **`body` 직속 오버레이**: `#ytko-mini-host`(`position:fixed; left:16; top:64; 320×180; z-index:90000; border-radius:10px`)를 만들고 **`#movie_player`를 그 안으로 옮겨 붙인다**. 유튜브 자체 미니플레이어도 플레이어를 재부모화하므로 지원되는 방식이며, 영상 엘리먼트를 복제·합성하지 않아 재생·디코딩·자막 세션이 유지된다.
     - body 직속이어야 페이지(댓글·추천)의 스태킹 컨텍스트에 갇히지 않는다. v2.8.6 1차 구현(`#movie_player`에 `position:fixed`만)은 플레이어 조상의 `z-index:auto` 스태킹 컨텍스트 때문에 **실기에서 댓글이 미니 창 위로 그려졌다**.
     - z-index 90000: 유튜브 상단바(≈2020)·댓글 위, 로그 팝업(100000)·AI 요약 카드(2147483000) 아래.
   - 옮긴 플레이어는 `position:static; width/height:100%`로 host를 채운다. 이동 직후 `window`에 `resize`를 1회 흘려 유튜브가 `<video>` 크기(`width/height/left/top` 인라인)를 다시 계산하게 한다 — 이걸 빼면 이전 크기(예: 916×515)가 남아 미니 창에서 잘려 보인다. 복귀 시에도 1회 호출.
   - **영상만 보이게**: `.ytp-chrome-top`·`.ytp-gradient-top`·`.ytp-ce-element`·`.ytp-suggested-action`·`.ytp-pause-overlay`·`.ytp-cards-teaser`와 스크립트 버튼(`#yt-pip-subs-btn`·`#yt-log-copy-btn`·`#yt-sum-btn`·`#yt-sum-grip`)을 `display:none`. 하단 컨트롤(재생/일시정지·음량)은 남긴다.
   - 원래 자리는 `#ytko-mini-slot`으로 표시한다. 이동 전후 부모 높이를 재서 **컨테이너가 접힌 만큼만** slot에 높이를 준다 → 이중 여백·댓글 튐 없음. 복귀는 `mini.parent`/`mini.next`로 **원래 부모·원래 순서**에 되돌린다.
   - 판정: 플레이어 하단이 뷰포트 위로 `24px` 넘게 빠지고 `scrollY ≥ 80`이면 표시. 복귀는 `slot.top + 원래높이 > 24`. `scroll`(window 캡처 + rAF 1회) · `resize` · `fullscreenchange` · `yt-navigate-finish` · 1초 폴링에서 판정한다.
   - 예외: Shorts·임베드·홈, 전체화면(`fullscreenElement`/`webkitFullscreenElement`/`video.webkitDisplayingFullscreen`), 시스템 PIP, 유튜브 자체 미니플레이어(`ytd-miniplayer[active]`)에서는 개입하지 않는다. **진입 시점에** 광고가 재생 중이면 띄우지 않고, 떠 있는 중 시작된 광고는 유지한다.
   - 로그: `[YTMini] enter … host=<left>,<top> <w>x<h> vp=<w>x<h>` / `exit why=scroll-back|navigate|ineligible|anchor-lost|slot-lost`. `was`(이동 전 위치)와 `host`(이동 후 사각형)를 함께 남겨 위치 이상을 로그 1줄로 판정한다.

10. **⚙ 설정 패널 (v2.8.7, v2.8.8~v2.8.22 확장)** — 플레이어 오버레이 `⚙` 버튼으로 설정 모달을 열고, 위 항목을 코드 수정 없이 토글한다. 섹션: 데이터 절약 / 재생 / 자막 / 한국어 읽기 보조 / 플레이어 UI / 스폰서 / YouTube 광고 / 미니 플레이어 / 시청 편의 / 저장.
    - 단일 파일·`@grant none` 유지: `GM_*` 대신 `localStorage: ytTweaks.cfg.v1` 사용. 읽기는 시작 시 1회, 쓰기는 변경·가져오기·초기화 때만.
    - 로드 시 `cfgMerge`가 저장값을 기본값에 병합한다. 불리언은 타입 일치만 인정, 화질은 허용 목록, 숫자는 `CFG_LIMITS`(`miniW` 200–640, `miniLeft`/`miniTop` 0–1000)로 클램프, 문자열은 공백 제거·12자 제한. 손상된 JSON은 기본값으로 복구.
    - 모달은 `position:fixed` 배경 + 760px 카드(최대 94vw·86vh, 본문 스크롤), z-index `2147483010`(요약 카드 `2147483000` 위). 로그 패널과 겹치지 않게 로그 패널을 닫고 연다.
    - 변경 즉시 저장 후 `applyCfg(prev)`가 이전 스냅샷과 비교해 필요한 부분만 재적용한다. 저장 실패 시 현재 세션에만 적용하고 상태줄에 알린다.
    - 내보내기/가져오기/초기화는 위 설정 절 참조. 가져오기·초기화 후 `settingsRefresh()`로 모든 컨트롤 값을 다시 채운다.
    - `[YTCfg] loaded/panel built/panel open/set …/import/reset/apply fail` 로그로 상태를 추적한다.

11. **데이터 절약 (v2.8.8)** — 마스터 `dataSaver`가 켜야 아래 9개 항목이 동작한다. 숨김은 CSS 한 장(`#ytko-ds-css`)으로 처리하고 끄면 규칙이 사라진다.
    - `blockPreviews` **호버 미리보기 차단**: `yt-open-video-preview-action`·`yt-video-preview-action`을 캡처 단계에서 `stopImmediatePropagation`+`preventDefault`. 이미 만들어진 `#video-preview video`는 `pause()`+`muted`. 미리보기 DOM은 `display:none`.
    - `lowThumbs` **썸네일 저해상도**: `i.ytimg.com/vi/<id>/hqdefault|hq720|maxresdefault|sddefault.jpg` → `mqdefault.jpg`(320×180). `src`와 `srcset`(1x/2x) 모두 치환.
    - `noAutoplay` **다음 영상 자동재생 끄기**: `.ytp-autonav-toggle-button[aria-checked="true"]`를 클릭해 유튜브 자체 토글을 OFF로 유지한다(강제로 켜지 않음).
    - `hideRelated` 오른쪽 추천(`#secondary`/`#related`), `hideEndScreens` 종료 화면·카드·일시정지 오버레이, `hideShorts` Shorts 선반·가이드 항목, `slimFeed` 믹스·재생목록 선반(`:has()` 필요)을 숨긴다.
      - **v2.8.10**: 새 UI의 종료 화면은 `.ytp-fullscreen-grid`(추천 그리드)로 그려진다. 구형 `.html5-endscreen`만 숨기면 영상 끝 추천 그리드가 남으므로 `.ytp-fullscreen-grid`·`.ytp-more-videos-button`·`.ytp-endscreen-content`를 함께 숨긴다. 그리드를 숨기면 마지막 프레임 위에 깔끔하게 남는다(다음 영상 썸네일 오버레이는 opacity 0).
    - `bgQuality` **백그라운드 144p**: 탭이 숨겨지면 `wantHeight()`가 144가 되어 화질을 낮추고, 돌아오면 `targetHeight`로 복원. PiP·전체화면은 제외. **v2.8.11: 재생 중에는 적용하지 않는다**(화질 전환이 재생을 0초로 되감으므로). 일시정지 상태이거나 다음 영상 시작 시 반영된다.
    - `slowGuard` **버퍼링 강등**: 90초 안에 3회면 144p로 낮추고 3분 쿨다운. 토스트로 알린다(실제 적용은 일시정지·다음 영상 시작 시). **v2.8.11: Safari가 정상 재생 중에도 보내는 `stalled`는 세지 않고, 5초 내 중복·재생 10초 이전·자체 화질 전환 직후 3초도 제외**한다. 이전에는 정상 시작만으로 8초 만에 144p로 떨어져 영상 내내 유지됐다.
    - `dataMeter`(독립) **데이터 미터**: 화질별 비트레이트 표로 추정한 MB를 플레이어 우하단에 표시. 정확값이 아니며 미니 플레이어 안에서는 숨긴다.

12. **시청 편의 (v2.8.8)**
    - `rememberRate`·`rememberVolume`: `ratechange`/`volumechange`에서 `ytTweaks.rate.v1`·`ytTweaks.vol.v1`에 저장하고 영상 교체 시 복원.
    - `rateKeys`: `Alt+[`·`Alt+]` 0.1 단위(0.25–4.0) 조절 + 토스트.
    - `abLoop`: `Alt+A` 시작 · `Alt+B` 끝(0.3초 이상) · `Alt+X` 해제. `timeupdate`에서 B에 닿으면 A로 되감는다. 0.0초 시작도 허용(`hasA` 플래그).
    - `origAudio`: `getPlayerResponse().captions.playerCaptionsTrackListRenderer.defaultAudioTrackIndex` → `audioTracks[].audioTrackId`로 원본 트랙을 찾아 `setAudioTrack`. 실패 시 `isOriginalTrack`, 이름(`원본|original`) 순 폴백. 전체화면 해제·영상 교체 후 재적용.
    - `shortsToWatch`: `/shorts/<id>` → `/watch?v=<id>`.
    - `fitGuard` **전체화면 크기 자동 복구**: 전체화면에서 1초마다 영상 중심이 화면 중심에서 32px 이상 벗어나면 `[YTFit] off-center` 로그 후 `resize`를 최대 4회 흘려 유튜브 레이아웃 재계산을 유도한다.
    - **주기 작업 경량화**: 2초 유지보수(자막·PIP·영화관·이벤트·댓글·번역·요약 버튼·`⚙`·백그라운드 판정)를 타이머 하나로 통합하고, 데이터 스캔은 3초 주기·MutationObserver 스로틀 800ms로 낮춰 타이머 8개와 DOM 조회를 줄였다.

13. **자막 위치 (v2.8.10 → v2.8.25)** — `⚙ → 자막`에서 숫자 입력, **지금 자막 위치로 고정**, **자막 위치 초기화** 세 가지로 자막 창을 옮기고 새로고침 후에도 유지한다. 유튜브 자체 드래그는 다음 자막 줄에서 초기화되어 저장되지 않으므로, v2.8.25부터 스크립트가 드래그를 가로채 직접 저장한다.
    - **숫자 입력 즉시 반영 (v2.8.25)**: `input` 이벤트마다 저장·CSS 재적용. 빈 값이나 `-`만 입력 중일 때는 건너뛰고, `change`(포커스 아웃)에서 클램프한 값을 다시 표시한다. 예전에는 `change`만 기다려 입력이 안 먹는 것처럼 보였다.
    - **지금 자막 위치로 고정 (v2.8.25)**: 화면에 떠 있는 `.caption-window.ytp-caption-window-bottom`의 실제 rect를 플레이어 기준 가로·세로 %로 환산해 저장한다(가로 1~90·세로 0~90). 자막이 없으면 "자막이 화면에 없습니다"를 표시하고 아무것도 바꾸지 않는다. 유튜브 자체 드래그로 옮긴 뒤 눌러도 된다.
    - **자막 위치 초기화 (v2.8.25)**: `captionLeft=0`·`captionBottom=0`으로 되돌려 유튜브 기본(가운데·아래 2%)으로 복귀한다.
    - `captionBottom` **세로**: `.caption-window.ytp-caption-window-bottom{bottom:X%!important;margin-bottom:0!important}`. 플레이어 높이 기준 %라 화면 크기가 바뀌어도 비율 유지. `margin-bottom`을 0으로 고정해 컨트롤 표시/숨김(`61px ↔ 0`)에 따라 자막이 튀지 않는다.
    - `captionLeft` **가로 (v2.8.25 의미 변경)**: `left:X%!important;right:auto!important;width:auto!important;max-width:(100−X)%!important;margin-left:0!important;text-align:left`. 왼쪽 끝이 정확히 X%가 되고, 긴 자막은 플레이어 오른쪽 끝에서 줄바꿈되어 잘리지 않는다. (v2.8.10의 `margin-left:X%`는 유튜브 인라인 `-폭/2`를 덮어써 `50+X`%에서 시작했고 오른쪽이 잘렸다.)
    - **드래그 저장 (v2.8.25)**: 자막 창을 마우스로 끌면 `window` 캡처 `mousedown`에서 유튜브 자체 드래그를 막고(`preventDefault`+`stopImmediatePropagation`), 3px 이상 움직이면 `html.ytcap-drag` + `--ytcap-dx/--ytcap-dy` translate로만 미리보기한다(유튜브 인라인 스타일 불변). `mouseup`에서 왼쪽·아래 끝을 %로 환산해 저장하고 `dsCss()` 재적용 + `settingsRefresh()`로 ⚙ 입력값을 맞춘다. 가로는 1~90, 세로는 0~90으로 클램프하고, 드래그 직후 click 1회를 막아 재생/일시정지가 눌리지 않게 한다.
    - 0이면 규칙 자체를 만들지 않아 유튜브 기본 동작(컨트롤 바로 위, 가운데) 그대로다. 값 변경·버튼은 `applyCfg → dsCss()`로 즉시 반영되고, `settingsRefresh()`가 입력값을 맞춘다.
    - 상단 자막 모드(`.ytp-caption-window-top`)에는 적용하지 않는다(하단 모드 전용).

## 적용 범위
- `youtube.com` / `youtube-nocookie.com` / `youtu.be` 전역(v2.8.27 `youtube-nocookie.com` 추가). Shorts(`#shorts-player`) 별도 대응: 자막 ON 판정은 렌더 여부 포함, OFF는 aria 버튼·양 모듈 track 초기화·`c` 키 순 폴백, 스크롤 감지는 URL+영상 src 병행.
- SPA 인페이지 이동(`yt-navigate-finish`) 시 재적용. 모든 플레이어 API 호출은 try/catch.
- 임베드(`/embed/`): 스크립트가 주입되면 화질·자막·광고·PIP 로직이 동작하고 `⚙` 최소 설정 패널을 열 수 있다(WebKit 수동 주입 테스트 확인). `✦` 요약·채팅 버튼은 숨기고 PIP·로그·설정 버튼만 둔다.

## 검증
- `node --check src/youtube-tweaks.user.js`
- 가짜 YouTube DOM 하네스(로컬 HTTP, 플레이어·메타데이터·댓글·요약 패널 스텁)로 확인:
  - 영어 댓글 2건 클릭·한국어 댓글 1건 스킵, `data-ytko` 마킹
  - 제목·설명 번역 적용 및 `원문 보기` 복원
  - 요약 자동 실행 → 패널 `EXPANDED` → 칩 클릭 → 응답 캐시 → `✓`
  - 패널 고정 좌표 적용, 헤더 드래그·그립 리사이즈 후 `ytTweaks.sumRect` 저장
  - 숨김 토글 시 그립 동기화, 캐시 카드 열기/닫기, 카드→원본 패널 재실행
  - 콘솔 에러 없음
  - (v2.8.1) 커스텀 엘리먼트 내부 button만 반응하는 진입점 클릭 성공 / `PAyouchat`이 아닌 target-id 패널도 고정 / 설명 DOM 재렌더 후 MT 호출 0회로 재번역 / `/shorts/`에서 observer ready·댓글 2건 번역
  - (v2.8.4) 영상을 연속 전환하며 `✦`를 눌러도 다른 영상 요약이 뜨지 않음(`summary cache skip` 로그 확인) / 콘솔 `script loaded (v2.8.4)`
  - (v2.8.5) 캐시 카드에 `•` 글머리표·굵은 리드인·파란 타임스탬프가 보이고 `복사` 푸터가 항상 화면 안에 있음 / 창을 줄여도 푸터 유지 / 콘솔 `summary card body=<보임>/<전체>`
  - (v2.8.2) 키릴·한자 댓글이 스킵되지 않고 번역 큐에 들어감 / 칩·헤더만 있는 패널 텍스트가 답변으로 확정되지 않음(`–`) / 오염된 구 캐시(`sumCache`) 미사용, `sumCache.v2`만 히트
  - (v2.8.6) 실제 시청 페이지(Chromium 1000×700)에 주입 — 표시: host `16,64 320×180`, 플레이어 부모 `ytko-mini-host`, `<video>`가 `320×180`으로 재계산(잘림 없음), 미니 창 중앙 `elementsFromPoint` 최상단이 `video`(댓글이 위로 그려지지 않음), `.ytp-chrome-top`·`#yt-pip-subs-btn` `display:none`, 이동 후에도 재생 계속, 페이지 높이 `3388 → 3388` 불변, 복귀 시 부모 `player-api`·`<video>` 916×515 복원·slot 제거, 임계값 `y=900` 표시 / `y=500` 해제 / `y=300` 해제, 광고 중 미표시
  - (v2.8.7) 설정 패널 — 열기/닫기(배경·ESC·`✕`), 열린 동안 space·k·j·l이 재생을 건드리지 않음 / 토글·셀렉트 변경이 즉시 저장·적용되고 새로고침 후 유지 / PIP OFF 시 `⧉`만 제거, `ⓘ`·`⚙` 유지, 다시 ON 시 `⧉` 재생성 / 요약 버튼 OFF 시 `✦`·고정 레이어 숨김, 자동 실행 OFF+버튼 ON에서 `✦` 수동 동작 / 내보내기 클립보드+텍스트 영역, JSON 가져오기(빠진 키 기본값·범위 클램프)·동적 자막 언어 옵션 / 3초 2단계 초기화 / 손상된 저장값 기본값 복구 / `400×225`·left 40·top 80 미니 CSS 재생성 / VP9 토글이 `canPlayType`에 즉시 반영 / 콘솔 에러 없음
  - (v2.8.8) 데이터 절약·전체화면 — `[YTData] init saver=on`, 콘솔 에러 0 / 썸네일 `hqdefault`·`hq720`·`maxresdefault`·`srcset` → `mqdefault` / `⚙`에 데이터 절약 11·시청 편의 7 키 생성, 토글 → 저장 → CSS 즉시 반영(`#secondary` none) / `dataSaver` OFF 시 절약 CSS 전부 제거·`dataMeter` 유지 / 미리보기 이벤트 `defaultPrevented=true`·다른 리스너 미수신 / `Alt+]` → `1.1×`·토스트·`ytTweaks.rate.v1` / A-B 0→10초 반복·`Alt+X` 해제 / `.ytp-fullscreen` 중 크기 버튼 클릭 0회(비전체화면 1회) / 오프센터 `[YTFit] enter→off-center→repair poke→exit` / 백그라운드 `bg 144p`·복귀 `bg restore 240p`
  - (v2.8.8, Safari 실기 2026-11-08): 전체화면 진입·해제 정상(영상 축소 없음) / 전체화면 중 자동 요약 스킵(`summary skip fullscreen`)·해제 후 현재 영상으로 실행 / 데이터 절약·시청 편의 정상 / 체감 부하 없음
  - (v2.8.10) 자막 위치 — `⚙ → 자막`에 세로/가로 입력 2개 생성, 값 변경 → `#ytko-ds-css`에 규칙 즉시 반영, 0으로 되돌리면 규칙 제거, 새로고침 후 값·규칙 유지 / 실제 유튜브 CSS에서 목업 자막 창(폭 220·500) 측정: `bottom=12%`(413px 기준 49.55px), `margin-bottom=0`(autohide 전후 동일), 가운데 오프셋 `-8%`(플레이어 폭 550 → -44px)가 **자막 길이와 무관하게 동일**, `position:absolute` 유지 / 콘솔 에러 0
  - (v2.8.25) 자막 위치·드래그 — 실제 시청 페이지(Chromium, 플레이어 378×240)에 주입: 가로 42·세로 14에서 자막 왼쪽 끝 42%(159px)·오른쪽 끝 100%(378px)·`max-width:58%`·`margin-left:0`(오른쪽 잘림 없음), 아래 끝 14%(33.59px) / 자막 중앙에서 +45/−25px 합성 드래그: `mousedown` `defaultPrevented=true`, 드래그 중 `html.ytcap-drag`·`transform:matrix(1,0,0,1,45,-25)`만 적용되고 유튜브 인라인 `left:50%;margin-left:-110px`는 불변 / 놓은 뒤 cfg `54/24` 저장, 왼쪽 끝 54%(204px)·아래 끝 24%(57.6px)·`max-width:46%` 재적용, ⚙ 입력값 `54`·`24` 동기화 / 가로·세로 0에서 유튜브 기본 그대로(왼쪽 189px=50%, `margin-left:-82px`, 아래 4.8px=2%), 가로 1에서 왼쪽 끝 1%(3.77px)·`max-width:99%` / 입력 120 → 90 클램프 / 콘솔 에러 0
  - (v2.8.25) 자막 위치 버튼·즉시 입력 — 자막 없음 상태에서 **고정** → "자막이 화면에 없습니다" 안내·값 불변 / 테스트 자막을 30%·20%에 두고 **고정** → cfg `30/20`, ⚙ 입력 `30`·`20`, CSS `left:30%!important`·`bottom:20%!important`, 실제 렌더 30%·20% / 숫자 입력 `4`→`42`를 `input` 이벤트로 보내면 각각 즉시 cfg·CSS 반영(입력값 유지) / `120`을 `change`로 보내면 `90` 표시·저장 / 빈 값 `change` → 현재값 `90` 복원 / 세로 `0` → bottom 규칙 제거 / **초기화** → cfg `0/0`·가로·세로 규칙 제거·안내 표시 / 콘솔 에러 0
  - (v2.8.10) 종료 화면 — 실제 영상 종료(`ended-mode`) 후 표시되는 큰 요소는 `.ytp-fullscreen-grid`(추천 그리드)뿐이고 구형 `.html5-endscreen`은 이미 `display:none`이었다. 새 규칙 적용 시 `.ytp-fullscreen-grid` `display:none`, 남는 큰 요소는 마지막 프레임 `video`·그라디언트뿐(다음 영상 썸네일 오버레이는 `opacity:0`)
  - (v2.8.10) und 오디오 추론 — 실제 사례 `x_gSSQXiT7A`(오디오 id=und·ASR=en): 수정 전 `action=OFF reason=unknown-audio`로 켜도 꺼짐 → 수정 후 `lang-infer asr=en` → `action=ON reason=foreign+ko`, `setOption`에 `{languageCode:'en', translationLanguage:{languageCode:'ko', languageName:'한국어'}}` 1회 호출 / 실제 플레이어에서 트랙 표시가 `영어 (자동 생성됨) >> 한국어`로 확인됨(이전 `>> undefined`) / 음성 케이스 회귀: ASR=ko·수동 자막만·ASR 2개(모호) 모두 `setOption` 0회·자막 꺼짐 유지 / 콘솔 에러 0
  - (v2.8.11) 재생 중 화질 전환의 재시작 — 실제 플레이어에서 재생 2.9초에 240p 강제: `emptied`(13ms) → `loadstart`(26ms) → `playing`(698ms), **`currentTime` 2.9 → 0초로 리셋** 후 처음부터 재생. 사용자가 본 "1초 재생 → 다시 로딩 → 다시 재생"과 일치
  - (v2.8.11) 재생 전 지정 — `loadstart`(ct=0) 시점에 지정하면 240p로 시작하고 `playing` 이후 `currentTime` 0→6.2초 연속 증가, 재시작 없음. 스크립트 주입 후 `loadVideoById` 재현, `[YTQual] set 240p cur=unknown ct=0 paused=false` 1회
  - (v2.8.11) 재생 중 hold — 재생 중 현재 화질을 `tiny`로 속여 불일치를 만들고 4.5초 관찰: `[YTQual] hold playing cur=tiny want=240p` 1회, `setPlaybackQuality`·`setPlaybackQualityRange` 호출 **0회**, `currentTime` 46.8→51.3초 연속 재생
  - (v2.8.11) slow guard 오탐 — `stalled` 3회 + `waiting` 3회를 2초 안에 주입 → 강등 없음(중복 제거·stalled 무시). 이후 5.5초 간격 `waiting` 2회 추가 → 세 번째 서로 다른 정지에서만 `slow guard 144p`, 이어 `[YTQual] hold playing cur=small want=144p`로 재생 중 적용 보류(재시작 없음). 콘솔 에러 0
  - (v2.8.12) 오버레이 버튼 정렬 — 소스의 `OV_BTN_CSS`·`ovLayout`을 그대로 추출해 목업 플레이어(854×480)에서 측정: 네 버튼 모두 `32×32`, `x` 동일, `y` 12 → 50 → 88 → 126(6px 간격) / 요약 버튼 제거 후 `ovLayout` 재실행 시 설정 버튼이 126 → 88로 당겨져 빈칸 없음 / 스크린샷에서 상자 크기·간격·표면이 동일
  - (v2.8.12) `node --check` 통과
  - (v2.8.13) 라이브 채팅 — 목업 시청 페이지(`/watch`, `ytd-watch-flexy`·`#chat`·`#related`)에 주입: 5버튼 `32×32`·x 810·y 12/50/88/126/164(6px 간격) / 채팅 버튼 클릭 → `#chat` `display:none`, `hideLiveChat:true` 저장, 파란 하이라이트, `aria-pressed=true`, 툴팁 `라이브 채팅 보기`, `#related` 유지 / 재클릭·`⚙` 체크박스와 양방향 동기화 / 새로고침 후 숨김 유지 / 채팅 프레임 제거 2.6초 뒤 버튼 자동 제거 / 호버 중 2초 틱에도 opacity 1 유지 / 페이지 에러 0 (**23/23**)
  - (v2.8.14) 플레이어 영역 — 실제 유튜브 라이브 페이지(Chromium 1012×1260)에 `hideRelated:true`로 주입: `#secondary` `display:none`, 플레이어 `644×362 → 980×551`, `<video>` `644×362 → 980×551`, `[YTFit] fill 640x360 video=538x303` 로그, 스크린샷에서 검은 여백 제거 / 목업 하네스에서 플레이어 상자만 `854×480 → 1200×675`로 늘리고 `<video>`를 `854×480`에 고정 → 1.4초 안에 `1200×675`로 맞춤, `setSize()` 호출 1회 / `node --check` 통과 / **25/25**
  - (v2.8.15) 채팅 패널 자리 — 목업 하네스에 유튜브식 `#show-hide-button` + `collapsed` 상태를 추가: 우리 채팅 버튼으로 숨기면 네이티브 토글 1회·`collapsed` 설정, 다시 보기로 돌리면 2회·`collapsed` 해제 / 실제 유튜브 라이브 페이지(WebKit 1349×900, 극장 모드·`hideRelated:true`): 숨김 전 플레이어 931×731·오른쪽 여백 418px → 자동 네이티브 접기 후 1333×731·여백 16px / `[YTCfg] chat native collapse` 로그 / 다시 보기 토글 시 채팅 402px 복귀 / **27/27**
  - (v2.8.16) 개편 AI 패널 — `node --check` 통과, `_workspace/sum-test/logic-test.js`(소스의 `SUM_NOISE` 실사용) **PASS** / Safari 실기(v2.8.16, 2026-11-20): `summary snapshot lines=8 chips=5` → `summary chip click chips=5 txt=동영상을 요약해 줘` → `summary ready len=697` → 카드 본문 716px 표시 / 다음 영상도 `ready len=590`, 영상 전환 시 이전 요약 미혼입
  - (v2.8.17) 상품 카드 1차 시도 — 실제 유튜브 시청 페이지(WebKit, `watch?v=WlvizVh2g54`)에서 셀렉터 확인: 카드 `button.ytp-button.ytp-suggested-action-badge.ytp-timely-shelf-present.ytp-featured-product`(내부 `-container`·`-thumbnail`·`-details`·`-overflow-icon`·`-affiliate-disclaimer`) / 주입한 규칙으로 `display:none` 확인, 규칙 제거 시 원복 / 같은 `.ytp-suggested-action-badge`를 쓰는 AI 요약 버튼(`.ytp-suggested-action`, `-with-controls`)은 규칙에 매칭되지 않음 / `node --check` 통과 → **Safari 실기에서 카드가 그대로 보여 실패**(카드가 `#movie_player` 밖 새 UI로 이동)
  - (v2.8.18) 상품 카드 2차 — 사용자 제공 DOM + WebKit 실측(`watch?v=UksDAg7Y31Q`, 33초 이후): 카드가 `ytd-watch-flexy #shopping-timely-shelf > yt-shopping-timely-shelf-content-view-model`에 있고, 내부는 `yt-shopping-content-line-view-model`(상품명·`수수료 지급`·판매처) + `button[aria-label="보기"]` + `button[aria-label="작업 메뉴"]` / 규칙 주입 시 `#shopping-timely-shelf` `display:none`(box 0), 제거 시 `display:block` 원복 / `.ytp-suggested-action-badge`·`.ytp-suggested-action`(AI 요약 계열)은 매칭되지 않음 / `node --check` 통과 / **Safari 실기(2026-11-27) 카드 사라짐 확인**
  - (v2.8.19) 스폰서 3종 — `node --check` 통과 / SponsorBlock 실응답: `access-control-allow-origin: *`(페이지 컨텍스트 fetch 가능), DB에 없는 영상은 HTTP 404 → 스폰서 없음(`[]`) 처리 / `sbCollect`가 `[{videoID, segments:[…]}]`와 평면 배열을 모두 받고 `actionType: 'mute'` 구간은 제외 / **Safari 실기 미확인**(배지·피드 카드·구간 건너뛰기 3종 모두 사용자 확인 필요)
  - (v2.8.20) 실기 피드백 대응 — `node --check` 통과 / 관련 영상 디스플레이 광고(`ytd-display-ad-renderer`)·`ytd-banner-promo-renderer`·`ytd-companion-slot-renderer`·광고를 품은 `ytd-rich-item-renderer` 셀렉터 추가 / `sbEnsure`에 `hasVideoId()` 가드 추가(홈 URL 헛조회 제거) / **Safari 실기 미확인**(사용자 재확인 필요)
  - (v2.8.21) 카드 텍스트 판별 보강 — `node --check` 통과 / 배지·메타 텍스트가 `스폰서`·`Sponsored`인 카드 컨테이너를 JS로 숨기고, 미탐지 시 페이지당 최대 4회 `SPONSOR probe` 로그(태그·클래스·텍스트) / **Safari 실기 미확인**(사용자 재확인 필요: 사이드바 Adobe 카드 미표시 + 콘솔 `SPONSOR hide`/`probe`)
  - (v2.8.22) YouTube 광고 — `node --check` 통과 / 스킵 버튼 5종 + 배너 X 클릭 경로, 스킵 불가 시 음소거·16배속 적용/종료 복원, 광고 중 `dsSave/ApplyRate·Volume` 가드, 숨은 `.ytp-ad-player-overlay` 오탐 방지 확인 / Sponsor probe `display:none` 제외·`.ytBadgeShapeText` 추가 / **Safari 실기 미확인**(사용자 확인 필요: 프리롤·미드롤 스킵 또는 음소거 고배속, 종료 후 원래 음량·배속 복원, `⚙ → YouTube 광고` OFF 시 원복)
  - (v2.8.23) 실기 피드백 대응 — 16배속은 동작하지만 스킵 버튼 클릭이 안 됨 + 플레이어 좌하단 광고 레이어 잔존 / 스킵 클릭에 `pointerdown`·`mousedown`·`pointerup`·`mouseup` 선행 디스패치 추가, `button[class*="skip-ad"]`·`__skip-button-slot button`·`__skip-button-container button` 셀렉터 보강 / 신형 광고 레이어 하위 컨테이너(`__ad-info-container`·`__player-card-container`·`__ad-disclosure-banner-container`·`__action-button-container`·`.ytp-ad-player-overlay-flyout-cta`) CSS 숨김(스킵 버튼 컨테이너는 보존) / `node --check` 통과 / **Safari 실기 미확인**(사용자 확인 필요: 스킵 버튼이 뜬 광고에서 즉시 넘어감, 좌하단 광고 레이어 미표시)
  - (v2.8.24) 설명 번역 중단 버그 — 원인: `meta.tries`가 영상당 수명 카운터라 **성공한 번역 세션도 +1** 했고, 4회 누적 뒤 새로 렌더된 문단은 영원히 번역되지 않았다(로그: `nodes=34 try=1` → `nodes=2 try=2..4` → 이후 무응답). 수정: 성공 시 `meta.tries=0` 리셋(전역 카운터는 연속 네트워크 실패만 셈), 문장별 시도 카운터 `meta.att` 추가 — MT가 원문을 돌려준 문장만 3회에서 포기하고 다른 문장·새 문단은 계속 번역. `metaSoon()`으로 busy/디바운스 재호출 통합, 완료 직후 300ms 뒤 새 노드 회수. 같은 버전에서 **광고 기능 기본 OFF**(`blockYtAds: false`, 코드 유지). `node --check` 통과 / **Safari 실기 미확인**(사용자 확인 필요: 설명 펼침 후 모든 문단이 한국어로 번역되고 콘솔 `meta translate`가 새 문단마다 다시 찍히는지, 패널에서 광고 항목이 꺼져 있는지)
  - (v2.8.26) 광고 스킵 — Playwright WebKit 목 하네스 **27/27 PASS**: 숨김(`opacity:0`·`visibility:hidden`)·비활성 스킵/닫기 버튼은 클릭하지 않고 고배속 적용 / 보이는 스킵 버튼 클릭 성공 시 광고 종료·본편 복원(250ms 지연 전환 포함, 본편 16배속 없음) / 클릭 실패 시 450ms 유예 뒤 16배속 폴백 / 스킵 불가 광고 고배속·종료 후 배속·음소거·음량 복원 / 텍스트 폴백·컨테이너 안쪽 버튼 클릭 / `blockYtAds` OFF 무동작 / 로드 로그 `v2.8.26` / `node --check` 통과 / 실제 YouTube 헤드리스 프로브는 광고 미송출로 중간광고 DOM 미캡처 — **Safari 실기 미확인**(사용자 확인 필요) / 임베드 WebKit 수동 주입: `www.youtube.com/embed`·`www.youtube-nocookie.com/embed` 모두 `#movie_player` API 사용 가능, `targetHeight:240`→`small`·`144`→`tiny` 전환, `[YTSub] action=ON reason=foreign+ko` 로그 확인, 설정·요약·채팅 버튼 숨김·PIP/로그 버튼 생성. `youtube-nocookie.com`은 현재 `@match` 밖.
  - (v2.8.28) YouTube Premium 프로모션 — Playwright WebKit 목 하네스 `_workspace/yt-premium-test/test.js` **21/21 PASS**: 새 UI `/premium` 카드·링크 없는 `YouTube 추천` 카드·가이드 `프리미엄으로 가입하세요`(링크 유무)·`ytd-guide-signin-promo-renderer`·spotlight/statement/mealbar/좌하단 팝업 숨김 / 일반 영상 카드·`YouTube Premium` 후기 영상·일반 가이드 항목 유지 / SPA 동적 삽입 숨김 / 노드 재사용 시 마커·표시 원복 / `hideSponsoredCards` OFF 시 전부 표시·마커 없음 / `PROMO hide` 로그 / `node --check` 통과 / 기존 `_workspace/yt-ad-test/test.js` **27/27**, `_workspace/yt-embed-test/test.js` **54/54**, `_workspace/bah-test/test.js` **69/69** 유지 / **Safari 실기 미확인**(로그인 상태 Safari YouTube DOM의 실제 카드·왼쪽 프롬프트 태그 미확인 — 사용자 확인 또는 DevTools `outerHTML` 필요).
  - (v2.8.30) 알약형 `제품 보기` 배지 — Playwright WebKit 목 하네스 `_workspace/yt-product-pill-test/test.js` **11/11 PASS**: `.ytp-suggested-action-badge-expanded` 알약 hidden·동적 삽입 hidden, `#shopping-timely-shelf`·`.ytp-featured-product` hidden, AI 요약 버튼(`.ytp-suggested-action`)·일반 플레이어 버튼 visible / `hideProductCard` OFF 시 알약·구 카드 표시 원복 / `node --check` 통과 / 기존 `_workspace/yt-shorts-shop-test/test.js` **13/13**, `_workspace/yt-premium-test/test.js` **21/21**, `_workspace/yt-ad-test/test.js` **27/27**, `_workspace/yt-embed-test/test.js` **54/54** 유지 / **Safari 실기 미확인**.
  - (v2.8.29) Shorts 쇼핑 스티커 — Playwright WebKit 목 하네스 `_workspace/yt-shorts-shop-test/test.js` **13/13 PASS**: `.ytOverlayProductStickerHost`·`:has` 래퍼·`yt-product-sticker-action`·`yt-product-sticker-view-model`·`ytd-reel-shopping-shelf-renderer` hidden, 일반 Shorts 오버레이·비상품 `yt-overlay-sticker` visible, 동적 삽입 hidden / `hideProductCard` OFF 시 스티커·선반 표시 원복 / `node --check` 통과 / 실제 `/shorts/WvWpR1v_e0M` WebKit 주입: 고치기 전 `.ytOverlayProductStickerHost` flex·168×209px 표시(제품 이미지 `link.coupang.com` + `쇼핑하기`) → 주입 후 호스트·래퍼 `display:none`, `#sticker-layer` 유지, 일반 오버레이 `flex` 유지 / 기존 `_workspace/yt-premium-test/test.js` **21/21**, `_workspace/yt-ad-test/test.js` **27/27**, `_workspace/yt-embed-test/test.js` **54/54** 유지 / **Safari 실기 미확인**.
  - (v2.8.31) YouTube 광고 기본 ON·컴패니언 광고 — Playwright WebKit 목 하네스 `_workspace/yt-ad-test/test.js` **33/33 PASS**: `blockYtAds` 기본 ON에서 스킵 클릭·음소거/고배속·종료 복원, `ytd-action-companion-ad-renderer`·`yt-action-companion-ad-renderer` 카드 숨김 / OFF(rev 2 저장)에서 광고 평소 재생·컴패니언 카드 표시 / `cfgRev` 없는 기존 저장 설정(`blockYtAds:false`)은 로드 시 1회 ON으로 마이그레이션·저장·로그(`migrate rev 0 -> 2`) / `node --check` 통과 / 기존 `_workspace/yt-embed-test/test.js` **54/54**, `_workspace/yt-premium-test/test.js` **21/21**, `_workspace/yt-product-pill-test/test.js` **11/11**, `_workspace/yt-shorts-shop-test/test.js` **13/13** 유지 / **Safari 실기 미확인**(사용자 확인 필요: 우측 Google Antigravity 컴패니언 카드가 사라지고, 프리롤·미드롤 광고가 스킵/음소거·고배속으로 처리되며, 패널의 `YouTube 광고` 항목이 ON으로 표시되는지).
  - (v2.8.27) 임베드 지원·최소 설정 — Playwright WebKit 임베드 하네스 `_workspace/yt-embed-test/test.js` **54/54 PASS**: `@match`에 `youtube-nocookie.com` 2종 추가·`@grant none` 유지 / `www.youtube.com/embed`·`www.youtube-nocookie.com/embed` 양쪽에서 `#movie_player` API·PIP·로그·설정 버튼 생성, 요약·채팅 버튼 미생성 / `⚙` 패널 `ytcfg-embed`·제목 `(임베드)`·버전 `v2.8.27`·섹션 `재생,자막,플레이어 UI,YouTube 광고,저장` 및 임베드 키 9개만 생성 / 960×540 및 480×270에서 카드가 iframe 뷰포트 안에 들어오고 작은 크기에서 본문 스크롤 / `targetHeight` 720→240 저장·`[YTQual] set 240p` 로그 · `prefSubLang`·`blockYtAds`·`showPipButton` 저장 및 PIP 버튼 제거·복원 / `[YTSub] action=ON reason=foreign+ko` 로그 / 내보내기 JSON·가져오기 적용·저장·상태 / `✕` 닫기 / localStorage 차단 시 패널 열림·"저장 실패 — 이번 세션에만 적용"·세션 내 선택 적용·save fail 로그 / 로드 로그 `v2.8.27` / `node --check` 통과 / 기존 `_workspace/yt-ad-test/test.js` **27/27 PASS** 유지 / **Safari 실기 미확인**(사용자 확인 필요: Safari Userscripts의 서드파티 iframe 주입, `youtube-nocookie.com` 매치, 서드파티 저장소 차단 시 세션 적용과 패널 조작).
  - (v2.8.32) YouTube 가이드 개편 대응 — `_workspace/yt-premium-test/test.js` **22/22 PASS**: `ytd-guide-section-renderer` 안에 Premium 항목이 섞여 있어도 섹션 컨테이너는 유지되고 프리미엄 항목만 숨김 / `node --check` 통과 / `_workspace/yt-ad-test/test.js` **33/33**, `_workspace/yt-embed-test/test.js` **54/54**, `_workspace/yt-product-pill-test/test.js` **11/11**, `_workspace/yt-shorts-shop-test/test.js` **13/13** 유지 / **Safari 실기 미확인**(사용자 확인 필요: 스크립트 ON 상태에서 YouTube 왼쪽 사이드바·본문 레이아웃 정상 표시).
  - (v2.8.33) 광고 옵션 분리 + Shorts 설정 버튼 — `_workspace/yt-ad-test/test.js` **43/43 PASS**: `adSkipClick` OFF에서 스킵 클릭 0회·음소거/16배속 유지, `adFastMute` OFF에서 스킵 클릭 유지·음소거/16배속 미적용, `adHideSlots` OFF에서 컴패니언 카드 표시·음소거/16배속 유지, 클릭+고배속 OFF에서 둘 다 무동작·슬롯 CSS는 유지, 기존 33케이스(광고 스킵·폴백·복원·마이그레이션) 유지 / Shorts 하네스 `_workspace/yt-shorts-settings-test/test.js` **15/15 PASS**: `#shorts-player` 안 `⚙` 버튼·PIP·로그 세로 중앙 정렬, `⚙` 클릭으로 전체 설정 패널 열림(v2.8.33), 광고 세부 키 4개 존재, `adSkipClick`·`adHideSlots` 토글 저장 및 슬롯 CSS 즉시 제거, 패널 닫기 / `_workspace/yt-embed-test/test.js` **54/54** (임베드 키 13개), `yt-premium-test` **22/22**, `yt-product-pill-test` **11/11**, `yt-shorts-shop-test` **13/13** / `node --check` 통과 / **Safari 실기 미확인**(사용자 확인 필요: Shorts `⚙` 버튼 표시·설정 열기, 광고 세부 옵션을 하나씩 끄며 YouTube 차단 화면 해소 여부 확인).
  - (v2.8.34) anti-adblock 원인 반영 — `_workspace/yt-ad-test/test.js` **51/51 PASS**: 새 기본값(마스터 ON·슬롯 CSS ON·자동 클릭/16배속 OFF)에서 클릭 0회ㆍ배속 1ㆍ음소거 해제, rev 0/2 → 3 마이그레이션에서 `adSkipClick`ㆍ`adFastMute` 1회 OFF + `adHideSlots` 유지, rev 3 이후 사용자가 수동으로 켜면 기존 자동 클릭/고배속 동작 유지 / Shorts 하네스 **16/16 PASS**(패널 기본 체크 상태 검증 추가) / `yt-embed-test` **54/54**, `yt-premium-test` **22/22**, `yt-product-pill-test` **11/11**, `yt-shorts-shop-test` **13/13** / `node --check` PASS / 사용자 Safari 실기로 마스터 ON + 자동 클릭/16배속 OFF 상태의 정상 광고 재생 확인(수동 스킵 후 본편 재생).
- 수동(실기): 비한국어 영상(자막 ON) / 한국어 영상(자막 OFF) / 인페이지 이동 / `⧉` 토글 / 타탭 전환 후 PiP 재생 지속 / 댓글 자동 번역 / 제목·설명 번역·복원 / 요약 자동·위치 기억 / Shorts에서 `✦` 미표시 / 댓글까지 스크롤 시 좌상단 미니 창(영상만, 댓글 겹침 없음) 표시·복귀 / `⚙` 열기·토글 후 새로고침해도 유지 / **전체화면 버튼으로 진입해 영상이 화면을 꽉 채우고 요약이 자동으로 열리지 않음** / 데이터 절약 ON·OFF 시 썸네일·미리보기·네트워크 차이 / `Alt+[`·`Alt+]`·`Alt+A/B/X` / Shorts 링크가 일반 플레이어로 열림 / `⚙ → 자막`의 세로·가로 값을 바꾼 뒤 새로고침해도 자막이 그 위치에 나옴 / 라이브 채팅 버튼으로 가리기·보기, 새로고침 후 유지 / **상품·쇼핑 카드 가리기 ON이면 33초 이후 제휴 카드가 보이지 않고, OFF면 다시 보임(✦ 요약은 그대로)** / **스폰서 3종 ON이면 `유료 광고 포함` 배지·피드 스폰서 카드가 사라지고, 스폰서 구간이 있는 영상에서 `스폰서 구간 건너뜀` 토스트와 함께 구간이 건너뛰어짐. OFF면 각각 원복** / **v2.8.28: 홈 피드의 `YouTube 추천` Premium 카드와 왼쪽 `프리미엄으로 가입하세요` 프롬프트가 보이지 않고, OFF면 다시 보임** / **v2.8.29: Shorts 영상 위 `쇼핑하기` 제휴 상품 스티커가 보이지 않고, OFF면 다시 보임(일반 채널·제목·투표 스티커는 유지)** / **v2.8.30: 플레이어 좌하단 알약형 `제품 보기` + X 상품 배지가 보이지 않고, OFF면 다시 보임(✦ AI 요약 버튼은 유지)** / **YouTube 광고 ON이면 프리롤·미드롤에서 스킵 버튼이 자동으로 눌리거나 음소거·고배속으로 지나가고, 광고 종료 후 원래 음량·배속으로 돌아옴. OFF면 광고가 평소처럼 재생됨** / **v2.8.31: 기존 설정에도 `YouTube 광고`가 기본 ON으로 1회 전환되고, 시청 페이지 오른쪽 Google Antigravity 같은 컴패니언 광고 카드가 보이지 않음(패널에서 끄면 다시 보임)** / **v2.8.33: Shorts에서 `⚙` 버튼이 보이고 설정 패널이 열리며, `YouTube 광고`에서 `스킵 버튼 자동 클릭`ㆍ`음소거 + 16배속`ㆍ`광고 슬롯·배너 CSS 숨김`을 하나씩 끄면 각각 해당 동작만 멈춤** / **v2.8.34: 기본값에서 광고가 정상 재생·수동 스킵 가능하고 YouTube 차단 화면이 뜨지 않으며, `스킵 버튼 자동 클릭`ㆍ`음소거 + 16배속`은 사용자가 켰을 때만 동작함(기존 저장 설정도 rev 3으로 1회 OFF)**

## 한계
- 댓글 번역은 YouTube 요청 한도에 종속된다. 화면 근처만 처리하므로 빠르게 스크롤하면 잠시 원문이 보일 수 있다.
- 제목·설명 번역은 Edge MT 결과라 고유명사·말장난은 어색할 수 있다. MT가 원문을 그대로 돌려주는 문장(URL·타임스탬프·짧은 문자열 등)은 3회 시도 후 원문으로 남는다. 설명을 접은 상태에서 번역해도 `더보기` 확장 후 새로 그려진 노드는 계속 번역된다(v2.8.24).
- 요약 패널은 YouTube 내부 DOM이므로 개편 시 셀렉터가 깨질 수 있다 → `[YTKO]` 로그(`summary open click`/`panel expanded`/`chip click`/`ready len=`)로 조기 감지.
- `질문하기` 미노출 영상(비로그인, 18세 미만, 자막 없음, Shorts)에서는 요약을 쓸 수 없다.
- 설정은 `localStorage: ytTweaks.cfg.v1`에만 있어 기기·브라우저별이다. 동기화가 필요하면 내보내기 JSON을 다른 기기에서 가져온다. 사이트 데이터를 지우면 기본값으로 돌아간다.
- **YouTube 광고 처리는 v2.8.22 사용자 승인 예외이며 v2.8.31부터 기본 ON이다.** uBlock Origin 없이 유저스크립트가 광고 슬롯(컴패니언 카드 포함) CSS 숨김을 하며, **광고 네트워크 차단은 하지 않는다**(Safari 콘텐츠 차단기 영역). v2.8.34부터 합성 스킵 클릭(`adSkipClick`)과 음소거+16배속(`adFastMute`)은 YouTube anti-adblock 차단 화면을 유발하는 것으로 확인돼 기본 OFF이고, 사용자가 패널에서 직접 켤 때만 동작한다. 저장 설정 마이그레이션(`ytTweaks.cfgRev.v1` rev 3)으로 기존 설정의 두 옵션도 1회 OFF로 전환된다. 컴패니언 카드가 새 태그로 개편되면 `ytd-action-companion-ad-renderer`·`yt-action-companion-ad-renderer` 셀렉터를 갱신해야 한다.
- 임베드(`/embed/`)는 Safari Userscripts가 서드파티 iframe에 스크립트를 주입해야 동작한다. `youtube.com` 임베드는 본사이트 설정을 공유할 수 있지만 `youtube-nocookie.com`·격리된 iframe은 별도 저장소다. 브라우저가 서드파티 저장소를 막으면 기본값으로 시작하고 변경은 이번 세션에만 적용된다(패널에 상태 표시, 내보내기/가져오기로 설정을 옮길 수 있음).
- **YouTube Premium 프로모션 숨김은 유튜브 DOM 개편에 종속된다.** v2.8.28은 홈 피드 `yt-lockup-view-model`의 `/premium` 링크·`YouTube 추천` 문구, 가이드/배너/mealbar/팝업 계열 태그·문구를 기준으로 판별한다. 로그인 상태 Safari에서 실제 태그가 다르면 `[YTData] PROMO/SPONSOR probe` 로그나 DevTools `outerHTML`로 확인해 `DS_PR_HOSTS`·`dsPromoHit`를 보강해야 한다. 일반 영상 제목에 `YouTube Premium`·`체험하기`가 포함돼도 카드 링크가 `/premium`이 아니고 `YouTube 추천`이 없으면 숨기지 않는다. v2.8.32부터 가이드 섹션(`ytd-guide-section-renderer`)·가이드 전체(`ytd-guide-renderer`)는 Premium 링크가 섞여 있어도 통째로 숨기지 않는다(사이드바 섹션 전체가 사라지던 문제 방지).
- **상품 카드·Shorts 쇼핑 스티커는 유튜브 DOM 개편에 종속된다.** 2026-11 기준 시청 페이지 카드는 `#shopping-timely-shelf` / `yt-shopping-timely-shelf-content-view-model` / `.ytp-timely-shelf-overlay`(새 UI)와 `.ytp-featured-product`(구 UI)를 덮고, 2026-12 기준 알약형 `제품 보기` 배지는 `.ytp-suggested-action-badge-expanded`를 덮는다. Shorts 스티커는 `#sticker-layer > yt-overlay-sticker > .ytOverlayProductStickerHost` 구조를 덮으며, 로그인·실험 그룹에 따라 `yt-product-sticker-view-model` 등 다른 태그가 쓰일 수 있다. 구조가 또 바뀌면 규칙이 조용히 무효가 된다(카드·스티커가 다시 보임). 그때는 개발자 도구로 새 id/클래스를 확인해 `dsCss()`의 셀렉터를 갱신한다.
- 데이터 미터는 비트레이트 표 기반 추정값이라 실제 사용량과 다르다. `slimFeed`는 `:has()`를 지원하는 브라우저에서만 동작한다.
- `noAutoplay`는 유튜브 설정 메뉴의 토글을 클릭하는 방식이라 YouTube DOM 개편 시 셀렉터가 깨질 수 있다(`[YTData]` 로그로 확인).
- 썸네일 저해상도는 `mqdefault`(320×180)라 2x 디스플레이에서 흐릿하게 보일 수 있다. 필요하면 `⚙ → 데이터 절약`에서 끈다.
- 플레이어 영역 자동 맞춤은 유튜브 플레이어의 `setSize()`에 의존한다. 유튜브 개편으로 API가 사라지면 `[YTFit] fill` 로그도 멈추고 검은 여백이 다시 남을 수 있다.
- 채팅 패널 자리 반납은 유튜브 `#show-hide-button` 토글에 의존한다. 버튼이 없는 UI에서는 CSS 숨김만 적용되어 극장 모드에서 패널 폭만큼 검은 여백이 남을 수 있다. 이때는 `[YTFit] gap` 로그에 플레이어 폭·채팅 상태가 남는다.
- 전체화면 복구(`fitGuard`)는 `resize` 재계산을 유도하는 안전망이다. 근본 원인(전체화면 중 영화관 버튼 클릭·요약 패널 자동 열림)은 별도로 차단한다.
- 스크린샷 저장과 Stable Volume OFF는 넣지 않았다(캔버스 오염·신뢰할 수 있는 공개 API 없음).
- **자막 위치는 Safari 네이티브 `<video>` 전체화면에서 적용되지 않는다.** 그때 자막은 OS가 그리므로 CSS가 닿지 않는다(창·영화관 모드에서는 적용). 유튜브 자체 드래그는 v2.8.25부터 스크립트가 가로채 저장하므로, 드래그 저장도 창·영화관 모드에서만 동작한다.
- 자막 드래그 저장은 마우스 전용이다(터치·트랙패드 제스처 미지원). 드래그 중 유튜브가 다음 자막 줄로 `.caption-window`를 새로 만들면 미리보기는 시작 시점 창에만 남지만, 저장되는 좌표는 시작 시점 기준이라 값은 정상 반영된다.
- 자막 위치는 하단 자막 모드 전용이다. 유튜브가 상단 모드(`.ytp-caption-window-top`)로 바꾸면 값이 적용되지 않는다.
