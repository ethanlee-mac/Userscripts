# PLAN_v0.27_youtube-fixed-resolution.md
> 생성일: 2026-10-11 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent + 사용자 제보 (한국 영상에 영어 자막 ON + 한국어 트랙 없음, `icLDWww0kY0`)
> 이전: `PLAN_v0.26_youtube-fixed-resolution.md` | 스크립트: v2.7.16 → v2.7.17

## 1. 목표 (1줄)
한국 음성인데 `lang=en` 확정 → 영어 자막 ON 오판의 두 겹 원인 제거.

## 2. 원인 (로그 실측, `atSel={}`로 확정)
- **오판**: `getAudioTrack()` 반환물에 `captionTracks` 배열이 들어있는데, 구형 탐색 루프가 그 안의 `languageCode: en`(수동 영어 자막)을 음성 언어로 읽음. `atSel={}` = 응답 오디오 트랙은 비어 있어서 방법2도 무효, 즉 `en`은 100% 자막 오독.
- **고착**: 엣지-OFF와 ON 경로의 800ms 강제 켜기가 경합 → 끈 뒤 800ms 만에 다시 켜져 켜짐이 고착 (`off how=btn subsOn=true` 후에도 ON 유지).

## 3. 변경
- 구형 탐색에서 `captionTracks` 키·배열 제외. 직접 필드(`t.id` 등)·`zO` 같은 오디오 기술자는 그대로 신뢰.
- 최후Fallback 방법1b: 자동생성(ASR) **비한국어** 자막만 음성 proxy로. 수동 자막 제외(한국+수동 영어자막 오판 차단), ko ASR 제외(v2.7.0 교훈 유지). 영어-ASR 외국어 영상은 살리고, 수동-영어 한국 영상은 끔.
- `subSeq` 세대 카운터: `turnSubtitles` 호출마다 증가, 예약된 300ms 재시도·800ms 강제·`c`키는 세대 불일치 시 취소. 로그 줄은 진단용으로 유지.
- 기존 기능 변경 없음. ES5-style 유지.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): `icLDWww0kY0` 재진입 → `lang=null` 유지·ON 미발생·자막 OFF. 영어-ASR 외국어 영상에서 ON 기존 동작 유지. ON/OFF 교번 미발생.
