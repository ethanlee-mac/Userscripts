# PLAN v0.1.17 — selection-popbar

## 목표
- `Duck` → `검색` 개명. URL 드래그 시 바에 `이동` 버튼 추가.

## 변경
- `src/selection-popbar.user.js` v0.1.16 → v0.1.17 (패치만 증가).
- 신규 `normUrl()`: `http(s)://`·`www.` 시작 + 공백 없음 + 앞뒤 문장부호 제거. `www.`는 `https://` 부여. 스킴 없는 베어 도메인은 제외 (오탐 방지).
- `showBar()`: 일반 복사·검색·>> / URL 복사·이동·검색·>>. 이동은 진짜 링크 새탭.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] URL 하네스 10건 (스킴·www·끝점 제거·괄호·오탐 제외)
- [ ] 수동: URL 드래그→이동 표시·새탭 열림, 일반 텍스트→이동 없음
