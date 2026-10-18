# PLAN v0.1.6 media-extractor

## 목표
- macOS 27의 `Siri에게 물어보기` 컨텍스트 메뉴 삽입으로 🪄 아이콘이 네이티브 메뉴에 가려지는 문제 해결.

## 원인
- 네이티브 메뉴는 별도 OS 창 → JS로 위치·크기 취득 불가, `z-index`로 덮을 수 없음.
- 기존 앵커는 `x + 12, y - 48`(커서 우상단) 고정 오프셋 → 메뉴 최상단 항목 추가·행 높이 변화로 안전지대가 깨짐.

## 수정
- `src/media-extractor.user.js` v0.1.5 → v0.1.6 (패치).
- `showWiz`: **커서 반대편 레일**(`x < innerWidth/2`면 우측, 아니면 좌측 / 여백 `RAIL = 12`)에 커서와 같은 높이로 표시.
- `WIZ_SIZE = 36` 상수 도입 — CSS `width/height`와 앵커 계산이 같은 값을 쓰도록 통일.
- `docs/media-extractor.md` 갱신 (설정값·감지·검증).

## 검증
- [x] `node --check src/media-extractor.user.js`
- [x] 앵커 수식 확인: 좌/우 절반 × 상/하단 모두 화면 안, 아이콘 36px 기준 클램프 정상
- [ ] 수동: 좌/우 절반 각각 우클릭 → 아이콘이 네이티브 메뉴에 가리지 않음, 🪄 클릭 → 패널이 우클릭 지점에 뜨고 탭·복사 정상
