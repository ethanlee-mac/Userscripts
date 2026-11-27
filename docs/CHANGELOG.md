# CHANGELOG

## 2026-11-27 — [HARD] 예외 승인: 상품·쇼핑 카드 가리기 (v2.8.17 → v2.8.18)

- **규칙**: `AGENTS.local.md` §6.1 — 광고 차단·스킵·광고 네트워크 차단은 어떤 스크립트에서도 구현하지 않는다.
- **예외 대상**: `youtube-fixed-resolution` `hideProductCard` — 재생 중 플레이어 좌하단에 유튜브가 띄우는 **제휴 상품 오버레이 카드**만 CSS로 숨긴다.
- **승인**: 사용자 명시 승인(2026-11-27, "있으면 안뜨게 해줘"). 1회 예외.
- **범위 제한**:
  - 광고 스킵·광고 네트워크 차단·광고 감지 확장은 하지 않는다. `isAdPlaying()`은 종전대로 자막·화질·미터 로직 일시 정지 용도만.
  - `.ytp-suggested-action-badge` 전체가 아니라 카드 전용 id/클래스(`#shopping-timely-shelf`, `.ytp-timely-shelf-overlay`, `yt-shopping-timely-shelf-content-view-model…PlayerHost`, `.ytp-featured-product`)만 대상으로 한다(스크립트가 쓰는 AI 요약 진입 버튼 보호).
  - 기본값 `true`, `⚙ → 플레이어 UI`에서 끌 수 있다.
- **근거**: 사용자가 카드가 재생 중 계속 시야를 가린다고 보고. 스크립트가 만든 요소가 아니라 유튜브 자체 오버레이임을 실측으로 확인.
- **이력**: v2.8.17은 구 UI 셀렉터(`#movie_player .ytp-featured-product`)로 실기 실패 → v2.8.18에서 새 UI 컨테이너(`#shopping-timely-shelf`)를 추가.
