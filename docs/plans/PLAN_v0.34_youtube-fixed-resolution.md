# PLAN v0.34 youtube-fixed-resolution

## 목표
쇼츠 PIP·LOG 배지 위치 재수정 (좌측도 일시정지·음량 컨트롤에 가려짐).

## 수정
- 쇼츠: 우측 하단 앵커 (`right:12px`, PIP `bottom:120px` / LOG `bottom:88px`) — 우측 컨트롤 아래 빈 영역.
- 일반 영상: 우상단 유지.
- 기존 버튼 위치 동기화(2초 폴링)에 top/bottom 전환 포함.

## 검증
- `node --check` 통과.
- 수동: 쇼츠 우측 컨트롤 아래 표시 확인.

## 버전
- v2.7.23 → v2.7.24 (패치).
