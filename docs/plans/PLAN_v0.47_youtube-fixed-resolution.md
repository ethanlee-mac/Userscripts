# PLAN v0.47 youtube-fixed-resolution

## 목표
- **자막 위치를 값으로 저장**한다. 유튜브는 자막을 마우스로 끌 수 있지만 위치를 저장하지 않아 새로고침하면 가운데로 돌아간다(사용자 확인: 왼쪽으로 끌었다가 새로고침 후 원위치).
- 세로뿐 아니라 **가로 위치**도 조절한다(사용자가 왼쪽 이동을 원함).
- **종료 화면 추천 그리드 숨김 누락 수정** — `hideEndScreens`가 켜져 있어도 새 UI의 `.ytp-fullscreen-grid`가 남는 문제(사용자 스크린샷).
- **und 오디오 + ASR 언어 추론** — 오디오 트랙 id가 `und`인 영상(`x_gSSQXiT7A`)에서 영어 ASR이 있는데도 `unknown-audio`로 판단해 자막을 꺼 버리는 문제. ASR 언어가 하나면 음성 언어로 추론해 ko 자동번역을 켠다.
- **재생 중 화질 전환으로 인한 "두 번 재생" 수정** — 화질 강제가 재생 중에 걸리면 유튜브가 미디어를 다시 붙이며 **0초로 되감는다**(실측). 재생 시작 전에만 화질을 지정하고, 재생 중에는 `slowGuard`·`bgQuality`의 강등도 보류한다. `slowGuard`는 Safari의 `stalled` 노이즈·중복으로 8초 만에 오탐하던 것도 함께 고친다.
- 기존 방식 유지: 단일 `.user.js`, `@grant none`, ES5-style, 빌드 없음.
- 버전: v2.8.8 → **v2.8.11** (패치).

## 설계
- 설정 키: `captionBottom`(0–45, 아래에서 위로 %), `captionLeft`(-40–40, 가운데 기준 %). **0 = 유튜브 기본값**(규칙 생성 안 함).
- `CFG_LIMITS`에 두 키를 추가한다. `cfgMerge`가 모든 숫자 키에 대해 `CFG_LIMITS[k]`를 읽으므로 빠뜨리면 로드 시 예외가 난다(하네스에서 확인).
- 적용 위치는 데이터 절약 CSS(`#ytko-ds-css`)와 같은 `<style>` — `applyCfg → dsCss()`로 값 변경이 즉시 반영되고, 끄면 규칙이 사라진다.
  - 세로: `.caption-window.ytp-caption-window-bottom{bottom:X%!important;margin-bottom:0!important}`
  - 가로: `.caption-window.ytp-caption-window-bottom{margin-left:X%!important}`
- **가로에 `left`를 덮지 않는 이유**: 유튜브는 매 자막마다 `left`를 (플레이어폭 − 자막폭)/2로 다시 계산한다. `left`를 고정하면 긴 자막이 잘린다. `margin-left`는 그 계산 결과에 상수 오프셋만 더하므로 자막 길이와 무관하게 유지된다.
- **`margin-bottom:0` 고정**으로 컨트롤 표시/숨김(`61px ↔ 0`)에 따른 세로 튐을 없앤다.
- 설정 UI: `⚙ → 자막` 섹션에 숫자 입력 2개(`cfgNumber`). 기존 미니 플레이어 항목과 같은 패턴.
- **종료 화면**: 실제 영상 종료 DOM을 확인한 결과 새 UI는 `.ytp-fullscreen-grid`에 추천 그리드를 그린다(구형 `.html5-endscreen`은 이미 `display:none`). `hideEndScreens` CSS에 `.ytp-fullscreen-grid`·`.ytp-more-videos-button`·`.ytp-endscreen-content`를 추가한다.
- **화질 지정 시점(v2.8.11)**: `enforceQuality`는 `playingNow()`(일시정지 아님 + `currentTime > 0.4`)이면 호출하지 않고 `[YTQual] hold playing`만 남긴다. 지정은 `loadstart`(0/150/500ms)·`loadedmetadata`·`canplay`·`onStateChange`(-1/5)에서 수행한다. 현재 화질 비교는 레벨 id뿐 아니라 높이(`'240p'` ↔ `small`)로도 인정해 매초 재호출을 막는다.
- **slow guard 집계**: `stalled` 무시, 마지막 집계에서 5초 이내 중복 제거, `currentTime < 10` 무시, 자체 화질 변경 후 3초 제외. 강등 적용은 `enforceQuality`가 재생 중이면 보류하므로 일시정지·다음 영상에서 반영된다.

## 검증
- [x] `node --check` 통과
- [x] 하네스: `⚙`에 입력 2개 생성 / 값 변경 → CSS 즉시 반영 / 0으로 되돌리면 규칙 제거 / 새로고침 후 값·규칙 유지 / 콘솔 에러 0
- [x] 실제 유튜브 CSS + 목업 자막 창: `bottom=12%`(413 기준 49.55px), `margin-bottom=0`(autohide 전후 동일), `-8%` 오프셋이 자막 폭 220·500에서 동일(가운데 231px), `position:absolute` 유지
- [x] 실제 영상 종료 재현(`ended-mode`): 표시되는 큰 요소는 `.ytp-fullscreen-grid`뿐 → 규칙 적용 시 `display:none`, 남는 것은 마지막 프레임·그라디언트
- [x] 화질 재시작 재현: 재생 2.9초에 240p 강제 → `emptied` → `loadstart` → `playing`, `currentTime` **2.9 → 0초** 리셋
- [x] 재생 전 지정: `loadstart`(ct=0)에 지정 → 240p로 시작, `playing` 후 `currentTime` 0→6.2초 연속, 재시작 0회 / 재생 중 불일치 → `[YTQual] hold playing`, 화질 API 호출 0회
- [x] slow guard: `stalled` 무시·5초 중복 제거 확인(2초 내 6개 주입 → 강등 없음), 5.5초 간격 3회에서만 `slow guard 144p`, 재생 중 강등 보류(`hold playing cur=small want=144p`)
- [ ] 실기(Safari, 사용자): 값 변경 → 일반/영화관에서 위치 이동, 새로고침 후 유지, 전체화면에서는 OS 자막이라 미적용 확인
- [ ] 실기(Safari, 사용자): 영상 시작 시 "다시 로딩·처음부터 재생"이 사라졌는지, `[YTQual] set … ct=0` 로그가 뜨는지

## 한계
- Safari 네이티브 `<video>` 전체화면에서는 자막을 OS가 그려 CSS가 닿지 않는다(창·영화관 모드 전용).
- 하단 자막 모드(`.ytp-caption-window-bottom`) 전용. 상단 모드에는 적용되지 않는다.
- 유튜브 자체 자막 드래그와는 병용하지 않는다(값이 우선).

## 머지
- PR #20 (`feat/safari-caption-position`) → main **머지 완료** (`df066a2`, 2026-11-08). v2.8.9 자막 위치 · 종료 화면 그리드 · v2.8.10 und ASR 추론 · v2.8.11 재생 중 화질 전환 수정 포함.
- Safari 실기 확인은 사용자에게 요청한 상태(설치 후 영상 시작·자막·종료 화면 확인). 문제가 있으면 후속 패치로 처리.

## 버전
- v2.8.8 → **v2.8.11** (패치).
