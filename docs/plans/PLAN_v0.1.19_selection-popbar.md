# PLAN v0.1.19 — selection-popbar

## 목표
- 스킴 없는 베어 도메인(`google.co.kr`, `abcd.app`, `hi.there.io`)도 URL로 인식.

## 변경
- `src/selection-popbar.user.js` v0.1.18 → v0.1.19 (패치만 증가).
- 신규 `URL_TLDS` 허용 목록 + `normUrl()` 베어 도메인 규칙 (host.TLD+경로, TLD 목록 대조, `https://` 부여).
- `v0.1.16`·`file.txt`·`node.js` 같은 오탐은 TLD 목록으로 제외.
- `docs/selection-popbar.md` 현행 갱신.

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [x] URL 하네스 18건 (사용자 제시 4건 포함, 오탐 6건 제외 확인)
- [ ] 수동: 베어 도메인 드래그→이동 표시·새탭 열림
