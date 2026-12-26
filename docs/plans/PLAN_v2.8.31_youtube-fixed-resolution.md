# PLAN v2.8.31 — youtube-fixed-resolution (YouTube 광고 차단 기본 활성화·누락 슬롯 보강)

## 요청
- uBlock Origin 없이 userscripts가 광고 차단을 담당한다. YouTube 스크립트(`youtube-fixed-resolution`)에 광고 차단 기능을 넣는다.
- 시청 페이지 오른쪽 Google Antigravity 카드(`ytd-action-companion-ad-renderer` 계열)가 남는 문제 포함.

## 변경 1줄
- `banner-ad-hider`가 아닌 YouTube 전용 스크립트에서 `blockYtAds` 기본값을 `true`로 되돌리고, 광고 슬롯 CSS에 `ytd-action-companion-ad-renderer` 등 누락 셀렉터를 추가해 재생 광고 스킵·음소거/고배속·광고 슬롯 숨김을 기본 동작으로 만든다.

## 영향 3줄
- 참조: `CFG_DEFAULTS.blockYtAds`, `⚙` 패널 라벨·설명, `blockYtAds` CSS 블록(`ytd-action-companion-ad-renderer`·`ytd-companion-slot-renderer` 등), `adTick`·`adRestore`·`@version`/로드 로그/패널 헤더, `_workspace/yt-ad-test/test.js`.
- 정본: `docs/youtube-fixed-resolution.md`, `docs/CHANGELOG.md`, `docs/plans/PLAN_v2.8.31_youtube-fixed-resolution.md`; `AGENTS.local.md` §6.1 예외 조항 문구.
- 예외: `@grant none`·단일 파일 ES5 스타일 유지, 네트워크 차단 없음(DOM/CSS 숨김·스킵 클릭만). 기존 저장 설정(`ytTweaks.cfg.v1`)은 `localStorage: ytTweaks.cfgRev.v1` 마이그레이션(rev 2)으로 1회 ON 전환하고 이후 패널에서 끌 수 있다.

## [NEXT]
- 완료: `CFG_DEFAULTS.blockYtAds: true`·`cfgMigrate`·`ytd-action-companion-ad-renderer`·`yt-action-companion-ad-renderer` CSS·패널 문구·버전 2.8.31 갱신, `node --check` PASS, `_workspace/yt-ad-test/test.js` **33/33 PASS**, `_workspace/yt-embed-test/test.js` **54/54** 유지. Safari 실기 확인 대기.
