# CHANGELOG

## 2027-01-02 — page-menu UI 표시 언어(한국어ㆍEnglishㆍ日本語) (global-context-menu v0.1.61)

- **요청**: 목적 언어를 영어ㆍ일본어로 바꿔도 화면의 UI 문구는 한국어로 고정되던 문제를 해결하기 위해 표시 언어를 직접 고를 수 있게 추가("영어나 일본어로 변경 해도 화면에 보이는 건 한글로 일본어로 번역…").
- **변경**: `src/page-menu.user.js` — 설정 `bridge.uiLang`(기본 `ko`, `ko`ㆍ`en`ㆍ`ja` 외 값은 `ko` 보정)ㆍ`UI_LANGS`ㆍ`I18N`(`en`ㆍ`ja` 각 323키, 한국어 원문 키 + `{name}` 플레이스홀더)ㆍ`tr()`ㆍ`uiLang()`ㆍ`targetLangName()` 추가. 목적 언어 표시 이름도 표시 언어를 따름(`TARGET_LANGS`의 en/ja 이름). 설정 패널 최상단 `표시 언어` 섹션(변경 즉시 미리보기, 저장 시 전체 반영, 닫으면 되돌림) 추가. 메뉴 라벨ㆍ단축키 라벨/힌트ㆍ설정 패널(제목ㆍ섹션ㆍ항목ㆍ힌트ㆍ버튼ㆍ셀렉트 옵션ㆍ엔진 설명/경고ㆍ연결 확인ㆍ공급자 편집ㆍ용어집ㆍ모바일 프리셋ㆍ자동 번역 사이트)ㆍ상태바ㆍ토스트ㆍ확인 대화상자ㆍ읽기 모드ㆍ모바일 창 도구 모음ㆍ엔진 오류 안내를 `tr()` 경유로 전환. 한국어 전용 후처리ㆍ용어집 프리셋ㆍ내부 프롬프트ㆍ콘솔 로그ㆍ`'몰렸'` 내부 판별(대신 `rateLimited` 플래그)은 번역 대상에서 제외. `@version`ㆍ`VERSION` `0.1.61`.
- **검증**: `node --check` PASS / 신규 `_workspace/gctx-test/i18n-test.js` **30/30** (기본 ko 불변, 표시 언어 섹션ㆍ옵션 3개, en/ja 미리보기ㆍ저장ㆍ닫기 복귀, 잘못된 `uiLang` 보정, 영어/일본어 메뉴ㆍ설정ㆍ엔진 표기ㆍ상태바, `I18N` 키 집합ㆍ플레이스홀더 일치) / `multilang-test.js` 26/26, `oai-test.js` ALL PASS, `autosite-test.js` PASS, `loading-test.js` 19/19, `speed-test.js` 13/13, `shared-engines-test.js` 4/4. Safari 실기 확인은 사용자.
- **문서**: `docs/page-menu.md`, `docs/plans/PLAN_v0.1.61_i18n-ui.md`, `docs/privacy.md`, `docs/troubleshooting.md`, `README.md`, `README.ko.md`.

## 2027-01-02 — page-menu 번역 목적 언어 다국어화 (global-context-menu v0.1.60)

- **요청**: 번역 목적 언어를 한국어 외에도 고를 수 있게 다국어화. 기본값과 기본 UI는 한국어 유지("물론 기본은 한국어지").
- **변경**: `src/page-menu.user.js` — `TARGET_LANGS` 카탈로그(16개 언어: `ko`·`en`·`ja`·`zh-Hans`·`zh-Hant`·`es`·`fr`·`de`·`it`·`pt`·`ru`·`vi`·`th`·`id`·`ar`·`hi`, 엔진별 `google`/`edge`/`papago`/`zenchat`/`apple` 코드와 프롬프트 이름), 설정 `bridge.targetLang`(기본 `ko`, 모르는 값 보정). 엔진 요청 동적화 — Google `tl=`, Edge `to=`, Papago `target=`, ZenChat/Apple `{ target }` 전달. AppleㆍZenChat 은 `ko` 전용, Papago 는 `ar`ㆍ`hi` 미지원으로 표시하고 미지원 조합은 실행 전 토스트로 안내(자동 번역 포함). GoogleㆍPapago 의 같은 언어 문단 건너뛰기를 목적 언어 기준으로 일반화. OpenAI 호환 시스템 프롬프트 목적 언어 동적화 및 원문 언어 선택을 16개 언어로 확장. 한국어 전용 후처리(조사 교정ㆍ상대시간 마스킹/복원ㆍ부정어 대조 표시ㆍ수집 단계 한국어 문단 제외)를 `isKoTarget()` 일 때만 동작하게 gate. 캐시 키에 목적 언어 포함. 메뉴 라벨 동적화(`<목적 언어>로 번역`, 기본 한국어 유지). 설정에 `번역 언어` 섹션(목적 언어 selectㆍ원어명 병기ㆍ모드 안내)과 엔진 선택지 지원 범위 표시ㆍ미지원 경고 추가. `@version`ㆍ`VERSION` `0.1.60`.
- **검증**: `node --check` PASS / `_workspace/gctx-test/multilang-test.js` **26/26** (설정 UIㆍ언어별 target 매핑ㆍ같은 언어 건너뛰기ㆍ한국어 문단 비제외ㆍ캐시 키 분리ㆍ미지원 엔진 사전 안내ㆍOAI 프롬프트) / 기존 `oai-test.js` ALL PASS, `autosite-test.js` PASS, `loading-test.js` 19/19, `speed-test.js` 13/13, `shared-engines-test.js` 4/4. Safari 실기 확인은 사용자.
- **문서**: `docs/page-menu.md`, `docs/plans/PLAN_v0.1.60_multilang.md`, `docs/privacy.md`, `docs/troubleshooting.md`, `README.md`, `README.ko.md`.

## 2027-01-02 — page-menu OpenAI 호환 공급자 다중 모델·공급자-모델 엔진 재설계 (global-context-menu v0.1.59)

- **요청**: v0.1.58의 `openai` 고정 엔진ㆍ`oaiActive` 이원 선택ㆍ하드코딩 샘플(NVIDIA NIMㆍoMLX)을 없애고, 공급자마다 `/models`에서 사용자가 고른 모델을 여러 개 저장한 뒤 **`공급자 이름 - 모델` 조합을 하나의 번역 엔진 항목**으로 선택ㆍ관리. 기본 공급자 목록은 비어 있고 샘플ㆍ프리셋 없음.
- **변경**: `src/page-menu.user.js` — 공급자 스키마 `{ id, name, url, key, src, models }`(모델 배열 기본 `[]`, 최대 50개, 저장 시 최소 1개, 공급자 최대 20개), 엔진 참조를 내장 id 또는 `oai:<providerId>:<encodeURIComponent(modelId)>` 로 통일(`ENGINE_IDS`에서 `openai` 제거, `bridge.oaiActive` 제거), 엔진ㆍ사이트별 select를 `기본 엔진`/`OpenAI 호환 공급자` optgroup과 `공급자 이름 - 모델` 항목으로 재구성. 공급자 추가/편집 오버레이(`/models` 수동 호출ㆍ0개 자동 선택 없음ㆍ다중 체크ㆍ`모델 다시 불러오기` 시 기존 체크 유지ㆍ편집 시 저장 모델만 표시ㆍ`모델을 하나 이상 선택하세요`ㆍ`연결 확인`ㆍ2단계 삭제 확인)와 전용 공급자 섹션 추가. v0.1.58 `model`→`models` 마이그레이션, 키ㆍ모델 모두 빈 잔여 항목 제거, `openai`+`oaiActive`→유효 참조 또는 `google`, 내장 id 충돌 보정, 공급자/모델 삭제 시 전역/사이트 override 보정. 요청은 공급자별 모델로 `/chat/completions`(Bearer는 키가 있을 때만, 캐시 키에 공급자 idㆍ모델ㆍ주소 포함), `oai` 배치 상한(40노드/4,000자)ㆍ동시성 설정 키를 공급자-모델 참조에도 적용. `@version`ㆍ`VERSION` `0.1.59`.
- **검증**: `node --check` PASS / `_workspace/gctx-test/oai-test.js` ALL PASS / `autosite-test.js` PASS / `loading-test.js` 19/19 / `speed-test.js` 13/13 / `shared-engines-test.js` 4/4. Safari 실기 확인은 사용자.
- **문서**: `docs/page-menu.md`, `docs/plans/PLAN_v0.1.59_global-context-menu.md`, `docs/privacy.md`, `docs/troubleshooting.md`, `README.md`, `README.ko.md`.
- **비고**: v0.1.58은 설계 오류로 폐기하고 같은 기능을 v0.1.59로 다시 구현했다(아래 v0.1.58 항목은 이력).

## 2027-01-01 — page-menu OpenAI 호환 공급자 목록(추가·편집·삭제, 샘플 NVIDIA NIM·oMLX) (global-context-menu v0.1.57 → v0.1.58)

- **요청**: OpenAI 호환 공급자를 추가할 수 있게 하고 샘플로 NVIDIA NIM과 oMLX를 제공. 특정 공급자를 고정하지 않고 사용자가 공급자를 추가ㆍ편집ㆍ삭제ㆍ선택. 모델 목록을 불러와 고른 모델 하나만 다시 불러오기 전까지 표시.
- **변경**: `src/page-menu.user.js` — 고정 `nim` 엔진을 공급자 목록 엔진 `openai`로 교체. 설정 `bridge.oaiProviders`(공급자별 `{ id, name, url, key, model, src }`, 최대 20개)ㆍ`bridge.oaiActive`, 기본 샘플 NVIDIA NIM(`https://integrate.api.nvidia.com/v1`)ㆍoMLX(`http://127.0.0.1:8000/v1`). https 또는 루프백 http 주소만 허용, 공급자별 `Authorization: Bearer` API 키, `GET /models` 모델 목록 로드ㆍ선택, `POST /chat/completions` 문단 묶음 번역(최대 4개/1,200자, 응답 문단 수 불일치 시 문단별 재시도), 공급자 이름 기반 오류 문구, 캐시 키에 공급자 idㆍ모델ㆍ주소 포함. 설정 UI에 공급자 selectㆍ`추가`ㆍ`삭제`ㆍ샘플 버튼(NVIDIA NIMㆍoMLX)ㆍ공급자별 입력 행. 메뉴ㆍ상태바 라벨은 활성 공급자 이름. v0.1.57 `bridge.nim*` 및 v0.1.56 `omlx*`/engine 값은 샘플 공급자로 이전. `@version`ㆍ`VERSION` `0.1.58`.
- **검증**: `node --check` PASS / `_workspace/gctx-test/oai-test.js --mock-only` 58/58 PASS / `autosite-test.js` PASS / `speed-test.js` 13/13 / `shared-engines-test.js` 4/4 / `loading-test.js` 19/19. Safari 실기 확인은 사용자.
- **문서**: `docs/page-menu.md`, `docs/plans/PLAN_v0.1.58_global-context-menu.md`, `docs/privacy.md`, `docs/troubleshooting.md`, `README.md`, `README.ko.md`.

## 2027-01-01 — page-menu oMLX 제거·NVIDIA NIM(OpenAI 호환) 엔진 + 모델 선택 (global-context-menu v0.1.56 → v0.1.57)

- **요청**: 웹 페이지 번역에서 로컬 oMLX 엔진을 빼고 OpenAI 호환 기능과 NVIDIA NIM을 추가. 모델 목록을 불러올 때 사용할 모델을 선택하고, 선택한 모델만 다시 불러오기 전까지 표시.
- **변경**: `src/page-menu.user.js` — oMLX 상수·설정(`omlx*`)·함수·UI·오류 문구 삭제. 새 엔진 `nim`: 기본 API 주소 `https://integrate.api.nvidia.com/v1`(https·루프백 http만 허용), `Authorization: Bearer` API 키, `GET /models` 모델 목록, `POST /chat/completions` 로 문단을 최대 4개/1,200자씩 묶어 번역(시스템 지시문으로 한국어·`[[GCTX*]]` 자리표시자·문단 빈 줄 보존 요구, 응답 문단 수 불일치 시 문단별 재시도). 설정 UI에 NIM 주소·API 키·`모델 불러오기`(목록 select, 선택 후 선택 모델만 표시)·원문 언어·연결 확인. 저장된 `omlx` 엔진 값은 구글 기본값으로 보정(이전 안 함). `@version`·`VERSION` `0.1.57`.
- **검증**: `node --check` PASS / `_workspace/gctx-test/nim-test.js` PASS / `autosite-test.js` PASS / 기타 gctx 회귀 PASS. Safari 실기 확인은 사용자.
- **문서**: `docs/page-menu.md`, `docs/plans/PLAN_v0.1.57_global-context-menu.md`, `README.md`, `README.ko.md`.

## 2026-12-29 — YouTube 광고 자동 처리 제거 (youtube-tweaks v2.8.34 → v2.8.35)

- **요청**: v2.8.34에서 자동 클릭ㆍ16배속을 기본 OFF로 내렸는데도 광고 차단 메시지가 계속 뜨자 사용자가 "빼자 .. 막혔다"고 지시.
- **원인**: Safari 실기에서 광고 개입 동작(합성 스킵 클릭ㆍ음소거+16배속ㆍ광고 슬롯 CSS 숨김) 모두 YouTube anti-adblock 차단 화면을 유발하는 것으로 확인. 마스터만 켜고 세부 옵션을 전부 꺼도 차단이 보고됨.
- **변경**: `src/youtube-tweaks.user.js`에서 YouTube 광고 자동 처리 일체를 삭제 — `blockYtAds`ㆍ`adSkipClick`ㆍ`adFastMute`ㆍ`adHideSlots` 설정/기본값, `CFG_REV` 마이그레이션, 광고 스킵 클릭ㆍ음소거/16배속 `adTick` 로직, 광고 슬롯 CSS, `⚙ → YouTube 광고` 패널 섹션, `@description` 문구. `@version`ㆍ패널ㆍ로드 로그 `2.8.35`. `isAdPlaying()` 가드는 자막ㆍ화질 보호용으로 유지.
- **검증**: `node --check` PASS / `_workspace/yt-ad-test/test.js` 제거 검증으로 교체 PASS / `_workspace/yt-shorts-settings-test/test.js` PASS(YouTube 광고 섹션ㆍ광고 CSS 없음, Shorts `⚙` 유지) / `_workspace/yt-embed-test/test.js` **54/54**(임베드 키 9개), `yt-premium-test` **22/22**, `yt-product-pill-test` **11/11**, `yt-shorts-shop-test` **13/13** PASS / 사용자 Safari 실기로 광고 정상 재생ㆍ수동 스킵 확인.
- **문서**: `docs/youtube-tweaks.md`, `docs/privacy.md`, `README.md`, `README.ko.md`, `docs/plans/PLAN_v2.8.35_youtube-tweaks.md`.

## 2026-12-29 — YouTube anti-adblock 원인 옵션 기본 OFF (youtube-tweaks v2.8.33 → v2.8.34)

- **요청**: v2.8.33에서 광고 옵션을 하나씩 끄며 원인을 확인한 결과, 광고 정상 재생 중에도 차단 메시지가 뜨는 증상 보고.
- **원인 확정**: 사용자 Safari 실기 — ① `adSkipClick` + `adFastMute` ON에서 광고 스킵 시 차단 화면 간헐 표시, ② `adSkipClick`만 ON에서 광고 정상 재생 중 차단 메시지 표시, ③ 마스터만 ON(세부 옵션 모두 OFF)에서 광고 정상 재생ㆍ수동 스킵 후 본편 재생 확인 → **합성 스킵 클릭(`adSkipClick`)과 음소거+16배속(`adFastMute`)이 원인**, 슬롯 CSS 숨김은 무관.
- **변경**: `src/youtube-tweaks.user.js` — `adSkipClick`ㆍ`adFastMute` 기본값 `false`(필요 시 패널에서 수동 ON), `adHideSlots` `true` 유지. `CFG_REV` 3 마이그레이션으로 rev 0~2 저장 설정의 두 옵션을 1회 OFF(`blockYtAds`는 rev 2에서 1회 ON 유지). 패널 툴팁에 기본 OFF 이유 명시. `@version`ㆍ패널ㆍ로드 로그 `2.8.34`.
- **검증**: `node --check` PASS / `_workspace/yt-ad-test/test.js` **51/51** (기본값 OFFㆍrev 0/2→3 마이그레이션ㆍrev 3 opt-in 추가) / `_workspace/yt-shorts-settings-test/test.js` **16/16** / `yt-embed-test` **54/54**, `yt-premium-test` **22/22**, `yt-product-pill-test` **11/11**, `yt-shorts-shop-test` **13/13** PASS / 사용자 Safari 실기로 기본 상태 정상 광고 재생 확인.
- **문서**: `docs/youtube-tweaks.md`, `docs/plans/PLAN_v2.8.34_youtube-tweaks.md`.

## 2026-12-29 — YouTube 광고 처리 옵션 분리 + Shorts 설정 버튼 (youtube-tweaks v2.8.32 → v2.8.33)

- **요청**: YouTube anti-adblock 차단("YouTube 서비스 약관을 위반하는 광고 차단 프로그램") 원인을 찾기 위해 광고 처리 동작을 하나씩 끌 수 있게 분리하고, 차단 화면에서도 설정에 접근할 수 있도록 Shorts에 `⚙` 설정 버튼 추가.
- **원인 가설**: `blockYtAds`(v2.8.31부터 기본 ON)의 ① 음소거+16배속 ② 합성 스킵 클릭 ③ 광고 슬롯 CSS 숨김 중 하나 이상이 YouTube anti-adblock 감지 신호로 작동. 네트워크 차단은 사용하지 않음.
- **변경**: `src/youtube-tweaks.user.js` — `adSkipClick`(스킵 버튼 자동 클릭)ㆍ`adFastMute`(음소거 + 16배속)ㆍ`adHideSlots`(광고 슬롯 CSS 숨김) 세부 옵션 추가(모두 기본 `true`, 기존 저장 설정은 그대로 유지). `adTick()`에서 옵션별로 동작을 분리하고, 광고 도중 `adFastMute`를 끄면 원래 속도ㆍ음량을 즉시 복원. 설정 패널 `YouTube 광고` 섹션에 마스터 + 세부 체크박스 3종(임베드 패널 포함). `ensureSettingsButton()`에서 Shorts 제외 조건을 없애 SPA 이동 시 현재 플레이어에 버튼을 다시 붙임. `@version`ㆍ패널ㆍ로드 로그 `2.8.33`.
- **검증**: `node --check` PASS / `_workspace/yt-ad-test/test.js` **43/43** (세부 옵션 개별 OFF 4케이스 추가) / `_workspace/yt-shorts-settings-test/test.js` **15/15** (Shorts `⚙`ㆍ설정 패널ㆍ토글 저장) / `_workspace/yt-embed-test/test.js` **54/54**, `yt-premium-test` **22/22**, `yt-product-pill-test` **11/11**, `yt-shorts-shop-test` **13/13** PASS. Safari 실기 확인은 사용자.
- **문서**: `docs/youtube-tweaks.md`, `docs/plans/PLAN_v2.8.33_youtube-tweaks.md`.

## 2026-12-29 — 저장소 공개 전환 및 문서 보강

- **공개 전환**: 저장소를 Public으로 전환하고 GitHub descriptionㆍtopics(`safari`, `safari-extension`, `userscripts`, `macos`, `youtube`, `page-translation`, `reader-mode`, `context-menu`, `popclip`, `page-zoom`, `ad-hider` 등)를 보강.
- **문서**: `README.md`ㆍ`README.ko.md`에 Userscripts 앱이 필요한 이유, 단계별 설치법, 스크립트별 사용법ㆍ단축키ㆍ설정ㆍ네트워크/권한 요약, 개발ㆍ라이선스 섹션 추가. `docs/install.md`(설치 가이드), `docs/privacy.md`(개인정보ㆍ네트워크), `docs/troubleshooting.md`(문제 해결), `docs/README.md`(문서 목차), `CONTRIBUTING.md` 신설. 각 `docs/<스크립트>.md` 맨 위에 `빠른 시작` 섹션 추가.
- **라이선스**: MIT `LICENSE` 파일 추가(스크립트 헤더의 `@license MIT`와 일치).
- **메타데이터**: `page-menu`ㆍ`selection-popbar`ㆍ`page-zoom`ㆍ`gadgetcut-picjson`의 `@description`을 기능에 맞게 보강(동작 변경 없음, `@version` 유지).
- **정리**: `AGENTS.local.md`는 로컬 에이전트 전용 규칙으로 Git 추적에서 제외(`.gitignore` 추가, 로컬 파일 유지). `PLAN_docs_public-release.md` 추가.
- **검증**: `node --check src/*.user.js` 6개 PASS, 전체 Git 히스토리 비밀키 패턴 스캔 결과 없음. Safari 실기 확인은 사용자.

## 2026-12-29 — Reddit 배너 이미지 설정 UI 오탐 수정 (hider v0.1.9 → v0.1.10)

- **요청**: Reddit 프로필 설정(`reddit.com/settings/profile`)의 `배너 이미지` 설정 UI가 `hider` ON에서 보이지 않음.
- **원인**: v0.1.9의 `hasAdTagName()`이 태그명 세그먼트를 `AD_TOKEN_RE`로 검사해 `banner`·`promo`까지 광고 토큰으로 취급 → Reddit의 `faceplate-banner`·`shreddit-profile-banner`·`banner-controller`·`rpl-alert-banner` 같은 일반 UI 커스텀 엘리먼트가 `data-bah="ad-element"`로 숨겨짐.
- **변경**: `src/hider.user.js` — `hasAdTagName()`이 `data-*` 마커와 같은 `AD_STRICT_TOKEN_RE`(`ad`·`ads`·`advert`·`advertisement`·`advertising`·`sponsor`·`promoted` 등)만 태그 토큰으로 인정. `shreddit-ad-post`·`shreddit-comments-page-ad` 등 실제 광고 엘리먼트는 계속 숨김. `@version`·`VERSION` 0.1.10, `@grant none` 유지.
- **검증**: `node --check src/hider.user.js` PASS / `_workspace/bah-test/reddit-test.js` **15/15 PASS**(`shreddit-profile-banner`·`faceplate-banner`·`banner-controller`·`rpl-alert-banner` 유지 회귀 추가, `shreddit-ad-post`·지연 광고 숨김 유지). Safari 실기 확인은 사용자.
- **문서**: `docs/hider.md`, `docs/plans/PLAN_v0.1.10_hider.md`.

## 2026-12-28 — YouTube 가이드 섹션 통째 숨김 수정 (youtube-tweaks v2.8.31 → v2.8.32)

- **요청**: YouTube 업데이트 후 스크립트(Safari 확장) ON 시 YouTube 레이아웃이 깨지고, 스크립트 해제 시 정상으로 보임.
- **원인**: `DS_PR_HOSTS`에 `ytd-guide-section-renderer`가 포함돼 새 YouTube 사이드바 섹션 안에 `프리미엄으로 가입하세요` 항목이 섞이면 `dsPromoHit()`이 섹션 컨테이너 전체를 `display:none` 처리 → 왼쪽 가이드 섹션(홈·구독 등)이 통째로 사라지고 본문이 밀림.
- **변경**: `src/youtube-tweaks.user.js` — `DS_PR_HOSTS`에서 `ytd-guide-section-renderer` 제거, `dsPromoHit()`에 `ytd-guide-section-renderer`·`ytd-guide-renderer` 가드 추가(컨테이너는 절대 숨기지 않음, 프리미엄 항목만 숨김). `@version`·패널 버전·로드 로그 `2.8.32`. `@grant none`·ES5 스타일 유지.
- **검증**: `node --check` PASS / `_workspace/yt-premium-test/test.js` **22/22** (가이드 섹션 컨테이너 표시 회귀 케이스 추가) / `yt-ad-test` **33/33**, `yt-embed-test` **54/54**, `yt-product-pill-test` **11/11**, `yt-shorts-shop-test` **13/13** PASS.
- **문서**: `docs/youtube-tweaks.md`, `docs/plans/PLAN_v2.8.32_youtube-tweaks.md`.

## 2026-12-28 — 스크립트 이름·파일명 정리, media-extractor 제거 (메타데이터)

- **요청**: 스크립트 이름을 짧고 기능에 맞게 정리하고, Userscripts 팝업에서 모두 `[Ethan Lee]` 접두사로 묶어 표시. `media-extractor`는 삭제.
- **이름 변경**:
  - `banner-ad-hider` → `hider` (`@name [Ethan Lee] Hider`, `@namespace safari-userscript-hider`)
  - `youtube-fixed-resolution` → `youtube-tweaks` (`@name [Ethan Lee] YouTube Tweaks`, `@namespace safari-userscript-youtube-tweaks`)
  - `global-context-menu` → `page-menu` (`@name [Ethan Lee] Page Menu`, `@namespace safari-userscript-page-menu`)
  - `gadgetmaker-pick` → `gadgetcut-picjson` (`@name [Ethan Lee] GadgetCut PicJson`, `@namespace safari-userscript-gadgetcut-picjson`)
  - `page-zoom` → `@name [Ethan Lee] Page Zoom`, `selection-popbar` → `@name [Ethan Lee] Selection Popbar`
  - `src/`·`docs/` 파일명과 README 연결도 함께 변경. 과거 `docs/plans/*`·CHANGELOG 이력은 보존.
- **삭제**: `src/media-extractor.user.js`·`docs/media-extractor.md`, README 표 항목 제거.
- **유지**: 동작·저장 키(`gctx.cfg.v1`, `bah.manual.v1`, `youtube` localStorage 등)·`@version`·`@grant` 변경 없음. 설정은 사이트 `localStorage` 기반이라 파일명 변경 후에도 유지.

## 2026-12-28 — 하단 상태바 번역 엔진 표시 (global-context-menu v0.1.56)

- **요청**: 하단 상태바(`번역됨 · 확인 2  원문 보기`)에 번역 엔진도 표시.
- **변경**: `statusDone()` → `번역됨 · <엔진>`(원문 유지·같이 보기·확인 문구는 기존 순서), `statusProgress()` → `번역 중… n/m · <엔진>`. 사이트별 엔진 override(v0.1.55)가 있으면 그 라벨을 표시. `@version`·`VERSION` 0.1.56.
- **검증**: `node --check` PASS / `autosite-test.js` 41 PASS(전역 젠챗·사이트별 애플 라벨) / 회귀 `speed-test`·`shared-engines`·`loading`·`menu-meta*` PASS. Safari 실기 확인은 사용자.
- **문서**: `docs/global-context-menu.md`, `docs/plans/PLAN_v0.1.56_global-context-menu.md`.

## 2026-12-28 — 자동 번역 사이트별 엔진 선택 (global-context-menu v0.1.55)

- **요청**: 자동 번역 사이트 추가 기능에서 사이트마다 번역 엔진을 고를 수 있게.
- **변경**:
  - `autoSiteEngines` 매핑(`{ "note.com": "edge" }`) 추가 — `autoSites` 등록 호스트 중 유효한 엔진만 저장, 미지정/삭제 사이트는 전역 `bridge.engine`.
  - `autoSiteHost()` 가 하위 도메인 포함 가장 구체적인 등록 호스트를 찾고, `engineId()` 가 해당 사이트의 지정 엔진을 우선(자동·수동 번역 모두, 메뉴 라벨도 반영).
  - 설정 `사이트 자동 번역` 목록 각 행에 엔진 `<select>`(기본 (전역 엔진) + 구글·엣지·파파고·젠챗·애플·oMLX) 추가. 삭제 시 매핑 정리.
  - `@version`·`VERSION` 0.1.55.
- **검증**: `node --check` PASS / `autosite-test.js` 40 PASS / 회귀 `speed-test.js`·`shared-engines-test.js`·`loading-test.js`·`menu-meta*`·`translate-units.js`·`omlx-test.js --mock-only` PASS. Safari 실기 확인은 사용자.
- **문서**: `docs/global-context-menu.md`, `docs/plans/PLAN_v0.1.55_global-context-menu.md`.

## 2026-12-28 — 뷰포트 우선 파이프라인 (global-context-menu v0.1.54)

- **요청**: note.com 긴 글에서 보이는 그룹 1개가 느릴 때 남은 워커가 놀던 "단계 사이 장벽" 제거.
- **변경**: `translateNodes()`에서 oMLX를 제외한 엔진은 `allGroups`(보이는 그룹 먼저 + 나머지)를 단일 큐로 `runGroups()` 1회 실행. 큐 순서로 보이는 그룹을 항상 먼저 배정하고 빈 워커가 나머지 그룹을 당겨 쓴다. oMLX는 기존 2단계 장벽 유지. 동시성 상한(구글·엣지 4, 기타 1, oMLX 2)과 실패 분할 재시도·중단 경로는 그대로. `@version`·`VERSION` 0.1.54.
- **검증**: `node --check` PASS / `speed-test.js` 13/13(파이프라인 동시 출발 검증 추가) / `shared-engines-test.js` 4/4 / `omlx-test.js --mock-only` PASS / `autosite-test.js` PASS. note.com 긴 글 실 A/B(실 Google, WebKit): v0.1.53 1,052/1,009ms → v0.1.54 920/992ms(스파이크 없는 회차). Safari 실기 확인은 사용자.
- **문서**: `docs/global-context-menu.md`, `docs/plans/PLAN_v0.1.54_global-context-menu.md`.

## 2026-12-28 — 페이지 번역 속도 개선 + 타 엔진 확장 (global-context-menu v0.1.51 → v0.1.53)

- **요청**: `global-context-menu` 웹 번역 속도 개선 후보(뷰포트 우선·그룹 동시성·배치 상한·숨김 노드 제외·캐시 상한·분할 재시도)를 모두 구현해 실제 구글 엔드포인트로 baseline과 A/B 테스트하고, 빠르면 실사용으로 확정한 뒤 엣지·파파고·애플·oMLX에도 확장.
- **변경**:
  - **뷰포트 우선**: `VIEWPORT_FIRST` 로 oMLX 전용이던 2단계 번역(보이는 문단 먼저 → 나머지)을 전체 엔진으로 확장. 한 배치에 들어가는 짧은 페이지는 분할하지 않고 1요청 유지.
  - **동시성·배치**: `TR_PARALLEL.google/edge` 2→4, `BATCH_LIMITS.google/edge` 40노드/4,000자 → 80노드/8,000자. 파파고·애플·ZenChat은 동시성 1 유지(업스트림 민감), oMLX는 2 유지.
  - **분할 재시도**: `googleOne`/`edgeOne` 이 응답 개수 불일치·HTTP 오류·네트워크 실패 시 그룹을 절반으로 재귀 분할(깊이 2). 429는 재시도하지 않고 그대로 전파.
  - **숨김 노드 제외**: `trHiddenCheck()` 가 `display:none`·`visibility:hidden/collapse`·닫힌 `details`·크기 0(`getClientRects()` 없음) 노드를 수집에서 제외. `trHiddenParents` 로 숨겨서 건너뛴 부모를 추적하고 observer의 `class`/`style`/`hidden`/`open` 속성 변화가 그 부모를 포함할 때만 `scheduleScan()` → 동적 노출 복구 + 불필요 재수집 방지.
  - **캐시 상한**: `CACHE_MAX` 400 → 2,000.
  - `@version`·`VERSION`을 `0.1.53`으로. 버전 0.1.52는 작업 트리의 사용자 PLAN(`PLAN_v0.1.52_quality-compare.md`)과 겹쳐 건너뜀. `@grant`·`@inject-into content`·네트워크 차단 없음 유지.
- **실측 A/B** (Playwright WebKit, 실 translate.googleapis.com / edge.microsoft.com, 360문단·뷰포트 22문단, 실패 0):
  - 구글: baseline 첫 화면 379ms·전체 1,765ms·요청 11 → 후보 342ms·748ms·6 (1회차 baseline 전체 5,538ms → 후보 619/676ms).
  - 엣지: baseline 508ms·1,754ms·11 → 후보 485ms·994ms·6. 엣지 80항목(9,351자) 실호출 200 OK.
- **검증**: `node --check` PASS · `speed-test.js` 12/12 · `shared-engines-test.js` 4/4 · `google-live.js` PASS · `omlx-test.js` 46/46 · `autosite-test.js` PASS · `papago-check.js` PASS · `apple-check.js` SKIP(브리지 꺼짐) · 회귀(translate-units·quality-pack·corpus-check·loading-test·token-tail·inline-code·menu-meta·menu-meta-state) 모두 PASS. Safari 실기 미확인(사용자 확인 대기).
- **문서**: `docs/global-context-menu.md`, `docs/plans/PLAN_v0.1.53_global-context-menu.md`.

## 2026-12-27 — Reddit 커스텀 엘리먼트 광고 감지 (banner-ad-hider v0.1.8 → v0.1.9)

- **요청**: `https://www.reddit.com/r/opencode/comments/1yty7u9/iceman_more_like_claude_man/` 본문과 댓글 입력창 사이에 Airbnb 숙소 등록 프로모션 카드가 노출된다. 스크린샷에는 `광고`/`Promoted` 배지 없이 일반 카드처럼 보인다.
- **진단**: Reddit Shreddit은 광고를 `shreddit-ad-post`·`shreddit-comments-page-ad`처럼 태그명 세그먼트에 `ad`가 들어간 커스텀 엘리먼트로 렌더링한다. v0.1.8은 클래스/속성/iframe 선택자, 배지 텍스트, id/class 토큰만 검사해 태그명 기반 광고를 놓쳤다. Reddit 실페이지는 JS 챌린지로 headless WebKit에서 광고 DOM을 직접 캡처하지 못했다.
- **변경**:
  - `hasAdNameTokens()`·`hasAdTagName()`·`hasAdDataMarker()` 추가 — 하이픈 태그명 세그먼트와 `data-testid`/`data-test-id`/`data-before-content`/`data-ad-type` 값의 광고 토큰을 사이트명 하드코딩 없이 검사. `my-address-card`(`address`), `shreddit-post`, `[data-testid="read-more"]`, `[data-before-content="comments"]`는 오탐하지 않는다.
  - `scanAdCustomElements(root)`를 `processAuto()`에 연결 — `shreddit-ad-post`, `shreddit-comments-page-ad` 등 후보를 `data-bah="ad-element"`로 숨기고 빈 래퍼를 정리. `main`/`[role="main"]`을 품은 레이아웃 래퍼는 제외.
  - `isAdLike()`는 `hasAdNameTokens()`를 사용하도록 공용화. `@version`·`VERSION`을 `0.1.9`로, `@description` 갱신. `@grant none`·단일 파일 Plain JS·DOM 화면 숨김만(네트워크 차단 없음) 유지.
- **문서**: `docs/banner-ad-hider.md`, `docs/plans/PLAN_v0.1.9_banner-ad-hider.md`.
- **검증**: `node --check` 통과 / `_workspace/bah-test/test.js` **116 PASS / 9 FAILED** — Reddit Shreddit 모의 DOM 11/11 PASS(`shreddit-ad-post`·`shreddit-comments-page-ad`·`data-testid="ad-slot"`·`data-before-content="advertisement"`·지연 추가 `shreddit-ad-post` 숨김, `shreddit-post`·`data-before-content="comments"`·`my-address-card`·`read-more`·`main` 품은 레이아웃 래퍼 유지, 오류 없음). FAILED 9개는 clien 임시 픽스처 환경 문제(v0.1.8에서도 동일). **Safari 실기 미확인**.

## 2026-12-26 — YouTube 광고 차단 기본 활성화·컴패니언 광고 숨김 (youtube-fixed-resolution v2.8.30 → v2.8.31)

- **요청**: uBlock Origin 없이 userscripts가 광고 차단을 담당한다. YouTube 스크립트(`youtube-fixed-resolution`)에 광고 차단 기능을 넣는다. 시청 페이지 오른쪽 `A Google Antigravity / Experience liftoff` 카드도 광고로 확인돼 차단 대상에 포함한다.
- **진단**: v2.8.24부터 `blockYtAds` 기본값이 OFF였고, 켜져 있어도 광고 슬롯 CSS가 `ytd-action-companion-ad-renderer` 계열(액션 컴패니언 광고)을 덮지 않았다. 기존 저장 설정(`ytTweaks.cfg.v1`)에는 `blockYtAds:false`가 남아 있어 기본값만 바꾸면 기존 사용자에게 적용되지 않는다. headless WebKit의 실제 시청 페이지에는 광고가 송출되지 않아 컴패니언 DOM을 직접 캡처하지 못했고, 공개 필터·알려진 YouTube 렌더러 태그(`ytd-action-companion-ad-renderer`)를 기준으로 보강했다.
- **변경**:
  - `CFG_DEFAULTS.blockYtAds`를 `true`로 복원해 외부 차단기 없이 스크립트가 광고를 처리하게 했다.
  - `localStorage: ytTweaks.cfgRev.v1` 설정 마이그레이션 추가: rev 2 미만이면 저장 설정이 있을 때 `blockYtAds`를 1회 ON으로 바꿔 저장하고(`[YTCfg] migrate rev 0 -> 2 blockYtAds=true`), 이후 패널에서 끄면 유지된다.
  - `blockYtAds` CSS에 `ytd-action-companion-ad-renderer`·`yt-action-companion-ad-renderer` 추가.
  - `⚙` 패널 라벨 `광고 자동 건너뛰기 (기본 ON)`·설명 갱신. `@version`·패널 버전·로드 로그를 `2.8.31`로 갱신. `@grant none`·단일 파일 ES5 스타일·네트워크 차단 없음(DOM/CSS 숨김·스킵 클릭만) 유지.
- **문서**: `docs/youtube-fixed-resolution.md`, `docs/plans/PLAN_v2.8.31_youtube-fixed-resolution.md`.
- **검증**: `node --check` 통과 / `_workspace/yt-ad-test/test.js` **33/33 PASS**(기본 ON 스킵·음소거/고배속·종료 복원, 컴패니언 카드 숨김, OFF 시 카드 표시, `cfgRev` 마이그레이션 1회 ON) / `_workspace/yt-embed-test/test.js` **54/54**, `_workspace/yt-premium-test/test.js` **21/21**, `_workspace/yt-product-pill-test/test.js` **11/11**, `_workspace/yt-shorts-shop-test/test.js` **13/13** PASS / **Safari 실기 미확인**(사용자 확인 필요).

## 2026-12-26 — neverblock 영상 슬라이더·고정 오버레이 재감지 (banner-ad-hider v0.1.7 → v0.1.8)

- **요청**: `https://manko.fun/movie-info/6b23fdc6f9f12b648debf320?series=false` 우하단 `ourdream.ai`/`AISLUTS`/`VIEW MORE` 카드가 v0.1.7에서도 남는다. 사이트 한정이 아니라 광고 주입 방식 기준으로 처리한다.
- **진단**:
  - Safari 콘솔에서 `msg-video-slider-content` 두 인스턴스는 `video-slider`로 숨겨졌는데도 `ourdream.ai` 카드가 남았다. ExoClick neverblock 렌더러는 id/class/style을 랜덤화해 `msg-` 토큰이 없고, 큰 사이트 루트(`#app` 등) 안쪽 깊숙이 들어가 v0.1.7 후보 탐색(`html`/`body` 직속·placeholder 안쪽·`msg-`/`exo-` 토큰 주변)에 걸리지 않는다.
  - 영상 오버레이는 `cursor:pointer` 대신 외부 클릭 링크(`<a href>`)를 가질 수 있고, `video`/컨트롤은 나중에 채워지거나 `right:-426px → 0`처럼 `class`/`style`만 바뀌어 드러날 수 있다. headless WebKit에서는 VAST 요청만 가고 슬라이더가 펼쳐지지 않아 재현되지 않았다.
- **변경**:
  - `addFixedAncestorCandidates()`·`pushFixedMediaAncestors()` — `video`/`iframe`(최대 120개)에서 가장 가까운 `position:fixed` 조상(최대 12단계)을 후보로 수집. `scanFloatingPopups()`는 새로 추가된 `root`와 그 고정 조상(내용만 나중에 채워지는 경우)도 후보에 넣고, 후보 판별을 `hideFloatingCandidates()`로 분리.
  - `isVideoSliderAd()` — 토큰 없는 영상 오버레이도 `video`+닫기+모서리 고정이면 `cursor:pointer` 또는 외부 클릭 링크(`hasExternalAnchorLink()`) 중 하나로 판정. 내부 링크만 있는 사이트 고정 플레이어는 유지.
  - `onMutations()` — `class`/`style` 속성 변경 중 대상이 고정 요소이거나 그 직계 자식일 때만 `pendingAttrScan`을 세워 140ms 디바운스로 `scanFixedMediaOverlays()`(문서 전체 `video`/`iframe` 고정 조상 재검사) 실행. 진행바·애니메이션 등 모든 속성 변경을 전체 스캔하지 않는다.
  - `start()` — observer에 `attributes: true, attributeFilter: ['class', 'style']` 추가, 2초 주기 `scanFloatingPopups(document)` 폴백(`document.hidden` 시 건너뜀). `scheduleScan()` 중복 push 방지.
  - `AD_OVERLAY_MARK_RE`·`AD_OVERLAY_HOLDER_SELECTOR`에 `video-outstream`·`outstream` 토큰·holder 확장. `@version`·`VERSION`을 `0.1.8`로 갱신. `@grant none`·단일 파일 Plain JS·DOM 화면 숨김만(네트워크 차단 없음)·사이트 하드코딩 없음 유지.
- **문서**: `docs/banner-ad-hider.md`, `docs/plans/PLAN_v0.1.8_banner-ad-hider.md`.
- **검증**: `node --check` 통과 / `_workspace/bah-test/test.js` **105 PASS / 9 FAILED** — video-slider·neverblock 검사 12/12 PASS(토큰 없는 랜덤 구조+지연 비디오+`right:-426→0`, 고정 컨테이너+외부 링크/닫기 영상 오버레이, 사이트 고정 플레이어 유지, 페이지 오류 없음). FAILED 9개는 전부 clien 모바일·데스크톱 임시 픽스처에 기대 요소가 빠진 환경 문제로 v0.1.7(HEAD)에서도 동일 실패(HEAD 99 PASS / 15 FAILED). **Safari 실기 미확인**.

## 2026-12-26 — In-Page Push·Video Slider 주입 오버레이 일반 감지 (banner-ad-hider v0.1.6 → v0.1.7)

- **요청**: `https://manko.fun/movie-info/6b2cb220f9f12b648d0bb747?series=false`의 우상단 흰색 알림 카드(`섹스파트너를 찾으세요? / Seoul 에서 섹스하기 가장 좋은 웹사이트`)와 우하단 `VIEW MORE` 성인 이미지/영상 카드를 숨긴다. 이어서 `https://manko.fun/home?page=3` 하단광고와 `https://manko.fun/home?page=4`의 큰 `VIEW MORE` 카드·전면 어두운 오버레이(상단 ×, 중앙 성인 이미지)도 숨긴다. 사이트 한정이 아니라 광고 주입 방식 기준으로 처리한다.
- **진단**:
  - manko.fun은 Adsterra `a.pemsrv.com/ad-provider.js`·`a.magsrv.com/ad-provider.js`를 로드한다. WebKit 재현에서 In-Page Push(zone 5825878) 카드 `div.msg-ipp-container.exo-ipp-container.h-right.v-top`가 placeholder `ins.eas6a97888e42[data-zoneid="5825878"]` 안쪽에 `position:fixed; top:20px; right:20px; width:384px; height:96px; z-index:2147483647; cursor:pointer`로 렌더됐다. 내부는 외부 CDN 이미지 + 제목/설명 + `alt="Close Button"` 닫기 이미지이고 `<a>` 없이 `onclick`으로 이동한다.
  - Video Slider(zone 5824810)는 `div#<랜덤>-msg-video-slider-content`를 `position:fixed; right:-426px; bottom:0; z-index:9999; cursor:pointer`로 화면 밖에 먼저 넣고, 내부에 `video` 컨테이너와 `msg_close` 닫기 SVG를 둔다. provider는 id/class/style을 랜덤화할 수 있다.
  - v0.1.6은 `scanFloatingPopups()` 후보가 `html`/`body` 직속 요소뿐이었고, `isInjectedAdWrapper()`는 빈 src iframe만, `isFloatingAdPopup()`은 외부 `target="_blank"` 앵커+미디어만 허용해 중첩 고정 카드를 놓쳤다.
- **변경**:
  - `AUTO_SELECTORS`에 `ins[data-zoneid]` 추가(Adsterra 등 표준 ad placeholder).
  - `scanFloatingPopups()` — 새로 추가된 서브트리에서 computed `position:fixed` 후보를 수집(`pushFixedCandidates`). 600개 이하 서브트리는 전체를, 큰 서브트리는 `msg-`/`exo-` 토큰 노드와 고정 조상만 검사해 성능 영향 최소화. 초기 스캔에서는 `ins`·위젯 토큰 holder 주변 고정 오버레이도 확인.
  - `isInPagePushAd(el)` — `position:fixed`, `z-index >= 1000`, 소형 카드 크기, 사이트 콘텐츠·내부 사이트 링크 없음 조건에서 외부 이미지+닫기(속성 또는 우상단 소형 아이콘)+`cursor:pointer`+모서리 고정 조합이면 숨김. `msg-ipp`/`exo-ipp` 등 위젯 토큰은 보조 신호로만 사용하고, 전부 랜덤 클래스여도 구조로 감지.
  - `isVideoSliderAd(el)` — 같은 고정 고z-index 조건에서 `video`+닫기+`cursor:pointer`+모서리 고정 또는 위젯 토큰+`video`/닫기/`cursor:pointer` 신호면 숨김(화면 밖 0×0 대기 상태 포함). `video`/`video-slider`는 In-Page Push 판별에서 제외해 로그 이유를 구분. 토큰 보유 시 크기 상한을 적용하지 않고, 토큰 없는 카드는 상한을 가로 720px·세로 760px(뷰포트 90%×85%)로 완화해 세로형 큰 크리에이티브도 잡는다.
  - `isFullpageInterstitialAd(el)` — Fullpage Interstitial 계열 전면 오버레이. `position:fixed`, `z-index >= 1000`, 사이트 콘텐츠·내부 링크 없음, 텍스트 600자 이하 조건에서 표시 중이면 뷰포트 85%×70% 이상 덮고, 위젯 토큰(`ex-over`·`msg-fullpage` 등) 보유 시 닫기/외부 미디어/어두운 배경 중 하나, 토큰 없으면 닫기+외부 미디어+어두운 배경 모두를 요구한다. Adsterra처럼 `display:none`으로 먼저 넣고 class/style만 바꿔 여는 레이어는 토큰+닫기/외부 미디어/자식 구조를 확인해 삽입 시점에 선제적으로 숨긴다. 같은 사이트 이미지 라이트박스·폼 품은 동의 모달·내부 링크 있는 모달은 유지.
  - `@version`·`VERSION`을 `0.1.7`로 갱신, `@description` 갱신. `@grant none`·단일 파일 Plain JS·DOM 화면 숨김만(네트워크 차단 없음)·사이트 하드코딩 없음 유지.
- **진단 보완(page 3/4)**: 원본 제보 스크린샷은 우하단 `VIEW MORE` 영상 슬라이더 카드와 page 4 전면 어두운 인터스티셜을 보여줬으나, 최신 v0.1.7을 주입한 headless WebKit에서는 두 페이지 모두 이미 `HIDDEN 13`으로 깨끗했다. Safari가 수정 전 v0.1.6을 캐시 중일 가능성이 크지만, 전면 인터스티셜 변형을 놓치지 않도록 `isFullpageInterstitialAd()`를 추가 보강했다. Safari는 Userscripts 툴바 팝업을 한 번 열어야 스크립트 변경을 반영한다.
- **문서**: `docs/banner-ad-hider.md`, `docs/plans/PLAN_v0.1.7_banner-ad-hider.md`.
- **검증**: `node --check` 통과 / `_workspace/bah-test/test.js` **105/105 PASS**(이름 있는 In-Page Push→`in-page-push`, 랜덤 클래스 In-Page Push→구조 감지, 랜덤 클래스 영상 오버레이·화면 밖 Video Slider·세로형 큰 영상 슬라이더→`video-slider`, `display:none` `ex-over-top`·랜덤 클래스 전면 오버레이→`interstitial`, `ins[data-zoneid]`→`auto`, 고정 헤더·쿠키 배너·토스트·입력 품은 클릭형 채팅 위젯·같은 사이트 이미지 라이트박스·폼 품은 동의 모달·내부 링크 있는 모달 유지) / 실제 `manko.fun` WebKit 주입(`/home?page=3`·`/home?page=4`, 1280×900, 클릭·스크롤 후 약 40초 대기): 두 페이지 모두 `HIDDEN 13`, In-Page Push `data-bah="in-page-push"`·`display:none`, Video Slider `data-bah="video-slider"`·`display:none`, 사이트 헤더·본문 정상, `[BAH]` 오류 없음, 스크린샷 깨끗함 / **Safari 실기 미확인**.

## 2026-12-25 — 광고 주입 iframe·제휴 배너 일반 감지 (banner-ad-hider v0.1.5 → v0.1.6)

- **요청**: `https://downsub.com` 하단 `축하합니다! 00:13` 카운트다운 팝업 광고와 상단 Aiarty 728×90 배너를 숨긴다. 사이트 한정이 아니라 같은 방식의 광고를 일반적으로 처리한다.
- **진단**:
  - downsub.com `main.js` Footer가 첫 사용자 상호작용 뒤 `localStorage ds_exp_ads=on`이면 3초 후 `https://bellnewyork.org/14/dee4f2455ab43dc9f44a5f28fcc0dfe7`(Adsterra Social Bar) 스크립트를 주입한다. WebKit 재현에서 `html` 직속으로 `<iframe id="container-<37hex>" class="container-<37hex>" style="display:none; position:fixed; z-index:2147483646; width:100%; height:100%">`가 먼저 삽입됐다가 몇 초 뒤 `display:block`으로 켜지며 전면 광고가 렌더된다. 기존 `scanFloatingPopups()`는 `body > iframe`만 조회해 `html > iframe`을 놓쳤고 `isFloatingAdPopup()`도 전면 크기·모서리 조건에 맞지 않았다.
  - downsub.com 홈의 Aiarty 배너는 `<a href="https://www.aiarty.com/ai-denoise-image/?ttref=..." rel="nofollow"><picture><img src="/img/banner-aiarty-video.jpg" width="728" height="90" alt="Upscale Images to 4K Free"></picture></a>` 구조의 퍼스트파티 이미지 + 외부 제휴 링크(표준 728×90)다.
- **변경**:
  - `scanFloatingPopups()` 후보에 `html > iframe, html > div, html > section, html > aside` 추가.
  - `isInjectedAdFrame(el)` — `html`/`body` 직속 `iframe` 중 `src` 없음/`about:blank` + computed `position: fixed` + `z-index >= 1000`이면 이름과 무관하게 숨김(`container-<20자 이상 hex>`는 이름만으로 판정, 그 외는 폼·본문을 품지 않은 경우). `display:none`으로 먼저 삽입 후 켜는 변형도 삽입 시점에 잡도록 크기 검사는 하지 않음.
  - `isInjectedAdWrapper(el)` — `html`/`body` 직속 고정·고z-index `div`/`section`/`aside`가 빈 src iframe만 품고 사이트 콘텐츠가 없으면 숨김.
  - `scanAffiliateBanners(root)` — 이미지 전용 외부 링크 + (`nofollow`/`sponsored` 또는 추적 파라미터) + 표준 배너 크기(728×90 등 IAB 규격 또는 4:1 이상 와이드) 또는 (추적 파라미터 + 배너/광고 힌트 + 200×40 이상)이면 링크를 숨기고 빈 래퍼를 정리. 내부 링크·작은 아이콘 링크·추적/rel 없는 일반 외부 이미지 링크는 유지.
  - `@version`·`VERSION`을 `0.1.6`으로 갱신. `@grant none`·단일 파일 Plain JS·DOM 화면 숨김만(네트워크 차단 없음) 유지.
- **문서**: `docs/banner-ad-hider.md`, `docs/plans/PLAN_v0.1.6_banner-ad-hider.md`.
- **검증**: `node --check` 통과 / `_workspace/bah-test/test.js` **90/90 PASS**(Adsterra iframe 모의 케이스: 이름 규칙 유무·`about:blank`·`display:none` 후 표시·래퍼 div·일반 고정 iframe/낮은 z-index/`src` 있음/폼 품은 모달 유지, Aiarty 제휴 배너 숨김·래퍼 정리·작은 외부 아이콘/내부 링크/일반 외부 이미지 링크 유지) / 실제 `downsub.com` WebKit 주입 확인(`ds_exp_ads=on` + 클릭 후 20초: 주입 iframe `display:none`·`data-bah="injected-frame"`, Aiarty 배너 `data-bah="affiliate-banner"`·래퍼 `affiliate-banner-wrapper`, 페이지 본문·입력창 유지, `[BAH]` 오류 없음) / **Safari 실기 미확인**.

## 2026-12-25 — 알약형 `제품 보기` 상품 배지 숨김 (youtube-fixed-resolution v2.8.29 → v2.8.30)

- **요청**: `상품·쇼핑 카드 가리기`가 ON인데도 일반 시청 페이지 플레이어 좌하단에 제품 썸네일 + `제품 보기` + X 알약형 배지가 표시된다.
- **진단**: 기존 `hideProductCard` CSS는 `#shopping-timely-shelf`·`.ytp-timely-shelf-overlay`·`yt-shopping-timely-shelf-content-view-model…`·`.ytp-featured-product` 변형만 덮어 이 알약형 변형을 잡지 못했다. 공개 uBlock 필터(`yokoffing/filterlists` YouTube Clear View: `! Hide View Products` → `www.youtube.com##.ytp-suggested-action-badge-expanded`)가 같은 배지를 이 셀렉터로 숨긴다. AI 요약 버튼은 `.ytp-suggested-action` 계열로 별개다.
- **변경**:
  - 새 설정 키 없이 기존 `hideProductCard`(상품·쇼핑 카드 가리기, 기본 ON) CSS에 `.ytp-suggested-action-badge-expanded` 추가.
  - `⚙` 패널 설명 문구를 `…(제품 보기·보기·쇼핑하기)…`로 갱신. `@version`·패널 버전·로드 로그를 `2.8.30`으로 갱신. `@grant none`·단일 파일 ES5 스타일·네트워크 차단 없음 유지.
- **문서**: `docs/youtube-fixed-resolution.md`, `docs/plans/PLAN_v2.8.30_youtube-fixed-resolution.md`.
- **검증**: `node --check` 통과 / 신규 Playwright WebKit `_workspace/yt-product-pill-test/test.js` **11/11 PASS**(알약 ON 숨김·동적 삽입·AI 요약/일반 버튼 유지·OFF 원복) / 기존 `_workspace/yt-shorts-shop-test/test.js` **13/13**, `_workspace/yt-premium-test/test.js` **21/21**, `_workspace/yt-ad-test/test.js` **27/27**, `_workspace/yt-embed-test/test.js` **54/54** PASS / **Safari 실기 미확인**.

## 2026-12-24 — Shorts 쇼핑 광고 스티커 숨김 (youtube-fixed-resolution v2.8.28 → v2.8.29)

- **요청**: Shorts 영상 위에 제품 이미지와 `쇼핑하기` 버튼으로 뜨는 제휴 상품 스티커가 보인다. 예시 URL `https://youtube.com/shorts/WvWpR1v_e0M`.
- **진단**: 실제 Shorts 페이지 WebKit 조회에서 `ytd-reel-video-renderer > div#sticker-layer.sticker-layer > div > yt-overlay-sticker.ytOverlayStickerHost > div.ytOverlayProductStickerHost`(168×209px, 제품 이미지 `link.coupang.com` 링크) + `yt-product-sticker-action.ytProductStickerActionHost`(`쇼핑하기`) 구조 확인. 기존 `hideProductCard` CSS는 `#shopping-timely-shelf`·`.ytp-timely-shelf-overlay`·`.ytp-featured-product`만 덮어 Shorts 스티커를 잡지 못했다.
- **변경**:
  - 새 설정 키 없이 기존 `hideProductCard`(상품·쇼핑 카드 가리기, 기본 ON) CSS에 `.ytOverlayProductStickerHost`, `yt-overlay-sticker:has(.ytOverlayProductStickerHost)`, `yt-overlay-sticker:has(yt-product-sticker-view-model)`, `yt-product-sticker-view-model`, `yt-product-sticker-action`, `ytd-reel-shopping-shelf-renderer`를 추가.
  - `yt-overlay-sticker` 전체를 숨기지 않고 상품 스티커 자손이 있을 때만 `:has()`로 숨겨 일반 오버레이·투표 등 다른 스티커는 보존.
  - `⚙` 패널 설명 문구를 `플레이어 좌하단·Shorts 영상 위에 뜨는 제휴 상품 오버레이·쇼핑 스티커(보기·쇼핑하기)를 숨깁니다.`로 갱신. `@version`·패널 버전·로드 로그를 `2.8.29`로 갱신. `@grant none`·단일 파일 ES5 스타일·네트워크 차단 없음 유지.
- **문서**: `docs/youtube-fixed-resolution.md`, `docs/plans/PLAN_v2.8.29_youtube-fixed-resolution.md`.
- **검증**: `node --check` 통과 / 신규 Playwright WebKit `_workspace/yt-shorts-shop-test/test.js` **13/13 PASS**(ON 숨김·동적 삽입·일반 오버레이/비상품 스티커 유지·OFF 원복) / 실제 `/shorts/WvWpR1v_e0M` WebKit 주입 확인(스티커 호스트·래퍼 `display:none`, 일반 오버레이 `flex` 유지) / 기존 `_workspace/yt-premium-test/test.js` **21/21**, `_workspace/yt-ad-test/test.js` **27/27**, `_workspace/yt-embed-test/test.js` **54/54** PASS / **Safari 실기 미확인**.

## 2026-12-24 — global-context-menu v0.1.50 → v0.1.51 (oMLX 묶음 균등 분할 + 뷰포트 우선 번역)

- **피드백**: v0.1.50 이후에도 Chrome 번역보다 느리다. 실사용 로그 분석에서 처리량은 58~73 → 90~106 tok/s(약 1.5배)로 올랐지만, 최대 동시 요청이 6~7에 머물고 단일 문단 요청이 절반 이상 남아 있었다(5문단 이하 그룹 전부 단건, 꼬리 1문단, 폴백 직렬 처리).
- **변경**:
  - `omlxOne` 묶음 분배를 균등 분할로 변경 — 4문단 이하는 문단별 병렬 유지, 5문단 이상은 `ceil(n/4)` 상한(최대 4)으로 4,3,3,3·3,3,3·2,2,1 처럼 나눈다(`OMLX_PACK_CHARS=1200` 유지). `omlx pack n=.. max=.. chunks=.. single=..` 진단 로그 추가.
  - oMLX 한정 뷰포트 우선 번역 — `trInView(unit)` 로 현재 화면(±80~300px)에 보이는 문단을 1단계로 먼저 번역·적용한 뒤 나머지 문단을 2단계로 보낸다. 진행 표시는 두 단계 합산 그룹 기준이며 다른 엔진은 기존과 동일하다.
  - 폴백 병렬화 — `unit split failed` 재시도와 `trFallback` 노드 재시도를 동시 2개로 처리한다.
  - oMLX 서버 `scheduler.max_concurrent_requests` 8→16 — `POST /admin/api/global-settings`(Bearer API 키)로 실행 중 서버에 즉시 적용되고 `~/.omlx/settings.json` 에 저장됨.
  - `@version`·`VERSION` 을 `0.1.51` 로 갱신.
- **문서**: `docs/global-context-menu.md`, `docs/plans/PLAN_v0.1.51_global-context-menu.md`.
- **검증**: `node --check` 통과 / `_workspace/gctx-test/omlx-test.js` **46/46 PASS** (Mock 38 + 실서버 8: 5문단 2,2,1 3요청, 뷰포트 우선 3+3요청, 토큰 유실 폴백 복구, 실서버 9문단 3요청 3.9초, 마커 폴백 0) / `autosite-test.js` 회귀 PASS / **Safari 실기 미확인**. 로컬 2B 처리량 한계로 긴 페이지 전체 시간은 여전히 수십 초이며, 첫 화면 체감 개선이 주효하다.

## 2026-12-24 — global-context-menu v0.1.49 → v0.1.50 (oMLX 묶음 요청으로 느린 번역 개선)

- **피드백**: oMLX 번역이 너무 느리다(페이지 하나에 1분 가까이). 서버 로그 실측 440요청/138초, 평균 동시 4.2개(상한 8), 요청당 서버 캐시 저장 약 0.5초.
- **원인**: 문단당 요청 1회(구글은 40문단을 1요청) + 4문단 배치 그룹 경계 대기 + 문단 분할 실패 시 노드별 순차 폴백.
- **변경**:
  - `omlxOne` 이 여러 문단을 빈 줄(`\n\n`)로 이어 한 요청에 보내고 응답을 문단 수대로 분할 적용. 묶음 상한 `OMLX_PACK_UNITS=4`·`OMLX_PACK_CHARS=1200`, 워커 수에 맞춰 묶음 크기 자동 조절(4문단 이하는 기존처럼 문단별 병렬). 분할 문단 수가 어긋나면 그 묶음만 문단별 재시도.
  - `BATCH_LIMITS.omlx` 를 4노드/1,200자 → **40노드/4,000자**(구글과 동일, 상태 그룹 33→11), `TR_PARALLEL.omlx=2` × `OMLX_PARALLEL=4` 로 최대 8묶음 동시 요청 유지.
  - PLaMo 가 빈 줄·GCTX 마커·문단별 언어 감지를 보존하는 것을 실측 확인. 취소 시 응답을 버리고 거부해 캐시 오염 방지는 유지.
  - `@version`·`VERSION` 을 `0.1.50` 으로 갱신.
- **문서**: `docs/global-context-menu.md`, `docs/plans/PLAN_v0.1.50_global-context-menu.md`.
- **검증**: `node --check` 통과 / `_workspace/gctx-test/omlx-test.js` **39/39 PASS** (Mock 31 + 실서버 8: en/ja/ru→ko, 실서버 9문단 묶음 5요청 3.7초, 마커 폴백 0, 12문단 3개씩 4요청, 분할 실패 재시도) / `autosite-test.js` PASS / 직접 벤치 32문단 **11.0초 → 7.8초**, 1,487→1,511출력토큰 135→193 tok/s / **Safari 실기 미확인**. 아주 긴 페이지(약 8,000출력토큰)는 로컬 2B 처리량 한계로 여전히 수십 초 예상.

## 2026-12-24 — global-context-menu v0.1.48 → v0.1.49 (oMLX 로컬 번역 엔진)

- **요청**: 맥에서 돌아가는 oMLX 로컬 번역 모델(PLaMo 3 Translate 2B MLX 4bit)을 컨텍스트 메뉴 번역 기능에 연결해 영어·일본어·러시아어 웹 번역에 사용.
- **변경**:
  - 번역 엔진 `omlx` 추가 — `POST http://127.0.0.1:8000/v1/chat/completions`(OpenAI 호환)에 원문만 user 메시지로 보내고 `chat_template_kwargs.target_lang='ko'` 로 번역한다. 번역 전용 모델이라 지시문·system 메시지는 넣지 않는다. `omlxSrc` 가 `en`/`ja`/`ru` 면 `source_lang` 을 함께 보낸다(기본 `auto` 는 생략, 모델이 감지).
  - 인증은 설정의 API 키를 `Authorization: Bearer` 헤더로 보낸다(`GM.xmlHttpRequest`, 로컬 서버는 CORS 헤더 없음). 401/403·404·429·연결 실패·타임아웃을 사용자 문구로 바꾸고 실패 토스트에 설정 확인 힌트를 붙인다.
  - 문단당 요청 1회(2~3초)라 `OMLX_PARALLEL=4` 워커 풀 × `TR_PARALLEL.omlx=2` 로 최대 8개 동시 요청, 배치 상한 `nodes:4/chars:1200`. 취소 시 미시작 문단을 원문으로 반환하지 않고 거부해 캐시 오염을 막는다.
  - 설정 키 `bridge.omlxUrl`(루프백 http 만)·`bridge.omlxModel`(기본 `plamo-3-translate-2b-MLX-4bit`)·`bridge.omlxKey`·`bridge.omlxSrc`(auto/en/ja/ru) 추가. 엔진 select 에 `oMLX (로컬 PLaMo)` 옵션, oMLX 선택 시 주소·모델·API 키·원문 언어·연결 확인(`GET /v1/models`)·속도 안내 행 표시. 메뉴 메타는 `(oMLX)`. 기본 엔진은 `google` 유지.
  - `@version`·`VERSION` 을 `0.1.49` 로 갱신.
- **문서**: `docs/global-context-menu.md`, `docs/plans/PLAN_v0.1.49_global-context-menu.md`.
- **검증**: `node --check` 통과 / Playwright WebKit `_workspace/gctx-test/omlx-test.js` **35/35 PASS** (Mock 29건 + 실서버 oMLX PLaMo 6건: 영어·일본어·러시아어 → 한국어, 토큰·링크 유지, 마커 폴백 0, 12문단 동시성 최대 8, 오류 문구, 설정 정규화·연결 확인·저장) / `_workspace/gctx-test/autosite-test.js` PASS 유지 / **Safari 실기 미확인**(설정에서 oMLX 선택·API 키 입력·저장 후 실페이지 확인 필요).

## 2026-12-23 — MediaFire 다운로드 영역 오탐 수정 (banner-ad-hider v0.1.4 → v0.1.5)

- **실기 피드백**: banner-ad-hider를 켜면 MediaFire 파일 페이지(`mediafire.com/file/...`)에서 다운로드 부분이 보이지 않는다.
- **원인**: 실제 페이지 DOM에서 다운로드 박스가 `class="ads dl-box"`여서 자동 CSS 선택자 `[class~="ads"]:not(.adn)`에 매칭돼 `display:none !important`가 적용되고, 빈 래퍼 정리로 상위 `div.center`까지 함께 숨겨졌다. MediaFire 레이아웃(`main.mf-dlr.page.ads-alternate.ads-enabled`)에도 `.ads`가 넓게 쓰인다.
- **수정**:
  - `mediafire.com`에서는 Gmail과 동일하게 클래스 토큰 선택자 `[class~="ad"]:not(.adn)`·`[class~="ads"]:not(.adn)`를 자동 CSS 목록에서 제외.
  - `isProtectedContent()`·`containsProtectedContent()` 공통 헬퍼로 Gmail `.adn`과 MediaFire `.dl-box`·`#download_link`·`#downloadButton`·`.dl-btn-form` 및 이를 품은 상위 래퍼를 `isAdLike()`·`canHideWrapper()`·`scanBadges()`에서 보호.
  - 표준 GPT 슬롯(`#div-gpt-ad-*`) 숨김은 유지. `@version`·`VERSION`을 `0.1.5`로 갱신.
- **문서**: `docs/banner-ad-hider.md`, `docs/plans/PLAN_v0.1.5_banner-ad-hider.md`.
- **검증**: `node --check` 통과 / Playwright WebKit `_workspace/bah-test/test.js` **74/74 PASS**(MediaFire 모의 DOM 다운로드 영역 visible·광고 슬롯 hidden, 기존 69개 회귀 유지) / 실제 MediaFire 페이지 WebKit 주입에서 다운로드 박스·버튼 표시·GPT 슬롯 5개만 숨김 확인 / **Safari 실기 미확인**.

## 2026-12-23 — YouTube Premium 가입 유도 카드·왼쪽 프롬프트 숨김 (v2.8.27 → v2.8.28)

- **요청**: 홈 피드에 섞여 나오는 YouTube 프로모션 카드(`YouTube 추천` / `Premium으로 언제 어디서나 학습하세요` / `₩0에 1개월 체험하기`)와 왼쪽 `프리미엄으로 가입하세요` 프롬프트를 없애달라는 요청.
- **변경**:
  - 새 설정 키를 만들지 않고 기존 `hideSponsoredCards`(기본 `true`, `⚙ → 스폰서`) 범위를 YouTube Premium 프로모션까지 확장했다. 패널 라벨을 `피드 스폰서·프로모션 카드 가리기`, 설명을 `홈·검색·관련 영상의 스폰서 카드와 YouTube Premium 가입 유도 카드·배너·왼쪽 프롬프트를 숨깁니다.`로 갱신.
  - `dsCss()` CSS에 새 UI Premium 카드(`yt-lockup-view-model`·`ytd-rich-item-renderer`·`ytd-rich-section-renderer`의 `/premium` 링크), 가이드 가입 유도(`ytd-guide-signin-promo-renderer`·`.ytd-guide-signin-promo-renderer`·`yt-guide-signin-promo-view-model` 및 `/premium` 가이드 항목), 배너·mealbar 계열(`yt-premium-spotlight-banner-renderer`·`ytd-premium-browse-footer-renderer`·`ytd-statement-banner-renderer`·`ytd-brand-video-shelf-renderer`·`ytd-brand-video-singleton-renderer`·`yt-mealbar-promo-renderer`·`.yt-mealbar-promo-renderer`·`ytd-mealbar-promo-renderer`) 선택자를 추가.
  - `dsHideSponsorCards()`에 `DS_PR_HOSTS`·`dsPromoHit()`·`dsPrLinkHit()`·`dsPrMatch()`를 추가해 셀렉터 밖의 Premium 카드·좌하단 팝업 프롬프트도 문구(`YouTube 추천`, `Recommended by YouTube`, `프리미엄으로 가입하세요`, `Premium으로 언제 어디서나`, `체험하기`)와 `/premium` 링크로 판별해 `display:none` 처리하고 `[YTData] PROMO hide …` 로그를 남긴다. 일반 영상 제목에 `Premium`·`체험하기`가 있어도 링크가 `/premium`이 아니고 `YouTube 추천`이 없으면 유지한다.
  - 설정 OFF·가상 스크롤 노드 재사용 시 `data-ytds-sponsor` 마커와 `display`를 원복한다. 미탐지 프로브는 `[YTData] PROMO/SPONSOR probe …`로 통합하고 가이드·팝업 루트까지 탐색한다.
  - `@version`·로드 로그·헤더 설명·`⚙` 패널 버전을 `v2.8.28`로 갱신. `@grant none`·단일 파일 ES5 스타일·네트워크 차단 없음 유지.
- **문서**: `docs/youtube-fixed-resolution.md`, `docs/plans/PLAN_v2.8.28_youtube-fixed-resolution.md`.
- **검증**: `node --check` 통과 / Playwright WebKit `_workspace/yt-premium-test/test.js` **21/21 PASS**(Premium 카드·왼쪽 프롬프트·배너·mealbar·팝업 숨김, 일반 영상·일반 가이드 유지, SPA 동적 삽입, 노드 재사용 원복, OFF 원복) / 기존 `_workspace/yt-ad-test/test.js` **27/27 PASS**, `_workspace/yt-embed-test/test.js` **54/54 PASS**, `_workspace/bah-test/test.js` **69/69 PASS** 유지 / **Safari 실기 미확인**(로그인 상태 Safari DOM 실기 확인 또는 DevTools `outerHTML` 필요).

## 2026-12-23 — 스크립트 `@author`를 `Ethan Lee`로 변경 (메타데이터만)

- **요청**: 스크립트 작성자 메타데이터 정리.
- **변경**: `src/*.user.js` 7개 스크립트의 `@author you`를 `@author Ethan Lee`로 변경. 동작·`@name`·`@namespace`·`@version` 변경 없음.

## 2026-12-23 — 스크립트 표시 이름에서 `(Safari)` 접미사 제거 (메타데이터만)

- **요청**: 모든 스크립트 이름 뒤의 `(Safari)` 제거.
- **변경**: `GadgetMaker Pick`, `Global Context Menu`, `Media Extractor`, `Page Zoom`, `Selection Popbar`, `YouTube Video Tweaks`의 `@name`에서 ` (Safari)` 삭제. `@namespace`·`@version`·동작·UI 문구는 변경하지 않음(기능 변경 없는 표시 이름 정리).

## 2026-12-23 — Gmail 메일 본문 오탐 수정 (banner-ad-hider v0.1.3 → v0.1.4)

- **실기 피드백**: banner-ad-hider를 켜면 Gmail 본문이 보이지 않는다. 콘솔에 `[BAH] 광고 슬롯 숨김 [auto]: div.adn.ads` 로그 확인.
- **원인**: Gmail 메일 본문 래퍼가 `class="adn ads"`인데 자동 CSS 선택자 `[class~="ads"]`가 이를 광고 슬롯으로 오인해 `display:none !important` 적용. `.adn`은 `isAdLike`에서도 `ads` 토큰으로 광고-like 판정되어 배지·빈 래퍼 정리 경로에서도 위험했다.
- **수정**:
  - `[class~="ad"]`·`[class~="ads"]`에 `:not(.adn)`을 붙이고, `mail.google.com`에서는 두 클래스 토큰 선택자를 자동 CSS 목록에서 아예 제외.
  - `isAdLike()`·`canHideWrapper()`에서 `.adn` 요소를 광고 컨테이너·빈 래퍼 정리 대상에서 제외.
  - `mail.google.com`에서는 `.adn` 내부의 `Ad`·`Sponsored` 등의 짧은 텍스트를 배지 후보로 보지 않음.
  - `@version`·`VERSION`을 `0.1.4`로 갱신.
- **문서**: `docs/banner-ad-hider.md`, `docs/plans/PLAN_v0.1.4_banner-ad-hider.md`.
- **검증**: `node --check` 통과 / Playwright WebKit `_workspace/bah-test/test.js` **69/69 PASS**(Gmail `.adn.ads` 본문 visible, 본문 내 `Ad`/`Sponsored` 텍스트 미숨김, 별도 광고 슬롯 hidden, 기존 64개 회귀 유지) / **Safari 실기 미확인**.

## 2026-12-23 — YouTube 임베드 지원·임베드 최소 설정 패널 (v2.8.26 → v2.8.27)

- **요청/승인**: v2.8.26 임베드 조사 후 사용자가 권장 방향(임베드 적용 + `youtube-nocookie.com` 매치 + 설정 패널)을 승인.
- **변경**:
  - `@match`에 `*://*.youtube-nocookie.com/*`·`*://youtube-nocookie.com/*` 추가. 임베드(`/embed/`)에서도 화질·자막·YouTube 광고·PIP·로그가 기존처럼 동작한다.
  - 임베드에서 `⚙` 설정 버튼을 표시하고 전용 최소 패널(`ytcfg-embed`)을 연다. 재생(고정 화질·VP9/AV1), 자막(자동·선호 언어·위치), 플레이어 UI(PIP 버튼), YouTube 광고, 저장(내보내기·가져오기·초기화)만 보여주고 데이터 절약·한국어 읽기 보조·스폰서·미니 플레이어·시청 편의 섹션은 숨긴다.
  - 임베드 패널은 카드 폭·패딩·버튼 크기를 줄이고 본문 스크롤을 유지해 작은 iframe에서도 화면 안에 들어오게 했다. `ovLayout()`으로 PIP·로그·설정 버튼을 빈칸 없이 정렬한다.
  - 저장 안내에 iframe 오리진 localStorage 격리·`youtube.com`/`youtube-nocookie.com` 별도 저장·서드파티 저장소 차단 시 세션 한정 적용을 명시. 저장 실패 시 기존 `"저장 실패 — 이번 세션에만 적용"` 상태를 표시한다.
  - `@version`·로드 로그·헤더 설명·`⚙` 패널 버전을 `v2.8.27`로 갱신. `@grant none`·단일 파일 ES5 스타일·`blockYtAds` 기본 OFF 유지.
- **문서**: `docs/youtube-fixed-resolution.md`(임베드 설정·적용 범위·검증·한계), `docs/plans/PLAN_v2.8.27_youtube-fixed-resolution.md`.
- **검증**: `node --check` 통과 / Playwright WebKit 임베드 하네스 `_workspace/yt-embed-test/test.js` **54/54 PASS**(`www.youtube.com/embed`·`www.youtube-nocookie.com/embed`에서 버튼·최소 패널·화질 240p 적용·자막 로그·설정 저장·내보내기/가져오기·작은 iframe 스크롤·localStorage 차단 폴백) / 기존 `_workspace/yt-ad-test/test.js` **27/27 PASS** 유지 / **Safari 실기 미확인**(사용자 확인 필요: Safari Userscripts의 서드파티 iframe 주입·`youtube-nocookie.com` 매치·서드파티 저장소 차단 환경).

## 2026-12-23 — YouTube 중간광고 스킵 클릭·고배속 폴백 수정 (v2.8.25 → v2.8.26)

- **실기 피드백**: 영상 중간광고에서 스킵 버튼이 자동으로 눌리지 않고 1배속으로 대기하는 경우가 있다.
- **원인**: 기존 `adTick()`은 숨김·비활성 스킵 버튼이나 숨은 배너 닫기 버튼을 찾아도 클릭 성공으로 반환하고, 그 틱에서 고배속 경로로 가지 않았다. `getClientRects()` 중심의 가시성 판정은 `opacity:0`·`visibility:hidden`·비활성 컨테이너를 충분히 거르지 못했다.
- **수정**:
  - `adBoxVisible()`·강화된 `adStyleVisible()`로 실제로 보이고 활성인 버튼만 클릭한다. `disabled`·`aria-disabled`·`pointer-events:none`·`opacity<=0.05`·숨김 조상·스킵 비활성 클래스를 제외한다.
  - 컨테이너 셀렉터가 바깥 요소를 잡으면 안쪽 `button`/`role=button`/`a`를 우선 누른다. 셀렉터를 컨테이너 변형·`[id^="skip-button"]`까지 넓히고, 버튼 텍스트·`aria-label`의 `건너뛰기`·`스킵`·`Skip` 폴백을 추가했다. 이벤트 순서를 `pointerdown → mousedown → pointerup → mouseup → click`으로 맞췄다.
  - 스킵 클릭 직후 450ms 유예 후에도 광고가 계속되면 클릭 실패로 보고 음소거 + 16배속으로 폴백한다. 스킵 재시도는 2초 간격, `adTick` 주기는 0.5초 → 0.25초. `adRestore()`가 예약 타이머를 정리한다.
  - `@version`·로드 로그·`⚙` 패널 헤더를 `v2.8.26`으로 갱신. `blockYtAds` 기본값 OFF·`@grant none`·단일 파일 구조 유지.
- **문서**: `docs/youtube-fixed-resolution.md`(기본값·4.5절·적용 범위·검증·한계), `docs/plans/PLAN_v2.8.26_youtube-fixed-resolution.md`.
- **검증**: `node --check` 통과 / `_workspace/yt-ad-test/test.js` WebKit 목 하네스 **27/27 PASS**(숨김·비활성 버튼 미클릭과 고배속, 스킵 성공·지연 전환, 클릭 실패 450ms 폴백, 컨테이너 안쪽 버튼, 텍스트 폴백, OFF 무동작) / 실제 YouTube 헤드리스에서는 광고가 송출되지 않아 중간광고 DOM 미캡처 — **Safari 실기 미확인**(사용자 확인 필요).
- **임베드 조사(구현 안 함)**: Playwright WebKit에서 `www.youtube.com/embed`·`www.youtube-nocookie.com/embed`에 스크립트를 수동 주입해 확인 — 플레이어 API 사용 가능, 240p→`small`·144p→`tiny` 전환, 외국어 영상 자막 `action=ON reason=foreign+ko` 동작. 임베드에서는 설정·요약·채팅 버튼이 숨겨지고 PIP·로그 버튼은 생성됨. 현재 `@match`는 `youtube-nocookie.com`을 포함하지 않으며, 실제 Safari Userscripts의 iframe 주입·`localStorage` 격리 여부는 실기 확인 필요.

## 2026-12-23 — 고정 플로팅 팝업 광고 감지 (banner-ad-hider v0.1.2 → v0.1.3)

- **실기 피드백**: `torrentbot274.site` 오른쪽 아래에 늦게 뜨는 LIVE 웹캠 광고. 실제 DOM 확인 결과 `go.reebr.com/smartpop` 스크립트가 ~8초 후 `body` 직속 `position: fixed` div(`root--b74xI bottomRight--gGeEI`, `z-index: 2000000`, `330×185`)를 삽입하고 `go.greentrafsa.com` 외부 `target="_blank"` 링크에 영상/이미지를 넣는 스마트팝.
- **추가**: `body` 직속 고정·고z-index·화면 모서리(48px 이내)·외부 새창 링크+미디어 조건을 만족하는 팝업을 `scanFloatingPopups`로 감지해 숨김. `form`·입력창·`main`/`article` 포함 위젯, 같은 사이트 내부 링크 위젯은 제외. `MutationObserver`로 지연 삽입도 처리하며 transform 슬라이드 애니메이션 중에도 computed offset으로 판정.
- **검증**: `node --check` PASS / `_workspace/bah-test/test.js` 64/64 PASS(지연 스마트팝 숨김·`data-bah="floating-popup"` 표시, 같은 사이트 개인정보 위젯·입력창 있는 외부 채팅 위젯 유지) / 실제 `torrentbot274.site` DOM에서 스마트팝 구조 확인.

## 2026-12-23 — 자가 호스팅 광고 컨테이너 감지 보완 (banner-ad-hider v0.1.1 → v0.1.2)

- **한계 피드백**: `torrentsee369.com`처럼 외부 광고 네트워크 iframe이나 `AD` 배지 없이 사이트가 직접 넣은 이미지 배너(`#ad_731`, `#ad1`, `.adver-list`, `/go/` 리디렉트 링크)는 기존 규칙이 잡지 못함.
- **추가**: 일반 광고 id/class 선택자(`[id^="ad_"]`·`[id^="ad-"]`·`[id="ad"]`·`[class~="ad"]`·`[class^="adver"]`·`[class~="ad-container"]` 등), 숫자 id(`ad1`·`ads2`) JS 검사, 이미지 전용 광고 리디렉트(`/go/`·`/out/`·`/click/`·`/banner/` 등) 링크를 담은 배너·캐러셀 컨테이너 감지. `main`·`article`을 품은 래퍼와 일반 이미지 링크, 클리앙 `.ad_banner` 검색·댓글은 제외하는 가드 유지.
- **검증**: `node --check` PASS / `_workspace/bah-test/test.js` 60/60 PASS(자가 호스팅 id·`.adver-list`·`ad1`·리디렉트 배너/캐러셀 숨김, 일반 이미지 링크·`#address`·`.ad_banner` 유지) / 실제 `torrentsee369.com`에서 `/go/` 광고 링크 노출 0개, 일반 게시글 링크 93개 유지 확인. 클리앙 모바일·데스크톱 회귀 없음.

## 2026-12-23 — 클리앙 모바일 네이버 쇼핑 배너 숨김 보완 (banner-ad-hider v0.1.0 → v0.1.1)

- **실기 피드백**: Safari Userscripts 설치 후 클리앙 모바일 글에서 배너가 남아 있음(스크린샷의 `AD` 배지 배너). 원인은 네이버 쇼핑/AdPost 슬롯 `#n_view_shop_wrap > #n_view_shop_1`에 `gladsdk`가 늦게 삽입하는 iframe(`n_view_shop_1_tgt...`)으로, 기존 표준 선택자·배지 감지가 부모 DOM에서 잡지 못함.
- **수정**: `#n_view_shop_wrap`, `[id^="n_view_shop_"]`, `.shop_naver` 자동 선택자 추가. 클리앙이 광고 실패 시 `#naverAd`를 옮겨 넣는 래퍼까지 함께 숨겨 빈칸 없이 처리.
- **검증**: `node --check` PASS / `_workspace/bah-test/test.js` 51/51 PASS(네이버 쇼핑 광고 동적 삽입 숨김, 클리앙 모바일 저장 HTML에서 래퍼·iframe 숨김 추가) / 실제 `m.clien.net` 모바일 WebKit 주입에서 보이는 광고 iframe 0개, 검색·댓글·본문 유지, `[BAH]` 오류 0.

## 2026-12-23 — 공통 배너 광고 숨김 스크립트 추가 (banner-ad-hider v0.1.0)

- **요청**: 클리앙 모바일 글 하단 같은 간단한 배너 광고를 없애는 공통 유저스크립트. Safari는 uBlock Origin Lite가 막아 주지만 그 외 환경에는 막아 주는 것이 없어 유저스크립트가 필요하다. 프로젝트 규칙에서 광고 숨김 관련 제한도 제거.
- **추가**: `src/banner-ad-hider.user.js` — `@match *://*/*`, `@run-at document-start`, `@grant none`. 표준 광고 슬롯·네트워크 선택자(Google·GPT·Naver·AdFit 등)를 `adoptedStyleSheets`로 즉시 숨기고, `AD`·`광고`·`Sponsored` 등 짧은 배지가 붙은 카드 배너를 크기·구조 조건으로 보수적으로 감지해 숨긴다. 숨긴 뒤 내용이 사라진 상위 래퍼도 정리한다. `MutationObserver`로 늦게 삽입되는 광고를 처리한다.
- **수동 보완**: `Alt+클릭`으로 클릭한 배너를 숨기고 host별 CSS 선택자를 `localStorage: bah.manual.v1`에 저장한다. `Alt+Shift+클릭`은 현재 사이트의 수동 규칙을 초기화한다. 네트워크 차단은 하지 않는다.
- **규칙 정리**: `AGENTS.local.md`의 YouTube 광고 처리 한정 규칙(§6.1) 삭제, §3 구조에 `banner-ad-hider` 항목 추가.
- **검증**: `node --check` PASS / `_workspace/bah-test/test.js` 47/47 PASS(목 페이지 자동·동적 숨김, `data-ad-client` 스크립트 head 오탐 없음, `.ad_banner` 검색/댓글 오탐 없음, 수동 숨김·저장·새로고침 유지·초기화, 클리앙 모바일·데스크톱 정적 HTML 구조 확인) / 실제 `m.clien.net` WebKit 주입에서 `#naverAd`·상단·중앙·하단 슬롯 숨김, 검색 영역 유지, `[BAH]` 오류 0.

## 2026-12-22 — Pick 페이지 내 편집값 유지·푸터 버튼 우측 정렬 (gadgetmaker-pick v0.4.9 → v0.4.10)

- **실기 피드백**: "수동으로 입력한 AI 요약 정보가 X 버튼 누른 후 다시 Pick 누르면 사라지네?? 다른 페이지로 이동하기 전까지 유지되어야 하지 않나?" + "JSON 복사, JSON 저장 버튼은 오른쪽으로 정렬".
- **입력 유지**: 스크립트 스코프 페이지 초안(`{ key, ai, aff, orig }`)을 canonical `originalUrl` 기준으로 두고 `#gmp-ai`·`#gmp-aff`·`#gmp-orig` 입력과 `closePanel()` 시점에 저장, `showPanel()`에서 같은 key면 복원·다르면 초기화. `자동 수집` 성공값도 초안에 반영, 실패 시 기존 입력 유지. `localStorage`·`sessionStorage` 미사용으로 다른 페이지 이동·새로고침 시 자동 초기화. 비운 값(`""`)도 편집값으로 유지.
- **푸터**: 상태 메시지는 왼쪽(`flex:1`), `JSON 복사`·`JSON 저장`은 `.gmp-actions` 로 묶어 `margin-left:auto` 우측 정렬.
- **검증**: `node --check` 통과 / `_workspace/gmp-test/panel-test.js` 26/26 PASS (기존 + X 후 Pick 재오픈 시 수동 AI 요약·어필·원본 유지·복사 반영, 비운 요약 유지·`aiSummary` 키 제거, 다른 상품 경로 이동 시 초안 초기화, 푸터 버튼 우측 정렬).

## 2026-12-22 — Pick 패널 2컬럼·AI 요약 수동 편집·JSON 파일 저장 (gadgetmaker-pick v0.4.8 → v0.4.9)

- **요청**: AI 요약이 없는 상품도 요약을 자동/수동으로 입력하고, 패널을 넓은 2칸 UI로 바꾸며, `JSON 복사` 버튼을 하단에 고정하고, `상품이름.json` 파일 다운로드를 추가.
- **패널**: 920px 2컬럼(왼쪽 상품 미리보기·오른쪽 편집 영역), 왼쪽/오른쪽 컬럼 독립 스크롤, 820px 이하 1컬럼. 헤더·본문·푸터 세로 flex 로 `JSON 복사`·`JSON 저장` 버튼과 상태 메시지를 본문 밖 하단에 고정. AliExpress CSP 가 `<style>` 주입을 막아 constructable stylesheet(`adoptedStyleSheets`) 우선 적용, 미지원 시 `<style>` 폴백.
- **AI 요약**: 오른쪽 `AI 요약 (자동/수동)` textarea 에 자동 수집값을 줄바꿈으로 채우고 항상 수정 가능. 요약이 없으면 한 줄에 하나씩 직접 입력하고, `자동 수집` 버튼으로 `collectAiSummary()` 재실행(실패 시 기존 입력 유지). 한 줄 = 항목 1개, 항목당 300자·최대 20개·중복 제거, 비우면 `aiSummary` 키 제거.
- **JSON 저장**: `JSON 저장` 클릭 시 어필·원본·AI 요약 편집값을 반영한 2-space pretty JSON 을 `{상품이름}.json` 으로 다운로드. 파일명은 예약 문자·제어 문자 제거·60자 제한, 제목 없으면 `pick.json`; `Blob`+`<a download>` 우선, 실패 시 data URL 폴백. 원본 링크를 고치면 `url` 도 함께 갱신.
- **검증**: `node --check` 통과 / `_workspace/gmp-test/panel-test.js` 19/19 PASS — 2컬럼·컬럼 스크롤·고정 푸터, AI 요약 없는 상품의 빈 textarea·수동 입력·복사 반영·빈 요약 시 키 제거, `자동 수집` 실패 유지·지연 카드 재수집, 어필/원본 편집 반영, `JSON 저장` 파일명·pretty JSON / 실제 알리 페이지(`1005013468667670`) WebKit 주입 — 920px·2컬럼·AI 요약 없음·빈 textarea·이미지 9·특징 14·오류 0.

## 2026-12-19 — 사이트별 자동 번역 (global-context-menu v0.1.47 → v0.1.48)

- **요청**: `global-context-menu` 에서 등록한 사이트(예: `reddit.com`)에 들어가면 자동으로 한국어 번역, 설정에서 사이트 추가·삭제.
- **변경**: `cfg.autoSites`(호스트 목록, 최대 50개) 추가 — `cfgSiteHost` 가 프로토콜·경로·포트·선행 `www.`·끝점을 떼고 소문자 호스트로 정규화하며 점 없는 값·잘못된 문자·253자 초과를 거부, `cfgAutoSites` 가 중복 제거·50개 상한. `autoSiteMatch` 는 선행 `www.`·끝점을 뗀 현재 호스트가 정확히 같거나 하위 도메인(`reddit.com` → `old.reddit.com`)이면 매칭한다.
- **자동 번역**: `init()` 의 설정 로드 후 `scheduleAutoTranslate()` 가 매칭 사이트에서 600ms 뒤 `autoTryTranslate()` → `translateMode(false, true)` 를 실행한다. 본문이 비면 500ms 간격 최대 30회(약 15초) 조용히 재시도하고, 찾으면 기존 observer가 추가분을 이어받는다. `busy`/`on` 상태·실패 후에는 재시도하지 않으며, 수동 `원문 복원`·`중단`은 대기 타이머를 지운다. `중단` 시 늦은 응답을 적용하지 않는다.
- **설정 UI**: `사이트 자동 번역` 섹션(입력·Enter·`추가`·`현재 사이트 추가`·목록별 `삭제`, 형식/중복/50개 안내, `번역 엔진` 앞) 추가. 목록은 `textContent` 로만 렌더한다. 저장 후 새로고침부터 적용.
- **검증**: `node --check` 통과 / `_workspace/gctx-test/autosite-test.js` 35/35 PASS (미등록 사이트 미번역, 등록 사이트 자동 번역 1회·복원 후 재번역 없음, SPA 지연 재시도·수동 시도 뒤 자동 재시도, 자동 번역 중 `중단`, `www.`·하위 도메인 매칭, 설정 정규화·중복·IME Enter·현재 사이트 추가·삭제·저장·50개 상한).

## 2026-12-19 — 페이지 로드 중 단축키 준비 상태 표시 (global-context-menu v0.1.46 → v0.1.47)

- **요청**: 페이지 로드 완료 전이라 단축키가 안 먹는 상태를 화면에서 알 수 있게 표시. "왜 안 되지?" 하며 계속 누르는 상황 제거.
- **변경**: `@run-at document-start` 로 내리고 부트에서 `ensureStyle()`·`cfgLoad()`·로드 timer·로드 중 keydown 리스너를 선등록. 로드 시작 후 400ms 가 지나도 아직 로딩 중이면 상단 중앙 배지 `페이지 로드 중 · 단축키 준비 중`(`#gctx-loading`, `role=status`, click-through)을 표시한다.
- **로드 중 단축키**: 실제로 동작할 조합(단축키·동작 ON, 바인딩 일치, 항목 활성, 입력창 제외)을 누르면 `preventDefault` 후 토스트 `페이지 로드 중 · 잠시 후 단축키가 준비됩니다`. `init()` 시작 시 리스너·로드 안내 토스트를 정리하고 배지를 페이드아웃(320ms 후 제거). `cfgLoad` 는 부트와 `init()` 이 같은 로드를 공유.
- **검증**: `node --check` 통과 / `_workspace/gctx-test/loading-test.js` 19/19 PASS (느린 로드 배지·힌트·입력창 제외·init 시 정리·로드 후 정상, 빠른 로드 미표시, 정지 로드 3초 안전망, 단축키 OFF 힌트 없음).

## 2026-12-14 — 자막 위치 의미 수정 + 드래그 저장 + 버튼 단순화 (v2.8.24 → v2.8.25)

- **실기 피드백**: "가로 위치 1%면 왼쪽 끝 아닌가?" + "내가 옮긴 자막의 위치를 저장하는 기능은?" + 세로 범위 확대. 이어서 "설정에 설정이 제대로 안되는 것 같은데 … 그냥 자막 위치 초기화, 지금 자막위치로 고정 이런식".
- **원인**: YouTube는 자막마다 `.caption-window` 인라인 스타일을 `left:50%;width:Wpx;margin-left:-W/2;bottom:2%`로 다시 쓴다. 기존 `captionLeft`는 `margin-left:X%`로 이 `-W/2`를 덮어써 자막 왼쪽 끝이 `50+X`%에서 시작했고, X가 양수면 오른쪽이 잘렸다. 0을 넣으면 YouTube 기본(가운데)으로 돌아갔다.
- **가로 재정의**: `captionLeft` = 플레이어 왼쪽 끝에서 %(1~90, 0 = YouTube 기본). `left:X%!important; width:auto!important; max-width:(100−X)%!important; margin-left:0!important; text-align:left`로 왼쪽 끝을 정확히 맞추고, 긴 자막은 오른쪽 끝에서 줄바꿈된다.
- **세로 범위**: `captionBottom` 0~45 → 0~90.
- **드래그 저장**: 자막 창을 마우스로 끌면 `window` 캡처 `mousedown`에서 YouTube 자체 드래그를 막고, `html.ytcap-drag` + `--ytcap-dx/--ytcap-dy` translate로 미리보기만 한다(인라인 스타일 불변). `mouseup`에서 왼쪽·아래 끝을 %로 환산해 저장하고 `dsCss()`·`settingsRefresh()`로 CSS와 ⚙ 입력값을 동기화한다. 가로 1~90·세로 0~90 클램프, 드래그 직후 click 1회 차단.
- **버튼 단순화**: ⚙ 자막 섹션에 **지금 자막 위치로 고정**(화면 자막 rect → % 저장, 없으면 안내)과 **자막 위치 초기화**(0/0)를 추가. 숫자 입력은 `input`마다 즉시 적용하고 `change`에서 클램프·재표시. 패널 헤더 버전 표기 `v2.8.21` → `v2.8.25`.
- **문서**: `docs/youtube-fixed-resolution.md`(개요·기본값·13절·한계·검증), `docs/plans/PLAN_v2.8.25_youtube-fixed-resolution.md`.
- **검증**: `node --check` 통과 / Chromium 실제 시청 페이지 주입 — 가로 42 = 왼쪽 끝 42%·오른쪽 끝 100%, 0 = YouTube 기본(50%·2%), 1 = 왼쪽 끝 1%, 120 입력 → 90 클램프, 합성 드래그 후 cfg 54/24 저장·⚙ 입력 동기화·인라인 스타일 불변 / 자막 없음 안내, 테스트 자막 30%·20%에서 **고정** → cfg 30/20·CSS 일치, 숫자 `4`→`42` 입력 즉시 반영, 빈 값 복원, **초기화** → 0/0·규칙 제거 / **Safari 실기(2026-12-14)**: 고정·초기화 정상 확인. 드래그 저장·숫자 입력은 사용하면서 확인 예정.

## 2026-12-08 — 설명 자동 번역 중단 수정 (v2.8.23 → v2.8.24)

- **실기 피드백**: 영상 설명 자동 번역이 첫 문단만 되고 나머지 문단은 원문으로 남는다.
- **원인**: `metaApply()`의 `meta.tries`가 영상당 수명 카운터였다. 번역 세션마다 증가하고 성공해도 리셋되지 않아, 4회 누적 뒤에는 설명 펼침·DOM 재렌더로 새로 생긴 문단이 영구히 번역되지 않았다.
- **수정**: `meta.tries`는 연속 네트워크 실패만 세고 성공 시 0으로 리셋한다(4연속 실패 시 60초 후 재시도). 문장별 시도 카운터 `meta.att`를 추가해 MT가 원문을 돌려준 문장만 3회에서 포기하고, 새 문단·다른 문장은 계속 번역한다.
- **보조**: `metaSoon()`으로 busy·디바운스·Observer 재호출을 통합했고, 번역 완료 300ms 뒤 새로 렌더된 노드를 회수한다. 설정에서 번역을 껐다 켜면 문장별 카운터도 초기화한다.
- **광고 기능 기본 OFF**: 사용자 결정에 따라 `blockYtAds` 기본값을 `false`로 바꿨다. YouTube 광고는 uBlock Origin이 담당하며, 스크립트의 광고 코드는 패널에서 켤 수 있게 유지한다. 기존 저장 설정은 자동으로 바뀌지 않으므로 패널에서 한 번 직접 꺼야 한다.
- **검증**: `node --check` 통과 / Safari 실기 미확인(사용자 확인 필요: 설명 펼침 후 모든 문단 번역, 콘솔 `meta translate` 재발생, 광고 설정 기본 OFF 표시).

## 2026-12-08 — YouTube 광고 스킵 클릭·신형 레이어 보강 (v2.8.22 → v2.8.23)

- **실기 피드백**: 광고 16배속은 동작하지만 스킵 버튼이 자동으로 눌리지 않고, 플레이어 좌하단 광고 레이어(광고 정보·채널 카드·CTA)가 남는다.
- **스킵 클릭 보강**: `adClickVisible`이 클릭 전에 `pointerdown`·`pointerup`·`mousedown`·`mouseup`을 요소 중앙 좌표로 디스패치한 뒤 `.click()`을 호출한다. Safari에서 합성 `click`만으로 무시되는 경우를 우회한다. 셀렉터에 `.ytp-ad-skip-button-slot button`·`.ytp-skip-ad-button-container button`·`button[class*="skip-ad"]`를 추가했다.
- **신형 광고 레이어 숨김**: `blockYtAds` ON일 때 `.ytp-ad-player-overlay-layout__ad-info-container`·`__player-card-container`·`__ad-disclosure-banner-container`·`__action-button-container`·`.ytp-ad-player-overlay-flyout-cta`를 CSS로 숨긴다. `.ytp-ad-player-overlay` 전체·스킵 버튼 컨테이너는 숨기지 않는다(광고 감지·스킵 보존).
- **범위**: `AGENTS.local.md` §6.1 한정 예외 그대로 — 네트워크 차단 없음. 스킵이 계속 안 되면 콘솔 `[YTSub] ad skip click` 유무와 광고 중 `[class*="skip"]` DOM을 확인해 셀렉터를 갱신한다.
- **검증**: `node --check` 통과 / Safari 실기 미확인(사용자 확인 필요).

## 2026-12-05 — [HARD] 예외 확대: YouTube 광고 자동 건너뛰기 (v2.8.21 → v2.8.22)

- **규칙**: `AGENTS.local.md` §6.1을 "YouTube 광고 처리 — `youtube-fixed-resolution` 한정 허용 [HARD]"로 개정했다. 종전 "광고 차단·스킵 영구 제외"를 해제한다.
- **승인**: 사용자 명시 지시(2026-12-05). AdGuard Mini를 끄고 `youtube-fixed-resolution`으로 YouTube 광고를 처리하라고 요청했으며, "다시 AdGuard를 쓰려면 Off 하면 된다"고 확인했다.
- **예외 대상**: `blockYtAds`(기본 `true`, `⚙ → YouTube 광고 → 광고 자동 건너뛰기`)
  - 프리롤·미드롤 광고의 스킵 버튼을 0.5초 주기로 감시해 자동 클릭.
  - 스킵 불가 광고는 음소거 + 16배속으로 재생하고, 광고 종료 시 사용자가 쓰던 배속·음소거·음량을 그대로 복원.
  - 광고 슬롯·배너(`#masthead-ad`, `#player-ads`, `.ytp-ad-overlay-container`, `ytd-ad-slot-renderer`, `ytd-promoted-*` 등) CSS 숨김.
- **범위 제한**:
  - **네트워크 수준 광고 차단은 하지 않는다.** 광고 요청 가로채기·프록시는 Safari 콘텐츠 차단기 영역이며, `@grant none` 유저스크립트는 재생 감지 후 스킵·숨김만 담당한다.
  - 광고 중에는 화질 강제·SponsorBlock seek·자막 결정·기억된 배속/음량 적용이 개입하지 않는다. 광고용 16배속·음소거가 `ytTweaks.rate.v1`·`ytTweaks.vol.v1`에 저장되지 않도록 저장 경로도 건너뛴다.
  - `.ytp-ad-player-overlay` 전체는 숨기지 않는다(스킵 버튼 보존). 광고 영상 자체를 가리거나 대체 재생하지 않는다.
- **부가(범위 확대 아님)**: 스폰서 카드 판별 보강 — `div.ytBadgeShapeText` 배지 추가, 프로브에서 `display:none` 노드 제외(숨긴 뒤 로그 반복 방지).
- **이력**: 아래 2026-12-05 v2.8.19 항목의 "YouTube 광고 시스템은 계속 건드리지 않는다" 제한은 이 항목으로 superseded. v2.8.18 `hideProductCard`, v2.8.19~v2.8.21 스폰서 3종은 그대로 유지된다.

## 2026-12-05 — [HARD] 예외 승인: 스폰서 제거 3종 (v2.8.18 → v2.8.19)

- **규칙**: `AGENTS.local.md` §6.1 — 광고 차단·광고 스킵·광고 네트워크 차단은 어떤 스크립트에서도 구현하지 않는다.
- **예외 대상**: `youtube-fixed-resolution` — ① 플레이어 `유료 광고 포함` 배지 숨김(`hidePaidPromotion`) ② 피드·검색·관련 영상의 스폰서·프로모션 카드 숨김(`hideSponsoredCards`) ③ 영상 속 스폰서 구간 자동 건너뛰기(`skipSponsor`, SponsorBlock 공개 API).
- **승인**: 사용자 명시 승인(2026-12-05, "Youtube 스폰서 뜨는거 있잖아 이거 없애는 기능 넣어줘" → "아니 3가지 다"). 1회 예외.
- **범위 제한**:
  - YouTube 광고 시스템은 계속 건드리지 않는다. 광고 스킵·광고 네트워크 차단·광고 감지 확장 없음. `isAdPlaying()`은 종전대로 자막·화질·미터 로직 일시 정지 용도이며, 스폰서 스킵에서는 광고 중 seek을 막는 가드로만 참조한다.
  - `hidePaidPromotion`은 플레이어의 `.ytp-paid-content-overlay*` 배지만, `hideSponsoredCards`는 스폰서·프로모션 라벨이 붙는 인피드 카드 계열(`ytd-ad-slot-renderer`, `ytd-in-feed-ad-layout-renderer`, `ytd-promoted-*`)만 대상으로 한다.
  - `skipSponsor`는 SponsorBlock 공개 데이터에서 `sponsor` 카테고리·`actionType: skip` 구간만 건너뛴다(`mute`는 소리만 줄이는 액션이라 건너뛰지 않음). 조회는 영상당 1회, 404/실패는 조용히 스폰서 없음으로 처리한다.
  - 셋 다 기본값 `true`, `⚙ → 스폰서`에서 항목별로 끌 수 있다.
- **근거**: 사용자가 AdGuard로 YouTube 광고는 차단 중이나 스폰서 표시·피드 스폰서 카드·영상 속 스폰서 구간이 남아 불편하다고 보고.
- **v2.8.20 보강 (범위 확대 아님)**: 실기 피드백에서 시청 페이지 오른쪽 관련 영상의 `스폰서 · adobe.co… / 구매하기` 카드가 `ytd-display-ad-renderer`로 확인되어 `hideSponsoredCards` 셀렉터에 `ytd-display-ad-renderer`·`ytd-banner-promo-renderer`·`ytd-companion-slot-renderer`·광고를 품은 `ytd-rich-item-renderer`를 추가했다. 같은 스폰서 카드 계열의 누락 보강이며 광고 차단·스킵으로 범위가 넓어지지 않는다. 함께 `sbEnsure`에 `hasVideoId()` 가드를 넣어 홈·검색에서 URL을 videoID로 보내던 헛조회를 제거했다.
- **v2.8.21 보강 (범위 확대 아님)**: 셀렉터에 잡히지 않는 스폰서 카드를 위해 카드 컨테이너 내부 배지·메타 텍스트가 `스폰서`/`Sponsored`인 경우 JS로 숨기는 경로를 추가했다. 미탐지 시 페이지당 최대 4회(6초 간격) `[YTData] SPONSOR probe` 진단 로그만 남긴다. 광고 차단·스킵 동작은 추가하지 않았다.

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
