# PLAN v0.38 youtube-fixed-resolution

## 목표
영어 영상의 **제목·설명·댓글**을 한국어로 읽고, **AI 요약(질문하기 → 동영상 요약)** 을 자동 실행해 원하는 위치에 고정 레이어로 본다.

## 배경 (조사 결과)
- YouTube는 댓글에 요청형 번역 링크를 제공한다(`ytd-tri-state-button-model.translate-button`). 자동 클릭으로 네이티브 MT를 그대로 쓸 수 있다.
- 제목·설명은 **시청자용 요청형 번역이 없다**. 크리에이터가 등록한 번역만 자동 표시되므로, 임의 영상은 자체 MT가 필요하다 → `global-context-menu`가 쓰는 Edge 번역 엔드포인트 재사용(키·의존성 없음).
- `질문하기(Ask)`는 한국 포함 70여 개국에 제공되며(로그인·18세 이상, Shorts/임베드 제외), 패널은 `ytd-engagement-panel-section-list-renderer[target-id="PAyouchat"]`. 진입점 클릭 → `동영상을 요약해 줘` 칩 클릭으로 자동화 가능.
- 요약 결과는 UI 언어가 한국어면 한국어로 온다 → 요약문 별도 번역 불필요.

## 설계
### A. 댓글·대댓글 자동 번역 (네이티브)
- 셀렉터: `ytd-tri-state-button-view-model.translate-button[state="untoggled"]` (+ `.translate-button`, `#translate-button` 폴백). 클래스 기반이라 UI 언어에 영향 없음.
- `IntersectionObserver(rootMargin 600px)` 로 **화면 근처 댓글만** 큐잉, 700ms 간격 클릭(요청 폭주 방지).
- 이미 한국어(한글 비중 우세) 댓글·내 댓글·번역 완료(`state=toggled`)는 스킵. `data-ytko` 속성으로 중복 클릭 차단.
- `#comments` MutationObserver(400ms 디바운스)로 스크롤·더보기로 추가된 댓글도 처리.
- 원문 복원은 YouTube 자체 `원문 보기` 버튼 사용 (구현 안 함).

### B. 제목·설명 한국어 번역 (자체 MT)
- 대상: watch 메타데이터의 제목(`ytd-watch-metadata h1 yt-formatted-string`), 설명(`#description-inline-expander` / `#description`).
- 링크(`A`)·버튼·스크립트 텍스트 노드는 제외하고 텍스트 노드만 번역 → 타임스탬프·링크 구조 보존.
- Edge 번역 API(`edge.microsoft.com/translate/translatetext`)에 20개씩 배치 POST. 실패·빈 응답은 원문 유지.
- 한국어 비중이 높으면 스킵(창작자 번역본과 충돌 방지). 영상당 1회.
- 설명 아래에 `원문 보기` 작은 링크 삽입 → 클릭 시 원문 복원.

### C. AI 요약 자동 + 고정 레이어
- 진입점 3중 폴백: `.you-chat-entrypoint-button` → `yt-video-description-youchat-section-view-model button` → `.ytp-suggested-action-badge`. 없으면 `불가` 상태(버튼 `–`).
- 클릭 → `PAyouchat` 패널 `EXPANDED` 대기(250ms 폴링, 15초 컷) → `button.ytwYouChatChipsDataChip` 중 `/요약|Summar/` 칩 클릭(없으면 첫 칩).
- 응답 감지: 패널 innerText 60자 초과 + 3틱 안정 → `ready`. 45초 컷.
- 위치 고정: 패널에 CSS만 주입해 `position:fixed` + 저장된 사각형(`localStorage: ytTweaks.sumRect`). DOM 이동 없음(Polymer 상태 보존).
- 드래그: 패널 자체 `#header` mousedown(버튼·링크 제외). 리사이즈: 우하단 그립. 변경 시 사각형 저장 → 다음 영상도 같은 자리.
- 재방문: `localStorage: ytTweaks.sumCache`(영상별, 최대 12개·6KB) → 자동 요청 생략, `✦` 클릭 시 캐시 카드 표시(복사 버튼 포함).
- 플레이어 버튼 `✦`(PIP `⧉`·LOG `ⓘ` 아래). 상태: `✦` 대기/`…` 실행/`✓` 준비/`–` 미지원. 클릭 = 열기·숨김 토글.
- Shorts·임베드에서는 버튼 숨김 및 자동 실행 안 함.

## 설정값 (스크립트 상단)
- `AUTO_COMMENT_KO = true` — 댓글 자동 번역
- `AUTO_META_KO = true` — 제목·설명 자동 번역
- `AUTO_SUMMARY = true` — 요약 자동 실행
- `SHOW_SUM_BUTTON = true` — `✦` 버튼 표시

## 검증
### 자동 (완료)
- `node --check src/youtube-fixed-resolution.user.js` 통과.
- 가짜 YouTube DOM 하네스(로컬 HTTP, `document-start` 그대로 주입) 결과:
  - 영어 댓글 2건 → 클릭·번역 적용, 한국어 댓글 1건 → `data-ytko=skip`, 클릭 수 2
  - 제목·설명 `KO::` 번역 적용, `원문 보기` 클릭 시 원문 복원
  - 요약: 진입점 클릭 1회 → 패널 `EXPANDED` → 칩 클릭 → `summary ready len=134` → `✓`, 캐시 기록
  - 고정: `left/top/width/height` 적용, 헤더 드래그(+40/+20)·그립 리사이즈 후 `sumRect` 저장
  - 숨김 토글 시 패널 클래스 + 그립 `display:none` 동기화
  - 재방문(캐시): 네트워크 호출 0회, `✦` → 카드(복사/원본 패널/닫기), 카드에서 패널 재실행 정상
  - 콘솔 에러 0
- 하네스 한계: 테스트 브라우저에서 `IntersectionObserver` 콜백이 발생하지 않아 댓글 경로는 IO 콜백과 동일한 내부 함수를 테스트용으로 수동 호출해 검증(실파일에는 훅 없음). 실기에서 IO 동작 확인 필요.

### 수동 (실기 대기)
1. 영어 영상 댓글 3개 이상 + 대댓글 자동 번역, 한국어 댓글은 그대로
2. 스크롤 시 새로 로드된 댓글도 번역
3. 영어 제목·설명 한국어 표시, `원문 보기` 복원
4. 진입 시 요약 자동 실행 → 드래그·리사이즈 후 새로고침해도 같은 위치
5. 같은 영상 재방문 시 재요청 없이 캐시 카드 표시
6. Shorts·임베드에서 버튼 미표시

## 알려진 한계 (수용)
- `질문하기`는 로그인·18세 이상 필요, 영상에 자막 트랙이 있어야 하며 계정/영상별 노출 차이가 있음 → 미노출 시 `–`.
- 설명이 접힌 상태에서 번역하면 `더보기` 확장 후 새로 그려진 노드는 원문일 수 있음(재번역은 영상당 1회 정책상 생략).
- 댓글 번역은 YouTube 요청 한도에 종속. 화면 근처만 처리하므로 빠른 스크롤 시 잠깐 원문이 보일 수 있음.
- 요약 패널은 YouTube 내부 DOM이므로 개편 시 셀렉터가 깨질 수 있음 → `[YTKO]` 로그로 조기 감지.

## 버전
- v2.7.27 → v2.8.0 (기능 추가, 마이너).
