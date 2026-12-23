# PLAN v2.8.27 — youtube-fixed-resolution

## 목표
- v2.8.26 임베드 제안을 사용자 승인대로 구현한다. (사용자: "일단 권장 하는 방향으로 제안한거 진행해좌 설정도 필요 하면 같이 진행하고")
- `youtube-nocookie.com` 임베드를 포함해 타 사이트 임베드에서 화질·자막·광고 처리가 적용되게 한다.
- 임베드에서도 `⚙` 최소 설정 패널을 열어 화질·자막·광고·PIP·설정 저장/가져오기를 바꿀 수 있게 한다.

## 변경
- `@version 2.8.27`, 로드 로그·`⚙` 패널 헤더 버전 갱신.
- `@match`에 `*://*.youtube-nocookie.com/*`, `*://youtube-nocookie.com/*` 추가.
- **임베드 설정 버튼**: `ensureSettingsButton()`의 임베드 제외 분기를 제거해 Shorts를 제외한 임베드에서도 `⚙` 버튼을 표시한다. PIP·로그·설정은 기존 `ovLayout()`으로 빈칸 없이 정렬된다.
- **임베드 최소 설정 패널**:
  - 임베드(`/embed/`)에서는 전체 패널 대신 임베드에 의미 있는 섹션만 표시: 재생(고정 화질·VP9/AV1 차단), 자막(자동 자막·선호 언어·위치), YouTube 광고(자동 건너뛰기), 플레이어 UI(PIP 버튼), 저장(내보내기·가져오기·초기화).
  - 데이터 절약·한국어 읽기 보조·스폰서·미니 플레이어·시청 편의 섹션은 임베드에서 숨긴다(동작하지 않거나 페이지 UI가 없음).
  - 임베드 패널은 iframe이 작아도 쓸 수 있게 카드 폭·패딩을 줄이고 작은 높이에서 본문 스크롤을 유지한다.
  - 저장 안내 문구를 임베드용으로 바꾼다: 설정은 이 임베드 iframe 오리진의 localStorage에 저장되며 `youtube.com` 본사이트·`youtube-nocookie.com`과 별도일 수 있고, 서드파티 저장소가 막히면 이번 세션에만 적용된다는 안내.
  - 저장 실패(`saveCfg()` false) 시 기존처럼 "저장 실패 — 이번 세션에만 적용" 상태를 표시한다.
- 기본값 `blockYtAds: false`·`@grant none`·단일 파일 ES5 스타일·네트워크 차단 없음 유지.

## 검증
- `node --check src/youtube-fixed-resolution.user.js` 통과.
- WebKit(Playwright) 임베드 테스트: `www.youtube.com/embed/…`·`www.youtube-nocookie.com/embed/…`에서 `⚙` 버튼·최소 패널 표시, 화질(240p→`small` 등)·자막(`foreign+ko`)·설정 저장/닫기·저장 실패 폴백 확인.
- `_workspace/yt-ad-test/test.js` 기존 광고 회귀 27/27 유지 확인.
- Safari 실기(iframe 주입·서드파티 저장소·패널 조작)는 사용자 확인 필요.
