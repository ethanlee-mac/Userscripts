# PLAN_v0.29_youtube-fixed-resolution.md
> 생성일: 2026-10-11 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent + 사용자 재현 (`src=m1-loop-lc:V` 자백)
> 이전: `PLAN_v0.28_youtube-fixed-resolution.md` | 스크립트: v2.7.18 → v2.7.19

## 1. 목표 (1줄)
`V` 키 오독 제거 + 자막→음성 추정 전면 폐기로 한국 영상 오ON 원천 차단.

## 2. 원인 확정 (로그 실측)
- `src=m1-loop-lc:V`: 160자 뒷부분에 `V` 키가 있었고 `V.languageCode=en`. `audkeys`로 전체 키(`id,zO,captionTracks,L,V,xtags,X,D,j,C,captionsInitialState`) 확인.
- `getLanguageInfo()` 반환 = `zO` (진짜 오디오 기술자, `id=und`로 정상 스킵). 즉 진짜 신호는 und가 맞았고 `V`가 덮어쓴 것.
- `caps=[en 수동, en ASR]`: 한국 음성에 en ASR이 붙는 사례 → v2.7.17 ASR-proxy도 오발. 자막은 음성을 함의하지 않음 확정.

## 3. 변경
- `looksAudioTrack()`: `isAutoDubbed`·`audioTrackId` 보유 객체만 오디오 기술자로 인정. 구형 탐색 루프에 적용 (`zO` 통과·`V` 차단).
- 방법1b(ASR-proxy) 삭제. 동작 변경: und 계열은 전면 OFF-safe (수동 켜면 최대 streak 캡까지 싸우다 GIVEUP 후 존중 — 기존 동작 유지).
- 트레이드오프 고지: 오디오 메타가 und인 외국어 영상은 자동 ON 안 됨(행운 ON 제거). 오표기 ON보다 미ON이 안전.
- `audioSrc`·`audkeys` 진단은 유지. ES5-style 유지.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): `icLDWww0kY0` 재진입 → `lang=null`·ON 미발생·`src=` 공란. 한국어 영상 OFF, 메타 정상 외국어 영상 ON 기존 유지.
