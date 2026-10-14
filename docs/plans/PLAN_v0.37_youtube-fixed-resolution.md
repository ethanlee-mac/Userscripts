# PLAN v0.37 youtube-fixed-resolution

## 목표
v2.7.26 심볼(⧉/ⓘ)이 눈에 덜 거슬리지만 작아 누르기 어렵다는 피드백 → 시각 부담 유지하며 터치 영역 확대.

## 수정
- PIP: 14px/padding 2x7/opacity 0.35 → 16px/4x10/0.5, radius 8px.
- LOG: 13px/1x6/0.35 → 15px/3x9/0.5, 위치 44px→48px (쇼츠 margin 30→34px).
- 기존 버튼 SPA 유지 시 2초 폴링에서 크기 마이그레이션.
- 끄기·mouseout 복귀 opacity 0.5로 통일.

## 검증
- `node --check` 통과.
- 수동: ⧉/ⓘ 가시성·클릭 용이성, 여전히 텍스트보다 덜 거슬림 확인.

## 버전
- v2.7.26 → v2.7.27 (패치).
