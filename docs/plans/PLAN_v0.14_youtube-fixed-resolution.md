# PLAN_v0.14_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.13_youtube-fixed-resolution.md` | 스크립트: v2.7.2 → v2.7.3

## 1. 목표 (1줄)
ON 명령 후에도 자막 미표시 해결 (로그: 2회 ON 시도에도 `subsOn=false` 유지).

## 2. 원인 후보
- `setOption`에 bare `{languageCode}`만 넘기면 ASR 트랙이 무시될 수 있음.
- 버튼 폴백 경로의 성패 불명 (로그 없음).

## 3. 변경
- 직접 선택 시 트랙 전체 객체 전달. 응답 폴백 목표에도 kind·vssId 포함.
- `pick`(모듈·개수·목표) + `fallback`(수단·결과) 로그 추가.
- 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): `pick`·`fallback` 줄 스크린샷.
