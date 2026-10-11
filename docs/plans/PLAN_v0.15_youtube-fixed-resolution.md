# PLAN_v0.15_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.14_youtube-fixed-resolution.md` | 스크립트: v2.7.4 → v2.7.5

## 1. 목표 (1줄)
광고로 인한 자막 탈동기화(버튼 ON + 무렌더) 해결.

## 2. 원인 (확정)
- 프리롤 광고 중 정책 윈도우 소진 + 광고 컨텍스트에 적용 → 본편 복귀 시 탈동기.
- 로그 확증: `setOption` 무효(`n=0`, 상태 미반영), 버튼 클릭만 유효(`fallback how=btn subsOn=true`).

## 3. 변경
- `isAdPlaying` (ad-showing/ad-interrupting/오버레이) — 광고 중 자막 로직 정지.
- 광고 종료 시 상태 리셋 → 본편에 처음부터 재적용.
- 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): 프리롤 있는 영상에서 광고 스킵 후 자막 자동 ON + 렌더 확인.
