# PLAN v2.8.35 — youtube-tweaks: YouTube 광고 자동 처리 제거

## 변경 1줄
YouTube anti-adblock 차단 화면("광고 차단 프로그램은 허용되지 않습니다")을 유발하는 YouTube 광고 자동 처리 기능(스킵 클릭ㆍ음소거+16배속ㆍ광고 슬롯 CSS 숨김 및 설정 UI)을 v2.8.35에서 전부 제거한다.

## 영향 3줄
- 참조 지점: `src/youtube-tweaks.user.js`의 `CFG_DEFAULTS` 광고 키 4개, `CFG_REV`/`cfgMigrate`, `adTick`ㆍ`adRestore`ㆍ`adClick*` 함수군, `dsCss` 광고 슬롯 규칙, 설정 패널 `YouTube 광고` 섹션, `setInterval(adTick, 250)`, `@description`; `docs/youtube-tweaks.md`, `docs/privacy.md`, `README.md`, `README.ko.md`, `docs/CHANGELOG.md`, `_workspace` 테스트.
- 정본/규칙: `docs/youtube-tweaks.md`, `AGENTS.local.md` §8(`@version` 2.8.35 ↔ PLAN v2.8.35), ES5-style `var`ㆍ`@grant none` 유지. `isAdPlaying()` 가드는 자막ㆍ화질ㆍ저장값 보호용으로 유지.
- 예외/제약: 광고 네트워크 차단은 하지 않으며 Safari 콘텐츠 차단기(AdGuard for Safari/Mini 등) 영역이다. 기존 localStorage에 남은 `blockYtAds`ㆍ`adSkipClick`ㆍ`adFastMute`ㆍ`adHideSlots`ㆍ`ytTweaks.cfgRev.v1` 키는 읽지 않고 무시한다.

## 배경 (사용자 Safari 실기)
- v2.8.33 세부 옵션 분리 후 ① `adSkipClick` ON + `adFastMute` ON → 스킵 시 차단 화면 간헐 표시, ② `adFastMute` OFF + `adSkipClick` ON → 광고 정상 재생 중 차단 메시지, ③ 마스터 ON + 세부 모두 OFF → 정상 재생ㆍ수동 스킵 확인.
- v2.8.34 기본값(마스터 ON + 슬롯 CSS만 ON)에서도 차단 메시지가 계속 보고됨.
- 사용자 지시: "빼자 .. 막혔다" → 광고 처리 코드ㆍ옵션 전부 제거.

## 구현
- `CFG_DEFAULTS`에서 `blockYtAds`ㆍ`adSkipClick`ㆍ`adFastMute`ㆍ`adHideSlots` 삭제, 관련 주석 정리.
- `CFG_REV`ㆍ`CFG_REV_KEY`ㆍ`cfgMigrate()` 삭제(광고 마이그레이션 전용이었음).
- 광고 자동 처리 함수군(`adStyleVisible`ㆍ`adClickEl`ㆍ`adClickVisible`ㆍ`adIsSkipLabel`ㆍ`adClickSkipText`ㆍ`adClickSkip`ㆍ`adRestore`ㆍ`adScheduleRecheck`ㆍ`adRestoreMuteFast`ㆍ`adTick`)과 관련 변수ㆍ`setInterval(adTick, 250)` 삭제. `adBoxVisible`은 `isAdPlaying()`에서 쓰므로 유지.
- `dsCss()`의 광고 슬롯 CSS 블록 삭제. `⚙` 패널 `YouTube 광고` 섹션 삭제. `@description`에서 "YouTube 광고 자동 건너뛰기" 제거.
- `@version`ㆍ패널 헤더ㆍ로드 로그 `2.8.35`.

## 검증
- `node --check src/youtube-tweaks.user.js` PASS.
- `_workspace/yt-ad-test/test.js` 제거 검증으로 교체 PASS.
- `_workspace/yt-shorts-settings-test/test.js` PASS (광고 섹션ㆍ광고 CSSㆍ광고 키 없음, Shorts `⚙` 유지).
- `_workspace/yt-embed-test/test.js` 54/54 PASS (임베드 키 13 → 9개), `yt-premium-test` 22/22, `yt-product-pill-test` 11/11, `yt-shorts-shop-test` 13/13 PASS.
- 사용자 Safari 실기: 광고 정상 재생, 수동 스킵 후 본편 재생.

## [NEXT]
- 사용자 Safari에서 v2.8.35 반영 후 광고 영상 재생 시 차단 화면이 뜨지 않는지 확인.

## 결과
- v2.8.35 PR 머지 예정.
