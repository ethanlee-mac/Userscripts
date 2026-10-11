# PLAN_v0.4.1_gadgetmaker-pick.md
> 생성일: 2026-10-10 | 대상: GadgetMaker Pick Safari 이식 | 작성자: agent + 사용자 제공 `ebay.webarchive`
> 이전: `PLAN_v0.4_gadgetmaker-pick.md` | 스크립트: v0.4.0 → v0.4.1 (계약 v2 유지)

## 1. 목표 (1줄)
이베이 실페이지 기준으로 `brand`·`features` 추출 확정.

## 2. 근거 (웹아카이브 실측, 제보 URL과 동일 상품)
- JSON-LD Product에 `brand: {name: "Sony"}`·가격(KRW)·이미지 5장(s-l1600)·평점 4.69 전부 존재 → 제목·브랜드·가격·이미지·평점은 JSON-LD 경로로 이미 해결.
- Item specifics는 `dt.ux-labels-values__labels` + `dd.ux-labels-values__values` 16쌍 (예: `Brand: Sony`, `Model: Sony WH-1000XM5`). 기존 `features` 셀렉터(`__item`·`itemAttr`)는 요소 0건.
- 아카이브 내장 스크립트는 v0.3.1 (구 이베이 블록) + 패널 미오픈 상태.

## 3. 변경
- 이베이 `features` 폴백 추가: specifics 쌍을 `라벨: 값` 8개로 (중복 제외). 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과 + 실측 16쌍 기반 발췌 테스트 OK (8cap·중복 제외·`Brand: Sony` 포함).
- 수동 (Safari): v0.4.1로 제보 URL에서 `brand: "Sony"` + features 8개 + 패널 확인. 툴바 팝업 1회 열기 후 반영.
