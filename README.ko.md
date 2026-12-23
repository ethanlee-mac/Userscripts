# Userscripts

Safari(macOS)용 유저스크립트 모음. 단일 파일 Plain JS, 빌드 없음, 의존성 없음 — 붙여넣기로 설치.

[English](README.md)

## 준비물

- macOS Safari + [Userscripts](https://apps.apple.com/app/userscripts/id1463298887) 앱 (App Store).
- 앱의 스크립트 디렉토리를 이 저장소의 `src/`로 지정.
- 최초 실행 시 웹사이트 접근 허용.
- 파일 추가·수정 후에는 Safari 툴바 팝업을 1회 열어야 반영됨.

## 스크립트

| 스크립트 | 기능 | 문서 |
| --- | --- | --- |
| `youtube-fixed-resolution` | 유튜브 화질 고정(기본 240p), H.264 강제, 데이터 절약(미리보기 차단·썸네일 저해상도·자동재생 OFF·백그라운드/버퍼링 화질 강등), 외국어 영상 한국어 자막 자동 ON, 자막 위치(가로·세로) 저장, 네이티브 PIP, 스크롤 미니 플레이어, 라이브 채팅 보기/가리기와 패널 자리 반납, 제목·댓글 한국어화 + AI 요약, 속도·볼륨 기억, A-B 반복, 원본 오디오, `⚙` 설정 패널. 광고 차단 없음. | [문서](docs/youtube-fixed-resolution.md) |
| `selection-popbar` | 텍스트 선택 시 PopClip식 바: 복사, 검색(DDG·Google 등 다중 엔진), 달러↔원 환율, 앱 이름 검색 + `⚙` 설정 패널(버튼·엔진·표시·동작·사이트 제외, GM 전역 저장). | [문서](docs/selection-popbar.md) |
| `global-context-menu` | 우클릭 → 커서 왼쪽 `•••` 아이콘 → 전체 페이지 한국어 번역 (문단 단위, 코드 플래그·URL·따옴표 명령 원문 유지, 용어집으로 제품명 고정(기술 용어 프리셋 1클릭) / 같이 보기+원문 툴팁, 기본 구글 번역 — Chrome 번역과 같은 서비스 — 또는 엣지·파파고·ZenChat Bridge → 휴대폰 Zen·ZenChat Bridge 안의 Apple 기기 내 번역, 사용자명·상대시간·저장소 경로는 원문 유지), 모바일 창으로 보기 (디바이스 프리셋+가로/세로), 어둡게 보기, Safari 리더식 읽기 모드(본문만 추출, 리더 안 번역 지원). `설정` 패널에서 메뉴 항목·아이콘 동작·읽기 모드 폭·모바일 프리셋·번역 엔진·브릿지 주소를 전역 저장. | [문서](docs/global-context-menu.md) |
| `media-extractor` | 우클릭 🪄 아이콘 → 이미지·영상 URL 목록 패널 + 복사 + 호버 미리보기. | [문서](docs/media-extractor.md) |
| `page-zoom` | ⌥+더블클릭 스마트 줌 — 클릭한 문단이 속한 열을 창 폭에 맞춰 확대(다시 누르면 해제), ⌥ + `=`/`−`/`0` 페이지 배율 100~400%, 우측 상단 배율 배지. | [문서](docs/page-zoom.md) |
| `banner-ad-hider` | 표준 광고 슬롯·네트워크 선택자, 자가 호스팅 리디렉트 배너, 늦게 뜨는 모서리 고정 팝업, `AD`/`광고`/`Sponsored` 배지 카드 배너를 자동 숨김. `Alt+클릭` 수동 숨김(사이트별 기억), `Alt+Shift+클릭` 초기화. 화면 숨김만 하며 네트워크 차단 없음. | [문서](docs/banner-ad-hider.md) |
| `gadgetmaker-pick` | Amazon/AliExpress/eBay 상품 페이지 우하단 `◆ Pick` 버튼 → 계약 v2 JSON 추출 → 미리보기 → 복사. | [문서](docs/gadgetmaker-pick.md) |

## 문서

- `docs/<키>.md` — 스크립트별 living doc (`<키>` = 파일명에서 `.user.js` 제외).
- `docs/plans/PLAN_v<버전>_<키>.md` — 버전별 PLAN, 구 버전 보관.

## 검증

```sh
node --check src/<이름>.user.js
```

이후 Safari에서 수동 테스트 (각 문서 검증 항목 참조).
