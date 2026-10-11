# PLAN_v0.21_youtube-fixed-resolution.md
> 생성일: 2026-10-11 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent + 사용자 제보 (PIP 눌러도 무반응 + `PIP…` 미표시)
> 이전: `PLAN_v0.20_youtube-fixed-resolution.md` | 스크립트: v2.7.10 → v2.7.11

## 1. 목표 (1줄)
PIP 버튼을 눌러도 아무 일도 없고 `PIP…` 표시조차 안 뜨는 간헐 무반응 해소.

## 2. 원인 (코드 실측 + 사용자 단서)
- `PIP…`는 켜기 분기에서만 찍힘. 안 떴다는 건 클릭이 끄기 분기로 빠졌다는 뜻 = 실제 PiP는 꺼져 있는데 "이미 켜져 있다"고 오판.
- `isPipActuallyActive()`가 `document.pictureInPictureElement` 존재 여부·**옛날** `pipState.src`를 그대로 신뢰. YouTube는 광고→본편·인페이지 이동 때 `<video>`를 교체하는데 `yt-navigate-finish`·`emptied` 핸들러가 자막 상태만 리셋하고 `pipState`는 리셋 안 함 → 죽은 옛 요소 기준으로 끄기만 수행, 겉으론 무반응. "되다가 안 돼" 패턴과 일치.
- 덤: 진입 promise 거부 이유를 `catch(function(){})`로 삼켜서 원인 구분 불가.

## 3. 변경
- `isPipActuallyActive()`: 현행 `getVideo()` 기준 판정. `document.pictureInPictureElement`는 현행 영상과 동일할 때만 true, webkit 경로는 살아있는 동일 요소일 때만 인정 (`pipSrcAlive()`).
- `resetPipState(reason)`: 실패·교체·이동 시 상태+버튼 표시 리셋 + `[YTPIP]` 로그.
- 진입 시 다른 요소가 슬롯 점유 중이면 먼저 비우기 (전환은 제스처 면제라 클릭 체인 밖에서도 가능).
- `enter/leavepictureinpicture`·`webkitpresentationmodechanged`·`noteVideoEdge`·`yt-navigate-finish`에서 리셋 (시스템 X 버튼 닫힘도 동기화).
- 진입 실패 이유 로깅: `enter fail name=… msg=…` (`NotAllowedError` 제스처 문제 vs `InvalidStateError` 화질 전환 타이밍 구분용). `PIP 실패` 확정 시 낙관 플래그 해제.
- 기존 기능 변경 없음. ES5-style 유지.

## 4. 검증
- `node --check` 통과.
- 수동 (Safari): 영상 이동·광고 경유 후 PIP 토글 시 `PIP…` 표시 여부, 콘솔 `[YTPIP]` 필터로 `click was=`·`enter ok/fail`·`reset reason=` 확인.
