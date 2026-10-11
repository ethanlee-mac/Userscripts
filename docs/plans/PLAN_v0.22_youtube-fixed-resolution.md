# PLAN_v0.22_youtube-fixed-resolution.md
> 생성일: 2026-10-11 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent + 사용자 요청 (PIP 밑에 로그 복사 배지)
> 이전: `PLAN_v0.21_youtube-fixed-resolution.md` | 스크립트: v2.7.11 → v2.7.12

## 1. 목표 (1줄)
개발자도구 스크린샷 대신 텍스트로 로그를 뽑을 수 있게 PIP 버튼 아래에 `LOG` 복사 배지 추가.

## 2. 변경
- 메모리 링버퍼 `logBuf` (최근 300줄). `dbgSub`·`dbgPip`가 콘솔 출력과 함께 버퍼에도 적재.
- `LOG` 배지 (`#yt-log-copy-btn`, PIP 아래 `top:44px`, 한 단 작고 더 흐리게). 클릭 시 버퍼 전체를 클립보드에 복사.
- 복사 수단: `navigator.clipboard.writeText` 우선, 실패 시 `textarea`+`execCommand('copy')` 폴백.
- 피드백: 성공 `복사됨` / 실패 `실패` / 버퍼空 `없음`, 1.5초 후 `LOG`로 복귀.
- PIP 버튼과 같은 숨김 규칙 (`ytp-autohide` 시 같이 숨김, `SHOW_PIP_BUTTON=false` 시 같이 제거). 기존 버튼이 있는데 LOG만 없을 때 보정 생성.
- 기존 기능 변경 없음. ES5-style 유지.

## 3. 검증
- `node --check` 통과.
- 수동 (Safari): `LOG` 클릭 → `복사됨` 표시 → 메모장 등에 붙여넣어 `[YTSub]`/`[YTPIP]` 줄 확인.
