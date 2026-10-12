# PLAN v0.1.9 — selection-popbar

## 목표
- 번역 클릭 무반응 원인 추적용 `[SPOP]` 로그 추가 (기존 silent catch가 에러 삼킴).
- 번역 레이어를 번역기 UI로 교체: [소스 ▾]→[번역 ▾] / 원문 / 번역문 / [복사][구글에서 열기].

## 변경
- `src/selection-popbar.user.js` v0.1.8 → v0.1.9 (패치만 증가).
- `log()` + 로드 스탬프(버전·readyState)·init 가드(`__spopInit` 중복 리스너 방지)·>>클릭·항목클릭·run 에러·번역 시작/완료/에러·HTTP 상태·언어 변경 로그.
- `ensureXlate()` 재작성: 소스 select(자동감지 기본)·번역 select(한국어 기본, 한·영·일·중)·원문/번역문 영역·복사/구글 링크 푸터. 레이어 mousedown 차단 제거 (select 정상 동작).
- `runXlate()` 신규: 언어 변경 시 재번역, 같은 언어면 원문 그대로, 구글 링크 상시 갱신.
- `docs/selection-popbar.md` 현행 갱신 (진단 섹션 추가).

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 구조 검사: 신규 클래스·함수·로그 지점 존재, 구 잔재 제거
- [ ] 수동: 번역 클릭 시 레이어 + 콘솔 `[SPOP]` 라인 확인 (무반응이면 로그 줄 보내기)
