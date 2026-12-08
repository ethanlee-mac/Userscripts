# AGENTS.local.md — 프로젝트별 확장 규칙
> 이 파일은 프로젝트 특화 규칙만 기록. 공통 가이드는 재작성 금지.

## 1. 프로젝트 정보
- **프로젝트명**: Userscripts
- **플랫폼**: safari (Safari Userscripts 앱용 유저스크립트)
- **기술 스택**: Plain JS (ES5-style, 빌드 없음) + YouTube `#movie_player` 내부 API
- **선정 이유**: 단일 파일 붙여넣기 설치 유지를 위해 빌드·의존성 없이 동작
- **design_profile**: custom — YouTube 플레이어 우상단 `PIP` 오버레이 버튼 (네이티브 컨트롤 아님)
- **작업 모드 기본값**: 프로토타입 (빌드 파이프라인 없음, `node --check` + 수동 검증)

## 2. 번들ID / 앱 ID
- 해당 없음 (매니페스트·번들ID 없음, `.user.js` 단일 파일). 파괴적 변경 가드 해당 항목 없음.

## 3. 구조
- 단일 프로젝트 유지, 스크립트는 하위 모듈 취급. 하위 프로젝트로 분리하지 않음.
- 분리 승격 기준 (하나라도 해당 시): 멀티파일 구성 / 빌드 도입 / 독립 릴리즈 주기 필요.
- `src/*.user.js` — 스크립트 본체 (파일당 1스크립트). 루트에는 스크립트를 두지 않음.
- 문서 명명 규칙: 키 = 스크립트 파일명에서 `.user.js` 제외. 예: `youtube-fixed-resolution`
  - 기능 문서: `docs/<키>.md` / PLAN: `docs/plans/PLAN_v<버전>_<키>.md`
- `src/youtube-fixed-resolution.user.js` — IIFE, `@run-at document-start`, `@grant none`, `youtube.com` / `youtu.be` 매치.
- 설정: 파일 상단 상수 대신 `⚙` 패널 + `localStorage: ytTweaks.cfg.v1`. 화질(144/240/360/480/720/1080/1440/2160/4320), `prefSubLang='ko'`, 자동 자막·번역·요약, `blockVp9`/`blockAv1`(H.264 폴백), PIP·영화관·미니 플레이어, 라이브 채팅 보기/가리기(유튜브 네이티브 접기와 동기화해 패널 자리 반납), 사이드바·채팅 숨김 시 플레이어 자동 확장.
- `src/selection-popbar.user.js` — IIFE, `@match *://*/*`, `@grant GM.getValue`/`GM.setValue`, `@inject-into content`. 설정은 `⚙` 패널 + `GM` 저장소(`spop.cfg.v1`, 없으면 `localStorage` 폴백). 버튼 표시/순서, 검색 엔진, 앱 검색 URL, 테마, 위치, 최소 글자 수, 입력창 선택, 환율 폴백/주기.
- `src/global-context-menu.user.js` — IIFE, `@match *://*/*`, `@run-at document-idle`, `@grant GM.getValue`/`GM.setValue`, `@inject-into content`. 메뉴 `설정` 패널 + `GM` 저장소(`gctx.cfg.v1`, 없으면 `localStorage` 폴백). 메뉴 항목 ON/OFF, 진입 아이콘(표시·위치·자동 숨김), 읽기 모드(Safari 리더식 본문 추출, 폭 480~1200), 모바일 기본 프리셋·사용자 크기.
- `src/page-zoom.user.js` — IIFE, `@match *://*/*`, `@run-at document-start`, `@grant none`. ⌥+더블클릭 스마트 줌(클릭한 열을 창 폭에 맞춤, `html{zoom;width:calc(100%/z)}` 리플로우), `⌥=`/`⌥-`/`⌥0`·`Esc` 페이지 배율 100~400%, `[PZ]` 로그, 배지 1.5초. 저장소 없음(새로고침 시 100%).
- 섹션 순서: 코덱 강제 → 해상도 고정 → 오디오 언어 감지 → 자막 제어 → 네이티브 PIP → interval/event 루프.

## 4. 제약
- youtube 스크립트는 ES5-style `var` + 함수 선언만 (구 Safari 호환). 신규 스크립트는 모던 JS 가능. 공통: 모듈·import·빌드·외부 의존성 금지 — 붙여넣기 설치 유지.
- `@grant`는 원칙적으로 쓰지 않는다. 예외: `selection-popbar`·`global-context-menu`는 모든 사이트 공통 설정을 위해 `GM.getValue`/`GM.setValue` + `@inject-into content`를 사용한다(둘 다 DOM 중심이라 content scope 영향 없음). 그 외 스크립트는 DOM + `#movie_player` 내부 API만 사용 (`getAvailableQualityLevels`, `setPlaybackQualityRange`, `getAudioTrack`/`getPlayerResponse`, `getOption`/`setOption`의 `captions`).
- 플레이어 API 호출은 전부 try/catch — SPA 로딩 중이나 Shorts(`#shorts-player` vs `#movie_player`)에서 API가 없을 수 있음.
- YouTube는 SPA: `yt-navigate-finish`에서 영상별 상태(`lastVideoId`/`lastSubAction`) 리셋 후 재적용. `setInterval`(1s 해상도 / 2s 자막 / 2s PIP·설정 버튼) 폴링은 의도적.
- Safari 특성: PIP는 원본 비디오 네이티브 시스템 PIP만 사용. 자막 오버레이는 PiP창에 안 따라옴. canvas 합성은 백그라운드 탭 rAF 중단으로 폐기.

## 5. 성능 예산 Override
- 없음. `budgets.json`의 cold start/LCP/SW 예산은 측정 대상 아님. 폴링 주기는 의도적이며 예산으로 관리하지 않음.

## 6. 프로젝트 특화 예외 규칙
- `build_and_run.sh`·turbo·테스트 스위트 없음. 검증 게이트 대신 아래 검증 절차 적용.
- `docs/api/`는 비워둠 (서버·엔드포인트 없음).
- 배포: Userscripts 앱의 스크립트 디렉토리를 이 저장소의 `src/`로 지정. 파일 추가·수정 후 Safari 툴바 팝업을 1회 열어야 반영됨 (앱仕様). 확장 권한(웹사이트 허용)은 최초 1회 수동.

### 6.1 YouTube 광고 처리 — `youtube-fixed-resolution` 한정 허용(기본 OFF) [HARD]
- **2026-12-05 사용자 명시 승인으로 종전 '광고 차단 영구 제외'를 해제한다.** 사용자가 AdGuard Mini를 끄면서 `youtube-fixed-resolution`으로 YouTube 광고를 처리하라고 지시했다.
- **2026-12-08 사용자 결정으로 기본값을 OFF로 바꾼다.** YouTube 광고는 uBlock Origin이 담당하고, 스크립트의 `blockYtAds`는 패널에서 켤 때만 동작한다. 코드는 제거하지 않고 유지한다. 기존 저장 설정(`ytTweaks.cfg.v1`)은 자동으로 바뀌지 않으므로 한 번 직접 꺼야 한다.
- 허용 범위: `youtube-fixed-resolution`의 YouTube 광고 자동 건너뛰기(스킵 버튼 클릭·무음 고속 재생), 광고 슬롯·배너 숨김. 다른 스크립트는 종전과 같이 광고 차단을 구현하지 않는다.
- 네트워크 수준 차단(광고 요청 가로채기·프록시)은 포함하지 않는다. Safari 콘텐츠 차단기 영역이며, 사용자스크립트는 재생 감지 후 스킵·숨김만 담당한다.
- 범위·한계는 `docs/CHANGELOG.md`와 `docs/youtube-fixed-resolution.md`에 기록한다.

## 7. 검증
- 자동 테스트 없음. `node --check src/<name>.user.js`로 문법 확인.
- 수동 테스트: Safari Userscripts에 설치 후 비한국어 영상(자막 자동 ON)과 한국어 영상(자막 OFF), 인페이지 이동, `PIP` 버튼 토글, 타탭 전환 후 PiP 재생 지속.

## 8. 버전 관리
- 스크립트 `@version` 올림 ↔ PLAN 새 버전 발행 (`PLAN_v<버전>_<키>.md`) — 한 쌍으로 움직임.
- 자잘한 수정은 패치만 증가 (`v0.1.0` → `v0.1.1`). 마이너·메이저 올림은 사용자가 "버전 업"을 명시할 때만.
- `docs/<키>.md`는 버전 파일 없이 현행 유지 (living doc), 수정 시 함께 갱신.
- PLAN 구 버전은 삭제하지 않고 `docs/plans/`에 보관 (변경 이력).
- 수정 단위: 코드 수정 → 기능 문서 갱신 → PLAN 발행 순.

## 9. 진단 우선 (교훈)
- 증상 보고 시 추측 코딩 금지. 먼저 3점 확인: 앱 버전 숫자, 콘솔 로그(`[YTSub]` 필터), 정확한 동작(버튼 상태 vs 화면 렌더 구분).
- Safari 실기 접근 불가 — 사용자의 눈이 유일한 디버거. 물을 걸 묻고 한 방에 고침.
- `setOption` 계열은 로그로 효과 검증 전까지 신뢰하지 않음 (버튼 클릭이 최종 수단).
