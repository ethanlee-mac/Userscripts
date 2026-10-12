# PLAN_v0.31_youtube-fixed-resolution.md
> 생성일: 2026-10-12 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent (발열 조사 후속)
> 이전: `PLAN_v0.30_youtube-fixed-resolution.md` | 스크립트: v2.7.20 → v2.7.21

## 1. 목표 (1줄)
VP9/AV1 차단 → H.264 폴백으로 M1 Max 발열 감소 (코덱 강제는 없었음 확인).

## 2. 원인 확정 (실측)
- v2.7.20 전문 확인: 코덱 관련 코드 없음 (`canPlayType`/`isTypeSupported` 미사용). 하던 일은 240p 고정 + 자막 + PIP + 영화관뿐.
- Shorts 실측: `WebContent 20~28% + 2.9GB`, 240p 고정에도 AV1/VP9면 M1 Max에서 CPU 디코딩이라 뜨거움 (AV1 하드웨어 디코더 없음).

## 3. 변경
- 상단 설정 추가: `BLOCK_VP9 = true`, `BLOCK_AV1 = true`.
- 섹션 0 `isBlockedCodec` + `installCodecBlock`: `canPlayType`은 차단 코덱에 `''`, `MediaSource`/`ManagedMediaSource.isTypeSupported`는 `false` 반환, 나머지는 원본 위임. 재진입 가드(`__ytCodecBlocked`). `document-start` 즉시 설치. ES5-style 유지.
- `@version` 2.7.21, `@description`에 H.264 강제 명시, 하단 로드 로그 버전 갱신.

## 4. 검증
- `node --check` 통과.
- vm 하네스 실동작: `avc1→passthrough`, `vp09/av01→차단` (`canPlayType`/`isTypeSupported`/`ManagedMediaSource` 전부), 전체 로드 무예외.
- 수동 (Safari): Shorts 재생 → 우클릭 `Stats for nerds → Codecs`가 `avc1`인지 확인. Userscripts 앱에서 파일 수정 후 툴바 팝업 1회 열어야 반영됨.
