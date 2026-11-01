# PLAN v0.44 youtube-fixed-resolution

## 목표
YouTube에서 댓글을 보려고 스크롤을 내리면 영상이 화면 밖으로 나가 안 보인다.
플레이어가 화면 위로 빠지면 **좌상단에 320×180 작은 화면**으로 붙여 두고, 다시 위로 스크롤해 플레이어 자리가 보이면 원위치시킨다.

- 위치: 화면 왼쪽 위(16px, 상단바 56px 아래 → `top:64`)
- 크기: 320×180 (16:9 고정)
- 동작: 스크롤 자동 (버튼 없음)
- 내용: 영상만 (유튜브 상단 크롬·추천 카드·스크립트 버튼 숨김)

## 1차 구현과 폐기 이유 (v2.8.6 중간 단계)
처음에는 `#movie_player`에 `position:fixed`만 걸었다(좌하단). 인앱 브라우저 측정에서는 좌표가 정상이었지만 **실기(Safari)에서 댓글이 미니 창 위로 그려지고**(스크린샷 확인) 내부 `<video>`가 이전 크기(916×515)를 그대로 들고 있어 **영상이 잘려 보였다**.

- 원인 1(겹침): 플레이어 조상 중 하나가 `z-index:auto`인 스태킹 컨텍스트를 만들면, `#movie_player`의 `z-index:90000`은 그 컨텍스트 안에서만 유효하다. 뒤에 오는 댓글(`#below`)이 같은 컨텍스트의 형제로 그 위에 그려진다.
- 원인 2(잘림): 유튜브는 `<video>`의 `width/height/left/top`을 JS로 계산해 인라인으로 넣는다. DOM을 옮겨도 리사이즈 이벤트가 없으면 이전 값이 남는다.

## 최종 설계
### 오버레이 (body 직속)
- `#ytko-mini-host`를 `document.body`에 만든다: `position:fixed; left:16; top:64; 320×180; z-index:90000; background:#000; border-radius:10px; overflow:hidden; box-shadow`.
- **`#movie_player`를 host로 옮겨 붙인다**(`appendChild`). 유튜브 자체 미니플레이어도 플레이어를 재부모화하므로 지원되는 동작이다. 영상 엘리먼트는 복제하지 않으므로 재생·디코딩·자막 세션이 유지된다.
- body 직속 + z-index → 페이지 콘텐츠(댓글·추천)의 스태킹 컨텍스트에 갇히지 않는다.
  - z-index 90000: 유튜브 마스트헤드(≈2020)·댓글 위, 로그 팝업(100000)·AI 요약 카드(2147483000) 아래.
- 옮긴 플레이어는 `position:static; width/height:100%`로 host를 꽉 채운다(유튜브 인라인 크기 무시).
- 미니 창 안에서는 영상만: `.ytp-chrome-top`·`.ytp-gradient-top`·`.ytp-ce-element`·`.ytp-suggested-action`·`.ytp-pause-overlay`·`.ytp-cards-teaser`·`#yt-pip-subs-btn`·`#yt-log-copy-btn`·`#yt-sum-btn`·`#yt-sum-grip` → `display:none !important`. 하단 컨트롤은 남긴다(일시정지·음량).
- 이동 직후 `window`에 `resize` 이벤트를 1회 흘려 유튜브가 `<video>` 크기를 다시 계산하게 한다(`miniPoke`). 복귀 시에도 1회 호출해 원래 크기로 되돌린다.

### 원래 자리 유지
- 진입 전 `ytko-mini-slot` div를 플레이어 **바로 앞**에 삽입한다(높이 0으로 시작).
- 이동 전후로 부모 높이를 재서 **접힌 만큼만** slot 높이를 준다 → 컨테이너가 스스로 높이를 유지하는 레이아웃에서 이중 여백이 생기지 않는다.
- slot은 복귀 판정 기준점(문서상 원래 자리)으로도 쓴다.
- 복귀 시 플레이어를 **원래 부모·원래 다음 형제** 자리로 되돌린다(`mini.parent`/`mini.next` 보관, 다음 형제가 사라졌으면 append).

### 트리거
- **진입**: 플레이어 하단이 뷰포트 위로 `24px` 넘게 빠지고, `scrollY ≥ 80`이고, 플레이어 높이 `> 60px`일 때.
- **복귀**: `slot.top + 원래높이 > 24` (플레이어가 화면에 다시 걸리는 순간). slot 높이가 0이어도 동작한다.
- 호출 경로: `scroll`(window 캡처, passive) → `requestAnimationFrame` 1회로 합침 / `resize` / `fullscreenchange` / `yt-navigate-finish`(해제) / 1초 폴링(레이아웃 변화 백업).
- 폴링은 프로젝트의 기존 방식(해상도 1초·자막 2초·PIP 2초)과 같은 결로 맞췄다.

### 예외 (개입하지 않음)
- Shorts·임베드·홈 (`isWatchPage()`)
- 전체화면 — `document.fullscreenElement`, `webkitFullscreenElement`, `video.webkitDisplayingFullscreen` (Safari 네이티브 영상 전체화면)
- 이미 PIP가 떠 있음 (`document.pictureInPictureElement`, 웹킷 프레젠테이션 모드)
- 유튜브 자체 미니플레이어 (`ytd-miniplayer[active]`, `ytd-watch-flexy[miniplayer]`)
- **진입 시에만** 광고 재생 중이면 띄우지 않는다. 이미 떠 있는 동안 시작된 광고는 유지한다.
- 플레이어 엘리먼트가 사라졌거나 host 밖으로 나갔으면(`anchor-lost`) 복귀 처리 후 다음 틱에 재판정한다.

### 설정값
- `AUTO_MINI_PLAYER = true`
- `MINI_W = 320`, `MINI_H = 180`
- `MINI_LEFT = 16`, `MINI_TOP = 64` (유튜브 상단바 56px + 여백 8px)
- 임계값 상수 `MINI_ENTER_GAP = 24`

### 로그
- `[YTMini] enter why=scroll was=<top>,<bottom> h=<h> host=<left>,<top> <w>x<h> vp=<w>x<h>`
- `[YTMini] exit why=<scroll-back|navigate|ineligible|anchor-lost|slot-lost>`
- `was`는 이동 전 플레이어 위치, `host`는 옮긴 뒤 실제 사각형 → 위치 이상 여부를 로그 1줄로 판정한다.

## 검증
- [x] `node --check`
- [x] 인앱 브라우저(Chromium 1000×700) 실제 유튜브 시청 페이지에 주입 후 측정
  - 표시: host `16,64 320×180`, `display:block`, `z-index:90000`, 플레이어 부모 `ytko-mini-host`
  - 영상: `<video>`가 `16,64 320×180`(좌상단 0,0)로 재계산 → 잘림 없음
  - 겹침: 미니 창 중앙 `elementsFromPoint` 최상단이 `video` → 댓글이 위에 그려지지 않음
  - 영상만: `.ytp-chrome-top`·`#yt-pip-subs-btn` → `display:none`
  - 재생 유지: 이동 후에도 `currentTime` 증가
  - 레이아웃: 페이지 높이 `3388 → 3388` 불변(댓글 튐 없음)
  - 복귀: 부모 `player-api`로 복원, `<video>` 916×515 복원, host `display:none`, slot 제거, 페이지 높이 불변
  - 임계값: `y=900` 표시 / `y=500` 해제 / `y=300` 해제 / `y=1600` 표시
  - 광고 재생 중에는 표시하지 않음
- [x] 실기(Safari, 사용자): 댓글까지 스크롤 → 좌상단 320×180에 **댓글이 겹치지 않고 영상만** 보임 / 위로 복귀 시 원위치 / 자막·해상도·PIP 동작 유지
  - 2026-11-01 사용자 확인 "이정도 적당" → 승인 후 사용. 이상이 발견되면 이 항목을 다시 열고 조정한다.
  - 콘솔 `[YTMini] enter … host=16,64 320x180` 확인, 복귀 후 영상 크기가 원래대로인지 확인

## 머지
- PR **#15** → `a448610` (`--merge --delete-branch`). main == origin/main, 잔여 브랜치 0.

## 버전
- v2.8.5 → **v2.8.6** (패치). 마이너 올림은 사용자 지시 시.
