# PLAN v0.1.7 media-extractor

## 목표
- 🪄 아이콘 위치를 `global-context-menu`와 동일 규칙으로 확정: **커서 왼쪽, 세로 중앙**.

## 경위
- v0.1.5까지: `x + 12, y - 48`(커서 우상단) → macOS 27의 `Siri에게 물어보기` 삽입으로 가려짐.
- v0.1.6: 커서 반대편 레일로 회피 → 클릭 지점에서 너무 멀다는 피드백으로 폐기.

## 수정
- `src/media-extractor.user.js` v0.1.6 → v0.1.7 (패치).
- `showWiz`: `lx = max(8, x - WIZ_SIZE - 12)` (커서 왼쪽 12px), `ly = y - WIZ_SIZE/2` (세로 중앙, 화면 끝 클램프).
- `docs/media-extractor.md` 갱신 (감지 항목·검증).

## 검증
- [x] `node --check src/media-extractor.user.js`
- [x] 앵커 수식 확인: 좌/우 끝·상/하단 클릭 모두 화면 안, 아이콘 36px 기준 클램프 정상
- [ ] 수동: 우클릭 → 🪄가 커서 바로 왼쪽에 보임 → 클릭 → 패널이 우클릭 지점에 뜨고 탭·복사 정상

## 알려진 한계 (수용)
- 커서가 화면 왼쪽 끝 48px 이내면 아이콘이 좌측 클램프되어 일부 겹칠 수 있음.
