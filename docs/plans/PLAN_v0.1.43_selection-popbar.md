# PLAN v0.1.43 — selection-popbar

## 목표
드래그 선택 시 뜨는 팝바의 동작을 코드 상수 수정 없이 **`⚙` 설정 패널**에서 바꾼다.

- 대상: 버튼 표시/순서, 검색 엔진, 앱 검색 URL, 테마, 위치, 최소 글자 수, 입력창 선택 포함, 환율 폴백/갱신 주기
- 저장: 모든 사이트 공통 `GM` 저장소. `GM`이 없으면 `localStorage` 폴백
- 유지: 단일 `.user.js`, 빌드 없음, 모던 JS

## 배경
- 기존 팝바는 `@grant none` + 고정 동작이라 검색 엔진·앱 검색 URL·버튼 구성을 바꾸려면 파일을 직접 수정해야 했다.
- `@match *://*/*`라 사이트별 `localStorage`에 저장하면 설정이 사이트마다 갈린다. 전역 설정에는 Userscripts 앱의 `GM.getValue`/`GM.setValue`가 필요하다.
- `GM` API는 content scope 주입을 요구하지만, 팝바는 DOM만 쓰므로 동작 영향이 없다.

## 설계
### 메타데이터
- `@version 0.1.42` → `0.1.43`
- `@grant GM.getValue`, `@grant GM.setValue`
- `@inject-into content`

### 저장소
- 키: `spop.cfg.v1` (스크립트 전역)
- `hasGM()`이면 `GM.getValue/setValue` (비동기), 아니면 `localStorage.getItem/setItem`
- 부팅: `Promise.all([DOMContentLoaded, cfgLoad()])` 후 `init`. `cfgLoad`는 1.5초 안에 응답이 없으면 기본값으로 resolve. 4초 안전망 `init`(중복 가드는 `__spopInit`)
- 변경 저장: 토글·셀렉트 즉시, 텍스트·숫자는 450ms 디바운스

### 기본값
```js
{
  showCopy: true, showMove: true, showSearch: true, showMoney: true, showApp: true,
  showSettingsButton: true,
  searchEngine: 'duckduckgo', customSearchUrl: '',
  appSearchBase: 'https://appstorrent.ru/?do=search&subaction=search&story=',
  theme: 'dark', position: 'auto',
  minLength: 1, includeInputs: false,
  rateFallback: 1400, rateRefreshHours: 24,
  buttonOrder: ['copy', 'move', 'search', 'money', 'app']
}
```

### 병합·검증 (`cfgMerge`)
- 불리언: 저장값이 불리언일 때만 인정
- 숫자: `CFG_LIMITS`로 클램프 후 반올림 — `minLength` 1–2000, `rateFallback` 500–5000, `rateRefreshHours` 1–168
- 문자열: 공백 제거·500자 제한, `appSearchBase`가 비면 기본값
- `searchEngine`/`theme`/`position`: 허용 목록 밖이면 기본값
- `buttonOrder`: 중복·미지원 키 제거 후 빠진 버튼을 뒤에 채움
- 손상된 JSON·배열·비객체: 기본값

### UI
- 바 오른쪽 `⚙` 버튼 또는 `⌥⇧S`(Alt/Option+Shift+S)로 패널 토글. `⚙`는 `showSettingsButton`으로 숨길 수 있고, 숨겨도 단축키는 동작한다.
- 모달: 전체 배경 + 740px 카드(`max-width:94vw`, `max-height:86vh`, 본문만 스크롤), z-index `2147483647` — 바(`2147483646`) 위.
- 섹션: 버튼 / 검색 / 표시 / 환율 / 내보내기·가져오기. 푸터에 상태줄·초기화·닫기.
- 버튼 순서는 행마다 `↑`/`↓`. 첫/마지막 행은 해당 버튼 비활성.
- 닫기: `✕`·`닫기`·배경 클릭·ESC. ESC는 패널이 열려 있으면 패널만 닫고 바는 건드리지 않는다.
- 패널이 열린 동안 `selectionchange`·`mouseup`으로 바를 다시 띄우지 않고, 패널 내부 클릭은 `inUI()`로 제외한다. `keydown` 캡처에서 페이지 단축키(space·k·j 등)를 `stopPropagation`으로 격리한다.

### 동작 변경
- `buildBar`가 `buttonOrder`를 순회하며 표시 설정과 조건(URL·금액·앱 이름)을 확인한다. `⚙`는 순서와 무관하게 마지막.
- 조건부 버튼이 하나도 없고 `⚙`도 꺼져 있으면 빈 바를 표시하지 않는다(`spop-open` 미부여).
- `searchUrl()`: 엔진별 URL, `custom`은 `{q}` 치환 또는 끝에 인코딩 붙임. `appUrl()`은 `cfg.appSearchBase` 사용.
- `position`: `auto`(마우스=포인터, 키보드=선택 영역), `pointer`, `selection`, `below`. 기존 `placeBarCenter`/`placeBarAtPointer` + 신규 `placeBarBelow`.
- 테마: 바에 `spop-light`/`spop-auto` 클래스. 패널은 다크 고정.
- `readSelection`: `includeInputs`가 켜지면 input/textarea/contentEditable 선택 허용, 비밀번호창 제외, `minLength` 미만 무시.
- 환율: `rateFallback`/`rateRefreshHours`를 읽는다. 캐시는 기존처럼 사이트별 `localStorage: spop-usdkrw`.

### 내보내기 / 가져오기 / 초기화
- 내보내기: `JSON.stringify(cfg, null, 2)`를 패널 텍스트 영역에 넣고 선택.
- 가져오기: JSON 파싱 실패·배열·비객체 거부. `cfgMerge`로 병합 후 `settingsRefresh()`·`applyThemeToBar()`·저장.
- 초기화: `confirm()` 1회. 기본값으로 교체 후 저장·컨트롤 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 로컬 Chromium 하네스 — `GM` 스텁(`http://127.0.0.1:8899/gm.html`) / `GM` 없음(`local.html`)
  - 기본 바 `복사·검색·앱 검색·⚙`, `⚙` 클릭·`⌥⇧S` 열림, ESC 닫힘
  - `showCopy` OFF + 순서 변경 → `검색·앱 검색·⚙`, 새로고침 후 GM 복원
  - Google/직접 URL 검색 href, 앱 검색 URL 교체, `light` 클래스, `below` 위치
  - 내보내기→수정→가져오기, 초기화(`confirm` 대체) → 기본값
  - `GM` 없음: `localStorage` 폴백, 최소 글자 수·입력창 선택 포함
  - 스크립트 예외 없음. 하네스에서 frankfurter CORS 차단으로 환율 네트워크 오류만 기록(폴백값으로 버튼 동작)
- [ ] 실기(Safari): 툴바 팝업 1회 열기 → 드래그 → `⚙` → 토글 → 새로고침·다른 사이트에서 유지 확인

## 머지
- `feat/safari-settings-panels` → **PR #17 머지** (`3160a28`). YouTube v2.8.7 `8499a07` + 팝바 v0.1.43 `bceaf6b`.
- Safari 실기 확인은 병합 후 사용자 검증 항목으로 남긴다.

## 버전
- v0.1.42 → **v0.1.43** (패치). 마이너 올림은 사용자 지시 시.
