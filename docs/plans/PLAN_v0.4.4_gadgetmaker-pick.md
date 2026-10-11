# PLAN_v0.4.4_gadgetmaker-pick.md
> 생성일: 2026-10-10 | 대상: GadgetMaker Pick Safari 이식 | 작성자: agent + 사용자 요청(m3u8 제외)
> 이전: `PLAN_v0.4.3_gadgetmaker-pick.md` | 스크립트: v0.4.3 → v0.4.4 (계약 v2 유지)

## 1. 목표 (1줄)
`videos[]`에서 `.m3u8`(HLS 플레이리스트) 제외 — 맥앱은 mp4 다운로드만.

## 2. 변경
- `collectVideos`의 `push`에 m3u8 가드 (쿼리·프래그먼트 포함 판정). 기존 기능 변경 없음.

## 3. 참고
- 기존에 복사된 JSON에 m3u8이 섞여 있을 수 있음. 맥앱(GiftToMe) 측에서도 수신 시 1회 걸러내면 안전 (`\.m3u8(\?|#|$)`).

## 4. 검증
- `node --check` 통과 + 판정 발췌 테스트 4/4.
- 수동 (Safari): 아마존 제보 URL에서 `videos`에 mp4 2개만 남는지 확인. 툴바 팝업 1회 열기 후 반영.
