# PLAN v0.1.17 — global-context-menu

## 목표
- 번역 항목 아래 구분선 + `모바일 창으로 보기` 추가 (웨일 모바일창 최소 대체).

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.16 → v0.1.17.
- `ITEMS`: `{ sep: true }` 구분선 지원 (`showMenu`에서 `.gctx-sep` 렌더) + `mobile-view` 항목 → `openMobile()`.
- `MV_PRESETS`: 사용자 설정 / iPhone(390×844) / Plus(428×926) / Pro(402×874, 기본) / Pro Max(440×956) / SE(375×667) / iPad mini(768×1024) / 11(834×1194) / 13(1024×1366).
- 오버레이(`#gctx-mobile`): 상단바(프리셋 select·치수·가로⟳·✕) + iframe 프레임 + 푸터(`새 창으로 열기` 폴백·안내) + 우하단 드래그 리사이즈(→사용자 설정). ESC·배경 클릭 닫기.
- 번역 수집·`inUI` 제외 목록에 모바일 ID 포함 (자기 UI 번역·오판 방지).
- 갱신: `docs/global-context-menu.md` (living doc).

## 설계
- OS 창 생성·UA 헤더 변경·항상 위·투명도는 userscript 권한 밖 → 인페이지 오버레이로 타협. 차단(DENY) 사이트는 2.5초 휴리스틱 안내 + 동기 `window.open` 폴백 (팝업 차단 회피).
- 가로 모드는 w/h swap 표시. 드래그는 표시 크기 기준 증감 후 역저장.

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [ ] 수동: 3항목+구분선·프리셋 전환·가로/세로·드래그→사용자 설정·차단 사이트 폴백·ESC 닫기 (툴바 팝업 1회 후)
