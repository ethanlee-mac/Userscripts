# PLAN_v0.2_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.1_youtube-fixed-resolution.md` | 스크립트: v2.0.0 → v2.0.1

## 1. 목표 (1줄)
`PIP 자막` 버튼이 브라우저 밖 시스템 PiP를 확실히 띄우도록 수정.

## 2. 변경
- 프록시 비디오 `display:none` → 화면 밖 2px 배치 (Safari presentation mode 거부 회피).
- PiP 요청을 클릭 제스처 안에서 동기 호출 (`play().then` 대기 제거, 미준비 시 `canplay` 1회 재시도).
- canvas 오염(taint) 1회 판정 → 오염 시 네이티브 시스템 PIP로 자동 폴백.
- `tryCompositePip` / `tryNativePip` / `compositeFailed`로 분리. 그 외 기능(해상도·자막) 변경 없음.

## 3. 검증
- `node --check` 통과.
- 수동 (Safari): 버튼 클릭 → 브라우저 밖 PiP 창 확인. 자막 포함이면 합성 성공, 자막 없으면 네이티브 폴백 — 결과 보고 후 추가 대응.
