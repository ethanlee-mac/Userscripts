# PLAN v0.1.58 — global-context-menu: OpenAI 호환 공급자 목록(추가·편집·삭제, 샘플 NVIDIA NIM·oMLX)

## 변경 1줄
고정 `nim` 엔진을 사용자가 공급자를 추가ㆍ편집ㆍ삭제ㆍ선택하는 OpenAI 호환 공급자 목록 엔진(`openai`)으로 바꾸고, 기본 샘플로 NVIDIA NIM과 oMLX를 제공한다.

## 영향 3줄
- 참조 지점: `src/page-menu.user.js` 상수/설정 검증/`oai*` 함수/엔진 idㆍ라벨/설정 UI/캐시 키/실패 안내, `docs/page-menu.md`, `docs/privacy.md`, `docs/troubleshooting.md`, `README.md`ㆍ`README.ko.md`, `docs/CHANGELOG.md`, `_workspace/gctx-test/oai-test.js`ㆍ`autosite-test.js`.
- 정본/규칙: `docs/page-menu.md` 설정값ㆍ번역 엔진 절, `AGENTS.local.md` §8(`0.1.58` ↔ PLAN v0.1.58), `@version`ㆍ`VERSION` `0.1.58`.
- 예외/제약: 저장된 v0.1.57 `bridge.nim*`ㆍv0.1.56 `omlx*`/engine 값은 샘플 공급자(NVIDIA NIMㆍoMLX)로 이전한다. 공급자 주소는 https 또는 루프백 http만 허용, 공급자는 최대 20개, API 키는 `GM` 저장소에만 보관한다.

## 범위
1. `openai` 엔진 + 공급자 목록 설정(`bridge.oaiProviders`, `bridge.oaiActive`): 공급자별 `{ id, name, url, key, model, src }`, 기본 샘플 NVIDIA NIM(`https://integrate.api.nvidia.com/v1`)ㆍoMLX(`http://127.0.0.1:8000/v1`), 정규화(최대 20개, id/name/url/key/model/src), 레거시 마이그레이션.
2. 공급자별 요청(`/models`, `/chat/completions`): 모델 목록을 불러와 고른 모델 하나만 표시ㆍ저장(재로드 전까지 유지), 문단 최대 4개/1,200자 묶음·불일치 시 문단별 재시도, 공급자 이름 기반 오류 문구, 공급자 idㆍ모델ㆍ주소를 포함한 캐시 키.
3. 설정 UI: 공급자 selectㆍ`추가`ㆍ`삭제`ㆍ샘플 버튼(NVIDIA NIMㆍoMLX), 공급자별 이름ㆍAPI 주소ㆍAPI 키ㆍ`모델 불러오기`/모델 선택ㆍ원문 언어ㆍ연결 확인.
4. 메뉴ㆍ상태바 라벨은 활성 공급자 이름, 자동 번역 사이트별 엔진 select는 `openai`, 실패 안내를 공급자 일반 문구로 갱신.
5. 문서(`docs/page-menu.md`, `docs/privacy.md`, `docs/troubleshooting.md`, `README.md`, `README.ko.md`, `docs/CHANGELOG.md`) 갱신, `node --check`, gctx 테스트 PASS.

## 검증
- `node --check src/page-menu.user.js`
- `_workspace/gctx-test/oai-test.js --mock-only` 58/58 PASS
- `autosite-test.js` PASS, `speed-test.js` 13/13, `shared-engines-test.js` 4/4, `loading-test.js` 19/19
- Safari 실기(공급자 추가/샘플ㆍ모델 불러오기/선택ㆍ번역)는 사용자.

## [NEXT]
- Safari 툴바 팝업으로 v0.1.58 반영 → 설정에서 `OpenAI 호환` 선택 → 샘플 NVIDIA NIM/oMLX 또는 `추가` → API 주소ㆍAPI 키 입력 → `모델 불러오기` → 모델 선택 → 저장 → 번역 확인.
