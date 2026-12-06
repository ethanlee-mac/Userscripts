# food100-capture
> 스크립트: `src/food100-capture.user.js` (v0.1.0) | PLAN: `docs/plans/PLAN_v0.1.0_food100-capture.md`
> 연동: MallBridge `src/lib/supplier/detail/file.ts`(봉투 파싱) · `src/lib/supplier/import/auto.ts`(폴더 감시)

## 개요
식품백억 상품 상세 페이지에서 상세 API 응답을 JSON 파일로 내려받는다. 서버는 공급처에 로그인하지 않으며, 사용자가 브라우저에서 연 상품 1건만 대상으로 한다. 파일은 MallBridge 감시 폴더에서 자동 인제스트되어 `supplier_product_details`와 `source_url`에 반영된다.

## 대상 URL / 설치
- `https://food100b2b.com/product/*`
- `https://www.food100b2b.com/product/*`
- `@run-at document-start`, `@noframes`, `@grant none` — Safari Userscripts 앱에 단일 파일로 설치한다. 빌드·의존성 없음.

## 동작
1. **후크 캡처** — `fetch`·`XMLHttpRequest`를 감싸 `/api/products/<숫자 idx>` 응답을 메모리에 보관한다. `productOptions` 배열이 있는 상세 응답만 채택한다.
2. **폴백** — 페이지가 스크립트보다 먼저 상세를 불러온 경우, 패널을 열 때 `performance` 리소스 엔트리에서 같은 패턴을 찾아 최대 6건 재요청한다. 사용자가 버튼을 누를 때만 실행한다.
3. **확인 UI** — 우하단 `MallBridge` 버튼 → 상품명·코드·옵션 수·API URL 표시. 후보가 여러 건이면 상품명/페이지 제목 일치 점수 순으로 정렬해 `<select>`로 선택한다.
4. **다운로드** — `mallbridge-detail-<productCode|idx>-<YYYYMMDD-HHmmss>.json` 파일을 만든다. 파일에는 아래 봉투가 들어간다.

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

`sourceUrl`은 현재 페이지의 `origin + pathname`만 사용한다. 쿼리·해시는 버린다. `detail`은 응답 원문을 그대로 보존하며, `{ data: ... }`·`{ product: ... }` 래퍼는 벗겨서 넣는다.

## MallBridge 연동
- 감시 폴더에 `.json`을 넣으면 `auto.ts`가 `ingestSupplierDetailFile`로 읽는다.
- 매칭은 엑셀 `고유코드` ↔ `productOptions[].code`가 우선이고, URL hashid는 보조로만 쓴다.
- 상품 상세 화면의 공급처 원문 카드에 공식 상품 페이지 링크가 표시된다.
- 같은 상품을 다시 내려받아도 upsert이므로 중복 파일은 최신 값으로 덮어쓴다.

## 보안·범위
- 공급처 로그인·세션 생성·목록 순회·캡차 풀이를 하지 않는다. 사용자가 연 페이지의 응답만 저장한다.
- 토큰·쿠키·Authorization 헤더는 읽거나 저장하지 않는다. 응답 본문만 파일에 넣는다.
- 공급처 원문 HTML을 패널에 렌더링하지 않는다. UI 문자열은 모두 `textContent`로 넣는다.
- JSON 파일에는 상세 정보가 포함되므로 공개 저장소·채팅에 올리지 않는다.

## 문제 해결
- **"상세 응답을 찾지 못했습니다"** — 페이지를 새로고침한 뒤 상품 상세가 완전히 뜬 상태에서 다시 연다. 그래도 안 되면 개발자 도구 Network에서 상세 요청 경로를 확인해 `API_DETAIL_PATH`를 맞춘다.
- **후보가 여러 건** — 상품명이 현재 페이지 제목과 일치하는 항목을 고른다. 목록 화면에서 연 경우 상세로 이동한 뒤 다시 연다.
- **파일이 반영되지 않음** — MallBridge 감시 폴더 경로와 자동 가져오기 실행 상태를 확인한다. 파일명이 `.json`으로 끝나야 한다.
- **다운로드가 안 됨** — Safari에서 Blob 다운로드가 막히면 파일을 새 탭으로 열어 저장한다(스크립트는 `a[download]` 사용).
