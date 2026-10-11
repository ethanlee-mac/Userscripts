# PLAN_v0.19_youtube-fixed-resolution.md
> 생성일: 2026-10-11 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent + 사용자 로그 제보
> 이전: `PLAN_v0.18_youtube-fixed-resolution.md` | 스크립트: v2.7.8 → v2.7.9

## 1. 목표 (1줄)
영문→한글 전환 시 자막 잔류(영구 OFF 실패) 해결: 교체 엣지에서 무조건 OFF 선행 + OFF는 꺼질 때까지 재시도.

## 2. 원인 (사용자 로그 실측)
- 한글 영상(`roLJe589Yng`)에서 `lang=null` 고정 → `action=OFF reason=unknown-audio` 10회 이상 반복에도 `subsOn=true` 지속. 결정은 정상, 실행 실패.
- 단일 오디오 트랙 영상은 `audioTracks` 메타가 없어 언어 판단 불가 (`getAudioLang` NULL).
- OFF 수단(버튼 클릭·`c`키)은 토글이라 상태 오판 시 역주행 가능 + 전량 무시(헛손질) 가능. OFF 경로에 수단 로그가 없어 둘 중 어느 것인지 불가분.
- 15초 윈도우 만료 후엔 재시도 자체가 중단 → 일시 실패가 영구 잔류로 확정.
- 실행 버전이 v2.7.7이었음 (v2.7.8 KEEP은 이 케이스 해당 없음).

## 3. 변경
- 교체 엣지 1차 신호 추가: `<video> emptied` → 상태 리셋 + 즉시 OFF, `loadedmetadata`·플레이어 `onApiChange`/`onStateChange` → 재평가 스케줄. URL+src 폴링은 백업 유지.
- OFF/ON 게이트 분리: OFF 3종(unknown·ko·no-ko-track)은 윈도우 무관하게 `offFailStreak < 30(약 60초)`까지 재시도. 꺼짐 확인 시 streak 해소 → 이후 수동 ON 존중. 초과 시 `GIVEUP` 로그 후 중단. ON만 15초 윈도우 유지.
- OFF 수단 로그 추가: `off how=(btn|api1|api2|set|none|ERR)` + `off ckey subsOn=` (토글 역주행 vs 헛손질 판별용).
- ko 분기에서 `lastSubAction='off-ko'` 항상 기록 (기존 ON 잔류 버그 수정).
- 버전 로그 문자열 `expect v2.7.7` 잔재 → `(v2.7.9)`로 교정.
- 기존 기능(해상도·PIP·영화관·KEEP·광고 게이트) 변경 없음.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): 영문→한글 전환 시 `edge` → `action=OFF` → `off how=` → `subsOn=false` 순서 확인. 실패 시 `streak` 증가 추적, 30 초과 시 `GIVEUP` 확인 후 수단 교체 판단.
