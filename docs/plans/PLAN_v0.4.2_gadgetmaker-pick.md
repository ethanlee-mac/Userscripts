# PLAN_v0.4.2_gadgetmaker-pick.md
> 생성일: 2026-10-10 | 대상: GadgetMaker Pick Safari 이식 | 작성자: agent + 사용자 제보(아마존 버튼 미표시)
> 이전: `PLAN_v0.4.1_gadgetmaker-pick.md` | 스크립트: v0.4.1 → v0.4.2 (계약 v2 유지)

## 1. 목표 (1줄)
아마존 slug형 상품 URL에서 `◆ Pick` 버튼 표시.

## 2. 원인
- 표시 게이트가 `^/(item|product|dp|itm)/` 선행 매치 + `item|product|itm` 포함 검사. 제보 URL(`/Skytech-.../dp/B0GRGCQMXW/...`)은 둘 다 비매칭이라 버튼 숨김.

## 3. 변경
- 아마존은 마켓별 판정으로 분리: `/dp/` 또는 `/gp/product/`·`/gp/aw/d/` 포함 시 표시. 타 마켓 기존 유지. 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과 + 판정 발췌 테스트 9/9 (상품형 표시·검색/장바구니 숨김).
- 수동 (Safari): 제보 아마존 URL에서 버튼 표시 + `brand: "Skytech Gaming"` 확인. 툴바 팝업 1회 열기 후 반영.
