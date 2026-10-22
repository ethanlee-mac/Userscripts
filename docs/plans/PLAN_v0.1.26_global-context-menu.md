# PLAN v0.1.26 — global-context-menu

## 목표
- macOS 27에서 네이티브 컨텍스트 메뉴 최상단에 `Siri에게 물어보기`가 강제 삽입되면서 진입 아이콘이 메뉴에 가려지는 문제 해결.

## 원인
- 27.2 베타 관측: Siri AI가 켜져 있으면 시스템(AppKit)이 모든 앱의 컨텍스트 메뉴 맨 위에 `Siri에게 물어보기`를 삽입한다 (시스템 설정 토글 없음, Siri를 꺼도 남는 알려진 버그).
- 네이티브 메뉴는 **별도 OS 창** → ① JS로 위치·크기 취득 불가 ② `z-index: 2147483647`이어도 덮을 수 없다.
- 기존 앵커는 `y - 32 - 10`(커서 위 42px) 고정 오프셋 → 항목 1개 추가 + 행 높이 변화(메뉴가 화면 하단에서 위로 뒤집히는 경우)로 안전지대가 깨짐.

## 변경
- 수정: `src/global-context-menu.user.js` v0.1.25 → v0.1.26 (패치).
- `showIcon`: 커서 위 고정 오프셋 → **커서 반대편 레일**(`x < innerWidth/2`면 우측 레일, 아니면 좌측 레일 / 좌우 여백 `RAIL = 12`)에 커서와 같은 높이(`y - s/2`, 세로 클램프)로 표시. 메뉴가 커지든 위로 뒤집히든 겹치지 않는다.
- `gap` 상수 제거, 주석에 근거(OS 창·z-index 불가) 기록.
- 동일 취약점이 있던 `media-extractor` 🪄 아이콘도 함께 수정 (`PLAN_v0.1.6_media-extractor.md`).
- 갱신: `docs/global-context-menu.md` (living doc, 진입 항목 설명 + 이력).

## 검증
- [x] `node --check src/global-context-menu.user.js`
- [x] 앵커 수식 확인 (좌/우 절반 × 상/하단): 아이콘이 항상 커서 반대편 레일, 세로는 커서 높이 ±16px, 화면 밖 없음
- [ ] 수동: 페이지 중앙·우측 끝·하단 근처에서 각각 우클릭 → 아이콘이 네이티브 메뉴(맨 위 `Siri에게 물어보기` 포함)에 가리지 않고 보이는지, 클릭 시 메뉴 정상 확장 (툴바 팝업 1회 후)

## 메모
- 시스템 차원에서 항목 자체를 없애려면 비공식 플래그가 필요하다(별건, 이 스크립트 범위 아님): `sudo defaults write /Library/Preferences/FeatureFlags/Domain/IntelligenceFlow Campo -dict Enabled -bool false` + 재부팅.
- 별건 대안(미채택): 커서 위 오프셋만 키우기(취약), `⌥`+우클릭 진입(아이콘 없음).
