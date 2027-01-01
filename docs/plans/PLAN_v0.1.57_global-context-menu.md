# PLAN v0.1.57 — global-context-menu: oMLX 제거·NVIDIA NIM(OpenAI 호환) 엔진 + 모델 선택

## 변경 1줄
oMLX 로컬 엔진을 OpenAI 호환 NVIDIA NIM 엔진(`nim`)으로 교체하고, 설정에서 `/models` 목록을 불러와 고른 모델 하나만 재로드 전까지 표시·사용한다.

## 영향 3줄
- 참조 지점: `src/page-menu.user.js` 엔진 상수/설정 검증/`nim*` 함수/`translateRaw`/`translateNodes`/설정 엔진 UI/실패 안내, `docs/page-menu.md`, `README.md`·`README.ko.md`, `docs/CHANGELOG.md`, `_workspace/gctx-test/autosite-test.js`·`nim-test.js`.
- 정본/규칙: `docs/page-menu.md` 설정값·번역 엔진 절, `AGENTS.local.md` §8(0.1.57 ↔ PLAN v0.1.57), `@version`·`VERSION` 0.1.57.
- 예외/제약: 저장된 `bridge.engine: 'omlx'`·`omlx*` 값은 이전하지 않는다(엔진 id 변경 → 구글 기본값). API 키는 `GM` 저장소에만 보관, https 또는 루프백 http 주소만 허용.

## 범위
1. oMLX 상수·설정(`omlx*`)·함수·UI·문구 삭제.
2. `nim` 엔진: 기본 주소 `https://integrate.api.nvidia.com/v1`, `/models` 조회, `/chat/completions` 번역(시스템 지시문: 한국어·`[[GCTXN0]]`/`[[GCTXT0]]` 보존·문단 빈 줄 유지), 문단 묶음(최대 4개/1,200자)·불일치 시 문단별 재시도.
3. 설정 UI: NIM API 주소·API 키·`모델 불러오기`→목록 select→선택 시 선택 모델만 표시(재로드 전까지 유지)·원문 언어·연결 확인.
4. 문서·테스트 갱신, `node --check`, gctx 테스트 PASS.

## 검증
- `node --check src/page-menu.user.js`
- `_workspace/gctx-test/nim-test.js` (Mock) PASS, `autosite-test.js` PASS, 기타 gctx 회귀 PASS.
- Safari 실기(NIM 키·모델 선택·번역)는 사용자.

## [NEXT]
- Safari 툴바 팝업으로 v0.1.57 반영 → 설정에서 NIM API 키 저장 → 모델 불러오기 → 모델 선택 → 저장 → 번역 확인.
