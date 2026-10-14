# PLAN v0.1.1 — page-translator

## 목표
- 한국어 사이트 불필요 번역 방지: 페이지 단위 한국어 판정 후 버튼 비활성.

## 변경
- 수정: `src/page-translator.user.js` v0.1.0 → v0.1.1 (`pageIsKorean()` 추가, `setBtn`/`toggle` 가드, `:disabled` 스타일).
- 갱신: `docs/page-translator.md` (living doc).

## 설계
- `<html lang>`이 `ko`로 시작하면 즉시 한국어 판정. 없으면 `body.innerText` 앞 3000자에서 한자 비율 30% 초과 시 한국어. 50자 미만이면 판정 보류(false).
- 노드 단위 `koreanHeavy` (50%)는 유지, 페이지 단위는 30%로 먼저 차단.

## 검증
- [x] `node --check src/page-translator.user.js`
- [x] 판정 로직 단위 확인 (ko=true, en=false, mix=false)
- [ ] 수동: 한국어 사이트→`이미 한국어` 비활성 / 영문 사이트→정상 번역 (툴바 팝업 1회 후)
