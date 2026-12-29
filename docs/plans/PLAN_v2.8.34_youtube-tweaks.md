# PLAN v2.8.34 — youtube-tweaks: anti-adblock 원인 옵션 기본 OFF + 마이그레이션 rev 3

## 변경 1줄
Safari 실기에서 YouTube anti-adblock 차단 화면 유발 원인으로 확인된 `adSkipClick`(스킵 버튼 자동 클릭)ㆍ`adFastMute`(음소거 + 16배속)을 기본 OFF로 내리고, 기존 저장 설정도 `CFG_REV` 3 마이그레이션으로 1회 OFF로 전환한다.

## 영향 3줄
- 참조 지점: `src/youtube-tweaks.user.js`의 `CFG_DEFAULTS`ㆍ`CFG_REV`ㆍ`cfgMigrate`ㆍ설정 패널 YouTube 광고 툴팁ㆍ`@version`/패널/로드 로그, `docs/youtube-tweaks.md`, `docs/CHANGELOG.md`, `_workspace/yt-ad-test/test.js`, `_workspace/yt-shorts-settings-test/test.js`, `_workspace/yt-embed-test/test.js`.
- 정본/규칙: `docs/youtube-tweaks.md`, `AGENTS.local.md` §8(`@version` 2.8.34 ↔ PLAN v2.8.34), ES5-style `var`ㆍ`@grant none` 유지, 마스터 `blockYtAds`와 `adHideSlots` 기본값 유지.
- 예외/제약: 두 옵션의 코드 경로는 삭제하지 않고 사용자가 패널에서 직접 켤 수 있게 유지한다. 마이그레이션은 rev 3 미만에서 한 번만 실행된다.

## 원인 확정 (사용자 Safari 실기)
- `adSkipClick` ON + `adFastMute` ON → 광고 스킵 시 차단 화면 간헐 표시.
- `adFastMute` OFF + `adSkipClick` ON → 광고 정상 재생 중 중간에 차단 메시지 표시.
- 마스터 ON + 세부 옵션 3종 모두 OFF → 광고 정상 재생, 직접 스킵 시 본편 재생(차단 없음).
- ⇒ 합성 자동 클릭과 16배속 재생이 원인이며 슬롯 CSS 숨김은 원인이 아님.

## 구현
- `CFG_DEFAULTS`: `adSkipClick: false`, `adFastMute: false`, `adHideSlots: true` 유지. `blockYtAds: true` 유지.
- `CFG_REV = 3`: rev < 2에서 `blockYtAds=true`, rev < 3에서 `adSkipClick=false`ㆍ`adFastMute=false`로 1회 저장(로그 `migrate rev N -> 2 ...`, `migrate rev N -> 3 ...`).
- 설정 패널 툴팁: 자동 클릭ㆍ16배속이 차단 화면을 유발할 수 있어 기본 OFF임을 명시.
- `@version`ㆍ패널 헤더ㆍ로드 로그 `2.8.34`.

## 검증
- `node --check src/youtube-tweaks.user.js` PASS.
- `_workspace/yt-ad-test/test.js` **51/51 PASS** (기본값 OFFㆍrev 0→3ㆍrev 2→3 마이그레이션ㆍrev 3 수동 opt-in 케이스 추가).
- `_workspace/yt-shorts-settings-test/test.js` **16/16 PASS** (패널 기본 체크 상태 검증 추가).
- `_workspace/yt-embed-test/test.js` **54/54**, `yt-premium-test` **22/22**, `yt-product-pill-test` **11/11**, `yt-shorts-shop-test` **13/13** PASS.
- 사용자 Safari 실기: 마스터 ON + 자동 클릭/16배속 OFF에서 광고 정상 재생ㆍ수동 스킵 후 본편 재생 확인.

## [NEXT]
- 사용자 Safari에서 새 버전 반영 후 기본 상태로 광고 영상 재생 확인(차단 화면 미표시). 

## 결과
- v2.8.34 PR 머지 예정.
