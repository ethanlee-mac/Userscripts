# PLAN v2.8.29 — youtube-fixed-resolution

- 작성일: 2026-12-24
- 대상: `src/youtube-fixed-resolution.user.js`

## 변경 1줄
- Shorts 영상 위에 뜨는 제휴 상품 쇼핑 스티커(`이미지 + 쇼핑하기`)를 기존 `hideProductCard`(상품·쇼핑 카드 가리기) 범위에 포함해 숨긴다.

## 영향 3줄
- 참조 지점: `dsCss()`의 `if (cfg.hideProductCard)` CSS 블록, `⚙` 패널 `hideProductCard` 설명 문구, `@version`·패널 버전·로드 로그.
- 정본 위치: `docs/youtube-fixed-resolution.md`, `docs/CHANGELOG.md`, `docs/plans/PLAN_v2.8.29_youtube-fixed-resolution.md`, `src/youtube-fixed-resolution.user.js`.
- 예외 조항: `AGENTS.local.md` §4 — 단일 파일 ES5 스타일, `@grant none`, 네트워크 차단 없이 CSS 숨김만 수행.

## 진단 (실제 Shorts 페이지 WebKit 조회)
- URL: `https://youtube.com/shorts/WvWpR1v_e0M?si=SWCFJMZTGcVC2pNS`
- 실제 DOM: `ytd-reel-video-renderer` > `div#sticker-layer.sticker-layer` > `div` > `yt-overlay-sticker.ytOverlayStickerHost` > `div.ytOverlayProductStickerHost` > `a.ytOverlayProductStickerImageContainer`(제품 이미지, `link.coupang.com` 링크) + `yt-product-sticker-action.ytProductStickerActionHost`(`쇼핑하기` 버튼).
- 스티커 호스트는 화면 좌표 630,596 168×209px로 영상 위에 표시됐고, 기존 v2.8.28 CSS는 `#shopping-timely-shelf`·`.ytp-timely-shelf-overlay`·`.ytp-featured-product`만 덮어 Shorts 스티커를 잡지 못했다.
- `yt-overlay-sticker`는 다른 스티커(예: 투표)도 감쌀 수 있으므로 통째로 숨기지 않고 상품 스티커 자손이 있을 때만 `:has()`로 숨긴다.

## 구현
- `hideProductCard` CSS에 `.ytOverlayProductStickerHost`, `yt-overlay-sticker:has(.ytOverlayProductStickerHost)`, `yt-overlay-sticker:has(yt-product-sticker-view-model)`, `yt-product-sticker-view-model`, `yt-product-sticker-action`, `ytd-reel-shopping-shelf-renderer` 추가.
- 새 설정 키 없이 기존 `hideProductCard` 토글(기본 ON)을 공유. 패널 설명 문구에 Shorts 쇼핑 스티커를 명시.
- `@version`·패널 버전·로드 로그를 `2.8.29`로 갱신.

## 검증
- `node --check src/youtube-fixed-resolution.user.js`
- 신규 `_workspace/yt-shorts-shop-test/test.js`: ON에서 상품 스티커·`:has` 래퍼·뷰모델·쇼핑 선반 hidden, 일반 오버레이·비상품 스티커 visible, 동적 삽입 hidden / OFF에서 원복.
- 기존 `_workspace/yt-premium-test/test.js`·`_workspace/yt-ad-test/test.js`·`_workspace/yt-embed-test/test.js` 회귀.
- 실제 Shorts 페이지 WebKit 주입으로 `.ytOverlayProductStickerHost` 숨김 확인.
- Safari 실기 확인은 사용자 몫.
