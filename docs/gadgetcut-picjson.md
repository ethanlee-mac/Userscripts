# gadgetcut-picjson
> 스크립트: `src/gadgetcut-picjson.user.js` (v0.4.10) | PLAN: `docs/plans/PLAN_v0.4.10_gadgetmaker-pick.md`
> 원본: GiftToMe `apps/ext` (GadgetMaker Pick, MV3) — nativeMessaging 제외 이식.

## 빠른 시작

- **쓰는 법**: AmazonㆍAliExpressㆍeBay 상품 페이지 우하단 `◆ Pick` 버튼을 클릭 → 추출된 계약 v2 JSON을 넓은 2컬럼 패널에서 미리보기ㆍ편집 → JSON 복사 또는 `<상품이름>.json` 저장.
- **무엇을 뽑나**: 제목, 브랜드, 가격, 이미지, 옵션/스펙, 특징, 동영상, 설명, 평점, 알리 AI 상품 요약(있을 때만), 원본/제휴 링크. 일부 값과 링크는 패널에서 직접 고칠 수 있습니다.
- **동작 범위**: Amazon(`/dp/` 등)ㆍAliExpress(`/item/`)ㆍeBay(`/itm/`) 상품 상세 경로에서만 동작합니다. 목록ㆍ검색 페이지에는 버튼이 뜨지 않습니다.
- **설정ㆍ저장ㆍ네트워크 없음**: 동작이 고정되어 있고, 데이터는 클립보드와 내려받는 JSON 파일로만 나갑니다. 서버 전송이나 저장소가 없습니다.

## 개요
상품페이지 우하단 `◆ Pick` 버튼 → 클릭 시 계약 v2 JSON 추출 → 넓은 2컬럼 패널 미리보기·편집(AI 요약/어필·원본 링크) → JSON 복사 또는 `상품이름.json` 파일 저장. `@run-at document-idle`, `@grant none`.

## 설정값
- 없음 (동작 고정). 대상 URL: `amazon.com`·`aliexpress.com`·`ebay.com` 상품 경로 (`/item/`·`/dp/`·`/itm/`·`/product/`).

## 기능
1. **추출** — 원본 `extract.js` 동일 로직 (JSON-LD 우선 → 마켓별 셀렉터). 계약 v2 필드 + `brand`(없으면 "") 그대로.
2. **브랜드** — JSON-LD `brand` → meta(`og:brand` 등) → `itemprop=brand` → 마켓별 DOM(아마존 byline·알리 brand-name·이베이 specifics) → 스펙표 `Brand:/브랜드:` 행 → 스펙 라벨표(라벨 셀 + 값 셀 분리형, 예: `브랜드 이름 | ZEUSLAP`) 순. `Visit the X Store`·`Brand:` 접두 정리.
3. **알리 이미지** — **상품 갤러리로 한정 수집**: `DCData.imagePathList`(정본 원본) → 갤러리 DOM(`div.main-image--wrap` 등, 120px 미만 아이콘 제외) → JSON-LD/`og:image` 순. kf ID 기준 중복 제거 후 **원본 URL로 정규화** — 리사이즈 접미사(`_220x220q75.jpg_.avif`, `_960x960q75…`, `.jpg_220x220q75.jpg_.avif`)를 제거하고 원래 확장자를 유지한 `kf/<ID>.jpg`를 쓴다(확장자 없는 `kf/<ID>`, `.png`는 404). 아이콘·배지 경로(`kf/<ID>/48x48|60x60|80x80|100x100|120x120|160x160|200x200|220x220.(png|jpg|webp)`)는 거부. 페이지 전역 `img[src*=ae-pic]` 스캔(~87개)은 무관 이미지가 섞여 **사용하지 않음**. 안전 상한 40장.
4. **알리 특징** — 스펙표 `div.specification--prop`의 `title`/`desc` 쌍을 **라벨 별칭·값 정규화 후** `라벨: 값`으로 수집. 접힌 스펙은 `더 보기`를 1회 자동 클릭(페이지 상태 변경)하고 150ms×8 폴링. `specifications`에는 **전체 쌍을 원형 보존**, `features`에는 인증·유통 잡항목(`KC 인증`·`원산지`·`모양` 등)을 빼고 대본 순서로 정렬. 대본 3줄이 앞에서부터 읽히도록 화면 → 키보드 → 연결/전원 → 오디오 → 소재/기타 → 브랜드 순 그룹 정렬, 그룹 내부는 `화면 크기 → 해상도 → 패널 → 화면 유형 → 주사율 → 밝기` 순. 실패 시 본문 텍스트 폴백.
5. **알리 가격** — `[class*=price-kr--current]` → `[class*=price--current]` → `.product-price-value`/`.price-default` → `og:price:amount` → JSON-LD 순. 프로모션 꼬리(`신규 회원 전용 혜택가`, `가격인하 …`)를 잘라 첫 통화+숫자만 남기고 `currency`를 유도.
6. **패널** — 920px 와이드(화면에 맞춰 축소, 높이 90vh), 헤더·본문·푸터의 세로 flex. 본문은 2컬럼 그리드로 왼쪽은 상품 미리보기(제목·브랜드·가격·좌측 세로 썸네일+대표 이미지·특징·영상 링크·스펙 요약), 오른쪽은 편집 영역(AI 요약 textarea·`자동 수집`·어필/원본 입력·오류). 왼쪽/오른쪽 컬럼이 각각 독립 스크롤되고, 820px 이하에서는 1컬럼으로 전환된다. 미리보기는 이미지 24장·특징 20개까지(JSON에는 40장·전체 특징), 대표 이미지 최대 340px(`contain`, 가운데 정렬). `JSON 복사`·`JSON 저장` 버튼과 상태 메시지는 본문 밖 **하단 고정 푸터**라 내용이 길어도 스크롤 없이 누를 수 있다. 상태 메시지는 왼쪽, 버튼은 오른쪽 정렬(`.gmp-actions`, `margin-left:auto`).
7. **동영상** — 쿼리 차이 동일 URL 병합. `.m3u8`(HLS)은 제외하고 mp4 등 다운로드 가능 것만.
8. **이베이 특징** — Item specifics(`dt` 라벨 + `dd` 값)를 `라벨: 값` 8개로 우선, 없으면 레거시 셀렉터.
9. **복사·저장** — 복사는 `navigator.clipboard` + textarea 폴백으로 compact JSON. `JSON 저장`은 현재 패널 입력값을 반영한 JSON 을 2-space pretty print 로 만들어 `{상품이름}.json` 으로 다운로드한다. 파일명은 `\\ / : * ? " < > |`·제어 문자를 공백으로 바꾸고 앞뒤 점·공백을 제거한 뒤 60자로 제한(한글 유지), 제목이 없으면 `pick.json`. `Blob`+`<a download>` 우선, 실패 시 data URL 폴백.
10. **알리 AI 상품 요약** — 제목이 `AI 상품 요약`(영문 `AI-generated … summary`, 중문 `AI 商品总结/摘要`)인 요소를 찾아 카드 컨테이너의 `li` 텍스트를 전부 수집해 `aiSummary: string[]`로 넣는다. **`더 보기`로 접힌 항목도 `li`가 DOM에 있으면 textContent로 읽으므로 클릭 없이 전체(실측 7개)가 들어간다.** `li`가 5개 이하인 경우에만 카드 안 `더 보기/See more/展开` 버튼을 1회 눌러 300ms 대기 후 재수집(지연 렌더 대비). `면책 조항` 문구·제목 텍스트·10자 이하·중복은 제외, 상한 20개·항목당 300자. 카드가 없으면 **`aiSummary` 키 자체를 넣지 않는다**(빈 배열도 아님). 패널의 `AI 요약 (자동/수동)` textarea 는 자동 수집값을 줄바꿈으로 채우고 항상 수정 가능하며, 요약이 없는 상품은 한 줄에 하나씩 직접 입력하면 저장·복사 시 `aiSummary` 로 들어간다. `자동 수집` 버튼은 `collectAiSummary()` 를 다시 실행한다(실패 시 기존 입력 유지). 한 줄 = 항목 1개, 항목당 300자·최대 20개·중복 제거, 비우면 `aiSummary` 키 제거. **페이지 내 입력 유지**: 편집한 AI 요약·어필·원본 링크는 canonical `originalUrl` 기준 문서 메모리 초안에 저장되어 X 로 닫았다가 같은 페이지에서 다시 Pick 해도 유지된다. 비운 값도 유지되며, 다른 상품 페이지로 이동하거나 새로고침하면 초기화된다(`localStorage` 미사용).
11. **링크** — `originalUrl`(canonical: 알리 origin+pathname / 아마존 `/dp/ASIN` 정규화) + `affiliateUrl`(없으면 `""`). `url`은 `originalUrl`과 동일하게 세팅해 추적·사용자 파라미터를 배제. 알리=SiteStripe `링크받기` 모달 DOM 읽기. 아마존=모달에 링크 텍스트가 없어 `Tracking ID`로 Full Link 조립(`?tag=`) + `Copy affiliate link` 클릭 시 클립보드 후크로 Short(`amzn.to`) 캡처. 3마켓 공통 수동 입력 박스(어필/원본) — 복사·저장 시 입력값으로 덮어쓰고, 원본 링크를 고치면 `url` 도 함께 갱신. 계약 v2 유지(추가 필드만).

## Pick JSON 규격 (알리)
`extract()`가 채우는 계약 v2 필드. 추가 필드 `specifications`는 GadgetCut `PickPayload`의 Codable에서 무시되므로 기존 계약을 깨지 않는다. `aiSummary`는 AI 요약 노드가 있을 때만 붙는 선택 필드(없으면 키 생략)라 더 안전하다.

| 필드 | 알리 채움 규칙 |
|---|---|
| `title` | `og:title` → `h1[data-pl]`. `- AliExpress` 꼬리 제거, 200자 |
| `brand` | JSON-LD → meta/DOM → 정규화된 스펙 `브랜드`(원문 `브랜드 이름`) 순. 없으면 `""` |
| `priceText` | 표시가 → `og:price:amount` → JSON-LD. 프로모션 문구를 잘라 `₩357,959` 형태만 |
| `currency` | 가격 기호에서 `KRW`·`USD`·`EUR`·`GBP`·`JPY` 유도 |
| `originalUrl` / `url` | canonical `https://ko.aliexpress.com/item/<ID>.html`. **`url`도 같은 값**이라 추적 파라미터가 남지 않는다 |
| `images` | 갤러리 원본 최대 40장(아래 규칙) |
| `features` | 잡항목 제외·대본 순서로 정렬된 `라벨: 값` |
| `specifications` | **전체 스펙** `{ "<라벨>": "<값>" }` — 잡항목 포함, 라벨·값 정규화 |
| `description` | 스펙 기반 3문장 합성(문단 3개) |
| `aiSummary` | **선택** — `AI 상품 요약` 카드 불릿 `string[]`(더보기 접힘 포함, 상한 20) 또는 패널에서 직접 입력·수정한 줄 목록. 비어 있으면 키 생략 |

```json
{
  "title": "LESOWN 14.5인치 휴대용 모니터 …",
  "brand": "lesown",
  "priceText": "₩357,959",
  "currency": "KRW",
  "originalUrl": "https://ko.aliexpress.com/item/1005012592818123.html",
  "url": "https://ko.aliexpress.com/item/1005012592818123.html",
  "images": ["https://ae01.alicdn.com/kf/S…jpg"],
  "features": ["화면 크기: 14.5인치", "해상도: 2560×1080", "패널: IPS", "…"],
  "specifications": { "화면 크기": "14.5인치", "해상도": "2560×1080", "패널": "IPS" },
  "description": "14.5인치 IPS 패널 디스플레이에 … 갖췄습니다.\n또한 … 지원합니다.\n… 적합합니다.",
  "aiSummary": ["14.5인치 IPS 휴대용 모니터 …", "USB-C·미니 HDMI …", "…"]
}
```

### 이미지 정본
- 출처는 **상품 갤러리로 한정**: `DCData.imagePathList` → 갤러리 DOM → JSON-LD/`og:image`. 갤러리 밖 페이지 이미지 스캔 금지.
- kf ID(`/kf/<ID>`) 기준 중복 제거. 리사이즈 접미사(`_220x220q75.jpg_.avif`, `.jpg_960x960q75…`)를 제거하고 **원래 확장자를 유지한 `kf/<ID>.jpg`** 를 쓴다(확장자 없는 `kf/<ID>`, `.png`는 404).
- `kf/<ID>/48x48.png`·`220x220.webp` 같은 아이콘·배지 경로는 거부하고, DOM 썸네일도 120px 미만은 제외.

### 라벨·값 정규화
- 라벨 별칭: `디스플레이 크기→화면 크기`, `패널 유형→패널`, `재생률→주사율`, `디스플레이 비율→화면 비율`, `인터페이스 유형→인터페이스`, `키보드 표준→배열`, `백라이트 유형→백라이트`, `핫스왑 스위치→핫스왑`, `키캡 소재→키캡`, `배터리 포함→배터리`, `작풍→스타일`, `브랜드 이름→브랜드`.
- 값: Hz 표기 통일, `x`·`*`→`×`, `cd/m`→`cd/m²`, `호환` 꼬리 제거, 화면 크기 숫자에 `인치` 부착, `~의 경우` 꼬리 제거.
- `예`는 명사구로 치환(`터치→터치스크린`, `배터리→내장 배터리`, `핫스왑→핫스왑 스위치`, `패키지→패키지 포함`). `아니요`·`NONE`·빈값은 버린다.

### 대본 연결 (GadgetCut `NarrationText`)
`NarrationText.lines()`는 `description` 문단의 첫 문장 → 남은 문장 → `features` 순으로 8~140자 줄을 최대 3줄 고른다. 그래서 `description`은 **3문단**으로 나눠 1) 핵심 스펙, 2) 연결·부가 기능, 3) 시야각·스피커·용도 순으로 읽히게 쓴다. `features`는 같은 정보를 `라벨: 값`으로 유지해 4번째 줄 이후 후보와 패널 확인용으로 남긴다.

## 적용 범위
- 3사 상품 상세. 목록 페이지엔 버튼 미표시. 아마존 slug형(`/이름/dp/ASIN`)·`/gp/product/`·`/gp/aw/d/` 포함. SPA 이동 시 2초 폴링으로 버튼 유지.

## 검증
- `node --check src/gadgetcut-picjson.user.js`
- 수동: 알리(버튼 → 패널 → 복사 → **이미지가 갤러리 원본 40장 이내**, 특징 13~18개, `brand`가 `lesown`/`AULA`로 채워짐, `specifications`에 잡항목까지 보존, 가격 `₩357,959`) / 아마존(버튼 표시·`brand`) / 이베이(`brand`·특징 8개·mp4만) 확인.
- 수동(어필): 알리 링크받기 전/후 `affiliateUrl`(`""` → `s.click...`), 아마존 Full 조립(`?tag=`)·Short 캡처, 3마켓 수동 입력→복사 반영 확인.
- 수동(정본 URL): 알리 주소에 `?spm=…` 등이 붙어 있어도 `url`·`originalUrl`이 `https://ko.aliexpress.com/item/<ID>.html` 형태인지 확인.
- 수동(AI 요약): `AI 상품 요약` 카드가 있는 알리 상품에서 패널 오른쪽 textarea에 개수·문장이 채워지는지 확인 → 복사 JSON에 `aiSummary`가 **접힘 포함 전체(실측 7개)** 로 들어가는지 확인. 카드가 없는 상품/마켓에서는 textarea가 비어 있고 `aiSummary` 키가 없어야 한다(맥앱은 미지 키 무시). 요약이 없는 상품에서 textarea에 한 줄에 하나씩 직접 입력 → `JSON 복사`/`JSON 저장` 결과에 `aiSummary` 배열이 들어가는지 확인.
- 자동화(`_workspace/gmp-test/panel-test.js`, Playwright WebKit 목업): 26/26 PASS — 2컬럼·컬럼 독립 스크롤·하단 고정 푸터·버튼 우측 정렬, AI 요약 없는 상품의 빈 textarea, 수동 입력 줄 수·복사 JSON 반영, 빈 요약 시 `aiSummary` 키 제거, `자동 수집` 실패 시 수동 입력 유지·카드 지연 추가 후 재수집, 어필/원본 편집 반영(`url` 동기화), `JSON 저장` 파일명·pretty JSON·수동 `aiSummary`, X 후 Pick 재오픈 시 AI 요약·링크 유지·복사 반영, 비운 요약 유지·키 제거, 다른 상품 경로 이동 시 초안 초기화.
- 수동(입력 유지): AI 요약 입력 → `✕`로 닫기 → 같은 페이지에서 `◆ Pick` 재클릭 → 입력값 유지 확인 → 다른 상품 페이지로 이동 후 Pick → 초기화 확인.
- 실페이지(`_workspace/gmp-test/real-page.js`, `https://ko.aliexpress.com/item/1005013468667670.html`, WebKit 주입): 패널 920px·2컬럼·높이 810px, AI 요약 `없음`·빈 textarea, 이미지 9·특징 14, `JSON 복사`/`JSON 저장` 표시, 페이지 오류 0. 이 사이트는 CSP 가 `<style>` 주입을 막아 `adoptedStyleSheets` 로 스타일을 적용한다.
- 수동(패널·저장): 알리 상품에서 Pick → 넓은 2컬럼과 하단 고정 `JSON 복사`/`JSON 저장` 확인 → `JSON 저장`으로 `상품이름.json` 다운로드 → 편집기에서 열어 `aiSummary`·`affiliateUrl` 확인.
- `더 보기` 자동 클릭으로 페이지 스펙이 펼쳐진다(추출 부작용). 스펙이 이미 펼쳐져 있으면 클릭하지 않는다. AI 요약 카드의 `더 보기`는 접힌 `li`를 DOM에서 읽어 **보통 클릭하지 않는다**(5개 이하일 때만 1회).
