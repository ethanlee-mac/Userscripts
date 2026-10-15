# PLAN v0.1.20 — global-context-menu

## 목표
- Tier 1 (같이 보기 목적): 새창 리사이즈 실측 미적용 수정 + 데스크탑판/모바일판 표시.

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.19 → v0.1.20.
- 새창: `resizeTo` 폐기 (Safari 실측 무시). 프리셋 변경·메뉴 클릭마다 타임스탬프 이름으로 열어 생성 시 크기 보장. 이름 정규식 `gctx-mobile-WxH-*` 대응.
- 팝업바: `모바일판/데스크탑판!` 표시 (`scrollWidth > innerWidth` 판정, 리사이즈·2초 후 갱신). 클릭 시 iOS UA 전환 경로 토스트.
- 레이어: 높이 상한 72% → `innerHeight - 170` (동적). 잘리면 `402 × 874 (표시 730)` 병기. 고정폭 데스크탑판 감지 시 푸터 안내.
- 갱신: `docs/global-context-menu.md` (living doc).

## 설계
- 이름 재사용 창은 features 무시 → 중복 창 감수하고 크기 정확성 선택.
- UA는 브라우저 전역이라 스크립트로 변경 불가 → 감지+안내로 타협 (수동 iOS UA 1회).

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 새창 프리셋 변경 시 목표 크기 새 창+기존 닫힘·판 표시·레이어 표시 높이 병기·데스크탑판 힌트 (툴바 팝업 1회 후, 팝업 허용)
