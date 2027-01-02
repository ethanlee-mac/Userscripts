# 개인정보와 네트워크

이 저장소의 스크립트는 분석ㆍ추적ㆍ텔레메트리를 사용하지 않습니다. 모든 소스는 [`src/`](../src/)의 빌드 없는 Plain JavaScript이며, 브라우저가 실행하는 그대로 읽을 수 있습니다.

이 문서는 스크립트가 접근하는 페이지 범위, 저장하는 값, 외부로 보내는 요청을 모두 정리합니다.

## 한눈에 보기

| 스크립트 | 실행 범위(`@match`) | 저장소 | 외부 요청 | `@grant` |
| --- | --- | --- | --- | --- |
| `youtube-tweaks` | YouTube (`youtube.com`, `youtu.be`, `youtube-nocookie.com` 등) | `localStorage` — `ytTweaks.cfg.v1` (YouTube 오리진별) | YouTube 자체 요청 외에 ① 제목ㆍ설명ㆍ댓글 한국어 번역용 Edge 번역 엔드포인트 ② 스폰서 구간 조회 `sponsor.ajay.app` | `none` |
| `selection-popbar` | 모든 사이트 (`*://*/*`) | `GM` — `spop.cfg.v1` (모든 사이트 공통). `GM` 불가 시 사이트별 `localStorage` 폴백. 환율 캐시 `spop-usdkrw`(`localStorage`) | 환율 조회 `api.frankfurter.app`뿐. 검색ㆍ앱 검색은 링크를 클릭할 때 브라우저가 이동 | `GM.getValue`, `GM.setValue` |
| `page-menu` | 모든 사이트 (`*://*/*`) | `GM` — `gctx.cfg.v1` 설정(표시 언어ㆍ번역 대상 언어ㆍOpenAI 호환 공급자 주소ㆍAPI 키 포함), `gctx.cache.v1` 번역 캐시. `GM` 불가 시 `localStorage` 폴백. 다크 모드는 사이트별 `localStorage` | 선택한 번역 엔진: 구글(기본)ㆍ엣지ㆍ파파고는 문단 텍스트와 목적 언어 코드를 전송. OpenAI 호환은 사용자가 직접 추가ㆍ저장한 공급자(기본 공급자ㆍ샘플 없음)의 API로 모델 목록(`/models`)과 문단 텍스트(`/chat/completions`) 전송. 젠챗ㆍ애플은 로컬 `127.0.0.1` 브리지만 호출 | `GM.getValue`, `GM.setValue`, `GM.xmlHttpRequest` |
| `page-zoom` | 모든 사이트 (`*://*/*`) | 없음 | 없음 | `none` |
| `hider` | 모든 사이트 (`*://*/*`) | `localStorage` — `bah.manual.v1` (사이트별 수동 숨김 규칙) | 없음(DOM/CSS 숨김만) | `none` |
| `gadgetcut-picjson` | AmazonㆍAliExpressㆍeBay 상품 페이지 | 없음 | 없음(클립보드 복사ㆍ파일 저장만) | `none` |

## 스크립트별 상세

### `youtube-tweaks`

- **저장**: 설정(화질, 자막, 데이터 절약, 스폰서 등)을 YouTube 오리진의 `localStorage`에 저장합니다. 기기ㆍ브라우저별이며 동기화되지 않습니다. YouTube 사이트 데이터를 지우면 기본값으로 돌아갑니다.
- **번역**: 제목ㆍ설명ㆍ댓글 한국어화와 AI 요약 표시에 Edge 공개 번역 엔드포인트(`edge.microsoft.com/translate/translatetext`)를 호출합니다. 해당 텍스트 조각이 Microsoft로 전송됩니다.
- **스폰서 구간**: `skipSponsor`가 켜져 있으면 SponsorBlock 공개 API(`sponsor.ajay.app/api/skipSegments`)로 영상 ID의 스폰서 구간을 조회합니다. 계정ㆍ쿠키는 보내지 않으며 조회 요청은 `credentials: omit`입니다.
- **YouTube 광고**: 자동 처리 기능(광고 스킵 클릭ㆍ음소거+배속ㆍ광고 슬롯 CSS 숨김)은 v2.8.35에서 제거됐습니다. 스크립트는 광고를 건드리지 않으며 네트워크 요청을 차단하거나 프록시하지 않습니다.

### `selection-popbar`

- **저장**: 버튼ㆍ검색 엔진ㆍ테마ㆍ위치ㆍ제외 사이트ㆍ환율 설정을 `GM` 저장소(`spop.cfg.v1`)에 모든 사이트 공통으로 저장합니다. Userscripts 앱이 `GM`을 제공하지 않으면 같은 키의 사이트별 `localStorage`로 폴백합니다.
- **외부 요청**: USD→KRW 환율을 `api.frankfurter.app/v1/latest?base=USD&symbols=KRW`에서 받아 캐시합니다. 그 외 자동 요청은 없습니다.
- **선택 텍스트**: 드래그한 텍스트는 어디로도 자동 전송하지 않습니다. 검색ㆍ앱 검색ㆍURL 이동은 사용자가 버튼을 클릭할 때 브라우저가 해당 주소로 이동하는 방식입니다.
- **앱 검색**: 기본 대상 URL은 설정 패널에서 바꿀 수 있습니다. 실제 요청은 클릭 시에만 발생합니다.

### `page-menu`

- **저장**: 메뉴 항목, 단축키, 읽기 모드 폭, 모바일 프리셋, 표시 언어, 번역 대상 언어, 번역 엔진ㆍ주소ㆍ용어집, OpenAI 호환 공급자 목록(이름ㆍ주소ㆍAPI 키ㆍ사용자가 고른 모델 여러 개ㆍ원문 언어), 자동 번역 사이트를 `GM` 저장소(`gctx.cfg.v1`)에 전역 저장합니다. 번역 캐시는 `gctx.cache.v1`에 최대 2,000개를 저장합니다. 어둡게 보기 상태만 사이트별 `localStorage`에 저장합니다.
- **번역 엔진별 데이터 흐름**:
  - **구글(기본)**: 문단 텍스트(보호 토큰으로 가린 URLㆍ코드ㆍ용어집 제외)를 목적 언어 코드(`tl=<lang>`, 기본 `ko`)와 함께 `translate.googleapis.com`으로 전송합니다. 비공식 엔드포인트입니다.
  - **엣지**: 문단 텍스트를 목적 언어 코드(`to=<lang>`, 기본 `ko`)와 함께 `edge.microsoft.com`으로 전송합니다.
  - **파파고**: 문단 텍스트를 목적 언어 코드(`target=<lang>`, 기본 `ko`)와 함께 `papago.naver.com`으로 전송합니다. CORS 때문에 `GM.xmlHttpRequest`를 사용합니다.
  - **젠챗**: `http://127.0.0.1:8793`의 ZenChat Bridge(맥 앱)로 보내고, 맥 앱이 같은 Wi-Fi의 본인 휴대폰으로 넘깁니다. 현재 목적 언어는 한국어(`target: "ko"`)만 지원합니다. API 키는 휴대폰에만 있고 스크립트에는 없습니다.
  - **애플**: `http://127.0.0.1:8794`의 ZenChat Bridge 안 Apple 온디바이스 번역 서버만 호출합니다(`target: "ko"` 전용). 본문이 맥 밖으로 나가지 않습니다.
  - **OpenAI 호환**: 사용자가 직접 추가ㆍ저장한 공급자의 API 주소(기본 공급자ㆍ샘플 없음)로 모델 목록(`/models`, 목록을 불러올 때만)과 문단 텍스트(`/chat/completions`)를 전송합니다. 공급자별 API 키는 `GM` 설정(`bridge.oaiProviders[].key`)에 저장되며 해당 공급자 요청의 `Authorization: Bearer` 헤더로만 쓰이고 콘솔ㆍ로그에 남지 않습니다.
- **주소 제한**: 젠챗ㆍ애플 주소는 `127.0.0.1`/`localhost` 루프백 HTTP만 허용합니다. OpenAI 호환 공급자 주소는 https 또는 루프백 HTTP만 허용합니다. 자동 번역 사이트별 엔진 설정으로도 페이지 본문을 임의의 호스트로 보낼 수 없습니다.
- **원문 보호**: 사용자명, 상대시간, 저장소 경로, URL, 코드 블록, 명령 플래그 등은 수집ㆍ전송 단계에서 제외하거나 자리표시자로 가립니다.

### `page-zoom`

- 저장소ㆍ쿠키ㆍ네트워크 요청이 없습니다. 페이지의 `html` 스타일과 `data-pz-*` 속성만 조작하며 새로고침하면 초기화됩니다.

### `hider`

- **저장**: `Alt+클릭`으로 수동 숨김한 규칙을 사이트별 `localStorage`(`bah.manual.v1`)에 저장합니다.
- **네트워크**: 요청이 없습니다. 표준 광고 선택자와 배지 텍스트를 기준으로 DOM을 `display:none` 처리하는 화면 숨김만 합니다. 광고 네트워크로 나가는 요청 자체는 차단하지 않습니다.

### `gadgetcut-picjson`

- 페이지 DOM에서 상품 정보를 읽어 브라우저 안에서만 JSON으로 정리합니다. 클립보드 복사 또는 로컬 파일 저장 외에 외부 전송ㆍ저장소가 없습니다.

## Safari 확장 권한

- 스크립트는 Userscripts 확장이 허용된 사이트에서만 실행됩니다. 사이트별 권한을 제한하면 해당 사이트에서는 스크립트가 동작하지 않습니다.
- `@inject-into content`는 `selection-popbar`와 `page-menu`가 `GM` API를 쓰기 위한 설정입니다. 이 스크립트들은 DOM만 다루며 페이지 스코프 전역 변수를 필요로 하지 않습니다.
- `GM.xmlHttpRequest`는 `page-menu`의 로컬 브리지ㆍ파파고ㆍOpenAI 호환 공급자 호출에만 사용합니다.

## 문제 신고

민감한 정보가 포함될 수 있는 보안 문제는 공개 이슈에 세부 내용을 적지 말고, GitHub 저장소의 **Security → Report a vulnerability** 비공개 채널이나 저장소 소유자에게 비공개로 알려 주세요.
