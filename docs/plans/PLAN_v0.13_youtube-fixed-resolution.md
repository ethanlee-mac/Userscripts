# PLAN_v0.13_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.12_youtube-fixed-resolution.md` | 스크립트: v2.7.1 → v2.7.2

## 1. 목표 (1줄)
`und`(미확정) 언어 누수 차단 (`vKwpX7o3aDQ` 로그에서 발견).

## 2. 원인
- `lang=und`가 외국어로 분류되어 규칙2로 진입. 나중에 `en`으로 정정되긴 하나 그 사이 오판 가능.
- `und`·`mul`·`zxx`는 판단 불가로 취급해야 정확.

## 3. 변경
- 규칙1 조건에 `und`·`mul`·`zxx` 추가. 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): 로그 `lang=und` 시 OFF 유지 확인.
