# PLAN_v0.5_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.4_youtube-fixed-resolution.md` | 스크립트: v2.2.0 → v2.2.1

## 1. 목표 (1줄)
PIP 버튼이 거슬리지 않게 다듬기 (기능 진입점이라 유지).

## 2. 변경
- `SHOW_PIP_BUTTON` 설정값 추가 (false면 버튼 제거).
- 유튜브 컨트롤 자동숨김(`ytp-autohide`) 시 버튼도 함께 숨김.
- 평상시 반투명·소형화, 호버 시 불투명. 기존 기능 변경 없음.

## 3. 검증
- `node --check` 통과.
- 수동 (Safari): 마우스 정지 시 버튼 숨김, 움직임 시 표시 확인.
