# PLAN v0.1.1 media-extractor

## 목표
우클릭 시 🪄가 뜨지 않던 버그 수정 (v0.1.0 회귀).

## 원인
`@run-at document-start` 시점에 `documentElement`가 아직 없어 `ensureDom()`에서 예외 → 그 뒤의 `bind()`가 실행되지 않아 `contextmenu` 리스너 자체가 등록 안 됨.

## 수정
1. 초기화 순서 변경: `bind()`를 먼저 실행, DOM 생성은 그 다음.
2. `injectCss`·`ensureDom`에 `documentElement` null 가드 (`ensureDom`은 성공 여부 반환).
3. `showWiz`·`openPanel`·`mousedown` 핸들러에 null 가드.
4. `DOMContentLoaded`에서 `ensureDom()` 재시도.

## 검증
- `node --check` 통과.
- 수동: 페이지 우클릭→🪄 표시→패널→복사→호버 미리보기, 네이티브 메뉴 유지 확인.

## 버전
- v0.1.0 → v0.1.1 (패치).
