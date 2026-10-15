# gadgetmaker-pick
> 스크립트: `src/gadgetmaker-pick.user.js` (v0.4.5) | PLAN: `docs/plans/PLAN_v0.4.5_gadgetmaker-pick.md`
> 원본: GiftToMe `apps/ext` (GadgetMaker Pick, MV3) — nativeMessaging 제외 이식.

## 개요
상품페이지 우하단 `◆ Pick` 버튼 → 클릭 시 계약 v2 JSON 추출 → 패널 미리보기 → JSON 복사. `@run-at document-idle`, `@grant none`.

## 설정값
- 없음 (동작 고정). 대상 URL: `amazon.com`·`aliexpress.com`·`ebay.com` 상품 경로 (`/item/`·`/dp/`·`/itm/`·`/product/`).

## 기능
1. **추출** — 원본 `extract.js` 동일 로직 (JSON-LD 우선 → 마켓별 셀렉터). 계약 v2 필드 + `brand`(없으면 "") 그대로.
2. **브랜드** — JSON-LD `brand` → meta(`og:brand` 등) → `itemprop=brand` → 마켓별 DOM(아마존 byline·알리 brand-name·이베이 specifics) → 스펙표 `Brand:/브랜드:` 행 → 스펙 라벨표(라벨 셀 + 값 셀 분리형, 예: `브랜드 이름 | ZEUSLAP`) 순. `Visit the X Store`·`Brand:` 접두 정리.
3. **알리 수정점** — 중복 판정 쿼리 제거(`normKey`), kf 썸네일→원본 복원, 잡이미지 제외(치수 파일명·bare-hash png·120px 미만), AI 요약은 가장 구체적인 제목 요소부터 형제 범위 수집(없으면 빈 값).
4. **패널** — 와이드(480px, 화면에 맞춰 축소, 높이 88vh 내부 스크롤). 전 필드 표시 (제목·브랜드·가격·좌측 세로 썸네일+우측 대표 이미지·특징·영상 링크·AI 요약 스크롤박스·어필/원본 수동 입력·복사). 대표 이미지 최대 320px(`contain`, 가운데 정렬)이라 세로로 길어지지 않음.
5. **동영상** — 쿼리 차이 동일 URL 병합. `.m3u8`(HLS)은 제외하고 mp4 등 다운로드 가능 것만.
6. **이베이 특징** — Item specifics(`dt` 라벨 + `dd` 값)를 `라벨: 값` 8개로 우선, 없으면 레거시 셀렉터.
7. **복사** — `navigator.clipboard` + textarea 폴백.
8. **링크** — `originalUrl`(canonical: 알리 origin+pathname / 아마존 `/dp/ASIN` 정규화) + `affiliateUrl`(없으면 `""`). 알리=SiteStripe `링크받기` 모달 DOM 읽기. 아마존=모달에 링크 텍스트가 없어 `Tracking ID`로 Full Link 조립(`?tag=`) + `Copy affiliate link` 클릭 시 클립보드 후크로 Short(`amzn.to`) 캡처. 3마켓 공통 수동 입력 박스(어필/원본) — 복사 시 입력값으로 덮어씀. 계약 v2 유지(추가 필드만).

## 적용 범위
- 3사 상품 상세. 목록 페이지엔 버튼 미표시. 아마존 slug형(`/이름/dp/ASIN`)·`/gp/product/`·`/gp/aw/d/` 포함. SPA 이동 시 2초 폴링으로 버튼 유지.

## 검증
- `node --check src/gadgetmaker-pick.user.js`
- 수동: 알리(버튼 → 패널 → 복사 → 이미지 8개·AI 요약) / 아마존(버튼 표시·`brand`) / 이베이(`brand`·특징 8개·mp4만) 확인.
- 수동(어필): 알리 링크받기 전/후 `affiliateUrl`(`""` → `s.click...`), 아마존 Full 조립(`?tag=`)·Short 캡처, 3마켓 수동 입력→복사 반영 확인.
