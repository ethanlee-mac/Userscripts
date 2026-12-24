# PLAN v0.1.49 — global-context-menu: oMLX 로컬 번역 엔진

## 목표
`global-context-menu` 번역 엔진에 `omlx` 를 추가해, 맥에서 실행 중인 oMLX(OpenAI 호환 서버 `127.0.0.1:8000`)의 번역 전용 모델(PLaMo 3 Translate 2B MLX 4bit)로 영어·일본어·러시아어 웹 페이지를 한국어로 번역한다. 페이지 본문은 맥 밖으로 나가지 않는다.

## 배경
- 기존 엔진은 구글·엣지·파파고(외부 전송) 또는 젠챗·애플(ZenChat Bridge 필요)뿐이다.
- oMLX 에 `plamo-3-translate-2b-MLX-4bit` 가 로드돼 있고, `POST /v1/chat/completions` 에 원문만 보내고 `chat_template_kwargs.target_lang=ko` 로 번역하는 계약을 실측했다(영어·일본어·러시아어 → 한국어, 마커 보존, 8병렬 6.8초).
- 번역 파이프라인(문단 단위 `[[GCTXN0]]` 병합, 토큰 마스킹 `[[GCTXT0]]`, 용어집, 캐시, 원문 대조)은 엔진과 무관하게 재사용할 수 있다.

## 범위
1. **상수** — `OMLX_DEFAULT='http://127.0.0.1:8000'`, `OMLX_MODEL_DEFAULT='plamo-3-translate-2b-MLX-4bit'`, `OMLX_MAX_TOKENS=4096`, `OMLX_PARALLEL=4`. `BATCH_LIMITS.omlx={nodes:4,chars:1200}`, `TR_PARALLEL.omlx=2`(최대 8개 동시 요청).
2. **설정** — `bridge.omlxUrl`·`bridge.omlxModel`·`bridge.omlxKey`·`bridge.omlxSrc`(`auto|en|ja|ru`, 기본 `auto`). 주소는 기존 `cfgBridgeUrl` 로 루프백 http 만 허용. 모델 ID·키는 제어문자 제거·문자 제한, `cfgEngine` 에 `omlx` 추가.
3. **요청 (`omlxRequest`)** — `GM.xmlHttpRequest`(로컬 서버는 CORS 헤더 없음). `Authorization: Bearer <key>`(키가 있을 때), `Content-Type: application/json`. `GET /v1/models`(설정 연결 확인, 5초), `POST /v1/chat/completions`(120초).
4. **번역 (`omlxChatOne`/`omlxOne`)** — 본문은 `messages:[{role:'user',content:원문}]` 하나만. `model`, `temperature:0`, `max_tokens:4096`, `chat_template_kwargs:{target_lang:'ko'}` + (`omlxSrc !== 'auto'` 이면 `source_lang`). 응답 `choices[0].message.content` 를 trim 해 반환, 빈 응답은 원문 유지. 배치 안에서 `OMLX_PARALLEL` 개씩 병렬 처리하되 취소(`cancelled`) 시 원문을 가짜 번역으로 돌려 캐시를 오염시키지 않고 거부한다.
5. **오류 문구 (`omlxError`)** — 401/403 API 키 안내(서버 메시지 병기), 404 모델 이름 안내, 429 요청 몰림, 그 외 서버 메시지 또는 HTTP 상태. 네트워크 오류·타임아웃은 로컬 서버/모델 로드 안내. 실패 토스트에 `설정에서 oMLX 주소·API 키·모델을 확인하세요` 힌트.
6. **설정 UI** — 엔진 select 에 `oMLX (로컬 PLaMo)` 추가. oMLX 선택 시 `oMLX 주소`·`oMLX 모델`·`oMLX API 키`(password)·`원문 언어`(자동 감지/영어/일본어/러시아어)·`연결 확인`(`/v1/models` 로 모델 ID 확인)·`속도` 안내 행. 변경은 기존처럼 초안(`draft`)에 반영되고 `저장` 시 적용.
7. `@version`·`VERSION` 0.1.49, `docs/global-context-menu.md`·`docs/CHANGELOG.md`·PLAN 갱신. 기본 엔진은 기존 `google` 유지.

## 설계 메모
- **지시문 금지** — PLaMo 3 Translate 는 번역 전용 모델이라 system/지시문 없이 원문만 보내야 한다. 목표 언어는 `chat_template_kwargs.target_lang` 으로 지정한다.
- **문단당 요청 1회** — 기존 엔진처럼 배열을 한 요청에 보낼 수 없어 `omlxOne` 이 문단별 요청을 워커 풀(`OMLX_PARALLEL=4`)로 보낸다. 그룹 워커 2개와 곱해 최대 8개 동시 요청(실측 8병렬 6.8초/1,169토큰).
- **배치 4노드/1,200자** — 진행 표시가 2~3초마다 갱신되고 첫 결과가 빨리 보이게 작게 잡는다. 캐시·용어집·토큰 보호·자리표시자 복원·노드 폴백은 기존 파이프라인 그대로 적용된다.
- **취소 안전** — `cancelled` 면 미시작 문단을 원문으로 돌려 반환하지 않고 거부한다(원문이 번역 캐시에 저장되는 것을 막는다).
- **키 저장** — API 키는 `GM` 전역 설정(`gctx.cfg.v1`)에 저장되며 콘솔에 남기지 않는다. 요청은 루프백 주소로만 나간다.
- **기본값** — 새 엔진은 선택지로 추가하고 기본은 `google` 유지. 사용자가 설정에서 `oMLX (로컬 PLaMo)` 를 고르고 API 키를 넣어야 활성화된다.

## 검증
- `node --check src/global-context-menu.user.js` PASS.
- `_workspace/gctx-test/omlx-test.js` (Playwright WebKit, GM 스텁 + 선택적 실서버): **35/35 PASS**
  - 설정 정규화: 외부 `omlxUrl` → 기본 루프백, 잘못된 모델 ID → 기본 모델, 키 줄바꿈 제거, `omlxSrc` 보정, 메뉴 `data-gctx-meta="(oMLX)"`, oMLX 설정 행·연결 확인(`준비됨 · 모델`), 저장 시 `omlx*` 키 기록.
  - 요청 계약(Mock): URL·POST·Bearer 헤더, `model`·`temperature:0`·`max_tokens`, 단일 user 메시지(지시문 없음), `target_lang:'ko'`·auto 는 `source_lang` 생략, `omlxSrc:'ja'` 는 `source_lang:'ja'`.
  - 번역 품질: 자리표시자 복원·`--enable-logging` 토큰·링크 구조 유지, 상대시간 `7시간 전`, 원문 복원, 캐시 히트 시 추가 요청 0, GM 캐시 저장.
  - 동시성: 12문단 12요청, 최대 동시 8 이하·3 이상.
  - 오류: 401 API 키 안내+설정 힌트, 네트워크 오류, 404 모델 없음, 연결 확인 401 문구.
  - **실서버**: oMLX PLaMo 로 영어·일본어·러시아어 문단 → 한국어 번역, 마커 분할 폴백 0.
- `_workspace/gctx-test/autosite-test.js`: PASS 유지(기존 엔진·설정 UI 회귀 없음).
- Safari 실기(사용자): 툴바 팝업 1회 갱신 → 우클릭 → `설정` → `번역 엔진`에서 `oMLX (로컬 PLaMo)` 선택 → `oMLX API 키`에 `~/.omlx/settings.json` 의 `auth.api_key` 붙여넣기 → `연결 확인`(`준비됨 · plamo-3-translate-2b-MLX-4bit`) → `저장` → 영어·일본어·러시아어 페이지에서 우클릭 번역·`원문 복원` 확인.

## 범위 밖
- Hy-MT3 7B 등 다른 모델의 별도 설정 UI(모델 ID 칸에 직접 입력하는 것으로 대응).
- 스트리밍 응답·문단별 실시간 교체(기존처럼 배치 완료 단위로 적용).
- 대화형 지시문 번역·요약 등 번역 외 작업.
