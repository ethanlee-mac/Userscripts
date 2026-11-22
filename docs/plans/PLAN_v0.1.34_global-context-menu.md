# PLAN v0.1.34 — global-context-menu 번역 항목에 현재 엔진 표시

## 목표
- 우클릭 메뉴의 `한국어로 번역` / `한국어로 번역 (같이 보기)` **오른쪽**에 지금 저장된 번역 엔진을 흐린 작은 글씨로 표시한다.
- 표기는 `(구글)` / `(엣지)` / `(젠챗)` — 항목 이름은 그대로 두고 메타만 붙인다.
- 메뉴 폭·줄 높이·2열 랩 동작은 바꾸지 않는다.

## 배경
- v0.1.33에서 엔진이 세 개(구글·엣지·젠챗)가 됐지만, 메뉴에서는 어느 엔진으로 번역되는지 보이지 않았다. 엔진을 바꾼 뒤 확인하려면 설정을 열어야 했다.
- 사용자 요청: "한국어로 번역 오른쪽에 지금 엔진 표시 해줘 (엔진) 이런식이면 되겠네" + 메뉴 스크린샷.

## 범위
1. `ITEMS` 레지스트리에 선택 필드 `meta: () => string` 추가. 번역 항목 두 개에만 지정.
   - `on && !busy`(번역 완료, `원문 복원` 상태)면 빈 문자열 → 표시하지 않는다.
   - 그 외(대기·번역 중)에는 `'(' + engineLabel() + ')'`.
2. `engineLabel()` — `engineId()` 와 같은 저장값(`cfg.bridge.engine`)을 읽고 `google|edge|zenchat` → `구글|엣지|젠챗` 로 매핑. 알 수 없는 값은 `구글`.
3. `showMenu` 렌더: 메타가 있으면 버튼에 `data-gctx-meta` 속성만 설정한다.
4. CSS: `button[data-gctx-meta]::after{content:attr(data-gctx-meta);margin-left:auto;...}` — 11px, `rgba(255,255,255,0.42)`, 좌측 14px 간격. 버튼은 `display:flex;align-items:center` 로 바꿔 오른쪽 정렬.
   - `::after` 로 그려 **버튼 `textContent` 를 건드리지 않는다** — 항목 이름으로 버튼을 찾는 기존 로직·하네스가 그대로 동작한다.
5. 버전 `0.1.34`, 기능 문서·PLAN 갱신.

## 비범위
- 설정 패널의 엔진 select·저장 로직 변경. 메뉴 폭/2열 랩 기준 변경.
- 엔진 전환 단축키·메뉴에서 직접 엔진 바꾸기.

## 검증
- `node --check src/global-context-menu.user.js`
- 하네스 39/39 (버튼 `textContent` 계약 유지 확인).
- `_workspace/gctx-test/menu-meta.js` (WebKit, 621×1000 @2x): 저장 엔진 google/zenchat/edge 각각 `(구글)`/`(젠챗)`/`(엣지)` 표시, 메뉴 폭 210px·행 높이 33.6px 유지, `scrollWidth` 넘침 없음.
- `_workspace/gctx-test/menu-meta-state.js`: 대기 → `(구글)`, 번역 중(`번역 중…`, disabled) → `(구글)`, 완료(`원문 복원`) → 메타 없음.
- 수동(Safari): 엔진을 바꿔 저장한 뒤 메뉴에서 오른쪽 표기가 즉시 바뀌는지, 번역 완료 후 사라지는지.

## 리스크
- 메뉴가 좁은 화면(390px)에서 `한국어로 번역 (같이 보기)` + `(젠챗)` 이 겹칠 수 있다. 버튼 `white-space:nowrap` + 메뉴 `max-width:calc(100vw - 16px)` 로 폭이 늘어나며, 실측 210px(621px 뷰포트)에서 넘침 없음. 390px 프리뷰에서 추가 확인.
- `::after` 는 일부 스크린리더가 읽지 않는다. 항목 이름·동작은 그대로이고 표기는 보조 정보라 허용.
