# PLAN_v0.3.1_gadgetmaker-pick.md
> 생성일: 2026-10-10 | 대상: GadgetMaker Pick Safari 이식 | 작성자: agent + 사용자 제보
> 이전: `PLAN_v0.3_gadgetmaker-pick.md` | 스크립트: v0.3.0 → v0.3.1 (계약 v2 유지)

## 1. 목표 (1줄)
제보 케이스(알리 스펙표 `브랜드 이름 | ZEUSLAP` 분리형)에서 `brand` 빈 값 해결.

## 2. 원인
- v0.3.0은 `Brand:`·`브랜드:` 콜론 동봉형만 처리. 알리 스펙표는 라벨 셀과 값 셀이 분리된 표라 매칭 실패. 해당 표는 `features` 수집 셀렉터(`li`) 범위 밖이라 스펙표 경로에서도 놓침.

## 3. 변경
- `brandFromSpecTable()` 추가: `브랜드 이름|브랜드명|브랜드|Brand Name|Brand` 라벨 셀 탐색 → 다음 형제 → 부모 행 다음 칸 → 부모 텍스트 나머지 순으로 값 추출.
- `brandFromFeatures`에 콜론 없는 동봉형(`브랜드 이름 ZEUSLAP`) 추가. `cleanBrand`의 라벨 접두 정리도 `브랜드 이름` 공백형까지 확장.
- 기존 기능 변경 없음.

## 4. 검증
- `node --check` 통과 + 라벨-값 3경로(형제·행칸·동봉) 발췌 테스트 OK.
- 수동 (Safari): 제보 URL에서 `brand: "ZEUSLAP"` + 패널 브랜드줄 확인.
