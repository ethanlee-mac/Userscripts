# PLAN v0.1.52 — oMLX 모델 품질 비교표 준비 (PLaMo 2B · Hy-MT3 7B · Google)

## 목표
Hy-MT3 7B 다운로드·로드가 끝났을 때 바로 품질을 판단할 수 있도록, 같은 문단 세트를
PLaMo 2B / Hy-MT3 7B / Google 로 번역한 나란히 보기 비교표(HTML·Markdown)를 만드는
로컬 도구를 준비한다.

## 설계
- `_workspace/gctx-test/quality-corpus.js`: 기술·뉴스·캐주얼·UI·부정문·일본어·러시아어 15문단 샘플.
- `_workspace/gctx-test/quality-compare.js`: Node 스크립트(의존성 없음).
  - oMLX `/v1/models` 로 로드된 모델을 자동 감지한다. Hy-MT3 가 아직 없으면 그 열은
    `대기 중(모델 미발견)` 으로 표시하고, 나중에 로드되면 같은 명령으로 열이 채워진다.
  - PLaMo 는 유저스크립트와 같은 계약(원문만 user 메시지 + `chat_template_kwargs.target_lang=ko`,
    `temperature:0`, `max_tokens:4096`). Hy-MT3 는 모델 카드 예시 형식의 지시문 프롬프트
    (`Translate the following text into Korean...`)로 보낸다.
  - Google 은 유저스크립트와 같은 `translate.googleapis.com/translate_a/t` 엔드포인트를 호출한다.
  - 각 결과에 소요 시간·한글 비율·영문 기능어 잔여 수를 붙이고, 마커(`[[GCTXTn]]`/`[[GCTXNn]]`)
    보존 테스트를 모델별로 함께 확인한다.
  - 출력: `_workspace/gctx-test/out/quality-compare.html` + `.md`.
- 실행: `node _workspace/gctx-test/quality-compare.js` (나중에 Hy 로드 후 같은 명령 재실행).

## 변경 없음
- `src/global-context-menu.user.js` 동작·버전 변경 없음. 로컬 테스트 도구만 추가한다.
- Hy-MT3 를 실제 유저스크립트 엔진으로 지원하려면 프롬프트 형식 대응이 별도로 필요하다
  (이 도구는 먼저 품질·마커 보존을 판단하기 위한 것).

## 결과 (2026-12-24)
- Hy-MT3 다운로드 완료(4.0GiB, sha256 검증 True). oMLX 서버가 꺼져 있어 `~/.omlx/bin/omlx start` 후 `POST /admin/api/models/Hy-MT3-7B-MLX-4bit/load` 로 로드(4.21GB, 정상). `plamo-3-translate-2b-MLX-4bit` 도 함께 로드(2.39GB). 서버 `max_concurrent_requests=16` 유지 확인.
- `node --check` 통과. `node _workspace/gctx-test/quality-compare.js` 실행 성공(양쪽 모델 로드 상태).
- **요약**
  | 모델 | 성공 | 평균 응답 | 최대 응답 | 평균 한글 비율 | 영문 기능어 잔여 | 마커 |
  |---|---:|---:|---:|---:|---:|---:|
  | PLaMo 3 Translate 2B | 15/15 | 1.9s | 3.3s | 87% | 0 | 3/3 PASS |
  | Hy-MT3 7B | 15/15 | 3.4s | 5.0s | 88% | 0 | 3/3 PASS |
  | Google | 15/15 | 235ms | 651ms | 88% | 0 | — |
- **관찰**: 15문단 샘플 모두 양쪽 다 자연스럽고 오류 없음. Hy 7B는 PLaMo 2B보다 약 1.8배 느림(3.4s vs 1.9s). 품질은 큰 격차가 보이지 않았고, 부정어(`never`) 보존·`Sort by: Top`→"인기순" 같은 UI 현지화는 Hy가 조금 나았지만, `Posting as`→"님으로 게시" 같은 어색한 표현도 Hy 쪽에 있었음. 짧은 문단에서는 PLaMo 2B도 충분히 경쟁력 있음. PLaMo는 문단별 문체 혼용("했다/합니다")이 일부 보임. Hy는 지시문 프롬프트가 필요해 유저스크립트 엔진으로 쓰려면 별도 코드 대응 필요.
- 출력: `_workspace/gctx-test/out/quality-compare.html`, `.md`. `_workspace/` 는 gitignore 대상이라 커밋되지 않는다.
- **결정 (2026-12-24)**: 사용자 판단 — Hy-MT3 7B는 Edge 번역 대비 체감 차이가 크지 않고 PLaMo 대비 1.8배 느려 **유저스크립트 엔진으로 도입하지 않음**. 기존 PLaMo oMLX 엔진·v0.1.51 개선은 유지. Hy-MT3 모델 파일(4.35GB)·oMLX 서버는 그대로 둠. 코드 변경 없음.
