# PLAN v0.4.8 — gadgetmaker-pick: AI 상품 요약(더보기 전체) JSON 추가

## 변경 1줄
AliExpress "AI 상품 요약" DOM 노드에서 불릿 전체(더보기 펼침 포함)를 `aiSummary: string[]`로 추출하고, 노드가 없으면 키를 생략한다.

## 영향 3줄
- 참조 지점: `src/gadgetmaker-pick.user.js` — `collectDescription()` L156–195(형제 수집 상한 6), AliExpress 분기 L793 `r.description = buildAliDescription(specs)`, 패널 L895–934.
- 규칙·수치 정본: `AGENTS.local.md` §4(빌드·의존성 없음, ES5-style), §8(패치 버전 증가), 계약 v2 주석 L17–20(추가 필드만, 맥앱은 모르는 키 무시).
- 예외 조항: `@grant none` 유지, `src/adguard-extra.user.js`·`src/popupblocker.user.js`는 사용자 소유라 수정 금지.

## 접근 (as-built)
1. 제목(`AI 상품 요약`, 영문 `AI-generated … summary`, 중문 `AI 商品总结/摘要`) 요소 → 카드 컨테이너 탐색. 실페이지 클래스: `h1.seo-sellpoints--title--LyChIKw`, 카드 `ul.seo-sellpoints--sellerPoint--* > li > pre`.
2. 카드 내 `li` 텍스트 전체 수집 — 접힌 항목(`style.display:none`)도 DOM에 있으므로 **클릭 없이 7개 전부** 읽힌다(실측).
3. `li ≤ 5`일 때만 "더 보기/See more/展开" 버튼(`button.seo-sellpoints--btn--*`)을 1회 클릭 후 300ms 대기·재수집(지연 렌더 대비). 7개면 클릭하지 않는다.
4. 상한 20개·항목당 300자, 중복·`면책 조항`·제목 텍스트·10자 이하 제외. 비어 있으면 `aiSummary` 키 자체를 넣지 않는다.
5. 패널에 AI 요약 스크롤박스(있을 때만), `docs/gadgetmaker-pick.md` 갱신, `node --check`, 버전 `0.4.8`.

## [NEXT] — 완료
- 구현·검증 완료(2026-12-14). 함수 단위 실페이지 주입 검증: QCY 상품에서 7개 수집(더보기 클릭 없음), 카드 제거 시 `aiSummary` 키 생략 + 패널 박스 미표시. 커밋·PR 기록은 git 이력 참조.
- 남은 것: 사용자 Safari 실기 확인(툴바 팝업 1회 → Pick → AI 요약 7개).
