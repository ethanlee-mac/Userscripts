# PLAN v0.1.37 — global-context-menu 파파고 번역 엔진

## 목표
- 네이버 파파고 번역을 네 번째 엔진으로 추가한다.
- 키·설치 없이 동작하고, 기존 문단 단위 번역·토큰 보호를 그대로 적용한다.

## 배경
- 사용자 요청: "네이버 웨일의 웹 번역 파파고 이거 추가 할 수 있나 확인해봐" (`/Applications/Whale.app`).
- Whale 5.39.412.57 바이너리 확인 결과:
  - 웹 번역 경로 `https://apis.naver.com/whale-papago/papago_public/n2mt/translate/bulk`
  - `x-hmac-msgpad`, `x-hmac-md` 헤더 필요 — HMAC 서명은 네이티브 `whale/crypto/wbc` 에서 만든다.
  - 직접 호출 시 `403 Malformed msgpad (HMAC msgpad 항목이 잘못 되었습니다.)`.
  - → Whale 전용 경로는 서명 키 없이 쓸 수 없어 사용하지 않는다.
- 대안: `papago.naver.com` 이 자기 웹 번역 페이지에서 쓰는 공개 경로
  `POST https://papago.naver.com/api/text/translation` (폼 인코딩). 실측 결과:
  - `source=auto&target=ko&text=…` → `translatedText`, `srcLangType` 반환, 인증 없음
  - `--enable-logging` 같은 플래그를 번역하지 않음
  - 문단을 빈 줄로 이어 보내면 문단 경계를 유지해 돌려줌
  - CORS 헤더 없음 → `GM.xmlHttpRequest` 필요 (이미 `@grant` 되어 있음)
  - 8연속 요청도 200, 한국어 입력은 `srcLangType=ko` 로 원문 유지

## 범위
1. 엔진 추가
   - `cfgEngine` 화이트리스트에 `papago`, `ENGINE_LABELS` 에 `파파고`, 설정 select 에 `파파고 (네이버)`.
   - `BATCH_LIMITS.papago = { nodes: 40, chars: 4000 }`.
   - `papagoOne(texts)`: 문단 텍스트를 `\n\n` 로 이어 한 요청, 응답을 `/\n{2,}/` 로 분해.
     - 조각 수가 맞지 않으면 문단별 순차 재요청(안전망).
     - `srcLangType === 'ko'` 면 `skipped` 집계 후 원문 유지.
     - 429/HTTP 오류 문구 처리.
2. 자리표시자 관대화
   - 파파고가 긴 문단에서 `[[GCTXN1]]` → `[[GCTXN1은`, `[[GCTXN2]]` → `GCTXN2` 처럼 대괄호를 지우는 것을 실측.
   - `TR_NODE_RE`/`TR_TOKEN_RE` 를 `\[{0,2}…\]{0,2}` 로 바꿔 괄호 유무와 무관하게 같은 표식으로 인식.
3. 빈 조각 허용
   - 한국어는 관사를 없애 `The ` → `` 처럼 한 조각이 정상적으로 빈다.
   - `trApplyUnit` 은 조각이 비어도 실패로 보지 않고, 전체가 비었거나 단일 노드가 빈 경우에만 폴백.
4. 설정 안내에 "네이버 파파고 웹 번역으로 문단 전송" 명시.
5. 버전 `0.1.37`, 문서·README·PLAN 갱신.

## 비범위
- Whale 전용 `whale-papago` 경로(HMAC 서명 필요) 사용.
- 파파고 유료 API(NCP) 키 입력 UI.
- 언어 자동 감지 결과를 UI에 표시(내부적으로 `ko` 판정만 사용).

## 검증
- `node --check` PASS.
- `_workspace/gctx-test/papago-check.js` 12/12 (WebKit + 로컬 프록시 → 실제 파파고 API):
  - 메뉴 `(파파고)` 표시, 번역문 한국어 치환, 문단 2개가 **1요청**으로 왕복
  - 요청 본문이 빈 줄로 문단을 연결, `--enable-logging` 원문 유지, `<code>` 미전송
  - 링크 텍스트가 제자리에서 번역되고 `href` 유지
  - 설정 select 에 파파고 옵션·선택 상태·전송 안내
- 회귀: 하네스 45/45, 번역 단위 17/17, 읽기 모드 15/15, 다크·리더 번역, 구글·엣지, 상태바 10/10, 메뉴 메타 4엔진.
- 수동(Safari): 영문 기사에서 엔진 `파파고` 선택 → 번역 → 링크 문단·코드 플래그 확인.

## 리스크
- `papago.naver.com` 웹 경로는 비공식이라 예고 없이 바뀌거나 막힐 수 있다. 실패 시 토스트로 알리고 원문은 유지된다.
- 문단을 빈 줄로 이어 보내므로, 파파고가 문단 경계를 합치면 문단별 재요청으로 폴백한다(요청 수 증가).
- 문단이 네이버로 전송된다 — 설정 안내에 명시하고 기본 엔진은 구글을 유지한다.
