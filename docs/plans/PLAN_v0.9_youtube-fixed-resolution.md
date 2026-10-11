# PLAN_v0.9_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.8_youtube-fixed-resolution.md` | 스크립트: v2.4.1 → v2.5.0

## 1. 목표 (1줄)
PIP 무반응 해결 (콘솔 `CaptionMirror` 예외가 단서).

## 2. 원인
- 프록시 `appendChild`에서 페이지 후크 예외 → 예외가 `tryCompositePip` 밖으로 새서 네이티브 폴백까지 스킵.
- Safari canvas-PiP 3제약: 완전숨김 디코딩 중단 / 캡처 전 선그리기 필요 / canvas 스트림은 canplay 미발생.

## 3. 변경
- append를 documentElement → body → player 순 폴백 + 실패 시 false 반환.
- 캡처 전 `paintFrame` 선그리기, 프록시는 우하단 12x7 렌더 유지.
- Safari는 재생 후 supports 폴링 진입 (기존 canplay 대기는 타 브라우저용 유지).
- 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): 버튼 클릭 → 시스템 PiP 또는 `PIP 실패`. 실패 시 콘솔 첫 에러줄 보고.
