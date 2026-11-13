# PLAN v0.1.28 — global-context-menu 설정 패널

## 목표
- `global-context-menu`에 **전역 설정 패널**을 추가한다. 지금까지 하드코딩이던 메뉴 구성·진입 아이콘·읽기 폭·모바일 프리셋을 사용자가 바꿀 수 있게 한다.
- 설정은 **모든 사이트 공통**으로 유지한다(사이트별 `localStorage`가 아니라 `GM.getValue/setValue`).

## 범위 (사용자 확정)
1. **메뉴 항목 ON/OFF** — 번역 · 같이 보기 번역 · 모바일 창 · 어둡게 · 읽기 폭. `설정` 행은 항상 표시.
2. **진입 아이콘 동작** — 표시 ON/OFF, 위치(커서 왼쪽/오른쪽), 자동 숨김(3·6·10초·안 숨김).
3. **읽기 폭 값** — 480~1200px (기본 720).
4. **모바일 기본 프리셋 + 크기 기억** — 기본 디바이스 프리셋 선택, 레이어에서 드래그한 사용자 크기를 저장·복원.

## 비범위
- 번역 대상 언어 변경 (한국어 고정 유지).
- 메뉴 항목 순서 변경(↑/↓), 설정 단축키.
- 모바일 새창(팝업) 쪽 설정 동기화 — 기존 동작 유지.

## 저장
- 키: `gctx.cfg.v1` (버전 필드 없음, `cfgMerge`가 누락 필드를 기본값으로 채움).
- 1순위: `GM.getValue`/`GM.setValue` (전역). 실패·미설치 시 `localStorage` 폴백(이 사이트에만 적용) — 폴백 시 토스트로 명시.
- 헤더 변경: `@grant GM.getValue`, `@grant GM.setValue`, `@inject-into content`. 프로젝트 규칙상 `@grant` 예외 두 번째 사례 → `AGENTS.local.md` §4에 기록.

### 스키마
```json
{
  "items": { "translate": true, "translateSide": true, "mobile": true, "dark": true, "narrow": true },
  "icon": { "show": true, "side": "left", "hideSec": 6 },
  "narrowPx": 720,
  "mobile": { "preset": "iphone-pro", "custom": null }
}
```
- `icon.hideSec = 0` → 자동 숨김 없음.
- `mobile.custom = { "w": 402, "h": 874 }` 또는 `null`.
- `mobile.preset = "custom"`이면 `custom` 크기 사용(없으면 402×874).

## UI
- 진입: 메뉴 맨 아래 구분선 + `설정` 행 → 중앙 카드 오버레이.
- 카드: 520px(최대 94vw), 최대 86vh, `rgba(28,28,30,0.97)` + blur, 14px 라운드. selection-popbar 설정 패널과 같은 시각 언어(섹션 제목 11px 대문자, 행 라벨+힌트, 우측 컨트롤, 하단 상태+버튼).
- 섹션: `메뉴 항목` / `진입 아이콘` / `읽기 폭` / `모바일 창`.
- 푸터: 상태 텍스트 · `기본값` · `저장`(primary) · `닫기`.
- 닫기: ✕·`닫기`·배경 클릭·ESC. 저장하지 않고 닫으면 변경 폐기.
- 접근성: 체크박스 18px, 컨트롤 높이 28px 이상, 본문 대비 유지.

### 진입 아이콘 OFF의 동작
- 아이콘을 아예 없애면 메뉴에 접근할 수 없고, 우클릭 즉시 메뉴를 띄우면 네이티브 OS 메뉴에 가려진다(v0.1.8에서 확인된 문제).
- 따라서 **OFF = ⌥(Option)+우클릭 시에만 아이콘 표시**로 정의한다. 설정 힌트에 명시.

### 아이콘 위치 오른쪽
- 네이티브 메뉴가 커서 오른쪽으로 열리므로 겹칠 수 있음 → 힌트에 명시. 기본값은 왼쪽.

## 구현
- 수정: `src/global-context-menu.user.js` v0.1.27 → v0.1.28 (패치).
- `ITEMS` 필터: `visibleItems()`가 cfg로 항목을 거르고 앞/뒤/중복 구분선을 정리.
- `ensureNarrow()`: 스타일을 매번 갱신해 `cfg.narrowPx` 반영.
- `showIcon()`: `cfg.icon.show`/`side`/`hideSec` 사용, OFF면 `ev.altKey`일 때만.
- `openSettings()` / `renderSettings()` / `saveSettings()` / `closeSettings()` 신규.
- 모바일 레이어: 열 때 `cfg.mobile.preset` 적용, 드래그 종료 시 `custom` 저장, 프리셋 변경 시 `preset` 저장.
- 로그: `[GCTX]` prefix 유지 — `cfg loaded`, `settings open/save` 1줄.

## 목업
- **생략** — 프로토타입 모드(`AGENTS.local.md` §1·§6, 빌드 없음)이고, 기존 `selection-popbar` 설정 패널의 검증된 패턴을 그대로 재사용한다. UI 변경 범위가 단일 카드 1개라 HTML 목업 없이 PLAN의 레이아웃 명세를 구현 계약으로 삼는다. (mockup.md §10 예외 사유 기록)

## 리스크·롤백
- 리스크: `GM` 미지원 환경에서 설정이 사이트별로 갈라짐 → 폴백 토스트로 표면화.
- 리스크: 아이콘 OFF + ⌥ 미인지 → 설정 힌트·문서에 명시, 기본값 ON 유지.
- 리스크: 메뉴 항목을 모두 끄면 `설정`만 남음 → 의도된 동작.
- 롤백: 단일 파일 revert. 설정 키는 남아도 무해(구버전은 읽지 않음).

## 완료 기준
- [x] `node --check src/global-context-menu.user.js`
- [x] 하네스 30/30: 패널 열기/닫기(ESC·배경), 항목 토글 → 메뉴 반영, 아이콘 OFF → ⌥ 우클릭만 반응, 위치/숨김 값 반영, 읽기 폭 변경 → `body` max-width, 프리셋·커스텀 저장 → 재로드 후 유지, 기본값 리셋, GM 저장/재로드.
- [x] Safari 실기: 사용자 확인 "잘 동작해" — 2026-11-14.
- [x] 문서: `docs/global-context-menu.md`(설정값·기능·이력), `AGENTS.local.md` §3·§4.

## 지원 언어
- 스크립트 UI는 기존과 동일하게 한국어 단일(프로젝트 관례). i18n 리소스 없음.