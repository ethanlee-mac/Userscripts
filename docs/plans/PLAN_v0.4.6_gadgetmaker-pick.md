# PLAN_v0.4.6_gadgetmaker-pick.md
> 생성일: 2026-12-13 | 대상: GadgetMaker Pick 알리 이미지·특징·가격 추출 품질 | 작성자: agent + 사용자 요청
> 이전: `PLAN_v0.4.5_gadgetmaker-pick.md` | 스크립트: v0.4.5 → v0.4.6 (계약 v2 유지, 추출 로직만 수정)

## 1. 목표 (2줄)
- 알리 Pick JSON에 **무관 이미지가 섞이고 저해상도 썸네일·가짜 원본이 들어가는 문제**를 없앤다.
- 대본 작성에 쓸 수 있게 **스펙 특징을 펼쳐 수집**하고 가격에서 프로모션 문구를 제거한다.

## 2. 변경
- **이미지 수집을 갤러리로 한정**: `DCData.imagePathList` → 갤러리 DOM(`image-view-v2--wrap` 등, naturalWidth/Height 120px 미만 제외) → `og:image` 순. 전역 `img[src*="ae-pic"]` 스캔(페이지 87개) 삭제 — 무관 이미지(`Scb521f22…`) 유입 원인이었다.
- **원본 URL 정규화**: `upgradeAliKf`(예전 `_80x80` 패턴만 매칭)·`upgradeAliSize`(`_960x960` 조작) 삭제 → `aliImage()` 추가. `/kf/<ID>.jpg_220x220q75.jpg_.avif`, `_960x960q75…`, `.png_220x220…`에서 리사이즈 접미사를 제거해 `/kf/<ID>.jpg`로 복원. `kf/<ID>/48x48.png` 같은 아이콘 경로는 거부.
- **kf ID 중복 제거**: `aliImageKey()`로 `kf:<ID>` 키를 만들어 6장 DCData + 1장 갤러리 추가분 = 7장으로 병합(중복 썸네일 제거). 알리 이미지 캡 12장.
- **특징 수집**: `aliSpecPairs()` + `collectAliFeatures()` 추가. `div.specification--prop` > `title`/`desc` 쌍을 `라벨: 값`으로 수집하고, 접힌 스펙은 `더 보기` 1회 클릭 후 150ms×8 폴링. 최대 16개, 실패 시 본문 텍스트 폴백. 16개를 넘으면 `pickAliFeatures()`가 `브랜드`를 맨 앞, `KC 인증`·`인증정보`·`원산지`·`모양` 등 잔항목을 뒤로 정렬한 뒤 자른다(DOM 순서 절단 시 브랜드·해상도가 유실됨). 펼침 후 `브랜드 이름` 행이 생겨 `brand`가 채워진다.
- **가격 파싱**: `[class*=price-kr--current]` → `[class*=price--current]` → `.product-price-value`/`.price-default` → `og:price:amount` → JSON-LD. 첫 통화+숫자만 추출(`₩357,959 신규 회원 전용 혜택가` → `₩357,959`), `currency` 유도.
- `extract()`를 `async`로 전환(Pick 클릭 핸들러에서 `await`), 패널 미리보기 캡 8 → 12.
- 반환 직전 `r.url = r.originalUrl || r.url` — `url`을 정본 URL로 통일.
- LD+JSON `image`/`og:image` 유입분도 `aliImage()`로 정규화 후 갤러리 우선 병합.

## 3. 사용법
1. 알리 상품 페이지에서 `◆ Pick` 클릭.
2. 스펙이 접혀 있으면 `더 보기`가 자동으로 1회 펼쳐진다(페이지 상태 변경).
3. 패널에서 이미지 12장·특징 16개·가격을 확인하고 `JSON 복사`.

## 4. 검증
- `node --check src/gadgetmaker-pick.user.js` 통과.
- 라이브(Chromium) 실측 — `ko.aliexpress.com/item/1005012592818123.html`: DCData 6 + 갤러리 1 = 7장, 아이콘 거부, 가격 `₩357,959`, 스펙 21쌍(`브랜드 이름: lesown`) → 정렬 후 16개에 `브랜드`·`해상도: 2560x1080` 포함, `KC 인증정보`는 후순위. `…/1005006994823425.html`: 12장, 가격 `₩40,963`(가격인하 꼬리 제거), 스펙 17쌍 → 16개(`브랜드 이름: AULA`, `키캡 소재: PBT 플라스틱` 유지).
- 수동 (Safari): Userscripts 툴바 팝업 1회 열어 반영 후 두 상품 Pick → `url`=정본, 이미지 원본 `.jpg`, 무관 이미지 없음, 특징 12~16개, `brand` 채움 확인.
