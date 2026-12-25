# PLAN v2.8.30 — youtube-fixed-resolution

- 작성일: 2026-12-25
- 대상: `src/youtube-fixed-resolution.user.js`

## 변경 1줄
- 시청 페이지 플레이어 좌하단의 알약형 `제품 보기` 상품 배지(`.ytp-suggested-action-badge-expanded`)를 기존 `hideProductCard`(상품·쇼핑 카드 가리기) CSS 범위에 추가한다.

## 영향 3줄
- 참조 지점: `dsCss()`의 `if (cfg.hideProductCard)` CSS 블록, `⚙` 패널 `hideProductCard` 설명 문구, `@version`·패널 버전·로드 로그.
- 정본 위치: `docs/youtube-fixed-resolution.md`, `docs/CHANGELOG.md`, `docs/plans/PLAN_v2.8.30_youtube-fixed-resolution.md`, `src/youtube-fixed-resolution.user.js`.
- 예외 조항: `AGENTS.local.md` §4 — 단일 파일 ES5 스타일, `@grant none`, CSS 숨김만 수행(네트워크 차단 없음). AI 요약 버튼(`.ytp-suggested-action` 계열)은 건드리지 않는다.

## 진단
- 사용자 스크린샷: `⚙ → 상품·쇼핑 카드 가리기`가 ON인데도 일반 시청 페이지 플레이어 좌하단에 `제품 보기` + X 알약형 배지가 표시됨.
- 기존 CSS는 `#shopping-timely-shelf`·`.ytp-timely-shelf-overlay`·`yt-shopping-timely-shelf-content-view-model…`·`.ytp-featured-product` 변형만 덮어서 이 알약형 변형을 잡지 못함.
- 공개 uBlock 필터(`yokoffing/filterlists` YouTube Clear View: `! Hide View Products` → `www.youtube.com##.ytp-suggested-action-badge-expanded`)가 같은 배지를 이 셀렉터로 숨긴다. AI 요약 버튼은 `.ytp-suggested-action` 계열로 별개다.

## 구현
- `hideProductCard` CSS에 `.ytp-suggested-action-badge-expanded` 추가.
- `⚙` 패널 설명을 `제품 보기` 포함으로 갱신.
- `@version`·패널 버전·로드 로그를 `2.8.30`으로 갱신.

## 검증
- `node --check src/youtube-fixed-resolution.user.js`
- 신규/확장 WebKit 목 테스트: `.ytp-suggested-action-badge-expanded` 알약 hidden, AI 요약 버튼(`.ytp-suggested-action`)·일반 오버레이 visible, ON/OFF 원복.
- 기존 `yt-shorts-shop-test`·`yt-premium-test`·`yt-ad-test`·`yt-embed-test` 회귀.
- Safari 실기 확인은 사용자 몫.
