# PLAN v0.1.41 — selection-popbar

## 목표
- `읽기`(시스템 TTS) 기능 제거. v0.1.40 실기 확인 후 사용하지 않는다는 판단.

## 변경
- 수정: `src/selection-popbar.user.js` v0.1.40 → v0.1.41 (552줄 → 473줄, −79줄)
- **제거**
  - `speakText`·`stopSpeak`·`pickVoice`, 상태 변수 `speaking`·`speakFor`
  - `detectLang` — TTS 음성 선택(`ko-KR`/`en-US`) 전용이었으므로 함께 삭제. v0.1.40에서 번역·사전을 뺀 뒤 남은 사용처가 이것뿐이었다.
  - `buildBar`의 `읽기` 버튼, `mousedown`·`ESC` 핸들러의 `stopSpeak()` 호출
  - 관련 주석(드롭다운·레이어 언급) 정리
- **유지**: 복사 · 검색(Duck) · 환율 · URL 이동 · 앱 검색 · 새탭 보장(`<a target=_blank rel=noopener>`) · 배치/닫힘
- 결과 바 순서: `복사` → (URL) `이동` → `검색` → (금액) `환율` → (앱 이름) `앱 검색`

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 잔여 참조 0 — `speak`·`TTS`·`읽기`·`detectLang`·`pickVoice` grep 결과 없음
- [x] 수동: 바에 `읽기`가 없음 / 복사·검색·환율·URL 이동·앱 검색 회귀 없음 / ESC·새 드래그 시 바 닫힘 (2026-10-25 실기 확인)

## 비고
- 바 폭이 그만큼 줄어 좁은 창에서 유리해졌다. 남은 버튼은 최대 5개(복사·이동·검색·환율·앱 검색).
- TTS가 필요해지면 `git show` 로 v0.1.40 이전 커밋에서 `speakText` 블록을 복원하면 된다.
