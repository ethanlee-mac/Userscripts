# PLAN v0.1.36 — selection-popbar

## 목표
- 선택 텍스트 `읽기` 추가 (시스템 TTS, 짧은 문장용).

## 변경
- 수정: `src/selection-popbar.user.js` v0.1.35 → v0.1.36.
- 바: 복사 다음 `읽기` 버튼 (`speakText(pendingText)`).
- `detectLang` 재사용해 `ko-KR`/`en-US` 설정 + 매칭 음성 선택. 장문(2000자 절단)은 800자 문장 단위 분할 순차 재생 (Safari 장문 끊김 대응).
- 같은 선택 재클릭=중지 (`speaking` + `speakFor` 비교). 새 드래그(`mousedown`)·ESC 시 중지.
- 갱신: `docs/selection-popbar.md` (living doc).

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: 한글/영문 짧은 선택 읽기·음성 확인·재클릭 중지·ESC 중지 (툴바 팝업 1회 후)
