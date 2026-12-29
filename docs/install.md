# 설치 가이드

Safari(macOS)에는 `.user.js` 파일을 직접 실행하는 기능이 없습니다. 이 저장소의 스크립트는 무료 **Userscripts** 앱(App Store)의 Safari 웹 확장이 대신 불러와 실행합니다. 이 문서는 설치부터 스크립트별 준비까지 순서대로 안내합니다.

## 준비물

- macOS + 최신 Safari (모던 CSSㆍ`:has()`ㆍ`GM` API 사용)
- [Userscripts — App Store](https://apps.apple.com/app/userscripts/id1463298887)
- 이 저장소(클론 또는 ZIP 다운로드)
- (선택) `git` — 업데이트를 편하게 하려면 클론을 권장합니다

빌드 도구ㆍ패키지 관리자ㆍTampermonkey는 필요 없습니다.

## 1. 저장소 가져오기

터미널에서 클론합니다.

```sh
git clone https://github.com/ethanlee-mac/Userscripts.git
```

또는 GitHub에서 **Code → Download ZIP**으로 받아 압축을 풉니다.

스크립트 본체는 모두 저장소의 `src/` 폴더 바로 아래에 있습니다.

```
Userscripts/
└── src/
    ├── youtube-tweaks.user.js
    ├── selection-popbar.user.js
    ├── page-menu.user.js
    ├── page-zoom.user.js
    ├── hider.user.js
    └── gadgetcut-picjson.user.js
```

## 2. Userscripts 앱 설치와 스크립트 폴더 지정

1. App Store에서 **Userscripts**를 설치하고 앱을 한 번 엽니다.
2. 앱의 스크립트 디렉토리(scripts directory) 설정에서 위 저장소의 **`src/` 폴더**를 선택합니다.
   - 저장소 루트가 아니라 `src/` 자체를 골라야 합니다. 앱은 지정한 폴더 **바로 아래**의 `.user.js` 파일을 읽습니다.
   - 예: `/Users/<계정>/Documents/Apps/Userscripts/src`
3. macOS가 폴더 접근 권한을 물으면 **허용**합니다.

> [!TIP]
> 스크립트를 수정하거나 `git pull`로 업데이트할 때도 같은 폴더를 그대로 쓰면 됩니다.

## 3. Safari에서 확장 켜기

1. Safari 메뉴에서 **Safari → 설정 → 확장 프로그램**을 엽니다.
2. **Userscripts**를 켭니다.
3. 웹사이트 접근 권한을 설정합니다.
   - 모든 스크립트를 바로 쓰려면 **모든 웹사이트에서 항상 허용**을 선택합니다.
   - 사이트별로만 허용하려면 **물어보기**로 두고, 사용할 사이트에서 허용합니다. 이 경우 `@match *://*/*` 스크립트(`hider`, `selection-popbar`, `page-menu`, `page-zoom`)는 각 사이트마다 한 번 허용해야 합니다.
4. 툴바에 Userscripts 아이콘이 보이지 않으면 **Safari → 보기(또는 설정) → 툴바 사용자화**에서 추가합니다.

> [!IMPORTANT]
> 확장을 켜고 웹사이트 접근을 허용하기 전에는 어떤 스크립트도 실행되지 않습니다. `selection-popbar`와 `page-menu`는 `GM` 저장소를 쓰므로 확장 권한이 특히 필요합니다.

## 4. 스크립트 반영 확인

1. Safari 툴바의 **Userscripts 아이콘**을 눌러 팝업을 엽니다.
2. 팝업에 스크립트 6개가 보이는지 확인합니다.
3. 아무 페이지나 새로고침합니다.

보이지 않으면 [문제 해결](troubleshooting.md#스크립트가-팝업에-보이지-않거나-실행되지-않음)을 참고하세요.

## 5. 스크립트별 추가 준비

| 스크립트 | 추가로 필요한 것 | 확인 방법 |
| --- | --- | --- |
| `youtube-tweaks` | 없음 | YouTube 영상에서 플레이어 우상단 `⚙` 버튼 확인 |
| `selection-popbar` | 없음 (`GM` 전역 설정 = 확장 권한) | 아무 페이지에서 텍스트 드래그 → 바 표시, `⌥⇧S`로 설정 |
| `page-menu` | 없음. 기본 구글 번역은 바로 동작 | 아무 페이지 우클릭 → `•••` 아이콘 클릭 |
| `page-zoom` | 없음 | `⌥`+더블클릭 또는 `⌥=` |
| `hider` | 없음 | 페이지의 광고가 자동으로 가려지는지 확인, `Alt+클릭` 수동 숨김 |
| `gadgetcut-picjson` | 없음 | AmazonㆍAliExpressㆍeBay 상품 페이지 우하단 `◆ Pick` 버튼 |

### `page-menu` 번역 엔진 선택

기본값은 **구글**이며 추가 설치 없이 동작합니다. 문단 텍스트가 Google로 전송됩니다.

| 엔진 | 준비물 | 본문 전송 위치 |
| --- | --- | --- |
| 구글 (기본) | 없음 | Google (비공식 엔드포인트) |
| 엣지 | 없음 | Microsoft (비공식 엔드포인트) |
| 파파고 | 없음 | Naver |
| 젠챗 | 맥 앱 ZenChat Bridge 실행 + 같은 Wi-Fi의 휴대폰 Zen 연결 | 로컬 브리지(`127.0.0.1:8793`) → 본인 휴대폰 |
| 애플 | ZenChat Bridge에서 Apple 기기 내 번역 켬 + `en→ko` 언어팩 | 맥 안(온디바이스, `127.0.0.1:8794`) |
| oMLX | 맥에서 oMLX 서버 실행 + 번역 모델 + API 키 | 맥 안(로컬, `127.0.0.1:8000`) |

엔진ㆍ주소ㆍ연결 확인은 우클릭 메뉴 → `설정` → `번역 엔진`에서 합니다.

### `page-menu` + `page-zoom` 함께 쓰기

두 스크립트를 모두 설치하면 우클릭 메뉴에 `이 열 확대`와 현재 배율이 표시됩니다. 확대 상태에서는 `Esc`ㆍ`⌥0`ㆍ`⌥⇧Z`로 해제하세요. `page-zoom`이 없으면 메뉴에 `(Page Zoom 필요)` 안내만 나옵니다.

## 6. 업데이트

```sh
cd <저장소 경로>
git pull --ff-only
```

1. Safari 툴바의 Userscripts 아이콘을 한 번 눌러 팝업을 엽니다(앱이 변경된 파일을 다시 읽습니다).
2. 페이지를 새로고침합니다.
3. 버전 확인은 각 스크립트 문서의 진단 항목을 참고하세요. 예: `selection-popbar`는 콘솔에 `window.__spopVersion`, `youtube-tweaks`는 `⚙` 패널과 `[YTSub]` 로그, `page-menu`는 `[GCTX]` 로그.

ZIP으로 받았다면 새 ZIP을 풀어 `src/`를 덮어쓴 뒤 툴바 아이콘을 한 번 누릅니다.

## 7. 스크립트 하나만 설치ㆍ비활성화하기

- **하나만 설치**: 원하는 `src/<이름>.user.js` 한 파일을 Userscripts 앱에 지정한 스크립트 폴더 바로 아래에 복사합니다. 폴더에 다른 파일이 없어도 됩니다.
- **잠시 끄기**: 해당 `.user.js` 파일을 스크립트 폴더 밖으로 옮기거나 Safari 확장 설정에서 Userscripts를 끕니다. 페이지를 새로고침합니다.
- **설정 초기화**: 스크립트별로 다릅니다.
  - `youtube-tweaks` — `⚙` → 초기화(3초 안에 한 번 더)
  - `selection-popbar` — `⚙` → 초기화
  - `page-menu` — `설정` → 기본값 → 저장
  - `page-zoom` — 저장 없음(새로고침 시 100%)
  - `hider` — 해당 사이트에서 `Alt+Shift+클릭`
  - `gadgetcut-picjson` — 저장 없음

## 8. 보안ㆍ개인정보 요약

- 스크립트는 모두 빌드 없는 단일 Plain JS이며 `src/`에서 직접 읽을 수 있습니다.
- 분석ㆍ텔레메트리ㆍ자동 업로드는 없습니다.
- 외부로 나가는 데이터는 [개인정보와 네트워크](privacy.md) 표에 정리한 번역ㆍ환율ㆍ스폰서 조회뿐입니다.
- `hider`ㆍ`youtube-tweaks`는 광고를 화면에서 가리거나 건너뛸 뿐 네트워크 요청을 차단하지 않습니다.

## 9. 제거

1. Safari 확장 설정에서 Userscripts를 끄거나 삭제합니다.
2. 앱을 삭제하고, 필요하면 저장소 폴더와 앱이 만든 데이터를 지웁니다.
