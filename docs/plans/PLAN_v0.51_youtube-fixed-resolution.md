# PLAN v0.51 youtube-fixed-resolution

## 목표
- 라이브 채팅을 가렸을 때 **채팅 패널이 차지하던 폭**을 플레이어가 돌려받게 한다.
- 사용자가 본 "수정된 게 없다" 증상: 채팅 토글을 눌러도 극장·패널 레이아웃에서 오른쪽 검은 영역이 그대로 남음.
- 새 설정 없이 기존 `hideLiveChat`·채팅 버튼·`⚙` 체크박스를 그대로 쓴다.
- 버전: v2.8.14 → **v2.8.15** (패치).

## 배경
- v2.8.13은 `hideLiveChat`을 CSS `display:none`으로만 처리했다. 기본 2열 레이아웃에서는 사이드바째 숨기면 폭이 재계산되지만, 극장 모드·`flexy-small-window_`·고정 패널(`panel-expanded`) 레이아웃에서는 유튜브가 `#chat` 패널 폭(예: 402px)을 계속 예약해 두어 플레이어 오른쪽이 검게 빈다.
- 실제 유튜브 라이브(WebKit 1349×900, 극장, `hideRelated:true`, `hideLiveChat:true`):
  - `#movie_player` 931×731, `#chat` `display:none`, 오른쪽 여백 418px.
  - 유튜브 자체 `#show-hide-button`을 누르면 `ytd-live-chat-frame[collapsed]`가 되고 플레이어가 1333×731(여백 16px)로 커진다.
- 즉 CSS 숨김은 "즉시 가리기"만 하고, **유튜브 레이아웃 상태는 접히지 않은 상태**로 남아 있었다.

## 설계
- **`chatNativeSync()`** (v2.8.15):
  - `ytd-watch-flexy ytd-live-chat-frame#chat`의 `collapsed` 속성을 실제 상태로 읽는다.
  - `cfg.hideLiveChat`이면 `#show-hide-button button`을 1회 클릭해 유튜브가 직접 레이아웃을 재계산하게 한다.
  - 보기로 되돌리면 이번 세션에서 우리가 접었을 때(`chatNativeOwned`)만 다시 클릭해 펼친다(사용자가 직접 접어 둔 상태를 건드리지 않음).
  - 버튼이 없는 구형 UI에서는 아무 것도 하지 않고 기존 CSS 숨김만 유지한다.
  - `[YTCfg] chat native collapse/expand` 로그.
- **호출 지점**:
  - `ensureChatButton()`(2초 유지보수 + 인페이지 이동 후) — 상태가 어긋나면 자가 복구.
  - `applyCfg()` 400ms·1400ms — 버튼·체크박스 토글 즉시 반영.
- **CSS는 유지**: 네이티브 토글이 늦게 초기화되는 동안에도 채팅은 즉시 가려진다.
- **진단**: `fitPlayerBox()`가 `dsOn('hideRelated')` 상태에서 플레이어 오른쪽 여백이 120px를 넘으면 30초에 한 번 `[YTFit] gap <여백> player=<폭> chat=on|off collapsed=...`를 남긴다. 다음 재발 시 원인을 바로 특정하기 위해서다.

## 검증
- [x] `node --check src/youtube-fixed-resolution.user.js` 통과
- [x] 목업 하네스 `_workspace/ytchat-test/harness.js` — **27/27**
  - 유튜브식 `#show-hide-button` + `collapsed` 속성 스텁 추가
  - 우리 채팅 버튼으로 숨기면 네이티브 토글 1회·`collapsed` 설정
  - 다시 보기로 돌리면 네이티브 토글 2회·`collapsed` 해제
  - 기존 25개(버튼 정렬·저장·새로고침·설정 동기화·플레이어 맞춤) 회귀 없음
- [x] 실제 유튜브 라이브(WebKit 1349×900, 극장 모드, `hideRelated:true`)
  - `hideLiveChat:false`: 플레이어 931×731, 채팅 402px 표시
  - `hideLiveChat:true`: 자동 네이티브 접기 → 플레이어 **1333×731**, 오른쪽 여백 418→**16px**, `[YTCfg] chat native collapse`
  - 다시 보기: 채팅 402px 복귀, 플레이어 931×731
  - 스크린샷에서 검은 여백 제거 확인
- [x] 진단 로그 `[YTFit] gap 426 player=899 chat=off collapsed=none` 확인(접기 전 상태)
- [ ] 실기(Safari, 사용자): 라이브·일반 영상에서 채팅 가리기/보기, 극장 모드 검은 여백, 새로고침 유지 확인

## 한계
- 유튜브 `#show-hide-button` 토글에 의존한다. 버튼이 없는 UI에서는 CSS 숨김만 적용되어 극장 모드에서 패널 폭만큼 여백이 남을 수 있다.
- 유튜브가 자체적으로 채팅을 접어 둔 상태를 기억하면, 새로고침 후 `hideLiveChat:false`에서도 접힌 채로 시작할 수 있다(유튜브 동작).
- 플레이어가 넓어져도 영상 자체 비율과 플레이어 비율이 다르면 레터박스는 남는다(v2.8.14와 동일).

## 머지
- PR **#24** (`feat/safari-youtube-live-chat`) → `main`.

## 버전
- v2.8.14 → **v2.8.15** (패치).
