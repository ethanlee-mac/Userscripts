# PLAN_v0.16_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.15_youtube-fixed-resolution.md` | 스크립트: v2.7.5 → v2.7.6

## 1. 목표 (1줄)
PIP 간헐적 실패에 자동 재시도 1회 (수동 재클릭 불필요).

## 2. 원인
- 화질 전환 타이밍 등 일시적 거부 시 첫 진입 실패 → 기존엔 `PIP 실패` 후 수동 재클릭 필요.
- 실패 잔재(`active` stale)가 토글 OFF 분기로 빠져 재진입을 막던 구조도 함께 정리.

## 3. 변경
- 진입/토글 분리 (`tryEnterPip` + 잔재 정리). 상태 확인 시 1회 자동 재시도.
- 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): PIP 버튼 클릭 → 실패 시 자동 재시도 후 진입 확인.
