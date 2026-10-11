# PLAN_v0.3_gadgetmaker-pick.md
> 생성일: 2026-10-10 | 대상: GadgetMaker Pick Safari 이식 | 작성자: agent + 사용자 요청
> 이전: `PLAN_v0.2_gadgetmaker-pick.md` | 스크립트: v0.2.0 → v0.3.0 (계약 v2 유지, `brand` 추가)

## 1. 목표 (2줄)
- 추출 JSON에 `brand` 추가 (없으면 `""`).
- 패널에 브랜드 1줄 표시.

## 2. 추출 우선순위
- JSON-LD `brand` → meta(`og:brand`·`product:brand`) → `itemprop=brand` → 마켓별 DOM → 스펙표 `Brand:/브랜드:` 행.

## 3. 변경
- 기존 기능 변경 없음. 제보 URL(ZEUSLAP)은 JSON-LD `brand` 있으면 자동 포착, 없으면 스펙표에서 탐색.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): 제보 URL에서 `brand` 값 + 패널 브랜드줄 + 복사 JSON 확인.
