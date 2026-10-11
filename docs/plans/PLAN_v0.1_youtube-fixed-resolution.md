# PLAN_v0.1_youtube.md
> 생성일: 2026-10-09 | 대상: YouTube 해상도·자막·PIP 스크립트 | 작성자: agent

## 1. 목표 (1줄)
단일 `.user.js` 유지보수 시 기존 동작(240p 고정·자동자막·PIP 자막 합성) 깨지 않기.

## 2. 범위
- 플랫폼: safari (Safari Userscripts 앱)
- 기술 스택: Plain JS (ES5-style, 빌드 없음) + 선정 이유 1줄: 붙여넣기 설치 유지
- design_profile: custom (플레이어 오버레이 `PIP 자막` 버튼)

## 3. 문서 위치
- PLAN: 본 문서
- TODO: `docs/TODO.md` (S급 수정 시 1줄 등록)
- DESIGN: 해당 없음 (오버레이 버튼 1개, 별도 디자인 문서 불필요)
- API: 해당 없음 (`docs/api/` 비워둠)

## 4. 성능 예산
- `budgets.json` 참조. Override 없음 (폴링 1s/2s는 의도적).

## 5. 에러 코드
- 사용 안 함 (서버·앱 에러코드 체계 없음).

## 6. 빌드 & 검증 계획
- 빌드 없음. 검증: `node --check src/<name>.user.js` + Safari 수동 테스트 (비한국어→자막 ON, 한국어→OFF, 인페이지 이동, PIP 버튼).
- 테스트 스위트 없음 (smoke/unit/full 해당 없음).

## 7. 예외 규칙 (있으면)
- 공통 `build_and_run.sh` 게이트 대신 위 검증 계획 적용 ([SOFT] 사유: 빌드 파이프라인 없는 단일 스크립트).
