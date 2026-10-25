# PLAN v0.39 youtube-fixed-resolution

## 목표
v2.8.0 Safari 실기 피드백 3건 수정. (기능 추가 아님, 동작 교정)

## 피드백 → 원인 → 수정
### 1. 설명 번역이 잠시 후 원문으로 되돌아감 ("되었다가 다시 원문")
- **원인**: YouTube가 `더보기` 확장·플레이어 갱신 등으로 제목/설명 DOM을 다시 그리면 우리가 넣은 번역 텍스트가 새 원문 노드로 교체된다. 기존 구현은 영상당 1회(`meta.done`) 가드라 재번역하지 않았다.
- **수정**:
  - 영상별 **원문→번역 맵**(`meta.map`) 유지.
  - `ytd-watch-metadata`에 `MutationObserver`(500ms 디바운스) + 기존 2초 폴링.
  - 텍스트 노드별 `__ytkoDone` 마커로 중복 방지, 새 노드는 맵으로 **네트워크 없이 즉시 재적용**.
  - `원문 보기`는 `meta.off=1`로 고정(이후 재번역 안 함).

### 2. Shorts 댓글 미적용
- **원인**: `cmtEnsure`가 `/watch` 경로만 허용.
- **수정**:
  - `/shorts/`에서는 댓글 패널(`ytd-engagement-panel-section-list-renderer[target-id*="comment"]`)을 우선 대상으로, 없으면 `document.body`를 감시(패널이 열릴 때 렌더되는 구조).
  - 기존 IO(600px)·700ms 큐·한국어 스킵 로직 그대로 재사용.
  - Shorts에는 `질문하기`가 없으므로 `✦` 버튼은 계속 숨김.

### 3. AI 요약 미동작 — 버튼 `–`, 로그에 `summary open click` → `summary panel timeout`
- **원인 추정**: `.you-chat-entrypoint-button`는 커스텀 엘리먼트(`yt-button-view-model`)라 `.click()`이 내부 실제 `<button>` 리스너를 발화시키지 못함. (로그상 진입점은 찾았고 클릭은 했으나 패널이 안 열림)
- **수정**:
  - `sumInvoke`: 후보의 실제 `button, tp-yt-paper-button, yt-button-shape button, [role=button]`을 찾아 클릭. 없으면 호스트(`yt-button-view-model` 등) 클릭.
  - 후보를 배열로 수집(`.you-chat-entrypoint-button`, 설명의 youchat 섹션 button, `.ytp-suggested-action-badge` 등)하고 **1.8초 후부터 2.2초 간격으로 다음 후보 재시도** (최대 9초).
  - 패널 탐지 확장: `PAyouchat` 정확 셀렉터 → 없으면 열린 패널 중 `target-id`에 `youchat` 또는 내부에 `ytwYouChatChipsDataChip`/`[class*="YouChat"]`가 있는 것.
  - `position:fixed`·`z-index`를 **인라인으로도** 적용해 target-id/태그가 달라도 고정.
  - 진단 로그 추가: `summary candidates=N`, `summary entry try#k tag.class vis=0|1 txt=…`, `summary panel timeout; panels=…`, `summary no entrypoint; panels=…`.

## 검증
### 자동 (완료)
- `node --check` 통과.
- 하네스 3종:
  - 진입점이 **커스텀 엘리먼트 내부 button에만** 리스너가 있어도 클릭 1회로 패널 열림(`entryClicks=1`).
  - target-id가 `PAyouchat`이 아닌 `PAyouchatX` 패널도 탐지·고정(`position:fixed`, 저장 좌표 적용).
  - 설명 DOM을 원문으로 갈아끼운 뒤 3.5초 내 재번역, **MT 호출 수 증가 0**.
  - `/shorts/` 경로에서 `[YTKO] comment observer ready` + 영어 2건 번역·한국어 1건 스킵, `✦` 버튼 미표시.
  - 콘솔 에러 0.

### 수동 (실기 대기)
1. 영어 영상 설명이 `더보기` 확장 후에도 한국어 유지되는지
2. Shorts 댓글 패널에서 자동 번역되는지
3. `✦`(LOG 아래) 클릭 또는 자동 실행 시 패널이 뜨고, 뜨지 않으면 LOG에 `entry try#…` / `panels=…`가 남는지

## 버전
- v2.8.0 → v2.8.1 (패치).
