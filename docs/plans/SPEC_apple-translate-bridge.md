# SPEC — AppleTranslateBridge (로컬 Apple 번역 브리지)

> 상태: **구현 완료** (2026-11-22) — ZenChat Bridge 8794 로 동작하고, 스크립트는 v0.1.40에서 연결했다.
> 구현 계약서(정본): `docs/plans/APPLE_TRANSLATE_BRIDGE_CONTRACT.md`
> 작성: 2026-11-22 · 이 문서 하나로 개발을 시작할 수 있게 자기완결로 작성했다.
> 소비자: `Userscripts` 저장소의 `src/global-context-menu.user.js` (v0.1.40에서 연결 완료)

---

## 0. 한 줄 요약

**Safari 번역과 같은 Apple 온디바이스 번역 모델을 `localhost:8794` HTTP로 노출하는 macOS 메뉴바 앱**을 만든다. 네트워크 전송·API 키·요금·요청 제한이 없고, ZenChat Bridge(휴대폰 왕복)보다 빠르다.

---

## 1. 왜 필요한가 (근거)

같은 원문 12문장을 4개 엔진으로 비교한 실측 결과다.

| 순위 | 엔진 | 점수 | 문제 |
|---|---|---|---|
| 1 | **Apple** | 6.5 | 뜻 반전 0, 제품명 유지. 비문 1건 |
| 2 | Chrome(구글) | 6.2 | 조용한 누락 2건 |
| 3 | MS Edge | 5.0 | 문장 깨짐 2건 + `부탁 부탁` 반복 |
| 4 | 파파고 | 3.0 | 뜻 반전 2건 (실격) |

그런데 1위 Apple은 **Safari 내장 기능이라 스크립트에서 호출할 수 없다.** ZenChat은 품질이 가장 좋지만 **휴대폰 왕복이라 느리다.** 이 둘의 장점만 취하는 것이 이 프로젝트의 목적이다.

```
Apple 번역 품질  +  로컬 지연(수십 ms)  +  네트워크 전송 없음
```

---

## 2. 범위

### 하는 것
1. `127.0.0.1:8794` 에서만 수신하는 HTTP 서버
2. `GET /health` — 앱·언어팩 상태
3. `POST /translate` — 문단 배열 → 번역 배열 (ZenChat Bridge와 **동일한 계약**)
4. 언어팩 설치 상태 확인 및 사용자 주도 다운로드
5. 메뉴바 상주 앱 (`LSUIElement`), 로그 파일

### 하지 않는 것
- 앱스토어 배포 (**금지** — 이 저장소 공통 규칙). 로컬 빌드·직접 실행만.
- 외부 네트워크 전송, 텔레메트리, 계정, API 키
- 자동 업데이트, 코드 서명·공증 (로컬 실행이므로 불필요)
- 번역 품질 후처리(문장 재작성 등) — 원문 구조 보존이 우선

---

## 3. 아키텍처

```
Safari (userscript)
  │  GM.xmlHttpRequest  (CORS 불필요)
  ▼
127.0.0.1:8794  ── AppleTranslateBridge.app
                     │
                     ├─ HTTPServer      (Network.framework NWListener)
                     ├─ TranslateQueue  (actor · 직렬 처리)
                     ├─ SessionOwner    (SwiftUI .translationTask 클로저가 소유)
                     └─ MenuBarExtra    (상태·언어팩·종료)
                            │
                            ▼
                     Translation.framework  (온디바이스)
```

### 3.1 반드시 지켜야 할 구조적 제약

`TranslationSession`은 **직접 생성할 수 없다.** SwiftUI의 `.translationTask(configuration) { session in ... }` 클로저 안에서만 얻을 수 있고, **클로저가 반환되면 세션이 죽는다.**

따라서:

- 앱은 화면에 보이지 않는 1×1 `NSWindow` + `NSHostingView`를 유지한다.
- 그 안의 뷰에 `.translationTask`를 붙이고, **클로저는 앱 수명 동안 반환하지 않는다.**
- 클로저가 `AsyncStream`에서 요청을 꺼내 처리하는 루프를 돈다. (세션을 다른 actor로 넘기지 않는다 — `Sendable`이 아니다.)

```swift
// 뼈대 — 실제 시그니처는 Xcode 27 SDK에서 확인할 것
struct TranslateHost: View {
    let queue: TranslateQueue
    @State private var config = TranslationSession.Configuration(
        source: Locale.Language(identifier: "en"),
        target: Locale.Language(identifier: "ko")
    )

    var body: some View {
        Color.clear.frame(width: 1, height: 1)
            .translationTask(config) { session in
                await queue.run(session: session)   // 여기서 반환하면 세션 종료
            }
    }
}
```

`queue.run`은 `for await job in stream { ... }` 형태로 앱이 종료될 때까지 돌아야 한다.

### 3.2 처리 규칙
- **직렬 처리.** 세션 동시 호출 금지. HTTP 요청은 큐에 넣고 `CheckedContinuation`으로 응답한다.
- 요청 하나에 최대 40개 문단. 초과 시 `413`.
- 문단 하나 최대 4,000자. 초과 시 `413`.
- 전체 타임아웃 90초(스크립트 쪽 상한). 목표는 40문단 2초 이내.

---

## 4. 와이어 프로토콜 (계약 — 바꾸지 말 것)

기존 ZenChat Bridge와 **동일한 모양**으로 만들어야 스크립트 수정이 최소가 된다.

- 베이스: `http://127.0.0.1:8794`
- 헤더: `X-ZenChat-Bridge: 1` (스크립트가 이미 보낸다. 인증 비밀이 아니라 **루프백 마커**로 취급)
- 바인딩: **`127.0.0.1`만.** `0.0.0.0` 금지 (같은 와이파이에 본문 노출)

### 4.1 `GET /health`

```http
GET /health HTTP/1.1
X-ZenChat-Bridge: 1
```

```json
{
  "ok": true,
  "engine": "apple",
  "phone": false,
  "pair": { "from": "en", "to": "ko", "status": "installed" }
}
```

- `ok` — 서버가 살아 있고 세션이 준비됨
- `status` — `installed` | `needsDownload` | `unsupported`
- 세션 미준비 시 `ok:false`, HTTP 200 유지 (스크립트가 상태를 읽는다)

### 4.2 `POST /translate`

```http
POST /translate HTTP/1.1
X-ZenChat-Bridge: 1
Content-Type: application/json

{ "texts": ["First paragraph.", "Second paragraph."], "target": "ko", "source": "en" }
```

- `source`는 선택. 없으면 **`NLLanguageRecognizer`(NaturalLanguage, 오프라인)로 감지**한다.
- `target` 기본 `ko`.

```json
{ "texts": ["첫 문단.", "둘째 문단."], "skipped": [false, false] }
```

규칙:
1. **개수와 순서를 절대 바꾸지 않는다.** `texts.length`는 요청과 같아야 한다.
2. 이미 목표 언어인 문단은 **원문 그대로** 돌려주고 `skipped[i] = true`.
3. 빈 문자열은 빈 문자열로 돌려준다(`skipped[i] = false`).
4. 실패한 문단은 **원문 유지** + `skipped[i] = true`. 전체 요청을 실패시키지 않는다.
5. 응답은 항상 `application/json; charset=utf-8`.

### 4.3 오류

| 상황 | HTTP | 본문 |
|---|---|---|
| 헤더 없음 | 403 | `{"error":"marker required"}` |
| JSON 아님 | 400 | `{"error":"bad json"}` |
| 40개 초과 / 4,000자 초과 | 413 | `{"error":"too large"}` |
| 언어팩 미설치 | 503 | `{"error":"langpack required","code":"langpack_required"}` |
| 지원하지 않는 언어쌍 | 400 | `{"error":"unsupported pair","code":"unsupported"}` |
| 내부 오류 | 500 | `{"error":"internal"}` |

---

## 5. 자리표시자 보존 (가장 중요)

스크립트는 문단을 이렇게 보낸다.

```
The [[GCTXN0]]local runtime[[GCTXN1]] keeps every message private, and [[GCTXT0]] stays off.
```

- `[[GCTXNn]]` — 인라인 요소(링크·강조) 경계. 번역문을 원래 위치로 되돌리는 좌표다.
- `[[GCTXTn]]` — 번역하면 안 되는 토큰(플래그·URL·제품명·따옴표 명령). 원문으로 복원된다.

**요구사항: 이 표식은 위치가 바뀌어도 되지만, 개수·번호·철자는 보존되어야 한다.**

엔진이 표식을 망가뜨리면 스크립트가 그 문단만 노드 단위로 재번역한다(느려지고 품질 저하). 따라서 브리지에서 **한 겹 더 보호**한다.

```
전송 전:  [[GCTXT0]]  →  \uE000T0\uE001   (사용자 영역 사설 문자)
응답 후:  \uE000T0\uE001  →  [[GCTXT0]]
```

- 마커는 `\uE000` + 식별자 + `\uE001`. 사설 영역(U+E000–U+F8FF)은 일반 번역에서 거의 보존된다.
- 복원 후 남은 `\uE000…\uE001` 조각은 **제거하지 말고 로그만 남긴다**(스크립트가 폴백 판단).
- 마커 손실이 감지되면 응답 헤더에 `X-Marker-Loss: n`을 붙인다(디버깅용).

**검증 필수:** 아래 3문장으로 마커 보존율을 측정해 보고할 것.

```
1. The [[GCTXN0]]local runtime[[GCTXN1]] keeps every message private.
2. Turn on [[GCTXT0]] and every message sits in the log file.
3. The model [[GCTXT1]] does not read files; it lists the directory.
```

---

## 6. 언어팩

```swift
let availability = LanguageAvailability()
let status = await availability.status(
    from: Locale.Language(identifier: "en"),
    to: Locale.Language(identifier: "ko")
)
// .installed | .supported | .unsupported
```

- `.supported` = 지원하지만 **미설치** → `session.prepareTranslation()` 호출 시 시스템 다운로드 시트가 뜬다.
- **다운로드 시트는 앱이 전면에 있어야 보인다.** HTTP 요청 처리 중에 몰래 호출하지 말 것.
- 메뉴바에 **`언어팩 준비`** 항목을 두고, 사용자가 직접 누르게 한다.
- 미설치 상태의 `/translate`는 `503 langpack_required`.
- 한국어↔영어는 지원 대상이다. 그 외 쌍은 `unsupported`로 정직하게 응답.

---

## 7. 프로젝트 구조 (제안)

```
/Users/lee/Documents/Apps/AppleTranslateBridge/
├─ AppleTranslateBridge.xcodeproj
├─ Sources/
│  ├─ App.swift              // @main, LSUIElement, MenuBarExtra
│  ├─ TranslateHost.swift    // 숨은 NSWindow + NSHostingView + .translationTask
│  ├─ TranslateQueue.swift   // actor, AsyncStream, 직렬 처리
│  ├─ HTTPServer.swift       // NWListener, 라우팅, JSON
│  ├─ MarkerShield.swift     // \uE000…\uE001 마스킹/복원
│  ├─ LangDetect.swift       // NLLanguageRecognizer
│  └─ Log.swift              // ~/Library/Logs/AppleTranslateBridge.log
├─ Resources/Info.plist      // LSUIElement = true
├─ docs/README.md
└─ scripts/smoke.sh          // curl 스모크 테스트
```

- 최소 타깃: **macOS 15.0** (개발기 27.2 확인됨)
- Swift 6, SwiftUI + AppKit 혼용
- 외부 패키지 **금지** (Network·NaturalLanguage·Translation 모두 시스템 프레임워크)
- 라이선스 MIT, 한국어 문서

---

## 8. 마일스톤

| 단계 | 내용 | 완료 기준 | 예상 |
|---|---|---|---|
| **M0** | Xcode 스파이크 | SwiftUI 뷰 1개 + `.translationTask`로 "Hello" → "안녕하세요" 성공 | 30분 |
| **M1** | HTTP 서버 + `/health` | `curl`로 `ok:true` 확인 | 1시간 |
| **M2** | `/translate` 단문 | 1문단 번역 성공 | 1시간 |
| **M3** | 배치 + 마커 보호 | 40문단 1요청, 마커 보존율 100% | 2시간 |
| **M4** | 언어팩 상태·준비 | 미설치 → `503`, 메뉴로 설치 후 성공 | 1시간 |
| **M5** | 메뉴바 UI·로그 | 상태 표시, 종료, 로그 파일 | 1시간 |
| **M6** | 스크립트 연결 | 이 저장소 v0.1.39 (별도 작업) | — |

> **M0에서 실패하면 즉시 중단하고 보고할 것.** `TranslationSession`을 헤드리스로 유지할 수 없으면 이 트랙 전체가 성립하지 않는다. 대안(별도 프로세스 + Accessibility, 단축어 호출)은 그때 재검토한다.

---

## 9. 테스트 계획

```bash
# 1. 헬스
curl -s -H 'X-ZenChat-Bridge: 1' http://127.0.0.1:8794/health | python3 -m json.tool

# 2. 단문
curl -s -H 'X-ZenChat-Bridge: 1' -H 'Content-Type: application/json' \
  -d '{"texts":["If privacy matters, you run local."],"target":"ko"}' \
  http://127.0.0.1:8794/translate

# 3. 배치 + 마커
curl -s -H 'X-ZenChat-Bridge: 1' -H 'Content-Type: application/json' \
  -d '{"texts":["The [[GCTXN0]]local runtime[[GCTXN1]] keeps every message private.","Turn on [[GCTXT0]] and every message sits in the log file."],"target":"ko"}' \
  http://127.0.0.1:8794/translate

# 4. 이미 한국어
curl -s -H 'X-ZenChat-Bridge: 1' -H 'Content-Type: application/json' \
  -d '{"texts":["이미 한국어입니다."],"target":"ko"}' \
  http://127.0.0.1:8794/translate

# 5. 헤더 없음 → 403
curl -s -o /dev/null -w '%{http_code}\n' -d '{"texts":["x"]}' \
  -H 'Content-Type: application/json' http://127.0.0.1:8794/translate

# 6. 외부 인터페이스에 열려 있으면 안 됨 (연결 실패가 정상)
curl -s -m 2 --interface en0 http://127.0.0.1:8794/health || echo 'OK: not exposed'
```

추가 확인:
- 40문단 배치에서 **순서·개수 일치**
- 4,001자 → 413
- 빈 문자열 → 빈 문자열
- 동시 요청 2건 → 직렬 처리, 둘 다 정상 응답
- 앱 재시작 후 언어팩 재다운로드가 발생하지 않음

---

## 10. 수용 기준

1. `GET /health`가 `ok:true`, `pair.status:"installed"` 반환
2. `POST /translate`가 요청과 **같은 개수·순서**로 응답
3. 마커 3문장 테스트에서 `[[GCTXTn]]`·`[[GCTXNn]]` **보존율 100%**
4. 40문단 배치가 2초 이내
5. 한국어 입력은 원문 유지 + `skipped:true`
6. 언어팩 미설치 시 `503` + 메뉴에서 설치 가능
7. `127.0.0.1` 외 인터페이스에 바인딩되지 않음
8. 외부로 나가는 네트워크 요청 0건 (`nettop` 또는 Little Snitch로 확인)
9. 앱 종료 시 포트가 닫히고 스크립트가 "연결 실패"로 정직하게 안내
10. 로그 파일에 요청 수·소요시간·마커 손실 수가 남음

---

## 11. 품질 기준선 (평가용 코퍼스)

같은 원문을 Apple 번역 앱으로 돌렸을 때의 점수는 **6.5/10**이었다. 브리지 결과가 이보다 눈에 띄게 나쁘면 뭔가 잘못된 것이다(같은 프레임워크·같은 모델이어야 한다).

**평가 문단 1**

```
I realize running AI models costs money, but is it really so tight that I can only type in one prompt and the model rate limits after two actions? The model "read ." I'm not sure what that does completely, but I'd guess it just shows the model the directory structure rather than reading all the files (which still shouldn't reach rate limits)
```

**평가 문단 2**

```
There are plenty of reports about that.

OpenCode was outrageously generous on its free tier. It's now heavily limited, and it seems it will never go back to what it used to be.

It's basically only enough to answer a few quick questions and accomplish very straightforward tasks. A clumsy or big codebase will exhaust the quota before returning any response, as it typically requires many tool calls to find things.

Beam is currently unlimited in the $10 plan, though.
```

**평가 문단 3**

```
I assume there way more to this than just "debug please"

Is this in a previous chat session that is already really big? If so it has to consume that entire chat history to add to context before actually processing the "debug please"

If you have a big session history and are saying "debug please" and it's on a project it has to gather a ton of context which is comusing a lot of your free usage before it even does any outputs.

I doubt it's a fresh session as I assume you would say more in the prompt than just "debug please" as that's a pretty vague request
```

체크포인트:
- `Beam`이 `빔`이 되면 안 됨 → 원문 유지가 이상적
- `"read ."`, `"debug please"`가 문장으로 번역되면 안 됨
- `I doubt it's a fresh session`이 **긍정으로 뒤집히면 안 됨**

---

## 12. 리스크와 미해결 질문

| 리스크 | 대응 |
|---|---|
| `.translationTask` 세션을 헤드리스로 유지 불가 | **M0에서 즉시 판정.** 실패 시 트랙 중단 |
| 언어팩 다운로드 시트가 백그라운드에서 안 뜸 | 메뉴에서 사용자 주도 설치, `503`으로 안내 |
| 세션 재생성 시 진행 중 요청 유실 | 큐에 남은 작업은 원문 반환 + `skipped:true` |
| 마커가 사설 문자로도 손실 | 손실 카운트 로그, 스크립트 폴백에 위임 |
| 앱 번들 없이(CLI)는 동작 안 할 가능성 | `.app` 번들 필수로 간주 |
| Apple 모델이 문단 길이에 약할 수 있음 | 4,000자 상한 유지, 필요 시 문단 단위 유지 |

미해결:
- `translationTask` 클로저를 장시간 유지하는 것이 Apple 정책상 문제가 없는지 (실사용 앱 사례 조사)
- 앱이 백그라운드/비활성일 때 세션이 유효한지
- `prepareTranslation()`을 앱 활성 없이 호출했을 때의 동작

---

## 13. 인계 시 보고 형식

완료 후 아래를 그대로 붙여 보고할 것.

```
[M0] 스파이크: 성공/실패 · 사용한 최소 코드 · SDK 시그니처 메모
[health] curl 출력 원문
[translate] 단문 1건 요청/응답 원문
[markers] 3문장 보존율: n/3 · 손실 상세
[batch] 40문단 소요 시간: n초 · 순서 일치 여부
[langpack] 미설치 상태 응답 코드 · 설치 후 재시도 결과
[security] en0 바인딩 시도 결과 · 외부 요청 0건 확인 방법
[quality] 평가 문단 3개의 실제 번역문
[open] 남은 질문·막힌 지점
```

---

## 14. 이 저장소(스크립트) 쪽 후속 작업 — 완료

아래 5가지는 v0.1.40에서 모두 반영됐다(`docs/plans/PLAN_v0.1.40_global-context-menu.md`). **참고용으로 남긴다.**

1. `cfgEngine` 화이트리스트에 `apple` 추가
2. `CFG_DEFAULT.bridge`에 `appleUrl: 'http://127.0.0.1:8794'`
3. `translateRaw` 분기에 `apple` → `bridgeRequest('POST','/translate',...)` (기존 `bridgeOne` 재사용, 베이스 URL만 다름)
4. 설정 `번역 엔진`에 `Apple (로컬)` 항목 + `/health` 확인 버튼
5. 메뉴 메타 `(Apple)` 표시

즉 브리지는 **ZenChat Bridge와 같은 계약**이면 스크립트 변경이 20줄 이내다.
