# selection-popbar
> 스크립트: `src/selection-popbar.user.js` (v0.1.42) | PLAN: `docs/plans/PLAN_v0.1.42_selection-popbar.md`

## 개요
텍스트 드래그 선택 시 PopClip식 플로팅 바. IIFE, `@match *://*/*`, `@run-at document-start`, `@grant none`, 모던 JS. 바 구성: 복사 · 검색(Duck) · (조건부) 이동/환율/앱 검색.

## 설정값
- 없음 (동작 고정). 필터·언어 설정 UI 없음.
- 앱 검색 대상: `APP_SEARCH_BASE` (기본 `appstorrent.ru` 검색 URL). 이 상수 한 곳만 바꾸면 다른 사이트로 교체.

## 기능
1. **감지** — `mouseup` 후 읽기 + `selectionchange` 200ms 디바운스 (키보드 선택 대응). input/textarea·편집영역 선택은 제외.
2. **배치** — 마우스: `mouseup` 0.2초 후 복사 버튼 중심이 포인터 바로 위에 오게 표시 (위로 올리면 복사, 넘침 시 화면 안으로만 클램프, 위 공간 부족 시 아래로). 드래그 중(`mousedown`~`mouseup`) `selectionchange` 무시. 키보드: 기존 200ms 디바운스 + 선택영역 위 중앙.
3. **바** — 기본 `복사` · `검색`(Duck, 진짜 링크 · **어떤 텍스트에서도 항상 노출**). 조건부 세 가지:
   - 드래그가 URL(`http(s)://`·`www.`·베어 도메인+허용 TLD, 앞뒤 문장부호 제거)이면 복사 앞에 `이동`(새탭).
   - 금액이면 `≈ ₩18,200` 환율 버튼(클릭=복사, 실시간 환율 도착 시 라벨 갱신). frankfurter 무료 API, 24h `localStorage` 캐시, 폴백 1400, init 시 예열.
   - **영문 앱 이름**이면 `앱 검색`(새탭). 게이트: 한 줄 · 1~60자 · 라틴 문자만(한글·한자·가나·키릴 등 비라틴 문자 불가) · URL 아님 · 문장 종결부호(`.!?。？！`)로 끝나지 않음. 검색어는 `for Mac`·괄호 빌드 표기·점 표기 버전을 걷어내고 **4자리 연도는 보존**한다(`Adobe Photoshop 2024 for Mac` → `Adobe Photoshop 2024`). 결과는 `appstorrent.ru/?do=search&subaction=search&story=<q>`.
4. **새탭 보장** — URL 동작은 `<a target=_blank rel=noopener>` (`window.open` 폴백 없음). 사이트 `a:hover` 색상 누수는 ID 셀렉터 + `!important`로 차단.
5. **닫힘** — 동작 실행 후·새 드래그(`mousedown`)·스크롤·리사이즈·ESC 시 숨김.

## 적용 범위
- 전역. 기존 youtube·gadgetmaker 스크립트와 ID 충돌 없음(`spop-` prefix, `__spopLoaded` 가드).

## 제약
- 외부 요청은 환율(frankfurter)뿐. 그 외 기능은 로컬 동작이며 드래그 텍스트를 서버로 보내지 않는다. **v0.1.40에서 번역·사전(MyMemory·wiktionary·dictionaryapi) 제거** — 외부 전송 경로 없음.
- 앱 검색은 검색 URL 문자열만 만들고, 실제 요청은 사용자가 클릭할 때 브라우저가 수행(자동 fetch·다운로드 없음). 대상 사이트는 크랙된 macOS 앱을 배포하는 곳이므로 사용 판단은 사용자 몫.

## 진단
- 합성 단축키 불가 확정 (v0.1.27 테스트 메뉴로 검증 후 제거). 페이지 번역은 Safari 단축키 수동.
- 콘솔에 `[SPOP]` prefix 로그 (버전 병기: `[SPOP] v0.1.42 ...`). 무반응 시 콘솔 필터로 확인.

## 검증
- `node --check src/selection-popbar.user.js`
- 수동: 드래그(바 순서 복사·검색·금액이면 환율 버튼·클릭 복사) / URL 드래그→이동·새탭
- (v0.1.39) `Adobe Photoshop 2024 for Mac` 드래그 → `앱 검색` → 새탭 `story=Adobe Photoshop 2024`
- (v0.1.40) 바에 `>>`·번역·사전이 없고 `앱 검색`이 1클릭으로 열림 / 마침표로 끝나는 문장·URL·60자 초과·여러 줄은 버튼 미표시
- (v0.1.41) 바에 `읽기`가 없고, 복사·검색·환율·URL 이동·앱 검색 회귀 없음 / ESC·새 드래그로 닫힘
- (v0.1.42) 한글 문장 드래그 시 `검색`만 보이고 `앱 검색` 미표시 / 영문 앱 이름(`Magnet`·`DaVinci Resolve`)은 둘 다 표시 / `Photoshop 한국어` 같은 혼합 텍스트는 미표시

## 이력
- v0.1.42: `앱 검색`을 영문(라틴 문자) 이름으로 한정. 일반 `검색`(Duck)은 무조건 노출 유지.
- v0.1.41: `읽기`(TTS·`detectLang`·`pickVoice`) 제거. 남은 버튼 최대 5개.
- v0.1.40: `번역…`·`사전` 및 `>>` 드롭다운 제거(약 590줄), `앱 검색`을 바 직접 버튼으로 승격.
- v0.1.39: `>>` 드롭다운에 `앱 검색`(Appstorrent) 추가.
- v0.1.38: 금액 환율 버튼.
