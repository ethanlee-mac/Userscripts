# PLAN_v0.25_youtube-fixed-resolution.md
> 생성일: 2026-10-11 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent + 사용자 LOG 제보 (동일 영상 lang=en↔ko 진동)
> 이전: `PLAN_v0.24_youtube-fixed-resolution.md` | 스크립트: v2.7.14 → v2.7.15

## 1. 목표 (1줄)
다국어 더빙 영상에서 오디오 언어가 폴링마다 바뀌어 자막 ON/OFF가 진동하는 버그 제거.

## 2. 원인 (로그 실측)
- `Bz2ZbWfyP6w` (`nAT=21` 오디오 트랙): 21:31:21 `lang=en` → `action=ON`, 같은 초 `lang=ko` → `action=OFF` ×2, 21:31:23 또 ON.
- `getAudioTrack`·`defaultAudioTrackIndex`가 폴링 시점마다 다른 더빙 트랙을 반환. 판정이 원시값을 그대로 써서 진동.

## 3. 변경
- `getSmoothLang(raw)`: 미확정(`null/und/mul/zxx`)은 그대로 unknown 경로. 첫 유효값은 즉시 확정(`lang-lock`). 이후 변경은 동일값 연속 3회(≈6초) 때만 반영(`lang-switch`), 그 전엔 기존값 유지 + 최초 1회 `lang-hold stable=X raw=Y` 로그.
- 리셋 지점 4곳 (전부 커버): `noteVideoEdge`·`yt-navigate-finish`·광고 종료·`enforceSubtitles` 내부 vid 변경. 새 영상은 첫 판정 즉시 확정이라 ON 타이밍 지연 없음.
- ON/OFF 분기는 확정값만 사용. `vid=… lang=` 진단 줄도 확정값 표시.
- 기존 기능 변경 없음. ES5-style 유지.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): 더빙 다중트랙 영상에서 `lang-hold` 후 ON/OFF 1회로 수렴, `action=ON`↔`action=OFF` 교번 미발생. 일반 영상 ON 타이밍 기존과 동일.
