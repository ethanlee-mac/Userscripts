# PLAN v0.52 youtube-fixed-resolution

## 목표
- 유튜브 Gemini("이 동영상에 대해 물어보세요") 패널 개편 후 동작하지 않는 **AI 요약(`✦`)** 을 복구한다.
- 새 패널에서도 칩 클릭 → 답변 수집 → 카드 표시가 이뤄지게 한다.
- 버전: v2.8.15 → **v2.8.16** (패치).

## 배경
- 사용자 실기 로그(2026-11-20, v2.8.15):
  ```
  [YTKO] summary candidates=5
  [YTKO] summary entry try#1 button.ytSpecButtonShapeNextHost vis=0
  [YTKO] summary panel expanded
  (이후 summary chip click 없음)
  ```
  패널은 `EXPANDED` 되었고 화면에 칩("동영상을 요약해 줘"·"관련 콘텐츠를 추천해 줘")이 보이는데도 칩 클릭 로그가 없다.
- 원인: v2.8.15까지 칩을 `button.ytwYouChatChipsDataChip` / `[class*="YouChatChips"] button` 클래스로만 찾았다. 유튜브가 패널 내부를 새 디자인 시스템(`ytSpecButtonShapeNextHost` 등)으로 교체하면서 클래스가 사라져 후보가 0개가 됐다.
- 부수 위험: 개편판 하단에 `AI도 실수를 할 수 있으니 다시 한번 확인하세요. 자세히 알아보기`·`Gemini에게 물어보기`·`질문하기...` 문구가 추가되어, 라인 델타 폴백이 이들을 답변으로 섞을 수 있다.

## 설계
- **`sumChipList()` / `sumChips()` (v2.8.16)**: 클래스 대신 패널 안의 **보이는 짧은 `<button>`**(≤60자)을 모은다. UI 라벨(닫기·복사·자세히 알아보기·보내기 등)은 제외하고, 실제 `<button>`을 커스텀 엘리먼트 호스트보다 먼저 담아 클릭이 확실한 쪽을 고른다.
- **문구 폴백 `sumFindByText()`**: 1.2초가 지나도 칩 후보가 없으면 패널 안에서 `/요약|summar/` 문구를 가진 가장 작은 요소를 찾아 클릭 가능한 조상(내부 `<button>` 우선)으로 올라간다. 태그·클래스가 전부 바뀌어도 동작한다.
- **비활성 판정 확장**: `disabled`·`data-disabled`·`aria-disabled`를 모두 본다.
- **노이즈 확장 `SUM_NOISE`**: 기존 라벨 + 개편판 고지문·Gemini 버튼·`질문하기...`를 제거하고, 문장부호만 남는 줄은 답변에서 뺀다.
- **진단**: 실패 시 `summary chip timeout btns=<태그.클래스|표시|문구>`(최대 10개), 확정 시 `summary ready ... head=`, 포기 시 `summary giveup ... sample=`을 `[YTKO]`로 남겨 다음 개편 때 바로 원인을 특정한다.

## 검증
- [x] `node --check src/youtube-fixed-resolution.user.js` 통과
- [x] `_workspace/sum-test/logic-test.js` — 소스의 실제 `SUM_NOISE` 정규식으로 개편 패널 문구 10건 판정 **PASS** (고지문·버튼·라벨은 제외, 실제 문장은 유지)
- [x] 실기(Safari): `✦` → 패널 EXPANDED → `summary chip click chips=5 txt=동영상을 요약해 줘` → `summary ready len=697` → 카드 본문 716px 표시, 다음 영상도 `ready len=590`
- [x] 실패 시 `summary chip timeout btns=…` 로그로 새 칩 구조 확인 (이번엔 미발생)

## 롤백
- v2.8.15로 되돌리면 칩 클래스 셀렉터로 복귀한다. 새 패널에서는 동작하지 않으므로 롤백 대상은 아니다.
