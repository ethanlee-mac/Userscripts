# PLAN v2.8.28 — youtube-fixed-resolution

## 변경 1줄
- `hideSponsoredCards` 범위에 YouTube Premium 가입 유도 카드(`YouTube 추천` / `Premium으로 언제 어디서나 학습하세요` / `₩0에 1개월 체험하기`)와 왼쪽 `프리미엄으로 가입하세요` 프롬프트를 추가한다.

## 영향 3줄
- 참조 지점: `dsCss()`의 `hideSponsoredCards` CSS 블록, `dsHideSponsorCards()`의 `DS_SP_HOSTS`·`DS_PR_HOSTS`·`dsPromoHit()` 판별·원복 로직, `⚙ → 스폰서` 항목 라벨·설명.
- 정본 위치: `src/youtube-fixed-resolution.user.js` `@version 2.8.28`, `docs/youtube-fixed-resolution.md`, `docs/CHANGELOG.md`, 이 PLAN.
- 예외 조항: `AGENTS.local.md` §6.1 유지 — 네트워크 차단 없이 DOM/CSS 숨김만 하며, `hideSponsoredCards` 설정 OFF·노드 재사용 시 원복한다.

## 구현
- 새 UI Premium 추천 카드: `yt-lockup-view-model:has(a[href^="/premium"])`, `ytd-rich-item-renderer:has(a[href^="/premium"])`, `ytd-rich-section-renderer:has(a[href^="/premium"])` 및 카드 호스트 내 `/premium` 링크 + Premium/`YouTube 추천` 문구 판별.
- 왼쪽 프롬프트·기존 프로모션: `yt-premium-spotlight-banner-renderer`, `ytd-premium-browse-footer-renderer`, `ytd-statement-banner-renderer`, `ytd-banner-promo-renderer`, `ytd-brand-video-shelf-renderer`, `ytd-brand-video-singleton-renderer`, `yt-mealbar-promo-renderer`/`.yt-mealbar-promo-renderer`/`ytd-mealbar-promo-renderer`, `ytd-guide-signin-promo-renderer`/`.ytd-guide-signin-promo-renderer`/`yt-guide-signin-promo-view-model`, 가이드의 `/premium` 항목.
- `dsHideSponsorCards()`에 `DS_PR_HOSTS`·`dsPromoHit()` 판별 추가(문구: `YouTube 추천`, `Recommended by YouTube`, `프리미엄으로 가입하세요`, `Premium으로 언제 어디서나`, `체험하기` + `/premium` 링크), 설정 OFF/노드 재사용 시 원복. 일반 영상 제목의 `Premium`·`체험하기`는 링크가 `/premium`이 아니고 `YouTube 추천`이 없으면 숨기지 않는다.
- 미탐지 시 페이지당 제한 프로브 로그(`[YTData] PROMO/SPONSOR probe`)로 실제 태그 확인.
- 패널 항목 라벨 `피드 스폰서·프로모션 카드 가리기`, 설명 갱신(새 설정 키 없음).

## 검증
- `node --check src/youtube-fixed-resolution.user.js` 통과.
- WebKit mock 하네스 `_workspace/yt-premium-test/test.js` **21/21 PASS**: Premium 추천 카드·왼쪽 프롬프트·가입 유도 렌더러·배너·mealbar·좌하단 팝업 숨김, 일반 영상·일반 가이드 유지, 동적 삽입, 노드 재사용 원복, 설정 OFF 원복.
- `_workspace/yt-ad-test/test.js` **27/27**, `_workspace/yt-embed-test/test.js` **54/54**, `_workspace/bah-test/test.js` **69/69** 회귀 유지.
- Safari 실기: 홈 피드 `YouTube 추천` 카드와 왼쪽 `프리미엄으로 가입하세요` 미표시 확인(사용자). 로그인 상태 DOM 태그가 다르면 DevTools `outerHTML` 또는 `[YTData] PROMO/SPONSOR probe` 로그 필요.

## [NEXT]
- 기능 브랜치 커밋·PR 후 사용자 Safari 실기 확인.
