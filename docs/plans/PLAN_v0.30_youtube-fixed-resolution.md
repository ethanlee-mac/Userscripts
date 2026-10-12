# PLAN_v0.30_youtube-fixed-resolution.md
> 생성일: 2026-10-12 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent + 사용자 로그 (`Uh3fnIgjVMo` 영어자막 오ON)
> 이전: `PLAN_v0.29_youtube-fixed-resolution.md` | 스크립트: v2.7.19 → v2.7.20

## 1. 목표 (1줄)
외국어 음성에 영어 원문 자막이 켜지는 pick 불일치 제거 + OFF 지연 로그 stale 구분.

## 2. 원인 확정 (로그 실측)
- `lang=en src=m1-info koCapable=Y subsOn=false` → ON 결정 자체는 정상 (외국어 음성 + ko 가능).
- `pick mod=captions n=1 target={lc:en}`: `getOption` 목록에 en 수동 1개만, 객체에 `isTranslatable` 없음 → 비번역 분기 → en 원문 `setOption` → 영어 자막 ON. 버그.
- `koCapable=Y`는 응답 기준(번역 가능)이라 참인데 `pick`은 목록만 봐서 불일치.
- `off how=btn subsOn=true`는 이전 영상 엣지 OFF의 600ms 지연 로그가 새 ON 이후에 찍힌 stale 경합. OFF 실패 아님 (seq 병기로 구분 가능하게 함).

## 3. 변경
- ON 분기 target 확정 후 조정 (v2.7.20): 비ko + 플래그 없음이면 `responseKoTarget()` 조회 → ko면 교체, 번역 가능이면 교체(자동번역 경로), 둘 다 아니고 `hasKoCapableTrack()` 거짓이면 ON 스킵(`skip reason=no-ko-target`).
- OFF 수단 로그에 `seq=mySeq/subSeq` 병기. ES5-style 유지.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): `Uh3fnIgjVMo` 재진입 → `target` ko 또는 번역 경로, en 원문 미표시. 한국어 영상 OFF 기존 유지.
