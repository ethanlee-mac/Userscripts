# PLAN v0.1.38 — selection-popbar

## 목표
- 금액 선택 시 달러↔원 환율 변환 버튼.

## 변경
- 수정: `src/selection-popbar.user.js` v0.1.37 → v0.1.38.
- `parseMoney`: `$1,234.56`·`USD 100`·`100달러` ↔ `₩12,000`·`12,000원`·`KRW 5000` (한 줄·40자 이내).
- 버튼 라벨이 곧 결과 (`≈ ₩18,200` / `≈ $9.20`), 클릭 시 숫자 복사. 실시간 환율 도착 시 같은 바 라벨 갱신.
- 환율: frankfurter 무료 API (키 없음), 24h `localStorage` 캐시, 폴백 1400, init 시 예열. CSP 차단 사이트는 캐시/폴백값 사용.
- 갱신: `docs/selection-popbar.md` (living doc).

## 검증
- [x] `node --check src/selection-popbar.user.js`
- [ ] 수동: `$12.99`·`12,000원` 드래그→라벨·클릭 복사·바 순서 (툴바 팝업 1회 후)
