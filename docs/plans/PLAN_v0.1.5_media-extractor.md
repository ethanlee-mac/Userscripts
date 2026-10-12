# PLAN v0.1.5 media-extractor

## 목표
무거운 페이지(알리 등)에서 패널이 늦게 뜨던 문제 완화.

## 원인
배경이미지 스캔이 2000 노드에 `getComputedStyle`을 무조건 호출 → 클릭이 수 초 프리즈.

## 수정
- `getBoundingClientRect`로 0크기 먼저 제외 후 `getComputedStyle` 호출.
- 자기 UI(`mex-` prefix) 스캔 제외.

## 검증
- `node --check` 통과.
- 수동: 알리 상품 페이지에서 패널 열림 속도 확인.

## 버전
- v0.1.4 → v0.1.5 (패치).
