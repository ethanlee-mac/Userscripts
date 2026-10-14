# PLAN v0.1.8 — global-context-menu

## 목표
- 우클릭 2단계(포커스+실행) 어색함 해소: 우클릭 시 전체 메뉴 대신 32px `한` 진입 아이콘만 표시, 클릭 시 메뉴 확장.

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.7 → v0.1.8 (`showIcon`·`hideIcon`·`hideAll` 추가, 진입점 `showMenu`→`showIcon`).
- 갱신: `docs/global-context-menu.md` (living doc).

## 설계
- 아이콘은 커서 위쪽 중앙 (`x-16`, `y-42`), 공간 없으면 아래. 네이티브 메뉴 무간섭 유지.
- 아이콘 글리프는 텍스트 `한` (에셋 없음·CSP 안전). 변경 원하면 해당 1줄만 교체.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 우클릭→아이콘→메뉴→번역→복원 (툴바 팝업 1회 후)
