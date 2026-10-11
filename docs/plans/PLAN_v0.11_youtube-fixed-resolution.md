# PLAN_v0.11_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.10_youtube-fixed-resolution.md` | 스크립트: v2.6.0 → v2.7.0

## 1. 목표 (1줄)
한국어 자막 있으면 자동생성이라도 표시 (수동 한국어 적은 현실 반영).

## 2. 원인
- 방법3(ASR 언어로 음성 추정)이 ko ASR만 있는 외국어 영상을 한국어로 오판 → OFF.
- 방법2가 `audioTrackId` 형태(`en-US.4`)를 못 읽음.

## 3. 변경
- 방법3 삭제. 방법2에 `audioTrackId` 파싱 추가.
- 외국어 + 한국어 트랙(수동·ASR 불문) → ON은 기존 유지, 이제 정상 발동.
- 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과, `normLang` 3종 파싱 확인.
- 수동 (Safari): GameRig 영상에서 한국어 자막 자동 ON 확인.
