# 기여 안내

이슈와 PR을 환영합니다. 모든 변경은 [MIT 라이선스](LICENSE)로 배포됩니다.

## 원칙

- **단일 파일, 빌드 없음**: 각 스크립트는 `src/<이름>.user.js` 하나이며 모듈ㆍimportㆍ외부 의존성ㆍ빌드 도구를 추가하지 않습니다.
- **동작 변경은 스크립트별로**: 한 PR에 관련 없는 스크립트 변경을 섞지 않습니다.
- **버전 규칙**: 스크립트 동작이 바뀌면 `@version`(과 필요 시 파일 내부 `VERSION`)을 패치 올리고 `docs/plans/PLAN_v<버전>_<키>.md`를 새로 만듭니다. 문서ㆍ메타데이터만 바꾸면 버전을 올리지 않습니다. 마이너ㆍ메이저 올림은 별도 요청이 있을 때만 합니다.
- **기존 저장 키 유지**: `localStorage`ㆍ`GM` 키와 `@grant`를 함부로 바꾸지 않습니다. 바꿔야 하면 마이그레이션과 문서를 함께 남깁니다.
- **Safari 호환**: `youtube-tweaks`는 ES5 스타일(`var` + 함수 선언)을 유지합니다. 다른 스크립트도 최신 macOS Safari에서 동작하는 문법만 씁니다.

## 변경 절차

1. 브랜치를 만듭니다. 예: `fix/hider-banner`, `feat/page-menu-something`, `docs/...`
2. `src/<이름>.user.js`를 수정합니다.
3. 문법을 확인합니다.

   ```sh
   node --check src/<이름>.user.js
   ```

4. 해당 문서 `docs/<키>.md`를 갱신합니다. 동작 변경이면 새 PLAN `docs/plans/PLAN_v<버전>_<키>.md`도 만듭니다.
5. `docs/CHANGELOG.md` 맨 위에 날짜별 항목을 추가합니다(요청ㆍ원인ㆍ변경ㆍ검증ㆍ문서).
6. PR을 열고 실제 Safari에서 확인한 내용을 적습니다. 자동 테스트 스위트는 없으므로 `node --check` 결과와 수동 확인 절차를 함께 남깁니다.

## 저장소 구조

- `src/*.user.js` — 스크립트 본체 (파일당 1스크립트)
- `docs/<키>.md` — 스크립트별 living doc (`<키>` = 파일명에서 `.user.js` 제외)
- `docs/plans/PLAN_v<버전>_<키>.md` — 버전별 PLAN(구 버전 보관)
- `docs/install.md` — 설치 가이드
- `docs/privacy.md` — 권한ㆍ저장소ㆍ네트워크
- `docs/troubleshooting.md` — 문제 해결
- `docs/CHANGELOG.md` — 변경 이력

## 보안

비밀번호ㆍAPI 키ㆍ세션 토큰ㆍ개인정보를 코드ㆍ문서ㆍ이슈에 올리지 마세요. 취약점은 공개 이슈 대신 GitHub의 비공개 취약점 신고 채널로 알려 주세요. 자세한 내용은 [docs/privacy.md](docs/privacy.md)를 참고하세요.
