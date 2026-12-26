# PLAN v0.1.8 — banner-ad-hider (ExoClick neverblock 영상 슬라이더·고정 오버레이 재감지)

## 요청
- `https://manko.fun/movie-info/6b23fdc6f9f12b648debf320?series=false` 우하단 `ourdream.ai`/`AISLUTS`/`VIEW MORE` 카드가 v0.1.7에서도 남는다.
- 사이트 한정이 아니라 광고 주입 방식·구조 기준으로 일반 감지한다.

## 원인
- v0.1.7은 `msg-`/`exo-` 위젯 토큰이 있거나 후보가 `html`/`body` 직속·placeholder(`ins[data-zoneid]`) 안쪽일 때만 고정 오버레이를 찾았다.
- ExoClick neverblock 렌더러는 id/class/style을 모두 랜덤화해 `msg-` 토큰이 없고, 큰 사이트 루트(`#app` 등) 안쪽 깊숙이 들어가 기존 후보 탐색에 걸리지 않는다.
- 영상 오버레이는 `cursor:pointer` 대신 외부 클릭 링크(`<a href>`)를 가질 수 있고, `video`/컨트롤은 나중에 채워지거나 `right:-426px → 0`처럼 `class`/`style` 변경만으로 화면에 나타날 수 있다.

## 변경 1줄
- `banner-ad-hider` v0.1.8 — `video`/`iframe`에서 가장 가까운 고정 조상을 후보로 수집하고, 고정 컨테이너의 `class`/`style` 변경과 2초 주기 폴백으로 토큰 없는 neverblock 영상 오버레이를 다시 감지한다.

## 영향 3줄
- 참조: `AD_OVERLAY_MARK_RE`·`AD_OVERLAY_HOLDER_SELECTOR`(outstream 토큰 확장), 신규 `addFixedAncestorCandidates`·`pushFixedMediaAncestors`·`hideFloatingCandidates`·`scanFixedMediaOverlays`·`hasExternalAnchorLink`, `scanFloatingPopups`·`isVideoSliderAd`·`flushScan`·`scheduleScan`·`onMutations`·`start`(`attributes` 관찰 + 2초 주기 `scanFloatingPopups`), `@version`/`VERSION`.
- 정본: `docs/banner-ad-hider.md`, `docs/CHANGELOG.md`, `docs/plans/PLAN_v0.1.8_banner-ad-hider.md`.
- 예외: `@grant none` 유지, DOM 숨김만 수행(네트워크 차단 없음), 사이트명 하드코딩 없음.

## 구현
- `addFixedAncestorCandidates(start, candidates, includeSelf, maxDepth)`: 노드에서 최대 12단계 위로 올라가 가장 가까운 `position:fixed` 조상을 후보에 추가한다(`body`/`html` 제외).
- `pushFixedMediaAncestors(root, candidates)`: 서브트리 안 `video`/`iframe`(최대 120개)마다 가장 가까운 고정 조상을 후보로 넣는다. 토큰이 랜덤화된 neverblock 영상 슬라이더를 큰 사이트 루트 안에서도 잡는다.
- `scanFloatingPopups(root)`: 새로 추가된 `root`와 그 고정 조상(내용만 나중에 채워지는 경우)도 후보로 넣는다. 후보 판별은 `hideFloatingCandidates(candidates)`로 분리.
- `isVideoSliderAd(el)`: 토큰 없는 영상 오버레이도 `video`+닫기+모서리 고정이면 `cursor:pointer` 또는 외부 클릭 링크(`hasExternalAnchorLink`) 중 하나로 판정한다. 내부 링크만 있는 사이트 고정 플레이어는 유지.
- `onMutations`: `attributes`(`class`/`style`) 변경 중 대상이 고정 요소이거나 그 직계 자식일 때만 `pendingAttrScan`을 세워 140ms 디바운스로 `scanFixedMediaOverlays()`(문서 전체 `video`/`iframe` 고정 조상 재검사)를 실행한다. 진행바·애니메이션 등 모든 속성 변경을 전체 스캔하지 않는다.
- `start()`: observer에 `attributes: true, attributeFilter: ['class', 'style']` 추가, DOM/속성 변경 없이 늦게 드러나는 경우를 위한 2초 주기 `scanFloatingPopups(document)` 폴백(`document.hidden` 시 건너뜀).
- `scheduleScan`: 같은 노드·`documentElement` 중복 push 방지.
- `AD_OVERLAY_MARK_RE`/`AD_OVERLAY_HOLDER_SELECTOR`: `video-outstream`·`outstream` 토큰·holder 확장.
- `@version`·`VERSION`을 `0.1.8`로 갱신.

## 검증
- `node --check src/banner-ad-hider.user.js` PASS.
- `_workspace/bah-test/test.js`: video-slider·neverblock 검사 12/12 PASS(토큰 없는 랜덤 구조+지연 비디오+`right:-426→0`, 고정 컨테이너+외부 링크/닫기 영상 오버레이, 사이트 고정 플레이어 유지, 페이지 오류 없음 포함). 전체 105 PASS / 9 FAILED — 실패 9개는 모두 clien 모바일·데스크톱 임시 픽스처(`/private/var/.../T/opencode/clien*.html`)에 기대 요소가 빠진 환경 문제로 v0.1.7(HEAD)에서도 동일하게 실패한다. HEAD(v0.1.7)와 비교해 새 테스트 6개가 추가로 PASS.
- Safari 실기 미확인 — 사용자 확인 필요(`[BAH] v0.1.8` 로그).
