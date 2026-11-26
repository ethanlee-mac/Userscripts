# PLAN v0.1.44 — global-context-menu `이 열 확대` (page-zoom 연동)

## 목표
`page-zoom` 의 스마트 줌(⌥+더블클릭)을 우클릭 메뉴에서도 실행·해제한다. 트랙패드 두 손가락 제스처나 ⌥ 키 조합이 불편할 때 쓰는 보조 경로다.

## 배경
- `page-zoom` 은 페이지 월드(`@run-at document-start`, `@grant none`), `global-context-menu` 는 콘텐츠 월드(`@inject-into content`)라 서로의 JS 값을 볼 수 없다.
- 콘텐츠 월드에서 던진 `CustomEvent` 는 페이지 월드 리스너로 전달이 보장되지 않는다. 반면 DOM 속성은 두 월드가 같은 객체를 공유하므로 신뢰할 수 있는 브리지가 된다.
- 브리지 계약은 `page-zoom` v0.1.1 이 구현하고, 이 버전은 그 계약의 소비자다. 계약 문서는 `docs/page-zoom.md` §컨텍스트 메뉴 연동.

## 범위
1. **`PZ_*` 상수·헬퍼** — `data-pz-ready`·`data-pz-mode`·`data-pz-zoom`·`data-pz-rect`·`data-pz-x`·`data-pz-y`·`data-pz-act`·`data-pz-req`.
2. **`pzReady()`** — `page-zoom` 이 살아 있는지(`data-pz-ready`). 없으면 항목을 숨긴다.
3. **`pzState()`** — 배율·모드·확대 열 사각형 파싱.
4. **`pzHit(x, y)`** — 우클릭 좌표가 확대해 둔 열 안인지 판정 → 라벨 결정.
5. **`pzSmartZoom()`** — `lastX`/`lastY` 좌표와 `toggle`/`reset` 동작을 속성에 쓰고 `data-pz-req` 를 1 올린다.
6. **메뉴 항목** — `ITEMS` 에 `smart-zoom` 추가. `label` 은 `pzHit` 결과에 따라 `확대 해제`/`이 열 확대`, `meta` 는 현재 배율(`165%`). `visibleItems()` 가 `pzReady()` false 일 때 숨긴다.
7. **설정** — `cfgDefaults().items.smartZoom = true`, `ITEM_CFG` 매핑, 설정 패널 `메뉴 항목` 행 추가.

## 설계 메모
- **좌표만 넘긴다** — 요소 참조는 월드를 넘을 수 없으므로 메뉴는 좌표와 동작 이름만 쓴다. 대상 재탐색(`elementFromPoint`)과 실행은 `page-zoom` 이 한다.
- **라벨 판정은 메뉴가** — `data-pz-rect` 가 매 스크롤마다 갱신되므로, 스크롤한 뒤에도 같은 열을 우클릭하면 `확대 해제`가 맞게 뜬다. 단 Safari 실측에서 확대 상태에는 `zoom` 이 `position: fixed` 메뉴 좌표를 밀어 메뉴가 커서 자리에 뜨지 않으므로, 이 라벨 경로는 안전망이고 실제 해제는 `Esc`·`⌥0` 이다.
- **낡은 상태 방어** — `reset` 이면 `page-zoom` 이 `state.mode === 'smart'` 일 때만 실행한다. 페이지 배율 상태에서 잘못 눌러도 배율을 건드리지 않는다.
- **이중 실행 방지** — 카운터를 마지막 처리 값과 비교한다.
- **`page-zoom` 없는 페이지** — 항목이 아예 보이지 않는다. 설정 토글은 남아 있어도 무해하다.
- 광고 차단·광고 스킵과 무관하다(프로젝트 [HARD] 준수).

## 검증
| 검사 | 결과 |
|---|---|
| `node --check src/global-context-menu.user.js` | PASS |
| `node --check src/page-zoom.user.js` | PASS |
| 구 설정 병합 | `cfgMerge` 가 `Object.keys(out.items)` 기준이라 기존 저장값에 `smartZoom` 이 없어도 기본 `true` 로 채워짐 |
| 이벤트 브리지 잔재 | `pz:smart-zoom`·`pz:sync`·`PZ_EVENT` 제거 확인 |
| Safari 수동 | **확인 완료(2026-11-26)** — 열 우클릭 `이 열 확대` → 확대 OK, `data-pz-req` 수신·`elementFromPoint` 재탐색 정상. 확대 상태에서는 `zoom` 이 `position: fixed` 메뉴 좌표를 밀어 메뉴가 커서 자리에 뜨지 않음 → 해제는 `Esc`·`⌥0` 사용으로 확정 |

## 남은 확인 (Safari 실기)
- 확인 완료: `data-pz-req` 수신, `elementFromPoint` 재탐색.
- **확대 상태 메뉴 위치는 고치지 않는다(사용자 결정)** — 메뉴는 확대 진입 경로로만 실사용하고, 해제는 `Esc`·`⌥0`.
- 미확인(낮은 우선순위): `page-zoom` 이 없는 페이지에서 항목이 뜨지 않는지, 설정에서 `이 열 확대` 끄기.
