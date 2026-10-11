# PLAN_v0.24_youtube-fixed-resolution.md
> 생성일: 2026-10-11 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent + 사용자 요청 (LOG 팝업 레이어 + 복사하기 버튼)
> 이전: `PLAN_v0.23_youtube-fixed-resolution.md` | 스크립트: v2.7.13 → v2.7.14

## 1. 목표 (1줄)
`LOG` 배지 클릭 시 바로 복사가 아니라 로그를 보여주는 팝업 레이어 + `복사하기` 버튼 제공.

## 2. 변경
- `#yt-log-panel`: 화면 전체 backdrop(`rgba(0,0,0,0.62)`, 영상 덮음) + 다크 카드(720px·`border-radius:14px`). 헤더(제목+줄 수) / 본문(모노스페이스, 최신이 아래, 열릴 때 자동 스크롤) / 푸터(`닫기`+`복사하기`).
- 줄 색: `[YTPIP]` 하늘색, `fail`·`GIVEUP`·`실패` 포함 줄 빨강, 나머지 기본색.
- 닫기 수단: `닫기` 버튼·backdrop 클릭·ESC. `LOG` 재클릭 시 토글.
- `복사하기`: 기존 `copyLogs` 재사용 (clipboard 우선·textarea 폴백). 피드백 `복사됨`/`실패`/`없음` 후 1.5초 복귀.
- `copyLogs(cb)` 콜백형으로 변경, 미사용 `flashLogBtn` 삭제. 패널은 `document.body`에 1회 생성·재사용.
- 기존 기능 변경 없음. ES5-style 유지.

## 3. 검증
- `node --check` 통과.
- 수동 (Safari): `LOG` 클릭 → 팝업 표시·색상·줄 수 확인 → `복사하기` → 붙여넣기 대조 → `닫기`/바깥클릭/ESC 확인.
