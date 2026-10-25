# PLAN v0.42 youtube-fixed-resolution

> **v2.8.5 / PLAN v0.43에서 완성·정정됨.** 이 문서의 "flex `min-height:0` 누락"은 실제 원인이 아니었고(로컬 재현 결과 `flex:1`+`overflow-y:auto`도 동일), 캐시 카드 내부는 평문 그대로여서 패널과 달랐다. 실제 수정은 `PLAN_v0.43_youtube-fixed-resolution.md`.

## 목표
1. **다른 영상의 캐시가 표시되는 문제** 제거 — v2.8.0 이후 남아 있던 비동기 경합.
2. 캐시 카드 내부 스타일을 유튜브 `AI 요약` 패널 기준으로 다시 맞춘다(v0.41 재작업 포함).

## 증상 (2026-10-25 실기)
- SPOTIME 영상을 보는데 **다른 영상(아이폰 듀오)의 요약**이 `✦` 캐시 카드로 떴다.
- 캐시 카드 내부(본문 크기·색·여백)가 패널과 달라 읽기 어렵다.

## 원인
### 1) 잘못된 영상 캐시
`yt-navigate-finish`가 `sum` 상태만 리셋하고 **진행 중인 타이머는 정리하지 않았다.**
- `sumWatchAnswer`의 폴링은 지역 변수 `timer`만 갖고, 영상이 바뀌어도 계속 돌았다.
- YouTube SPA는 youchat 패널 DOM을 재사용하므로 이전 패널이 `isConnected` 상태로 남는다.
- 그 폴링이 안정 판정(3회 동일)에 도달하면 `sumCacheSet(sum.vid, sum.text)`를 호출하는데,
  그 시점의 `sum.vid`는 **새 영상 ID**다. → 이전 답변이 새 영상 키로 저장된다.
- `sumClickChip`의 `setTimeout(tick, 300)` 루프도 같은 구멍을 갖고 있었다.

### 2) 스타일
v0.41에서 테마 변수 기반으로 바꿨으나, 캐시 카드는 유튜브 CSS 계층 밖의 별도 DOM이라
패널과 같은 표면·타이포가 되려면 값이 명시되어야 했다. 또 저장된 카드 사각형이 창 아래로
넘칠 때 `top + h` 보정이 없어 푸터가 잘릴 수 있었다(v0.41에서 수정).

## 수정
### 캐시 오염 차단
- `sum.run`(실행 토큰) + `sum.answerTimer` 추가. `sumStopTimers()`가 토큰을 올리고 두 타이머를 정리한다.
- `sumWatchAnswer(p, run)` — 매 틱마다 `run !== sum.run`, `sum.vid !== vid`, `currentVideoId() !== vid`,
  `p.isConnected`를 모두 확인. 하나라도 어긋나면 즉시 중단·타이머 해제.
- `sumClickChip(p, run)` — 300ms 루프에도 동일한 가드.
- `sumPollPanel()` — 실행 토큰·영상 ID를 지역 변수로 캡처해 검사.
- `sumStart()` — 시작 시 `sumStopTimers()` 후 새 `run` 캡처.
- `sumCacheSet(vid, text)` — `vid !== currentVideoId()`면 저장하지 않고 `summary cache skip` 로그.
- `sumButtonClick()` — 클릭 시점에 `sum.vid !== currentVideoId()`면 상태를 버리고 다시 시작(마지막 방어).
- `yt-navigate-finish` — `sumStopTimers()` 호출 + `sum.cands`·`sum.candIdx`까지 초기화.

### 캐시 스키마
- `ytTweaks.sumCache.v2` → **`ytTweaks.sumCache.v3`**, 스키마 `v:3`.
- 구 v2 키는 시작 시 1회 `removeItem`(`sumCachePurgeOld`). 이미 오염된 항목을 물려받지 않는다.

### 카드 스타일
- 열 때 `document.documentElement[dark]`로 테마를 판정해 표면색을 **명시**한다.
  - 다크: 배경 `#0f0f0f`, 글자 `#f1f1f1`, 보조 `#aaaaaa`, 구분선 `rgba(255,255,255,0.12)`
  - 라이트: 배경 `#ffffff`, 글자 `#0f0f0f`, 보조 `#606060`, 구분선 `rgba(0,0,0,0.12)`
- 타이포: 헤더 16px/500, **본문 14px/20px · letter-spacing 0.2px**, Roboto 우선.
- 푸터: 18px 라운드 36px 버튼. `원본 패널 열기` tonal, `복사` 채움(다크=흰 배경/검정 글자).
- `sumClamp()`: 창 아래로 넘치면 높이를 줄이고, 그래도 넘치면 `top`을 위로 당긴다(최소 220px).

## 검증
- [x] `node --check src/youtube-fixed-resolution.user.js`
- [ ] 수동(사용자): ① 콘솔 `script loaded (v2.8.4)` 확인 ② 여러 영상을 넘나들며 `✦`를 눌러 **다른 영상 요약이 뜨지 않음** ③ 캐시 카드 본문이 패널과 같은 크기·색 ④ 창을 줄여도 푸터가 잘리지 않음

## 버전
- v2.8.3 → **v2.8.4** (패치). v0.41의 스타일 작업을 이 버전에서 재작업·흡수한다.
