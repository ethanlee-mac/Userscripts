# PLAN_v0.4.3_gadgetmaker-pick.md
> 생성일: 2026-10-10 | 대상: GadgetMaker Pick Safari 이식 | 작성자: agent + 사용자 제보(이베이 features 덩어리)
> 이전: `PLAN_v0.4.2_gadgetmaker-pick.md` | 스크립트: v0.4.2 → v0.4.3 (계약 v2 유지)

## 1. 목표 (1줄)
이베이 `features`가 통째 덩어리 3개로 나오는 문제 해결.

## 2. 원인
- `.ux-layout-section-evo__item`이 specifics 섹션 컨테이너에 매칭돼 텍스트 전체가 1개 항목으로 들어감. v0.4.1의 specifics 쌍 수집은 `features` 비어 있을 때만 동작하는 폴백이라 실행 안 됨.

## 3. 변경
- 순서 반전: specifics `dt/dd` 쌍을 먼저 수집(8개·`라벨: 값`·중복 제외)하고, 0건일 때만 레거시 셀렉터. 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과 + 실측 16쌍 기반 발췌 테스트 OK (`Brand: Sony` 포함 8개).
- 수동 (Safari): 제보 URL에서 features 8개 깔끔 출력 확인. 툴바 팝업 1회 열기 후 반영.
