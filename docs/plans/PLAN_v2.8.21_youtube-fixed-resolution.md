# PLAN v2.8.21 — youtube-fixed-resolution

## 목표
- v2.8.20 셀렉터로도 사라지지 않는 스폰서 카드를 카드 내부 텍스트로 판별해 숨긴다.
- 판별 실패 시 실제 DOM 태그를 콘솔에서 확인할 수 있게 한다.

## 변경
- `dsHideSponsorCards()` 추가: 카드 컨테이너(`ytd-rich-item-renderer`, `ytd-compact-video-renderer`, `yt-lockup-view-model` 등) 내부의 배지·메타 텍스트가 `스폰서`/`Sponsored`로 시작하면 `display:none`.
- `data-ytds-sponsor="1"` 마커로 설정 OFF 시 원복.
- `dsSpProbe()`: 페이지당 최대 4회(6초 간격) `[YTData] SPONSOR probe` 로그(호스트 태그·클래스·텍스트). 탐지 시 즉시 중단.
- 가상 스크롤로 카드 노드가 일반 영상으로 재사용되면 `display`·마커 원복.
- `dsScan()`에서 매 스캔 호출, `@version 2.8.21`.

## 검증
- `node --check src/youtube-fixed-resolution.user.js` 통과.
- Safari 실기: 시청 페이지 오른쪽 `스폰서 · adobe.co…` 카드 미표시 / 설정 OFF 시 복귀 / 콘솔 `SPONSOR hide` 또는 `SPONSOR probe` 확인.

## 범위
- `AGENTS.local.md` §6.1 1회 예외 유지. 광고 차단·광고 스킵·광고 네트워크 차단 추가 없음.
