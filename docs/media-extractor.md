# media-extractor
> 스크립트: `src/media-extractor.user.js` (v0.1.6) | PLAN: `docs/plans/PLAN_v0.1.6_media-extractor.md`

## 개요
우클릭 시 🪄 마법사 플로팅 아이콘 → 클릭 시 커스텀 패널 (이미지·영상 URL 나열 + 복사 + 이미지 호버 큰 미리보기). IIFE, `@match *://*/*`, `@run-at document-start`, `@grant none`, 모던 JS. 네이티브 컨텍스트 메뉴는 손대지 않음 (`preventDefault` 금지).

## 설정값
- 없음. `WIZ_HIDE_MS=4000` (아이콘 자동 숨김), `WIZ_SIZE=36` (아이콘 한 변, CSS와 공용).

## 기능
1. **감지** — `contextmenu` 캡처 리스너로 좌표만 취득, **커서 반대편 레일(좌우 여백 12px, 커서와 같은 높이)** 에 🪄 표시. 네이티브 메뉴는 별도 OS 창이라 위치·크기를 JS로 읽을 수 없고 `z-index`로 덮을 수도 없어서 커서 주변 오프셋 대신 레일을 쓴다 (macOS 27 `Siri에게 물어보기` 삽입 대응). 패널은 기존대로 우클릭 지점에 뜬다.
2. **패널** — `[이미지(n)] [영상(n)]` 탭 + `✕`. 패널 밖 `mousedown`·ESC·스크롤·리사이즈 시 닫힘.
3. **이미지** — `img[srcset 최대w]/currentSrc/data-src` + `og:image` 우선 + CSS 배경이미지(상위 2000 노드), 절대URL화·중복 제거. 썸네일 + URL + 복사 버튼. 행 호버 시 280px 큰 미리보기.
4. **영상** — `video.currentSrc/source` + `og:video`(blob 폴백) + 인라인 스크립트 `file/src=*.mp4/m3u8/mpd` + `performance` 리소스. 나열 + 복사만 (다운로드/병합 없음).
5. **복사** — `navigator.clipboard` + `textarea+execCommand` 폴백, 성공 시 `됨` 표시.

## 적용 범위
- 전역. 기존 스크립트와 ID 충돌 없음(`mex-` prefix, `__mexLoaded` 가드).

## 제약
- `blob:`+MSE(유튜브 등) 실URL 복원 불가, DRM 불가. PageKit 백그라운드(`webRequest`) 스니핑 범위 제외.
- 사이트 CSP가 `clipboard-write`를 막으면 폴백으로 복사.

## 진단
- 콘솔 `[MEX]` prefix + 버전 병기.

## 검증
- `node --check src/media-extractor.user.js`
- 수동: 일반 페이지 우클릭→🪄(화면 좌/우 절반 어느 쪽에서 우클릭해도 반대쪽 레일에 표시)→이미지/영상 탭→복사 / 이미지 호버 미리보기 / 네이티브 메뉴 정상 표시 확인
