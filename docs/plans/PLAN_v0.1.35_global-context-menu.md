# PLAN v0.1.35 — global-context-menu 읽기 모드 (Safari 리더식)

## 목표
- `읽기 폭으로`(body 최대 폭 제한)를 **Safari 리더처럼 본문만 추려 보여 주는 읽기 모드**로 교체한다.
- 원본 페이지는 건드리지 않고 전체 화면 오버레이에 다시 그린다. 닫으면 그대로 돌아온다.
- 다크 모드·페이지 번역과 함께 동작한다(리더 안에서 번역하면 리더 본문만 번역).

## 배경
- 사용자 지적: Reddit처럼 카드·사이드바·댓글이 섞인 페이지에서 `읽기 폭으로`는 body 폭만 줄어들어 "애매"하다. Safari 읽기 모드처럼 **본문만** 보고 싶다.
- 기존 구현은 `html.gctx-narrow body{max-width:...}` 한 줄이라 본문 추출 개념이 없었다.

## 범위
1. 메뉴 항목 교체: `읽기 폭으로`/`원래 폭으로` → `읽기 모드로 보기`/`읽기 모드 닫기`. 설정 `메뉴 항목`의 `읽기 폭` 토글도 `읽기 모드`로 교체(`items.reader`, 기본 ON).
2. 본문 추출(Readability 축약형):
   - `p/pre/blockquote/td/li` 텍스트를 부모(1.0)·조부모(0.5)에 점수로 쌓는다. 24자 미만·링크 밀도 50% 초과 블록은 제외.
   - 후보 가중치: junk 클래스(댓글·사이드바·내비·광고·쿠키 등) ×0.1, good 클래스(article/content/post/entry/story/main/markdown/prose/body/text) ×1.4, `ARTICLE` ×1.5, `MAIN` ×1.2, `BODY` ×0.5.
   - `article`/`main`이 후보 텍스트의 0.6~1.5배면 그쪽 사용(제목·대표 이미지 포함). 1.5배 초과면 댓글 포함으로 보고 후보 유지.
3. 복제·정리:
   - 복제 전 `display:none`/`visibility:hidden` 요소에 표식을 달아 복제본에서 제거(비활성 탭 패널·모바일 중복). 원본 표식은 즉시 제거.
   - 제목 안 `button`(링크 복사)은 텍스트로 승격, `a[href^="#"]`는 unwrap.
   - `script/style/nav/aside/footer/header/form/iframe/button/svg/video` 등과 junk 클래스·`aria-hidden` 제거.
   - `class`/`id`/`style`/`data-*` 전부 제거 — 사이트 CSS 차단. `a`는 절대 URL + `target=_blank`, `img`는 `data-src`/절대 URL + `srcset` 제거, 48px 미만 추적 픽셀 제거, `td/th`는 colspan/rowspan만 유지.
   - `<pre>` 없이 div로만 그린 코드 블록(탭 UI)을 `pre`로 승격. 링크만 늘어선 목록(이전/다음·목차)은 제거.
4. 오버레이 UI: 상단 바(`읽기 모드` + `닫기`), 본문 `max-width: cfg.narrowPx`(480~1200), 18px/1.78, 제목·부제(호스트)·이미지·코드·인용·표·목록 스타일. 페이지 스크롤 잠금, ESC·닫기·메뉴 토글로 종료.
5. 다크 모드: 리더를 `data-gctx-ui`로 표시하지 않아 기존 `invert`가 그대로 적용 → 다크 리더. 이미지 재반전도 기존 규칙 재사용.
6. 번역 연동: 리더가 열려 있으면 `collect()`의 루트를 리더 본문으로 좁힌다(뒤 페이지 중복 번역 방지). 상태바 z-index를 리더보다 1 높여 진행률이 보이게 한다.
7. 설정: `읽기 폭` 섹션 → `읽기 모드`, `본문 최대 폭` → `본문 폭`. 값 키 `narrowPx`는 유지(마이그레이션 불필요). 기존 `items.narrow` 저장값은 무시되고 `items.reader` 기본 ON.
8. 버전 `0.1.35`, 문서·README 갱신.

## 비범위
- Shadow DOM·iframe 내부 본문 추출. 사이트별 예외/수동 선택기.
- 읽기 모드 안 폰트 크기 조절 UI(본문 폭 설정만).
- 원본 페이지에서 본문 외 요소를 숨기는 방식(오버레이 방식만).

## 검증
- `node --check src/global-context-menu.user.js`
- 하네스 45/45 — 기존 설정·번역·상태바 + 읽기 모드 6건(추출, 댓글/사이드바/내비 제외, 코드 블록, 720px, 스크롤 잠금, ESC).
- `_workspace/gctx-test/reader-test.js` 15/15 — 로컬 픽스처: 메뉴 항목, 제목·본문, 이미지·pre·목록 유지, 닫기 버튼, 메뉴 라벨 토글, 본문 없음 → 토스트.
- `reader-real.js`(WebKit): opencode 문서·MDN 추출 PASS(코드 블록 승격, 제목 링크 unwrap, 이전/다음 제거).
- `reader-reddit.js`: Reddit 게시물 제목·본문만, 댓글 없음 PASS.
- `reader-dark-translate.js`: 다크 리더, 리더 본문만 번역, 상태바가 리더 위, 리더 안 원문 복원 PASS.
- 수동(Safari): Reddit 게시물에서 읽기 모드 → 본문만 보이는지, 다크 모드에서 다크 리더인지, 리더 안 번역/원문 복원.

## 리스크
- 추출 휴리스틱이라 사이트 구조에 따라 댓글·내비가 일부 섞이거나 본문 일부가 빠질 수 있다. 실패 시 원본은 그대로이고 오버레이만 닫으면 되돌아온다.
- `getComputedStyle`를 후보 서브트리에서 최대 2,500개까지 순회한다(열 때 1회). 매우 큰 문서에서는 열기까지 수십 ms가 더 걸릴 수 있다.
- 복제본의 class/id를 지우므로 코드 하이라이팅 색은 사라진다(텍스트는 유지). 리더 모드의 일반적 동작과 같다.
