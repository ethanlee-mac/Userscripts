# PLAN_v0.1_gadgetmaker-pick.md
> 생성일: 2026-10-09 | 대상: GadgetMaker Pick Safari 이식 | 작성자: agent + 사용자 제보

## 1. 목표 (1줄)
크롬 확장 없이 상품페이지에서 버튼 1개로 계약 v2 JSON 복사 (알리 우선).

## 2. 범위
- 원본: `apps/ext` (extract.js + popup 복사 흐름). nativeMessaging 제외.
- 대상: amazon.com·aliexpress.com·ebay.com (.com 한정, co.jp 제외).

## 3. 변경 (v0.1.0)
- 제보 2건 반영: 이미지 쿼리-중복 병합 + kf 원본 복원, AI 요약을 `li/p` 외 잎 블록까지 수집.
- 계약 v2 필드·UI 미리보기(제목·가격·개수·썸네일) 유지.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): 제보 URL에서 이미지 8개 + AI 요약 본문 + 복사 확인.
