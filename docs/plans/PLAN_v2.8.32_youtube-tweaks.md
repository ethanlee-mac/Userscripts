# PLAN v2.8.32 — youtube-tweaks: YouTube 업데이트 후 레이아웃 깨짐 대응

## 변경 1줄
YouTube UI 업데이트로 스크립트 활성화 시 페이지 레이아웃(사이드바/본문 폭)이 깨지는 문제를 원인 규명 후 수정한다.

## 영향 3줄
- 참조 지점: `src/youtube-tweaks.user.js`의 레이아웃 관련 CSS·`fitPlayerBox`·사이드바/채팅/가이드 처리·광고/스폰서 숨김 로직, `docs/youtube-tweaks.md`, `docs/CHANGELOG.md`.
- 정본/규칙: `docs/youtube-tweaks.md`, `AGENTS.local.md` §8(`@version` 2.8.32 ↔ PLAN v2.8.32), ES5-style `var` 유지, `@grant none` 유지.
- 예외/제약: 기능 제거 없이 최신 DOM 셀렉터 호환 수정. 이전 UI에서도 동작 유지.

## [NEXT]
- 증상 재현 경로(홈/시청 페이지, 스크립트 ON/OFF)와 레이아웃을 건드리는 코드(fitPlayerBox·사이드바/가이드 CSS·주입 스타일) 확인.

## 결과 (2026-12-28)
- 원인 확정: `DS_PR_HOSTS`의 `ytd-guide-section-renderer`가 새 YouTube 가이드 섹션을 통째로 후보로 잡고, 내부 Premium 항목 문구 때문에 섹션 전체를 `display:none` 처리.
- 수정: `DS_PR_HOSTS`에서 `ytd-guide-section-renderer` 제거 + `dsPromoHit()`에서 `ytd-guide-section-renderer`·`ytd-guide-renderer` 가드. 버전 `2.8.32`.
- 검증: `node --check` PASS, `yt-premium-test` 22/22(섹션 컨테이너 표시 케이스 추가), `yt-ad-test` 33/33, `yt-embed-test` 54/54, `yt-product-pill-test` 11/11, `yt-shorts-shop-test` 13/13 PASS.
- [NEXT] Safari 실기: YouTube에서 스크립트 ON 상태로 사이드바·본문 레이아웃 정상 확인.
