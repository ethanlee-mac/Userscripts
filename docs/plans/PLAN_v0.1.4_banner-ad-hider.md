# PLAN v0.1.4 — banner-ad-hider

## 요청
- 사용자: "ad hide 스크립트 켜면 지메일 본문이 안나와 ㅋㅋㅋ"
- 스크린샷 콘솔: `[BAH] "광고 슬롯 숨김 [auto]: " "div.adn.ads"` — Gmail 메일 본문 래퍼(`class="adn ads"`)가 `[class~="ads"]` 자동 선택자에 걸려 숨겨짐.

## 변경
- `@version 0.1.4`, `VERSION = '0.1.4'`.
- 자동 CSS 선택자 `[class~="ad"]`, `[class~="ads"]`에 `:not(.adn)` 가드 추가.
- `mail.google.com`에서는 `.ad`/`.ads` 클래스 토큰 선택자를 자동 CSS 목록에서 제외(`IS_GMAIL_HOST`).
- `isAdLike()`·`canHideWrapper()`에서 `.adn`(Gmail 메일 본문 래퍼)을 광고 컨테이너·빈 래퍼 정리 대상에서 제외.
- `scanBadges()`에서 `mail.google.com`의 `.adn` 내부 텍스트는 배지 후보에서 제외.
- 단일 파일·`@grant none`·화면 숨김 전용 유지.

## 검증
- `node --check src/banner-ad-hider.user.js`.
- `_workspace/bah-test/test.js` Playwright WebKit **69/69 PASS** — `https://mail.google.com/mail/u/0/` 모의 DOM에서 `.adn.ads` 본문·텍스트 visible, `Ad`/`Sponsored` 텍스트로 본문 미숨김, 별도 `.ad-container` 광고 hidden, 기존 64개 회귀 유지.
- Safari 실기(Gmail 본문 표시)는 사용자 확인 필요.
