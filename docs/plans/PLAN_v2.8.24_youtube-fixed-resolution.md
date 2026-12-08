# PLAN v2.8.24 — youtube-fixed-resolution

## 목표
- 사용자 실기 피드백: 영상 설명 자동 번역이 첫 문단 뒤에서 멈춘다.
- 원인을 고치고, 설명 펼침·DOM 재렌더로 새로 생긴 문단까지 계속 번역되게 한다.
- 사용자 결정(2026-12-08): YouTube 광고는 uBlock Origin으로 처리하고, 스크립트의 광고 기능은 **기본 OFF**로 두되 코드는 유지한다.

## 원인
- `metaApply()`의 `meta.tries`가 **영상당 수명 카운터**였다. 번역 세션마다 `meta.tries++` 하고 성공해도 리셋하지 않았다.
- 4회 누적 뒤 `if (meta.tries >= 4) return`이 설명 펼침·재렌더로 생긴 새 노드 번역까지 영구 차단했다.
- 실측 로그: `meta translate nodes=34 try=1` → `meta done applied=32 map=15` → `nodes=2 try=2` … `try=4` → 이후 새 문단 무응답.

## 변경
- `@version 2.8.24`, 로드 로그 `script loaded (v2.8.24)`.
- `meta.tries`는 **연속 네트워크 실패**만 센다. 번역 세션이 성공하면 0으로 리셋한다. 4연속 실패 시 60초 대기 후 재시도.
- `meta.att`(문장별 시도 수) 추가. MT가 원문을 그대로 돌려준 문장만 3회에서 포기하고 `__ytkoDone` 처리한다. 새 문단·다른 문장은 계속 번역.
- `metaSoon(ms)` 추가: busy·600ms 디바운스·Observer 재호출을 한 경로로 통합(중복 타이머 방지). 번역 완료 300ms 뒤 새로 렌더된 노드를 회수한다.
- 설정에서 번역을 껐다 켜면 `meta.att`도 초기화해 포기했던 문장을 다시 시도한다.
- 영상 전환·`metaReset()`에서 `meta.att` 초기화.

## 광고 기능 기본 OFF
- `blockYtAds` 기본값을 `true` → `false`로 바꾼다. 광고 코드(`adTick`·`adClickVisible`·숨김 CSS)는 삭제하지 않는다.
- 패널 라벨·설명에 기본 OFF와 uBlock Origin 사용을 명시한다.
- 기존 저장 설정(`ytTweaks.cfg.v1`)이 있으면 저장값이 우선이므로 자동으로 꺼지지 않는다 — 사용자가 패널에서 한 번 꺼야 한다. 새 설치·사이트 데이터 초기화 시에는 OFF로 시작한다.

## 검증
- `node --check src/youtube-fixed-resolution.user.js` 통과.
- **Safari 실기 미확인** (사용자 확인 필요):
  - 설명 펼침 후 모든 문단이 한국어로 번역되고, 콘솔에 새 문단마다 `[YTKO] meta translate nodes=N try=1`이 다시 찍힌다.
  - MT가 원문을 돌려준 문장(URL·타임스탬프)은 3회 뒤 원문으로 남고, 같은 세션에서 다른 문단 번역은 계속된다.
  - `원문 보기` 복원 후 재활성화 시 다시 번역된다.
  - `⚙ → YouTube 광고`가 새 설치에서 꺼진 상태로 보이고, 켜면 기존 광고 스킵·음소거·고배속이 동작한다.
