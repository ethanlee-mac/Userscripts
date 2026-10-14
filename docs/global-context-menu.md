# global-context-menu
> 스크립트: `src/global-context-menu.user.js` (v0.1.16) | PLAN: `docs/plans/PLAN_v0.1.16_global-context-menu.md`

## 개요
전역 우클릭 커스텀 메뉴 (확장형). 상시 UI 없음. IIFE, `@match *://*/*`, `@run-at document-idle`, `@grant none`, 모던 JS. 네이티브 메뉴는 막지 않고 우리 메뉴만 커서 위쪽에 겹쳐 표시.

## 설정값
- 없음. 새 기능은 `ITEMS` 레지스트리에 한 블록 (`{ id, label(), enabled(), run() }`).

## 기능
1. **진입** — 우클릭 시 네이티브 메뉴 위쪽에 32px `한` 아이콘만 표시 (네이티브 메뉴는 그대로). 아이콘 클릭 시 전체 메뉴로 확장. 좌클릭·스크롤·리사이즈·ESC·6초에 숨김.
2. **항목** — `한국어로 번역` (툴팁 없음) · `한국어로 번역 (같이 보기)` (호버 원문 툴팁). 둘 다 토글 복원. 구글 새탭 삭제 (웹 번역 리전 차단 실측).
3. **상태바** — 번역 중 하단에 `번역 중… n/13` 지속 표시, 완료 후 `번역됨 · [원문 보기]` (클릭 시 복원).
4. **수집** — TreeWalker 텍스트 노드, 노드 단위 한국어 제외. 페이지 단위 판정 없음 (혼합 페이지 오차단 교훈).
5. **동적 대응** — 번역 ON 중 MutationObserver 800ms 디바운스 이어받음.
6. **원문 툴팁** — 같이 보기 모드에서만. 단일 텍스트 자식 부모에 네이티브 `title` (기존 title 보존, 복원 시 제거).

## 적용 범위
- 전역. 기존 스크립트와 ID 충돌 없음(`gctx-` prefix, `__gctxLoaded` 가드).

## 제약
- 번역 텍스트는 MS 서버로 전송. CSP 엄격 사이트는 인페이지 fetch 불가 → 새탭 폴백.

## 진단
- 콘솔 `[GCTX]` prefix 로그 (버전 병기).

## 검증
- `node --check src/global-context-menu.user.js`
- 수동: 우클릭→아이콘→메뉴 2항목·번역→복원·차단 토스트·숨김 4종

## 이력
- v0.1.0~v0.1.6 PLAN은 기록 보관 (파일 미존재, 선택 칩 방향으로 축소 후 selection-popbar로 흡수).
- v0.1.7: 원점(전역 우클릭 메뉴)으로 부활. `page-translator` v0.1.3 계보 흡수 (우클릭 메뉴·CSP 폴백·v0.1.3 폴리시 포함). `custom-context-menu` 키는 사용 전 폐기.
- selection-popbar(선택 바)와 역할 분리 후 병존.
