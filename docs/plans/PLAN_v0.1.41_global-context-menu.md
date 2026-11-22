# PLAN v0.1.41 — global-context-menu 읽기 모드 대비 + 컨텍스트 메뉴 위치

## 목표
실사용 신고 3건을 고친다. ① 읽기 모드에서 코드 블록·표 글자가 배경과 같아져 안 보인다. ② macOS에서 Siri 항목이 빠진 뒤 우리 메뉴가 네이티브 컨텍스트 메뉴와 다른 높이에 열린다. ③ 그 때문에 커서가 가운데 항목(`읽기 모드로 보기`) 위에 얹혀 기본 선택처럼 보인다.

## 배경 — 신고 화면

| 신고 | 실제 화면 | 원인 |
|---|---|---|
| 읽기 모드 내용이 안 보임 | GitHub 다크에서 코드 블록 = 밝은 배경 + 흰 글자, 표 = 어두운 배경 + 검은 글자 | 복제본의 `class`/`id`/`style` 은 지우지만 **element 선택자**(`pre{color:#e6edf3}`, `td{background:#0d1117}`)는 남는다. 상속보다 직접 선언이 이겨 리더의 `color` 를 덮는다. |
| 메뉴 위치가 어긋남 | 네이티브 메뉴는 첫 행 중앙이 커서, 우리 메뉴는 메뉴 전체 중앙이 커서 | `ly = y - h/2` (세로 중앙 앵커) |
| `읽기 모드` 가 기본 선택처럼 보임 | 메뉴 높이 246px → 커서가 가운데(≈`읽기 모드`)에 얹힘 | 위와 같은 원인. macOS 27에서 `Siri에게 물어보기` 가 빠져 메뉴가 짧아지며 드러났다. |

## 범위

1. **리더 색 리셋 강화** — `#gctx-reader :where(.gctx-rd-art *){color:inherit!important;background:transparent!important;border-color:…!important}`. `:where()` 로 특이도를 ID 하나로 낮춰 아래의 구체 규칙(`pre`, `code`, `td`, `a`, `figcaption`)이 정상적으로 이기게 하고, `!important` 로 사이트의 `!important` 까지 덮는다.
2. **코드·표 명시 색** — `pre`/`code`/`table`/`td`/`th` 에 `color:#1c1c1e` 를 못박고, `pre code` 는 배경·패딩을 상속 해제. `th` 는 옅은 배경.
3. **긴 URL 줄바꿈** — `.gctx-rd-art{overflow-wrap:break-word}`.
4. **메뉴 세로 앵커** — `MENU_TOP_INSET = 23` (첫 행 중앙이 커서에 오는 macOS 오프셋). `ly = y - MENU_TOP_INSET` 후 화면 끝 클램프. 상수 하나로 조절 가능.
5. **아이콘 앵커** — 아이콘은 계속 커서 세로 중앙(첫 행과 같은 높이). 클릭 시 메뉴 앵커를 **아이콘 클릭점이 아니라 우클릭 원점**(`lastX`,`lastY`)으로 바꿔 가로 어긋남을 없앤다.
6. **회귀 검사 2종** — `reader-contrast.js`(대비 6검사), `menu-anchor.js`(위치 6검사).

## 검증

| 검사 | 결과 |
|---|---|
| `reader-contrast.js` | 6/6 — 다크 element 선택자 페이지에서 코드·표·문단 대비 ≥ 7:1, 본문 폭 ≤ 900px |
| `menu-anchor.js` | 6/6 — 첫 행 중앙 = 커서(299.8/300), 아이콘 중앙 = 커서, 위·아래 클램프 |
| `harness.js` | 45/45 |
| `reader-test.js` / `reader-dark-translate.js` | PASS / PASS |
| `translate-units.js` · `quality-pack.js` · `corpus-check.js` | PASS · PASS 31 · PASS 14(+0) |
| `papago-check.js` · `apple-check.js` | PASS 12 · PASS 19 |
| `status-behavior.js` · `menu-meta.js` | 10/10 · 5엔진 PASS |
| 실제 GitHub(다크) | `pre`/`td`/`p` 모두 `rgb(28,28,30)` / `rgb(251,251,253)` — 읽기 가능 |

## 리스크

- `MENU_TOP_INSET` 은 macOS 컨텍스트 메뉴의 시각 오프셋을 **스크린샷으로 잰 상수**다. OS 버전·메뉴 종류에 따라 몇 px 달라질 수 있다. 상단 한 곳에서만 조절한다.
- 리더 리셋의 `!important` 는 사이트가 `!important` 로 지정한 색도 덮는다. 리더는 읽기 전용이므로 의도된 동작이지만, 사이트가 색으로 의미를 전달하는 경우(경고문 등) 그 구분은 사라진다. 텍스트는 그대로 남는다.
- 메뉴를 커서보다 23px 위에 열면 화면 최상단에서는 클램프되어 첫 행이 커서보다 아래에 온다. 네이티브 메뉴도 같은 상황에서 아래로 밀리므로 동작이 일치한다.

## 남은 확인 (Safari 실기)

- GitHub 등 다크 사이트에서 `읽기 모드로 보기` → 코드 블록·표가 읽히는지.
- 우클릭 → `•••` → 메뉴가 네이티브 메뉴와 같은 높이에서 열리고, 커서가 첫 행(`한국어로 번역`)에 있는지.
- Userscripts 앱은 파일 수정 후 툴바 팝업을 한 번 열어야 반영된다.
