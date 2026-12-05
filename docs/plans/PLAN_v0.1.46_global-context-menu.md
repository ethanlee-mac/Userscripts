# PLAN v0.1.46 — global-context-menu: page-zoom 없을 때 안내

## 목표
`이 열 확대` 항목과 `⌥⇧Z` 단축키가 `page-zoom` 주입 여부에 따라 조용히 사라지던 동작을 없애고, 없을 때는 필요한 스크립트를 화면에서 안내한다.

## 배경
- v0.1.44부터 `visibleItems()` 가 `pzReady()` 가 false면 `smart-zoom` 항목을 숨기고, 항목의 `enabled()` 도 `pzReady()` 였다. 단축키 디스패처도 `enabled()` 를 검사하므로 두 진입점이 함께 막혔다.
- `pzReady()` 는 `page-zoom` 이 `html` 에 발행하는 `data-pz-ready` 를 읽는다. `page-zoom` 은 `document-start`, gctx 는 `document-idle` 이라 보통은 준비되어 있지만, 확장 업데이트·탭 재사용·스크립트 OFF 상태에서는 값이 없다.
- 설정에는 `이 열 확대` 체크가 켜져 있는데 화면에는 항목이 없어 "설정은 켰는데 왜 안 보이지"가 된다. 두 스크립트 의존성을 UI 가 설명하지 못한다.

## 범위
1. `visibleItems()` — `smart-zoom` 을 `pzReady()` 로 거르지 않는다.
2. `ITEMS` 의 `smart-zoom` — `enabled: () => true`. 라벨은 준비 전 `이 열 확대 (Page Zoom 필요)`, 준비 후 기존처럼 `이 열 확대` / `확대 해제`.
3. `pzSmartZoom()` — `data-pz-ready` 가 없으면 `toast('Page Zoom 스크립트가 필요합니다', 3000)` 후 반환. 메뉴와 단축키가 같은 경로를 탄다.
4. `KEY_ACTIONS` 힌트 문구를 "없으면 안내"로 수정.
5. `@version` 0.1.46, 문서·PLAN 갱신.

## 설계 메모
- **숨김 대신 안내** — 항목을 남기면 설정 체크와 화면이 일치하고, page-zoom 미설치 상태를 사용자가 바로 진단할 수 있다.
- **`enabled` 를 항상 true 로** — `enabled:false` 면 클릭·단축키가 조용히 무시되어 토스트까지 도달하지 못한다. 실행 함수에서 준비 여부를 확인한다.
- **토스트는 기존 `toast()` 재사용** — 상태바·설정 패널과 겹치지 않는 위치 계산이 이미 들어 있다.
- **브리지 계약 불변** — `data-pz-*` 속성 이름·의미는 바꾸지 않는다. `page-zoom` 쪽 수정 없음.

## 검증
- `node --check src/global-context-menu.user.js` PASS.
- Safari 실기(사용자): ① `page-zoom` OFF 상태에서 우클릭 메뉴에 `이 열 확대 (Page Zoom 필요)` 표시 ② 클릭 시 토스트 ③ `⌥⇧Z` 도 같은 토스트 ④ `page-zoom` ON 상태에서는 기존처럼 확대/해제.

## 범위 밖
- `page-zoom` 을 gctx 로 합치는 것. 실행 시점(`document-start` vs `document-idle`)과 월드(page ↔ content)가 달라 별도 버전에서 다룬다.
