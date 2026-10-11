# PLAN_v0.4_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.3_youtube-fixed-resolution.md` | 스크립트: v2.1.0 → v2.2.0

## 1. 목표 (1줄)
한국어 음성인데 자막이 자동 ON되는 오작동 수정 + 자동생성 자막은 자동 ON 금지.

## 2. 원인
- 제보 영상(`e1Pgh8rlr80`): 오디오 트랙에 언어 정보 없음 + 자막은 영어 ASR 1개뿐.
- 방법3(ASR 언어로 음성 추정)이 음성을 `en`으로 오판 → 자막 자동 ON.

## 3. 변경
- `turnSubtitles(true)`: 켜려는 트랙이 ASR이면 조기 return (수동 토글은 영향 없음).
- `getAsrLangSet` / `isAsrTrack` 추가 (kind·vssId `a.`·ASR 목록 3중 판정).
- `normLang` 추가 — `ko-KR` 같은 지역 변형 정규화 (방법2·3·한국어 판정에 적용).
- 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): 제보 영상에서 자막 자동 OFF 유지 확인 + 외국어+수동자막 영상에서 자동 ON 유지 확인.
