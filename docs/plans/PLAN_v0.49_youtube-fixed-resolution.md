# PLAN v0.49 youtube-fixed-resolution

## 목표
- **라이브 채팅 보기/가리기**를 추가한다. 라이브·채팅 리플레이 영상에서 오른쪽 채팅 패널을 즉시 숨기거나 다시 보여준다.
- 플레이어 오버레이의 말풍선 버튼과 `⚙ → 플레이어 UI` 체크박스가 같은 값을 공유한다.
- 설정은 기존 `localStorage: ytTweaks.cfg.v1`에 저장해 새로고침·인페이지 이동 후에도 유지한다.
- 기존 방식 유지: 단일 `.user.js`, `@grant none`, ES5-style, 빌드 없음.
- 버전: v2.8.12 → **v2.8.13** (패치).

## 배경
- 라이브 채팅이 열린 영상에서 채팅을 완전히 가릴 수단이 없었다. 유튜브 자체 토글은 채팅을 헤더만 남기고 접는 수준이다.
- 채팅을 숨겨도 관련 영상은 그대로 두어야 한다(`hideRelated`와 독립).
- `/live_chat` 단독 창은 채팅 자체가 본문이므로 숨기면 안 된다.

## 설계
- **설정 키**: `hideLiveChat: false`. 불리언이라 기존 `cfgMerge`·내보내기/가져오기·초기화에 자동으로 포함된다.
- **CSS** (`dsCss`, `#ytko-ds-css`): `hideLiveChat`이 켜졌을 때만 아래 규칙을 추가한다.
  - `ytd-watch-flexy #chat`, `ytd-watch-flexy #chat-container`, `ytd-watch-flexy ytd-live-chat-frame` → `display:none!important`.
  - `ytd-watch-flexy` 범위로 한정해 `/live_chat` 단독 창·임베드는 영향받지 않는다.
  - `#secondary`·`#related`는 건드리지 않는다.
- **버튼** `#yt-chat-btn`:
  - `chatPageOk()`: `/watch`·`/live/`만. Shorts·임베드 제외.
  - `chatFrameExists()`: `#chat` 또는 `ytd-watch-flexy ytd-live-chat-frame`/`#chat-container`가 있을 때만 버튼을 만든다. 없으면 제거한다.
  - 32×32 공통 표면(`OV_BTN_CSS`)에 17px 말풍선 SVG(`currentColor` stroke)를 넣는다. 텍스트 글리프가 아니라 크기·색이 다른 버튼과 일치한다.
  - 순서: PIP `⧉` → 로그 `ⓘ` → **채팅** → 요약 `✦` → 설정 `⚙`. `ovLayout`이 표시 중인 버튼만 6px 간격으로 다시 쌓는다.
  - 상태: 숨김이면 파란 하이라이트(`rgba(47,124,246,0.85)`), 툴팁 `라이브 채팅 보기`, `aria-pressed=true`. 표시 상태면 반대.
  - `ytp-autohide`면 다른 오버레이 버튼과 함께 숨긴다.
- **동작** `chatToggle()`: 값을 뒤집고 `saveCfg()` → `applyCfg()`(CSS 재생성·버튼 상태·`ovLayout`) → `settingsRefresh()`(패널이 열려 있으면 체크박스 동기화) → `[YTCfg] set hideLiveChat=…` 로그.
- **호출 지점**:
  - 2초 유지보수 타이머(`slowTickFns`)에 `ensureChatButton` 추가 — 채팅 프레임이 늦게 생겨도 버튼이 따라온다.
  - `yt-navigate-finish`에서 1초 뒤 `ensureChatButton`, 최초 로드 1.4초 뒤 1회.
  - `applyCfg` 끝에서 `chatPaintButton()`으로 설정 패널 변경을 즉시 반영.
- **설정 패널**: `⚙ → 플레이어 UI → 라이브 채팅 가리기` 체크박스. 힌트에 플레이어 버튼으로 바로 전환할 수 있음을 적는다.

## 검증
- [x] `node --check src/youtube-fixed-resolution.user.js` 통과
- [x] Playwright 목업 하네스 `_workspace/ytchat-test/harness.js` — **23/23**
  - 버튼 5개 생성, 32×32, x=810, y=12/50/88/126/164(6px 간격)
  - 클릭 → `#chat` `display:none`, `hideLiveChat:true` 저장, 파란 하이라이트, `aria-pressed=true`, 툴팁 `라이브 채팅 보기`, `#related` 유지
  - 재클릭 → 채팅 표시·저장값 `false`
  - `⚙` 체크박스 생성·초기 OFF·켜면 채팅 숨김·버튼 파란 상태 (양방향)
  - 새로고침 후 숨김·버튼 상태 유지
  - 채팅 프레임 제거 2.6초 뒤 버튼 자동 제거
  - 호버 중 2초 유지보수 틱에도 버튼 opacity 1 유지
  - 페이지 에러 0
- [x] 버튼 스크린샷으로 말풍선 아이콘·5버튼 정렬 확인
- [ ] 실기(Safari, 사용자): 라이브 영상에서 채팅 버튼으로 가리기·보기, 새로고침 후 유지, `/live_chat` 단독 창 정상

## 한계
- CSS로 채팅 프레임을 `display:none` 처리하는 방식이라, 유튜브가 채팅을 접은 상태에서 다시 보이면 접힌 헤더만 나타날 수 있다(메시지는 유튜브 헤더를 눌러 펼친다).
- 채팅 프레임이 없는 일반 영상에서는 버튼을 표시하지 않는다.
- 채팅을 숨겨도 2단 레이아웃 자체는 유지된다(관련 영상은 그대로). 플레이어 폭을 넓히는 동작은 넣지 않았다.

## 머지
- PR **#24** (`feat/safari-youtube-live-chat`) → `main` (v2.8.13~15 함께 머지).

## 버전
- v2.8.12 → **v2.8.13** (패치).
