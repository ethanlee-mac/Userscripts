# PLAN_v0.12_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.11_youtube-fixed-resolution.md` | 스크립트: v2.7.0 → v2.7.1

## 1. 목표 (1줄)
자막 미발동 원인 특정용 자가진단 로그 + 응답 기준 폴백.

## 2. 변경
- `enforceSubtitles`: 영상당 1회 판단 스냅샷(`lang`·`koCapable`·`subsOn`) + 액션마다 `[YTSub]` info 로그.
- 시작 시 버전 로그 (`expect v2.7.1` — 버전 lag 판별용).
- `hasKoCapableTrack`: 응답 목록도 함께 확인. 목표 없을 때 응답에서 구성 (`responseKoTarget`).
- 기존 기능 변경 없음.

## 3. 검증
- `node --check` 통과.
- 수동 (Safari): 콘솔 필터 `YTSub` → 로그 2~3줄 복사.
