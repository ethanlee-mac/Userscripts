# PLAN v0.1.8 — selection-popbar

## 목표
- >> 드롭다운에 MyMemory 번역 기능 추가 (페이지 이동 없음, 인페이지 레이어 표시).

## 변경
- `src/selection-popbar.user.js` v0.1.7 → v0.1.8 (패치만 증가).
- `dropItems()`: `-` 자리 표시자 → `번역: 영→한/한→영` (한글 포함 시 한→영, 아니면 영→한).
- 신규: `#spop-xlate` 레이어 (제목=방향, 본문=결과, 복사 버튼, 닫기, 배경 클릭 닫힘).
- 신규: `xlateChunks`/`splitLong` (요청당 450바이트 문장 분할), `xlateOne` (MyMemory GET, WARNING 응답 감지), 실패 시 구글 번역 새탭 링크 폴백.
- `refresh()`: 새 선택 시 레이어 닫힘. ESC도 레이어 닫힘.
- `docs/selection-popbar.md` 현행 갱신 (제약: 일일 한도·CSP·외부 전송 명시).

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] 로직 하네스: 방향 판정·청크 분할·바이트 제한·무손실 합침·TDZ 순서
- [ ] 수동: 영문 드래그→번역 레이어, 한글 드래그→영문 결과, 긴 텍스트 분할, 실패 시 폴백 링크
