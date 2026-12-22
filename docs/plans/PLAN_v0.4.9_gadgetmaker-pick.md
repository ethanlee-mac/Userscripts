# PLAN v0.4.9 — gadgetmaker-pick: 패널 2컬럼·AI 요약 수동 편집·JSON 파일 저장

## 변경 1줄
Pick 패널을 넓은 2컬럼 + 고정 푸터로 재구성하고, `aiSummary` 를 자동 수집·수동 편집하는 텍스트 영역과 `상품이름.json` 다운로드 버튼을 추가한다.

## 영향 3줄
- 참조 지점: `src/gadgetmaker-pick.user.js` — `collectAiSummary()` L200–233, `extract()` 알리 분기 L836–837, `showPanel()` L933–1009, `copyPayload()` L912–932, `CSS_PANEL` L898–900.
- 규칙·수치 정본: `AGENTS.local.md` §4(단일 파일·빌드 없음·`@grant none`), §8(패치 버전 증가), `docs/gadgetmaker-pick.md`(Pick JSON 규격·검증).
- 예외 조항: `@grant none` 유지, 기존 계약 v2 필드만 사용(추가 필드 없음), 사용자 소유 untracked 스크립트 2개는 수정·커밋 금지.

## 범위
1. **패널 레이아웃** — `width:920px`(화면 폭에 맞춰 축소), `max-height:90vh`. 헤더·본문·푸터를 세로 flex 로 두고 본문만 2컬럼 그리드로 스크롤한다. 왼쪽은 상품 미리보기(제목·브랜드·가격·이미지·특징·영상·스펙 요약), 오른쪽은 편집 영역(AI 요약·어필 링크·원본 링크·오류). 820px 이하에서는 1컬럼으로 전환한다.
2. **고정 푸터** — `JSON 복사`·`JSON 저장` 버튼과 상태 메시지를 본문 스크롤 밖 하단에 고정한다. 내용이 길어도 스크롤 없이 항상 누를 수 있다.
3. **AI 요약 자동/수동** — 오른쪽에 `AI 요약 (자동/수동)` 텍스트 영역을 항상 표시한다. 자동 수집된 `aiSummary` 는 줄바꿈으로 채우고, 없으면 직접 입력한다. `자동 수집` 버튼은 `collectAiSummary()` 를 다시 실행해 결과를 채우며, 실패하면 직접 입력 안내를 띄운다. 한 줄 = 항목 1개, 항목당 300자·최대 20개, 중복 제거. 비우면 JSON 에서 `aiSummary` 키를 제거한다.
4. **JSON 파일 저장** — `JSON 저장` 클릭 시 현재 패널 입력값(어필·원본·AI 요약)을 반영한 JSON 을 2-space pretty print 로 만들어 `{상품이름}.json` 으로 다운로드한다. 파일명은 경로 구분자·예약 문자·제어 문자를 제거하고 60자로 제한하며, 제목이 없으면 `pick.json` 을 쓴다. `Blob` + `<a download>` 를 우선 사용하고 실패 시 data URL 로 폴백한다.
5. **입력 반영 통일** — 복사·저장 모두 `panelPayload()` 로 어필 링크·원본 링크(`url` 도 함께 갱신)·AI 요약을 payload 에 반영한다.
6. `@version` 0.4.9, `docs/gadgetmaker-pick.md`·`docs/CHANGELOG.md` 갱신.

## 설계 메모
- **2컬럼 + 각 컬럼 스크롤** — 패널 전체를 스크롤하면 AI 요약·링크 입력이 위로 사라진다. 왼쪽 미리보기와 오른쪽 편집을 각각 스크롤해 편집 필드를 계속 볼 수 있게 한다. 푸터는 flex 밖에 두어 고정한다.
- **AI 요약은 항상 편집 가능** — 자동 수집이 성공한 상품도 문장을 다듬을 수 있어야 하므로 읽기 전용 박스 대신 textarea 를 쓴다. `aiSummary` 가 없는 상품은 빈 textarea 에 직접 입력하면 JSON 에 키가 생긴다.
- **자동 수집은 재시도 버튼** — 추출 시점에 카드가 늦게 렌더됐거나 접힌 항목이 있으면 `자동 수집` 으로 다시 읽는다. 수집 결과가 없으면 기존 수동 입력을 지우지 않는다.
- **파일명 안전화** — `/`, `\`, `:`, `*`, `?`, `"`, `<`, `>`, `|`, 제어 문자를 공백으로 바꾸고 앞뒤 점·공백을 제거한다. 한글 파일명은 그대로 유지한다.
- **다운로드 포맷** — 복사는 기존처럼 compact JSON, 파일은 편집기에서 읽기 쉽도록 2-space indent. 앱은 둘 다 파싱한다.
- **CSP 대응** — AliExpress 실페이지에서 `<style>` 주입이 막혀 패널 스타일이 풀리는 것을 확인했다. `CSSStyleSheet.replaceSync` + `document.adoptedStyleSheets` 를 우선 사용하고, 미지원·실패 시 `<style>` 로 폴백한다.
- **기존 동작 보존** — 추출 로직·`aiSummary` 자동 수집·이미지/특징 상한·3마켓 동작은 바꾸지 않는다.

## 검증
- `node --check src/gadgetmaker-pick.user.js` PASS.
- Playwright WebKit 목업 테스트(`_workspace/gmp-test/panel-test.js`): 19/19 PASS — 패널 2컬럼·고정 푸터, AI 요약 수동 편집·복사 반영, 빈 요약 시 키 제거, `자동 수집` 실패 유지·지연 카드 재수집, `JSON 저장` 파일명·내용(pretty JSON) 확인.
- Playwright WebKit 실페이지 확인(`_workspace/gmp-test/real-page.js`, `https://ko.aliexpress.com/item/1005013468667670.html`): 패널 920px·2컬럼·높이 810px(90vh), AI 요약 `없음`·빈 textarea, 이미지 9·특징 14, `JSON 복사`/`JSON 저장` 표시, 페이지 오류 0. CSP 로 `<style>` 이 막히는 환경에서 constructable stylesheet 로 레이아웃 적용 확인.
- Safari 실기(사용자): 알리 상품에서 Pick → 넓은 2컬럼·하단 고정 버튼 확인 → AI 요약이 없는 상품에서 직접 입력 → `JSON 저장`으로 `상품이름.json` 다운로드 → JSON 열어 `aiSummary` 확인.

## 범위 밖
- AI 요약을 자동 생성하는 기능(외부 API·LLM 호출). 자동은 페이지에 이미 렌더된 `AI 상품 요약` 카드 수집만 뜻한다.
- 패널 크기·컬럼 비율 사용자 설정 저장.
- JSON 파일을 다시 불러와 편집하는 기능.
