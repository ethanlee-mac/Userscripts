# PLAN_v0.4_gadgetmaker-pick.md
> 생성일: 2026-10-10 | 대상: GadgetMaker Pick Safari 이식 | 작성자: agent + 사용자 제보(URL 2건)
> 이전: `PLAN_v0.3.1_gadgetmaker-pick.md` | 스크립트: v0.3.1 → v0.4.0 (계약 v2 유지)

## 1. 목표 (2줄)
- 아마존·이베이 상품 URL에서 `brand` 포함 전 필드 추출 확인.
- 이베이 Item specifics 라벨-값 쌍 탐색으로 교체.

## 2. 근거 (실측)
- 아마존 제보 URL 실페이지 확보: JSON-LD 없음·`#bylineInfo` 빈 슬롯 → `tr.po-brand td.a-span9` = `Skytech Gaming` 경로로 포착. `#productTitle`·`.a-offscreen`·`#landingImage`·`#feature-bullets` 전부 존재.
- 이베이 제보 URL은 봇 차단(Error Page)으로 서버 측 확인 불가 → 사용자 실기 검증 필요.

## 3. 변경
- 이베이 탐색을 깨진 행-텍스트 매칭에서 `.ux-labels-values__labels` 정확 매칭 + 부모 박스 내 `.ux-labels-values__values` 값 추출로 교체. 실패 시 기존 스펙 라벨표 폴백 유지.
- 아마존은 셀렉터 변경 없음 (실측상 기존 경로로 동작).

## 4. 검증
- `node --check` 통과 + 이베이 쌍 탐색 발췌 테스트 OK.
- 수동 (Safari): 제보 URL 2건에서 `brand`(아마존 `Skytech Gaming`·이베이 `Sony` 예상) + 패널 확인. 툴바 팝업 1회 열기 후 반영.
