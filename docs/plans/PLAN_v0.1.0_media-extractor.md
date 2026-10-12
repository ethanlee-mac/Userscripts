# PLAN v0.1.0 media-extractor

## 목표
우클릭 → 🪄 플로팅 아이콘 → 커스텀 패널에서 이미지·영상 URL 나열 + 복사. 이미지는 호버 큰 미리보기.

## 범위
- 신규 `src/media-extractor.user.js` v0.1.0 + `docs/media-extractor.md` (living doc).
- PageKit `extractor.js` 수집 로직의 Userscripts 가능 범위만 이식 (이미지 전체, 영상 나열까지).

## 비범위
- 영상 다운로드/병합, HLS/DASH 스니핑 (PageKit `stream-detector.js` 범위, `@grant none`에서 불가).
- 네이티브 컨텍스트 메뉴 수정 (`preventDefault` 금지).

## 구현
1. `contextmenu` 리스너 → 🪄 표시 (4초 자동 숨김).
2. 클릭 → 패널 (`mex-` prefix): 이미지/영상 탭, 행별 복사, 이미지 호버 미리보기.
3. 복사: clipboard + execCommand 폴백.

## 검증
- `node --check` 통과.
- 수동: 우클릭→🪄→탭 전환→복사→호버 미리보기, 네이티브 메뉴 유지 확인.

## 버전
- v0.1.0 신규. 다음 자잘한 수정은 패치 증가.
