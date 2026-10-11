# PLAN_v0.3_youtube-fixed-resolution.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent
> 이전: `PLAN_v0.2_youtube-fixed-resolution.md` | 스크립트: v2.0.1 → v2.1.0

## 1. 목표 (1줄)
일반 영상 진입 시 영화관 모드 자동 적용.

## 2. 변경
- `AUTO_THEATER` 설정값 추가 (기본 true).
- `enforceTheater`: `ytd-watch-flexy[theater]` 미적용 시 `.ytp-size-button` 클릭. Shorts·임베드·전체화면 제외.
- `ensureWideCookie`: `wide=1` 쿠키로 첫 진입부터 유지.
- 2초 폴링 + `yt-navigate-finish`·초기 진입 시 재적용. 기존 기능 변경 없음.

## 3. 검증
- `node --check` 통과.
- 수동 (Safari): 일반 영상 진입 → 영화관 모드 확인, Shorts·전체화면 미적용 확인.
