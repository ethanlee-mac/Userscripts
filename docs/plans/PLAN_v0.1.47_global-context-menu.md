# PLAN v0.1.47 — global-context-menu: 페이지 로드 중 단축키 준비 상태 표시

## 목표
페이지 로드가 끝나기 전에는 스크립트가 아직 `init()` 되지 않아 단축키가 동작하지 않는다. 이 상태를 화면에서 바로 알 수 있게 배지·토스트로 표시해, 사용자가 "왜 안 되지?" 하며 단축키를 반복해서 누르는 상황을 없앤다.

## 배경
- `global-context-menu` 는 `@run-at document-idle` 이고, `init()` 도 `document.readyState === 'loading'` 이면 `DOMContentLoaded` 까지 기다린다. 그 전에는 `keydown` 리스너가 등록되지 않아 단축키(`⌥⇧T` 등)가 아무 반응 없이 무시된다.
- 다른 스크립트는 준비 상태를 화면에 드러낸다 — YouTube 스크립트는 플레이어에 표시, PickJson은 오른쪽 하단 플로팅 레이어. 하지만 컨텍스트 메뉴에는 로딩 중 표시가 없었다.
- 로드가 빠른 페이지는 문제가 드러나지 않지만, 느린 페이지에서는 수 초 동안 단축키가 침묵한다.

## 범위
1. **`@run-at document-start`** 로 내리고 부트에서 `ensureStyle()`·`cfgLoad()`·로드 timer·`loadingKeyHint` 캡처 리스너를 선등록한다.
2. **로딩 배지 (`#gctx-loading`)** — 로드 시작 후 400ms(`LOAD_DELAY`)가 지나도 아직 로드 중(`document.readyState === 'loading'`, `init()` 전)이면 상단 중앙 fixed 배지 `페이지 로드 중 · 단축키 준비 중` 을 표시한다. `role=status`·`aria-live=polite`, `pointer-events:none`(클릭 통과), `z-index:2147483647`, `UI_ATTR` 부여(메뉴·읽기 모드·수집에서 우리 UI로 인식).
3. **로드 중 단축키 힌트 (`loadingKeyHint`)** — 로드 중 실제로 동작할 단축키 조합(설정의 `keys.enable`·동작별 `on`·바인딩 일치, `shortcutAllowed`, `shortcutItem(act.item)` 의 `enabled()` 통과, 입력창 제외, `defaultPrevented`·`repeat`·IME 제외)을 누르면 `preventDefault` + `stopPropagation` 후 토스트 `페이지 로드 중 · 잠시 후 단축키가 준비됩니다`(`LOAD_HINT`, 1800ms)를 띄운다.
4. **`loadingDone()`** — `init()` 시작 시 ① 로드 timer 해제 ② `loadingKeyHint` 리스너 해제 ③ 열려 있는 `LOAD_HINT` 토스트가 있으면 `hideToast()` ④ 배지 `.gctx-open` 제거 후 320ms 페이드아웃 뒤 DOM에서 제거.
5. **`cfgLoad` 공유** — 부트와 `init()` 이 같은 설정 로드를 공유하도록 `cfgLoaded`·`cfgLoading`·`cfgWaiters` 구조로 정리 (GM `getValue` 중복 호출 방지). 로드 중 힌트가 사용자 바인딩을 따르게 한다.
6. `inUI()`·`collect()` 의 `FILTER_REJECT` ID 목록에 `LOAD_ID` 추가. `init()` 의 DOM 준비 게이팅·3초 안전망은 그대로 유지.
7. `@version` 0.1.47, 문서·PLAN 갱신.

## 설계 메모
- **배지가 아니라 "안내"만 하는 이유** — 단축키를 가로채는 건 로드 중 사용자가 누른 경우뿐이고, 나머지는 지나가는 상태 표시다. `pointer-events:none` 으로 페이지 조작을 막지 않는다.
- **400ms 지연** — 빠른 페이지에서 배지가 깜빡이고 사라지는 현상을 막는다. `readyState !== 'loading'` 이거나 `init()` 이 이미 돌았으면 배지를 만들지 않는다.
- **배지는 상단 중앙, 토스트는 하단** — 기존 상태바·토스트와 겹치지 않는다.
- **로드 완료 시 `LOAD_HINT` 토스트 즉시 숨김** — 이미 준비된 뒤 "페이지 로드 중" 문구가 남지 않게 한다(다른 토스트는 건드리지 않는다).
- **부트에서 `ensureStyle()`** — `document-start` 에는 `<head>`/`<body>` 가 없을 수 있어 기존 `ensureStyle()` 의 head/루트 폴백을 그대로 쓴다.
- **`loadingKeyHint` 는 실제 동작 조합만 안내** — 꺼 둔 항목·비활성 단축키·입력창 포커스에서는 안내하지 않는다(로드 후 기존 경로가 토스트를 띄우는 경우와 혼동 방지).

## 검증
- `node --check src/global-context-menu.user.js` PASS.
- `_workspace/gctx-test/loading-test.js` (Playwright Chromium, document-start 주입): 19/19 PASS
  - 느린 로드: 배지 문구·상단 중앙·click-through·opacity·`role=status`·`body` 마운트, 단축키 힌트 `preventDefault`+토스트, 입력창에서는 힌트 없음, `init()` 시 로딩 토스트 즉시 숨김·배지 제거, 로드 후 단축키·우클릭 정상.
  - 빠른 로드: 배지 미표시. 정지 로드: 3초 안전망 `init()` 후 배지 없음·단축키 동작. `keys.enable:false`: 로드 중 힌트 없음.
- Safari 실기(사용자): 느린 페이지에서 상단 중앙 배지 표시, 로드 중 단축키를 누르면 토스트 안내, 로드 후 배지 페이드아웃·단축키 정상 동작.

## 범위 밖
- 로드 전부터 우클릭 메뉴를 쓰게 하는 것(스크립트 주입 시점/앱 한계). 로딩 중에는 기존처럼 단축키 안내만 한다.
