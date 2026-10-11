# PLAN_v0.18_youtube-fixed-resolution.md
> 생성일: 2026-10-10 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent + 사용자 제보(로그)
> 이전: `PLAN_v0.17_youtube-fixed-resolution.md` | 스크립트: v2.7.7 → v2.7.8

## 1. 목표 (1줄)
제보 영상(`MuYbA5n0pOw`)에서 한국어(자동 생성) 대신 영문 자막이 켜지는 문제 해결.

## 2. 원인 (로그 + 실측)
- 로그 순서: ko ASR로 ON → `und`로 OFF(`unknown-audio`) → en-US로 ON. 켠 자막을 끄고 영어로 재ON하는 진동.
- 실측(`ytInitialPlayerResponse`): 오디오 `en-US.4`(영어), 자막에 ko ASR(`a.ko`)·수동 en-US(번역 가능)·ko 번역 지원 전부 존재. `audioTracks` 항목엔 `languageCode`가 없고 `audioTrackId`만 있어 방법2는 정상(`en`)인데, 방법1(`getAudioTrack` 구형 탐색)이 `und`를 그대로 반환해 깜빡임 발생.
- 번역 `setOption`에 정식 규격外 `languageName` 첨부.

## 3. 변경
- 방법1 구형 탐색·직접 필드에서 `und/mul/zxx` 스킵 → 방법2(`audioTrackId`)로 폴백.
- `unknown-audio` 분기: 이번 윈도우에 스크립트가 켠 상태(`on-ko`)면 OFF 금지(`KEEP`), 로그 남김.
- 자동번역 호출을 최소형 `{languageCode, translationLanguage: {languageCode: 'ko'}}`로.
- 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과 + 가드·KEEP 분기 발췌 테스트 OK.
- 수동 (Safari): 제보 URL에서 한국어 자막 ON 유지 + `[YTSub]`에 `unknown-audio-after-on` KEEP (또는 und 미발생) 확인.
