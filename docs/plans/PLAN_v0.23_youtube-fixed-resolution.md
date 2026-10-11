# PLAN_v0.23_youtube-fixed-resolution.md
> 생성일: 2026-10-11 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent 제안 (잡일 묶음)
> 이전: `PLAN_v0.22_youtube-fixed-resolution.md` | 스크립트: v2.7.12 → v2.7.13

## 1. 목표 (1줄)
로그 노이즈 제거 (홈 구간 스킵) + 복사 로그에 시각 추가. 무위험 잡일만.

## 2. 변경
- `hasVideoId()`: `watch?v=`·Shorts·embed·live·youtu.be 단축 URL에서만 true. `enforceSubtitles` 초반에 false면 스킵 → 홈·검색에서 `vid=https://…` 줄이 안 쌓임.
- `bufLog`에 `시:분:초` prefix. 콘솔 출력은 그대로, `LOG` 복사본에만 시각 포함.
- 기존 기능 변경 없음. ES5-style 유지.

## 3. 검증
- `node --check` 통과.
- 수동 (Safari): 홈페이지에서 `vid=` 줄 미출력, 영상 페이지에서 자막·PIP 기존 동작 유지, `LOG` 복사본 앞에 시각 확인.
