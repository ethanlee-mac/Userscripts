# PLAN v0.45 youtube-fixed-resolution

## 목표
지금까지 파일 상단 상수(`TARGET_HEIGHT`, `AUTO_SUBTITLES` 등)를 직접 고쳐야 바꿀 수 있던 동작을 **플레이어 안 `⚙` 설정 패널**로 옮긴다.

- 대상: 화질, VP9/AV1 차단, 자동 자막·선호 언어, 영화관 모드, PIP 버튼, 댓글·제목·설명 번역, AI 요약 자동/버튼, 미니 플레이어 표시·크기·위치
- 저장: `localStorage` (기기·브라우저별, 동기화 없음)
- 유지: 단일 `.user.js`, `@grant none`, ES5-style `var`·함수 선언, 첫 설치 후 툴바 팝업 1회 반영

## 설계
### 저장소
- 키: `ytTweaks.cfg.v1` (youtube.com 오리진)
- `GM_setValue`를 쓰지 않는다. Safari Userscripts 앱에서 권한 팝업 없이 동작하고 `@grant none`을 유지하기 위해서다.
- 시작 시 1회 읽고, 변경·가져오기·초기화 때만 쓴다.
- `cfgMerge` 병합 규칙
  - 불리언: 저장값이 불리언일 때만 인정
  - `targetHeight`: `CFG_HEIGHTS`(144/240/360/480/720/1080/1440/2160/4320)에 있을 때만 인정
  - 숫자(`miniW`, `miniLeft`, `miniTop`): `CFG_LIMITS`로 클램프 후 반올림 (`miniW` 200–640, 나머지 0–1000)
  - 문자열(`prefSubLang`): 공백 제거·12자 제한, 빈 문자열은 기본값
  - 손상된 JSON·배열·비객체: 기본값

### 기본값
```js
{
  targetHeight: 240,
  prefSubLang: 'ko',
  autoSubtitles: true,
  autoTheater: true,
  showPipButton: true,
  blockVp9: true,
  blockAv1: true,
  autoCommentKo: true,
  autoMetaKo: true,
  autoSummary: true,
  showSumButton: true,
  autoMiniPlayer: true,
  miniW: 320,
  miniLeft: 16,
  miniTop: 64
}
```

### UI
- 플레이어 우상단 `⧉`(12px) → `ⓘ`(48px) → `✦`(84px) → `⚙`(120px). Shorts·임베드 숨김.
- `⚙`는 PIP 버튼과 독립. `showPipButton=false`여도 `ⓘ`·`⚙`는 남는다.
- 모달: `position:fixed` 전체 배경 + 760px 카드(`max-width:94vw`, `max-height:86vh`), 본문만 스크롤.
- z-index `2147483010` — AI 요약 카드(`2147483000`) 위, 로그 팝업과는 동시에 열지 않는다.
- 섹션: 재생 / 자막 / 한국어 읽기 보조 / 플레이어 UI / 미니 플레이어 / 저장
- 닫기: `✕`·`닫기` 버튼·배경 클릭·ESC. 패널이 열린 동안 `keydown` 캡처에서 `stopPropagation`해 YouTube 단축키(space·k·j·l)가 재생을 건드리지 않게 한다.
- SPA `yt-navigate-finish`에서 닫는다.
- 상태줄: 저장됨 / 저장 실패 / 가져오기 오류 / 초기화 안내를 2.6초 표시.

### 적용 시점
- 변경 즉시 `saveCfg()` → `applyCfg(prevSnapshot)`.
- 즉시 반영
  - 화질: `enforceQuality()`
  - PIP 버튼: `ensurePipButton()` (OFF면 `⧉`만 제거, 다시 ON이면 재생성)
  - 요약: 자동/버튼 OFF 시 폴링·카드 정리, 버튼 OFF 시 열린 고정 레이어 숨김, 다시 ON 시 복원
  - 미니 플레이어: OFF면 `miniExit`, 크기·위치 변경 시 CSS 재생성 후 재진입
  - 댓글 번역: OFF면 `cmtStop()`, ON이면 `cmtEnsure()`
  - 제목·설명 번역: OFF면 `metaRestore()`, ON이면 상태 리셋 후 `metaApply()`
- 다음 판정/영상부터
  - 자동 자막·영화관 모드: 다음 폴링에서 조건 재평가. 현재 켜진 자막을 강제로 끄지 않는다.
  - VP9/AV1 차단: 코덱 판정 함수가 호출 시 `cfg`를 읽으므로 다음 영상 로드부터 반영.
- `autoSummary=false` + `showSumButton=true`는 자동 실행만 끄고 `✦` 수동 클릭을 허용한다.

### 내보내기 / 가져오기 / 초기화
- 내보내기: JSON을 클립보드에 복사하고 패널 텍스트 영역에도 표시. 클립보드가 막히면 텍스트 영역에서 직접 복사.
- 가져오기: `prompt()` 대신 패널 내 텍스트 영역. JSON 파싱 실패·배열·비객체는 거부. 병합 시 **빠진 키는 현재 값이 아니라 기본값**으로 채운다. 성공 후 모든 컨트롤을 `settingsRefresh()`로 갱신.
- 초기화: 실수 방지를 위해 3초 안에 한 번 더 눌러야 실행(`confirm()` 차단 환경 대응).

### 로그
- `[YTCfg] loaded` / `panel built` / `panel open` / `set <key>=<value>` / `import` / `reset` / `save fail …` / `apply fail …`
- 기존 `[YTKO]`·`[YTMini]` 로그는 유지.

## 검증
- [x] `node --check src/youtube-fixed-resolution.user.js`
- [x] 로컬 Chromium 하네스(`http://127.0.0.1:8765/watch/?v=test123`, 1000×700)
  - 패널 열기/닫기, 배경·ESC 닫기, 열린 동안 단축키 차단
  - 체크박스·셀렉트 변경 → localStorage 저장 → 새로고침 후 유지
  - `showPipButton` OFF: `⧉`만 제거, `ⓘ`·`⚙` 유지 / 다시 ON: `⧉` 재생성
  - `showSumButton` OFF: `✦` 제거 / `autoSummary` OFF + 버튼 ON: `✦` 수동 클릭 가능
  - 내보내기 클립보드+텍스트 영역 / 가져오기 JSON 적용·동적 자막 언어 옵션 / 3초 2단계 초기화
  - 손상된 저장값 → 기본값·클램프 복구
  - 미니 플레이어 `400×225`, left 40, top 80 CSS 재생성
  - VP9 토글 → `canPlayType` 즉시 변경
  - 콘솔 에러 없음, 1000×700에서 카드 본문 스크롤
- [ ] 실기(Safari, 사용자): `⚙` 열기 → 토글 → 새로고침 후 유지 확인, `ⓘ` 로그·`✦` 요약·PIP·미니 플레이어 기존 동작 유지 확인

## 머지
- `feat/safari-settings-panels` → **PR #17 머지** (`3160a28`). YouTube `8499a07` + 팝바 `bceaf6b`.
- Safari 실기 확인은 병합 후 사용자 검증 항목으로 남긴다.

## 버전
- v2.8.6 → **v2.8.7** (패치). 마이너 올림은 사용자 지시 시.
