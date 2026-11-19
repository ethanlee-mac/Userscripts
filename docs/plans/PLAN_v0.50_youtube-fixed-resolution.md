# PLAN v0.50 youtube-fixed-resolution

## 목표
- 오른쪽 관련 영상·라이브 채팅을 숨겼을 때 남는 **플레이어 오른쪽 검은 여백**을 없앤다.
- 플레이어 상자(`#player-container`)가 넓어지면 `<video>` 레이어도 같은 크기로 다시 맞춘다.
- 새 설정을 만들지 않고 기존 `hideRelated`·`hideLiveChat`·영화관 모드·창 크기 변경에 자동으로 따른다.
- 버전: v2.8.13 → **v2.8.14** (패치).

## 배경
- 사용자 스크린샷: 라이브 페이지에서 사이드바를 숨긴 상태. 플레이어 검은 상자는 페이지 폭까지 넓어졌는데 영상은 왼쪽에 작게 남아 오른쪽·아래가 검은 여백이었다.
- 실제 유튜브 페이지(1012×1260)에서 재현: `#secondary`를 `display:none`으로 숨기면 `#player-container`는 `644×362 → 980×551`로 커지지만 `video.html5-main-video`의 인라인 크기는 `644×362`에 그대로 머문다.
- 원인: 사이드바 숨김을 CSS로 처리해 유튜브의 플레이어 크기 재계산(`setSize`)이 트리거되지 않았다.

## 설계
- **`fitPlayerBox()`** (v2.8.14):
  - `#movie_player`와 `video.html5-main-video`의 `clientWidth`/`clientHeight` 차이가 8px를 넘을 때만 동작한다.
  - `#movie_player.setSize()`를 호출해 영상 레이어를 상자 크기에 맞춘다.
  - 1.2초 쿨다운으로 연속 호출을 막고, `[YTFit] fill <상자> video=<이전>` 로그를 남긴다.
  - 전체화면·Shorts·임베드·미니 플레이어에서는 건드리지 않는다.
- **호출 지점**:
  - `dsFitCheck()` 1초 유지보수에서 비전체화면일 때 매번 검사(불일치가 없으면 즉시 반환).
  - `applyCfg()`에서 `dsCss()` 직후 350ms — `hideRelated`·`hideLiveChat` 토글 즉시 반영.
  - `enforceTheater()` 클릭 뒤 700ms·1800ms — 영화관 전환 뒤 잔여 크기 보정.
  - `yt-navigate-finish` 1200ms·2600ms — 인페이지 이동 후 새 레이아웃.
  - `window.resize` 300ms — 창 크기 변경.
- **설정 패널**: 새 항목 없음. 기존 동작의 버그 픽스이므로 사용자가 따로 켤 필요가 없다.
- **문서**: `docs/youtube-fixed-resolution.md` 4.2절, 한계 1줄.

## 검증
- [x] `node --check src/youtube-fixed-resolution.user.js` 통과
- [x] 목업 하네스 `_workspace/ytchat-test/harness.js` — **25/25**
  - 플레이어 상자만 `854×480 → 1200×675`로 늘리고 `<video>`를 `854×480`에 고정
  - 1.4초 안에 `<video>`가 `1200×675`로 맞춰짐
  - `setSize()` 호출 1회(쿨다운·불일치 없음 시 재호출 없음)
  - 기존 채팅 23개 검사 회귀 없음
- [x] 실제 유튜브 라이브 페이지(Chromium 1012×1260, `hideRelated:true` 주입)
  - `#secondary` `display:none`
  - 플레이어 `644×362 → 980×551`
  - `<video>` `644×362 → 980×551`
  - `[YTFit] fill 640x360 video=538x303` 로그
  - 스크린샷에서 오른쪽 검은 여백 제거
- [ ] 실기(Safari, 사용자): `⚙ → 데이터 절약 → 관련 영상 숨김` 상태에서 라이브·일반 영상의 검은 여백이 사라지는지, 라이브 채팅 가리기·보기 후에도 영상이 상자에 맞는지 확인

## 한계
- 유튜브 플레이어의 `setSize()` API에 의존한다. 유튜브 개편으로 API가 사라지면 자동 맞춤이 동작하지 않는다.
- 영상 비율과 플레이어 상자 비율이 다르면(예: 세로 영상) 맞춤 뒤에도 좌우 레터박스가 남는다. 이는 유튜브 기본 동작과 같다.
- 전체화면·미니 플레이어에서는 의도적으로 건드리지 않는다.

## 머지
- PR **#24** (`feat/safari-youtube-live-chat`) → `main`.

## 버전
- v2.8.13 → **v2.8.14** (패치).
