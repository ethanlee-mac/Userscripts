# PLAN v0.1.5 — global-context-menu

## 목표
- Safari 기본 기능 대체: 번역(선택→ko) + 페이지 번역(전체→ko) 행 추가.

## 변경
- `src/global-context-menu.user.js` v0.1.4 → v0.1.5 (패치만 증가).
- 주행: 복사 · 검색(선택 시) · 번역(선택 시, Google 자동→ko) · 페이지 번역(상시, Google 웹 번역) · >>.
- 네이티브 번역 API는 페이지에서 호출 불가라 Google 번역 URL로 대체.
- `docs/global-context-menu.md` 현행 갱신.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 선택 시 번역 행(새탭 번역) / 빈 공간 페이지 번역(번역된 페이지) 확인
