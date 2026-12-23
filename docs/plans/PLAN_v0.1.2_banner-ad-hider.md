# PLAN v0.1.2 — banner-ad-hider

- 날짜: 2026-12-23
- 스크립트: `src/banner-ad-hider.user.js`
- 버전: `0.1.1` → `0.1.2` (패치)

## 요청 / 배경

- 사용자 피드백: AdSense 페이지(`jaewook.net`)는 잘 막지만 `torrentsee369.com` 같은 자가 호스팅 광고 페이지는 막지 못함.
- 실제 DOM 확인: 외부 광고 네트워크 iframe 없이 사이트가 직접 `<div id="ad_731">`, `.adver-list`, `#ad1`~`#ad3`, `.mmbannel`, 이미지 배너 캐러셀을 넣고 모든 링크를 `/go/<id>` 리디렉트로 연결. `AD` 배지나 표준 네트워크 선택자가 없어 v0.1.1이 잡지 못함.

## 변경 1줄

명백한 자가 호스팅 광고 컨테이너 선택자·숫자 id 검사·이미지 전용 광고 리디렉트 배너 감지를 추가한다.

## 설계

- **선택자**: `[id="ad"]`, `[id^="ad-"]`, `[id^="ad_"]`, `[id^="ads-"]`, `[id^="ads_"]`, `[id^="advert"]`, `[class~="ad"]`, `[class~="ad-banner"]`, `[class~="ad-container"]`, `[class^="adver"]` 등. `ad_banner`는 클리앙 검색·댓글 오탐 때문에 계속 제외.
- **숫자 id**: `ad1`, `ads2`처럼 CSS로 못 잡는 id는 `[id^="ad" i]` 후보를 정규식으로 거르고 카드 크기·본문 포함 여부를 확인해 숨김.
- **리디렉트 배너**: 이미지/미디어만 담은 링크가 `/go/`·`/out/`·`/click/`·`/adclick/`·`/banner/`·`/ads/`·`/ad/` 경로를 가리키면, 그 링크만으로 이뤄진 배너/캐러셀 컨테이너를 숨김. 본문 링크·일반 이미지 링크·UI 컨트롤(`#...`)이 섞이면 중단.
- `MutationObserver` 경로에서도 같은 스캔을 수행.

## 검증

- `node --check src/banner-ad-hider.user.js`
- `_workspace/bah-test/test.js` 60/60 PASS: `#ad_731`·래퍼 정리·`.adver-list`·`#ad1`·동적 `#ad_900`·리디렉트 배너·캐러셀 숨김, `#address`·일반 이미지 링크·`.ad_banner` 검색/댓글 유지, 기존 클리앙 회귀 없음.
- 실제 `torrentsee369.com`(Cloudflare 통과 후 DOM): `/go/` 광고 링크 노출 0개, 게시글 링크 93개 유지.
- Safari 실기 확인은 사용자 몫.
