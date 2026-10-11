# PLAN_v0.26_youtube-fixed-resolution.md
> 생성일: 2026-10-11 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent + 사용자 제보 (한국 영상에 영어 자막 ON, `icLDWww0kY0`)
> 이전: `PLAN_v0.25_youtube-fixed-resolution.md` | 스크립트: v2.7.15 → v2.7.16

## 1. 목표 (1줄)
한국 음성인데 `lang=en`으로 잠겨 영어 자막이 켜진 오판의 근거 확보 (진단 확장, 동작 변경 없음).

## 2. 현상 (로그 실측)
- `vid=icLDWww0kY0`: `getAudioTrack` 원문 `id=und` → 방법2(응답 오디오 트랙)에서 `lang=en` 확정(`lang-lock`) → `action=ON reason=foreign+ko` → 영어 트랙 ON.
- `atSel` 이전 로그는 160자로 잘려 판정에 쓰인 트랙의 `languageCode/id/audioTrackId`가 안 보임. `en`이 어디서 왔는지(트랙 오표기 vs 인덱스 오선택) 구분 불가.

## 3. 변경
- `audioDbg()`에 `atSel=` 추가: 판정에 사용된 인덱스의 `{languageCode, id, audioTrackId}`를 잘림 없이(200자) 기록.
- 동작 변경 없음. 다음 재현 시 `vid=icLDW… lang=… atSel=…` 한 줄로 원인 확정 후 처방.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): 해당 영상 재진입 후 `vid=icLDWww0kY0 … atSel=` 줄 + 설정→자막에 선택된 트랙 표시(영어 vs 한국어 자동번역) 확인.
