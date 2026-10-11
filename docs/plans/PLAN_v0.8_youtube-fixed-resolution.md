# PLAN_v0.8_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.7_youtube-fixed-resolution.md` | 스크립트: v2.4.0 → v2.4.1

## 1. 목표 (1줄)
PIP 버튼 클릭 불가 해결 (하단 진행바 영역과 겹침).

## 2. 변경
- 버튼 위치: 우하단(`bottom:48px`) → 우상단(`top:12px`). 기존 기능 변경 없음.

## 3. 검증
- `node --check` 통과.
- 수동 (Safari): 버튼 클릭 가능 + 클릭 후 시스템 PiP 또는 `PIP 실패` 표시 확인.
