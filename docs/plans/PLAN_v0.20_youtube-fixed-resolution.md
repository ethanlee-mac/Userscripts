# PLAN_v0.20_youtube-fixed-resolution.md
> 생성일: 2026-10-11 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent + 사용자 로그 제보 2종
> 이전: `PLAN_v0.19_youtube-fixed-resolution.md` | 스크립트: v2.7.9 → v2.7.10

## 1. 목표 (1줄)
영문 영상 자막 미ON + OFF 전량 무효 로그(`off how=btn subsOn=true`·`off ckey subsOn=true` 반복 → GIVEUP) 해소.

## 2. 원인 (로그 실측)
- 영문 영상에서 `lang=null` 고정 → ON 분기 미진입, `unknown-audio` OFF 루프 후 GIVEUP. 단일 트랙 등 오디오 메타 부재 영상의 언어 판별 불가.
- OFF가 버튼 클릭(`how=btn`)·`c`키(`ckey`)로 30회 시도돼도 `subsOn=true` 지속. 클릭이 무효(숨은/비활성 버튼 또는 YouTube 무시)라 절대값 해제 경로(`setOption`)에 도달조차 못함 — 버튼이 항상 존재해 `else` 분기가 사문화됐기 때문.
- Shorts 루트(`/shorts/`, ID 없음)에서는 `vid`가 URL 전체로 잡힘 (교체 감지 저하, 엣지가 백업).

## 3. 변경
- OFF 수단 재정렬: `aria-pressed=true`인 버튼만 클릭. 꺼진 표시·버튼 없음이면 절대값 해제(`setOption` 양 모듈) 우선. 버튼 없는 UI에서만 토글 API 보조 허용 (상태 모순 시 토글 금지).
- 영상당 1회 오디오 원시 진단 `aud=` (`hasAT`·`getAudioTrack` 원문 160자·`audioTracks` 수+원문) 첨부 — null-lang 원인 확정용.
- 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): 영문 영상에서 `vid=... lang=... aud=...` 1회 줄 + `off how=set-*` 후 `subsOn=false` 여부. `a…raw`/`nAT` 값으로 다음(파싱 보강 vs 대체 신호) 판단.
