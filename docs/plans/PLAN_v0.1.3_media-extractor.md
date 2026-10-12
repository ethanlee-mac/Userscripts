# PLAN v0.1.3 media-extractor

## 목표
가짜 이미지 URL (`…/board/null` 같은 lazy 플레이스홀더) 제외 + 탭 라벨 띄어쓰기.

## 수정
1. 이미지 수집에 JUNK 필터: `/null`·`/undefined`·blank·spacer·pixel·1x1 제외.
2. 탭 라벨 `이미지(3)` → `이미지 (3)`.

## 검증
- `node --check` 통과.
- 수동: 클리앙 페이지에서 null 항목 미표시 확인.

## 버전
- v0.1.2 → v0.1.3 (패치).
