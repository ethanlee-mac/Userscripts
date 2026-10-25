# PLAN v0.1.40 — selection-popbar

## 목표
- `번역…`·`사전` 기능 제거. 실사용에서 쓰지 않고 결과 품질도 만족스럽지 않다는 판단(v0.1.39 실기 확인 후).
- 드롭다운에 남는 항목이 `앱 검색` 하나뿐이므로 `>>` 드롭다운을 없애고 **바에 직접 버튼**으로 승격.

## 배경
- v0.1.39에서 `>>` 드롭다운에 `번역…`·`사전`·`앱 검색` 3항목이 있었다.
- 두 항목을 빼면 1항목짜리 드롭다운이 되어 2클릭 구조만 남는다 → 1클릭 직접 버튼이 맞다.

## 변경
- 수정: `src/selection-popbar.user.js` v0.1.39 → v0.1.40 (1,140줄 → 552줄, −588줄)
- **제거 (번역·사전 전체)**
  - 번역 레이어 `#spop-xlate`(헤더 소스/타겟 셀렉트·본문·푸터·복사·구글 링크) 및 관련 CSS(`.spop-card`·`.spop-x*`), `XLATE_ID`·`XLATE_MAX_BYTES`, `xlateState`
  - MyMemory 배치 번역(`xlateChunks`·`xlateOne`·`splitLong`·`byteLen`·`googleUrl`·`stripHtml`), 언어 목록 `XLATE_LANGS`
  - 사전 체인(`runDict`·`openDict`·`dictTextFromWiki`·`fetchWikiOn`·`dictTextFromDev`·`fetchDev`·`wikiKeysFor`·`showDetected`), 관련 실패 문구
  - `dropItems`·`dictShowable`·`toggleDrop`·`closeDrop`, `DROP_ID`·`spop-drop`/`.spop-row` CSS
- **유지**
  - `detectLang` — 읽기(TTS)의 `ko-KR`/`en-US` 음성 선택에 계속 사용. `XLATE_LANGS`는 UI 전용이라 함께 삭제.
  - 복사 · 검색(Duck) · 읽기 · 환율 · URL 이동 · 새탭 보장 · 배치/닫힘 로직 그대로.
- **앱 검색 승격**: `appShowable(text)`를 통과하면 `buildBar`에서 바에 `앱 검색` 링크 버튼을 직접 추가(1클릭). `appQuery`/`appUrl`은 v0.1.39 그대로.
- 결과 바 순서: `복사` → (URL) `이동` → `검색` → (금액) `환율` → `읽기` → (앱 이름) `앱 검색`.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 제거 대상 잔여 참조 0 — `DROP_ID`·`XLATE*`·`xlateState`·`dropItems`·`toggleDrop`·`closeDrop`·`MyMemory`·`wiktionary`·`dictionaryapi`·`번역`·`사전` grep 결과 없음
- [x] `detectLang` 참조 2곳(정의·`speakText`) 유지 확인
- [ ] 수동: 앱 이름 드래그 → `앱 검색` 1클릭 새탭 / 바에 `>>`·번역·사전이 보이지 않음 / 복사·검색·읽기·환율·URL 이동 정상

## 비고
- 문장 드래그 시 `앱 검색`이 뜨지 않는 게이트는 v0.1.39와 동일(한 줄·60자 이내·URL 아님·문장 종결부호 없음).
- 되살릴 필요가 생기면 `git show v0.1.39` 계열 커밋에서 복원 가능(PLAN v0.1.39에 구현 상세 기록).
