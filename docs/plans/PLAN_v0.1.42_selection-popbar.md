# PLAN v0.1.42 — selection-popbar

## 목표
- `앱 검색`을 **영문(라틴 문자) 이름**으로 한정. 한글·한자·키릴 등 비라틴 텍스트에서는 버튼을 띄우지 않는다.
- **일반 `검색`(DuckDuckGo)은 그대로** — 어떤 텍스트에서도 항상 노출. (요청 명시: 앱 검색만 영문 한정)

## 배경
- v0.1.41 게이트(한 줄·60자·URL 아님·문장 종결부호 없음)는 마침표 없는 짧은 한국어 문장(`이 앱 진짜 좋네`)을 앱 이름으로 오판했다.

## 변경
- 수정: `src/selection-popbar.user.js` v0.1.41 → v0.1.42
- `NON_LATIN_RE` 추가 — 그리스(0370–03FF)·키릴(0400–052F)·히브리(0590–05FF)·아랍(0600–06FF)·데바나가리(0900–097F)·태국(0E00–0E7F)·한글 자모(1100–11FF)·가나(3040–30FF)·호환 자모(3130–318F)·CJK 확장A(3400–4DBF)·한자(4E00–9FFF)·한글 음절(AC00–D7A3)
- `latinName(t)` — 라틴 문자(`A-Za-z` + 라틴 확장 `00C0–024F`) 최소 1자 **포함**, 위 비라틴 문자 **미포함**
- `appShowable()`에 `latinName` 검사 추가. 나머지 게이트(길이·줄바꿈·URL·종결부호)와 `appQuery`/`appUrl`은 그대로.
- 일반 `검색` 경로는 손대지 않음 — `buildBar`에서 `addLink(b, 'spop-btn', '검색', duckUrl())` 무조건 실행.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 게이트 케이스 (파일에서 함수 블록 추출 실행)

| 선택 텍스트 | latinName | 앱 검색 |
|---|---|---|
| `Adobe Photoshop 2024 for Mac` | Y | Y |
| `DaVinci Resolve` / `Magnet` / `Notion 3.1` | Y | Y |
| `Übersicht` / `Café Note` | Y | Y |
| `Photoshop 한국어` / `한글 Photoshop` | N | N |
| `무료 앱 추천` / `이 앱 진짜 좋네` | N | N |
| URL·베어 도메인·여러 줄·60자 초과 | — | N |

- [ ] 수동: 한글 문장 드래그 시 `검색`만 보이고 `앱 검색`은 없음 / 영문 앱 이름 드래그 시 둘 다 보임

## 비고
- 악센트가 있는 라틴 확장 이름(`Übersicht`, `Café`)은 통과시킨다.
- CJK 확장B 이상(서로게이트 평면)은 검사 범위 밖 — 앱 이름에서 실사용 빈도가 낮아 제외.
