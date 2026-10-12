# PLAN v0.35 youtube-fixed-resolution

## 목표
쇼츠 PIP·LOG 배지를 우측 중간으로 이동 (하단도 컨트롤에 가려 눌리지 않음).

## 수정
- 쇼츠: `right:12px;top:50%;transform:translateY(-50%)`, LOG는 `margin-top:30px`으로 PIP 아래 배치.
- 일반 영상: 우상단 유지 + transform/margin 잔재 제거.
- 2초 폴링 동기화에 동일 규칙 적용.

## 검증
- `node --check` 통과.
- 수동: 쇼츠 우측 중간 표시·클릭 확인.

## 버전
- v2.7.24 → v2.7.25 (패치).
