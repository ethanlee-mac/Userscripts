# Apple 번역 브리지 — 스크립트 계약서 (8794)

> 상태: **구현·실측 완료** (2026-11-22, T-241·T-242). 이 문서는 **유저스크립트 쪽에 전달하는 계약서**다.
> 구현: `mac/ZenChatBridge/Bridge/AppleTranslateServer.swift` · `AppleTranslateSession.swift` ·
> `AppleTranslateMarkers.swift`. 설계 배경: `docs/plans/PLAN_v0.14_apple_translate_bridge.md`.
> 원본 스펙: `Userscripts/docs/plans/SPEC_apple-translate-bridge.md`
> 소비: `Userscripts` v0.1.40 — `apple` 엔진·`bridge.appleUrl`·`/health` 확인·젠챗 폴백 구현 완료.

## 0. 한 줄 요약

`http://127.0.0.1:8794` 의 **Apple 온디바이스 번역** 서버다. 계약(헤더·JSON·오류)은 기존 ZenChat
페이지 번역(8793)과 같은 모양이고, 폰을 거치지 않는다. **별도 앱이 아니라 `ZenChat Bridge` 안에**
들어 있다 — 사용자는 설정 › 번역 › **Apple 번역 (로컬)** 을 켜기만 하면 된다(기본 꺼짐).

```
Safari 유저스크립트 ── GM.xmlHttpRequest ──▶ 127.0.0.1:8794 (ZenChat Bridge)
                                              └ Translation.framework (이 맥에서 번역)
```

- 네트워크 전송·API 키·요금·요청 제한 없음. 문단 본문은 기기 밖으로 나가지 않는다.
- 폰 연결과 **무관**하다. 폰이 꺼져 있어도 8794 는 동작한다.
- Apple 번역을 켜지 않았으면 포트가 **열리지 않는다**(연결 거부). 스크립트는 8793 으로 폴백한다.

## 1. 켜고 끄기

- 켜기: 메뉴 막대 › **설정** › **번역** › **Apple 번역 (로컬)** → `Safari 번역 엔진으로 사용` 켬.
  설정값 키: `translate.appleEnabled`(기본 `false`). 앱을 다시 켜도 유지된다.
- 상태 행: `언어팩 · en → ko` 옆에 `설치됨 · 실행 중` 이면 준비 완료. `언어팩 필요` 면 **내려받기**
  버튼을 눌러야 한다(시스템 다운로드 동의 — 앱이 몰래 받지 않는다).
- 끄기: 같은 토글을 끄면 8794 가 즉시 닫힌다. 진행 중이던 요청은 원문으로 돌려받는다.

## 2. 보안 가드 (서버가 강제한다 — 스크립트가 맞춰야 한다)

1. **`127.0.0.1` 에만 바인드**한다. 같은 와이파이에서도 닿지 않는다.
2. `Host` 헤더가 `127.0.0.1:8794` 또는 `localhost:8794` 여야 한다(DNS 리바인딩 차단).
   다르면 **403**.
3. `POST /translate` 는 **`X-ZenChat-Bridge: 1` 필수**. 없으면 **403**.
   이 헤더는 인증 비밀이 아니라 **루프백 마커**다 — 일반 페이지의 `fetch` 는 preflight 없이
   커스텀 헤더를 붙일 수 없어서 방문 페이지가 이 서버를 쓰지 못한다.
4. `OPTIONS` 는 **405**, `Access-Control-Allow-*` 를 **일절** 내보내지 않는다.
   따라서 **페이지 컨텍스트의 `fetch` 로는 읽을 수 없다.** `GM.xmlHttpRequest` 를 쓴다.

토큰은 없다. 스크립트에 저장할 비밀도 없다.

## 3. `GET /health`

```http
GET /health HTTP/1.1
Host: 127.0.0.1:8794
```

```json
{
  "ok": true,
  "engine": "apple",
  "phone": false,
  "pair": { "from": "en", "to": "ko", "status": "installed" }
}
```

| 필드 | 의미 |
|---|---|
| `ok` | 기본 레인(`en→ko`) 세션이 준비되어 번역할 수 있음 |
| `engine` | 항상 `"apple"` — 스크립트가 엔진을 확인하는 표식 |
| `phone` | 항상 `false` — 이 경로는 폰을 쓰지 않는다 |
| `pair.from` | 설정 화면이 보는 기본 원문 언어(`en`) |
| `pair.status` | `installed` \| `needsDownload` \| `unsupported` \| `unknown` |

- 세션이 아직 준비 중이어도 HTTP **200** 이고 `ok:false` 다. 스크립트는 상태 코드가 아니라 `ok` 를 본다.
- `/health` 는 `X-ZenChat-Bridge` 없이도 200 이다(비밀이 없다). 붙여도 무방하다.

## 4. `POST /translate`

```http
POST /translate HTTP/1.1
Host: 127.0.0.1:8794
X-ZenChat-Bridge: 1
Content-Type: application/json

{ "texts": ["First paragraph.", "Second paragraph."], "target": "ko" }
```

- `texts` — **비어 있지 않은 문자열 배열**, 최대 **40개**, 문단당 최대 **4,000자**, 본문 최대 **512KB**.
- `target` — 생략 시 `ko`. **`ko` 만** 허용한다(다른 값은 400 `unsupported`).
- `source` — **선택**. 없으면 서버가 `NLLanguageRecognizer`(오프라인)로 **요청마다 감지**한다.
  감지 실패 시 `en` 으로 본다. `en-US` 같은 지역 표기는 `en` 으로 정규화한다.
  중국어는 `zh-Hans`/`zh-Hant` 로 구분한다.

```json
{ "texts": ["첫 문단.", "둘째 문단."], "skipped": [false, false] }
```

규칙(서버가 보장한다):

1. **개수·순서 불변** — `texts.length` 는 요청과 항상 같다.
2. 이미 한국어인 문단은 호출하지 않고 **원문 그대로** + `skipped[i] = true`.
3. 빈 문자열은 빈 문자열 + `skipped[i] = false`.
4. 한 문단이 실패해도 **전체 요청을 실패시키지 않는다** — 그 문단만 원문 + `skipped[i] = true`.
5. 응답은 항상 `application/json; charset=utf-8`.

### 4.1 원문 언어별 레인

세션 하나는 한 쌍만 번역하므로 서버는 **원문 언어별로 숨은 창·세션을 하나씩** 만든다(lane).
처음 보는 언어는 첫 요청에서 레인이 생기며, 그 요청은 세션 준비를 잠깐 기다린다(최대 6초).
같은 원문 언어의 요청은 **직렬**로 처리된다. 다른 언어끼리는 큐를 공유하지 않는다.

- 언어팩이 없으면 그 언어의 요청은 **503 `langpack_required`** 다. 스크립트는 그때 8793 으로 폴백한다.
- `/health` 의 `pair.status` 는 **기본 레인(en)** 의 상태다. 다른 언어는 첫 요청에서 판정된다.

## 5. 오류 표

| 상황 | HTTP | 본문 |
|---|---|---|
| `Host` 불일치 · `X-ZenChat-Bridge` 누락 | 403 | `{"error":"forbidden"}` / `{"error":"marker required"}` |
| JSON 아님 · `texts` 비었음 | 400 | `{"error":"bad json"}` |
| 40개 초과 · 4,000자 초과 · 본문 512KB 초과 | **413** | `{"error":"too large"}` |
| `target` 이 `ko` 가 아님 | 400 | `{"error":"unsupported pair","code":"unsupported"}` |
| 그 언어쌍 언어팩 미설치 | **503** | `{"error":"langpack required","code":"langpack_required"}` |
| 세션 미준비(시작 중) | 503 | `{"error":"not ready"}` |
| 90초 초과 | **504** | `{"error":"timeout"}` |
| 내부 오류 | 500 | `{"error":"internal"}` |
| `OPTIONS` | 405 | — |
| 그 밖의 경로 | 404 | — |

## 6. 마커 보존 (`[[GCTXN0]]` · `[[GCTXT0]]`)

스크립트가 보내는 자리표시자는 **개수·번호·철자가 보존되어야** 한다. 서버가 한 겹 더 보호한다.

```
전송 전:  [[GCTXT0]]  →  U+E000 T0 U+E001   (사용자 영역 사설 문자)
응답 후:  U+E000 T0 U+E001  →  [[GCTXT0]]
```

- 대상 표기: `[[GCTXN<숫자>]]`, `[[GCTXT<숫자>]]`, `[[GCTX<숫자>]]`.
- 응답을 복원한 뒤 **본문(식별자)을 대조**해 손실을 센다.
- 손실이 있으면 그 문단만 **단독 `translate` 로 1회 재시도**한다.
- 재시도도 손실이면 그 문단은 **원문 유지 + `skipped[i]=true`**, 응답 헤더에 **`X-Marker-Loss: n`**.
- 실측: 단일 호출은 안정적, **배치에서 `[[GCTX0]]` → `[[GCTX]]` 로 숫자가 사라진 사례가 6회 중 1회**
  있었다. 그래서 "항상 보존"을 전제로 만들지 않는다.

스크립트가 할 일: `X-Marker-Loss` 가 있으면 해당 문단을 기존 폴백(노드 단위 재번역)으로 넘긴다.

## 7. 지연 실측 (이 맥: macOS 27.2.1, Apple Silicon)

| 작업 | 실측 |
|---|---|
| 단문 1개(워밍 후) | **0.79~0.87초** |
| 배치 3문단 | 4.8~5.2초 (문단당 ~1.6초) |
| 배치 12문단(마커 포함) | **18.1초** |
| 배치 40문단 | **55.7초** (문단당 1.39초) |
| 동시 호출 5개 / 10개 | 5.57 / 10.87초 → **직렬화** |
| 이미 한국어인 문단 | 0.51초(호출 생략 시 0) |
| 긴 문단 1,944자 | 10.39초 |

**스펙의 "수십 ms · 40문단 2초"는 성립하지 않는다.** Apple 번역의 가치는 속도가 아니라
**네트워크·키·요금 없이 기기 안에서 끝난다**는 것이다.

### 7.1 스크립트 권장 사용법

- **짧은 글(≤10문단)**: Apple 우선. 문단 번역 버튼·선택 번역에 알맞다.
- **페이지 전체(수십 문단)**: **ZenChat(8793) 우선**. 40문단을 55초 기다리게 하지 않는다.
  Apple 을 강제로 쓸 거면 문단 수·진행률을 보여 주고, 한 번에 **한 요청만** 보낸다.
- 같은 원문 언어로 **동시 요청을 보내지 않는다.** 서버가 큐에 넣지만, 90초 타임아웃은
  **요청 접수 시점**부터 세므로 앞 요청 뒤에 오래 대기하면 504 가 될 수 있다.
- `/health` 폴링은 30초 이상 간격으로. 매 문단마다 부르지 않는다.
- `503 langpack_required` 는 **재시도 루프 금지** — 사용자가 설정에서 언어팩을 받아야 한다.
  그동안은 8793 으로 폴백한다.
- 연결 거부(포트 닫힘)는 "Apple 번역 꺼짐"이다. 오류 배너 대신 조용히 8793 으로 폴백한다.

## 8. 엔진 선택 예시 (유저스크립트)

```js
const APPLE = 'http://127.0.0.1:8794';
const ZENCHAT = 'http://127.0.0.1:8793';

async function translate(texts, engine) {
  const base = engine === 'apple' ? APPLE : ZENCHAT;
  const res = await GM.xmlHttpRequest({
    method: 'POST',
    url: base + '/translate',
    headers: { 'Content-Type': 'application/json', 'X-ZenChat-Bridge': '1' },
    data: JSON.stringify({ texts, target: 'ko' }),
    timeout: engine === 'apple' ? 90000 : 90000,
  });
  if (res.status === 200) return JSON.parse(res.responseText);
  if (engine === 'apple' && (res.status === 503 || res.status === 0)) {
    return translate(texts, 'zenchat');   // 언어팩 없음·꺼짐 → 폰 경로
  }
  throw new Error('translate ' + res.status);
}
```

- `GM.xmlHttpRequest` 는 CORS 를 요구하지 않는다. `fetch` 로 바꾸지 말 것(4번 가드).
- 응답 헤더 `X-Marker-Loss` 를 읽으려면 `res.responseHeaders` 에서 찾는다.

## 9. 검증 체크리스트

```bash
# 1) 켜져 있는지
curl -s http://127.0.0.1:8794/health

# 2) 단문
curl -s http://127.0.0.1:8794/translate \
  -H 'X-ZenChat-Bridge: 1' -H 'Content-Type: application/json' \
  -d '{"texts":["Hello, world."],"target":"ko"}'

# 3) 가드
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8794/translate \
  -H 'Content-Type: application/json' -d '{"texts":["hi"]}'        # 403
curl -s -o /dev/null -w '%{http_code}\n' -X OPTIONS \
  http://127.0.0.1:8794/translate -H 'X-ZenChat-Bridge: 1'          # 405
curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:8794/health \
  -H 'Host: evil.example'                                           # 403
```

마커 보존(스펙 §5 의 3문장):

```
1. The [[GCTXN0]]local runtime[[GCTXN1]] keeps every message private.
2. Turn on [[GCTXT0]] and every message sits in the log file.
3. The model [[GCTXT1]] does not read files; it lists the directory.
```

- 세 문장을 한 번에 보내고, 응답에서 `[[GCTXN0]]`·`[[GCTXN1]]`·`[[GCTXT0]]`·`[[GCTXT1]]` 이
  **철자 그대로** 남아 있는지 확인한다.
- 하나라도 없으면 `X-Marker-Loss` 가 붙는다.

## 10. 하지 않는 것 (경계)

- 8794 는 **번역만** 한다. 폰 연결·문자·통화와 무관하고, 폰 토큰을 쓰지 않는다.
- 본문·번역문을 로그·DB 에 남기지 않는다. 남기는 것은 건수·글자 수·소요·상태뿐이다.
- 앱스토어 배포 없음. 이 앱은 개인용이며 `ZenChat Bridge` 로컬 빌드로만 설치한다.
- Apple 번역은 macOS **15 이상**에서만 켤 수 있다(그 미만에서는 설정에 그룹이 보이지 않는다).
