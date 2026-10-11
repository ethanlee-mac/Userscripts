# PLAN_v0.6_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.5_youtube-fixed-resolution.md` | 스크립트: v2.2.1 → v2.3.0

## 1. 목표 (1줄)
이미 켜져 있는 ASR 자막도 끄기 (v2.2.0은 자동 ON만 차단).

## 2. 배경
- v2.2.0은 `turnSubtitles(true)`의 ASR 조기 return만 처리 → 구버전이 켰거나 유튜브 자체가 켠 ASR은 그대로 방치.
- 오디오 언어 정보 없는 영상(제보 영상)은 방법3 추론에 의존하므로, 켜진 ASR 정리가 필수.

## 3. 변경
- `enforceSubtitles`: 자막 ON + 전 트랙 ASR이면 영상당 1회 `turnSubtitles(false)`. 이후 수동 ON은 유지.
- `isAllAsrTracklist` 추가. 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): 팝업 1회 → 새로고침 → 제보 영상에서 자막 OFF 확인, 수동 CC 토글 유지 확인.
