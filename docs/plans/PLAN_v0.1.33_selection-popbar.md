# PLAN v0.1.33 — selection-popbar

## 목표
- 사전 레이어 헤더를 번역 헤더와 동일 줄로 통일.

## 변경
- `src/selection-popbar.user.js` v0.1.32 → v0.1.33 (패치만 증가).
- 사전 모드: 헤더 줄 유지, 소스 셀렉트만 표시(타겟·화살표 숨김). 소스 수동 변경 시 해당 언어 섹션 재조회.
- `showDetected()` 추출 후 번역·사전 공용. 감지 표시는 `자동감지 (언어)` 형식 유지.
- 번역 모드 복귀 시 숨긴 요소 원복.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 감지 라벨 하네스 (중·러·수동) + 구조 검사
- [ ] 수동: 사전 헤더 한 줄, 소스 변경 시 재조회
