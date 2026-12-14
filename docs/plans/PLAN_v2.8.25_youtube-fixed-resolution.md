# PLAN v2.8.25 — youtube-fixed-resolution

## 목표
- 자막 "가로 위치 %"가 왼쪽 끝 기준으로 동작하게 고친다. (사용자: "가로 1%면 왼쪽 끝 아닌가?")
- 자막을 직접 끌어 놓은 위치를 저장하는 "지금 자막 위치로 설정"을 추가한다.
- 숫자 입력이 안 먹는 것처럼 보이지 않게, ⚙ 자막 위치를 **지금 자막 위치로 고정 / 자막 위치 초기화 / 즉시 반영 숫자** 세 가지로 단순화한다.
- 세로 위치 범위를 0~90%로 넓힌다.

## 원인
- YouTube는 자막마다 `.caption-window` 인라인 스타일을 `left:50%; width:Wpx; margin-left:-W/2; bottom:2%`로 다시 쓴다.
- 기존 스크립트는 가로 값을 `margin-left:X%!important`로 넣어 위 `-W/2`를 덮어썼다.
  → 자막 왼쪽 끝 = `50% + X%`. X=1이면 51%에서 시작해 오른쪽이 잘린다. X=-40도 10%가 한계라 왼쪽 끝에 닿을 수 없다.
- 세로 `bottom:%`는 의도대로 동작했다(0 = YouTube 기본 2%, 클수록 위).
- YouTube 자체 드래그는 한 줄에만 적용되고 다음 자막 줄에서 `left:50%`로 되돌아가 저장되지 않는다. 실측 확인.
- `.caption-window`는 `pointer-events:auto`, `cursor:grab`이라 실제 마우스 드래그를 받을 수 있다.

## 변경
- `@version 2.8.25`, 로드 로그 갱신.
- **가로 의미 재정의**: `captionLeft` = 플레이어 왼쪽 끝에서 % (0 = YouTube 기본 가운데, 1~90).
  CSS: `left:X%!important; right:auto!important; width:auto!important; max-width:(100−X)%!important; margin-left:0!important; text-align:left`.
  → 왼쪽 끝이 정확히 X%가 되고, 긴 자막은 오른쪽 끝(100%)에서 줄바꿈되어 잘리지 않는다. `max-width`는 최소 10%.
- **세로 범위**: `captionBottom` 0~45 → 0~90.
- **드래그 저장**:
  - `window` 캡처 단계 `mousedown`에서 `.caption-window.ytp-caption-window-bottom`을 감지.
  - `preventDefault` + `stopPropagation`으로 YouTube 자체 드래그를 막고, 4px 이상 움직이면 드래그 시작.
  - 드래그 중에는 `html.ytcap-drag` 클래스 + CSS 변수(`--ytcap-x/--ytcap-w/--ytcap-b`)로만 미리보기.
    YouTube 인라인 스타일은 건드리지 않는다(놓은 뒤 값이 0이면 네이티브 위치로 자연 복귀).
  - `mouseup`에서 왼쪽 끝 %/아래 끝 %를 계산해 `cfg.captionLeft`/`cfg.captionBottom`에 저장,
    `dsCss()` 재적용 + `settingsRefresh()`로 ⚙ 입력값 동기화 + `[YTCfg] caption drag` 로그.
  - 가로는 최소 1%로 클램프(0은 "기본" 예약값이라 드래그로 0이 되면 가운데로 돌아가는 혼동 방지).
- 기존 저장값 호환: `captionLeft: 1`은 새 의미로 "왼쪽 끝 1%"가 된다. 음수 저장값은 0(기본)으로 클램프.
- **버튼·즉시 입력 (같은 버전에 추가)**:
  - `지금 자막 위치로 고정`: 화면의 `.caption-window.ytp-caption-window-bottom` rect를 플레이어 기준 %로 환산해 저장(가로 1~90·세로 0~90). 자막이 없으면 상태줄에 "자막이 화면에 없습니다"만 표시.
  - `자막 위치 초기화`: `captionLeft=0`·`captionBottom=0` 저장 → YouTube 기본(가운데·아래 2%).
  - 숫자 입력: `input`마다 저장·CSS 적용(빈 값·`-`는 건너뜀), `change`에서 클램프 후 표시값 재작성.
  - 패널 헤더 버전 표기 `v2.8.21` → `v2.8.25`.

## 검증
- `node --check src/youtube-fixed-resolution.user.js` 통과.
- Chromium 합성 드래그로 위치 변경·저장·재적용 확인.
- Chromium에서 **고정**(30%·20% → cfg 30/20·CSS 일치), **자막 없음 안내**, **초기화**(0/0·규칙 제거), 숫자 `4`→`42` 즉시 반영, `120`→`90` 클램프, 빈 값 복원 확인.
- **Safari 실기(2026-12-14)**: **지금 자막 위치로 고정**·**자막 위치 초기화** 정상 확인. 드래그 저장·숫자 입력은 계속 사용하면서 확인.
