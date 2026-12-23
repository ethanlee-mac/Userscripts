# PLAN v0.1.3 — banner-ad-hider

- 날짜: 2026-12-23
- 스크립트: `src/banner-ad-hider.user.js`
- 버전: `0.1.2` → `0.1.3` (패치)

## 요청 / 배경

- 사용자 피드백: `https://torrentbot274.site/topic/index?category1=1` 오른쪽 아래에 늦게 뜨는 광고.
- 실제 DOM 확인: `go.reebr.com/smartpop/...` 스크립트가 ~8초 후 `body` 직속 div(`root--b74xI bottomRight--gGeEI slideAnimation--fWgGe`, `position: fixed`, `z-index: 2000000`, `330×185`)를 삽입. 내부는 `go.greentrafsa.com/...` 외부 `target="_blank"` 링크에 LIVE 모델 영상/이미지. 표준 광고 선택자·배지·기존 리디렉트 배너 규칙(같은 사이트 `/go/` 링크)에 걸리지 않음.

## 변경 1줄

`body` 직속 고정·고z-index·화면 모서리·외부 새창 링크+미디어 조합의 플로팅 팝업 광고를 동적 감지해 숨긴다.

## 설계

- `scanFloatingPopups(root)`를 `processAuto`에 추가. `MutationObserver`의 `flushScan` → `processAuto` 경로로 지연 삽입도 잡는다.
- 판정 조건(모두 만족):
  - `body > div|section|aside|iframe` (body 직속, `body`/`html` 제외)
  - `position: fixed`, `z-index >= 1000`, 보이는 상태
  - 크기 `120×70` 이상, 뷰포트의 `90% × 75%` 이하
  - 모서리 고정: computed `right`/`bottom`/`left`/`top` 또는 실제 rect 기준 48px 이내(우하단·우상단·좌하단·좌상단). transform 슬라이드 애니메이션 중에도 잡도록 computed offset 우선
  - 외부 호스트 `target="_blank"` 링크 1개 이상 + 그 링크 내부에 `img`/`picture`/`video`/`canvas`
  - `form`·`input`·`textarea`·`select`·`main`·`article`·`[role="main"]` 미포함
  - 텍스트 400자 이하
- 같은 사이트 내부 링크 위젯, 입력창 있는 외부 채팅 위젯은 제외.
- 기존 단일 파일·`@grant none`·화면 숨김 전용 유지.

## 검증

- `node --check src/banner-ad-hider.user.js`
- `_workspace/bah-test/test.js` 64/64 PASS: 500ms 지연 삽입한 스마트팝(`#smartpopAd`) 숨김·`data-bah="floating-popup"` 표시, 같은 사이트 개인정보 위젯·입력창 있는 외부 채팅 위젯 유지, 기존 60개 회귀 없음.
- Safari 실기 확인은 사용자 몫.
