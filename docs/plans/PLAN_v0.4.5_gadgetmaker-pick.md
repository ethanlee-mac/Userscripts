# PLAN_v0.4.5_gadgetmaker-pick.md
> 생성일: 2026-10-15 | 대상: GadgetMaker Pick 어필리에이트 링크 | 작성자: agent + 사용자 요청
> 이전: `PLAN_v0.4.4_gadgetmaker-pick.md` | 스크립트: v0.4.4 → v0.4.5 (계약 v2 유지, 필드 추가만)

## 1. 목표 (2줄)
- 알리 SiteStripe `링크받기` 모달의 추적 링크를 JSON에 포함.
- 아마존 SiteStripe(`Share affiliate link` 모달) 대응 + 원본 상품 URL도 canonical으로 함께 제공.

## 2. 변경
- `extract()`에 `originalUrl`(알리 origin+pathname / 아마존 `/dp/ASIN` 정규화, 폴백은 `?`·`#` 제거) + `affiliateUrl`(기본 `""`) 추가. `v:2` 유지.
- 알리 `collectAliAffiliate()`: 클립보드 캡처 → `input` → `textarea` → `a[href*="s.click.aliexpress"]` 순으로 `s.click.aliexpress.com/e/...` 정규식 매칭.
- 아마존 `collectAmazonAffiliate()`: 모달에 링크 텍스트가 없어 DOM 읽기 불가 → 1) `Copy affiliate link` 클릭 시 클립보드 후크(`writeText` 래핑, 단일 URL만 캡처)로 `amzn.to` Short 우선, 2) DOM 내 `amzn.to`/Full(`?tag=`) 탐색, 3) `Tracking ID`(?tag= → select/option) + canonical로 Full Link(`?tag=`) 조립.
- 패널: 와이드 480px(모바일은 화면 맞춤 축소) + 좌측 세로 썸네일·우측 대표 이미지(최대 320px, 가운데 정렬) + 어필/원본 수동 입력 박스 — `JSON 복사` 클릭 시 입력값으로 덮어써 복사. 자동 추출 실패해도 수동 붙여넣기로 3마켓 공통 처리. 이베이는 수동만.
- 공식 API(`aliexpress.affiliate.link.generate`) 미사용 — `app_secret` 노출 불가, `@grant none` 유지.

## 3. 사용법
1. 알리: 상단 SiteStripe에서 `링크받기` 클릭 (모달 유지) → `◆ Pick` → `JSON 복사`.
2. 아마존: `Get Link`에서 Tracking ID 확인 → Full은 바로 Pick(조립), Short는 `Copy affiliate link` 클릭 후 Pick(캡처) → `JSON 복사`.
3. 모달 없이 Pick하면 `affiliateUrl:""`, `originalUrl`만 복사됨.

## 4. 검증
- `node --check` 통과 + 정규식 발췌 테스트 (tag param / track id / ASIN / amzn.to).
- 수동 (Safari): 알리 링크받기 클릭 전/후 Pick 비교 (`""` → `s.click...` 전환). 아마존 `Get Link` 모달 → Full 조립(`?tag=gifttome00-20`) + `Copy` 후 Short 캡처 확인. 툴바 팝업 1회 열기 후 반영.
