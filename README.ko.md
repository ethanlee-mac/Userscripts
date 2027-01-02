# Userscripts

Safari(macOS)용 유저스크립트 모음 — YouTube 트윅, 전체 페이지 한국어 번역, 텍스트 선택 팝바, 읽기 모드, 스마트 줌, 광고 가리기, 상품 JSON 추출.

Plain JavaScript, 빌드 없음, 의존성 없음, 추적·텔레메트리 없음. MIT 라이선스 무료 오픈소스.

[English](README.md) · [설치 가이드](docs/install.md) · [개인정보·네트워크](docs/privacy.md) · [문제 해결](docs/troubleshooting.md) · [문서 목차](docs/README.md)

## Userscripts 앱이 필요한 이유

Safari는 `.user.js` 파일을 스스로 실행하지 못합니다. 이 스크립트들은 무료 **Userscripts** Safari 웹 확장이 불러와 실행합니다.

- [App Store의 Userscripts](https://apps.apple.com/app/userscripts/id1463298887) (macOS Safari)
- Tampermonkey·빌드 도구·Safari Web Inspector는 필요 없습니다.

확장은 사용자가 지정한 폴더를 지켜보다가 폴더 안의 `.user.js` 파일을 `@match`에 맞는 페이지에 주입합니다.

## 빠른 시작

1. **앱 설치** — 위 App Store 링크에서 Userscripts를 설치하고 한 번 실행합니다.
2. **저장소 준비** — 클론하거나 ZIP으로 내려받습니다.

   ```sh
   git clone https://github.com/ethanlee-mac/Userscripts.git
   ```

3. **앱에 `src/` 폴더 지정** — Userscripts 앱에서 이 저장소의 `src/` 폴더를 스크립트 디렉토리로 선택합니다(예: `~/Documents/Apps/Userscripts/src`). 저장소 루트가 아니라 `src/` 자체를 골라야 합니다. macOS가 폴더 접근을 물으면 허용합니다.
4. **Safari에서 확장 켜기** — **Safari → 설정 → 확장 프로그램**에서 **Userscripts**를 켜고 웹사이트 접근을 허용합니다(*모든 웹사이트에서 항상 허용* 또는 사용하는 사이트만). 웹사이트 접근을 허용하기 전에는 어느 스크립트도 실행되지 않습니다.
5. **스크립트 불러오기** — Safari 툴바의 **Userscripts 아이콘**을 한 번 눌러 팝업을 연 뒤 페이지를 새로고침합니다. 스크립트 6개가 목록에 보이면 준비 완료입니다.
6. **한 사이트에서 확인** — 예: YouTube를 열고 플레이어 우상단 `⚙` 버튼을 눌러 보거나, 아무 페이지에서 텍스트를 드래그해 팝바를 띄워 봅니다.

> `git pull` 후이거나 스크립트를 직접 고친 뒤에는 Safari 툴바의 Userscripts 아이콘을 한 번 눌러야 변경이 반영됩니다. 설치 단계·스크립트별 준비물·권한 설명은 [설치 가이드](docs/install.md)에 자세히 정리했습니다.

### 업데이트

```sh
git pull --ff-only
```

그다음 Safari 툴바의 Userscripts 아이콘을 한 번 누르고 페이지를 새로고침합니다.

### 스크립트 하나만 설치

원하는 `src/<이름>.user.js` 파일을 Userscripts 앱에 지정한 스크립트 폴더에 복사하고 툴바 아이콘을 한 번 누릅니다. 이 저장소는 6개 스크립트가 모두 `src/` 바로 아래 있으므로, `src/`를 지정하면 함께 설치·업데이트됩니다.

## 스크립트

| 스크립트 | 기능 | 나타나는 곳 | 문서 |
| --- | --- | --- | --- |
| [`youtube-tweaks`](src/youtube-tweaks.user.js) | YouTube 화질 고정(기본 240p), H.264 우선, 데이터 절약(미리보기 차단·썸네일 저해상도·자동재생 OFF·백그라운드/버퍼링 화질 강등), 외국어 영상 한국어 자막 자동 ON, 자막 위치 저장, 네이티브 PIP, 스크롤 미니 플레이어, 제목·설명·댓글 한국어화 + AI 요약, 라이브 채팅 보기/가리기, 속도·볼륨 기억, A-B 반복, 원본 오디오, 상품·스폰서 가리기, 임베드 지원. | YouTube 시청/Shorts/임베드 페이지. 플레이어 우상단 `⧉`(PIP)·`ⓘ`(로그)·채팅·`✦`(요약)·`⚙`(설정) 버튼 | [문서](docs/youtube-tweaks.md) |
| [`selection-popbar`](src/selection-popbar.user.js) | 텍스트 드래그 선택 시 PopClip식 플로팅 바: 복사, URL 열기, 다중 엔진 검색, 달러↔원 환율, 앱 이름 검색 + `⚙` 설정 패널(버튼·순서·엔진·테마·위치·제외 사이트·전역 설정). | 모든 웹사이트에서 텍스트를 드래그했을 때 | [문서](docs/selection-popbar.md) |
| [`page-menu`](src/page-menu.user.js) | 우클릭 → `•••` 아이콘 → 전체 페이지 번역(16개 목적 언어 선택, 기본 한국어, 문단 단위, 같이 보기 원문 툴팁, 용어집, 코드·URL 보호, 6개 엔진), 모바일 창 미리보기(프리셋·회전·새 창), 어둡게 보기, Safari 리더식 읽기 모드, 열 확대 연동, 키보드 단축키. | 모든 웹사이트, 우클릭 후 커서 옆 `•••` 아이콘(아이콘을 끄면 `⌥`+우클릭) | [문서](docs/page-menu.md) |
| [`page-zoom`](src/page-zoom.user.js) | `⌥`+더블클릭 스마트 줌 — 클릭한 열을 창 폭에 맞춰 확대(다시 누르면 해제), `⌥=`/`⌥-`/`⌥0` 페이지 배율 100~400%, 배율 배지. | 모든 웹사이트, 단축키 또는 `page-menu` 항목으로 필요할 때만 | [문서](docs/page-zoom.md) |
| [`hider`](src/hider.user.js) | 표준 광고 슬롯·네트워크, 광고 커스텀 엘리먼트, `AD`/`광고`/`Sponsored` 배지 카드, 자가 호스팅 배너, 고정 모서리 팝업·전면 인터스티셜을 자동 숨김. `Alt+클릭` 수동 숨김(사이트별 기억), `Alt+Shift+클릭` 그 사이트 규칙 초기화. 화면 숨김만 하며 네트워크 차단 없음. | 모든 웹사이트에서 자동 | [문서](docs/hider.md) |
| [`gadgetcut-picjson`](src/gadgetcut-picjson.user.js) | 상품 페이지에서 `◆ Pick` 버튼 → 제목·브랜드·가격·이미지·옵션/스펙·특징·평점·AI 요약을 계약 v2 JSON으로 추출 → 편집 가능한 미리보기 → 복사·저장. | Amazon·AliExpress·eBay 상품 페이지 우하단 버튼 | [문서](docs/gadgetcut-picjson.md) |

## 스크립트별 사용법

### `youtube-tweaks`

- **주 용도**: 작고 안정적인 화질ㆍ적은 데이터로 YouTube를 보면서, 외국어 영상은 한국어 자막을 자동으로 켜고 플레이어를 편하게 씁니다.
- **설정 열기**: 플레이어 우상단 `⚙` 클릭. 설정은 브라우저별 `localStorage`(`ytTweaks.cfg.v1`)에 저장되고 패널에서 내보내기·가져오기·초기화가 됩니다.
- **플레이어 버튼**: `⧉` PIP, `ⓘ` 로그, 채팅 토글(라이브 채팅이 있는 시청 페이지), `✦` AI 요약, `⚙` 설정.
- **주요 기본값**: 목표 화질 240p, H.264 우선, 데이터 절약 ON, 외국어 영상 한국어 자막 자동 ON, 스폰서·상품 카드 가리기 ON. 모두 `⚙`에서 끄고 켤 수 있습니다.
- **YouTube 광고 자동 처리 제거 (v2.8.35)**: 자동 스킵 클릭ㆍ음소거+16배속ㆍ광고 슬롯 CSS 숨김은 YouTube anti-adblock 차단 화면을 유발해 제거했습니다. 광고는 정상 재생되며 필요하면 직접 스킵 버튼을 누르세요. 네트워크 수준 광고 차단기는 아니므로 요청 차단이 필요하면 Safari 콘텐츠 차단기(AdGuard for Safari/Mini 등)를 함께 쓰세요. 제목·설명·댓글 한국어 번역은 Edge 공개 번역 엔드포인트를, 스폰서 구간은 `sponsor.ajay.app`을 사용합니다.

### `selection-popbar`

- **주 용도**: 텍스트를 선택한 뒤 컨텍스트 메뉴까지 가지 않고 바로 복사ㆍ검색ㆍURL 열기ㆍ환율 계산을 합니다.
- **버튼**: `복사`, `이동`(URL일 때), `검색`(DuckDuckGo·Google·네이버·Bing·직접 URL), `환율`(금액일 때 ≈ 원화), `앱 검색`(영문 앱 이름일 때), `⚙`.
- **설정 열기**: 바 오른쪽 `⚙` 또는 `⌥⇧S`. 버튼 표시/순서, 검색 엔진, 테마, 위치, 표시 지연, 최소 글자 수, 제외 사이트, 환율 갱신 주기 등을 바꿉니다.
- **저장**: 모든 사이트 공통 `GM` 저장소(`spop.cfg.v1`). `GM`을 못 쓰면 사이트별 `localStorage`로 폴백합니다.
- **개인정보**: 자동 외부 요청은 환율 조회(`api.frankfurter.app`)뿐이며, 드래그한 텍스트는 서버로 보내지 않습니다.

### `page-menu`

- **주 용도**: 상시 툴바 없이 우클릭 메뉴 하나로 페이지 번역ㆍ읽기 모드ㆍ다크 모드ㆍ모바일 창을 씁니다.
- **메뉴 열기**: 페이지에서 우클릭 → 커서 옆 `•••` 아이콘 클릭 (아이콘을 끄면 `⌥`+우클릭).
- **단축키**: `⌥⇧T` 번역/원문 복원, `⌥⇧R` 읽기 모드, `⌥⇧D` 어둡게 보기, `⌥⇧M` 모바일 창, `⌥⇧Z` 이 열 확대(`page-zoom` 필요), `⌥⇧,` 설정. 설정에서 키 변경 가능.
- **번역 대상 언어**: 기본은 한국어이고 설정의 `번역 언어`에서 영어ㆍ일본어ㆍ중국어(간체/번체) 등 16개 언어로 바꿀 수 있습니다. 목적 언어를 바꾸면 메뉴 라벨과 번역 결과가 함께 바뀌고, 엔진이 지원하지 않는 조합(AppleㆍZenChat은 한국어만, Papago는 아랍어ㆍ힌디어 미지원)은 선택지에 표시하고 실행 전에 안내합니다.
- **표시 언어**: 기본은 한국어이고 설정의 `표시 언어`에서 한국어(기본)ㆍEnglishㆍ日本語 중 고를 수 있습니다. 번역 결과 언어인 `번역 언어`와 별개이며, 메뉴ㆍ설정ㆍ상태바ㆍ토스트ㆍ읽기 모드ㆍ모바일 창 도구 모음ㆍ엔진 안내가 선택한 표시 언어로 바뀝니다. 설정 패널에서 바꾸면 즉시 미리보기되고, `저장`하면 전체에 적용되며 저장하지 않고 닫으면 되돌아갑니다. 콘솔 로그ㆍ내부 프롬프트ㆍ용어집 프리셋ㆍ한국어 전용 후처리 규칙은 번역되지 않습니다.
- **번역 엔진**: 구글(기본), Microsoft Edge, 네이버 파파고, ZenChat Bridge(맥 로컬 앱 → 휴대폰), 브리지 안의 Apple 기기 내 번역, OpenAI 호환 공급자 직접 추가ㆍ편집ㆍ삭제(기본 공급자ㆍ샘플 없음, 모델 불러오기ㆍ다중 선택, 엔진 선택지는 `공급자 이름 - 모델`). 구글·엣지·파파고는 문단 텍스트를 해당 서비스로 전송하고, OpenAI 호환은 사용자가 고른 공급자-모델로 전송하며, ZenChat·Apple은 본문이 외부 클라우드로 나가지 않습니다(Apple은 로컬, ZenChat은 로컬 브리지를 거쳐 본인 휴대폰).
- **설정**: 우클릭 메뉴 → `설정`. 메뉴 항목, 진입 아이콘, 단축키, 자동 번역 사이트, 읽기 모드 폭, 모바일 프리셋, 표시 언어, 번역 대상 언어, 번역 엔진, 용어집, 브리지 주소를 `GM` 저장소(`gctx.cfg.v1`)에 전역 저장합니다.

### `page-zoom`

- **스마트 줌**: `⌥`+더블클릭 — 클릭한 문단ㆍ이미지가 속한 열을 창 폭에 맞춰 확대. 같은 열을 다시 더블클릭하거나 `Esc`ㆍ`⌥0`으로 해제.
- **페이지 배율**: `⌥=` 확대, `⌥-` 축소(100~400%), `⌥0` 100% 복원. 우측 상단 배율 배지가 1.5초 표시됩니다.
- **`page-menu` 연동**: 우클릭 메뉴에 `이 열 확대`/`확대 해제`와 현재 배율이 표시됩니다. 확대 상태에서는 `Esc`로 해제하는 것이 확실합니다.
- **저장 없음**: 새로고침하면 100%로 돌아갑니다. 설정ㆍ네트워크 요청 없음.

### `hider`

- **주 용도**: Safari 콘텐츠 차단기가 없는 환경에서 광고ㆍ스폰서 배너를 화면에서 가립니다.
- **수동 규칙**: `Alt+클릭`(⌥+클릭)으로 클릭한 배너를 사이트별로 숨기고, `Alt+Shift+클릭`으로 그 사이트의 수동 규칙을 초기화합니다. 규칙은 사이트별 `localStorage`(`bah.manual.v1`)에 저장됩니다.
- **주의**: CSS/DOM 숨김만 하므로 광고 네트워크 요청은 그대로 전송됩니다. 네트워크 차단은 콘텐츠 차단기의 역할입니다. 별도 설정 패널은 없습니다.

### `gadgetcut-picjson`

- **주 용도**: AmazonㆍAliExpressㆍeBay 상품 페이지 우하단 `◆ Pick` 버튼으로 상품 정보 JSON을 만듭니다. 제목, 브랜드, 가격, 이미지, 특징, 스펙, 동영상, 설명, 평점, 알리 AI 요약이 포함됩니다.
- **동작**: 2단 패널에서 미리보기ㆍ편집 후 JSON 복사 또는 `<상품이름>.json` 저장. 원본/제휴 링크는 직접 고칠 수 있습니다.
- **개인정보**: 로컬에서만 동작하며 서버로 보내지 않습니다. 설정ㆍ저장소 없음.

## 개인정보와 권한

- 분석ㆍ추적ㆍ텔레메트리 없음. 모든 소스는 [`src/`](src/)의 읽기 쉬운 Plain JavaScript입니다.
- 네트워크 사용은 스크립트별로 아래 표와 [개인정보 가이드](docs/privacy.md)에 정리한 대상뿐입니다.
- `selection-popbar`와 `page-menu`는 설정을 사이트 공통으로 쓰기 위해 `GM.getValue`/`GM.setValue`(및 `page-menu`의 로컬 브리지ㆍ파파고 호출용 `GM.xmlHttpRequest`)를 사용합니다. 나머지 스크립트는 `@grant none`이며 DOM만 다룹니다.
- `hider`는 광고를 화면에서 가리고, `youtube-tweaks`는 스폰서ㆍ상품 카드를 가릴 뿐 브라우저 네트워크 요청을 차단하지 않습니다.

| 스크립트 | 저장소 | 네트워크 요청 | `@grant` |
| --- | --- | --- | --- |
| `youtube-tweaks` | `localStorage` (`ytTweaks.cfg.v1`) | YouTube 페이지, 제목ㆍ댓글 한국어 번역용 Edge 번역 엔드포인트, 스폰서 구간 조회 `sponsor.ajay.app` | `none` |
| `selection-popbar` | `GM` (`spop.cfg.v1`), `localStorage` 폴백, 환율 캐시 `localStorage` | 환율 `api.frankfurter.app`; 검색ㆍ앱 검색 링크는 클릭할 때만 이동 | `GM.getValue`, `GM.setValue` |
| `page-menu` | `GM` (`gctx.cfg.v1`, `gctx.cache.v1`), `localStorage` 폴백, 사이트별 다크 모드 상태 | 선택한 번역 엔진(구글 기본 / 엣지 / 파파고)과 목적 언어 코드(`tl`/`to`/`target`), 로컬 브리지 `127.0.0.1`(젠챗ㆍ애플), 사용자가 추가한 OpenAI 호환 공급자 주소(기본 공급자ㆍ샘플 없음)와 공급자별 API 키ㆍ선택 모델 | `GM.getValue`, `GM.setValue`, `GM.xmlHttpRequest` |
| `page-zoom` | 없음 | 없음 | `none` |
| `hider` | `localStorage` (`bah.manual.v1`, 사이트별) | 없음(DOM 숨김만) | `none` |
| `gadgetcut-picjson` | 없음 | 없음 | `none` |

## 문서와 개발

스크립트는 모두 빌드 없는 단일 `.user.js` 파일이며 자동 테스트 스위트는 없습니다.

```sh
node --check src/youtube-tweaks.user.js
node --check src/selection-popbar.user.js
node --check src/page-menu.user.js
node --check src/page-zoom.user.js
node --check src/hider.user.js
node --check src/gadgetcut-picjson.user.js
```

Safari에서 수동 확인합니다(각 스크립트 문서의 검증 항목 참조). 프로젝트 규칙ㆍ버전 관리(스크립트 `@version` 올림과 새 PLAN 파일 한 쌍)ㆍ기여 절차는 [CONTRIBUTING.md](CONTRIBUTING.md)에 있습니다.

- `docs/<키>.md` — 스크립트별 living doc (`<키>` = 파일명에서 `.user.js` 제외).
- `docs/plans/PLAN_v<버전>_<키>.md` — 버전별 PLAN, 구 버전 보관.
- [docs/README.md](docs/README.md) — 문서 목차.
- [docs/install.md](docs/install.md) — Userscripts 앱 설치ㆍ설정 단계별 안내.
- [docs/privacy.md](docs/privacy.md) — 권한ㆍ저장소ㆍ네트워크 목적지.
- [docs/troubleshooting.md](docs/troubleshooting.md) — 자주 겪는 문제와 해결.

## 라이선스

MIT © Ethan Lee. [LICENSE](LICENSE) 참조.
