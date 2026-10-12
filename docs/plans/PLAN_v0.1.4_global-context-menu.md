# PLAN v0.1.4 — global-context-menu

## 목표
- 메뉴 3행 고정 (복사·검색·>>) + >>만 옆 드롭다운. 전체 드롭다운 개편 롤백.

## 변경
- `src/global-context-menu.user.js` v0.1.3 → v0.1.4 (패치만 증가).
- `buildGroups` 삭제 → `copyVariants`(우선순위 복사 목록) + `overflowItems`(>> 내용: 복사·검색(Duck)·열기·보호 해제·새로고침).
- 주행: 복사(대표 문맥 즉시 복사) · 검색(선택 있을 때만 Duck) · >>(메뉴 유지, 옆 레이어 토글).
- 미사용 `.gctx-row`·`.gctx-arrow` CSS 삭제.
- `docs/global-context-menu.md` 현행 갱신.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 칩→복사·검색·>> 3행 / >> 옆 드롭다운(복사·Duck·열기·보호 해제)
