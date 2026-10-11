# PLAN_v0.28_youtube-fixed-resolution.md
> 생성일: 2026-10-11 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent + 사용자 재현 (v2.7.17에서도 `icLDWww0kY0` lang=en 확정)
> 이전: `PLAN_v0.27_youtube-fixed-resolution.md` | 스크립트: v2.7.17 → v2.7.18

## 1. 목표 (1줄)
v2.7.17 코드가 의도대로인데도 `en`이 잠기는 경로를 특정 (심층 진단, 동작 변경 없음).

## 2. 현황 (로그 실측)
- v2.7.17 적용 확인(`script loaded (v2.7.17)`) 후에도 `lang-lock lang=en (first)` → ON.
- 용의자 3곳이 모두 기존 로그 사각: `getLanguageInfo()` 함수 반환(JSON에 안 찍힘), 160자로 잘린 뒷부분 키, 잘린 자막 `name` 값.

## 3. 변경
- `audioSrc`: 판정 출처 추적 (`m1-info` / `m1-loop-id|lc:<키>` / `m1-asr` / `m1-topLc|topId` / `m2-lc|id|atid`). `vid=` 줄에 `src=`로 표시.
- `audDeepLog(vid)`: 영상당 1회, `audkeys keys=<전체키> info=<getLanguageInfo 원문> topLc=<최상위> caps=<자막 6개까지 lc/kind/name>` 기록.
- `instanceof Array` → length 판정 (타 렐름 배열 대응).
- 동작 변경 없음. 다음 재현 1회로 범인 확정 후 처방.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): `icLDWww0kY0` 재진입 후 `vid=… src=…` + `audkeys …` 두 줄 확보.
