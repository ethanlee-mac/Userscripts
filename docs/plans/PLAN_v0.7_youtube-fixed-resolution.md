# PLAN_v0.7_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.6_youtube-fixed-resolution.md` | 스크립트: v2.3.0 → v2.4.0

## 1. 목표 (1줄)
자막 3규칙(알고리즘 우선) 확정 + PIP 무반응 원인 식별용 상태 표시.

## 2. 변경
- 자막: 음성불명→OFF / 한국어→OFF / 외국어+수동한국어→ON·그외OFF를 2초마다 강제. 1회성 OFF·수동 존중 로직 삭제.
- PIP: 실패 잔재 stuck 시 다음 클릭에서 정리 후 재진입. 클릭 후 미진입 시 버튼에 `PIP 실패` 표시.
- 기존 기능(해상도·영화관) 변경 없음.

## 3. 검증
- `node --check` 통과.
- 수동 (Safari): 제보 영상 OFF 유지 + 버튼 클릭 후 `PIP…`→`PIP 실패` 여부 보고.
