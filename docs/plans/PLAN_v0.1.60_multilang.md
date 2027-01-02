# PLAN v0.1.60 — page-menu 번역 다국어(목적 언어 선택, 기본 한국어)

> 상태: 승인ㆍ구현 완료 (v0.1.60, 사용자 Safari 실기 확인 대기)

## 변경 1줄
`page-menu` 번역의 목적 언어를 설정에서 고르게 하고(기본 `ko`), 원문 언어ㆍ엔진별 언어 코드ㆍ한국어 전용 후처리ㆍ캐시 키ㆍ메뉴 라벨을 목적 언어에 맞춰 분기한다.

## 영향 3줄
- 참조 지점: `src/page-menu.user.js`(설정 스키마ㆍ검증, 번역 엔진 6종 요청 파라미터, `oaiSystemPrompt`, `koreanHeavy`/`trFixParticles` 등 한국어 후처리, 캐시 키, 메뉴ㆍ설정 UI), `_workspace/gctx-test/*`, `docs/page-menu.md`, `docs/privacy.md`, `docs/troubleshooting.md`, `docs/CHANGELOG.md`, `README.md`, `README.ko.md`, `docs/plans/PLAN_v0.1.60_multilang.md`, `docs/mockups/multilang/*`.
- 정본/규칙: 목적 언어 카탈로그ㆍ엔진별 매핑 정본은 `src/page-menu.user.js` + `docs/page-menu.md`, 버전 `0.1.60` ↔ PLAN v0.1.60, UX 기준은 승인된 `docs/mockups/multilang/` 목업.
- 예외/제약: 기본값은 한국어(`ko`)로 기존 사용자 동작 불변. 한국어 전용 후처리는 `targetLang === 'ko'`일 때만 실행. Apple 번역 브리지는 계약상 현재 `ko`만 허용하므로 다른 목적 언어 선택 시 명확한 안내(지원 엔진 표시), 브리지 자체 확장은 별도 프로젝트. 공급자 샘플ㆍ프리셋 하드코딩 금지 유지.

## NEXT
- 사용자에게 범위(목적 언어 + 후처리/캐시 분기 포함, UI 크롬 다국어는 별도 단계) 확인 후 `src/page-menu.user.js` 구현 착수.

---

## 1. 문제

- 목적 언어가 `ko`로 하드코딩: Google `tl=ko`, Edge `to=ko`, Papago `target=ko`, ZenChat/Apple 브리지 `{ target: 'ko' }`, OpenAI 호환 시스템 프롬프트 `natural Korean`, UI 라벨 `한국어로 번역`.
- 원문 언어 선택이 `auto/en/ja/ru`뿐이라 중국어 등 비한국어 페이지의 원문 언어를 명시할 수 없다.
- 번역 후처리(이미 한국어 문단 건너뛰기, 조사 교정, 상대 시간 표기, 토큰 주변 조사 정리)가 한국어 전용인데 목적 언어와 무관하게 동작한다면 다른 목적 언어에서 오작동한다.
- 캐시 키가 엔진+원문만 포함하면 목적 언어를 바꿔도 이전 언어 번역이 재사용된다.

## 2. 범위 (v0.1.60 제안)

### 포함
1. **목적 언어 설정** — 설정 → 번역 언어 섹션. 전역 1개, 기본 `한국어 (ko)`. 저장은 `bridge.targetLang`(기존 설정 자동 보정, 없는 값은 `ko`).
2. **언어 카탈로그** — 표시 이름(한국어명 + 원어명), BCP-47 코드. 초기 후보:
   한국어, English, 日本語, 简体中文, 繁體中文, Español, Français, Deutsch, Italiano, Português, Русский, Tiếng Việt, ไทย, Bahasa Indonesia, العربية, हिन्दी.
3. **엔진별 코드 매핑ㆍ지원 표시**
   - Google(`tl`): zh-Hans→`zh-CN`, zh-Hant→`zh-TW` 등.
   - Edge(`to`): 엔진 코드 매핑.
   - Papago(`target`): 지원 언어만, 미지원이면 실행 전 안내.
   - ZenChat / Apple 브리지: `target` 전달. Apple은 계약상 `ko` 전용 → 미지원 목적 언어에서 사유 표시.
   - OpenAI 호환: 시스템 프롬프트에 목적 언어 English 이름 주입, `If the text is already <target>, return it unchanged.` 규칙을 목적 언어 기준으로 변경.
   - 엔진 선택 드롭다운/설명에 현재 목적 언어 지원 여부 표기(예: `Apple 번역 — 한국어만 지원`).
4. **원문 언어 확장** — 공급자 `src`/공용 원문 언어 선택에 `zh-Hans`, `zh-Hant`, `es`, `fr`, `de`, `vi`, `th`, `id`, `ar`, `hi` 추가(엔진이 auto 감지 가능한 경우 그대로 auto 유지).
5. **한국어 전용 동작 분기**
   - `koreanHeavy` 기반 이미 한국어 문단 건너뛰기: 목적 언어가 `ko`일 때만. 다른 목적 언어에서는 원문 보존 규칙을 엔진/프롬프트에 맡긴다(오탐으로 한국어 원문이 누락되지 않게).
   - 조사 교정ㆍ조사 휴리스틱ㆍ상대 시간ㆍ토큰 주변 조사 정리 등: `targetLang === 'ko'`일 때만.
   - 용어집은 사용자 지정 `원문=번역`이므로 목적 언어와 무관하게 유지(주석에 한국어 기준임을 명시).
6. **캐시 키** — `엔진 + 목적 언어 + 원문`으로 확장. 기존 `gctx.cache.v1` 키와 호환 위해 키 문자열에 목적 언어 포함(기본 한국어 캐시는 재사용 가능 여부 결정: 캐시 버전 태그 또는 키 변경으로 무효화).
7. **UI 라벨**
   - 설정: `번역 대상 언어` 선택 (기본 한국어), 한국어 전용 후처리 안내 문구.
   - 메뉴 항목: `한국어로 번역 / 원문 복원` → 선택 목적 언어에 따라 라벨 변경(예: `English로 번역` 대신 `영어로 번역`? 표기 방식은 목업에서 확정). 기본 `ko`는 기존 문구 유지.
   - 상태바ㆍ토스트 등 진행 문구는 우선 한국어 UI 유지(아래 제외).
8. **문서ㆍ테스트** — `docs/page-menu.md`, `docs/privacy.md`(전송 대상ㆍ목적 언어), `docs/troubleshooting.md`, `README*`, `docs/CHANGELOG.md`, `_workspace/gctx-test/`에 언어 매핑ㆍ프롬프트ㆍ후처리 분기ㆍ캐시 키 테스트 추가.

### 제외 (후속 제안)
- 설정ㆍ메뉴ㆍ오류 문구 등 **UI 크롬 자체의 다국어화**(영어/중국어 UI). 범위가 커서 별도 버전(v0.1.61+)으로 제안. 필요 시 이번에 함께 검토.
- Apple 번역 브리지 앱의 다중 언어팩 지원(별도 저장소).
- 자동 번역 사이트별 목적 언어(현재 전역 1개로 시작).
- 문서 중국어 번역.

## 3. 사용자에게 확인할 것
1. 위 범위(목적 언어 선택 + 엔진/후처리/캐시/메뉴 라벨)로 진행할지, UI 크롬 다국어까지 당장 할지.
2. 목적 언어 목록에 포함할 언어(기본 후보 16개 중 추가/제외).
3. 메뉴 라벨 표기: 예) `영어로 번역`(한국어 UI 유지) vs `Translate to English`(목적 언어에 맞춘 라벨).
