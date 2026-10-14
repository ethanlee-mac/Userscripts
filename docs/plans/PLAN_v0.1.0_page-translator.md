# PLAN v0.1.0 — page-translator

## 목표
- 전체 페이지 자동감지→한국어 번역 토글 신규 (macked.app 방식의 자립형 구현).

## 변경
- 신규: `src/page-translator.user.js` v0.1.0 (전역, document-idle, grant none).
- 신규: `docs/page-translator.md` (living doc).

## 설계
- 외부 `translate.js` 의존 없이 Edge 배치 API(`POST edge.microsoft.com/translate/translatetext?from=&to=ko`, CORS `*` 실측) 직접 호출. `from=` 빈값이 자동감지 (실측: `from=auto`는 400).
- TreeWalker 수집→40노드/4000자 배치→순차 번역→Map 원문 보관→MutationObserver 800ms 재번역.
- 속성값 번역 제외 (v0.1.0 범위).

## 검증
- [x] `node --check src/page-translator.user.js`
- [ ] 수동: 영문 페이지 번역→원문 복원·동적분 재번역·ESC (툴바 팝업 1회 후)
