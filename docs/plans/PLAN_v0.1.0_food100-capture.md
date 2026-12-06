# PLAN_v0.1.0_food100-capture.md
> 생성일: 2026-12-06 | 대상: 식품백억 상품 상세 JSON 저장 | 작성자: agent + 사용자 요청
> 선행: MallBridge `docs/plans/PLAN_supplier_auto_detail.md`(JSON 드롭 + 폴더 감시) | 스크립트: 신규 0.1.0

## 1. 목표 (2줄)
- 식품백억 상품 페이지에서 **사용자가 연 상품 1건**의 상세 API 응답을 MallBridge 인제스트용 JSON 파일로 내려받는다.
- 서버가 공급처에 로그인·재요청하지 않고, 기존 MallBridge 감시 폴더가 파일을 자동 반영하게 한다.

## 2. 변경
- `fetch`/`XMLHttpRequest` 후크로 `/api/products/<숫자 idx>` 응답을 메모리에 보관한다. 상세 응답(`productOptions` 배열)만 채택하고 목록·엑셀·썸네일 응답은 버린다.
- 후크가 늦게 걸린 경우를 위해 `performance.getEntriesByType("resource")`에서 같은 패턴의 요청을 찾아 **사용자가 버튼을 눌렀을 때만** 최대 6건 재요청한다. 목록 순회·자동 수집은 하지 않는다.
- 우하단 `MallBridge` 버튼 → 패널에서 상품명·상품 코드·옵션 수·API URL을 확인하고 `JSON 다운로드`.
- 후보가 여러 건이면 상품명/페이지 제목 일치 점수 순으로 정렬하고 `<select>`로 사용자가 최종 선택한다.
- 파일 형식:
  ```json
  {
    "__mallbridge": {
      "kind": "food100-detail",
      "version": 1,
      "sourceUrl": "https://food100b2b.com/product/<hashid>",
      "capturedAt": "2026-12-06T00:00:00.000Z"
    },
    "detail": { "...": "상세 API 응답 원문" }
  }
  ```
- 파일명은 `mallbridge-detail-<productCode|idx>-<YYYYMMDD-HHmmss>.json`. `sourceUrl`은 쿼리·해시를 제거한 `/product/<hashid>`만 넣는다.
- UI는 `textContent`로만 만들고 공급처 HTML을 렌더링하지 않는다. 토큰·쿠키·요청 헤더는 저장·로그에 남기지 않는다.

## 3. 사용법
1. Safari Userscripts 앱에 `src/food100-capture.user.js`를 설치한다.
2. 식품백억에 로그인한 뒤 상품 상세 페이지를 연다.
3. 우하단 `MallBridge` → 상품명·옵션 수 확인 → `JSON 다운로드`.
4. 내려받은 파일을 MallBridge 감시 폴더로 옮긴다(또는 감시 폴더를 `~/Downloads`로 설정).
5. MallBridge 상품 상세에서 공급처 원문·공식 URL 반영을 확인한다.

## 4. 검증
- `node --check src/food100-capture.user.js` 통과.
- MallBridge: `pnpm test -- src/lib/supplier/detail` (봉투 파싱·sourceUrl 정규화·매칭) 통과.
- 수동(Safari): 상세 진입 직후 후크 캡처, 새로고침 후 performance 폴백, 후보 2건 select 전환, 다운로드 파일 인제스트 확인.

## 5. [NEXT]
1. Safari 실기에서 상세 API 경로·응답 래퍼가 예상과 같은지 확인한다(다르면 `API_DETAIL_PATH`/`pickDetail` 보정).
2. 상세 이미지 공개 URL 접근 여부 확인 후 미러링 범위 결정.
3. 감시 폴더 기본 경로를 `~/Downloads`로 둘지, 전용 폴더로 둘지 사용자 확인.
