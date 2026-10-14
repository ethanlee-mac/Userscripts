# PLAN v0.1.14 — global-context-menu

## 목표
- 상태바 `번역 중… 2/2` 고착·`done` 누락·로그 뒤섞임 3건 수정.

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.13 → v0.1.14.
- `scanNew`: busy면 재시도 예약(유실 방지), 완료 시 잔여 확인→`statusDone`+`followup done` 로그, 실패 2연속까지만 재시도.
- `translateNodes(nodes, tag)`: `translate[manual|auto]` 구분 로그.
- 최상위 프레임 가드 (`window.top !== self` → 즉시 리턴, iframe 중복 로그·고아 번역 방지).
- busy 중 죽은 `중단` 버튼 숨김 (완료 후 `원문 보기`만 표시).
- 갱신: `docs/global-context-menu.md` (living doc).

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: NHK 완주 후 상태바 `번역됨·원문 보기`, 로그에 `done`/`followup done` (툴바 팝업 1회 후)
