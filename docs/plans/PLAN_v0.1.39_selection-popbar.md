# PLAN v0.1.39 — selection-popbar
> 이후 v0.1.40에서 `번역…`·`사전`과 `>>` 드롭다운을 제거하고 `앱 검색`만 바 직접 버튼으로 승격 (아래 기록은 당시 구현 이력).

## 목표
- 선택한 **프로그램 이름**으로 앱 배포 사이트 검색을 한 번에 연다. (기존 `>>` 드롭다운 경로 확장, 바 본체 버튼은 늘리지 않음)

## 변경
- 수정: `src/selection-popbar.user.js` v0.1.38 → v0.1.39.
- `appQuery(t)`: 앞뒤 공백·줄바꿈 정규화 → `for Mac|macOS|OS X` 제거 → 괄호 빌드 표기(`(1234)`) 제거 → 점 표기 버전(`3.6.1`, `v0.1.39`)·끝자리 짧은 빌드 번호(1~3자리) 제거 → 끝 문장부호 제거 → 60자 컷. **4자리 연도(`Photoshop 2024`)는 이름의 일부로 보고 보존**. 검색어가 비면 항목 미표시.
- `appUrl(q)`: `https://appstorrent.ru/?do=search&subaction=search&story=<encodeURIComponent(q)>`.
- `appShowable(t)`: 한 줄 · 1~60자 · URL 아님(`normUrl` 재사용) · 문장 종결부호(`.!?。？！`)로 끝나지 않음. 문장 드래그 시 오노출 방지.
- `dropItems()`: `번역…` → `사전`(기존 40자 게이트) → **`앱 검색`** 순. `{ label, url }` 링크 항목으로 넘겨 기존 `addLink` 경로를 그대로 사용 → `<a target=_blank rel=noopener>` 새탭, 클릭 시 바 닫힘. `window.open` 폴백 없음(팝업 차단 회피, 기존 규칙 유지).
- 바 본체(`복사·검색·읽기·>>`)에는 버튼을 추가하지 않는다 — 좁은 창에서 폭 압박 회피.
- 갱신: `docs/selection-popbar.md` (living doc).

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: `Adobe Photoshop 2024 for Mac` 드래그 → `>>` → `앱 검색` → 새탭에 `story=Adobe Photoshop 2024` 결과 / 영어 문장(마침표로 끝남) 드래그 시 `앱 검색` 미표시 / URL 선택 시 미표시 / 한국어 단어 선택 시 정상 노출 (Safari 툴바 팝업 1회 후)

## 비고
- 대상 사이트는 크랙된 macOS 앱을 배포하는 곳이다. 스크립트는 **이름 → 검색 URL 문자열 변환만** 하고, 실제 요청은 사용자가 클릭할 때 브라우저가 수행한다(자동 fetch·다운로드 없음).
- 다른 엔진(MacUpdate, Homebrew cask 등)으로 바꾸려면 `appUrl()` 한 곳만 교체하면 된다.
