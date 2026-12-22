# PLAN v0.4.10 — gadgetmaker-pick: 페이지 내 편집값 유지·푸터 버튼 우측 정렬

## 변경 1줄
패널을 닫았다가 다시 열어도 같은 상품 페이지에서는 편집한 AI 요약·어필·원본 링크를 유지하고, `JSON 복사`·`JSON 저장` 버튼을 푸터 오른쪽에 정렬한다.

## 영향 3줄
- 참조 지점: `src/gadgetmaker-pick.user.js` — `showPanel()` 패널 입력 초기값·이벤트, `closePanel()`, `panelPayload()`, `showPanel` 푸터 HTML, `PANEL_CSS`의 `.gmp-foot`/`.gmp-msg`.
- 규칙·수치 정본: `AGENTS.local.md` §4(단일 파일·`@grant none`), §8(패치 버전 증가), `docs/gadgetmaker-pick.md`(패널·검증).
- 예외 조항: `localStorage`/`sessionStorage` 등 영구 저장소를 쓰지 않는다 — 페이지 문서 메모리만 사용해 다른 페이지로 이동하거나 새로고침하면 자동 초기화. untracked 사용자 스크립트 2개는 수정·커밋 금지.

## 범위
1. **페이지 단위 초안** — 스크립트 스코프에 페이지 초안 `{ key, ai, aff, orig }` 를 둔다. `key` 는 `extract()` 가 만든 canonical `originalUrl`(없으면 origin+pathname). `showPanel()` 에서 현재 상품 key 와 다르면 초안을 비우고, 같으면 사용자가 편집한 값(`null` 이 아닌 값)으로 AI 요약 textarea·어필 링크·원본 링크를 채운다. 빈 문자열로 지운 것도 편집값으로 보존한다.
2. **입력 캡처** — `#gmp-ai`·`#gmp-aff`·`#gmp-orig` 의 `input` 이벤트와 `closePanel()` 직전에 현재 값을 초안에 저장한다. X 버튼·Pick 버튼 토글·복사·저장 모두 같은 패널 상태를 사용한다.
3. **자동 수집** — `자동 수집` 성공 시 textarea 를 갱신하고 초안에도 저장한다. 실패 시 기존 수동 입력과 초안을 유지한다.
4. **푸터 우측 정렬** — 상태 메시지는 왼쪽(flex:1), `JSON 복사`·`JSON 저장` 은 `.gmp-actions` 로 묶어 `margin-left:auto` 로 오른쪽 정렬한다. 좁은 화면에서도 버튼이 우측에 붙는다.
5. `@version` 0.4.10, `docs/gadgetmaker-pick.md`·`docs/CHANGELOG.md` 갱신, PR #56 브랜치에 추가 커밋.

## 검증
- `node --check src/gadgetmaker-pick.user.js` PASS.
- `_workspace/gmp-test/panel-test.js`: 기존 19개 + 페이지 내 유지(수동 요약·어필·원본 입력 → X → Pick 재오픈 시 값·개수 유지, 복사 JSON 반영), 빈 요약 유지(자동 요약을 지우고 재오픈해도 빈 상태), 다른 상품 key 로 이동 시 초기화, 푸터 버튼 우측 정렬 확인.
- Safari 실기(사용자): AI 요약 입력 → X → 다시 Pick 시 입력값 유지 확인 → 다른 상품 페이지로 이동 후 Pick 시 초기화 확인 → 푸터 버튼이 오른쪽 정렬인지 확인.

## 범위 밖
- 페이지 새로고침·다른 페이지 이동 후에도 남는 영구 저장(요청 범위 밖, 메모리 초안만 사용).
- 패널 크기·컬럼 비율 설정 저장.
