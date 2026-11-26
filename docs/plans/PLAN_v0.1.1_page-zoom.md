# PLAN v0.1.1 — page-zoom 우클릭 메뉴 연동

## 목표
`⌥`+더블클릭 스마트 줌을 `global-context-menu` 우클릭 메뉴에서도 실행·해제한다. 두 손가락 두 번 탭(또는 ⌥+더블클릭)이 불편할 때 쓰는 보조 경로다.

## 배경
- `page-zoom`은 페이지 월드(`@run-at document-start`, `@grant none`), `global-context-menu`는 콘텐츠 월드(`@inject-into content`)다. 두 스크립트의 JS 값은 서로 보이지 않는다.
- 콘텐츠 월드에서 던진 `CustomEvent`는 페이지 월드 리스너로 전달이 보장되지 않는다(실측 시도 후 폐기). DOM 속성은 두 월드가 같은 객체를 공유하므로 브리지로 쓴다.

## 범위
1. **상태 발행(`page-zoom`)** — `html`에 `data-pz-ready`·`data-pz-zoom`·`data-pz-mode`·`data-pz-rect`를 쓴다. `rect`는 스마트 줌 대상의 `getBoundingClientRect()`를 반올림한 `left,top,width,height`이며 스마트 모드가 아니면 빈 값. 배율 변경 시와 스크롤(rAF 스로틀) 시 갱신한다.
2. **요청 수신(`page-zoom`)** — `MutationObserver(attributeFilter:['data-pz-req'])`로 카운터 증가를 받는다. `data-pz-x`/`data-pz-y` 좌표로 `document.elementFromPoint`를 다시 호출해 ⌥+더블클릭과 같은 `smartZoom()`을 탄다. `data-pz-act="reset"`은 `state.mode === 'smart'`일 때만 `smartReset()`.
3. **메뉴 항목(`global-context-menu`)** — `ITEMS`에 `smart-zoom` 추가. `pzReady()`가 false면 `visibleItems()`가 숨긴다. `pzHit(lastX, lastY)`가 `data-pz-rect` 안이면 `확대 해제`, 아니면 `이 열 확대`. `meta`에 현재 배율(`165%`)을 표시한다.
4. **설정** — `items.smartZoom`(기본 `true`) 토글을 설정 패널 `메뉴 항목`에 추가.

## 설계 메모
- **좌표만 넘긴다** — 요소 참조는 월드를 넘을 수 없으므로 메뉴는 좌표만 쓰고, 대상 재탐색은 `page-zoom`이 한다. `elementFromPoint`가 `null`이면 아무것도 하지 않는다(엉뚱한 요소 확대 방지).
- **링크 허용** — ⌥+클릭은 Safari 링크 내려받기와 충돌하지만 우클릭 경로는 무관하다.
- **낡은 속성 방어** — `reset`은 스마트 모드일 때만 실행해, 페이지 배율 상태에서 잘못 눌러도 배율을 건드리지 않는다.
- **이중 실행 방지** — 카운터(`data-pz-req`)를 마지막 처리 값과 비교해 같은 값 재처리를 막는다.

## 검증
| 검사 | 결과 |
|---|---|
| `node --check src/page-zoom.user.js` | PASS |
| `node --check src/global-context-menu.user.js` | PASS |
| 정적 경로 확인 | 발행 4속성 · 수신 1옵저버 · `scroll` 재발행 · `reset` 가드 확인 |
| Safari 수동 | **확인 완료(2026-11-26)** — 열 우클릭 `이 열 확대` → 확대 OK. 확대 상태에서는 메뉴가 커서 자리에 뜨지 않음(`zoom` 이 `position: fixed` 좌표를 밀음) → 해제는 `Esc`·`⌥0` 사용으로 확정. `data-pz-req` 옵저버·`elementFromPoint` 재탐색 정상 동작 |

## 남은 것
- Safari 실기 확인 완료. `data-pz-req` 변경은 `MutationObserver`로 수신되고, 메뉴 오버레이는 `elementFromPoint`를 가리지 않는다.
- **확대 상태 메뉴 위치는 고치지 않는다(사용자 결정).** `zoom` 이 `position: fixed` 좌표를 밀어 메뉴가 커서와 다른 곳에 뜨므로 해제는 `Esc`·`⌥0` 을 쓴다. 메뉴는 확대 진입 경로로만 실사용.
- 우클릭 좌표와 실제 열의 관계가 어긋나면(예: 여백 우클릭) 대상 선택 규칙(`대상 고르기`)을 조정한다.
