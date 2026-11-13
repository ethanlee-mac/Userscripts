# PLAN v0.1.44 — selection-popbar

## 목표
검색을 **다중 엔진**으로 확장하고(Google 포함), 설정 패널을 실제로 쓸 수 있는 항목으로 밀도 있게 채운다.

- 대상: 검색 엔진 다중 선택, 검색 결과 새 탭/현재 탭, 직접 엔진 라벨, 최대 선택 길이, 표시 지연, 스크롤 시 숨김, 바 글자 크기·간격, 알림 표시, 단축키 토글, 사이트 제외
- 유지: 단일 `.user.js`, 빌드 없음, 모던 JS, 기존 설정 키·동작과의 호환

## 배경
- v0.1.43은 검색 엔진을 하나만 고를 수 있었다. 사용자가 Google을 추가로 요청했고, 엔진을 동시에 여러 개 띄우는 편이 PopClip식 바에 맞는다.
- 설정 패널이 생겼지만 항목이 적어 "패널에서 바꿀 수 있는 것"이 제한적이었다. 표시·동작·제외 설정을 늘린다.

## 설계
### 메타데이터
- `@version 0.1.43` → `0.1.44`, `VERSION` 동일
- `@description`에 "검색(다중 엔진)" 반영

### 기본값 (`CFG_DEFAULTS`)
```js
{
  showCopy: true, showMove: true, showSearch: true, showMoney: true, showApp: true,
  showSettingsButton: true,
  searchEngines: ['duckduckgo', 'google'], searchNewTab: true,
  customSearchLabel: '', customSearchUrl: '',
  appSearchBase: 'https://appstorrent.ru/?do=search&subaction=search&story=',
  theme: 'dark', position: 'auto',
  minLength: 1, maxSelectionLength: 2000, includeInputs: false,
  showDelay: 200, hideOnScroll: true,
  barGap: 8, barFontSize: 12, showFlash: true, enableShortcut: true,
  blockedHosts: '',
  rateFallback: 1400, rateRefreshHours: 24,
  buttonOrder: ['copy', 'move', 'search', 'money', 'app']
}
```

### 병합·마이그레이션 (`cfgMerge`)
- `searchEngines`: `ENGINE_KEYS`에 있는 키만, 중복 제거. 빈 배열 허용(검색 버튼 없음).
- 이전 버전 호환: `saved.searchEngines`가 배열이 아니고 `saved.searchEngine`이 유효하면 `[old, 'google']`로 승격. 기존 DuckDuckGo 사용자는 `DDG + Google`이 된다.
- `CFG_LIMITS` 추가: `maxSelectionLength` 100–5000, `showDelay` 0–1500, `barGap` 0–40, `barFontSize` 10–16.
- 잠금 방지: `showSettingsButton`과 `enableShortcut`이 모두 false면 `enableShortcut`을 true로 되돌린다. UI에서 하나를 끌 때도 나머지 하나를 자동으로 켠다.

### 다중 엔진
- `cfgEngines(arr)`: 허용 키만 남기고 중복 제거, 입력 순서 유지. 패널에서 토글하면 `ENGINE_KEYS`(DDG → Google → 네이버 → Bing → 직접) 순서로 정규화해 저장한다.
- `engineUrl(key, q)`: 엔진별 URL. `custom`은 `{q}` 치환, 없으면 끝에 인코딩해 붙인다. URL이 비면 DuckDuckGo.
- `engineLabel(key, total)`: 엔진이 1개면 `검색`, 2개 이상이면 `DDG`·`Google`·`네이버`·`Bing`·`직접`. 직접 엔진은 라벨을 지정하면 항상 그 라벨을 쓴다.
- `buildBar`의 `search` 자리에서 켠 엔진 수만큼 `<a>`를 만든다. `searchNewTab`이 false면 `target=_self`, true면 `_blank rel=noopener`.
- 엔진을 모두 끄면 검색 버튼 자체가 없다.

### 설정 패널
- 섹션: **버튼 / 검색 (다중 선택) / 앱 검색 / 표시 / 동작 / 사이트 제외 / 환율 / 내보내기·가져오기**
- 검색: 엔진 체크박스 5개, `검색 결과 새 탭`, `직접 엔진 라벨`(20자), `직접 URL`. 직접 엔진이 꺼져 있으면 라벨·URL 입력은 비활성.
- 표시: 테마, 위치, 바 글자 크기(10–16), 선택 영역 간격(0–40), 알림 표시.
- 동작: 최소 글자 수, 최대 글자 수(100–5000), 입력창 선택 포함, 표시 지연(0–1500ms), 스크롤 시 숨김, `⌥⇧S` 단축키.
- 사이트 제외: `blockedHosts` — 쉼표·공백 구분, `*.example.com`은 하위 도메인 포함. 차단된 호스트에서는 바를 만들지 않는다.
- 기존 `searchEngine` 셀렉트는 제거하고 엔진 체크박스로 대체.

### 동작 변경
- 상수 `SHOW_DELAY`·`SHOW_BELOW_EDGE` 제거 → `cfg.showDelay`·`cfg.barGap` 사용.
- `applyThemeToBar()`가 `barFontSize`를 바 인라인 스타일로 적용. 바를 새로 만들 때도 유지.
- `flash()`는 `showFlash`가 false면 아무것도 표시하지 않는다.
- `readSelection()`은 `hostsBlocked()`면 null. 텍스트 절단은 `cfg.maxSelectionLength`.
- 스크롤 리스너는 `hideOnScroll`일 때만 숨긴다.
- 단축키 리스너는 `enableShortcut`일 때만 `⌥⇧S`를 처리한다.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 로컬 Chromium + Playwright 하네스 (정적 HTTP 1개, 컨텍스트마다 `localStorage` 프리로드)
  - 기본 바 `복사 | DDG | Google | ⚙`, DDG·Google href 인코딩, `_blank`/`noopener`
  - `⌥⇧S` 패널 열림, `⚙` 클릭 열림·ESC 닫힘, 엔진 체크박스 5개, 섹션·행 수, 직접 URL 비활성 상태
  - 엔진 토글 저장(정규 순서), `DDG+네이버` 라벨, 단일 엔진 `검색` 라벨, 네이버 href
  - `검색 결과 새 탭` OFF → `_self`
  - 직접 엔진 라벨·URL 저장, `{q}` 치환, 단일 직접 엔진에서 라벨 유지
  - 바 글자 크기 16px 적용·재빌드 후 유지
  - `blockedHosts`에서 바 미표시
  - v0.1.43 설정(`searchEngine:'naver'`) → `네이버+Google` 마이그레이션
  - 설정 버튼·단축키 동시 OFF → 단축키가 강제로 살아남음
  - `minLength` 50 초과 선택 무시, `maxSelectionLength` 100자 절단, `includeInputs` input 선택 표시
  - 엔진 전체 OFF → 검색 버튼 없음, 단축키 OFF → `⌥⇧S` 미동작, `hideOnScroll` ON/OFF 각각 닫힘/유지
  - **42/42 통과**, 스크립트 예외 없음. frankfurter CORS 오류만 콘솔에 남음(폴백 환율로 동작)
- [ ] 실기(Safari): 툴바 팝업 1회 열기 → 드래그 → `DDG`·`Google` 동시 표시 → `⚙`에서 엔진 토글 → 새로고침·다른 사이트에서 유지 확인

## 머지
- PR **#22** (`feat/safari-popbar-multi-engine`) → `main`.

## 버전
- v0.1.43 → **v0.1.44** (패치). 마이너 올림은 사용자 지시 시.
