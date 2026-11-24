# PLAN_v0.1.0_page-zoom.md
> 생성일: 2026-11-24 | 대상: 페이지 확대/축소 (Safari) | 작성자: agent + 사용자 요청

## 1. 목표
- 맥 트랙패드 **두 손가락 두 번 탭**(Safari 스마트 줌)과 비슷한 확대를 스크립트로 제공.
- 클릭한 문단이 속한 열을 창 폭에 맞춰 확대하고, 같은 동작으로 해제.
- 페이지 전체 배율도 `⌥ = / − / 0` 으로 오갈 수 있게 한다(100~400%).

## 2. 배경
- 두 손가락 두 번 탭은 macOS가 WKWebView에 `smartMagnify` 로 전달하는 브라우저 제스처라 DOM 이벤트가 없다. 페이지 JS로 그대로 받을 수 없어, 사용자 승인 하에 **⌥+더블클릭**을 대체 트리거로 정했다.
- Safari의 ⌘+ 페이지 줌은 내부적으로 CSS `zoom` 을 쓴다(WebKit `smfr`: "Safari's command-plus zooming behavior is built on top of the zoom property. Makes images and text bigger while reflowing."). 같은 원리를 쓰면 브라우저 줌과 가장 비슷한 결과가 나온다.
- 새 전역 스크립트로 분리(사용자 선택). 기존 `global-context-menu`·`youtube-fixed-resolution` 은 건드리지 않는다.

## 3. 설계
### 메타데이터
- `@name Page Zoom (Safari)`, `@version 0.1.0`, `@match *://*/*`, `@run-at document-start`, `@grant none`, `@license MIT`.
- `window.top !== window.self` 종료, `globalThis.__pzLoaded` 중복 가드.

### 확대 방식
- 스마트 줌: `html { zoom: z; width: calc(100% * z) }` — 레이아웃 폭을 유지한 채 화면만 확대(두 손가락 두 번 탭과 같은 비리플로우 확대).
- 페이지 배율: `html { zoom: z }` 만 — 레이아웃 뷰포트가 `1/z` 로 줄어 Safari `⌘+` 처럼 리플로우된다.
- 폭을 `1/z` 로 줄이는 방식(구현 초기)은 열이 89px 띠로 찌그러져 스마트 줌과 반대 결과가 된다(WebKit 1200px 실측).
- 최초 변경 전 `html` 인라인 `zoom`/`width`·스크롤을 `state.base` 에 저장하고 100% 복원 시 되돌린다.
- 배율 단계: `[1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4]`. 100% 미만은 넣지 않는다(폭 보정 시 `scrollWidth` 가 레이아웃 px 로 남아 가로 스크롤 발생, Chrome 측정).

### 스마트 줌
- 클릭 지점 → 인라인 요소면 블록까지 상승 → 부모와 폭이 6% 이내로 같으면 계속 상승(같은 열의 가장 바깥 요소) → 최대 16단계.
- 배율 `z = 현재배율 × (innerWidth − 48) / 지금 화면에서의 열폭`, `[1.15, 4]` 클램프. 열이 이미 창 폭에 가까우면(`z ≤ 현재×1.08`) 현재배율을 유지(100%면 1.45배).
- WebKit은 root zoom 상태에서도 `getBoundingClientRect` 를 화면 px로 주므로(Playwright WebKit 실측) 확대 후에도 같은 식으로 다시 잴 수 있다.
- 적용 후 클릭한 블록의 왼쪽 위가 (여백 24px, 고정 헤더 아래·화면 12%)에 오도록 `scrollBy` 로 이동한다.
- 같은 열(저장한 대상과 `contains` 관계)을 다시 ⌥+더블클릭하면 직전 배율로 복귀(`state.prev`). 직전이 100%면 완전 복원.
- `Esc`/`⌥0` 은 항상 100% + 원래 스크롤.

### 입력 가드
- `⌥+더블클릭`: `input/textarea/select/contenteditable` 무시, `a[href]`·`area[href]` 무시(Safari ⌥+클릭 내려받기 보호).
- 키보드: `⌘`/`⌃` 조합은 건드리지 않고, 편집 중에는 동작하지 않는다.
- 배지는 `html` 에 붙이고 `zoom: 1/z` 로 되돌려 크기를 일정하게 유지, `pointer-events: none`, 1.5초 뒤 페이드.

## 4. 검증
- `node --check src/page-zoom.user.js` 통과.
- Playwright WebKit 1.60(1200×800, 실제 렌더러) 이벤트 주입: 스마트 252%(열 457→1151 화면 px, `scrollWidth` 3024·가로 스크롤 허용) → 토글 해제 100% → 페이지 110/125%(열 446 화면 px, `scrollWidth` 1200 유지) → `Esc` 100%. 고정 헤더는 Safari 자체 줌처럼 접힘. 초기 `1/z` 구현은 같은 조건에서 열이 89px 띠로 찌그러져 폐기.
- Safari 실기 검증은 사용자 확인 대기: 긴 글 확대/해제, 고정 헤더 사이트, 링크 위 무동작, `⌥0`·`Esc`.

## 5. 미해결 / 다음 후보
- Safari 실기에서 스크롤 착지 위치(화면 위 12%)가 어긋나면 상수 조정.
- 트랙패드 두 손가락 두 번 탭을 직접 받는 방법은 없음(브라우저 제스처). Safari 자체 스마트 줌과 병행 사용 시 이중 확대 가능.
- 필요하면 사이트별 배율 저장(GM/localStorage) 추가 — v0.1.0 은 저장하지 않는다.
