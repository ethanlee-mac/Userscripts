# PLAN v0.1.13 — global-context-menu

## 목표
- NHK 실패 (`近畿` 빈 번역 → 전체 중단) 수정: 빈 항목 원문 유지 후 계속. 하단 상태바 (번역 중 지속 → 완료 후 원문 보기). trace 제거.

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.12-trace → v0.1.13.
- `edgeOne`: 빈 `translations[0].text`를 fatal 대신 원문 유지+`skipped` 집계. 길이 불일치도 fatal 유지 (구조 이상).
- 신규: `#gctx-status` 하단바 (`statusProgress`·`statusDone`·`statusHide`, 수집/UI 제외·포커스 차단 포함).
- 실패 분기 분리: fetch 실패(CSP/네트워크)→구글 새탭 토스트, 그 외→된 부분 유지+`일부만 번역됨`.
- 삭제: trace 로그·`who()` 일체.
- 갱신: `docs/global-context-menu.md` (living doc).

## 설계
- 실측: Edge는 `近畿`에 200+`text:""` 반환 (도쿄·오사카 정상). 13그룹 중 해당 그룹만 영향 → 스킵이 정답.
- 상태바 버튼은 `on && !busy`일 때만 복원 동작.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [x] trace 잔재 0건
- [x] 빈 항목 폴백 단위 확인 (近畿 유지·도쿄 번역·skipped=1)
- [ ] 수동: NHK 전체 번역 완주·상태바 진행/복원 (툴바 팝업 1회 후)
