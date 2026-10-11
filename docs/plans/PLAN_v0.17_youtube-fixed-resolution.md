# PLAN_v0.17_youtube-fixed-resolution.md
> 생성일: 2026-10-10 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent + 사용자 제보
> 이전: `PLAN_v0.16_youtube-fixed-resolution.md` | 스크립트: v2.7.6 → v2.7.7

## 1. 목표 (1줄)
쇼츠 스크롤 시 한국어 영상에 자막 잔류 해결.

## 2. 원인
- 쇼츠 플레이어에 `.ytp-subtitles-button`·토글 API가 없어 OFF 실패 + ON 판정도 API 의존이라 놓침.

## 3. 변경
- ON 판정에 실제 렌더(`.ytp-caption-segment` 등) 포함.
- OFF 수단 추가: aria 자막 버튼 → 양 모듈 track 초기화 → 500ms 후 `c` 키.
- 영상 교체 감지를 URL+`currentSrc` 병행 (스크롤 URL 지연 대응).
- 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): 쇼츠 한→영→한 스크롤 시 자막 ON/OFF 추적 확인.
