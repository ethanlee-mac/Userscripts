# PLAN v0.1.1 — banner-ad-hider

- 날짜: 2026-12-23
- 스크립트: `src/banner-ad-hider.user.js`
- 버전: `0.1.0` → `0.1.1` (패치)

## 요청 / 배경

- v0.1.0 Safari 실기 확인 중 클리앙 모바일 글에서 `AD` 배지가 붙은 네이버 쇼핑 배너가 그대로 노출됨.
- 실제 `m.clien.net` DOM 확인 결과 `#n_view_shop_wrap.shop_naver.view_shop > #n_view_shop_1`에 `gladsdk`가 늦게 `iframe#n_view_shop_1_tgt...`를 삽입하는 슬롯이 원인. 부모 요소에 광고 네트워크 선택자나 `AD` 배지가 없어 기존 규칙이 잡지 못함.

## 변경 1줄

네이버 쇼핑/AdPost 슬롯 선택자(`#n_view_shop_wrap`, `[id^="n_view_shop_"]`, `.shop_naver`) 추가.

## 설계

- `AUTO_SELECTORS`에 위 3개 선택자를 추가해 `adoptedStyleSheets`로 document-start부터 숨긴다. `#n_view_shop_wrap`은 Clien이 광고 실패 시 `#naverAd`를 이동시켜 백필로 쓰는 래퍼이므로 통째로 숨겨 빈칸을 남기지 않는다.
- 기존 동작·수동 숨김 형식은 변경 없음. `@version` 0.1.1.

## 검증

- `node --check src/banner-ad-hider.user.js`
- `_workspace/bah-test/test.js`: 목 페이지 동적 `#n_view_shop_wrap` iframe 숨김, 클리앙 모바일 HTML 구조에서 래퍼·iframe 숨김 및 검색/댓글 유지 (51/51 PASS).
- 실제 `m.clien.net` WebKit 주입: 보이는 iframe 0개, `#n_view_shop_wrap`·`#naverAd`·GPT 슬롯 숨김, 검색/댓글/본문 유지, `[BAH]` 오류 0.
- Safari 실기 확인은 사용자 몫.
