# PLAN v2.8.33 — youtube-tweaks: 광고 처리 옵션 분리 + Shorts 설정 버튼

## 변경 1줄
YouTube 광고 처리(`blockYtAds`)를 스킵 클릭·음소거+고배속·광고 슬롯 CSS 숨김의 독립 토글로 분리하고, Shorts 페이지에도 `⚙` 설정 버튼을 표시한다.

## 영향 3줄
- 참조 지점: `src/youtube-tweaks.user.js`의 `CFG_DEFAULTS`·`adTick`·`dsCss`·`ensureSettingsButton`·`ovLayout`·설정 패널 YouTube 광고 섹션·`@version`/로드 로그/패널 버전, `docs/youtube-tweaks.md`, `docs/CHANGELOG.md`, `_workspace/yt-ad-test/test.js`.
- 정본/규칙: `docs/youtube-tweaks.md`, `AGENTS.local.md` §8(`@version` 2.8.33 ↔ PLAN v2.8.33), ES5-style `var` 유지, `@grant none` 유지.
- 예외/제약: `blockYtAds` 마스터 토글과 기존 저장 설정은 유지(하위 옵션 기본값 ON). Shorts 설정 버튼은 기존 오버레이 버튼 정렬(`ovLayout`)에 합류한다.

## 구현
- `CFG_DEFAULTS`: `blockYtAds` 아래 `adSkipClick`ㆍ`adFastMute`ㆍ`adHideSlots` 추가(모두 기본 `true`, `CFG_REV` 2 유지).
- `adTick()`: 마스터/세부 옵션 게이트 분리. 스킵 클릭은 `adSkipClick`, 음소거+16배속은 `adFastMute`, 광고 슬롯 CSS는 `dsCss()`에서 `blockYtAds && adHideSlots`. 광고 도중 `adFastMute`를 끄면 저장해 둔 배속ㆍ음량을 즉시 복원(`adRestoreMuteFast`).
- 설정 패널 `YouTube 광고` 섹션: 마스터 이름을 `광고 처리 사용 (마스터)`로 바꾸고 세부 옵션 체크박스 3종 추가(임베드 최소 패널에도 노출). 안내 문구는 마스터 툴팁으로 이동.
- `ensureSettingsButton()`: Shorts 제외 조건 제거, `type='button'`, SPA 이동 시 현재 `getPlayer()`로 버튼 재부착, `ovLayout()` 호출.
- `@version`ㆍ패널 헤더ㆍ로드 로그 `2.8.33`.

## [NEXT]
- Safari에서 Shorts `⚙` 버튼 확인 후 광고 세부 옵션을 하나씩 끄며 차단 원인 확인(사용자).

## 검증
- `node --check src/youtube-tweaks.user.js` PASS.
- `_workspace/yt-ad-test/test.js` **43/43 PASS** (`adSkipClick`/`adFastMute`/`adHideSlots` 개별 OFF 및 클릭+고배속 동시 OFF 케이스 추가, 기존 33케이스 유지).
- `_workspace/yt-shorts-settings-test/test.js` **15/15 PASS** (Shorts `#shorts-player` 내 `⚙` 표시ㆍ세로 중앙 정렬ㆍ설정 패널 열림ㆍ광고 키 4종ㆍ토글 저장ㆍ슬롯 CSS 제거).
- `_workspace/yt-embed-test/test.js` **54/54**, `yt-premium-test` **22/22**, `yt-product-pill-test` **11/11**, `yt-shorts-shop-test` **13/13** PASS.
- **Safari 실기 미확인** — 사용자 확인 필요: Shorts `⚙` 버튼 표시ㆍ설정 열기, 광고 세부 옵션을 끄며 YouTube 차단 화면 해소 여부.

## 결과
- v2.8.33 배포 준비 완료(브랜치 → PR → squash merge). `docs/youtube-tweaks.md`ㆍ`docs/CHANGELOG.md` 갱신.
