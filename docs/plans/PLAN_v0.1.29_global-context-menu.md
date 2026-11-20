# PLAN v0.1.29 — global-context-menu 번역 엔진 교체 (Edge → ZenChat Bridge)

## 목표
- 페이지 번역 엔진을 **Microsoft Edge 번역 API** 에서 **ZenChat Bridge**(맥 앱 `127.0.0.1:8793`)로 바꾼다.
- 경로: 유저스크립트 → 맥 앱 로컬 서버 → 휴대폰 ZenChat `POST /mac/v1/translate` → Zen 무료 모델.
- 토큰을 스크립트에 저장하지 않는다 — 맥 앱이 폰 접속 토큰을 들고 있고, 스크립트는 루프백만 안다.

## 배경 (정본: ZenChat `docs/plans/PLAN_v0.10_translate.md`)
- Zen 게이트는 TLS ClientHello 지문을 본다. 그 지문을 만드는 것은 휴대폰의 `zen_tls.c` 하나뿐이라
  **맥·Safari 가 Zen 을 직접 부를 수 없다**. 휴대폰이 항상 엔진이다.
- Safari 콘텐츠 스크립트는 폰의 8792 토큰을 가질 수 없다(모든 페이지에서 읽힌다).
  그래서 맥 앱이 8793 루프백 서버를 열고, 스크립트는 그 서버만 호출한다.
- Edge API 는 페이지 본문을 MS 로 보낸다. 이 교체로 본문이 **내 기기(맥·폰) 밖으로 나가지 않는다.**

## 범위
1. `@grant GM.xmlHttpRequest` 추가 — 로컬 서버는 CORS 헤더를 주지 않으므로 `fetch` 로는 읽을 수 없다.
2. `edgeOne()` → `bridgeRequest()`·`bridgeOne()` 교체. 요청 `{texts, target:"ko"}`, 응답 `{texts, skipped}`.
3. 배치 크기 4,000자/40노드 → **1,800자/24노드** (폰의 업스트림 배치 1회와 맞춤).
4. **중단 버튼** — 진행 중 하단 바 `중단` 활성화. 이미 바뀐 문단은 원문으로 되돌린다.
5. 오류 문구 — 409 `Zen 꺼짐`, 429 `요청이 몰렸습니다`, 502 `폰 연결 없음`, 403 `거부`.
6. 설정 패널 `번역 엔진` 섹션 — 주소(루프백 http 만)·`연결 확인`(`GET /health`).

## 비범위
- 선택 영역 번역(맥 단축키·서비스) — 맥 앱 P3.
- 대상 언어 변경 (한국어 고정).
- 번역 결과 저장·번역 기록.

## 저장
- 기존 `gctx.cfg.v1` 에 `bridge.url` 추가. 기본 `http://127.0.0.1:8793`.
- `cfgBridgeUrl()` 이 **`http://127.0.0.1[:port]`·`http://localhost[:port]` 만** 허용한다.
  이 스크립트는 페이지 본문을 그 주소로 보내므로, 저장값이 외부 서버면 본문이 유출된다.
  설정은 GM 전역이라 다른 사이트에서도 읽힌다 — 저장 시점과 읽기 시점 모두에서 검증한다.

## 프로토콜
```
POST http://127.0.0.1:8793/translate
X-ZenChat-Bridge: 1
Content-Type: application/json

{"texts":["...","..."],"target":"ko"}
```
- 200: `{"texts":[…],"model":"…","skipped":[false,true],"usage":{…}}` — `texts` 개수는 요청과 같다.
- 400 `E-MAC-XLATE-0001` / 409 `0002`(Zen 꺼짐) / 429 `0003`(+`Retry-After`) / 502 `0004`(업스트림) /
  502 `0005`(폰 연결 없음).
- 개수 불일치는 실패로 보고 배치를 버린다(부분 적용하지 않는다 — 문단이 어긋나면 원문보다 나쁘다).

## 보안
- 서버는 `127.0.0.1` 바인드 + `Host` 검증 + `X-ZenChat-Bridge` 필수 + CORS 헤더 없음.
  일반 웹페이지의 `fetch` 는 preflight 에서 막힌다(서버가 `OPTIONS` 에 405).
- 스크립트에는 비밀이 없다. 맥 앱이 폰 토큰을 보관한다.
- 페이지 본문·번역문은 콘솔에도 남기지 않는다 — 건수·길이만.

## 구현
- 수정: `src/global-context-menu.user.js` v0.1.28 → v0.1.29 (패치).
- `bridgeRequest(method, path, body, timeout)` — `GM.xmlHttpRequest` 래퍼. `responseType:'text'`.
- `bridgeBase()` — 설정 패널이 열려 있으면 `draft` 주소(미리보기), 아니면 저장값.
- `translateNodes()` — `cancelled` 플래그로 배치 사이 중단. 적용 직전에도 확인한다.
- `statusProgress()` — `중단` 버튼을 항상 활성. 클릭 → `cancelTranslate()`.
- `translateMode()` — 실패 시 부분 성공(이미 바뀐 문단 있음)과 전부 실패를 나눠 안내.

## 리스크·롤백
- 리스크: 맥 앱이 꺼져 있으면 번역 불가 → `ZenChat Bridge(맥 앱)가 꺼져 있습니다` 토스트.
  폰이 꺼져 있으면 `휴대폰과 연결되어 있지 않습니다`. 두 경우 모두 원문은 그대로다.
- 리스크: `GM.xmlHttpRequest` 미지원(구버전 앱) → `Userscripts 확장 권한이 필요합니다` 토스트.
- 리스크: 429 — 회전에 합류하지 않고 배치 단위로 실패한다(폰 `X-ZenChat-No-Join`). 일부 문단만
  번역되고 나머지는 원문으로 남는다 — 재번역은 원문 복원 후 다시 실행.
- 롤백: 단일 파일 revert. `bridge.url` 키는 남아도 무해.

## 완료 기준
- [x] `node --check src/global-context-menu.user.js`
- [x] 하네스(`_workspace/gctx-test/harness.js`) 37/37 — 번역 계약 7건 추가(요청 URL·가드 헤더·`target`,
  치환, 완료 문구, 429 원문 유지·안내).
- [ ] 맥 실기: 설정 `연결 확인` → `연결됨`, 영문 페이지 번역·원문 복원·중단.
- [ ] 폰 실기: A90 에 T-222 P0 APK 설치 후 `/mac/v1/translate` 200(사용자 승인 필요).
- [x] 문서: `docs/global-context-menu.md`, `README.md`·`README.ko.md`.

## 지원 언어
- 스크립트 UI 는 기존과 동일하게 한국어 단일(프로젝트 관례). i18n 리소스 없음.
