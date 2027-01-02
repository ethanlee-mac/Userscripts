// ==UserScript==
// @name         [Ethan Lee] Page Menu
// @namespace    safari-userscript-page-menu
// @version      0.1.61
// @description  우클릭 메뉴: 전체 페이지 번역(목적 언어 선택·문단 단위·용어집·6개 엔진)·모바일 창·어둡게 보기·읽기 모드·열 확대·단축키·설정
// @author       Ethan Lee
// @match        *://*/*
// @run-at       document-start
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.xmlHttpRequest
// @inject-into  content
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';
  if (window.top !== window.self) return; // 최상위 프레임만 (iframe 중복 로그·고아 번역 방지)
  if (globalThis.__gctxLoaded) return;
  globalThis.__gctxLoaded = true;

  const VERSION = '0.1.61';
  const MENU_ID = 'gctx-menu';
  const ICON_ID = 'gctx-icon';
  const STATUS_ID = 'gctx-status';
  const TOAST_ID = 'gctx-toast';
  const LOAD_ID = 'gctx-loading';
  const LOAD_DELAY = 400;
  const LOAD_HINT = '페이지 로드 중 · 잠시 후 단축키가 준비됩니다';
  const MV_ID = 'gctx-mobile';
  const MVBAR_ID = 'gctx-mvbar';
  const SETTINGS_ID = 'gctx-settings';
  const DARK_ID = 'gctx-dark-style';
  const DARK_CLS = 'gctx-dark';
  const DARK_KEY = 'gctx-dark';
  const READER_ID = 'gctx-reader';
  const CFG_KEY = 'gctx.cfg.v1';
  const CACHE_KEY = 'gctx.cache.v1';
  const MV_WIN_RE = /^gctx-mobile(?:-(\d+)x(\d+))?(?:-.*)?$/;
  const STYLE_ID = 'gctx-style';
  const UI_ATTR = 'data-gctx-ui';
  // v0.1.33: 번역 엔진 세 가지 — **구글**(Chrome 번역과 같은 Google 번역 엔드포인트, 기본),
  // **엣지**(Edge 번역), **젠챗**(ZenChat Bridge → 휴대폰 Zen). 구글·엣지는 맥 앱·폰·키 없이
  // 동작하고 문단이 각 서비스로 전송된다. 젠챗은 페이지 본문을 맥을 거쳐 휴대폰의 Zen 무료
  // 모델로 보내고 API 키는 폰에만 있다.
  const BRIDGE_DEFAULT = 'http://127.0.0.1:8793';
  // Apple 번역(ZenChat Bridge 안의 Translation.framework, 8794). 맥 밖으로 나가지 않는다.
  // 계약 정본: ZenChat `docs/api/APPLE_TRANSLATE_BRIDGE.md`.
  const APPLE_DEFAULT = 'http://127.0.0.1:8794';
  const BRIDGE_HEADER = 'X-ZenChat-Bridge';
  // 언어 코드(`to=`, `tl=`)는 목적 언어 설정에 따라 edgePostㆍgooglePost 가 붙인다.
  const EDGE_API_BASE = 'https://edge.microsoft.com/translate/translatetext?from=&to=';
  const EDGE_API_TAIL = '&isEnterpriseClient=false';
  // Chrome 번역 페이지가 쓰는 비공식 웹 엔드포인트. 키 없음, CORS `*`, sl=auto면 문단별
  // 감지 언어를 함께 돌려준다(`[[번역, 언어], ...]`). 예고 없이 막힐 수 있다.
  const GOOGLE_API_BASE = 'https://translate.googleapis.com/translate_a/t?client=gtx&sl=auto&tl=';
  // 네이버 파파고 웹 번역 — Whale 브라우저가 쓰는 whale-papago 엔드포인트는 x-hmac-msgpad 서명이
  // 필요해 외부에서 쓸 수 없다. 대신 papago.naver.com 이 자기 페이지에서 쓰는 공개 경로를 쓴다.
  // CORS 헤더가 없어 fetch 가 아니라 GM.xmlHttpRequest 로 보낸다.
  const PAPAGO_API = 'https://papago.naver.com/api/text/translation';
  // OpenAI 호환 공급자 — /models·/chat/completions 를 쓰는 https 또는 루프백 http 서버.
  // 사용자가 이름·주소·키를 직접 추가하고, /models 목록에서 쓸 모델을 여러 개 골라 저장한다.
  // 엔진 참조는 `oai:<providerId>:<encodeURIComponent(modelId)>` 한 값이며, 선택지에는
  // `공급자 이름 - 모델` 조합이 각각 따로 나온다.
  const OAI_MAX_TOKENS = 4096;
  const OAI_PARALLEL = 2; // 배치 하나 안에서 동시에 보내는 묶음 요청 수(TR_PARALLEL 과 곱해진다)
  // 여러 문단을 빈 줄(\n\n)로 이어 한 요청에 보낸다. 응답이 문단 수와 맞지 않으면 문단별 재시도.
  const OAI_PACK_UNITS = 4; // 한 요청에 묶는 문단 수 상한
  const OAI_PACK_CHARS = 1200; // 한 요청에 묶는 원문 길이 상한(넘으면 다음 요청으로)
  const OAI_MAX_PROVIDERS = 20;
  const OAI_MAX_MODELS = 50;
  const ENGINE_DEFAULT = 'google';
  // ---- 번역 목적 언어 (v0.1.60) ----
  // 코드는 이 스크립트 내부 표준, 엔진별 값은 각 서비스가 받는 언어 코드다.
  // null = 그 엔진은 그 목적 언어를 지원하지 않는다(실행 전 안내, 요청하지 않음).
  //   - Apple 번역 브리지는 계약상 ko 만 허용한다.
  //   - ZenChat Bridge 도 현재 ko 만 지원한다.
  //   - Papago N2MT 는 아랍어ㆍ힌디어를 지원하지 않는다.
  const TARGET_LANGS = [
    { code: 'ko', ko: '한국어', en: 'Korean', ja: '韓国語', native: '한국어', prompt: 'Korean', google: 'ko', edge: 'ko', papago: 'ko', zenchat: 'ko', apple: 'ko' },
    { code: 'en', ko: '영어', en: 'English', ja: '英語', native: 'English', prompt: 'English', google: 'en', edge: 'en', papago: 'en', zenchat: null, apple: null },
    { code: 'ja', ko: '일본어', en: 'Japanese', ja: '日本語', native: '日本語', prompt: 'Japanese', google: 'ja', edge: 'ja', papago: 'ja', zenchat: null, apple: null },
    { code: 'zh-Hans', ko: '중국어(간체)', en: 'Simplified Chinese', ja: '簡体字中国語', native: '简体中文', prompt: 'Simplified Chinese', google: 'zh-CN', edge: 'zh-Hans', papago: 'zh-CN', zenchat: null, apple: null },
    { code: 'zh-Hant', ko: '중국어(번체)', en: 'Traditional Chinese', ja: '繁体字中国語', native: '繁體中文', prompt: 'Traditional Chinese', google: 'zh-TW', edge: 'zh-Hant', papago: 'zh-TW', zenchat: null, apple: null },
    { code: 'es', ko: '스페인어', en: 'Spanish', ja: 'スペイン語', native: 'Español', prompt: 'Spanish', google: 'es', edge: 'es', papago: 'es', zenchat: null, apple: null },
    { code: 'fr', ko: '프랑스어', en: 'French', ja: 'フランス語', native: 'Français', prompt: 'French', google: 'fr', edge: 'fr', papago: 'fr', zenchat: null, apple: null },
    { code: 'de', ko: '독일어', en: 'German', ja: 'ドイツ語', native: 'Deutsch', prompt: 'German', google: 'de', edge: 'de', papago: 'de', zenchat: null, apple: null },
    { code: 'it', ko: '이탈리아어', en: 'Italian', ja: 'イタリア語', native: 'Italiano', prompt: 'Italian', google: 'it', edge: 'it', papago: 'it', zenchat: null, apple: null },
    { code: 'pt', ko: '포르투갈어', en: 'Portuguese', ja: 'ポルトガル語', native: 'Português', prompt: 'Portuguese', google: 'pt', edge: 'pt', papago: 'pt', zenchat: null, apple: null },
    { code: 'ru', ko: '러시아어', en: 'Russian', ja: 'ロシア語', native: 'Русский', prompt: 'Russian', google: 'ru', edge: 'ru', papago: 'ru', zenchat: null, apple: null },
    { code: 'vi', ko: '베트남어', en: 'Vietnamese', ja: 'ベトナム語', native: 'Tiếng Việt', prompt: 'Vietnamese', google: 'vi', edge: 'vi', papago: 'vi', zenchat: null, apple: null },
    { code: 'th', ko: '태국어', en: 'Thai', ja: 'タイ語', native: 'ไทย', prompt: 'Thai', google: 'th', edge: 'th', papago: 'th', zenchat: null, apple: null },
    { code: 'id', ko: '인도네시아어', en: 'Indonesian', ja: 'インドネシア語', native: 'Bahasa Indonesia', prompt: 'Indonesian', google: 'id', edge: 'id', papago: 'id', zenchat: null, apple: null },
    { code: 'ar', ko: '아랍어', en: 'Arabic', ja: 'アラビア語', native: 'العربية', prompt: 'Arabic', google: 'ar', edge: 'ar', papago: null, zenchat: null, apple: null },
    { code: 'hi', ko: '힌디어', en: 'Hindi', ja: 'ヒンディー語', native: 'हिन्दी', prompt: 'Hindi', google: 'hi', edge: 'hi', papago: null, zenchat: null, apple: null }
  ];
  // ---- UI 표시 언어 (v0.1.61) ----
  // 기본은 한국어(ko) — 기존 사용자 동작 불변. 표시 언어는 목적 언어(bridge.targetLang)와 별개다.
  const UI_LANGS = ['ko', 'en', 'ja'];
  // @@I18N_START
  const I18N = {
    en: {
      " (가로)": " (landscape)",
      " (같이 보기)": " (side by side)",
      " (표시 {h})": " (shown {h})",
      " · 설정에서 공급자 주소·API 키·모델을 확인하세요": " · Check provider URL, API key, and model in Settings",
      " · 설정에서 구글·엣지로 바꿀 수 있습니다": " · You can switch to Google or Edge in Settings",
      " · 설정에서 구글로 바꿀 수 있습니다": " · You can switch to Google in Settings",
      " · 설정에서 엣지로 바꿀 수 있습니다": " · You can switch to Edge in Settings",
      " · 설정에서 젠챗·구글로 바꿀 수 있습니다": " · You can switch to ZenChat or Google in Settings",
      " · 확인 {n}": " · flagged {n}",
      " — {lang} 미지원": " — {lang} unsupported",
      " — 한국어만 지원": " — Korean only",
      " 여는 중…": " Opening…",
      " 이 공급자와 모델 {n}개가 목록에서 빠지고, 기본 엔진으로 쓰는 중이면 구글로 바뀌고 사이트별 지정도 해제됩니다.": " This provider and its {n} model(s) will be removed from the list. If it's the default engine, it will switch to Google, and per-site assignments will be cleared.",
      " 형식의 선택 항목으로 각각 나옵니다.": " format.",
      ")를 쓰는 서버를 추가합니다. 불러온 모델 목록에서 쓸 모델을 골라 공급자에 저장합니다.": ") server. Fetch the model list and choose the models to store with this provider.",
      "+ 공급자 추가": "+ Add provider",
      "0개 선택": "0 selected",
      "10초": "10 sec",
      "3초": "3 sec",
      "480~1200px · 읽기 모드 본문에만 적용": "480–1200px · applies to Reader mode content only",
      "6초 (기본)": "6 sec (default)",
      "API 주소": "API URL",
      "API 주소 없음": "No API URL",
      "API 주소를 입력하세요": "Enter the API URL",
      "API 키": "API key",
      "API 키 숨김": "Hide API key",
      "API 키 표시": "Show API key",
      "Apple 번역 서버와 언어팩 상태를 확인합니다.": "Check the Apple translation server and language pack status.",
      "Apple 번역 주소": "Apple translation URL",
      "Apple 번역이 꺼져 있습니다": "Apple translation is off",
      "Beam=Beam\nLuna=루나\nrate limit=속도 제한": "Beam=Beam\nLuna=Luna\nrate limit=rate limit",
      "Beam·Playwright·Cloudflare 같은 이름이 음차되거나 번역되는 것을 막습니다. `도메인|원문=번역` 은 그 사이트에서만 적용됩니다. 필요 없는 줄은 지우세요.": "Prevents names like Beam, Playwright, and Cloudflare from being transliterated or translated. `domain|source=translation` applies only to that site. Delete lines you don't need.",
      "Chrome 번역과 같은 Google 번역 서비스로 문단을 보냅니다. 키·설치가 필요 없지만 비공식 엔드포인트라 예고 없이 막힐 수 있습니다.": "Sends paragraphs through the same Google Translate service as Chrome. No key or install needed, but it uses an unofficial endpoint that may stop working without notice.",
      "OpenAI 호환 API(": "OpenAI-compatible API (",
      "OpenAI 호환 공급자": "OpenAI-compatible provider",
      "Page Zoom 스크립트가 필요합니다": "Page Zoom script is required",
      "Safari 설정→고급→개발자용 메뉴 표시→사용자 에이전트→Safari iOS→새로고침": "Safari Settings → Advanced → Show features for web developers → User Agent → Safari iOS → Reload",
      "Userscripts 확장 권한이 필요합니다 (GM.xmlHttpRequest)": "Userscripts extension permission is required (GM.xmlHttpRequest)",
      "ZenChat Bridge 가 요청을 거부했습니다": "ZenChat Bridge rejected the request",
      "ZenChat Bridge 안의 Apple 번역(8794)입니다. 맥 안에서 번역하고 본문이 밖으로 나가지 않습니다.": "Apple translation (8794) inside ZenChat Bridge. Translates on this Mac; content never leaves the device.",
      "ZenChat Bridge 안의 Apple 번역(8794)입니다. 맥 안에서 번역하고 본문이 밖으로 나가지 않습니다. 꺼져 있으면 젠챗(8793)으로 조용히 넘어갑니다. 루프백(http)만 허용.": "Apple translation (8794) inside ZenChat Bridge. Translates on this Mac; content never leaves the device. If it's off, silently falls back to ZenChat (8793). Loopback (http) only.",
      "ZenChat Bridge 요청을 만들지 못했습니다": "Could not create ZenChat Bridge request",
      "ZenChat Bridge 주소": "ZenChat Bridge URL",
      "ZenChat Bridge(맥 앱)가 꺼져 있습니다": "ZenChat Bridge (Mac app) is off",
      "https 또는 루프백 http 주소만 쓸 수 있습니다": "Only https or loopback http URLs are allowed",
      "https 또는 루프백 http(localhost, 127.0.0.1, [::1])만 허용합니다.": "Only https or loopback http (localhost, 127.0.0.1, [::1]) is allowed.",
      "iPad 11 크기": "iPad 11 size",
      "iPad 13 크기": "iPad 13 size",
      "iPad mini 크기": "iPad mini size",
      "iPhone Plus 크기": "iPhone Plus size",
      "iPhone Pro Max 크기": "iPhone Pro Max size",
      "iPhone Pro 크기": "iPhone Pro size",
      "iPhone SE 크기": "iPhone SE size",
      "iPhone 크기": "iPhone size",
      "page-zoom 배율 초기화": "page-zoom reset zoom",
      "page-zoom 페이지 축소": "page-zoom zoom out",
      "page-zoom 페이지 확대": "page-zoom zoom in",
      "selection-popbar 선택 팝바": "selection-popbar selection popbar",
      "{host} 은(는) 이미 목록에 있습니다": "{host} is already in the list",
      "{host} 추가됨 · 저장을 눌러 적용": "{host} added · press Save to apply",
      "{lang} 모드 — 한국어 전용 후처리(조사 교정ㆍ한국어 문단 건너뛰기)는 꺼집니다. 이미 {lang}인 문단은 원문을 유지합니다.": "{lang} mode — Korean-only post-processing (particle correction, skipping Korean paragraphs) is off. Paragraphs already in {lang} are kept as-is.",
      "{lang} 미지원": "{lang} unsupported",
      "{lang}로 번역": "Translate to {lang}",
      "{lang}로 번역 (같이 보기)": "Translate to {lang} (side by side)",
      "{lang}로 번역 / 원문 복원": "Translate to {lang} / Restore original",
      "{msg} · 일부만 번역됨": "{msg} · Partially translated",
      "{name} (기본)": "{name} (default)",
      "{name} - {model} 모델로 번역합니다. 문단이 이 공급자 서버({url})로 전송됩니다. 주소·API 키·모델은 아래 OpenAI 호환 공급자 섹션에서 편집합니다.": "Translates with model {name} - {model}. Paragraphs are sent to this provider's server ({url}). Edit the URL, API key, and models in the OpenAI-compatible providers section below.",
      "{name} API 주소가 없습니다 · 설정에서 주소를 입력하세요": "{name} has no API URL · enter one in Settings",
      "{name} API 키를 확인하세요 ({status})": "Check the {name} API key ({status})",
      "{name} 모델을 찾을 수 없습니다 · 설정에서 모델을 불러와 선택하세요": "{name} model not found · load models in Settings and choose one",
      "{name} 번역 실패 (HTTP {status})": "{name} translation failed (HTTP {status})",
      "{name} 번역 실패: {msg}": "{name} translation failed: {msg}",
      "{name} 삭제 대기 · 저장을 눌러 적용": "{name} pending deletion · press Save to apply",
      "{name} 삭제됨 · 저장을 눌러 적용": "{name} deleted · press Save to apply",
      "{name} 서버에 연결할 수 없습니다 · 주소와 네트워크를 확인하세요": "Cannot connect to {name} server · check URL and network",
      "{name} 요청을 만들지 못했습니다": "Could not create {name} request",
      "{name} 응답이 없습니다 · 잠시 뒤 다시 시도하세요": "{name} is not responding · try again later",
      "{name} 저장됨 · 저장을 눌러 적용": "{name} saved · press Save to apply",
      "{name} 추가됨 · 저장을 눌러 적용": "{name} added · press Save to apply",
      "{name}를 삭제할까요?": "Delete {name}?",
      "{name}에도 쓰이는 키입니다.": "Also used by {name}.",
      "{name}에서 모델 목록을 불러오는 중…": "Loading model list from {name}…",
      "{name}은(는) {lang} 번역을 지원하지 않습니다 · 설정에서 다른 엔진을 고르세요": "{name} does not support {lang} translation · choose another engine in Settings",
      "{n}개": "{n}",
      "{n}개 모델을 불러왔습니다 · 쓸 모델을 선택하세요": "Loaded {n} model(s) · choose the models to use",
      "{n}개 선택": "{n} selected",
      "{site} 번역 엔진": "{site} translation engine",
      "{site} 삭제됨 · 저장을 눌러 적용": "{site} deleted · press Save to apply",
      "{site} 엔진 저장 대기 · 저장을 눌러 적용": "{site} engine pending save · press Save to apply",
      "가로 ⟳": "Landscape ⟳",
      "같은 문단은 다시 보내지 않습니다. 원문 복원 뒤 재번역이 즉시 끝나고 요청 제한도 줄어듭니다.": "Paragraphs aren't sent again. Restoring the original and re-translating is instant, and rate limits are reduced.",
      "같은 이름의 공급자가 이미 있습니다": "A provider with the same name already exists",
      "같이 보기 번역": "Side-by-side translation",
      "공급자": "Provider",
      "공급자 이름": "Provider name",
      "공급자 이름 - 모델": "Provider name - model",
      "공급자 이름을 입력하세요": "Enter a provider name",
      "공급자 추가": "Add provider",
      "공급자 편집": "Edit provider",
      "공급자는 최대 {n}개까지 추가할 수 있습니다": "You can add up to {n} providers",
      "공급자를 추가하고 쓸 모델을 고르면 번역 엔진에서 공급자와 모델을 차례로 선택할 수 있습니다.": "Add a provider and choose the models to use, then pick the provider and model in the translation engine.",
      "구글": "Google",
      "구글 (기본)": "Google (default)",
      "구글 번역 실패 (HTTP {status})": "Google translation failed (HTTP {status})",
      "구글 번역 응답이 이상합니다": "Unexpected Google translation response",
      "기본 (전역 엔진)": "Default (global engine)",
      "기본 번역 엔진": "Default translation engine",
      "기본 엔진": "Default engine",
      "기본 프리셋": "Default preset",
      "기본값": "Defaults",
      "기본값으로 되돌림 · 저장을 눌러 적용": "Reset to defaults · press Save to apply",
      "기술 용어 {n}개를 넣었습니다 · 저장하면 다음 번역부터 적용됩니다": "Added {n} technical terms · press Save to apply from the next translation",
      "기술 용어 넣기": "Insert technical terms",
      "기술 용어가 이미 모두 들어 있습니다": "All technical terms are already included",
      "끄면 ⌥(Option)+우클릭으로만 메뉴를 엽니다. (우클릭 즉시 메뉴는 네이티브 메뉴에 가려짐)": "When off, open the menu only with ⌥(Option)+right-click. (An immediate right-click menu is hidden by the native menu.)",
      "끄면 메뉴에서 번역 항목을 숨깁니다. 번역된 동안에는 원문 복원이 대신 표시됩니다.": "Hides the translate item from the menu when off. While translated, Restore original is shown instead.",
      "내장 엔진과 추가한 공급자의 모델 중에서 하나를 고릅니다. 공급자별 모델은 ": "Pick one of the built-in engines or a model from an added provider. Provider models are shown as separate options in the ",
      "네이버 파파고 웹 번역으로 문단을 보냅니다. 키·설치가 필요 없지만 웹페이지가 쓰는 비공식 경로라 예고 없이 막힐 수 있습니다.": "Sends paragraphs through Naver Papago web translation. No key or install needed, but it uses an unofficial path that may stop working without notice.",
      "누르세요…": "Press a key…",
      "다시 시도": "Try again",
      "단축키": "Shortcuts",
      "단축키 기본값": "Default shortcuts",
      "단축키 변경 취소": "Shortcut change canceled",
      "단축키 사용": "Enable shortcuts",
      "단축키를 기본값으로 되돌림 · 저장을 눌러 적용": "Shortcuts reset to defaults · press Save to apply",
      "단축키를 바꿨습니다 · 저장을 눌러 적용": "Shortcut changed · press Save to apply",
      "닫기": "Close",
      "데스크탑판!": "Desktop!",
      "데스크탑판으로 보임 · 개발자용 메뉴 → iOS UA 후 새로고침": "Showing desktop version · Developer menu → iOS UA, then reload",
      "등록된 공급자가 없습니다": "No providers registered",
      "등록된 공급자가 없습니다 · 설정에서 공급자를 추가하세요": "No registered provider · add a provider in Settings",
      "등록된 사이트가 없습니다.": "No sites registered.",
      "마우스 커서가 있는 열을 기준으로 합니다. page-zoom 스크립트가 없으면 필요한 스크립트를 안내합니다.": "Uses the column where the mouse cursor is. If the page-zoom script is missing, it tells you which script is needed.",
      "맥 앱·휴대폰이 필요 없습니다. 번역할 문단이 Microsoft Edge 번역 서비스로 전송됩니다.": "No Mac app or phone needed. Paragraphs to translate are sent to the Microsoft Edge translation service.",
      "맥 앱과 휴대폰의 연결 상태를 확인합니다.": "Checks the connection between the Mac app and phone.",
      "맥 앱에 연결할 수 없습니다": "Cannot connect to the Mac app",
      "맥 앱이 켜져 있어야 합니다. 휴대폰이 같은 와이파이에 있고 Zen이 켜져 있어야 번역됩니다.": "The Mac app must be running. Your phone must be on the same Wi-Fi and have Zen turned on to translate.",
      "맥 앱이 켜져 있어야 합니다. 휴대폰이 같은 와이파이에 있고 Zen이 켜져 있어야 번역됩니다. 루프백(http)만 허용.": "The Mac app must be running. Your phone must be on the same Wi-Fi and have Zen turned on to translate. Loopback (http) only.",
      "맥만 켜짐 · 폰 연결 없음": "Mac only · phone not connected",
      "메뉴 항목": "Menu items",
      "메뉴와 설정 화면에 표시할 언어입니다. 번역 결과 언어는 `번역 언어`에서 따로 고릅니다.": "Language used for the menu and settings screens. The translation result language is set separately in `Translation language`.",
      "모델": "Models",
      "모델 {n}개 선택됨": "{n} model(s) selected",
      "모델 다시 불러오기": "Reload models",
      "모델 목록 불러오는 중": "Loading model list",
      "모델 목록을 불러오지 못했습니다": "Failed to load model list",
      "모델 목록을 불러온 뒤 이 공급자에서 쓸 모델을 직접 고릅니다. 불러오기 전에는 선택된 모델이 없습니다.": "Load the model list, then choose which models this provider can use. No model is selected before loading.",
      "모델 목록이 비어 있습니다": "The model list is empty",
      "모델 불러오기": "Load models",
      "모델 없음 · 편집에서 모델을 추가하세요": "No models · add models in Edit",
      "모델은 최대 50개까지 선택할 수 있습니다": "You can select up to 50 models",
      "모델은 최대 50개까지 저장할 수 있습니다": "You can save up to 50 models",
      "모델을 불러올 수 없습니다": "Could not load models",
      "모델을 불러와 선택하세요": "Load models and choose some",
      "모델을 선택하세요": "Choose a model",
      "모델을 하나 이상 선택하세요": "Select at least one model",
      "모바일 레이어를 열 때 적용되는 크기": "Size used when opening the mobile layer",
      "모바일 새 창 안에서는 동작하지 않습니다.": "Does not work inside the mobile new window.",
      "모바일 창": "Mobile window",
      "모바일 창으로 보기": "View in mobile window",
      "모바일 템플릿으로 보임": "Showing mobile template",
      "모바일판": "Mobile",
      "목록 다시 불러오기": "Reload list",
      "목록에 있는 사이트에 들어가면 {lang}로 자동 번역합니다. 하위 도메인 포함(reddit.com → old.reddit.com). 사이트마다 엔진을 따로 고를 수 있고, 지정하지 않으면 기본 번역 엔진(전역)을 씁니다. 저장 후 새로고침부터 적용됩니다.": "Automatically translates to {lang} when you visit a listed site. Includes subdomains (reddit.com → old.reddit.com). You can choose a separate engine for each site; if not set, the default (global) engine is used. Applies after saving and reloading.",
      "문단당 약 1.4초입니다(40문단 55초). 짧은 글·문단 번역에 알맞고, 긴 글은 젠챗이 빠릅니다. 서버는 한 번에 한 요청만 처리합니다.": "About 1.4 seconds per paragraph (55 seconds for 40 paragraphs). Good for short texts and paragraphs; ZenChat is faster for long texts. The server handles one request at a time.",
      "밝게 보기": "Light mode",
      "번역 대상 언어": "Target language",
      "번역 대상 언어를 저장하면 적용됩니다": "Saved target language applies immediately",
      "번역 실패 (HTTP {status})": "Translation failed (HTTP {status})",
      "번역 실패: {msg}": "Translation failed: {msg}",
      "번역 언어": "Translation language",
      "번역 엔진": "Translation engine",
      "번역 엔진 주소를 저장하면 적용됩니다": "Saved engine URL applies immediately",
      "번역 응답 개수가 맞지 않습니다": "Translation response count mismatch",
      "번역 응답이 없습니다 · 잠시 뒤 다시 시도": "No translation response · try again later",
      "번역 중…": "Translating…",
      "번역 중… {done}/{total} · {engine}": "Translating… {done}/{total} · {engine}",
      "번역 캐시": "Translation cache",
      "번역됨": "Translated",
      "번역됨 ({n}건 원문 유지)": "Translated ({n} kept as original)",
      "번역을 중단했습니다": "Translation stopped",
      "번역이 진행 중일 때는 동작하지 않습니다.": "Does not work while translation is in progress.",
      "번역이 취소되었습니다": "Translation canceled",
      "번역할 내용 없음": "Nothing to translate",
      "본문 폭": "Content width",
      "본문만 추려 전체 화면으로 보여 줍니다.": "Shows only the article content in full screen.",
      "본문을 찾지 못했습니다": "Could not find the article content",
      "부정어나 숫자가 빠진 문단에 점선 밑줄을 긋습니다. 텍스트는 고치지 않습니다.": "Underlines paragraphs with dotted lines when negation or numbers may be missing. The text is not changed.",
      "불러오는 중…": "Loading…",
      "불러온 모델 {n}개": "Loaded models ({n})",
      "불러온 모델 목록": "Loaded model list",
      "빈 화면이면 차단 사이트 → 새 창으로 열기 이용": "If blank, the site blocks embedding → use Open in new window",
      "사용자 설정 크기": "Custom size",
      "사이트 라벨 {n}개를 넣었습니다 · 해당 사이트에서만 적용됩니다": "Added {n} site labels · applies only to those sites",
      "사이트 라벨 넣기": "Insert site labels",
      "사이트 라벨이 이미 모두 들어 있습니다": "All site labels are already included",
      "사이트 자동 번역": "Site auto-translation",
      "사이트 주소를 확인하세요 · 예: reddit.com": "Check the site address · e.g. reddit.com",
      "사이트는 최대 50개까지 넣을 수 있습니다": "You can add up to 50 sites",
      "사이트별로 상태를 기억합니다.": "Remembers the state per site.",
      "삭제": "Delete",
      "새 단축키를 누르세요 · Esc 취소": "Press a new shortcut key · Esc to cancel",
      "새 창 열기 실패 (팝업 허용 확인)": "Failed to open new window (check pop-up permission)",
      "새 창 열기 차단됨 (팝업 허용 확인)": "New window blocked (check pop-up permission)",
      "새 창으로 열기": "Open in new window",
      "서버에 연결할 수 없습니다": "Cannot connect to the server",
      "선택": "Optional",
      "선택한 모델 {n}개가 이 공급자에 저장됩니다.": "{n} selected model(s) will be saved to this provider.",
      "선택한 목적 언어 미지원 · {reason} — 현재 엔진({engine})은(는) {lang} 번역을 지원하지 않습니다. GoogleㆍEdgeㆍPapagoㆍOpenAI 호환 공급자 중 하나를 고르세요.": "Selected target language unsupported · {reason} — Current engine ({engine}) does not support {lang} translation. Choose Google, Edge, Papago, or an OpenAI-compatible provider.",
      "설정": "Settings",
      "설정 열기": "Open settings",
      "설정 저장 실패": "Failed to save settings",
      "설정 저장됨": "Settings saved",
      "세로 ⟳": "Portrait ⟳",
      "속도": "Speed",
      "수정키(⌃⌥⇧⌘) 하나 이상이 필요합니다. Esc·Tab은 쓸 수 없습니다.": "At least one modifier key (⌃⌥⇧⌘) is required. Esc and Tab cannot be used.",
      "숨김": "Hide",
      "쓰려는 모델을 하나 이상 선택하세요. 고른 모델만 공급자에 저장됩니다.": "Select at least one model you want to use. Only the chosen models are saved to the provider.",
      "아이콘 위치": "Icon position",
      "아이콘·메뉴가 열린 뒤 사라지는 시간": "Time until the icon and menu disappear after opening",
      "아직 확인하지 않음": "Not checked yet",
      "안 숨김": "Never hide",
      "애플": "Apple",
      "애플 번역 시간 초과 · 문단이 많으면 젠챗을 쓰세요": "Apple translation timed out · use ZenChat for many paragraphs",
      "애플 번역 실패 (HTTP {status})": "Apple translation failed (HTTP {status})",
      "애플 번역 언어팩이 필요합니다 · ZenChat Bridge 설정에서 내려받으세요": "Apple translation language pack required · download it in ZenChat Bridge settings",
      "애플 번역 요청이 너무 큽니다": "Apple translation request is too large",
      "애플 번역과 ZenChat Bridge 가 모두 꺼져 있습니다": "Both Apple translation and ZenChat Bridge are off",
      "애플 번역이 아직 준비되지 않았습니다 · 잠시 뒤 다시 시도": "Apple translation is not ready yet · try again later",
      "애플 번역이 요청을 거부했습니다": "Apple translation rejected the request",
      "어둡게 / 밝게 보기": "Dark / light view",
      "어둡게 보기": "Dark mode",
      "언어팩 필요 · ZenChat Bridge 설정에서 내려받기": "Language pack required · download in ZenChat Bridge settings",
      "없음": "None",
      "없음 · 레이어 우하단을 드래그하면 자동 저장됩니다.": "None · drag the bottom-right corner of the layer to save automatically.",
      "엔진을 저장하면 적용됩니다": "Saved engine applies immediately",
      "엣지": "Edge",
      "엣지 번역 실패 (HTTP {status})": "Edge translation failed (HTTP {status})",
      "엣지 번역 응답이 이상합니다": "Unexpected Edge translation response",
      "연결 확인": "Check connection",
      "연결됨": "Connected",
      "연결됨 · 모델 {n}개": "Connected · {n} model(s)",
      "예: OpenRouter, 사내 LLM": "e.g. OpenRouter, internal LLM",
      "오른쪽은 네이티브 메뉴와 겹칠 수 있습니다.": "Right side may overlap the native menu.",
      "요청이 몰렸습니다 · 잠시 뒤 다시 시도": "Too many requests · try again later",
      "용어집": "Glossary",
      "용어집을 저장하면 다음 번역부터 적용됩니다": "Saved glossary applies from the next translation",
      "우클릭 시 ••• 아이콘 표시": "Show ••• icon on right-click",
      "우클릭한 열을 창 폭에 맞춰 확대합니다. page-zoom 스크립트가 없으면 실행 시 안내합니다.": "Scales the right-clicked column to fit the window width. If the page-zoom script is missing, it tells you when run.",
      "우하단 드래그로 크기 조절": "Drag the bottom-right corner to resize",
      "원문 ": "Original ",
      "원문 대조 표시": "Original check marks",
      "원문 보기": "Show original",
      "원문 복원": "Restore original",
      "원문 복원됨": "Original restored",
      "원문 언어": "Source language",
      "원문 언어는 자동으로 감지합니다. 기본값은 한국어이며, 저장하면 메뉴 라벨과 번역 결과에 바로 적용됩니다.": "The source language is detected automatically. The default is Korean; saving applies immediately to the menu label and translation results.",
      "원문 툴팁과 함께 번역합니다.": "Translates with the original text in a tooltip.",
      "원문과 대조 권장 · 부정어나 숫자가 빠졌을 수 있습니다": "Check against original · negation or numbers may be missing",
      "응답 이상": "Unexpected response",
      "응답이 없습니다 · 잠시 뒤 다시 시도하세요": "No response · try again later",
      "이 공급자에게만 저장됩니다. 키가 필요 없는 로컬 서버는 비워 둡니다.": "Stored only for this provider. Leave blank for local servers that don't need a key.",
      "이 열 확대": "Zoom this column",
      "이 열 확대 (Page Zoom 필요)": "Zoom this column (Page Zoom required)",
      "이 열 확대 / 해제": "Zoom / unzoom this column",
      "이미 \"{name}\"에 쓰는 키입니다 · 다른 키를 고르세요": "\"{name}\" already uses this key · choose another key",
      "인증 실패 ({status}) · API 키를 확인하세요": "Authentication failed ({status}) · check the API key",
      "인페이지 레이어 + 새 창.": "In-page layer + new window.",
      "일부만 번역됨 · 하단 바에서 복원": "Partially translated · restore from the bottom bar",
      "읽기 모드": "Reader mode",
      "읽기 모드 닫기": "Close reader mode",
      "읽기 모드 열기 / 닫기": "Open / close reader mode",
      "읽기 모드로 보기": "View in reader mode",
      "입력창에 커서가 있을 때는 동작하지 않습니다. 사이트가 먼저 가로챈 키는 동작하지 않을 수 있습니다.": "Does not work while the cursor is in an input field. Keys captured first by the site may not work.",
      "자동": "Auto",
      "자동 (문단마다 원문 언어 감지)": "Auto (detect source language per paragraph)",
      "자동 번역할 사이트 주소": "Site address to auto-translate",
      "자동 숨김": "Auto hide",
      "저장": "Save",
      "저장된 모델 {n}개": "Saved models ({n})",
      "저장된 모델 목록": "Saved model list",
      "저장됨: {w} × {h} · 레이어 우하단 드래그로 갱신": "Saved: {w} × {h} · drag the layer's bottom-right corner to update",
      "저장했습니다 · {name}에도 함께 쓰입니다(같이 동작할 수 있음)": "Saved · also used by {name} (both may run together)",
      "전역 저장 실패 · 이 사이트에만 적용": "Global save failed · applies to this site only",
      "젠챗": "ZenChat",
      "준비 중 · 잠시 뒤 다시 확인": "Preparing · check again later",
      "준비됨 · 기기 내 번역": "Ready · on-device translation",
      "중단": "Stop",
      "지우기": "Clear",
      "진입 아이콘": "Entry icon",
      "추가": "Add",
      "취소": "Cancel",
      "커서 오른쪽": "Right of cursor",
      "커서 왼쪽 (기본)": "Left of cursor (default)",
      "컨텍스트 메뉴 설정": "Context menu settings",
      "클릭: iOS UA 전환 안내": "Click: iOS UA switch guide",
      "클릭한 뒤 새 키를 누르세요": "Click, then press a new key",
      "파파고": "Papago",
      "파파고 번역 실패 (HTTP {status})": "Papago translation failed (HTTP {status})",
      "파파고 요청을 만들지 못했습니다": "Could not create Papago request",
      "파파고 응답이 없습니다 · 잠시 뒤 다시 시도": "No Papago response · try again later",
      "파파고 응답이 이상합니다": "Unexpected Papago response",
      "파파고에 연결하지 못했습니다": "Could not connect to Papago",
      "페이지 로드 중 · 단축키 준비 중": "Loading page · preparing shortcuts",
      "페이지 로드 중 · 잠시 후 단축키가 준비됩니다": "Loading page · shortcuts will be ready shortly",
      "편집": "Edit",
      "표시": "Show",
      "표시 언어": "Display language",
      "표시 언어를 저장하면 적용됩니다": "Saved display language applies immediately",
      "품질 보조": "Quality helpers",
      "필수": "Required",
      "한 줄에 \"원문=번역\". 값이 비면 원문 유지(번역 금지). 제품명·전문용어가 문단마다 달라지는 것을 막습니다.": "One \"source=translation\" per line. Empty value keeps the original (no translation). Prevents product names and technical terms from varying between paragraphs.",
      "한국어 (기본)": "Korean (default)",
      "한국어 모드 — 기존 조사 교정ㆍ상대 시간 표기ㆍ이미 한국어인 문단 건너뛰기가 적용됩니다.": "Korean mode — existing particle correction, relative time formatting, and skipping Korean paragraphs are enabled.",
      "한국어만": "Korean only",
      "현재 사이트 추가": "Add current site",
      "현재 사이트: {host}": "Current site: {host}",
      "확대 해제": "Unzoom",
      "확인": "Check",
      "확인 중…": "Checking…",
      "휴대폰과 연결되어 있지 않습니다": "Not connected to the phone",
      "휴대폰에서 Zen이 꺼져 있습니다": "Zen is off on the phone",
    },
    ja: {
      " (가로)": "（横向き）",
      " (같이 보기)": "（並べて表示）",
      " (표시 {h})": "（表示 {h}）",
      " · 설정에서 공급자 주소·API 키·모델을 확인하세요": " · 設定でプロバイダーの URL・API キー・モデルを確認してください",
      " · 설정에서 구글·엣지로 바꿀 수 있습니다": " · 設定で Google・Edge に切り替えられます",
      " · 설정에서 구글로 바꿀 수 있습니다": " · 設定で Google に切り替えられます",
      " · 설정에서 엣지로 바꿀 수 있습니다": " · 設定で Edge に切り替えられます",
      " · 설정에서 젠챗·구글로 바꿀 수 있습니다": " · 設定で ZenChat・Google に切り替えられます",
      " · 확인 {n}": " · 要確認 {n}",
      " — {lang} 미지원": " — {lang} 非対応",
      " — 한국어만 지원": " — 韓国語のみ",
      " 여는 중…": " を開いています…",
      " 이 공급자와 모델 {n}개가 목록에서 빠지고, 기본 엔진으로 쓰는 중이면 구글로 바뀌고 사이트별 지정도 해제됩니다.": " このプロバイダーと {n} 個のモデルが一覧から削除され、既定のエンジンとして使用中の場合は Google に切り替わり、サイトごとの指定も解除されます。",
      " 형식의 선택 항목으로 각각 나옵니다.": " 形式の選択肢として個別に表示されます。",
      ")를 쓰는 서버를 추가합니다. 불러온 모델 목록에서 쓸 모델을 골라 공급자에 저장합니다.": "）を使うサーバーを追加します。取得したモデル一覧から使うモデルを選び、プロバイダーに保存します。",
      "+ 공급자 추가": "＋ プロバイダーを追加",
      "0개 선택": "0 個選択",
      "10초": "10 秒",
      "3초": "3 秒",
      "480~1200px · 읽기 모드 본문에만 적용": "480～1200px · リーダーモードの本文にのみ適用",
      "6초 (기본)": "6 秒（既定）",
      "API 주소": "API URL",
      "API 주소 없음": "API URL なし",
      "API 주소를 입력하세요": "API URL を入力してください",
      "API 키": "API キー",
      "API 키 숨김": "API キーを隠す",
      "API 키 표시": "API キーを表示",
      "Apple 번역 서버와 언어팩 상태를 확인합니다.": "Apple 翻訳サーバーと言語パックの状態を確認します。",
      "Apple 번역 주소": "Apple 翻訳 URL",
      "Apple 번역이 꺼져 있습니다": "Apple 翻訳がオフになっています",
      "Beam=Beam\nLuna=루나\nrate limit=속도 제한": "Beam=Beam\nLuna=ルナ\nrate limit=レート制限",
      "Beam·Playwright·Cloudflare 같은 이름이 음차되거나 번역되는 것을 막습니다. `도메인|원문=번역` 은 그 사이트에서만 적용됩니다. 필요 없는 줄은 지우세요.": "Beam・Playwright・Cloudflare などの名前が音訳・翻訳されるのを防ぎます。`domain|原文=訳文` はそのサイトでのみ適用されます。不要な行は削除してください。",
      "Chrome 번역과 같은 Google 번역 서비스로 문단을 보냅니다. 키·설치가 필요 없지만 비공식 엔드포인트라 예고 없이 막힐 수 있습니다.": "Chrome の翻訳と同じ Google 翻訳サービスで段落を送信します。キーやインストールは不要ですが、非公式エンドポイントのため予告なく使えなくなることがあります。",
      "OpenAI 호환 API(": "OpenAI 互換 API（",
      "OpenAI 호환 공급자": "OpenAI 互換プロバイダー",
      "Page Zoom 스크립트가 필요합니다": "Page Zoom スクリプトが必要です",
      "Safari 설정→고급→개발자용 메뉴 표시→사용자 에이전트→Safari iOS→새로고침": "Safari 設定→詳細→Web 開発者用機能を表示→ユーザーエージェント→Safari iOS→再読み込み",
      "Userscripts 확장 권한이 필요합니다 (GM.xmlHttpRequest)": "Userscripts 拡張機能の権限が必要です（GM.xmlHttpRequest）",
      "ZenChat Bridge 가 요청을 거부했습니다": "ZenChat Bridge がリクエストを拒否しました",
      "ZenChat Bridge 안의 Apple 번역(8794)입니다. 맥 안에서 번역하고 본문이 밖으로 나가지 않습니다.": "ZenChat Bridge 内の Apple 翻訳（8794）です。Mac 内で翻訳し、本文は外部に出ません。",
      "ZenChat Bridge 안의 Apple 번역(8794)입니다. 맥 안에서 번역하고 본문이 밖으로 나가지 않습니다. 꺼져 있으면 젠챗(8793)으로 조용히 넘어갑니다. 루프백(http)만 허용.": "ZenChat Bridge 内の Apple 翻訳（8794）です。Mac 内で翻訳し、本文は外部に出ません。オフの場合は ZenChat（8793）に自動的に切り替わります。ループバック（http）のみ許可。",
      "ZenChat Bridge 요청을 만들지 못했습니다": "ZenChat Bridge リクエストを作成できませんでした",
      "ZenChat Bridge 주소": "ZenChat Bridge URL",
      "ZenChat Bridge(맥 앱)가 꺼져 있습니다": "ZenChat Bridge（Mac アプリ）がオフになっています",
      "https 또는 루프백 http 주소만 쓸 수 있습니다": "https またはループバック http URL のみ使用できます",
      "https 또는 루프백 http(localhost, 127.0.0.1, [::1])만 허용합니다.": "https またはループバック http（localhost、127.0.0.1、[::1]）のみ許可されます。",
      "iPad 11 크기": "iPad 11 サイズ",
      "iPad 13 크기": "iPad 13 サイズ",
      "iPad mini 크기": "iPad mini サイズ",
      "iPhone Plus 크기": "iPhone Plus サイズ",
      "iPhone Pro Max 크기": "iPhone Pro Max サイズ",
      "iPhone Pro 크기": "iPhone Pro サイズ",
      "iPhone SE 크기": "iPhone SE サイズ",
      "iPhone 크기": "iPhone サイズ",
      "page-zoom 배율 초기화": "page-zoom 倍率リセット",
      "page-zoom 페이지 축소": "page-zoom ページ縮小",
      "page-zoom 페이지 확대": "page-zoom ページ拡大",
      "selection-popbar 선택 팝바": "selection-popbar 選択ポップバー",
      "{host} 은(는) 이미 목록에 있습니다": "{host} はすでに一覧にあります",
      "{host} 추가됨 · 저장을 눌러 적용": "{host} を追加しました · 保存を押して適用",
      "{lang} 모드 — 한국어 전용 후처리(조사 교정ㆍ한국어 문단 건너뛰기)는 꺼집니다. 이미 {lang}인 문단은 원문을 유지합니다.": "{lang} モード — 韓国語専用の後処理（助詞の補正・韓国語段落のスキップ）はオフになります。すでに {lang} の段落は原文のまま保持します。",
      "{lang} 미지원": "{lang} 非対応",
      "{lang}로 번역": "{lang}に翻訳",
      "{lang}로 번역 (같이 보기)": "{lang}に翻訳（並べて表示）",
      "{lang}로 번역 / 원문 복원": "{lang}に翻訳 / 原文に戻す",
      "{msg} · 일부만 번역됨": "{msg} · 一部のみ翻訳",
      "{name} (기본)": "{name}（既定）",
      "{name} - {model} 모델로 번역합니다. 문단이 이 공급자 서버({url})로 전송됩니다. 주소·API 키·모델은 아래 OpenAI 호환 공급자 섹션에서 편집합니다.": "{name} - {model} モデルで翻訳します。段落はこのプロバイダーのサーバー（{url}）に送信されます。URL・API キー・モデルは下の OpenAI 互換プロバイダーのセクションで編集します。",
      "{name} API 주소가 없습니다 · 설정에서 주소를 입력하세요": "{name} の API URL がありません · 設定で URL を入力してください",
      "{name} API 키를 확인하세요 ({status})": "{name} の API キーを確認してください（{status}）",
      "{name} 모델을 찾을 수 없습니다 · 설정에서 모델을 불러와 선택하세요": "{name} のモデルが見つかりません · 設定でモデルを読み込んで選択してください",
      "{name} 번역 실패 (HTTP {status})": "{name} の翻訳に失敗しました（HTTP {status}）",
      "{name} 번역 실패: {msg}": "{name} の翻訳に失敗しました：{msg}",
      "{name} 삭제 대기 · 저장을 눌러 적용": "{name} の削除待ち · 保存を押して適用",
      "{name} 삭제됨 · 저장을 눌러 적용": "{name} を削除しました · 保存を押して適用",
      "{name} 서버에 연결할 수 없습니다 · 주소와 네트워크를 확인하세요": "{name} サーバーに接続できません · URL とネットワークを確認してください",
      "{name} 요청을 만들지 못했습니다": "{name} リクエストを作成できませんでした",
      "{name} 응답이 없습니다 · 잠시 뒤 다시 시도하세요": "{name} からの応答がありません · しばらくしてから再試行してください",
      "{name} 저장됨 · 저장을 눌러 적용": "{name} を保存しました · 保存を押して適用",
      "{name} 추가됨 · 저장을 눌러 적용": "{name} を追加しました · 保存を押して適用",
      "{name}를 삭제할까요?": "{name} を削除しますか？",
      "{name}에도 쓰이는 키입니다.": "{name} でも使われているキーです。",
      "{name}에서 모델 목록을 불러오는 중…": "{name} からモデル一覧を読み込み中…",
      "{name}은(는) {lang} 번역을 지원하지 않습니다 · 설정에서 다른 엔진을 고르세요": "{name} は {lang} 翻訳に対応していません · 設定で別のエンジンを選んでください",
      "{n}개": "{n} 個",
      "{n}개 모델을 불러왔습니다 · 쓸 모델을 선택하세요": "{n} 個のモデルを読み込みました · 使うモデルを選択してください",
      "{n}개 선택": "{n} 個選択",
      "{site} 번역 엔진": "{site} の翻訳エンジン",
      "{site} 삭제됨 · 저장을 눌러 적용": "{site} を削除しました · 保存を押して適用",
      "{site} 엔진 저장 대기 · 저장을 눌러 적용": "{site} のエンジンは保存待ちです · 保存を押して適用",
      "가로 ⟳": "横向き ⟳",
      "같은 문단은 다시 보내지 않습니다. 원문 복원 뒤 재번역이 즉시 끝나고 요청 제한도 줄어듭니다.": "同じ段落は再送信しません。原文に戻して再翻訳するとすぐに完了し、リクエスト制限も減ります。",
      "같은 이름의 공급자가 이미 있습니다": "同じ名前のプロバイダーがすでにあります",
      "같이 보기 번역": "並べて翻訳",
      "공급자": "プロバイダー",
      "공급자 이름": "プロバイダー名",
      "공급자 이름 - 모델": "プロバイダー名 - モデル",
      "공급자 이름을 입력하세요": "プロバイダー名を入力してください",
      "공급자 추가": "プロバイダーを追加",
      "공급자 편집": "プロバイダーを編集",
      "공급자는 최대 {n}개까지 추가할 수 있습니다": "プロバイダーは最大 {n} 個まで追加できます",
      "공급자를 추가하고 쓸 모델을 고르면 번역 엔진에서 공급자와 모델을 차례로 선택할 수 있습니다.": "プロバイダーを追加して使うモデルを選ぶと、翻訳エンジンでプロバイダーとモデルを順に選択できます。",
      "구글": "Google",
      "구글 (기본)": "Google（既定）",
      "구글 번역 실패 (HTTP {status})": "Google 翻訳に失敗しました（HTTP {status}）",
      "구글 번역 응답이 이상합니다": "Google 翻訳の応答が不正です",
      "기본 (전역 엔진)": "既定（グローバルエンジン）",
      "기본 번역 엔진": "既定の翻訳エンジン",
      "기본 엔진": "既定のエンジン",
      "기본 프리셋": "既定のプリセット",
      "기본값": "既定値",
      "기본값으로 되돌림 · 저장을 눌러 적용": "既定値に戻しました · 保存を押して適用",
      "기술 용어 {n}개를 넣었습니다 · 저장하면 다음 번역부터 적용됩니다": "技術用語を {n} 個追加しました · 保存すると次の翻訳から適用されます",
      "기술 용어 넣기": "技術用語を挿入",
      "기술 용어가 이미 모두 들어 있습니다": "技術用語はすでにすべて含まれています",
      "끄면 ⌥(Option)+우클릭으로만 메뉴를 엽니다. (우클릭 즉시 메뉴는 네이티브 메뉴에 가려짐)": "オフにすると ⌥(Option)＋右クリックでのみメニューを開きます。（右クリック直後のメニューはネイティブメニューに隠れます）",
      "끄면 메뉴에서 번역 항목을 숨깁니다. 번역된 동안에는 원문 복원이 대신 표시됩니다.": "オフにするとメニューから翻訳項目を隠します。翻訳中は代わりに原文に戻すが表示されます。",
      "내장 엔진과 추가한 공급자의 모델 중에서 하나를 고릅니다. 공급자별 모델은 ": "内蔵エンジンと追加したプロバイダーのモデルから 1 つ選びます。プロバイダーのモデルは ",
      "네이버 파파고 웹 번역으로 문단을 보냅니다. 키·설치가 필요 없지만 웹페이지가 쓰는 비공식 경로라 예고 없이 막힐 수 있습니다.": "Naver Papago の Web 翻訳で段落を送信します。キーやインストールは不要ですが、非公式な経路のため予告なく使えなくなることがあります。",
      "누르세요…": "キーを押してください…",
      "다시 시도": "再試行",
      "단축키": "ショートカット",
      "단축키 기본값": "ショートカットの既定値",
      "단축키 변경 취소": "ショートカットの変更をキャンセルしました",
      "단축키 사용": "ショートカットを使用",
      "단축키를 기본값으로 되돌림 · 저장을 눌러 적용": "ショートカットを既定値に戻しました · 保存を押して適用",
      "단축키를 바꿨습니다 · 저장을 눌러 적용": "ショートカットを変更しました · 保存を押して適用",
      "닫기": "閉じる",
      "데스크탑판!": "デスクトップ版！",
      "데스크탑판으로 보임 · 개발자용 메뉴 → iOS UA 후 새로고침": "デスクトップ版が表示されています · 開発者用メニュー → iOS UA の後に再読み込み",
      "등록된 공급자가 없습니다": "登録されたプロバイダーはありません",
      "등록된 공급자가 없습니다 · 설정에서 공급자를 추가하세요": "登録されたプロバイダーがありません · 設定でプロバイダーを追加してください",
      "등록된 사이트가 없습니다.": "登録されたサイトはありません。",
      "마우스 커서가 있는 열을 기준으로 합니다. page-zoom 스크립트가 없으면 필요한 스크립트를 안내합니다.": "マウスカーソルがある列を基準にします。page-zoom スクリプトがない場合は必要なスクリプトを案内します。",
      "맥 앱·휴대폰이 필요 없습니다. 번역할 문단이 Microsoft Edge 번역 서비스로 전송됩니다.": "Mac アプリやスマホは不要です。翻訳する段落は Microsoft Edge 翻訳サービスに送信されます。",
      "맥 앱과 휴대폰의 연결 상태를 확인합니다.": "Mac アプリとスマホの接続状態を確認します。",
      "맥 앱에 연결할 수 없습니다": "Mac アプリに接続できません",
      "맥 앱이 켜져 있어야 합니다. 휴대폰이 같은 와이파이에 있고 Zen이 켜져 있어야 번역됩니다.": "Mac アプリが起動している必要があります。スマホが同じ Wi-Fi にあり、Zen がオンの場合に翻訳されます。",
      "맥 앱이 켜져 있어야 합니다. 휴대폰이 같은 와이파이에 있고 Zen이 켜져 있어야 번역됩니다. 루프백(http)만 허용.": "Mac アプリが起動している必要があります。スマホが同じ Wi-Fi にあり、Zen がオンの場合に翻訳されます。ループバック（http）のみ許可。",
      "맥만 켜짐 · 폰 연결 없음": "Mac のみ起動 · スマホ接続なし",
      "메뉴 항목": "メニュー項目",
      "메뉴와 설정 화면에 표시할 언어입니다. 번역 결과 언어는 `번역 언어`에서 따로 고릅니다.": "メニューと設定画面に表示する言語です。翻訳結果の言語は「翻訳言語」で別に選びます。",
      "모델": "モデル",
      "모델 {n}개 선택됨": "{n} 個のモデルを選択中",
      "모델 다시 불러오기": "モデルを再読み込み",
      "모델 목록 불러오는 중": "モデル一覧を読み込み中",
      "모델 목록을 불러오지 못했습니다": "モデル一覧を読み込めませんでした",
      "모델 목록을 불러온 뒤 이 공급자에서 쓸 모델을 직접 고릅니다. 불러오기 전에는 선택된 모델이 없습니다.": "モデル一覧を読み込んでから、このプロバイダーで使うモデルを選びます。読み込む前は選択されたモデルはありません。",
      "모델 목록이 비어 있습니다": "モデル一覧が空です",
      "모델 불러오기": "モデルを読み込む",
      "모델 없음 · 편집에서 모델을 추가하세요": "モデルなし · 編集でモデルを追加してください",
      "모델은 최대 50개까지 선택할 수 있습니다": "モデルは最大 50 個まで選択できます",
      "모델은 최대 50개까지 저장할 수 있습니다": "モデルは最大 50 個まで保存できます",
      "모델을 불러올 수 없습니다": "モデルを読み込めません",
      "모델을 불러와 선택하세요": "モデルを読み込んで選択してください",
      "모델을 선택하세요": "モデルを選択してください",
      "모델을 하나 이상 선택하세요": "モデルを 1 つ以上選択してください",
      "모바일 레이어를 열 때 적용되는 크기": "モバイルレイヤーを開くときのサイズ",
      "모바일 새 창 안에서는 동작하지 않습니다.": "モバイル新ウィンドウ内では動作しません。",
      "모바일 창": "モバイルウィンドウ",
      "모바일 창으로 보기": "モバイルウィンドウで表示",
      "모바일 템플릿으로 보임": "モバイルテンプレートで表示中",
      "모바일판": "モバイル版",
      "목록 다시 불러오기": "一覧を再読み込み",
      "목록에 있는 사이트에 들어가면 {lang}로 자동 번역합니다. 하위 도메인 포함(reddit.com → old.reddit.com). 사이트마다 엔진을 따로 고를 수 있고, 지정하지 않으면 기본 번역 엔진(전역)을 씁니다. 저장 후 새로고침부터 적용됩니다.": "一覧のサイトを開くと {lang} に自動翻訳します。サブドメインを含みます（reddit.com → old.reddit.com）。サイトごとにエンジンを個別に選べ、指定がなければ既定の翻訳エンジン（グローバル）を使います。保存後に再読み込みすると適用されます。",
      "문단당 약 1.4초입니다(40문단 55초). 짧은 글·문단 번역에 알맞고, 긴 글은 젠챗이 빠릅니다. 서버는 한 번에 한 요청만 처리합니다.": "1 段落あたり約 1.4 秒です（40 段落で 55 秒）。短い文章や段落の翻訳に適しており、長文は ZenChat が速いです。サーバーは 1 回に 1 リクエストのみ処理します。",
      "밝게 보기": "ライト表示",
      "번역 대상 언어": "翻訳先言語",
      "번역 대상 언어를 저장하면 적용됩니다": "翻訳先言語を保存すると適用されます",
      "번역 실패 (HTTP {status})": "翻訳に失敗しました（HTTP {status}）",
      "번역 실패: {msg}": "翻訳に失敗しました：{msg}",
      "번역 언어": "翻訳言語",
      "번역 엔진": "翻訳エンジン",
      "번역 엔진 주소를 저장하면 적용됩니다": "翻訳エンジンの URL を保存すると適用されます",
      "번역 응답 개수가 맞지 않습니다": "翻訳応答の数が一致しません",
      "번역 응답이 없습니다 · 잠시 뒤 다시 시도": "翻訳応答がありません · しばらくしてから再試行してください",
      "번역 중…": "翻訳中…",
      "번역 중… {done}/{total} · {engine}": "翻訳中… {done}/{total} · {engine}",
      "번역 캐시": "翻訳キャッシュ",
      "번역됨": "翻訳完了",
      "번역됨 ({n}건 원문 유지)": "翻訳完了（{n} 件は原文のまま）",
      "번역을 중단했습니다": "翻訳を停止しました",
      "번역이 진행 중일 때는 동작하지 않습니다.": "翻訳の進行中は動作しません。",
      "번역이 취소되었습니다": "翻訳がキャンセルされました",
      "번역할 내용 없음": "翻訳する内容がありません",
      "본문 폭": "本文の幅",
      "본문만 추려 전체 화면으로 보여 줍니다.": "本文だけを抽出して全画面で表示します。",
      "본문을 찾지 못했습니다": "本文が見つかりませんでした",
      "부정어나 숫자가 빠진 문단에 점선 밑줄을 긋습니다. 텍스트는 고치지 않습니다.": "否定語や数字が抜けている可能性がある段落に点線の下線を引きます。テキストは変更しません。",
      "불러오는 중…": "読み込み中…",
      "불러온 모델 {n}개": "読み込んだモデル {n} 個",
      "불러온 모델 목록": "読み込んだモデル一覧",
      "빈 화면이면 차단 사이트 → 새 창으로 열기 이용": "真っ白な場合は埋め込みをブロックするサイトです → 新しいウィンドウで開くを使用",
      "사용자 설정 크기": "カスタムサイズ",
      "사이트 라벨 {n}개를 넣었습니다 · 해당 사이트에서만 적용됩니다": "サイトラベルを {n} 個追加しました · 該当サイトでのみ適用されます",
      "사이트 라벨 넣기": "サイトラベルを挿入",
      "사이트 라벨이 이미 모두 들어 있습니다": "サイトラベルはすでにすべて含まれています",
      "사이트 자동 번역": "サイト自動翻訳",
      "사이트 주소를 확인하세요 · 예: reddit.com": "サイトのアドレスを確認してください · 例：reddit.com",
      "사이트는 최대 50개까지 넣을 수 있습니다": "サイトは最大 50 個まで追加できます",
      "사이트별로 상태를 기억합니다.": "サイトごとに状態を記憶します。",
      "삭제": "削除",
      "새 단축키를 누르세요 · Esc 취소": "新しいショートカットキーを押してください · Esc でキャンセル",
      "새 창 열기 실패 (팝업 허용 확인)": "新しいウィンドウを開けませんでした（ポップアップ許可を確認してください）",
      "새 창 열기 차단됨 (팝업 허용 확인)": "新しいウィンドウがブロックされました（ポップアップ許可を確認してください）",
      "새 창으로 열기": "新しいウィンドウで開く",
      "서버에 연결할 수 없습니다": "サーバーに接続できません",
      "선택": "任意",
      "선택한 모델 {n}개가 이 공급자에 저장됩니다.": "選択した {n} 個のモデルがこのプロバイダーに保存されます。",
      "선택한 목적 언어 미지원 · {reason} — 현재 엔진({engine})은(는) {lang} 번역을 지원하지 않습니다. GoogleㆍEdgeㆍPapagoㆍOpenAI 호환 공급자 중 하나를 고르세요.": "選択した翻訳先言語は非対応です · {reason} — 現在のエンジン（{engine}）は {lang} 翻訳に対応していません。Google・Edge・Papago・OpenAI 互換プロバイダーのいずれかを選んでください。",
      "설정": "設定",
      "설정 열기": "設定を開く",
      "설정 저장 실패": "設定の保存に失敗しました",
      "설정 저장됨": "設定を保存しました",
      "세로 ⟳": "縦向き ⟳",
      "속도": "速度",
      "수정키(⌃⌥⇧⌘) 하나 이상이 필요합니다. Esc·Tab은 쓸 수 없습니다.": "修飾キー（⌃⌥⇧⌘）が 1 つ以上必要です。Esc・Tab は使用できません。",
      "숨김": "非表示",
      "쓰려는 모델을 하나 이상 선택하세요. 고른 모델만 공급자에 저장됩니다.": "使うモデルを 1 つ以上選択してください。選んだモデルだけがプロバイダーに保存されます。",
      "아이콘 위치": "アイコンの位置",
      "아이콘·메뉴가 열린 뒤 사라지는 시간": "アイコン・メニューが開いてから消えるまでの時間",
      "아직 확인하지 않음": "まだ確認していません",
      "안 숨김": "非表示にしない",
      "애플": "Apple",
      "애플 번역 시간 초과 · 문단이 많으면 젠챗을 쓰세요": "Apple 翻訳がタイムアウトしました · 段落が多い場合は ZenChat を使ってください",
      "애플 번역 실패 (HTTP {status})": "Apple 翻訳に失敗しました（HTTP {status}）",
      "애플 번역 언어팩이 필요합니다 · ZenChat Bridge 설정에서 내려받으세요": "Apple 翻訳の言語パックが必要です · ZenChat Bridge の設定からダウンロードしてください",
      "애플 번역 요청이 너무 큽니다": "Apple 翻訳リクエストが大きすぎます",
      "애플 번역과 ZenChat Bridge 가 모두 꺼져 있습니다": "Apple 翻訳と ZenChat Bridge がどちらもオフになっています",
      "애플 번역이 아직 준비되지 않았습니다 · 잠시 뒤 다시 시도": "Apple 翻訳はまだ準備ができていません · しばらくしてから再試行してください",
      "애플 번역이 요청을 거부했습니다": "Apple 翻訳がリクエストを拒否しました",
      "어둡게 / 밝게 보기": "ダーク / ライト表示",
      "어둡게 보기": "ダーク表示",
      "언어팩 필요 · ZenChat Bridge 설정에서 내려받기": "言語パックが必要です · ZenChat Bridge の設定からダウンロード",
      "없음": "なし",
      "없음 · 레이어 우하단을 드래그하면 자동 저장됩니다.": "なし · レイヤーの右下をドラッグすると自動保存されます。",
      "엔진을 저장하면 적용됩니다": "エンジンを保存すると適用されます",
      "엣지": "Edge",
      "엣지 번역 실패 (HTTP {status})": "Edge 翻訳に失敗しました（HTTP {status}）",
      "엣지 번역 응답이 이상합니다": "Edge 翻訳の応答が不正です",
      "연결 확인": "接続確認",
      "연결됨": "接続済み",
      "연결됨 · 모델 {n}개": "接続済み · モデル {n} 個",
      "예: OpenRouter, 사내 LLM": "例：OpenRouter、社内 LLM",
      "오른쪽은 네이티브 메뉴와 겹칠 수 있습니다.": "右側はネイティブメニューと重なることがあります。",
      "요청이 몰렸습니다 · 잠시 뒤 다시 시도": "リクエストが集中しています · しばらくしてから再試行してください",
      "용어집": "用語集",
      "용어집을 저장하면 다음 번역부터 적용됩니다": "用語集を保存すると次の翻訳から適用されます",
      "우클릭 시 ••• 아이콘 표시": "右クリック時に ••• アイコンを表示",
      "우클릭한 열을 창 폭에 맞춰 확대합니다. page-zoom 스크립트가 없으면 실행 시 안내합니다.": "右クリックした列をウィンドウ幅に合わせて拡大します。page-zoom スクリプトがない場合は実行時に案内します。",
      "우하단 드래그로 크기 조절": "右下をドラッグしてサイズを変更",
      "원문 ": "原文 ",
      "원문 대조 표시": "原文照合マーク",
      "원문 보기": "原文を表示",
      "원문 복원": "原文に戻す",
      "원문 복원됨": "原文に戻しました",
      "원문 언어": "原文言語",
      "원문 언어는 자동으로 감지합니다. 기본값은 한국어이며, 저장하면 메뉴 라벨과 번역 결과에 바로 적용됩니다.": "原文言語は自動で検出します。既定値は韓国語で、保存するとメニューラベルと翻訳結果にすぐ適用されます。",
      "원문 툴팁과 함께 번역합니다.": "原文のツールチップと一緒に翻訳します。",
      "원문과 대조 권장 · 부정어나 숫자가 빠졌을 수 있습니다": "原文と照合してください · 否定語や数字が抜けている可能性があります",
      "응답 이상": "応答が不正です",
      "응답이 없습니다 · 잠시 뒤 다시 시도하세요": "応答がありません · しばらくしてから再試行してください",
      "이 공급자에게만 저장됩니다. 키가 필요 없는 로컬 서버는 비워 둡니다.": "このプロバイダーにのみ保存されます。キーが不要なローカルサーバーは空欄にします。",
      "이 열 확대": "この列を拡大",
      "이 열 확대 (Page Zoom 필요)": "この列を拡大（Page Zoom が必要）",
      "이 열 확대 / 해제": "この列を拡大 / 解除",
      "이미 \"{name}\"에 쓰는 키입니다 · 다른 키를 고르세요": "すでに「{name}」で使われているキーです · 別のキーを選んでください",
      "인증 실패 ({status}) · API 키를 확인하세요": "認証に失敗しました（{status}）· API キーを確認してください",
      "인페이지 레이어 + 새 창.": "ページ内レイヤー＋新しいウィンドウ。",
      "일부만 번역됨 · 하단 바에서 복원": "一部のみ翻訳 · 下部バーから復元",
      "읽기 모드": "リーダーモード",
      "읽기 모드 닫기": "リーダーモードを閉じる",
      "읽기 모드 열기 / 닫기": "リーダーモードを開く / 閉じる",
      "읽기 모드로 보기": "リーダーモードで表示",
      "입력창에 커서가 있을 때는 동작하지 않습니다. 사이트가 먼저 가로챈 키는 동작하지 않을 수 있습니다.": "入力欄にカーソルがあるときは動作しません。サイトが先に横取りしたキーは動作しないことがあります。",
      "자동": "自動",
      "자동 (문단마다 원문 언어 감지)": "自動（段落ごとに原文言語を検出）",
      "자동 번역할 사이트 주소": "自動翻訳するサイトのアドレス",
      "자동 숨김": "自動非表示",
      "저장": "保存",
      "저장된 모델 {n}개": "保存済みのモデル {n} 個",
      "저장된 모델 목록": "保存済みのモデル一覧",
      "저장됨: {w} × {h} · 레이어 우하단 드래그로 갱신": "保存済み：{w} × {h} · レイヤーの右下をドラッグすると更新されます",
      "저장했습니다 · {name}에도 함께 쓰입니다(같이 동작할 수 있음)": "保存しました · {name} でも使われます（同時に動作する場合があります）",
      "전역 저장 실패 · 이 사이트에만 적용": "全体保存に失敗 · このサイトにのみ適用",
      "젠챗": "ZenChat",
      "준비 중 · 잠시 뒤 다시 확인": "準備中 · しばらくしてから再確認してください",
      "준비됨 · 기기 내 번역": "準備完了 · デバイス内翻訳",
      "중단": "停止",
      "지우기": "消去",
      "진입 아이콘": "起動アイコン",
      "추가": "追加",
      "취소": "キャンセル",
      "커서 오른쪽": "カーソルの右",
      "커서 왼쪽 (기본)": "カーソルの左（既定）",
      "컨텍스트 메뉴 설정": "コンテキストメニュー設定",
      "클릭: iOS UA 전환 안내": "クリック：iOS UA 切替案内",
      "클릭한 뒤 새 키를 누르세요": "クリックしてから新しいキーを押してください",
      "파파고": "Papago",
      "파파고 번역 실패 (HTTP {status})": "Papago 翻訳に失敗しました（HTTP {status}）",
      "파파고 요청을 만들지 못했습니다": "Papago リクエストを作成できませんでした",
      "파파고 응답이 없습니다 · 잠시 뒤 다시 시도": "Papago の応答がありません · しばらくしてから再試行してください",
      "파파고 응답이 이상합니다": "Papago の応答が不正です",
      "파파고에 연결하지 못했습니다": "Papago に接続できませんでした",
      "페이지 로드 중 · 단축키 준비 중": "ページを読み込み中 · ショートカットを準備中",
      "페이지 로드 중 · 잠시 후 단축키가 준비됩니다": "ページを読み込み中 · まもなくショートカットが使えます",
      "편집": "編集",
      "표시": "表示",
      "표시 언어": "表示言語",
      "표시 언어를 저장하면 적용됩니다": "表示言語を保存すると適用されます",
      "품질 보조": "品質補助",
      "필수": "必須",
      "한 줄에 \"원문=번역\". 값이 비면 원문 유지(번역 금지). 제품명·전문용어가 문단마다 달라지는 것을 막습니다.": "1 行に「原文=訳文」。値が空なら原文を維持（翻訳禁止）。製品名や専門用語が段落ごとに変わるのを防ぎます。",
      "한국어 (기본)": "韓国語（既定）",
      "한국어 모드 — 기존 조사 교정ㆍ상대 시간 표기ㆍ이미 한국어인 문단 건너뛰기가 적용됩니다.": "韓国語モード — 既存の助詞補正・相対時刻表記・すでに韓国語の段落のスキップが適用されます。",
      "한국어만": "韓国語のみ",
      "현재 사이트 추가": "現在のサイトを追加",
      "현재 사이트: {host}": "現在のサイト：{host}",
      "확대 해제": "拡大を解除",
      "확인": "確認",
      "확인 중…": "確認中…",
      "휴대폰과 연결되어 있지 않습니다": "スマホと接続されていません",
      "휴대폰에서 Zen이 꺼져 있습니다": "スマホで Zen がオフになっています",
    }
  };
  // @@I18N_END
  function cfgUiLang(v) {
    return v === 'en' || v === 'ja' ? v : 'ko';
  }
  // 설정 패널을 편집하는 동안(draft)은 미리보기 언어를 먼저 따른다.
  function uiLang() {
    const d = draft && draft.bridge ? draft.bridge.uiLang : '';
    if (d === 'ko' || d === 'en' || d === 'ja') return d;
    return cfgUiLang(cfg && cfg.bridge ? cfg.bridge.uiLang : 'ko');
  }
  // 키는 한국어 원문 그대로(ko 인라인 원문이 정본). enㆍja 매핑이 없으면 한국어로 폴백한다.
  function tr(key, vars) {
    let s = key;
    const lang = uiLang();
    if (lang !== 'ko' && I18N[lang] && Object.prototype.hasOwnProperty.call(I18N[lang], key)) {
      s = I18N[lang][key];
    }
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? String(vars[k]) : m));
    }
    return s;
  }
  function targetLangName(code) {
    const info = targetLangInfo(code);
    const lang = uiLang();
    return lang === 'en' ? info.en : (lang === 'ja' ? info.ja : info.ko);
  }
  // 배치 상한 — 젠챗은 폰이 1,800자 배치를 업스트림 1회로 보낸다(PLAN_v0.10 §3.2).
  // 구글·엣지는 직접 호출이라 조금 크게 묶어도 된다(실측 40노드/5,850자 200 OK).
  const BATCH_LIMITS = {
    zenchat: { nodes: 24, chars: 1800 },
    // v0.1.53: 구글 배치 확대(40/4,000 → 80/8,000). 요청 수를 절반으로 줄인다.
    // 응답 개수 불일치·실패는 googleOne 이 그룹을 절반으로 쪼개 재시도한다(분할 폭 제한).
    google: { nodes: 80, chars: 8000 },
    edge: { nodes: 80, chars: 8000 },
    papago: { nodes: 40, chars: 4000 },
    // Apple 은 문단당 약 1.4초(실측 40문단 55.7초)다. 90초 타임아웃을 넘기지 않게 20문단/1,800자.
    // 글자 수는 젠챗 상한과 맞춘다 — Apple 이 꺼져 있으면 이 배치를 그대로 젠챗으로 폴백하기 때문이다.
    apple: { nodes: 20, chars: 1800 },
    // OpenAI 호환 공급자 — 문단을 최대 4개/1,200자씩 빈 줄로 묶어 1요청으로 보내고,
    // TR_PARALLEL 2 × OAI_PARALLEL 2 = 최대 4개 묶음 요청을 동시에 보낸다.
    oai: { nodes: 40, chars: 4000 },
  };
  // 그룹 동시 처리 수. 젠챗·파파고는 업스트림이 연속 요청에 민감해 1로 둔다.
  // v0.1.53: 구글 2→4(실측 A/B 후 확정), 엣지도 직접 호출이라 동일 상향.
  const TR_PARALLEL = { google: 4, edge: 4, papago: 1, zenchat: 1, apple: 1, oai: 2 };
  // v0.1.53: 뷰포트 우선 번역(보이는 문단을 1단계로 먼저). 전체 엔진 공통(VIEWPORT_FIRST).
  // 한 배치에 들어가는 짧은 페이지는 쪼개지 않고 기존처럼 1요청으로 끝낸다(translateNodes 참조).
  const VIEWPORT_FIRST = { google: true, edge: true, papago: true, zenchat: true, apple: true, oai: true };
  const WRAP_AT = 7; // 실행 버튼 이 개수 이상이면 2열 그리드로 랩 (높이 증가 차단)
  const CURSOR_INSET = 16; // 메뉴 좌변을 커서 왼쪽으로 파고들게 (가로 이동 최소화)
  // macOS 컨텍스트 메뉴는 **첫 행의 세로 중앙**이 커서에 오도록 열린다(메뉴 위쪽 테두리·여백 포함).
  // 그래서 메뉴 상단은 커서보다 이만큼 위에 있다. 실측 스크린샷 기준 약 23px.
  const MENU_TOP_INSET = 23;

  // ---- 전역 설정 (모든 사이트 공통, GM 저장 / localStorage 폴백) ----
  const CFG_DEFAULT = {
    items: { translate: true, translateSide: true, mobile: true, dark: true, reader: true, smartZoom: true },
    icon: { show: true, side: 'left', hideSec: 6 },
    narrowPx: 720,
    mobile: { preset: 'iphone-pro', custom: null },
    // 번역 엔진: 'google'(기본, Chrome 번역 엔드포인트) | 'edge' | 'papago' | 'zenchat'(맥 앱 → 폰 Zen)
    // | 'apple'(맥 기기 내 번역, ZenChat Bridge 8794) | 'oai:<providerId>:<encodeURIComponent(modelId)>'.
    // 로컬 엔진 주소는 루프백 http만, OpenAI 호환 공급자 주소는 https 또는 루프백 http만 허용한다.
    // oaiProviders: 공급자별 { id, name, url, key, src, models: [] } (기본 빈 목록, 사용자가 추가).
    // glossary: "원문=번역" 한 줄에 하나(값이 비면 원문 유지).
    bridge: {
      engine: ENGINE_DEFAULT, url: BRIDGE_DEFAULT, appleUrl: APPLE_DEFAULT,
      // 번역 목적 언어 코드(TARGET_LANGS). 기본 'ko' — 기존 사용자 동작 불변.
      targetLang: 'ko',
      // UI 표시 언어(UI_LANGS). 기본 'ko'. 목적 언어와 별개.
      uiLang: 'ko',
      oaiProviders: [],
      glossary: '', check: true, cache: true
    },
    // 키보드 단축키 — 전역 ON/OFF + 동작별 바인딩. 바인딩 문자열은
    // `Control+Alt+Shift+Meta+Code` 형식(e.code 기준, 수정키 순서 고정, 누른 것만 포함).
    // Shift 단독 조합은 입력을 방해하므로 허용하지 않는다.
    keys: {
      enable: true,
      map: {
        translate: { on: true, bind: 'Alt+Shift+KeyT' },
        zoom: { on: true, bind: 'Alt+Shift+KeyZ' },
        dark: { on: true, bind: 'Alt+Shift+KeyD' },
        reader: { on: true, bind: 'Alt+Shift+KeyR' },
        mobile: { on: true, bind: 'Alt+Shift+KeyM' },
        settings: { on: true, bind: 'Alt+Shift+Comma' },
      },
    },
    // 사이트 자동 번역: 등록한 호스트에 들어오면 1회 자동으로 한국어 번역한다.
    // 하위 도메인 포함(`reddit.com` → `old.reddit.com`). 소문자·www 없는 호스트만 저장.
    autoSites: [],
    // 사이트별 자동 번역 엔진 override: { 'note.com': 'edge' | 'oai:<providerId>:<enc(modelId)>' }.
    // 없으면 전역 bridge.engine.
    autoSiteEngines: {},
  };

  // 단축키 동작 목록 — id(저장 키) → 메뉴 항목 id. 설정 UI·디스패처가 함께 쓴다.
  const KEY_ACTIONS = [
    { id: 'translate', item: 'page-translate', label: () => tr('{lang}로 번역 / 원문 복원', { lang: targetLangName(targetLang()) }), hint: () => tr('번역이 진행 중일 때는 동작하지 않습니다.') },
    { id: 'zoom', item: 'smart-zoom', label: () => tr('이 열 확대 / 해제'), hint: () => tr('마우스 커서가 있는 열을 기준으로 합니다. page-zoom 스크립트가 없으면 필요한 스크립트를 안내합니다.') },
    { id: 'dark', item: 'dark-mode', label: () => tr('어둡게 / 밝게 보기'), hint: () => '' },
    { id: 'reader', item: 'reader', label: () => tr('읽기 모드 열기 / 닫기'), hint: () => '' },
    { id: 'mobile', item: 'mobile-view', label: () => tr('모바일 창으로 보기'), hint: () => tr('모바일 새 창 안에서는 동작하지 않습니다.') },
    { id: 'settings', item: 'settings', label: () => tr('설정 열기'), hint: () => '' },
  ];
  // 다른 스크립트가 이미 쓰는 조합 — 저장은 허용하되 안내만 한다.
  const KEY_RESERVED = {
    'Alt+Equal': 'page-zoom 페이지 확대',
    'Alt+Minus': 'page-zoom 페이지 축소',
    'Alt+Digit0': 'page-zoom 배율 초기화',
    'Alt+Shift+KeyS': 'selection-popbar 선택 팝바',
  };
  let cfg = cfgDefaults();
  let draft = null; // 설정 패널 편집본 (저장 전)
  let keyCapture = null; // 설정 패널에서 새 키를 기다리는 동작 id

  let on = false;
  let busy = false;
  let cancelled = false;
  let applying = false;
  const orig = new Map();
  let observer = null;
  let hideTimer = 0;
  let scanTimer = 0;
  // -1 = 아직 마우스를 움직인 적 없음(키보드 확대는 화면 중앙을 기준으로 한다).
  let lastX = -1, lastY = -1;
  let skipped = 0;
  let statusTimer = 0; // 완료 후 상태바 자동 숨김
  let statusSuppressed = false; // 설정 패널이 열려 있는 동안 상태바 숨김
  let autoFails = 0;
  let autoTries = 0; // 사이트 자동 번역 — 내용이 아직 없을 때 재시도 횟수
  let autoTimer = 0;
  let sideView = false; // 같이 보기(원문 툴팁) 모드
  const titled = new Set(); // 원문 툴팁 붙인 부모 (복원 시 title 제거용)
  const checked = new Set(); // 원문 대조 표시를 붙인 블록 (복원 시 제거용)
  const checkedTitle = new Map(); // 블록별 원래 title (null = 없었음)

  function log() {
    try {
      console.log.apply(console, ['[GCTX] v' + VERSION].concat([].slice.call(arguments)));
    } catch (e) {}
  }

  // ---- 설정 저장/병합 ----
  function cfgDefaults() {
    return JSON.parse(JSON.stringify(CFG_DEFAULT));
  }

  function cfgClone(o) {
    try { return JSON.parse(JSON.stringify(o)); } catch (e) { return cfgDefaults(); }
  }

  function cfgBool(v, d) {
    return typeof v === 'boolean' ? v : d;
  }

  function cfgNum(v, d, min, max) {
    const n = typeof v === 'number' ? v : parseInt(v, 10);
    if (!isFinite(n)) return d;
    return Math.max(min, Math.min(max, Math.round(n)));
  }

  function cfgPresetId(v) {
    try {
      const id = String(v || '');
      if (id === 'custom') return id;
      return MV_PRESETS.some((p) => p.id === id) ? id : CFG_DEFAULT.mobile.preset;
    } catch (e) { return CFG_DEFAULT.mobile.preset; }
  }

  // 번역 엔진 주소는 **루프백 http 만** 허용한다. 이 스크립트는 페이지 본문을 그 주소로 보내므로
  // 저장된 값을 신뢰해 외부 서버로 흘리면 안 된다(설정은 GM 전역 저장이라 다른 사이트에서도 읽힌다).
  function cfgBridgeUrl(v, fallback) {
    const s = typeof v === 'string' ? v.trim().replace(/\/+$/, '') : '';
    if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d{1,5})?$/.test(s)) return fallback || BRIDGE_DEFAULT;
    return s;
  }

  // 저장된 값이 이상하면 기본(구글)으로 되돌린다.
  // 용어집은 줄바꿈 텍스트로 저장한다(줄 수·길이 상한만 강제).
  function cfgGlossary(v) {
    const s = typeof v === 'string' ? v : '';
    return s.replace(/\r\n?/g, '\n').slice(0, 4000);
  }

  // OpenAI 호환 API 주소 — https(원격) 또는 루프백 http(127.0.0.1·localhost·[::1])만 허용한다.
  // 이상하면 fallback(기본 '').
  function cfgOaiUrl(v, fallback) {
    const s = typeof v === 'string' ? v.trim().replace(/\/+$/, '') : '';
    if (s.length <= 300 && (
      /^https:\/\/[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::\d{1,5})?(?:\/[A-Za-z0-9._~\/-]*)?$/i.test(s) ||
      /^http:\/\/(127\.0\.0\.1|localhost)(?::\d{1,5})?(?:\/[A-Za-z0-9._~\/-]*)?$/.test(s) ||
      /^http:\/\/\[::1\](?::\d{1,5})?(?:\/[A-Za-z0-9._~\/-]*)?$/.test(s)
    )) return s;
    return typeof fallback === 'string' ? fallback : '';
  }

  // 모델 ID — `/models` 응답의 id(예: `meta/llama-3.3-70b-instruct`). 비면 미선택('').
  // 공백·제어문자를 걷어내고 허용 문자만 남긴다. 이상하면 fallback(없으면 미선택).
  function cfgModelId(v, fallback) {
    const s = typeof v === 'string' ? v.trim().replace(/[\s\u0000-\u001f]+/g, '') : '';
    const fb = typeof fallback === 'string' && /^[A-Za-z0-9._:\/-]{1,120}$/.test(fallback) ? fallback : '';
    if (!s) return fb;
    return /^[A-Za-z0-9._:\/-]{1,120}$/.test(s) ? s : fb;
  }

  // API 키는 헤더에 들어가므로 줄바꿈·제어문자를 금지한다.
  function cfgApiKey(v) {
    if (typeof v !== 'string') return '';
    return v.replace(/[\r\n\u0000-\u001f]+/g, '').trim().slice(0, 400);
  }

  // 원문 언어 — auto 면 언어 지정을 프롬프트에 넣지 않는다.
  function cfgOaiSrc(v) {
    if (v === 'auto') return v;
    for (let i = 0; i < TARGET_LANGS.length; i++) {
      if (TARGET_LANGS[i].code === v) return v;
    }
    return 'auto';
  }

  // 목적 언어 코드 검증 — 모르는 값은 기본 한국어로 되돌린다.
  function cfgTargetLang(v) {
    for (let i = 0; i < TARGET_LANGS.length; i++) {
      if (TARGET_LANGS[i].code === v) return v;
    }
    return 'ko';
  }

  function targetLangInfo(code) {
    const c = cfgTargetLang(code);
    for (let i = 0; i < TARGET_LANGS.length; i++) {
      if (TARGET_LANGS[i].code === c) return TARGET_LANGS[i];
    }
    return TARGET_LANGS[0];
  }

  // 지금 저장된 목적 언어(설정 편집본 draft 는 저장 전까지 쓰지 않는다).
  function targetLang() {
    return cfgTargetLang(cfg && cfg.bridge ? cfg.bridge.targetLang : 'ko');
  }

  function isKoTarget() {
    return targetLang() === 'ko';
  }

  // 엔진이 지원하는 목적 언어 코드. 미지원이면 ''.
  // OpenAI 호환 공급자는 모든 목적 언어를 지원하므로 내부 코드를 그대로 돌려준다.
  function engineTargetCode(id, target) {
    const info = targetLangInfo(target || targetLang());
    if (oaiIsRef(id)) return info.code;
    if (id === 'google') return info.google || '';
    if (id === 'edge') return info.edge || '';
    if (id === 'papago') return info.papago || '';
    if (id === 'zenchat') return info.zenchat || '';
    if (id === 'apple') return info.apple || '';
    return '';
  }

  function engineSupportsTarget(id, target) {
    return !!engineTargetCode(id, target);
  }

  function engineTargetUnsupportedMsg(id, target) {
    const info = targetLangInfo(target || targetLang());
    const name = engineRefLabel(id, cfg.bridge.oaiProviders) || id;
    return tr('{name}은(는) {lang} 번역을 지원하지 않습니다 · 설정에서 다른 엔진을 고르세요', {
      name: name, lang: targetLangName(info.code)
    });
  }

  // 공급자 id — 저장 키로 쓰므로 소문자·숫자·하이픈만 허용한다.
  function cfgOaiId(v) {
    const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
    return /^[a-z0-9][a-z0-9-]{0,31}$/.test(s) ? s : '';
  }

  // 공급자 이름 — 메뉴·설정 목록에 표시한다. 제어문자·연속 공백을 정리하고 최대 40자.
  // 기본 샘플 이름을 두지 않는다 — 사용자가 입력한 이름만 쓴다.
  function cfgOaiName(v, fallback) {
    const s = typeof v === 'string'
      ? v.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40)
      : '';
    return s || fallback || '';
  }

  // 모델 ID 목록 — 중복 없이 최대 50개. v0.1.58 의 단일 `model` 값도 받아 옮긴다.
  function cfgOaiModels(v) {
    const out = [];
    if (!Array.isArray(v)) return out;
    const seen = Object.create(null);
    for (let i = 0; i < v.length && out.length < OAI_MAX_MODELS; i++) {
      const id = cfgModelId(v[i], '');
      if (!id || seen[id]) continue;
      seen[id] = true;
      out.push(id);
    }
    return out;
  }

  function cfgOaiProvider(v) {
    const o = v && typeof v === 'object' ? v : {};
    let models;
    if (Array.isArray(o.models)) {
      models = cfgOaiModels(o.models);
    } else {
      const legacy = cfgModelId(o.model, '');
      models = legacy ? [legacy] : [];
    }
    return {
      id: cfgOaiId(o.id),
      name: cfgOaiName(o.name),
      url: cfgOaiUrl(o.url, ''),
      key: cfgApiKey(o.key),
      src: cfgOaiSrc(o.src),
      models: models
    };
  }

  const ENGINE_IDS = ['google', 'edge', 'papago', 'zenchat', 'apple'];

  function isBuiltinEngineId(v) {
    return ENGINE_IDS.indexOf(v) >= 0;
  }

  // 엔진 참조 `oai:<providerId>:<encodeURIComponent(modelId)>`
  function oaiRef(pid, model) {
    const id = cfgOaiId(pid);
    const m = cfgModelId(model, '');
    if (!id || !m) return '';
    return 'oai:' + id + ':' + encodeURIComponent(m);
  }

  function oaiIsRef(v) {
    return typeof v === 'string' && v.indexOf('oai:') === 0;
  }

  function oaiParseRef(v) {
    if (!oaiIsRef(v)) return null;
    const rest = v.slice(4);
    const at = rest.indexOf(':');
    if (at <= 0) return null;
    const id = cfgOaiId(rest.slice(0, at));
    if (!id) return null;
    let model = '';
    try { model = decodeURIComponent(rest.slice(at + 1)); } catch (e) { return null; }
    model = cfgModelId(model, '');
    if (!model) return null;
    return { id: id, model: model };
  }

  function oaiFindProvider(list, id) {
    if (!Array.isArray(list) || !id) return null;
    for (let i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === id) return list[i];
    }
    return null;
  }

  function oaiHasModel(p, model) {
    return !!(p && Array.isArray(p.models) && p.models.indexOf(model) >= 0);
  }

  function oaiRefValid(v, providers) {
    const pr = oaiParseRef(v);
    if (!pr) return false;
    return oaiHasModel(oaiFindProvider(providers, pr.id), pr.model);
  }

  function engineRefValid(v, providers) {
    return isBuiltinEngineId(v) || oaiRefValid(v, providers);
  }

  // OpenAI 호환 공급자 목록. 기본값은 빈 배열이며 샘플ㆍ프리셋을 넣지 않는다.
  // v0.1.58 저장값은 model → models 로 옮기고, 키와 모델이 모두 빈 미사용 항목은 정리한다.
  // id가 없거나 겹치거나 내장 엔진 id와 충돌하면 새 id를 발급하고 old id → new id 매핑을 남긴다.
  function cfgOaiProviders(v, idMapOut) {
    const out = [];
    if (!Array.isArray(v)) return out;
    const idMap = Object.create(null);
    const reserved = Object.create(null);
    for (let i = 0; i < v.length; i++) {
      const raw = v[i] && typeof v[i] === 'object' ? v[i] : {};
      const id = cfgOaiId(raw.id);
      if (id && !isBuiltinEngineId(id) && !reserved[id]) reserved[id] = true;
    }
    const used = Object.create(null);
    const nextId = () => {
      let n = 1, id = 'oai-p' + n;
      while (used[id] || reserved[id] || isBuiltinEngineId(id)) { n++; id = 'oai-p' + n; }
      return id;
    };
    for (let i = 0; i < v.length && out.length < OAI_MAX_PROVIDERS; i++) {
      const raw = v[i] && typeof v[i] === 'object' ? v[i] : {};
      const p = cfgOaiProvider(raw);
      // API 키와 모델이 모두 비어 있는 미사용 항목은 자동 정리(샘플 잔재 제거).
      if (!p.key && !p.models.length) continue;
      const oldId = p.id;
      let id = '';
      if (oldId && !isBuiltinEngineId(oldId) && !used[oldId]) id = oldId;
      else id = nextId();
      if (oldId && !Object.prototype.hasOwnProperty.call(idMap, oldId)) idMap[oldId] = id;
      p.id = id;
      if (!p.name) p.name = cfgOaiName(p.id);
      used[id] = true;
      out.push(p);
    }
    if (idMapOut && typeof idMapOut === 'object') {
      Object.keys(idMap).forEach((k) => { idMapOut[k] = idMap[k]; });
    }
    return out;
  }

  // v0.1.58 `oaiActive` 공급자가 유효하면 그 공급자의 첫 모델 조합으로 옮긴다.
  function oaiLegacyRef(activeId, idMap, providers) {
    let id = cfgOaiId(activeId);
    if (id && idMap && Object.prototype.hasOwnProperty.call(idMap, id)) id = idMap[id] || id;
    const p = oaiFindProvider(providers, id);
    if (!p || !Array.isArray(p.models) || !p.models.length) return '';
    const ref = oaiRef(p.id, p.models[0]);
    return oaiRefValid(ref, providers) ? ref : '';
  }

  // 공급자 id가 재발급되면 참조도 새 id 로 옮긴다. 유효하지 않으면 ''.
  function oaiRemapRef(v, idMap, providers) {
    if (typeof v !== 'string') return '';
    if (isBuiltinEngineId(v)) return v;
    if (!oaiIsRef(v)) return '';
    const pr = oaiParseRef(v);
    if (!pr) return '';
    let id = pr.id;
    if (idMap && Object.prototype.hasOwnProperty.call(idMap, id) && idMap[id]) id = idMap[id];
    const ref = oaiRef(id, pr.model);
    return oaiRefValid(ref, providers) ? ref : '';
  }

  function cfgEngine(v, providers) {
    return engineRefValid(v, providers) ? v : ENGINE_DEFAULT;
  }

  // 사이트별 엔진 override — autoSites 에 등록된 호스트 중 유효한 엔진 참조만 보관한다.
  // v0.1.58 의 'openai' + oaiActive 조합은 공급자-모델 참조로 옮기고, 없으면 삭제한다.
  function cfgAutoSiteEngines(v, sites, providers, idMap, legacyRef) {
    const out = {};
    if (!v || typeof v !== 'object' || !Array.isArray(sites)) return out;
    for (let i = 0; i < sites.length; i++) {
      const site = sites[i];
      let raw = v[site];
      if (raw === 'openai') raw = legacyRef || '';
      else if (oaiIsRef(raw)) raw = oaiRemapRef(raw, idMap, providers);
      if (typeof raw === 'string' && engineRefValid(raw, providers)) out[site] = raw;
    }
    return out;
  }

  // 사이트 자동 번역 — 입력한 주소를 호스트로 정규화한다.
  // 프로토콜·경로·포트·선행 www. 를 떼고 소문자로. 점 없는 값(예: com)은 너무 넓어 거부한다.
  function cfgSiteHost(v) {
    let s = typeof v === 'string' ? v.trim().toLowerCase() : '';
    if (!s) return '';
    s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, '')
      .replace(/[/?#].*$/, '')
      .replace(/:\d+$/, '')
      .replace(/^www\./, '')
      .replace(/\.+$/, '');
    if (!s || s.length > 253 || s.indexOf('.') < 0) return '';
    return /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(s) ? s : '';
  }

  function cfgAutoSites(v) {
    const out = [];
    if (!Array.isArray(v)) return out;
    for (let i = 0; i < v.length && out.length < 50; i++) {
      const s = cfgSiteHost(v[i]);
      if (s && out.indexOf(s) < 0) out.push(s);
    }
    return out;
  }

  // 현재 호스트와 일치하는 자동 번역 목록의 호스트(가장 구체적인 것)를 돌려준다.
  // 하위 도메인까지 포함한다.
  function autoSiteHost(host) {
    let h = String(host || '').trim().toLowerCase().replace(/\.+$/, '');
    if (h.indexOf('www.') === 0) h = h.slice(4);
    if (!h) return '';
    const list = cfg.autoSites || [];
    let best = '';
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (h === s || (h.length > s.length && h.slice(-(s.length + 1)) === '.' + s)) {
        if (s.length > best.length) best = s;
      }
    }
    return best;
  }

  function autoSiteMatch(host) {
    return !!autoSiteHost(host);
  }

  // ---- 키보드 단축키 바인딩 ----
  // e.key 대신 e.code 를 쓴다 — 한글·일본어 입력 소스가 켜져 있어도 물리 키가 같으면 같은 단축키다.
  const KEY_MODS = ['Control', 'Alt', 'Shift', 'Meta'];
  const KEY_MOD_CODES = {
    ControlLeft: 1, ControlRight: 1, AltLeft: 1, AltRight: 1,
    ShiftLeft: 1, ShiftRight: 1, MetaLeft: 1, MetaRight: 1, OSLeft: 1, OSRight: 1,
  };
  const KEY_NAMES = {
    Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'",
    BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=',
    Backquote: '`', Space: 'Space', Enter: '↩', NumpadEnter: '↩', Tab: '⇥',
    Backspace: '⌫', Delete: '⌦', Escape: 'Esc',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
    Home: '↖', End: '↘', PageUp: '⇞', PageDown: '⇟',
  };

  function keyModSet(ev) {
    const s = {};
    if (ev.ctrlKey) s.Control = true;
    if (ev.altKey) s.Alt = true;
    if (ev.shiftKey) s.Shift = true;
    if (ev.metaKey) s.Meta = true;
    return s;
  }

  function keyBindValid(bind) {
    if (typeof bind !== 'string' || !bind) return false;
    const parts = bind.split('+');
    if (parts.length < 2) return false;
    const code = parts.pop();
    if (!code || KEY_MOD_CODES[code]) return false;
    // Esc·Tab 은 오버레이 닫기·포커스 이동에 이미 쓰인다.
    if (code === 'Escape' || code === 'Tab') return false;
    let nonShift = false;
    for (let i = 0; i < parts.length; i++) {
      if (KEY_MODS.indexOf(parts[i]) < 0) return false;
      if (parts[i] !== 'Shift') nonShift = true;
    }
    return nonShift;
  }

  function cfgKeyBind(v, d) {
    return keyBindValid(v) ? v : d;
  }

  // keydown → 저장 문자열. 수정키만 눌린 상태나 Shift 단독은 빈 문자열(대기/거부).
  function keyBindFromEvent(ev) {
    const code = ev.code || '';
    if (!code || KEY_MOD_CODES[code] || code === 'Escape' || code === 'Tab') return '';
    const mods = keyModSet(ev);
    if (!mods.Control && !mods.Alt && !mods.Meta) return '';
    return KEY_MODS.filter((m) => mods[m]).concat([code]).join('+');
  }

  function keyLabel(bind) {
    if (!keyBindValid(bind)) return tr('없음');
    const parts = bind.split('+');
    const code = parts.pop();
    let out = '';
    if (parts.indexOf('Control') >= 0) out += '⌃';
    if (parts.indexOf('Alt') >= 0) out += '⌥';
    if (parts.indexOf('Shift') >= 0) out += '⇧';
    if (parts.indexOf('Meta') >= 0) out += '⌘';
    if (KEY_NAMES[code]) return out + KEY_NAMES[code];
    let m = /^Key([A-Z])$/.exec(code);
    if (m) return out + m[1];
    m = /^Digit([0-9])$/.exec(code);
    if (m) return out + m[1];
    m = /^F([0-9]{1,2})$/.exec(code);
    if (m) return out + 'F' + m[1];
    return out + code;
  }

  // 입력 중인 요소에는 단축키를 가로채지 않는다.
  function isTypingTarget(t) {
    try {
      if (!t || t.nodeType !== 1) return false;
      const tag = t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (t.isContentEditable) return true;
      const role = t.getAttribute && t.getAttribute('role');
      return role === 'textbox' || role === 'searchbox' || role === 'combobox';
    } catch (e) { return false; }
  }

  function cfgMerge(raw) {
    const out = cfgDefaults();
    let saved = raw;
    if (typeof saved === 'string') {
      try { saved = JSON.parse(saved); } catch (e) { saved = null; }
    }
    if (!saved || typeof saved !== 'object') return out;
    try {
      const it = saved.items || {};
      Object.keys(out.items).forEach((k) => { out.items[k] = cfgBool(it[k], out.items[k]); });
      const ic = saved.icon || {};
      out.icon.show = cfgBool(ic.show, out.icon.show);
      out.icon.side = ic.side === 'right' ? 'right' : 'left';
      out.icon.hideSec = cfgNum(ic.hideSec, out.icon.hideSec, 0, 60);
      out.narrowPx = cfgNum(saved.narrowPx, out.narrowPx, 480, 1200);
      const mb = saved.mobile || {};
      out.mobile.preset = cfgPresetId(mb.preset);
      const cu = mb.custom;
      if (cu && typeof cu === 'object') {
        const w = cfgNum(cu.w, 0, 240, 1400);
        const h = cfgNum(cu.h, 0, 320, 1600);
        if (w && h) out.mobile.custom = { w: w, h: h };
      }
      const br = saved.bridge || {};
      out.bridge.url = cfgBridgeUrl(br.url);
      out.bridge.appleUrl = cfgBridgeUrl(br.appleUrl, APPLE_DEFAULT);
      out.bridge.targetLang = cfgTargetLang(br.targetLang);
      out.bridge.uiLang = cfgUiLang(br.uiLang);
      const idMap = {};
      out.bridge.oaiProviders = cfgOaiProviders(br.oaiProviders, idMap);
      const legacyRef = oaiLegacyRef(br.oaiActive, idMap, out.bridge.oaiProviders);
      const engineRaw = br.engine === 'openai'
        ? legacyRef
        : (oaiIsRef(br.engine) ? oaiRemapRef(br.engine, idMap, out.bridge.oaiProviders) : br.engine);
      out.bridge.engine = cfgEngine(engineRaw, out.bridge.oaiProviders);
      out.bridge.glossary = cfgGlossary(br.glossary);
      out.bridge.check = cfgBool(br.check, out.bridge.check);
      out.bridge.cache = cfgBool(br.cache, out.bridge.cache);
      out.autoSites = cfgAutoSites(saved.autoSites);
      out.autoSiteEngines = cfgAutoSiteEngines(
        saved.autoSiteEngines, out.autoSites, out.bridge.oaiProviders, idMap, legacyRef);
      const ky = saved.keys || {};
      out.keys.enable = cfgBool(ky.enable, out.keys.enable);
      const km = ky.map || {};
      // 같은 키를 두 동작에 쓰면 뒤쪽을 끈다(디스패처가 먼저 걸리는 쪽만 실행하는 것과 같은 결과).
      const seen = {};
      KEY_ACTIONS.forEach((a) => {
        const src = km[a.id] || {};
        const def = out.keys.map[a.id];
        const slot = { on: cfgBool(src.on, def.on), bind: cfgKeyBind(src.bind, def.bind) };
        if (seen[slot.bind]) slot.on = false;
        seen[slot.bind] = true;
        out.keys.map[a.id] = slot;
      });
    } catch (e) {}
    return out;
  }

  function hasGM() {
    try {
      return typeof GM !== 'undefined' && GM &&
        typeof GM.getValue === 'function' && typeof GM.setValue === 'function';
    } catch (e) { return false; }
  }

  let cfgLoaded = false;
  let cfgLoading = false;
  let cfgWaiters = [];
  // 부트(document-start)와 init()이 같은 로드를 공유한다 — GM.getValue 중복 호출·덮어쓰기 방지.
  function cfgLoad(done) {
    if (cfgLoaded) {
      try { if (done) done(); } catch (e) {}
      return;
    }
    if (done) cfgWaiters.push(done);
    if (cfgLoading) return;
    cfgLoading = true;
    const finish = (raw) => {
      if (cfgLoaded) return;
      cfg = cfgMerge(raw);
      cfgLoaded = true;
      log('cfg loaded icon=' + cfg.icon.show + '/' + cfg.icon.side + '/' + cfg.icon.hideSec +
        ' readerW=' + cfg.narrowPx + ' mobile=' + cfg.mobile.preset);
      const ws = cfgWaiters;
      cfgWaiters = [];
      for (let i = 0; i < ws.length; i++) { try { ws[i](); } catch (e) {} }
    };
    let ls = null;
    try { ls = localStorage.getItem(CFG_KEY); } catch (e) {}
    if (hasGM()) {
      try {
        Promise.resolve(GM.getValue(CFG_KEY, null)).then(
          (v) => finish(v == null ? ls : v),
          () => finish(ls)
        );
        return;
      } catch (e) {}
    }
    finish(ls);
  }

  // 저장 결과: 'gm'(전역) | 'local'(이 사이트만) | 'fail'
  function cfgSave(done) {
    const json = JSON.stringify(cfg);
    const local = () => {
      try { localStorage.setItem(CFG_KEY, json); return 'local'; } catch (e) { return 'fail'; }
    };
    if (hasGM()) {
      try {
        Promise.resolve(GM.setValue(CFG_KEY, cfg)).then(
          () => { local(); done && done('gm'); },
          () => { const r = local(); done && done(r); }
        );
        return;
      } catch (e) {}
    }
    const r = local();
    done && done(r);
  }

  function cfgHideMs() {
    return cfg.icon.hideSec > 0 ? cfg.icon.hideSec * 1000 : 0;
  }

  // ---- page-zoom 브리지 ----
  // page-zoom 은 페이지 월드(@grant none), 이 스크립트는 콘텐츠 월드(@inject-into content)라
  // JS 값을 공유할 수 없다. html 속성(문자열)으로 상태를 읽고, 좌표 속성을 채운 뒤
  // `data-pz-req`(요청 카운터)를 올려 요청한다. 콘텐츠 월드에서 던진 이벤트는 전달이
  // 보장되지 않으므로 쓰지 않는다 — 속성은 두 월드가 공유하는 DOM 에 있다.
  const PZ_READY = 'data-pz-ready';
  const PZ_MODE = 'data-pz-mode';
  const PZ_ZOOM = 'data-pz-zoom';
  const PZ_RECT = 'data-pz-rect';
  const PZ_X = 'data-pz-x';
  const PZ_Y = 'data-pz-y';
  const PZ_ACT = 'data-pz-act';
  const PZ_REQ = 'data-pz-req';

  function pzReady() {
    try {
      const h = document.documentElement;
      return !!(h && h.getAttribute(PZ_READY));
    } catch (e) { return false; }
  }

  function pzState() {
    const out = { mode: '', zoom: 1, rect: null };
    try {
      const h = document.documentElement;
      if (!h || !h.getAttribute(PZ_READY)) return out;
      out.mode = h.getAttribute(PZ_MODE) || '';
      out.zoom = parseFloat(h.getAttribute(PZ_ZOOM)) || 1;
      const r = (h.getAttribute(PZ_RECT) || '').split(',');
      if (r.length === 4 && r[3] !== '') {
        out.rect = { left: +r[0], top: +r[1], width: +r[2], height: +r[3] };
      }
    } catch (e) {}
    return out;
  }

  // 지금 커서(우클릭한 지점)가 확대해 둔 열 안에 있는가 — 같은 열을 다시 누르면 해제된다.
  function pzHit(x, y) {
    const s = pzState();
    const r = s.rect;
    if (s.mode !== 'smart' || !r) return false;
    return x >= r.left - 4 && x <= r.left + r.width + 4 &&
      y >= r.top - 4 && y <= r.top + r.height + 4;
  }

  function pzSmartZoom() {
    try {
      const h = document.documentElement;
      if (!h || !h.getAttribute(PZ_READY)) {
        toast(tr('Page Zoom 스크립트가 필요합니다'), 3000);
        return;
      }
      const x = lastX >= 0 ? lastX : Math.round(window.innerWidth / 2);
      const y = lastY >= 0 ? lastY : Math.round(window.innerHeight / 2);
      h.setAttribute(PZ_X, String(x));
      h.setAttribute(PZ_Y, String(y));
      h.setAttribute(PZ_ACT, pzHit(x, y) ? 'reset' : 'toggle');
      // 값이 같으면 MutationObserver 가 안 울리므로 카운터로 올린다.
      const n = parseInt(h.getAttribute(PZ_REQ), 10) || 0;
      h.setAttribute(PZ_REQ, String(n + 1));
    } catch (e) { log('page-zoom ERROR:', e && e.message || e); }
  }

  // ---- 항목 레지스트리: 새 기능은 여기 한 블록 추가 ----
  // { id, label: () => string, enabled: () => bool, run: () => void }
  const ITEMS = [
    {
      id: 'page-translate',
      // 번역이 켜져 있어도 지금 모드일 때만 '원문 복원' 이다.
      // 두 항목이 함께 '원문 복원' 으로 보이면 어느 쪽을 눌러야 하는지 알 수 없다.
      label: () => busy ? tr('번역 중…') : (on && !sideView ? tr('원문 복원') : tr('{lang}로 번역', { lang: targetLangName(targetLang()) })),
      // 오른쪽에 지금 저장된 엔진을 흐리게 표시한다. 번역이 끝난 뒤(원문 복원)에는 숨긴다.
      meta: () => (on && !busy && !sideView ? '' : '(' + engineLabel() + ')'),
      enabled: () => !busy,
      run: () => translateMode(false),
    },
    {
      id: 'page-translate-side',
      label: () => busy ? tr('번역 중…') : (on && sideView ? tr('원문 복원') : tr('{lang}로 번역 (같이 보기)', { lang: targetLangName(targetLang()) })),
      meta: () => (on && !busy && sideView ? '' : '(' + engineLabel() + ')'),
      enabled: () => !busy,
      run: () => translateMode(true),
    },
    { id: 'sep-mobile', sep: true },
    {
      id: 'mobile-view',
      label: () => tr('모바일 창으로 보기'),
      enabled: () => !mvIsPopup(),
      run: () => openMobile(),
    },
    { id: 'sep-view', sep: true },
    {
      id: 'dark-mode',
      label: () => darkOn ? tr('밝게 보기') : tr('어둡게 보기'),
      enabled: () => true,
      run: () => toggleDark(),
    },
    {
      id: 'reader',
      label: () => readerOpen ? tr('읽기 모드 닫기') : tr('읽기 모드로 보기'),
      enabled: () => true,
      run: () => openReader(),
    },
    {
      id: 'smart-zoom',
      // page-zoom 이 없어도 항목은 남긴다 — 누르면 필요한 스크립트를 토스트로 안내한다.
      // 확대해 둔 열을 다시 우클릭하면 '해제', 다른 열이면 그 열로 다시 확대.
      label: () => !pzReady() ? tr('이 열 확대 (Page Zoom 필요)')
        : (pzHit(lastX, lastY) ? tr('확대 해제') : tr('이 열 확대')),
      meta: () => {
        const s = pzState();
        return s.mode === 'smart' ? Math.round(s.zoom * 100) + '%' : '';
      },
      enabled: () => true,
      run: () => pzSmartZoom(),
    },
    { id: 'sep-settings', sep: true },
    {
      id: 'settings',
      label: () => tr('설정'),
      enabled: () => true,
      run: () => openSettings(),
    },
  ];

  // 설정 패널에서 켜고 끄는 항목 (id → cfg.items 키)
  const ITEM_CFG = {
    'page-translate': 'translate',
    'page-translate-side': 'translateSide',
    'mobile-view': 'mobile',
    'dark-mode': 'dark',
    'reader': 'reader',
    'smart-zoom': 'smartZoom',
  };

  // cfg로 항목을 거르고 앞/뒤/중복 구분선을 정리
  function visibleItems() {
    const list = [];
    ITEMS.forEach((it) => {
      if (!it.sep) {
        const k = ITEM_CFG[it.id];
        // 번역된 동안에는 그 모드의 항목을 꺼 두었어도 "원문 복원"은 남긴다.
        // 상태바는 8초 뒤 자동으로 사라지므로, 이 항목이 없으면 되돌릴 길이 사라진다.
        // 지금 쓰지 않는 모드의 항목까지 남기면 '원문 복원' 이 두 개로 보인다.
        const activeRestore = on && ((it.id === 'page-translate' && !sideView) ||
          (it.id === 'page-translate-side' && sideView));
        if (k && !cfg.items[k] && !activeRestore) return;
      }
      if (it.sep && (!list.length || list[list.length - 1].sep)) return;
      list.push(it);
    });
    while (list.length && list[list.length - 1].sep) list.pop();
    return list;
  }

  // ---- 키보드 단축키 디스패처 ----
  function shortcutItem(id) {
    for (let i = 0; i < ITEMS.length; i++) {
      if (ITEMS[i].id === id) return ITEMS[i];
    }
    return null;
  }

  // 메뉴에서 꺼 둔 항목이라도 지금 켜져 있는 상태면 단축키로 되돌릴 수 있어야 한다
  // (메뉴 항목을 꺼 두면 그 상태를 끌 다른 길이 없어진다).
  function shortcutAllowed(a) {
    const k = ITEM_CFG[a.item];
    if (!k) return true;
    if (cfg.items[k]) return true;
    if (a.id === 'translate') return on;
    if (a.id === 'dark') return darkOn;
    if (a.id === 'reader') return readerOpen;
    return false;
  }

  function onShortcut(ev) {
    try {
      if (!cfg.keys.enable) return;
      // 키를 누르고 있어도 한 번만 동작한다(어둡게·읽기 모드가 깜빡이지 않게).
      if (ev.repeat || ev.isComposing || ev.keyCode === 229) return;
      if (ev.defaultPrevented) return;
      const code = ev.code || '';
      if (!code) return;
      const mods = keyModSet(ev);
      if (!mods.Control && !mods.Alt && !mods.Meta) return;
      const bind = KEY_MODS.filter((m) => mods[m]).concat([code]).join('+');
      let act = null;
      for (let i = 0; i < KEY_ACTIONS.length; i++) {
        const a = KEY_ACTIONS[i];
        const slot = cfg.keys.map[a.id];
        if (slot && slot.on && slot.bind === bind) { act = a; break; }
      }
      if (!act) return;
      // 입력창·설정 패널 안에서는 페이지 동작을 가로채지 않는다.
      if (isTypingTarget(ev.target)) return;
      const set = document.getElementById(SETTINGS_ID);
      if (set && set.classList.contains('gctx-open')) return;
      const it = shortcutItem(act.item);
      if (!it) return;
      if (it.enabled && !it.enabled()) return;
      if (!shortcutAllowed(act)) return;
      ev.preventDefault();
      ev.stopPropagation();
      log('shortcut ' + act.id + ' ' + bind);
      it.run();
    } catch (e) { log('shortcut ERROR:', e && e.message || e); }
  }

  // 디바이스 프리셋 (논리 px, Safari 반응형 모드 기준)
  const MV_PRESETS = [
    { id: 'custom', label: '사용자 설정 크기', w: 0, h: 0 },
    { id: 'iphone', label: 'iPhone 크기', w: 390, h: 844 },
    { id: 'iphone-plus', label: 'iPhone Plus 크기', w: 428, h: 926 },
    { id: 'iphone-pro', label: 'iPhone Pro 크기', w: 402, h: 874 },
    { id: 'iphone-promax', label: 'iPhone Pro Max 크기', w: 440, h: 956 },
    { id: 'iphone-se', label: 'iPhone SE 크기', w: 375, h: 667 },
    { id: 'ipad-mini', label: 'iPad mini 크기', w: 768, h: 1024 },
    { id: 'ipad-11', label: 'iPad 11 크기', w: 834, h: 1194 },
    { id: 'ipad-13', label: 'iPad 13 크기', w: 1024, h: 1366 },
  ];
  let mvW = 402, mvH = 874, mvLandscape = false, mvCustom = null;
  let darkOn = false;

  // ---- 어둡게 보기 (invert 강제 다크, 사이트별 기억) ----
  function ensureDark() {
    try {
      if (document.getElementById(DARK_ID)) return;
      const st = document.createElement('style');
      st.id = DARK_ID;
      st.setAttribute(UI_ATTR, '1');
      st.textContent =
        'html.' + DARK_CLS + '{filter:invert(1) hue-rotate(180deg)!important;background:#111!important;}' +
        'html.' + DARK_CLS + ' img,html.' + DARK_CLS + ' video,html.' + DARK_CLS +
        ' picture,html.' + DARK_CLS + ' canvas{filter:invert(1) hue-rotate(180deg)!important;}' +
        'html.' + DARK_CLS + ' [data-gctx-ui]{filter:invert(1) hue-rotate(180deg)!important;}';
      (document.head || document.documentElement).appendChild(st);
    } catch (e) {}
  }

  function applyDark() {
    try {
      ensureDark();
      document.documentElement.classList.toggle(DARK_CLS, darkOn);
      try { localStorage.setItem(DARK_KEY, darkOn ? '1' : '0'); } catch (e) {}
    } catch (e) {}
  }

  function toggleDark() {
    darkOn = !darkOn;
    applyDark();
    log('dark ' + (darkOn ? 'on' : 'off'));
  }

  // ---- 읽기 모드 (Safari 리더처럼 본문만 추려 전체 화면으로 다시 그린다) ----
  // 원본 페이지는 건드리지 않고, 본문 후보를 복제해 우리 타이포그래피로 오버레이에 그린다.
  // 후보 점수는 Readability 축약형 — 문단 텍스트가 붙은 조상을 가중 합산하고,
  // 댓글·사이드바·내비 클래스는 감점한다.
  let readerOpen = false;
  let readerPrevOverflow = '';

  const READER_JUNK_TAG = /^(SCRIPT|STYLE|NOSCRIPT|IFRAME|FORM|INPUT|BUTTON|SELECT|TEXTAREA|NAV|ASIDE|FOOTER|HEADER|SVG|CANVAS|VIDEO|AUDIO|SOURCE|LINK|META)$/;
  const READER_JUNK_SIG = /(^|[-_ ])(comment|comments|reply|replies|share|sharing|social|related|recommend|promo|advert|ads?|sponsor|cookie|newsletter|subscribe|sidebar|breadcrumb|navbar?|menu|toolbar|modal|popup|banner|paywall|signin|signup|login|search|pagination|pager)([-_ ]|$)/i;
  const READER_GOOD_SIG = /(article|content|post|entry|story|main|markdown|prose|body|text)/i;

  function readerText(el) {
    return (el && el.textContent || '').replace(/\s+/g, ' ').trim();
  }

  function readerSig(el) {
    return (((typeof el.className === 'string' ? el.className : '') + ' ' + (el.id || ''))).trim();
  }

  function readerBad(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.hasAttribute && el.hasAttribute(UI_ATTR)) return true;
    if (el.hidden) return true;
    const tag = el.tagName;
    if (tag === 'NAV' || tag === 'ASIDE' || tag === 'FOOTER' || tag === 'HEADER' || tag === 'FORM') return true;
    const sig = readerSig(el);
    if (sig && READER_JUNK_SIG.test(sig)) return true;
    return false;
  }

  // 문단·코드·인용 블록의 텍스트를 부모/조부모에 점수로 쌓는다.
  function readerScores() {
    const scores = new Map();
    const add = (el, pts) => {
      if (!el || el.nodeType !== 1) return;
      scores.set(el, (scores.get(el) || 0) + pts);
    };
    let blocks = [];
    try { blocks = document.body.querySelectorAll('p,pre,blockquote,td,li'); } catch (e) { return scores; }
    Array.prototype.forEach.call(blocks, (el) => {
      const text = readerText(el);
      if (text.length < 24 || readerBad(el)) return;
      // 링크만 늘어선 블록(내비·목록)은 본문이 아니다.
      let linkLen = 0;
      Array.prototype.forEach.call(el.querySelectorAll('a'), (a) => { linkLen += (a.textContent || '').length; });
      if (linkLen / text.length > 0.5) return;
      let pts = 1 + Math.min(3, text.length / 140);
      if (/[.,;:!?]/.test(text)) pts += 1;
      if (el.tagName === 'PRE') pts += 3;
      if (el.tagName === 'BLOCKQUOTE') pts += 1;
      const parent = el.parentElement;
      const grand = parent && parent.parentElement;
      add(parent, pts);
      add(grand, pts / 2);
    });
    scores.forEach((v, el) => {
      let mult = 1;
      const sig = readerSig(el);
      if (sig && READER_JUNK_SIG.test(sig)) mult *= 0.1;
      if (sig && READER_GOOD_SIG.test(sig)) mult *= 1.4;
      if (el.tagName === 'ARTICLE') mult *= 1.5;
      if (el.tagName === 'MAIN') mult *= 1.2;
      if (el.tagName === 'BODY') mult *= 0.5;
      scores.set(el, v * mult);
    });
    return scores;
  }

  function readerPick(scores) {
    let best = null;
    let bestScore = 0;
    scores.forEach((v, el) => {
      if (readerText(el).length < 200) return;
      if (v > bestScore) { best = el; bestScore = v; }
    });
    if (!best) return null;
    // article/main 이 본문과 비슷한 크기면 제목·대표 이미지까지 담고 있어 더 낫다.
    // 다만 댓글까지 품어 텍스트가 확 커지면(1.5배 초과) 후보를 그대로 쓴다.
    const whole = readerText(best).length;
    let alt = null;
    let altScore = 0;
    ['article', 'main', '[role=main]'].forEach((sel) => {
      const el = document.querySelector(sel);
      if (!el || readerBad(el)) return;
      const len = readerText(el).length;
      if (len < 200 || len < whole * 0.6 || len > whole * 1.5) return;
      const sc = scores.get(el) || 0;
      if (sc >= altScore) { alt = el; altScore = sc; }
    });
    return alt || best;
  }

  // 복제본에서 쓰레기 태그·클래스·속성을 걷어내 사이트 CSS 가 다시 꾸미지 못하게 한다.
  function readerClean(src) {
    // 복제 전에 화면에서 숨겨진 요소(비활성 탭 패널·모바일 중복 등)를 표시해 둔다.
    // 복제본은 레이아웃이 없어 computed style 을 다시 믿을 수 없기 때문이다.
    let seen = 0;
    Array.prototype.forEach.call(src.querySelectorAll('*'), (el) => {
      if (seen++ > 2500) return;
      try {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') el.setAttribute('data-gctx-hide', '1');
      } catch (e) {}
    });
    const root = src.cloneNode(true);
    // 원본 페이지에는 표식이 남지 않게 바로 지운다.
    Array.prototype.forEach.call(src.querySelectorAll('[data-gctx-hide]'), (el) => {
      el.removeAttribute('data-gctx-hide');
    });
    // 제목 안의 '링크 복사' 버튼은 글자를 잃지 않게 텍스트로 바꾼 뒤 걷어낸다.
    // 제목 자체를 감싼 앵커(#permalink)도 풀어 제목이 링크처럼 보이지 않게 한다.
    Array.prototype.slice.call(root.querySelectorAll('h1,h2,h3,h4,h5,h6')).forEach((h) => {
      const btn = h.querySelector('button');
      if (btn) {
        const text = readerText(btn);
        try { btn.parentNode.replaceChild(document.createTextNode(text), btn); } catch (e) {}
      }
      Array.prototype.slice.call(h.querySelectorAll('a')).forEach((a) => {
        const href = a.getAttribute('href') || '';
        if (href && href.charAt(0) !== '#') return;
        try { a.parentNode.replaceChild(document.createTextNode(readerText(a)), a); } catch (e) {}
      });
    });
    Array.prototype.slice.call(root.querySelectorAll('*')).forEach((el) => {
      const sig = readerSig(el);
      if (READER_JUNK_TAG.test(el.tagName) || (sig && READER_JUNK_SIG.test(sig)) ||
        el.hidden || el.getAttribute('aria-hidden') === 'true' || el.getAttribute('data-gctx-hide') === '1') {
        try { el.parentNode.removeChild(el); } catch (e) {}
      }
    });
    // 링크만 늘어선 목록(이전/다음, 목차)은 본문이 아니므로 걷어낸다.
    Array.prototype.slice.call(root.querySelectorAll('ul,ol')).forEach((list) => {
      const text = readerText(list);
      if (!text || text.length > 300) return;
      let linkLen = 0;
      Array.prototype.forEach.call(list.querySelectorAll('a'), (a) => { linkLen += (a.textContent || '').length; });
      if (linkLen / text.length > 0.85) { try { list.parentNode.removeChild(list); } catch (e) {} }
    });
    // <pre> 없이 div 로만 그린 코드 블록(탭 UI 등)을 pre 로 승격한다.
    Array.prototype.slice.call(root.querySelectorAll('code')).forEach((code) => {
      if (code.closest('pre')) return;
      if (code.closest('p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th,a,figcaption')) return;
      const text = (code.textContent || '').replace(/^\n+|\n+$/g, '');
      if (text.trim().length < 20) return;
      const pre = document.createElement('pre');
      const c = document.createElement('code');
      c.textContent = text;
      pre.appendChild(c);
      try { code.parentNode.replaceChild(pre, code); } catch (e) {}
    });
    Array.prototype.forEach.call(root.querySelectorAll('*'), (el) => {
      const tag = el.tagName;
      if (tag === 'A') {
        const href = el.getAttribute('href');
        if (href) {
          try { el.setAttribute('href', new URL(href, location.href).href); } catch (e) { el.removeAttribute('href'); }
        }
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noreferrer noopener');
      } else if (tag === 'IMG') {
        let imgSrc = el.getAttribute('data-src') || el.getAttribute('data-original') || el.getAttribute('src') || '';
        if (imgSrc && !/^data:/.test(imgSrc)) {
          try { imgSrc = new URL(imgSrc, location.href).href; } catch (e) {}
        }
        el.removeAttribute('srcset');
        el.removeAttribute('sizes');
        if (imgSrc) el.setAttribute('src', imgSrc); else el.removeAttribute('src');
        el.setAttribute('loading', 'eager');
      }
      Array.prototype.slice.call(el.attributes).forEach((at) => {
        const n = at.name.toLowerCase();
        const keep = (tag === 'A' && (n === 'href' || n === 'target' || n === 'rel')) ||
          (tag === 'IMG' && (n === 'src' || n === 'alt' || n === 'loading')) ||
          ((tag === 'TD' || tag === 'TH') && (n === 'colspan' || n === 'rowspan'));
        if (!keep) el.removeAttribute(at.name);
      });
    });
    // 1px 추적 픽셀·아이콘 조각 제거
    Array.prototype.slice.call(root.querySelectorAll('img')).forEach((img) => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if ((w && w < 48) || (h && h < 48)) { try { img.parentNode.removeChild(img); } catch (e) {} }
    });
    Array.prototype.slice.call(root.querySelectorAll('p')).forEach((p) => {
      if (!readerText(p) && !p.querySelector('img,br')) { try { p.parentNode.removeChild(p); } catch (e) {} }
    });
    return root;
  }

  function readerTitle(src) {
    let title = '';
    try {
      const h = src.querySelector('h1') || document.querySelector('h1');
      if (h) title = readerText(h);
    } catch (e) {}
    if (!title || title.length < 4 || title.length > 200) {
      title = (document.title || '').trim() || location.hostname;
    }
    return title;
  }

  function extractReader() {
    if (!document.body) return null;
    const pick = readerPick(readerScores());
    if (!pick) return null;
    const title = readerTitle(pick);
    const body = readerClean(pick);
    const h1 = body.querySelector('h1');
    if (h1 && readerText(h1) === title) { try { h1.parentNode.removeChild(h1); } catch (e) {} }
    const textLen = readerText(body).length;
    if (textLen < 180 && !body.querySelector('img,pre,table')) return null;
    return { title: title, body: body };
  }

  function openReader() {
    if (readerOpen) { closeReader(); return; }
    let art = null;
    try { art = extractReader(); } catch (e) { log('reader ERROR:', e && e.message || e); }
    if (!art) { toast(tr('본문을 찾지 못했습니다'), 3000); return; }

    const root = document.createElement('div');
    root.id = READER_ID;
    root.className = 'gctx-rd';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', tr('읽기 모드'));

    const bar = document.createElement('div');
    bar.className = 'gctx-rd-bar';
    const brand = document.createElement('span');
    brand.className = 'gctx-rd-brand';
    brand.textContent = tr('읽기 모드');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'gctx-rd-x';
    close.textContent = tr('닫기');
    close.addEventListener('click', closeReader);
    bar.appendChild(brand);
    bar.appendChild(close);

    const scroll = document.createElement('div');
    scroll.className = 'gctx-rd-scroll';
    const article = document.createElement('article');
    article.className = 'gctx-rd-art';
    article.style.maxWidth = cfg.narrowPx + 'px';
    const h1 = document.createElement('h1');
    h1.className = 'gctx-rd-title';
    h1.textContent = art.title;
    const meta = document.createElement('div');
    meta.className = 'gctx-rd-meta';
    meta.textContent = location.hostname;
    article.appendChild(h1);
    article.appendChild(meta);
    article.appendChild(art.body);
    scroll.appendChild(article);
    root.appendChild(bar);
    root.appendChild(scroll);

    readerPrevOverflow = document.documentElement.style.overflow;
    try { document.documentElement.style.overflow = 'hidden'; } catch (e) {}
    (document.body || document.documentElement).appendChild(root);
    readerOpen = true;
    try { scroll.scrollTop = 0; } catch (e) {}
    log('reader open nodes=' + article.querySelectorAll('p,pre,li,img').length);
  }

  function closeReader() {
    const el = document.getElementById(READER_ID);
    if (el) { try { el.parentNode.removeChild(el); } catch (e) {} }
    readerOpen = false;
    try { document.documentElement.style.overflow = readerPrevOverflow; } catch (e) {}
  }

  function ensureStyle() {
    try {
      if (document.getElementById(STYLE_ID)) return;
      const st = document.createElement('style');
      st.id = STYLE_ID;
      st.setAttribute(UI_ATTR, '1');
      st.textContent =
        '#' + MENU_ID + '{position:fixed;z-index:2147483647;display:none;min-width:210px;' +
        'max-width:calc(100vw - 16px);max-height:min(70vh,420px);overflow:auto;' +
        'background:rgba(28,28,30,0.94);-webkit-backdrop-filter:blur(24px) saturate(180%);' +
        'backdrop-filter:blur(24px) saturate(180%);' +
        'border:1px solid rgba(255,255,255,0.22);border-radius:12px;' +
        'box-shadow:0 16px 48px rgba(0,0,0,0.6);padding:5px;font-family:-apple-system,sans-serif;}' +
        '#' + MENU_ID + '.gctx-open{display:block;}' +
        '#' + MENU_ID + '.gctx-open.gctx-2col{display:grid;grid-template-columns:1fr 1fr;align-content:start;}' +
        '#' + MENU_ID + '.gctx-2col .gctx-sep{grid-column:1/-1;}' +
        '#' + MENU_ID + ' button{display:flex;align-items:center;width:100%;box-sizing:border-box;text-align:left;' +
        'background:transparent;color:#fff;border:none;border-radius:7px;padding:7px 12px;' +
        'font-size:14px;font-weight:500;line-height:1.4;cursor:pointer;font-family:inherit;white-space:nowrap;' +
        '-webkit-appearance:none;appearance:none;margin:0;}' +
        // 오른쪽 엔진 표시 — 버튼 글자(textContent)는 그대로 두고 ::after 로만 그린다.
        '#' + MENU_ID + ' button[data-gctx-meta]::after{content:attr(data-gctx-meta);margin-left:auto;' +
        'padding-left:14px;font-size:11px;font-weight:500;line-height:1;letter-spacing:0;' +
        'color:rgba(255,255,255,0.42);}' +
        '#' + MENU_ID + ' button:hover{background:rgba(255,255,255,0.16);}' +
        '#' + MENU_ID + ' button:disabled{opacity:0.55;cursor:default;}' +
        '#' + MENU_ID + ' .gctx-sep{height:1px;margin:5px 8px;background:rgba(255,255,255,0.18);}' +
        '#' + ICON_ID + '{position:fixed;z-index:2147483647;display:none;width:32px;height:32px;' +
        'background:rgba(28,28,30,0.94);-webkit-backdrop-filter:blur(24px) saturate(180%);' +
        'backdrop-filter:blur(24px) saturate(180%);border:1px solid rgba(255,255,255,0.22);' +
        'border-radius:50%;box-shadow:0 8px 24px rgba(0,0,0,0.6);color:#fff;' +
        'font-size:15px;font-weight:700;letter-spacing:1px;line-height:1;text-align:center;cursor:pointer;' +
        'font-family:-apple-system,sans-serif;padding:0;margin:0;' +
        '-webkit-appearance:none;appearance:none;}' +
        '#' + ICON_ID + '.gctx-open{display:block;}' +
        // v0.1.35: 읽기 모드 — 페이지 위에 본문만 다시 그린다. 복제본의 class/id 를 지워
        // 사이트 CSS 가 끼어들지 못하게 하고, 여기서 타이포그래피를 전부 정한다.
        '#' + READER_ID + '{position:fixed;inset:0;z-index:2147483646;display:flex;flex-direction:column;' +
        'background:#fbfbfd;color:#1c1c1e;font-family:-apple-system,BlinkMacSystemFont,sans-serif;' +
        'line-height:1.75;-webkit-font-smoothing:antialiased;}' +
        '#' + READER_ID + ' .gctx-rd-bar{display:flex;align-items:center;gap:12px;padding:10px 16px;' +
        'border-bottom:1px solid rgba(0,0,0,0.1);background:rgba(251,251,253,0.94);' +
        '-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);position:relative;z-index:2;}' +
        '#' + READER_ID + ' .gctx-rd-brand{flex:1;font-size:11px;font-weight:700;letter-spacing:0.6px;' +
        'color:rgba(0,0,0,0.42);text-transform:uppercase;}' +
        '#' + READER_ID + ' .gctx-rd-x{height:30px;padding:0 14px;border-radius:15px;' +
        'border:1px solid rgba(0,0,0,0.12);background:rgba(0,0,0,0.04);color:#1c1c1e;' +
        'font-size:13px;font-weight:600;line-height:1;cursor:pointer;font-family:inherit;' +
        '-webkit-appearance:none;appearance:none;}' +
        '#' + READER_ID + ' .gctx-rd-x:hover{background:rgba(0,0,0,0.09);}' +
        '#' + READER_ID + ' .gctx-rd-scroll{flex:1;overflow-y:auto;overscroll-behavior:contain;' +
        '-webkit-overflow-scrolling:touch;}' +
        '#' + READER_ID + ' .gctx-rd-art{margin:0 auto;padding:44px 28px 140px;font-size:18px;line-height:1.78;' +
        'overflow-wrap:break-word;}' +
        // class 를 지워도 사이트의 **element 선택자**(`pre{color:#e6edf3}`, `td{background:#0d1117}`)는
        // 남는다. 그러면 밝은 코드 배경에 흰 글자, 어두운 표 배경에 검은 글자가 되어 읽을 수 없다.
        // `:where()` 로 특이도를 ID 하나로 낮춰 아래 규칙이 이기게 하고, `!important` 로 사이트의
        // `!important` 까지 덮는다(실측: GitHub 코드 블록·표가 거의 안 보였다).
        '#' + READER_ID + ' :where(.gctx-rd-art *){color:inherit!important;background:transparent!important;' +
        'border-color:rgba(0,0,0,0.15)!important;}' +
        '#' + READER_ID + ' .gctx-rd-title{font-size:34px;line-height:1.22;font-weight:700;' +
        'letter-spacing:-0.6px;margin:0 0 10px;}' +
        '#' + READER_ID + ' .gctx-rd-meta{font-size:12px;color:rgba(0,0,0,0.42);margin:0 0 32px;}' +
        '#' + READER_ID + ' p{margin:0 0 1.15em;}' +
        '#' + READER_ID + ' h2{font-size:25px;line-height:1.3;font-weight:700;letter-spacing:-0.3px;' +
        'margin:1.7em 0 0.55em;}' +
        '#' + READER_ID + ' h3{font-size:20px;line-height:1.35;font-weight:700;margin:1.5em 0 0.45em;}' +
        '#' + READER_ID + ' h4{font-size:17px;font-weight:700;margin:1.4em 0 0.4em;}' +
        '#' + READER_ID + ' a{color:#0a66c2;text-decoration:underline;text-underline-offset:2px;}' +
        '#' + READER_ID + ' img{max-width:100%;height:auto;border-radius:10px;display:block;margin:1.5em auto;}' +
        '#' + READER_ID + ' figure{margin:1.5em 0;}' +
        '#' + READER_ID + ' figcaption{font-size:13px;line-height:1.5;color:rgba(0,0,0,0.5);' +
        'text-align:center;margin-top:8px;}' +
        '#' + READER_ID + ' blockquote{margin:1.3em 0;padding:0.15em 0 0.15em 1em;' +
        'border-left:3px solid rgba(0,0,0,0.18);color:rgba(0,0,0,0.66);}' +
        '#' + READER_ID + ' pre{background:rgba(0,0,0,0.055);color:#1c1c1e;border-radius:10px;padding:14px 16px;' +
        'overflow-x:auto;font-size:14px;line-height:1.6;margin:1.3em 0;}' +
        '#' + READER_ID + ' code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:0.88em;' +
        'background:rgba(0,0,0,0.05);color:#1c1c1e;border-radius:4px;padding:1px 4px;}' +
        '#' + READER_ID + ' pre code{font-size:14px;background:transparent;padding:0;border-radius:0;}' +
        '#' + READER_ID + ' ul,' + '#' + READER_ID + ' ol{margin:0 0 1.15em;padding-left:1.5em;}' +
        '#' + READER_ID + ' li{margin:0.35em 0;}' +
        '#' + READER_ID + ' table{display:block;overflow-x:auto;border-collapse:collapse;' +
        'margin:1.3em 0;font-size:15px;color:#1c1c1e;}' +
        '#' + READER_ID + ' th{background:rgba(0,0,0,0.04);}' +
        '#' + READER_ID + ' td,' + '#' + READER_ID + ' th{border:1px solid rgba(0,0,0,0.15);' +
        'padding:6px 10px;text-align:left;color:#1c1c1e;}' +
        '#' + READER_ID + ' hr{border:0;border-top:1px solid rgba(0,0,0,0.12);margin:2em 0;}' +
        '#' + TOAST_ID + '{position:fixed;left:50%;bottom:32px;transform:translateX(-50%);' +
        'z-index:2147483647;display:none;background:rgba(28,28,30,0.94);' +
        '-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);color:#fff;' +
        'border:1px solid rgba(255,255,255,0.22);border-radius:999px;padding:8px 16px;' +
        'font-size:13px;font-family:-apple-system,sans-serif;cursor:default;max-width:80vw;' +
        'box-shadow:0 16px 48px rgba(0,0,0,0.6);}' +
        '#' + TOAST_ID + '.gctx-open{display:block;}' +
        '#' + TOAST_ID + '.gctx-link{cursor:pointer;text-decoration:underline;}' +
        // v0.1.47: 페이지 로드가 400ms 넘게 걸리면 상단 중앙에 "단축키 준비 중" 안내 배지.
        '#' + LOAD_ID + '{position:fixed;left:50%;top:14px;transform:translateX(-50%);' +
        'z-index:2147483647;pointer-events:none;box-sizing:border-box;max-width:calc(100vw - 24px);' +
        'background:rgba(28,28,30,0.94);color:#fff;border:1px solid rgba(255,255,255,0.22);' +
        '-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);' +
        'border-radius:999px;padding:8px 16px;font-size:13px;line-height:1.2;font-family:-apple-system,sans-serif;' +
        'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 16px 48px rgba(0,0,0,0.6);' +
        'opacity:0;transition:opacity 0.25s ease;}' +
        '#' + LOAD_ID + '.gctx-open{opacity:1;}' +
        // v0.1.31: 큰 iOS 세그먼트처럼 보이던 완료 바를 낮은 상태 토스트로 바꾼다.
        // 파란 채움 버튼 대신 링크형 버튼 — "번역됨"이 상태, "원문 보기"가 동작으로 읽히게.
        // v0.1.32: 상태바는 페이지의 line-height를 물려받아 버튼(오른쪽) 글자만
        // 아래로 처졌다. 바·텍스트·버튼 모두 line-height:1 + 고정 높이로 맞춘다.
        '#' + STATUS_ID + '{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);' +
        'z-index:2147483647;display:none;align-items:center;gap:2px;box-sizing:border-box;height:30px;' +
        'background:rgba(20,20,22,0.92);' +
        '-webkit-backdrop-filter:blur(20px) saturate(180%);backdrop-filter:blur(20px) saturate(180%);color:#fff;' +
        'border:1px solid rgba(255,255,255,0.16);border-radius:999px;padding:0 4px 0 12px;' +
        'font-size:12px;line-height:1;font-family:-apple-system,sans-serif;white-space:nowrap;' +
        'box-shadow:0 8px 28px rgba(0,0,0,0.5);}' +
        '#' + STATUS_ID + '.gctx-open{display:flex;}' +
        '#' + STATUS_ID + ' .gctx-stxt{opacity:0.9;line-height:1;}' +
        '#' + STATUS_ID + ' .gctx-sbtn{display:flex;align-items:center;justify-content:center;height:24px;' +
        'background:transparent;color:#4da3ff;border:none;border-radius:8px;' +
        'padding:0 8px;font-size:12px;font-weight:600;line-height:1;cursor:pointer;font-family:inherit;' +
        '-webkit-appearance:none;appearance:none;margin:0;white-space:nowrap;}' +
        '#' + STATUS_ID + ' .gctx-sbtn:hover{background:rgba(77,163,255,0.14);}' +
        '#' + STATUS_ID + ' .gctx-sbtn:disabled{opacity:0.45;cursor:default;}' +
        '#' + MV_ID + '{position:fixed;inset:0;z-index:2147483646;display:none;' +
        'background:rgba(0,0,0,0.55);font-family:-apple-system,sans-serif;}' +
        '#' + MV_ID + '.gctx-open{display:flex;align-items:center;justify-content:center;}' +
        '#' + MV_ID + ' .gctx-mbox{display:flex;flex-direction:column;max-width:96vw;max-height:94vh;' +
        'background:rgba(28,28,30,0.97);border:1px solid rgba(255,255,255,0.22);border-radius:14px;' +
        'box-shadow:0 24px 80px rgba(0,0,0,0.7);overflow:hidden;}' +
        '#' + MV_ID + ' .gctx-mbar{display:flex;align-items:center;gap:8px;padding:8px 10px;' +
        'border-bottom:1px solid rgba(255,255,255,0.14);color:#fff;}' +
        '#' + MV_ID + ' .gctx-msel{background:rgba(255,255,255,0.12);color:#fff;border:1px solid rgba(255,255,255,0.2);' +
        'border-radius:8px;padding:5px 8px;font-size:13px;font-family:inherit;max-width:180px;}' +
        '#' + MV_ID + ' .gctx-msel option{color:#000;}' +
        '#' + MV_ID + ' .gctx-mdim{font-size:13px;opacity:0.85;white-space:nowrap;}' +
        '#' + MV_ID + ' .gctx-mbtn{background:rgba(255,255,255,0.12);color:#fff;border:1px solid rgba(255,255,255,0.2);' +
        'border-radius:8px;padding:5px 10px;font-size:13px;cursor:pointer;font-family:inherit;white-space:nowrap;}' +
        '#' + MV_ID + ' .gctx-mbtn:hover{background:rgba(255,255,255,0.22);}' +
        '#' + MV_ID + ' .gctx-mrot{margin-left:auto;}' +
        '#' + MV_ID + ' .gctx-mframe{position:relative;background:#fff;}' +
        '#' + MV_ID + ' .gctx-mframe iframe{display:block;border:none;background:#fff;}' +
        '#' + MV_ID + ' .gctx-mfoot{display:flex;align-items:center;gap:10px;padding:7px 12px;' +
        'border-top:1px solid rgba(255,255,255,0.14);color:rgba(255,255,255,0.7);font-size:12px;}' +
        '#' + MV_ID + ' .gctx-mfoot button{background:none;border:none;color:#0a84ff;font-size:12px;' +
        'cursor:pointer;font-family:inherit;padding:0;}' +
        '#' + MV_ID + ' .gctx-mhandle{position:absolute;right:0;bottom:0;width:22px;height:22px;cursor:nwse-resize;}' +
        '#' + MV_ID + ' .gctx-mhandle:after{content:"";position:absolute;right:5px;bottom:5px;width:10px;height:10px;' +
        'border-right:2px solid rgba(255,255,255,0.6);border-bottom:2px solid rgba(255,255,255,0.6);}' +
        '#' + MVBAR_ID + '{position:fixed;top:0;left:0;right:0;z-index:2147483647;display:flex;align-items:center;gap:8px;' +
        'padding:8px 10px;background:rgba(28,28,30,0.94);border-bottom:1px solid rgba(255,255,255,0.22);' +
        'color:#fff;font-size:13px;font-family:-apple-system,sans-serif;}' +
        '#' + MVBAR_ID + ' select{background:rgba(255,255,255,0.12);color:#fff;border:1px solid rgba(255,255,255,0.2);' +
        'border-radius:8px;padding:5px 8px;font-size:13px;font-family:inherit;max-width:180px;}' +
        '#' + MVBAR_ID + ' select option{color:#000;}' +
        '#' + MVBAR_ID + ' .gctx-pdim{opacity:0.85;white-space:nowrap;}' +
        '#' + MVBAR_ID + ' button{background:rgba(255,255,255,0.12);color:#fff;border:1px solid rgba(255,255,255,0.2);' +
        'border-radius:8px;padding:5px 10px;font-size:13px;cursor:pointer;font-family:inherit;white-space:nowrap;}' +
        '#' + MVBAR_ID + ' button:hover{background:rgba(255,255,255,0.22);}' +
        '#' + MVBAR_ID + ' .gctx-prot{margin-left:auto;}' +
        '#' + MVBAR_ID + ' .gctx-phint{background:none;border:none;font-size:12px;cursor:pointer;' +
        'font-family:inherit;padding:0 2px;white-space:nowrap;color:rgba(255,255,255,0.55);}' +
        // 설정 패널
        // v0.1.32: 카드가 반투명이라 뒤 페이지 글자가 비쳐 '깨진 것처럼' 보였다.
        // 카드는 불투명 + 다크 color-scheme, 네이티브 위젯(select·number)은 직접 그려
        // 사이트 테마와 무관하게 같은 모양이 나오게 한다.
        '#' + SETTINGS_ID + '{position:fixed;inset:0;z-index:2147483647;display:none;' +
        'background:rgba(0,0,0,0.6);font-family:-apple-system,sans-serif;color-scheme:dark;' +
        '-webkit-font-smoothing:antialiased;}' +
        '#' + SETTINGS_ID + ' *{box-sizing:border-box;}' +
        '#' + SETTINGS_ID + '.gctx-open{display:flex;align-items:center;justify-content:center;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-card{width:520px;max-width:94vw;max-height:86vh;display:flex;' +
        'flex-direction:column;background:#1c1c1e;border:1px solid rgba(255,255,255,0.14);' +
        'border-radius:14px;box-shadow:0 24px 80px rgba(0,0,0,0.7);color:#fff;overflow:hidden;' +
        'line-height:normal;text-align:left;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-hd{display:flex;align-items:center;gap:10px;padding:12px 14px 12px 18px;' +
        'border-bottom:1px solid rgba(255,255,255,0.1);position:relative;z-index:1;background:#1c1c1e;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-title{flex:1;font-size:15px;font-weight:700;letter-spacing:-0.2px;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-ver{font-size:11px;font-weight:400;opacity:0.45;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-x{width:30px;height:30px;padding:0;background:transparent;' +
        'border:0;border-radius:8px;color:rgba(255,255,255,0.75);font-size:15px;line-height:1;' +
        'cursor:pointer;font-family:inherit;display:flex;align-items:center;justify-content:center;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-x:hover{background:rgba(255,255,255,0.1);color:#fff;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-body{flex:1 1 auto;min-height:0;overflow-y:auto;' +
        'overscroll-behavior:contain;padding:6px 18px 18px;-webkit-overflow-scrolling:touch;' +
        // 스크롤 끝에서 행이 툭 잘려 보이지 않게 아래쪽만 부드럽게 사라진다.
        '-webkit-mask-image:linear-gradient(180deg,#000 0,#000 calc(100% - 16px),transparent 100%);' +
        'mask-image:linear-gradient(180deg,#000 0,#000 calc(100% - 16px),transparent 100%);}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-sec{padding-top:14px;margin-top:14px;' +
        'border-top:1px solid rgba(255,255,255,0.07);}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-sec:first-child{padding-top:4px;margin-top:0;border-top:0;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-sec-t{font-size:11px;font-weight:700;letter-spacing:0.4px;' +
        'color:rgba(255,255,255,0.45);padding-bottom:2px;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-row{display:flex;align-items:center;gap:16px;padding:8px 0;' +
        'border-bottom:1px solid rgba(255,255,255,0.06);}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-row:last-child{border-bottom:0;padding-bottom:2px;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-lab{flex:1;min-width:0;font-size:13px;font-weight:500;line-height:1.35;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-hint{display:block;font-size:11px;font-weight:400;' +
        'color:rgba(255,255,255,0.45);margin-top:3px;line-height:1.45;}' +
        '[data-gctx-check]{text-decoration:underline dotted rgba(255,170,60,0.9);' +
        'text-underline-offset:3px;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-wide{display:block;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-wide .gctx-cfg-ctl{display:block;margin-top:8px;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-minirow{display:flex;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-minirow input[type=text]{flex:1 1 150px;width:auto;min-width:0;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-mini{font:600 12px/1 -apple-system,sans-serif;color:#fff;' +
        'background:rgba(255,255,255,0.10);border:1px solid rgba(255,255,255,0.18);' +
        'border-radius:7px;padding:6px 10px;cursor:pointer;flex:0 0 auto;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-mini:hover{background:rgba(255,255,255,0.18);}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-minirow .gctx-cfg-hint{margin-top:0;flex:1 1 160px;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-wide textarea{width:100%;min-height:78px;box-sizing:border-box;' +
        'resize:vertical;font:12px/1.55 ui-monospace,SFMono-Regular,Menlo,monospace;' +
        'color:#fff;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);' +
        'border-radius:8px;padding:8px;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-ctl{flex:0 0 auto;display:flex;align-items:center;gap:6px;}' +
        '#' + SETTINGS_ID + ' input[type=checkbox]{width:18px;height:18px;margin:0;accent-color:#0a84ff;' +
        'cursor:pointer;}' +
        '#' + SETTINGS_ID + ' select,#' + SETTINGS_ID + ' input[type=number],' +
        '#' + SETTINGS_ID + ' input[type=text]{' +
        '-webkit-appearance:none;appearance:none;background-color:rgba(255,255,255,0.08);color:#fff;' +
        'border:1px solid rgba(255,255,255,0.14);border-radius:8px;padding:0 10px;font-size:13px;' +
        'font-family:inherit;height:30px;outline:none;}' +
        '#' + SETTINGS_ID + ' select{padding-right:26px;' +
        'background-image:url("data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2210%22%20height=%226%22%3E%3Cpath%20d=%22M1%201l4%204%204-4%22%20fill=%22none%22%20stroke=%22%23ffffff%22%20stroke-opacity=%220.55%22%20stroke-width=%221.5%22%20stroke-linecap=%22round%22/%3E%3C/svg%3E");' +
        'background-repeat:no-repeat;background-position:right 9px center;background-size:10px 6px;}' +
        '#' + SETTINGS_ID + ' input[type=number]{width:76px;text-align:right;' +
        'font-variant-numeric:tabular-nums;}' +
        '#' + SETTINGS_ID + ' input[type=number]::-webkit-inner-spin-button,' +
        '#' + SETTINGS_ID + ' input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0;}' +
        '#' + SETTINGS_ID + ' input[type=text]{width:190px;}' +
        '#' + SETTINGS_ID + ' select:focus,#' + SETTINGS_ID + ' input[type=number]:focus,' +
        '#' + SETTINGS_ID + ' input[type=text]:focus{border-color:rgba(10,132,255,0.8);' +
        'box-shadow:0 0 0 3px rgba(10,132,255,0.2);}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-unit{font-size:12px;color:rgba(255,255,255,0.55);}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-mini{background:transparent;border:1px solid rgba(255,255,255,0.18);' +
        'border-radius:8px;color:#fff;font-size:12px;height:26px;padding:0 9px;cursor:pointer;' +
        'font-family:inherit;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-mini:hover{background:rgba(255,255,255,0.08);}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-mini:disabled{opacity:0.3;cursor:default;}' +
        // 키 캡처 버튼 — 평소엔 키캡처럼, 캡처 중엔 파랗게 "누르세요…".
        '#' + SETTINGS_ID + ' .gctx-cfg-key{font:600 12px/1 -apple-system,sans-serif;color:#fff;' +
        'min-width:62px;height:28px;padding:0 10px;border-radius:7px;white-space:nowrap;' +
        'border:1px solid rgba(255,255,255,0.22);background:rgba(255,255,255,0.10);' +
        'cursor:pointer;font-family:inherit;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-key:hover{background:rgba(255,255,255,0.18);}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-key:disabled{opacity:0.35;cursor:default;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-key-cap{border-color:rgba(10,132,255,0.9);' +
        'background:rgba(10,132,255,0.2);color:#a8d1ff;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-key-warn{border-color:rgba(255,170,60,0.65);color:#ffcf8a;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-ft{display:flex;align-items:center;gap:8px;padding:10px 16px;' +
        'border-top:1px solid rgba(255,255,255,0.1);position:relative;z-index:1;background:#1c1c1e;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-status{flex:1;min-height:14px;font-size:11px;color:#8ab4f8;' +
        'opacity:0.9;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-btn{background:transparent;border:1px solid rgba(255,255,255,0.18);' +
        'border-radius:8px;color:#fff;font-size:13px;height:30px;padding:0 13px;cursor:pointer;' +
        'font-family:inherit;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-btn:hover{background:rgba(255,255,255,0.08);}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-btn-primary{background:#0a84ff;border-color:#0a84ff;font-weight:600;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-btn-primary:hover{background:#3d9bff;border-color:#3d9bff;}' +
        // v0.1.59 — 번역 엔진(공급자-모델 조합)ㆍ공급자 섹션ㆍ공급자 편집 카드
        '#' + SETTINGS_ID + ' .gctx-cfg-sec-desc{font-size:11px;color:rgba(255,255,255,0.55);' +
        'line-height:1.55;margin:3px 0 10px;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-sec-head{display:flex;align-items:center;' +
        'justify-content:space-between;gap:12px;margin-bottom:2px;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-sec-head .gctx-cfg-sec-t{padding-bottom:0;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-desc{font-size:11px;color:rgba(255,255,255,0.55);' +
        'line-height:1.55;margin:3px 0 10px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-desc code{font:11px ui-monospace,SFMono-Regular,Menlo,monospace;' +
        'color:rgba(255,255,255,0.72);}' +
        // 번역 엔진 블록
        '#' + SETTINGS_ID + ' .gctx-prov-engine{padding:8px 0 2px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-engine-lab{font-size:13px;font-weight:500;line-height:1.35;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-engine-hint{display:block;font-size:11px;font-weight:400;' +
        'color:rgba(255,255,255,0.45);margin-top:3px;line-height:1.45;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-engine-hint b{font-weight:500;color:rgba(255,255,255,0.78);}' +
        '#' + SETTINGS_ID + ' .gctx-prov-engine-ctls{display:flex;align-items:center;margin-top:8px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-engine-ctls select{flex:1 1 auto;width:100%;max-width:none;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-engine-desc{font-size:11px;color:rgba(255,255,255,0.5);' +
        'line-height:1.5;margin:7px 0 0;}' +
        // 사이트 자동 번역 — 도메인+삭제 / 엔진 select 전체 폭
        '#' + SETTINGS_ID + ' .gctx-cfg-row.gctx-site-row{display:block;padding:8px 0;}' +
        '#' + SETTINGS_ID + ' .gctx-site-head{display:flex;align-items:center;gap:8px;margin-bottom:6px;}' +
        '#' + SETTINGS_ID + ' .gctx-site-head .gctx-cfg-lab{flex:1;min-width:0;}' +
        '#' + SETTINGS_ID + ' .gctx-site-row select{width:100%;max-width:none;}' +
        // 공급자 빈 상태
        '#' + SETTINGS_ID + ' .gctx-prov-empty{border:1px dashed rgba(255,255,255,0.18);' +
        'border-radius:10px;padding:20px 16px;text-align:center;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-empty-ic{width:32px;height:32px;margin:0 auto 8px;' +
        'border-radius:9px;display:flex;align-items:center;justify-content:center;' +
        'background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);' +
        'color:rgba(255,255,255,0.58);font-size:18px;line-height:1;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-empty-t{font-size:13px;font-weight:600;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-empty-d{font-size:11px;color:rgba(255,255,255,0.55);' +
        'line-height:1.55;margin:4px auto 12px;max-width:340px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-empty-add{display:inline-flex;align-items:center;gap:5px;}' +
        // 공급자 카드
        '#' + SETTINGS_ID + ' .gctx-prov-list{display:flex;flex-direction:column;gap:8px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-card{border:1px solid rgba(255,255,255,0.12);' +
        'background:rgba(255,255,255,0.04);border-radius:10px;padding:10px 12px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-card-top{display:flex;align-items:center;gap:8px;min-width:0;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-name{font-size:13px;font-weight:600;overflow:hidden;' +
        'text-overflow:ellipsis;white-space:nowrap;min-width:0;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-actions{margin-left:auto;display:flex;gap:6px;flex:0 0 auto;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-danger{border-color:rgba(255,69,58,0.55);color:#ff8a82;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-danger:hover{background:rgba(255,69,58,0.12);}' +
        '#' + SETTINGS_ID + ' .gctx-prov-danger-solid{background:#ff453a;border-color:#ff453a;' +
        'color:#fff;font-weight:600;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-danger-solid:hover{background:#ff5c52;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-url{font:11px ui-monospace,SFMono-Regular,Menlo,monospace;' +
        'color:rgba(255,255,255,0.55);margin-top:4px;overflow:hidden;text-overflow:ellipsis;' +
        'white-space:nowrap;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-models{margin-top:8px;padding-top:7px;' +
        'border-top:1px solid rgba(255,255,255,0.07);}' +
        '#' + SETTINGS_ID + ' .gctx-prov-models-h{display:flex;align-items:center;gap:6px;' +
        'font-size:10px;font-weight:600;letter-spacing:0.2px;color:rgba(255,255,255,0.45);' +
        'margin-bottom:4px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-count{font-weight:400;color:rgba(255,255,255,0.42);}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mlist-view{list-style:none;margin:0;padding:0;' +
        'display:flex;flex-direction:column;gap:2px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mlist-view li{display:flex;align-items:center;gap:8px;' +
        'min-width:0;min-height:20px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mid{flex:1 1 auto;min-width:0;overflow:hidden;' +
        'text-overflow:ellipsis;white-space:nowrap;font:11px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;' +
        'color:rgba(255,255,255,0.86);}' +
        '#' + SETTINGS_ID + ' .gctx-prov-badge{font:600 9px/1 -apple-system,sans-serif;letter-spacing:0.2px;' +
        'color:#9ccaff;background:rgba(10,132,255,0.16);border:1px solid rgba(10,132,255,0.35);' +
        'border-radius:999px;padding:3px 6px;white-space:nowrap;flex:0 0 auto;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-warn{font-size:11px;line-height:1.45;color:#ffcf8a;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-meta{display:flex;flex-wrap:wrap;align-items:baseline;' +
        'gap:3px 14px;margin-top:7px;font-size:11px;color:rgba(255,255,255,0.55);}' +
        '#' + SETTINGS_ID + ' .gctx-prov-meta b{font-weight:500;color:rgba(255,255,255,0.82);' +
        'font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-confirm{margin-top:9px;padding:8px 10px;' +
        'border:1px solid rgba(255,69,58,0.35);background:rgba(255,69,58,0.08);border-radius:8px;' +
        'font-size:11px;line-height:1.5;color:#ffd2ce;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-confirm strong{font-weight:600;color:#fff;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-confirm-actions{display:flex;justify-content:flex-end;' +
        'gap:6px;margin-top:8px;}' +
        // 공급자 편집 카드 (설정 위에 뜨는 중첩 모달)
        '#' + SETTINGS_ID + ' .gctx-prov-editor-ov{position:fixed;inset:0;z-index:20;display:flex;' +
        'align-items:center;justify-content:center;padding:20px 24px 64px;background:rgba(0,0,0,0.45);}' +
        '#' + SETTINGS_ID + ' .gctx-prov-ecard{width:480px;max-width:94vw;max-height:calc(100vh - 84px);' +
        'display:flex;flex-direction:column;background:#1c1c1e;border:1px solid rgba(255,255,255,0.16);' +
        'border-radius:14px;box-shadow:0 24px 80px rgba(0,0,0,0.75);color:#fff;overflow:hidden;' +
        'line-height:normal;text-align:left;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-ehd{display:flex;align-items:center;gap:10px;' +
        'padding:12px 14px 12px 18px;border-bottom:1px solid rgba(255,255,255,0.1);' +
        'background:#1c1c1e;flex:0 0 auto;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-etitle{flex:1;font-size:15px;font-weight:700;' +
        'letter-spacing:-0.2px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-ebody{flex:1 1 auto;min-height:0;overflow-y:auto;' +
        'padding:2px 18px 12px;overscroll-behavior:contain;' +
        '-webkit-mask-image:linear-gradient(180deg,#000 0,#000 calc(100% - 16px),transparent 100%);' +
        'mask-image:linear-gradient(180deg,#000 0,#000 calc(100% - 16px),transparent 100%);}' +
        '#' + SETTINGS_ID + ' .gctx-prov-eft{display:flex;align-items:center;gap:8px;' +
        'padding:10px 16px;border-top:1px solid rgba(255,255,255,0.1);background:#1c1c1e;flex:0 0 auto;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-estatus{flex:1;min-width:0;min-height:14px;font-size:11px;' +
        'color:#8ab4f8;opacity:0.9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-field{padding:7px 0;border-bottom:1px solid rgba(255,255,255,0.06);}' +
        '#' + SETTINGS_ID + ' .gctx-prov-field:first-child{padding-top:3px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-field:last-child{border-bottom:0;padding-bottom:2px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-flabel{display:flex;align-items:center;justify-content:space-between;' +
        'gap:8px;font-size:12px;font-weight:600;line-height:1.3;margin-bottom:5px;' +
        'color:rgba(255,255,255,0.92);}' +
        '#' + SETTINGS_ID + ' .gctx-prov-opt{font-size:10px;font-weight:400;color:rgba(255,255,255,0.42);' +
        'margin-left:3px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mcount{font-size:10px;font-weight:500;color:#9ccaff;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-fhint{font-size:11px;color:rgba(255,255,255,0.55);' +
        'line-height:1.45;margin-top:4px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-ferr{font-size:11px;color:#ff8a82;line-height:1.45;' +
        'margin-top:4px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-ferr:empty{display:none;}' +
        '#' + SETTINGS_ID + ' input.gctx-prov-input{width:100%;max-width:none;height:34px;padding:0 11px;' +
        'font-size:13px;border-radius:8px;background:rgba(255,255,255,0.08);color:#fff;' +
        'border:1px solid rgba(255,255,255,0.14);outline:none;' +
        '-webkit-appearance:none;appearance:none;}' +
        '#' + SETTINGS_ID + ' input.gctx-prov-input::placeholder{color:rgba(255,255,255,0.3);}' +
        '#' + SETTINGS_ID + ' input.gctx-prov-input:focus{border-color:rgba(10,132,255,0.8);' +
        'box-shadow:0 0 0 3px rgba(10,132,255,0.2);}' +
        '#' + SETTINGS_ID + ' .gctx-prov-select{width:100%;max-width:none;height:34px;' +
        'font-size:13px;border-radius:8px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-keyrow{display:flex;gap:6px;align-items:center;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-keyrow .gctx-prov-input{flex:1;min-width:0;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-eye{width:34px;height:34px;flex:0 0 auto;display:flex;' +
        'align-items:center;justify-content:center;background:rgba(255,255,255,0.06);' +
        'border:1px solid rgba(255,255,255,0.14);border-radius:8px;color:rgba(255,255,255,0.72);' +
        'font-size:11px;cursor:pointer;padding:0;font-family:inherit;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-eye:hover{background:rgba(255,255,255,0.12);color:#fff;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mlabel{justify-content:space-between;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mbox{border:1px solid rgba(255,255,255,0.12);' +
        'background:rgba(255,255,255,0.04);border-radius:10px;padding:8px 10px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mact{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mact-gap{margin-top:7px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mact .gctx-cfg-mini{display:inline-flex;align-items:center;gap:6px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-spin{display:inline-block;width:10px;height:10px;' +
        'border:1.5px solid rgba(255,255,255,0.25);border-top-color:#fff;border-radius:50%;' +
        'animation:gctx-prov-spin 0.8s linear infinite;}' +
        '@keyframes gctx-prov-spin{to{transform:rotate(360deg);}}' +
        '@media (prefers-reduced-motion:reduce){#' + SETTINGS_ID + ' .gctx-prov-spin{animation:none;}}' +
        '#' + SETTINGS_ID + ' .gctx-prov-state{font-size:11px;color:rgba(255,255,255,0.55);' +
        'line-height:1.45;margin-top:5px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-state:first-child{margin-top:0;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-state.ok{color:#6ee787;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-state.err{color:#ff8a82;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mtoolbar{display:flex;align-items:center;' +
        'justify-content:space-between;gap:8px;margin-bottom:6px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mtlabel{font-size:11px;color:rgba(255,255,255,0.72);font-weight:500;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-link{background:none;border:0;padding:0;margin:0;' +
        'font:500 11px -apple-system,sans-serif;color:#7fc0ff;cursor:pointer;text-decoration:none;' +
        'white-space:nowrap;font-family:inherit;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-link:hover{color:#b3d7ff;text-decoration:underline;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mlist{height:128px;overflow-y:auto;' +
        'border:1px solid rgba(255,255,255,0.08);border-radius:7px;background:rgba(0,0,0,0.14);' +
        'padding:2px;overscroll-behavior:contain;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mlist.saved{height:auto;max-height:128px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mrow{display:flex;align-items:center;gap:8px;height:24px;' +
        'padding:0 6px;border-radius:5px;cursor:pointer;min-width:0;' +
        'font:11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;color:rgba(255,255,255,0.82);}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mrow:hover{background:rgba(255,255,255,0.06);}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mrow input[type=checkbox]{position:absolute;width:1px;' +
        'height:1px;opacity:0;pointer-events:none;margin:0;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mcheck{width:14px;height:14px;flex:0 0 auto;' +
        'border:1px solid rgba(255,255,255,0.32);border-radius:4px;background:rgba(255,255,255,0.04);' +
        'display:flex;align-items:center;justify-content:center;color:#fff;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mcheck svg{opacity:0;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mrow input:checked + .gctx-prov-mcheck{background:#0a84ff;' +
        'border-color:#0a84ff;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mrow input:checked + .gctx-prov-mcheck svg{opacity:1;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-mrow input:focus-visible + .gctx-prov-mcheck{outline:2px solid rgba(10,132,255,0.75);outline-offset:1px;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-connrow{display:flex;align-items:center;gap:9px;flex-wrap:wrap;}' +
        '#' + SETTINGS_ID + ' .gctx-prov-connrow .gctx-prov-state{margin-top:0;min-width:0;flex:1 1 180px;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-btn:disabled{opacity:0.4;cursor:default;}' +
        '#' + SETTINGS_ID + ' .gctx-cfg-btn-primary:disabled:hover{background:#0a84ff;border-color:#0a84ff;}' +
        '#' + SETTINGS_ID + ' button:focus-visible,#' + SETTINGS_ID + ' select:focus-visible,' +
        '#' + SETTINGS_ID + ' input:focus-visible{outline:2px solid rgba(10,132,255,0.7);outline-offset:1px;}';
      (document.head || document.documentElement).appendChild(st);
    } catch (e) {}
  }

  // 텍스트 노드 타겟 대응: parentElement는 텍스트에서 undefined라 parentNode로 순회
  function inUI(t) {
    try {
      let el = t;
      while (el) {
        if (el.hasAttribute && el.hasAttribute(UI_ATTR)) return true;
        if (el.id === MENU_ID || el.id === ICON_ID || el.id === STATUS_ID || el.id === TOAST_ID || el.id === LOAD_ID || el.id === MV_ID || el.id === MVBAR_ID) return true;
        el = el.parentNode;
      }
    } catch (e) {}
    return false;
  }

  function toast(msg, ms) {
    try {
      let f = document.getElementById(TOAST_ID);
      if (!f) {
        f = document.createElement('div');
        f.id = TOAST_ID;
        f.setAttribute(UI_ATTR, '1');
        (document.body || document.documentElement).appendChild(f);
      }
      f.textContent = msg;
      f.classList.remove('gctx-link');
      f.onclick = null;
      // 상태바가 떠 있으면 그 위로 올린다 — 같은 하단 중앙에서 겹치지 않게.
      const bar = document.getElementById(STATUS_ID);
      f.style.bottom = bar && bar.classList.contains('gctx-open') ? '60px' : '32px';
      f.classList.add('gctx-open');
      clearTimeout(f.__t);
      f.__t = setTimeout(hideToast, ms || 2500);
    } catch (e) {}
  }

  function hideToast() {
    try {
      const f = document.getElementById(TOAST_ID);
      if (f) { f.classList.remove('gctx-open'); f.onclick = null; }
    } catch (e) {}
  }

  // 하단 상태바 (번역 중 지속 표시 → 완료 후 원문 보기 버튼)
  function ensureStatus() {
    let s = document.getElementById(STATUS_ID);
    if (s) return s;
    s = document.createElement('div');
    s.id = STATUS_ID;
    s.setAttribute(UI_ATTR, '1');
    s.setAttribute('role', 'status');
    s.setAttribute('aria-live', 'polite');
    s.addEventListener('mousedown', (ev) => { try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {} }, true);
    // 마우스를 올리면 자동 숨김을 멈춘다 — 읽거나 누를 시간을 준다.
    s.addEventListener('mouseenter', () => { statusDisarmHide(); });
    s.addEventListener('mouseleave', () => { if (!busy && on) statusArmHide(3000); });
    const txt = document.createElement('span');
    txt.className = 'gctx-stxt';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gctx-sbtn';
    btn.tabIndex = -1;
    btn.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
      if (busy) { cancelTranslate(); return; }
      if (on) { restore(); statusHide(); toast(tr('원문 복원됨')); log('restore'); }
    });
    s.appendChild(txt);
    s.appendChild(btn);
    (document.body || document.documentElement).appendChild(s);
    return s;
  }

  function statusDisarmHide() {
    try { if (statusTimer) { clearTimeout(statusTimer); statusTimer = 0; } } catch (e) {}
  }

  // 완료 후 자동 숨김. 그 뒤에도 우클릭 메뉴의 "원문 복원"으로 되돌릴 수 있다.
  function statusArmHide(ms) {
    statusDisarmHide();
    try {
      statusTimer = setTimeout(() => {
        statusTimer = 0;
        if (!busy) statusHide();
      }, ms || 8000);
    } catch (e) {}
  }

  function statusProgress(done, total) {
    try {
      ensureStyle();
      const s = ensureStatus();
      statusDisarmHide(); // 진행 중에는 사라지지 않는다
      s.querySelector('.gctx-stxt').textContent = tr('번역 중… {done}/{total} · {engine}', { done: done, total: total, engine: engineLabel() });
      const b = s.querySelector('.gctx-sbtn');
      // 페이지 번역은 요청 상한이 없다 — 멈출 수단을 항상 둔다(사용자 확정, PLAN_v0.10 §0).
      b.textContent = tr('중단');
      b.disabled = false;
      b.style.display = '';
      if (!statusSuppressed) s.classList.add('gctx-open');
    } catch (e) {}
  }

  function statusDone() {
    try {
      const s = ensureStatus();
      const warn = checked.size ? tr(' · 확인 {n}', { n: checked.size }) : '';
      const sideSuffix = sideView ? tr(' (같이 보기)') : '';
      s.querySelector('.gctx-stxt').textContent = (skipped > 0
        ? tr('번역됨 ({n}건 원문 유지)', { n: skipped }) + sideSuffix
        : tr('번역됨') + sideSuffix) + ' · ' + engineLabel() + warn;
      const b = s.querySelector('.gctx-sbtn');
      b.textContent = tr('원문 보기');
      b.disabled = false;
      b.style.display = '';
      if (!statusSuppressed) {
        s.classList.add('gctx-open');
        statusArmHide(8000);
      }
    } catch (e) {}
  }

  function statusHide() {
    try {
      statusDisarmHide();
      const s = document.getElementById(STATUS_ID);
      if (s) s.classList.remove('gctx-open');
    } catch (e) {}
  }

  function hideMenu() {
    try {
      const m = document.getElementById(MENU_ID);
      if (m) m.classList.remove('gctx-open');
    } catch (e) {}
  }

  function hideIcon() {
    try {
      const ic = document.getElementById(ICON_ID);
      if (ic) ic.classList.remove('gctx-open');
    } catch (e) {}
  }

  function hideAll() {
    hideMenu();
    hideIcon();
    clearTimeout(hideTimer);
  }

  // 자동 숨김 (0 = 안 숨김)
  function scheduleHide() {
    clearTimeout(hideTimer);
    const ms = cfgHideMs();
    if (ms) hideTimer = setTimeout(hideAll, ms);
  }

  // 우클릭 시 진입 아이콘만 표시. 클릭 시 전체 메뉴로 확장.
  // 네이티브 메뉴는 별도 OS 창 → 위치·크기를 JS로 읽을 수 없고 z-index로 덮을 수도 없다.
  // 네이티브 메뉴의 첫 행 **세로 중앙**이 커서에 오므로, 아이콘도 커서 세로 중앙에 맞춘다
  // (아이콘이 첫 행과 같은 높이에 놓여 메뉴 옆에 붙어 보인다).
  function showIcon(x, y) {
    ensureStyle();
    hideMenu();
    lastX = x; lastY = y;
    let ic = document.getElementById(ICON_ID);
    if (!ic) {
      ic = document.createElement('button');
      ic.id = ICON_ID;
      ic.type = 'button';
      ic.textContent = '•••';
      ic.setAttribute(UI_ATTR, '1');
      ic.tabIndex = -1; // 포커스 스틸 방지 (입력창 포커스 유지)
      ic.addEventListener('mousedown', (ev) => { try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {} }, true);
      // 아이콘 1클릭 = 메뉴 열기. **우클릭 원점**을 앵커로 쓴다 — 네이티브 메뉴가 열린
      // 그 자리에 우리 메뉴가 겹치도록. 아이콘 클릭점을 쓰면 아이콘 폭(32px)만큼 왼쪽으로
      // 밀려 네이티브 메뉴와 어긋난다.
      ic.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
        hideIcon();
        clearTimeout(hideTimer);
        showMenu(lastX, lastY);
      });
      (document.body || document.documentElement).appendChild(ic);
    }
    try {
      const s = 32, GAP = 12;
      // 기본: 커서 왼쪽(네이티브 메뉴가 열리는 오른쪽의 반대편). 오른쪽 설정은 겹칠 수 있음.
      const lx = cfg.icon.side === 'right'
        ? Math.min(x + GAP, window.innerWidth - s - 8)
        : Math.max(4, x - s - GAP);
      const ly = Math.max(4, Math.min(y - s / 2, window.innerHeight - s - 8));
      ic.style.left = lx + 'px';
      ic.style.top = ly + 'px';
    } catch (e) {}
    ic.classList.add('gctx-open');
    scheduleHide();
  }

  // 네이티브 메뉴와 같은 **세로 위치**: 첫 행 중앙이 커서에 오도록 위로 MENU_TOP_INSET 만큼 올린다.
  // (예전에는 메뉴를 커서 기준 세로 중앙에 놓아, 커서가 가운데 항목 위에 얹혔다.
  //  Siri 항목이 빠진 뒤로는 첫 행이 곧 커서라 '읽기 모드로 보기'가 기본 선택처럼 보였다.)
  // 버튼 WRAP_AT개 이상이면 2열 랩. 네이티브 메뉴는 그대로 둠, preventDefault 없음
  function showMenu(x, y) {
    ensureStyle();
    let m = document.getElementById(MENU_ID);
    if (!m) {
      m = document.createElement('div');
      m.id = MENU_ID;
      m.setAttribute(UI_ATTR, '1');
      m.addEventListener('mousedown', (ev) => { try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {} }, true);
      (document.body || document.documentElement).appendChild(m);
    }
    while (m.firstChild) m.removeChild(m.firstChild);
    const list = visibleItems();
    let btnCount = 0;
    list.forEach((it) => { if (!it.sep) btnCount++; });
    try { m.classList.toggle('gctx-2col', btnCount >= WRAP_AT); } catch (e) {}
    list.forEach((it) => {
      if (it.sep) {
        const s = document.createElement('div');
        s.className = 'gctx-sep';
        m.appendChild(s);
        return;
      }
      const btn = document.createElement('button');
      btn.type = 'button';
      try {
        btn.textContent = it.label();
        btn.disabled = !it.enabled();
        // 메타(엔진 이름)는 ::after 로 그린다 — textContent 를 건드리지 않아
        // 항목 이름으로 버튼을 찾는 기존 로직·테스트가 그대로 동작한다.
        const meta = it.meta ? it.meta() : '';
        if (meta) btn.setAttribute('data-gctx-meta', meta);
      } catch (e) { btn.textContent = it.id; }
      btn.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
        hideAll();
        try { it.run(); } catch (err) { log('item ERROR:', it.id, err && err.message || err); }
      });
      m.appendChild(btn);
    });
    m.classList.add('gctx-open');
    try {
      const w = m.offsetWidth || 210, h = m.offsetHeight || 80;
      const lx = Math.max(4, Math.min(x - CURSOR_INSET, window.innerWidth - w - 8));
      const ly = Math.max(4, Math.min(y - MENU_TOP_INSET, window.innerHeight - h - 8));
      m.style.left = Math.round(lx) + 'px';
      m.style.top = Math.round(ly) + 'px';
    } catch (e) {}
    scheduleHide();
  }

  function koreanHeavy(s) {
    const m = s.match(/[\uAC00-\uD7A3\u3131-\u318E\u1100-\u11FF]/g);
    const k = m ? m.length : 0;
    const letters = (s.match(/[A-Za-z\u00C0-\u024F\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7A3]/g) || []).length;
    return letters > 0 && k / letters > 0.5;
  }

  // v0.1.53: 숨김 노드 제외. display:none·hidden·visibility:hidden·닫힌 details 내용·크기 0인
  // 요소처럼 getClientRects()가 비는 노드는 보내지 않는다. 표시 전환은 startObserver 의
  // class/style/hidden/open 속성 관찰 → scheduleScan 으로 다시 수집해 번역한다.
  // 숨김 때문에 건너뛴 텍스트의 부모들 — 속성 변경이 이 부모(또는 조상)에 생겼을 때만
  // 다시 스캔해, 페이지 애니메이션의 class/style 변경으로 매번 재수집하지 않게 한다.
  let trHiddenParents = new Set();
  function trHiddenRevealed(t) {
    if (!t || typeof t.contains !== 'function' || !trHiddenParents.size) return false;
    try {
      for (const p of trHiddenParents) {
        if (t.contains(p)) return true;
      }
    } catch (e) {}
    return false;
  }

  // 요소별 캐시(collect 1회 범위)로 형제 텍스트 노드가 같은 부모를 반복 계산하지 않게 한다.
  function trHiddenCheck() {
    const cache = new Map();
    const isHidden = (el) => {
      if (!el || el.nodeType !== 1) return false;
      if (cache.has(el)) return cache.get(el);
      let res = false;
      try {
        const cs = getComputedStyle(el);
        if (cs.display === 'contents') res = isHidden(el.parentElement);
        else if (cs.visibility === 'hidden' || cs.visibility === 'collapse') res = true;
        else if (el.getClientRects && el.getClientRects().length === 0) res = true;
      } catch (e) {}
      cache.set(el, res);
      return res;
    };
    return isHidden;
  }

  // 페이지 단위 판정 없음 (혼합 페이지 오차단 방지). 노드 단위로만 한국어 제외.
  function collect() {
    const out = [];
    const hiddenParents = new Set();
    const isHidden = trHiddenCheck();
    try {
      // 읽기 모드가 열려 있으면 그 본문만 번역한다 (뒤 페이지까지 두 번 번역하지 않게).
      let rootEl = document.body;
      if (readerOpen) {
        const art = document.querySelector('#' + READER_ID + ' .gctx-rd-art');
        if (art) rootEl = art;
      }
      const w = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => {
          try {
            if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
            const p = n.parentElement;
            if (!p) return NodeFilter.FILTER_REJECT;
            if (tailSlots.has(n)) return NodeFilter.FILTER_REJECT; // 코드 꼬리에 끼운 번역문
            let el = p;
            while (el) {
              if (el.id === MENU_ID || el.id === ICON_ID || el.id === STATUS_ID || el.id === TOAST_ID || el.id === LOAD_ID || el.id === MV_ID || el.id === MVBAR_ID) return NodeFilter.FILTER_REJECT;
              if (el.hasAttribute && el.hasAttribute(UI_ATTR)) return NodeFilter.FILTER_REJECT;
              // 사용자명·핸들은 번역하면 안 된다. 실측: `FailedGradAdmissions` → `실패한 졸업 입학`,
              // `ECrispy` → `황갈색의`, `u/megablue` → `유/메가블루`. 프로필 링크·작성자 표식으로 거른다.
              if (el.tagName === 'A') {
                const href = el.getAttribute('href') || '';
                if (/(?:^|\/)(?:user|u|people|profile)\//i.test(href) ||
                    (el.getAttribute('rel') || '').toLowerCase().indexOf('author') >= 0) return NodeFilter.FILTER_REJECT;
              }
              const tid = el.getAttribute ? (el.getAttribute('data-testid') || '') : '';
              if (tid && /author|username|user-name|screen-?name|handle/i.test(tid)) return NodeFilter.FILTER_REJECT;
              // 코드·명령은 번역기가 건드리면 안 된다 (엣지: --enable-logging → ----활성화 로그).
              const et = el.tagName;
              if (et === 'CODE' || et === 'PRE' || et === 'KBD' || et === 'SAMP' || et === 'VAR') return NodeFilter.FILTER_REJECT;
              el = el.parentElement;
            }
            const tag = p.tagName;
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' ||
              tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' || tag === 'OPTION') return NodeFilter.FILTER_REJECT;
            if (p.isContentEditable) return NodeFilter.FILTER_REJECT;
            const s = n.nodeValue.trim();
            if (s.length < 2 || s.length > 2000) return NodeFilter.FILTER_REJECT;
            if (!/[A-Za-z\u00C0-\u024F\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7A3]/.test(s)) return NodeFilter.FILTER_REJECT;
            // 이미 한국어인 문단 건너뛰기는 목적 언어가 한국어일 때만. 다른 목적 언어에서는
            // 한국어 페이지도 번역해야 하므로 서버ㆍ프롬프트의 같은 언어 판정에 맡긴다.
            if (isKoTarget() && koreanHeavy(s)) return NodeFilter.FILTER_REJECT;
            if (orig.has(n)) return NodeFilter.FILTER_REJECT;
            if (isHidden(p)) { hiddenParents.add(p); return NodeFilter.FILTER_REJECT; }
            return NodeFilter.FILTER_ACCEPT;
          } catch (e) { return NodeFilter.FILTER_REJECT; }
        }
      });
      let n;
      while ((n = w.nextNode())) {
        out.push(n);
        if (out.length >= 2000) break;
      }
      trHiddenParents = hiddenParents;
    } catch (e) {}
    return out;
  }

  // ---- 번역 엔진: ZenChat Bridge (맥 앱 127.0.0.1:8793 → 휴대폰 Zen) ----
  // 왜 fetch 가 아닌가 — 서버는 CORS 헤더를 **일절** 주지 않는다(방문 페이지가 로컬 서버를
  // 두드리지 못하게 하는 가드다). 그래서 확장 컨텍스트에서 CORS 를 우회하는 GM.xmlHttpRequest 를 쓴다.
  // 페이지 본문·번역문은 어디에도 저장하지 않는다 — 콘솔에는 길이·건수만 남긴다.
  function bridgeBase() {
    const url = (draft && draft.bridge && draft.bridge.url) || cfg.bridge.url;
    return cfgBridgeUrl(url);
  }

  function appleBase() {
    const url = (draft && draft.bridge && draft.bridge.appleUrl) || cfg.bridge.appleUrl;
    return cfgBridgeUrl(url, APPLE_DEFAULT);
  }

  function bridgeRequest(method, path, body, timeout, base) {
    return new Promise((resolve, reject) => {
      let api = null;
      try { api = typeof GM !== 'undefined' && GM && GM.xmlHttpRequest; } catch (e) {}
      if (typeof api !== 'function') {
        reject(new Error(tr('Userscripts 확장 권한이 필요합니다 (GM.xmlHttpRequest)')));
        return;
      }
      const headers = {};
      headers[BRIDGE_HEADER] = '1';
      if (body != null) headers['Content-Type'] = 'application/json';
      try {
        api.call(GM, {
          method: method,
          url: (base || bridgeBase()) + path,
          headers: headers,
          data: body == null ? undefined : JSON.stringify(body),
          responseType: 'text',
          timeout: timeout || 80000,
          onload: (res) => {
            let json = null;
            try { json = JSON.parse(res.responseText); } catch (e) {}
            resolve({ status: res.status, json: json, headers: res.responseHeaders || '' });
          },
          onerror: () => reject(new Error(tr('ZenChat Bridge(맥 앱)가 꺼져 있습니다'))),
          ontimeout: () => reject(new Error(tr('번역 응답이 없습니다 · 잠시 뒤 다시 시도'))),
          onabort: () => reject(new Error(tr('번역이 취소되었습니다'))),
        });
      } catch (e) {
        reject(new Error(tr('ZenChat Bridge 요청을 만들지 못했습니다')));
      }
    });
  }

  // 서버가 준 상태를 사용자 문구로 바꾼다. 코드 정본: docs/api/ENDPOINTS.md §맥 연결.
  function bridgeError(res) {
    const code = res.json && res.json.error_code;
    if (res.status === 409 || code === 'E-MAC-XLATE-0002') return tr('휴대폰에서 Zen이 꺼져 있습니다');
    if (res.status === 429 || code === 'E-MAC-XLATE-0003') return tr('요청이 몰렸습니다 · 잠시 뒤 다시 시도');
    if (res.status === 403) return tr('ZenChat Bridge 가 요청을 거부했습니다');
    if (res.status === 502 && code === 'E-MAC-XLATE-0005') return tr('휴대폰과 연결되어 있지 않습니다');
    const msg = res.json && res.json.error;
    return msg ? tr('번역 실패: {msg}', { msg: msg }) : tr('번역 실패 (HTTP {status})', { status: res.status });
  }

  function bridgeOne(texts) {
    const target = engineTargetCode('zenchat') || 'ko';
    return bridgeRequest('POST', '/translate', { texts: texts, target: target }, 90000)
      .then((res) => {
        const data = res.json;
        if (res.status !== 200 || !data || !Array.isArray(data.texts)) throw new Error(bridgeError(res));
        if (data.texts.length !== texts.length) throw new Error(tr('번역 응답 개수가 맞지 않습니다'));
        return data.texts.map((t, idx) => {
          // 폰이 한국어로 판정한 문단은 `skipped` 로 표시되고 원문이 그대로 돌아온다.
          if (typeof t === 'string' && t) return t;
          skipped++;
          log('skip item, keep original:', String(texts[idx]).slice(0, 40));
          return texts[idx];
        });
      });
  }

  // ---- 번역 엔진: Apple 번역 (기기 내, ZenChat Bridge 8794) ----
  // Translation.framework 를 로컬 HTTP 로 감싼 것이라 본문이 맥 밖으로 나가지 않는다.
  // 계약: X-ZenChat-Bridge 헤더 필수, 200 이면 개수·순서 불변, `skipped` 로 이미 한국어인 문단을
  // 알려 준다. 문단당 ~1.4초라 짧은 글에 알맞다.
  // 폴백: 포트 닫힘(꺼짐)·503(언어팩 없음·세션 준비 중)은 **조용히** 8793(젠챗)으로 넘긴다.
  // 계약서 §7.1 이 요구하는 동작이다. 그 밖의 오류는 사용자에게 보여 준다.
  function appleError(res) {
    const code = res.json && res.json.code;
    if (code === 'langpack_required') return tr('애플 번역 언어팩이 필요합니다 · ZenChat Bridge 설정에서 내려받으세요');
    if (res.status === 503) return tr('애플 번역이 아직 준비되지 않았습니다 · 잠시 뒤 다시 시도');
    if (res.status === 504) return tr('애플 번역 시간 초과 · 문단이 많으면 젠챗을 쓰세요');
    if (res.status === 413) return tr('애플 번역 요청이 너무 큽니다');
    if (res.status === 403) return tr('애플 번역이 요청을 거부했습니다');
    return tr('애플 번역 실패 (HTTP {status})', { status: res.status });
  }

  function appleOne(texts) {
    const target = engineTargetCode('apple') || 'ko';
    return bridgeRequest('POST', '/translate', { texts: texts, target: target }, 90000, appleBase())
      .then((res) => {
        const data = res.json;
        if (res.status === 200 && data && Array.isArray(data.texts)) {
          if (data.texts.length !== texts.length) throw new Error(tr('번역 응답 개수가 맞지 않습니다'));
          const skippedIn = Array.isArray(data.skipped) ? data.skipped : [];
          const markRe = /GCTX[TN]\s*\d+/gi;
          return data.texts.map((t, idx) => {
            if (typeof t === 'string' && t) {
              // X-Marker-Loss 는 배치 전체 값이라, `skipped`(이미 한국어) 문단까지 센다.
              // 문단별로 입력·출력의 자리표시자 개수를 직접 비교해 진짜 손실만 남긴다.
              // (실측: `Posted by · 7h ago` 는 마커뿐이라 skipped 로 오고 헤더만 손실로 잡혔다.)
              if (!skippedIn[idx]) {
                const a = (String(texts[idx]).match(markRe) || []).length;
                const b = (String(t).match(markRe) || []).length;
                if (b < a) log('apple marker loss ' + (a - b) + ', node fallback will retry');
              }
              return t;
            }
            skipped++;
            log('skip item #' + idx + ' len=' + String(texts[idx]).length);
            return texts[idx];
          });
        }
        const code = data && data.code;
        if (res.status === 503 || code === 'langpack_required') {
          log('apple unavailable (' + (code || res.status) + '), fallback zenchat');
          return bridgeOne(texts);
        }
        throw new Error(appleError(res));
      }, (err) => {
        // 연결 거부 = Apple 번역 꺼짐. 오류 배너 대신 폰 경로로 넘긴다.
        log('apple unreachable (' + (err && err.message || err) + '), fallback zenchat');
        return bridgeOne(texts).catch(() => {
          throw new Error(tr('애플 번역과 ZenChat Bridge 가 모두 꺼져 있습니다'));
        });
      });
  }

  // ---- 번역 엔진 2: Edge 번역 (젠챗이 안 될 때) ----
  // 맥 앱·휴대폰이 필요 없고 키도 없다. 고유명사 등 일부를 빈 문자열로 돌려주면(실측: 近畿)
  // 원문을 유지하고 계속한다. 문단은 외부 번역 서비스로 전송된다 — 설정에 그 사실을 적는다.
  function edgePost(texts) {
    const code = engineTargetCode('edge') || 'en';
    const url = EDGE_API_BASE + encodeURIComponent(code) + EDGE_API_TAIL;
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(texts)
    }).then((res) => {
      if (!res.ok) throw new Error(tr('엣지 번역 실패 (HTTP {status})', { status: res.status }));
      return res.json();
    }).then((data) => {
      if (!Array.isArray(data) || data.length !== texts.length) throw new Error(tr('엣지 번역 응답이 이상합니다'));
      return data.map((item, idx) => {
        const t = item && item.translations && item.translations[0] && item.translations[0].text;
        if (typeof t === 'string' && t) return t;
        skipped++;
        log('skip item #' + idx + ' len=' + String(texts[idx]).length);
        return texts[idx];
      });
    });
  }

  // v0.1.53: Google 과 같은 그룹 실패 분할 재시도(429 는 제외).
  function edgeOne(texts, depth) {
    const d = depth || 0;
    return edgePost(texts).catch((err) => {
      const msg = err && err.message || String(err);
      if (texts.length <= 1 || d >= 2 || /429|몰렸/.test(msg)) throw err;
      const mid = Math.floor(texts.length / 2);
      log('edge split retry n=' + texts.length + ' -> ' + mid + '+' + (texts.length - mid));
      return Promise.all([
        edgeOne(texts.slice(0, mid), d + 1),
        edgeOne(texts.slice(mid), d + 1)
      ]).then((parts) => parts[0].concat(parts[1]));
    });
  }

  // ---- 번역 엔진 3: 구글 번역 (Chrome 번역과 같은 서비스, 기본값) ----
  // Chrome/Safari 의 내장 번역은 JS에 열려 있지 않다. 대신 Chrome 번역 페이지가 쓰는
  // 비공식 엔드포인트를 그대로 호출한다. 키가 없고 CORS 가 `*` 라 fetch 로 보낸다.
  // `sl=auto` 응답은 문단별 [번역, 감지언어] 쌍이라, 감지 언어가 ko 인 문단은 원문을 유지한다.
  function googlePost(texts) {
    const code = engineTargetCode('google') || 'ko';
    const url = GOOGLE_API_BASE + encodeURIComponent(code);
    const body = new URLSearchParams();
    texts.forEach((t) => body.append('q', t));
    return fetch(url, { method: 'POST', body: body })
      .then((res) => {
        if (res.status === 429) {
          const e = new Error(tr('요청이 몰렸습니다 · 잠시 뒤 다시 시도'));
          e.rateLimited = true;
          throw e;
        }
        if (!res.ok) throw new Error(tr('구글 번역 실패 (HTTP {status})', { status: res.status }));
        return res.json();
      })
      .then((data) => {
        if (!Array.isArray(data) || data.length !== texts.length) throw new Error(tr('구글 번역 응답이 이상합니다'));
        return data.map((item, idx) => {
          const pair = Array.isArray(item) ? item : [item, ''];
          const t = pair[0];
          // 감지 언어가 목적 언어와 같으면 원문을 유지한다(기본 ko: 기존 동작과 같음).
          if (pair[1] === code) {
            skipped++;
            log('skip item #' + idx + ' (' + code + ') len=' + String(texts[idx]).length);
            return texts[idx];
          }
          if (typeof t === 'string' && t) return t;
          skipped++;
          log('skip item #' + idx + ' len=' + String(texts[idx]).length);
          return texts[idx];
        });
      });
  }

  // v0.1.53: 그룹 요청 실패(응답 개수 불일치·HTTP 오류·네트워크) 시 그룹을 절반으로 쪼개 재시도.
  // 429(요청 몰림)는 쪼개면 요청이 더 늘어나므로 재시도하지 않고 그대로 알린다.
  function googleOne(texts, depth) {
    const d = depth || 0;
    return googlePost(texts).catch((err) => {
      const msg = err && err.message || String(err);
      if (texts.length <= 1 || d >= 2 || (err && err.rateLimited) || msg.indexOf('몰렸') >= 0) throw err;
      const mid = Math.floor(texts.length / 2);
      log('google split retry n=' + texts.length + ' -> ' + mid + '+' + (texts.length - mid));
      return Promise.all([
        googleOne(texts.slice(0, mid), d + 1),
        googleOne(texts.slice(mid), d + 1)
      ]).then((parts) => parts[0].concat(parts[1]));
    });
  }

  // ---- 번역 엔진 4: 네이버 파파고 (papago.naver.com 웹 번역) ----
  // 한 요청에 한 덩어리(text)만 받는다. 우리는 문단들을 "\n\n" 로 이어 보내고 응답을 다시
  // 문단 단위로 나눈다 — 파파고가 문단 경계를 그대로 유지하는 것을 실측했다.
  // 경계가 사라지면 문단별로 다시 보낸다(안전망).
  function papagoPost(text, timeout) {
    return new Promise((resolve, reject) => {
      let api = null;
      try { api = typeof GM !== 'undefined' && GM && GM.xmlHttpRequest; } catch (e) {}
      if (typeof api !== 'function') {
        reject(new Error(tr('Userscripts 확장 권한이 필요합니다 (GM.xmlHttpRequest)')));
        return;
      }
      const code = engineTargetCode('papago');
      if (!code) {
        reject(new Error(engineTargetUnsupportedMsg('papago')));
        return;
      }
      const body = new URLSearchParams();
      body.append('source', 'auto');
      body.append('target', code);
      body.append('text', text);
      body.append('dict', 'false');
      body.append('useGlossary', 'false');
      body.append('honorific', 'false');
      body.append('dictDisplay', '30');
      body.append('usageAgreed', 'false');
      try {
        api.call(GM, {
          method: 'POST',
          url: PAPAGO_API,
          headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
          data: body.toString(),
          responseType: 'text',
          timeout: timeout || 25000,
          onload: (res) => {
            let json = null;
            try { json = JSON.parse(res.responseText); } catch (e) {}
            resolve({ status: res.status, json: json });
          },
          onerror: () => reject(new Error(tr('파파고에 연결하지 못했습니다'))),
          ontimeout: () => reject(new Error(tr('파파고 응답이 없습니다 · 잠시 뒤 다시 시도'))),
          onabort: () => reject(new Error(tr('번역이 취소되었습니다'))),
        });
      } catch (e) {
        reject(new Error(tr('파파고 요청을 만들지 못했습니다')));
      }
    });
  }

  function papagoOne(texts) {
    const joined = texts.map((t) => String(t).replace(/\s+/g, ' ')).join('\n\n');
    return papagoPost(joined).then((res) => {
      if (res.status === 429) {
        const e = new Error(tr('요청이 몰렸습니다 · 잠시 뒤 다시 시도'));
        e.rateLimited = true;
        throw e;
      }
      if (res.status !== 200) throw new Error(tr('파파고 번역 실패 (HTTP {status})', { status: res.status }));
      const data = res.json;
      if (!data || typeof data.translatedText !== 'string') throw new Error(tr('파파고 응답이 이상합니다'));
      if (data.srcLangType === engineTargetCode('papago')) {
        skipped += texts.length;
        return texts.slice();
      }
      const parts = data.translatedText.split(/\n{2,}/);
      if (parts.length === texts.length) return parts;
      // 문단 경계가 사라졌으면 한 문단씩 다시 (순차 — 파파고가 연속 요청을 잘 받는다)
      log('papago paragraph split mismatch ' + parts.length + '/' + texts.length + ', retry per paragraph');
      let chain = Promise.resolve([]);
      texts.forEach((t) => {
        chain = chain.then((acc) => {
          if (cancelled) return acc;
          return papagoPost(String(t).replace(/\s+/g, ' ')).then((r) => {
            const out = r.json && r.json.translatedText;
            return acc.concat(typeof out === 'string' && out ? [out] : [t]);
          }, () => acc.concat([t]));
        });
      });
      return chain;
    });
  }

  // ---- 번역 엔진 6: OpenAI 호환 공급자 (/models·/chat/completions) ----
  // 공급자마다 주소·API 키·원문 언어와 사용자가 /models 에서 골라 저장한 모델 배열을 둔다.
  // 엔진 참조 `oai:<providerId>:<enc(model)>` 하나로 공급자-모델을 해석한다. 문단을 빈 줄로
  // 묶어 한 요청에 보내고, 시스템 지시문으로 한국어 번역·자리표시자([[GCTXN0]]) 보존을 요구한다.
  // 응답이 문단 수와 맞지 않으면 문단별로 재시도한다. CORS·키 헤더 때문에 GM.xmlHttpRequest 를
  // 쓰고, oaiOne 이 OAI_PARALLEL 개씩 병렬로 보내 그룹 워커(TR_PARALLEL)와 곱해 최대 4개
  // 묶음 요청이 동시에 나간다.
  function oaiResolveRef(ref, providers) {
    const pr = oaiParseRef(ref);
    if (!pr) return null;
    const provider = oaiFindProvider(providers, pr.id);
    if (!provider || !oaiHasModel(provider, pr.model)) return null;
    return { provider: provider, model: pr.model };
  }

  function oaiProviderName(p) {
    return cfgOaiName(p && p.name, '') || cfgOaiId(p && p.id) || tr('공급자');
  }

  function oaiBase(p) {
    return cfgOaiUrl(p && p.url, '');
  }

  function oaiRequest(p, method, path, body, timeout) {
    return new Promise((resolve, reject) => {
      let api = null;
      try { api = typeof GM !== 'undefined' && GM && GM.xmlHttpRequest; } catch (e) {}
      if (typeof api !== 'function') {
        reject(new Error(tr('Userscripts 확장 권한이 필요합니다 (GM.xmlHttpRequest)')));
        return;
      }
      const name = oaiProviderName(p);
      const base = oaiBase(p);
      if (!base) {
        reject(new Error(tr('{name} API 주소가 없습니다 · 설정에서 주소를 입력하세요', { name: name })));
        return;
      }
      const headers = {};
      const key = cfgApiKey(p && p.key);
      if (key) headers.Authorization = 'Bearer ' + key;
      if (body != null) headers['Content-Type'] = 'application/json';
      try {
        api.call(GM, {
          method: method,
          url: base + path,
          headers: headers,
          data: body == null ? undefined : JSON.stringify(body),
          responseType: 'text',
          timeout: timeout || 120000,
          onload: (res) => {
            let json = null;
            try { json = JSON.parse(res.responseText); } catch (e) {}
            resolve({ status: res.status, json: json });
          },
          onerror: () => { const e = new Error(tr('{name} 서버에 연결할 수 없습니다 · 주소와 네트워크를 확인하세요', { name: name })); e.net = 'connect'; reject(e); },
          ontimeout: () => { const e = new Error(tr('{name} 응답이 없습니다 · 잠시 뒤 다시 시도하세요', { name: name })); e.net = 'timeout'; reject(e); },
          onabort: () => reject(new Error(tr('번역이 취소되었습니다'))),
        });
      } catch (e) {
        reject(new Error(tr('{name} 요청을 만들지 못했습니다', { name: name })));
      }
    });
  }

  function oaiError(res, p) {
    const name = oaiProviderName(p);
    const e = res.json && (res.json.error || res.json.detail);
    const msg = typeof e === 'string' ? e : (e && typeof e.message === 'string' ? e.message : '');
    if (res.status === 401 || res.status === 403) {
      return tr('{name} API 키를 확인하세요 ({status})', { name: name, status: res.status });
    }
    if (res.status === 404) return tr('{name} 모델을 찾을 수 없습니다 · 설정에서 모델을 불러와 선택하세요', { name: name });
    if (res.status === 429) return tr('요청이 몰렸습니다 · 잠시 뒤 다시 시도');
    if (msg) return tr('{name} 번역 실패: {msg}', { name: name, msg: msg.slice(0, 100) });
    return tr('{name} 번역 실패 (HTTP {status})', { name: name, status: res.status });
  }

  // 원문 언어 코드의 영어 이름 — OpenAI 호환 시스템 프롬프트에 쓴다.
  function sourcePromptName(code) {
    if (!code || code === 'auto') return '';
    for (let i = 0; i < TARGET_LANGS.length; i++) {
      if (TARGET_LANGS[i].code === code) return TARGET_LANGS[i].prompt;
    }
    return '';
  }

  function oaiSystemPrompt(p) {
    const src = cfgOaiSrc(p && p.src);
    const target = targetLangInfo(targetLang());
    const lines = [
      'You are a professional translator. Translate the user text into natural ' + target.prompt + '.',
      'Output only the translation. Do not add explanations, notes, or quotation marks.',
      'Preserve placeholders such as [[GCTXN0]] and [[GCTXT0]] exactly as they are.',
      'Keep blank lines between separate paragraphs. Preserve numbers, URLs, code, and proper nouns.',
      'If the text is already ' + target.prompt + ', return it unchanged.'
    ];
    const srcName = sourcePromptName(src);
    if (srcName) lines.push('The source language is ' + srcName + '.');
    return lines.join('\n');
  }

  function oaiChatOne(text, p, model) {
    const provider = p || null;
    if (!provider) {
      return Promise.reject(new Error(tr('등록된 공급자가 없습니다 · 설정에서 공급자를 추가하세요')));
    }
    const modelId = cfgModelId(model, '');
    if (!modelId) return Promise.reject(new Error(tr('모델을 선택하세요')));
    const body = {
      model: modelId,
      messages: [
        { role: 'system', content: oaiSystemPrompt(provider) },
        { role: 'user', content: text }
      ],
      temperature: 0,
      max_tokens: OAI_MAX_TOKENS,
      stream: false
    };
    return oaiRequest(provider, 'POST', '/chat/completions', body, 120000).then((res) => {
      if (res.status !== 200) throw new Error(oaiError(res, provider));
      const choice = res.json && Array.isArray(res.json.choices) ? res.json.choices[0] : null;
      const t = choice && choice.message && choice.message.content;
      if (typeof t === 'string') {
        const out = t.trim();
        if (out) {
          if (choice.finish_reason === 'length') log('oai truncated len=' + String(text).length);
          return out;
        }
      }
      skipped++;
      log('skip item len=' + String(text).length);
      return text;
    });
  }

  // `/models` 목록을 불러온다. 설정 편집 카드의 '모델 불러오기'·'연결 확인'이 현재 입력값으로 호출한다.
  function oaiFetchModels(p, timeout) {
    return oaiRequest(p, 'GET', '/models', null, timeout || 10000).then((res) => {
      if (res.status !== 200) {
        const err = new Error(oaiError(res, p));
        err.status = res.status;
        throw err;
      }
      const list = res.json && Array.isArray(res.json.data) ? res.json.data : [];
      const ids = [];
      const seen = Object.create(null);
      list.forEach((m) => {
        const id = m && typeof m.id === 'string' ? m.id.trim() : '';
        if (!id || seen[id]) return;
        seen[id] = true;
        ids.push(id);
      });
      ids.sort();
      return ids;
    });
  }

  // 여러 문단을 빈 줄로 묶어 보낸 응답을 원래 문단 수로 나눈다. 모델이 빈 줄을
  // 하나로 줄여도 문단 수가 맞으면 받아들이고, 줄 단위 분할까지 맞지 않으면 null 로
  // 문단별 재시도를 탄다.
  function oaiPackSplit(raw, count) {
    const s = String(raw || '').trim();
    if (!s) return null;
    let parts = s.split(/\n\s*\n/).map((part) => part.trim()).filter((part) => part.length);
    if (parts.length !== count) {
      parts = s.split(/\n+/).map((part) => part.trim()).filter((part) => part.length);
    }
    return parts.length === count ? parts : null;
  }

  function oaiPackOne(texts, idx, out, p, model) {
    const joined = texts.map((t) => String(t).replace(/\s+/g, ' ').trim()).join('\n\n');
    return oaiChatOne(joined, p, model).then((raw) => {
      if (cancelled) throw new Error(tr('번역이 취소되었습니다'));
      const parts = oaiPackSplit(raw, texts.length);
      if (parts) {
        for (let k = 0; k < idx.length; k++) out[idx[k]] = parts[k];
        return;
      }
      log('oai pack split mismatch ' + texts.length + ', retry per text');
      return Promise.all(idx.map((i) => oaiChatOne(String(texts[i]), p, model).then((t) => { out[i] = t; })))
        .then(() => { if (cancelled) throw new Error(tr('번역이 취소되었습니다')); });
    });
  }

  function oaiOne(texts, ref) {
    if (!texts.length) return Promise.resolve([]);
    const resolved = oaiResolveRef(ref, cfg.bridge.oaiProviders);
    if (!resolved) {
      const pr = oaiParseRef(ref);
      const provider = pr ? oaiFindProvider(cfg.bridge.oaiProviders, pr.id) : null;
      if (!provider) return Promise.reject(new Error(tr('등록된 공급자가 없습니다 · 설정에서 공급자를 추가하세요')));
      return Promise.reject(new Error(tr('모델을 선택하세요')));
    }
    const provider = resolved.provider;
    const model = resolved.model;
    if (!oaiBase(provider)) {
      return Promise.reject(new Error(tr('{name} API 주소가 없습니다 · 설정에서 주소를 입력하세요', { name: oaiProviderName(provider) })));
    }
    const out = new Array(texts.length);
    // 묶음을 균등 분할한다. 4문단 이하는 첫 화면 지연을 위해 문단별 병렬 유지,
    // 5문단 이상은 ceil(n/OAI_PARALLEL) 묶음 수로 나눈다.
    const n = texts.length;
    const maxPack = n <= OAI_PARALLEL ? 1 : Math.min(OAI_PACK_UNITS, Math.max(2, Math.ceil(n / OAI_PARALLEL)));
    const planned = [];
    if (maxPack === 1) {
      for (let i = 0; i < n; i++) planned.push(1);
    } else {
      const parts = Math.ceil(n / maxPack);
      const base = Math.floor(n / parts), extra = n % parts;
      for (let p = 0; p < parts; p++) planned.push(base + (p < extra ? 1 : 0));
    }
    const chunks = [];
    let at = 0, planAt = 0;
    while (at < n) {
      const target = planned[planAt] != null ? planned[planAt] : maxPack;
      planAt++;
      const cur = [];
      let curChars = 0;
      while (at < n && cur.length < target) {
        const len = String(texts[at]).replace(/\s+/g, ' ').trim().length;
        if (cur.length && curChars + len > OAI_PACK_CHARS) break;
        cur.push(at++);
        curChars += len;
      }
      if (cur.length) chunks.push(cur);
    }
    log('oai pack n=' + n + ' max=' + maxPack + ' chunks=' + chunks.length +
      ' single=' + chunks.filter((c) => c.length === 1).length);
    let next = 0;
    const run = () => {
      if (cancelled) return Promise.reject(new Error(tr('번역이 취소되었습니다')));
      const ci = next++;
      if (ci >= chunks.length) return Promise.resolve();
      const idx = chunks[ci];
      const job = idx.length === 1
        ? oaiChatOne(String(texts[idx[0]]), provider, model).then((t) => {
            if (cancelled) throw new Error(tr('번역이 취소되었습니다'));
            out[idx[0]] = t;
          })
        : oaiPackOne(idx.map((i) => texts[i]), idx, out, provider, model);
      return job.then(run);
    };
    const jobs = [];
    const conc = Math.min(OAI_PARALLEL, chunks.length);
    for (let w = 0; w < conc; w++) jobs.push(run());
    return Promise.all(jobs).then(() => out);
  }

  // 지금 저장된 엔진. 설정 패널의 편집본(draft)은 저장 전까지 번역에 쓰지 않는다.
  // 자동 번역 목록에서 사이트별 엔진을 지정했으면 그 사이트에서는 그 엔진을 우선한다.
  function engineId() {
    const site = autoSiteHost(location.hostname);
    const map = cfg.autoSiteEngines;
    const providers = cfg.bridge.oaiProviders;
    if (site && map && engineRefValid(map[site], providers)) return map[site];
    return cfgEngine(cfg.bridge.engine, providers);
  }

  // 메뉴ㆍ상태바에 표시할 엔진 이름 — 내장 엔진은 짧은 한글 라벨, 공급자-모델은 `공급자 - 모델`.
  const ENGINE_LABELS = { google: '구글', edge: '엣지', zenchat: '젠챗', papago: '파파고', apple: '애플' };
  const ENGINE_OPTION_LABELS = {
    google: '구글 (기본)', edge: '엣지', papago: '파파고', zenchat: '젠챗', apple: '애플'
  };
  const ENGINE_HELP = {
    google: 'Chrome 번역과 같은 Google 번역 서비스로 문단을 보냅니다. 키·설치가 필요 없지만 비공식 엔드포인트라 예고 없이 막힐 수 있습니다.',
    edge: '맥 앱·휴대폰이 필요 없습니다. 번역할 문단이 Microsoft Edge 번역 서비스로 전송됩니다.',
    papago: '네이버 파파고 웹 번역으로 문단을 보냅니다. 키·설치가 필요 없지만 웹페이지가 쓰는 비공식 경로라 예고 없이 막힐 수 있습니다.',
    zenchat: '맥 앱이 켜져 있어야 합니다. 휴대폰이 같은 와이파이에 있고 Zen이 켜져 있어야 번역됩니다.',
    apple: 'ZenChat Bridge 안의 Apple 번역(8794)입니다. 맥 안에서 번역하고 본문이 밖으로 나가지 않습니다.'
  };

  function engineRefLabel(ref, providers) {
    if (isBuiltinEngineId(ref)) return tr(ENGINE_LABELS[ref] || '구글');
    const resolved = oaiResolveRef(ref, providers);
    if (resolved) return oaiProviderName(resolved.provider) + ' - ' + resolved.model;
    return '';
  }

  function engineLabel() {
    const id = engineId();
    return engineRefLabel(id, cfg.bridge.oaiProviders) || tr('구글');
  }

  // 엔진 선택지: 기본 엔진 optgroup + 모델이 있는 공급자의 공급자-모델 optgroup.
  // 선택한 목적 언어를 지원하지 않는 내장 엔진에는 지원 범위를 덧붙인다(Apple·ZenChat 은 한국어만).
  function buildEngineSelect(ctl, providers, value, includeDefault, onChange, target) {
    const sel = document.createElement('select');
    if (includeDefault) {
      const def = document.createElement('option');
      def.value = '';
      def.textContent = tr('기본 (전역 엔진)');
      sel.appendChild(def);
    }
    const g1 = document.createElement('optgroup');
    g1.label = tr('기본 엔진');
    const tgt = cfgTargetLang(target || (draft && draft.bridge ? draft.bridge.targetLang : targetLang()));
    const tgtInfo = targetLangInfo(tgt);
    ENGINE_IDS.forEach((id) => {
      const o = document.createElement('option');
      o.value = id;
      let text = ENGINE_OPTION_LABELS[id] ? tr(ENGINE_OPTION_LABELS[id]) : id;
      if (id === 'apple' || id === 'zenchat') text += tr(' — 한국어만 지원');
      else if (!engineSupportsTarget(id, tgt)) text += tr(' — {lang} 미지원', { lang: targetLangName(tgt) });
      o.textContent = text;
      g1.appendChild(o);
    });
    sel.appendChild(g1);
    const list = Array.isArray(providers) ? providers : [];
    const g2 = document.createElement('optgroup');
    g2.label = tr('OpenAI 호환 공급자');
    let hasOai = false;
    list.forEach((p) => {
      if (!p || !Array.isArray(p.models) || !p.models.length) return;
      const name = cfgOaiName(p.name, '') || cfgOaiId(p.id) || tr('공급자');
      p.models.forEach((m) => {
        const ref = oaiRef(p.id, m);
        if (!ref) return;
        hasOai = true;
        const o = document.createElement('option');
        o.value = ref;
        o.textContent = name + ' - ' + m;
        g2.appendChild(o);
      });
    });
    if (hasOai) sel.appendChild(g2);
    let want = value;
    if (includeDefault && !want) want = '';
    if (want !== '') {
      const ok = Array.prototype.some.call(sel.options, (o) => o.value === want);
      if (!ok) want = includeDefault ? '' : ENGINE_DEFAULT;
    }
    try { sel.value = want; } catch (e) { sel.value = ENGINE_DEFAULT; }
    sel.addEventListener('change', () => onChange(sel.value));
    ctl.appendChild(sel);
    return sel;
  }

  // ---- 번역 캐시 ----
  // 원문이 아니라 **자리표시자가 남은 엔진 응답**을 저장한다. 그래서 용어집의 '번역' 값만
  // 고쳐도 캐시가 오염되지 않고, 복원 해제 시 새 용어가 그대로 적용된다.
  const CACHE_VER = 1;
  // v0.1.53: 400 → 2,000. collect() 상한(2,000노드)을 한 번에 번역한 페이지도 캐시가 밀리지 않는다.
  const CACHE_MAX = 2000;
  let trCache = Object.create(null);
  let trCacheOrder = [];
  let cacheTimer = 0;
  let cacheDirty = false;

  // 목적 언어를 키에 포함한다 — 목적 언어를 바꿨을 때 이전 언어 번역이 재사용되지 않게.
  function cacheKey(eng, text) {
    return CACHE_VER + '|' + targetLang() + '|' + eng + '|' + text;
  }

  function cacheGet(eng, text) {
    if (!cfg.bridge.cache) return null;
    const k = cacheKey(eng, text);
    return Object.prototype.hasOwnProperty.call(trCache, k) ? trCache[k] : null;
  }

  function cachePut(eng, text, val) {
    if (!cfg.bridge.cache) return;
    const k = cacheKey(eng, text);
    if (!Object.prototype.hasOwnProperty.call(trCache, k)) trCacheOrder.push(k);
    trCache[k] = val;
    while (trCacheOrder.length > CACHE_MAX) {
      const old = trCacheOrder.shift();
      try { delete trCache[old]; } catch (e) {}
    }
    cacheDirty = true;
    try {
      clearTimeout(cacheTimer);
      cacheTimer = setTimeout(cacheSave, 1200);
    } catch (e) {}
  }

  function cacheSave() {
    if (!cacheDirty) return;
    cacheDirty = false;
    const payload = { v: CACHE_VER, o: trCacheOrder, m: trCache };
    const local = () => {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(payload)); } catch (e) {}
    };
    if (hasGM()) {
      try {
        Promise.resolve(GM.setValue(CACHE_KEY, payload)).then(() => {}, local);
        return;
      } catch (e) {}
    }
    local();
  }

  function cacheLoad() {
    const apply = (raw) => {
      try {
        let d = raw;
        if (typeof d === 'string') d = JSON.parse(d);
        if (!d || typeof d !== 'object' || d.v !== CACHE_VER) return;
        const m = d.m || {};
        const o = Array.isArray(d.o) ? d.o : [];
        const next = Object.create(null);
        o.forEach((k) => { if (typeof m[k] === 'string') next[k] = m[k]; });
        trCache = next;
        trCacheOrder = o.filter((k) => typeof next[k] === 'string').slice(-CACHE_MAX);
        log('cache loaded ' + trCacheOrder.length);
      } catch (e) {}
    };
    let ls = null;
    try { ls = localStorage.getItem(CACHE_KEY); } catch (e) {}
    if (hasGM()) {
      try {
        Promise.resolve(GM.getValue(CACHE_KEY, null)).then((v) => apply(v == null ? ls : v), () => apply(ls));
        return;
      } catch (e) {}
    }
    apply(ls);
  }

  function translateRaw(id, texts) {
    if (!engineSupportsTarget(id)) {
      return Promise.reject(new Error(engineTargetUnsupportedMsg(id)));
    }
    if (id === 'google') return googleOne(texts);
    if (id === 'edge') return edgeOne(texts);
    if (id === 'papago') return papagoOne(texts);
    if (id === 'apple') return appleOne(texts);
    if (oaiIsRef(id)) return oaiOne(texts, id);
    return bridgeOne(texts);
  }

  // 공급자·모델·주소가 바뀌면 다른 번역이므로 캐시 키에 셋을 함께 넣는다.
  function engineCacheId(id) {
    if (!oaiIsRef(id)) return id;
    const pr = oaiParseRef(id);
    if (!pr) return 'oai|invalid';
    const p = oaiFindProvider(cfg.bridge.oaiProviders, pr.id);
    return 'oai|' + pr.id + '|' + pr.model + '|' + (p ? oaiBase(p) : '');
  }

  function translateOne(texts) {
    const id = engineId();
    const cacheId = engineCacheId(id);
    if (!cfg.bridge.cache) return translateRaw(id, texts);
    const out = new Array(texts.length);
    const miss = [];
    for (let i = 0; i < texts.length; i++) {
      const hit = cacheGet(cacheId, texts[i]);
      if (hit != null) out[i] = hit;
      else miss.push(i);
    }
    if (!miss.length) {
      log('cache hit ' + texts.length + '/' + texts.length);
      return Promise.resolve(out);
    }
    if (miss.length !== texts.length) {
      log('cache hit ' + (texts.length - miss.length) + '/' + texts.length);
      miss.forEach((i) => log('miss[' + i + '] ' + texts[i].slice(0, 70)));
    }
    return translateRaw(id, miss.map((i) => texts[i])).then((res) => {
      const got = res || [];
      miss.forEach((idx, k) => {
        const v = got[k];
        out[idx] = v;
        // 원문 그대로 돌아온 항목(이미 한국어·번역 불가)도 캐시한다. 매번 다시 보내면
        // 같은 문단을 영원히 재요청하게 된다.
        if (typeof v === 'string' && v) cachePut(cacheId, texts[idx], v);
      });
      return out;
    });
  }

  function restore() {
    try { clearTimeout(autoTimer); autoTimer = 0; } catch (e) {}
    applying = true;
    try {
      orig.forEach((v, n) => {
        try { if (n.isConnected) n.nodeValue = v; } catch (e) {}
      });
    } finally {
      applying = false;
    }
    orig.clear();
    // 코드 꼬리 슬롯은 우리가 끼운 노드다. 원문 복원 때 DOM 에서 제거한다.
    try { tailSlots.forEach((n) => { try { if (n.parentNode) n.parentNode.removeChild(n); } catch (e) {} }); } catch (e) {}
    try { tailSlots.clear(); } catch (e) {}
    on = false;
    statusHide();
    try { titled.forEach((p) => { try { if (p.isConnected) p.removeAttribute('title'); } catch (e) {} }); } catch (e) {}
    titled.clear();
    try {
      checked.forEach((el) => {
        try {
          if (!el.isConnected) return;
          el.removeAttribute('data-gctx-check');
          const prev = checkedTitle.get(el);
          if (prev == null) el.removeAttribute('title');
          else el.setAttribute('title', prev);
        } catch (e) {}
      });
    } catch (e) {}
    checked.clear();
    checkedTitle.clear();
    try { if (observer) observer.disconnect(); } catch (e) {}
  }

  // 진행 중 "중단" — 이미 바뀐 문단은 원문으로 되돌리고 남은 배치를 보내지 않는다.
  function cancelTranslate() {
    cancelled = true;
    busy = false;
    try { if (observer) observer.disconnect(); } catch (e) {}
    restore();
    statusHide();
    toast(tr('번역을 중단했습니다'));
    log('cancelled');
  }

  function scanNew() {
    if (!on) return;
    if (busy) { scheduleScan(); return; } // 진행 중이면 유실 없이 재시도 예약
    const nodes = collect();
    if (!nodes.length) return;
    busy = true;
    translateNodes(nodes, 'auto').then(() => {
      busy = false;
      autoFails = 0;
      if (on && collect().length) scheduleScan();
      else { statusDone(); log('followup done, nodes=' + orig.size + ' skipped=' + skipped); }
    }, (err) => {
      busy = false;
      autoFails++;
      log('followup FAILED:', err && err.message || err);
      if (on && autoFails < 2) scheduleScan();
      else { if (on) statusDone(); toast(tr('일부만 번역됨 · 하단 바에서 복원')); }
    });
  }

  function scheduleScan() {
    try { clearTimeout(scanTimer); } catch (e) {}
    scanTimer = setTimeout(scanNew, 800);
  }

  function startObserver() {
    try {
      if (observer) observer.disconnect();
      observer = new MutationObserver((muts) => {
        if (!on || busy || applying) return;
        for (let i = 0; i < muts.length; i++) {
          if (inUI(muts[i].target)) return;
          if (muts[i].type === 'attributes') {
            if (trHiddenRevealed(muts[i].target)) { scheduleScan(); return; }
          } else if ((muts[i].addedNodes && muts[i].addedNodes.length) || muts[i].type === 'characterData') {
            scheduleScan(); return;
          }
        }
      });
      // v0.1.53: 숨김 노드(display:none 등)가 나중에 class/style/hidden/open 으로 드러나면
      // 다시 수집해 번역한다. title·data-* 는 우리 표시 전용이라 관찰하지 않는다.
      observer.observe(document.body, {
        childList: true, subtree: true, characterData: true,
        attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open']
      });
    } catch (e) { log('observer ERROR'); }
  }

  // ---- 번역 단위: 같은 문단의 텍스트 노드를 한 번에 보낸다 ----
  // 텍스트 노드마다 따로 보내면 <a>/<strong>/<code> 자리에서 문장이 조각나
  // "딱딱하고 문체가 섞인" 번역이 된다. 문단 텍스트를 [[GCTXN0]] 자리표시자로 이어
  // 보내고, 번역문을 같은 자리에서 도로 나눠 원래 인라인 구조를 유지한다.
  // 엔진이 자리표시자를 망가뜨리면 그 문단만 노드 단위로 다시 시도한다(안전망).
  const TR_BLOCK = /^(P|LI|H1|H2|H3|H4|H5|H6|TD|TH|BLOCKQUOTE|DD|DT|FIGCAPTION|SUMMARY|DIV)$/;
  // 번역기가 바꾸면 안 되는 토큰. URL·메일을 먼저 걷어내야 뒤 패턴이 내부를 건드리지 않는다.
  const TR_TOKENS = [
    /https?:\/\/[^\s<>"')]+/g,
    /\b[\w.+-]+@[\w-]+\.[\w.-]+\b/g,
    /\bsk-[A-Za-z0-9_-]{6,}\b/g,
    /--[A-Za-z][\w-]*/g,
    /\b[A-Za-z][A-Za-z0-9]*(?:_[A-Za-z0-9]+)+\b/g,
    /\b[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*\(\)/g,
    /\b[\w-]+\.(?:js|ts|jsx|tsx|json|py|rb|go|rs|sh|css|html|md|ya?ml|toml)\b/g,
    // 저장소 경로·모듈 경로 — `anomalyco/opencode` 가 `Anomalyco/오픈코드` 로 번역됐다.
    // `and/or`·`TCP/IP`·`24/7` 처럼 짧은 표기도 함께 남는데, 기술 글에서는 그게 맞다.
    /\b[A-Za-z0-9][\w.-]*\/[A-Za-z0-9][\w.-]*\b/g,
    // 핸들 — `@user`, `u/name`.
    /(?:^|\s)@[A-Za-z0-9_.]{2,}/g
  ];
  // 파파고는 긴 문단에서 자리표시자의 대괄호를 일부 지우기도 한다([[GCTXN1은, GCTXN2는).
  // 괄호는 있어도 없어도 같은 표식으로 보고, 남은 조사는 다음 조각에 그대로 둔다.
  const TR_TOKEN_RE = /\[{0,2}\s*GCTXT\s*(\d+)\s*\]{0,2}/gi;
  const TR_NODE_RE = /\[{0,2}\s*GCTXN\s*(\d+)\s*\]{0,2}/gi;
  // 상대 시간 — `7h ago` 가 구글에서 `오전 7시` 로 바뀌었다(같은 페이지의 `13h ago` 는 맞게 함).
  // 목적 언어가 한국어일 때만 가려 두고 복원할 때 `13시간 전` 으로 바꾼다(trHumanizeToken).
  // 다른 목적 언어에서는 가리지 않고 엔진이 그 언어로 자연스럽게 번역하게 둔다.
  const TR_TIME_MASK = /\b\d{1,3}\s*(?:s|secs?|mins?|hrs?|h|days?|d|wks?|weeks?|w|months?|mos?|yrs?|years?|y)\s+ago\b/gi;

  // ---- 용어집 프리셋 ----
  // 설정의 `기술 용어 넣기` 버튼이 넣는 기본값. 4엔진 실측에서 실제로 깨진 것만 넣는다.
  // - 제품명·저장소 이름이 음차되거나 번역됨: Beam→빔, opencode→오픈코드, Cloudflare→클라우드플레어
  // - 플레이그라운드 도구 이름: Playwright→극작가, Toolport→툴포트
  // - 관용구: a trip and a half→"약 2시간 반"(시간으로 오역)
  const TR_GLOSSARY_PRESET = [
    'Beam=Beam',
    'Playwright=Playwright',
    'Toolport=Toolport',
    'opencode.json=opencode.json',
    'OpenCode=OpenCode',
    'opencode=opencode',
    'Cloudflare=Cloudflare',
    'Claude Code=Claude Code',
    'MCP=MCP',
    'Codex=Codex',
    'Goose=Goose',
    'GPT-6 Luna=GPT-6 Luna',
    // 모르면 두는 게 안전하다 — GOAT 를 '염소'로 번역하는 것보다 원문 유지가 낫다.
    'GOAT=GOAT',
    'a trip and a half=정말 대단한 경험'
  ].join('\n');

  // 사이트 라벨 — **도메인 한정**이라 다른 사이트에서 깨지지 않는다.
  // 실측: Reddit 정렬 탭 `Top`→'정상', `Old`→'늙은', `Home`→'집' (4엔진 공통 약점).
  const TR_SITE_PRESET = [
    'reddit.com|Top=인기',
    'reddit.com|Old=오래된순',
    'reddit.com|New=최신',
    'reddit.com|Best=베스트',
    'reddit.com|Home=홈',
    'reddit.com|Popular=인기',
    'reddit.com|Comments=댓글',
    'reddit.com|Reply=답글',
    'reddit.com|Share=공유',
    'reddit.com|Save=저장'
  ].join('\n');

  // 이미 있는 항목은 건드리지 않고 없는 줄만 덧붙인다.
  function trGlossaryMerge(current, preset) {
    const have = Object.create(null);
    String(current || '').split(/\r?\n/).forEach((line) => {
      const v = line.trim();
      if (!v || v.charAt(0) === '#') return;
      const i = v.indexOf('=');
      have[(i < 0 ? v : v.slice(0, i)).trim().toLowerCase()] = true;
    });
    const add = [];
    String(preset || '').split(/\r?\n/).forEach((line) => {
      const v = line.trim();
      if (!v) return;
      const i = v.indexOf('=');
      const key = (i < 0 ? v : v.slice(0, i)).trim().toLowerCase();
      if (!key || have[key]) return;
      have[key] = true;
      add.push(v);
    });
    const base = String(current || '').replace(/\s+$/, '');
    if (!add.length) return { text: base, added: 0 };
    return { text: (base ? base + '\n' : '') + add.join('\n'), added: add.length };
  }

  // ---- 용어집: 사용자가 고정한 역어 ----
  // "원문=번역" 한 줄에 하나. 값이 비면 원문을 그대로 둔다(=번역 금지).
  // 제품명(Beam→빔)·전문용어가 문단마다 다르게 번역되는 것을 막는다.
  let trGlossRaw = null, trGlossHost = null, trGlossList = [], trGlossRe = null;

  // 도메인 한정 항목 — `reddit.com|Top=인기`. 레딧에서 `Top` 은 '인기'지만
  // 다른 사이트에서는 '맨 위'일 수 있으므로 전역 용어집에 넣으면 안 된다.
  function trGlossInScope(scope) {
    if (!scope) return true;
    let host = '';
    try { host = String(location.hostname || '').toLowerCase(); } catch (e) { return false; }
    return host === scope || host.slice(-(scope.length + 1)) === '.' + scope;
  }

  function trGlossary() {
    const raw = String(cfg.bridge.glossary || '');
    let host = '';
    try { host = String(location.hostname || '').toLowerCase(); } catch (e) {}
    if (raw === trGlossRaw && host === trGlossHost) return trGlossList;
    trGlossRaw = raw; trGlossHost = host;
    const list = [];
    raw.split(/\r?\n/).forEach((line) => {
      const v = line.trim();
      if (!v || v.charAt(0) === '#') return;
      const i = v.indexOf('=');
      let head = (i < 0 ? v : v.slice(0, i)).trim();
      let dst = i < 0 ? head : v.slice(i + 1).trim();
      let scope = '';
      const bar = head.indexOf('|');
      if (bar > 0) {
        const maybe = head.slice(0, bar).trim().toLowerCase();
        if (/^[a-z0-9.-]+\.[a-z]{2,}$/.test(maybe)) { scope = maybe; head = head.slice(bar + 1).trim(); }
      }
      const src = head;
      if (!src || src.length > 40 || src.indexOf('[') >= 0 || src.indexOf(']') >= 0) return;
      if (!dst) dst = src;
      if (!trGlossInScope(scope)) return;
      list.push({ src: src, dst: dst, scope: scope });
    });
    // 긴 항목이 먼저. 같은 길이면 **도메인 한정**이 전역보다 먼저 잡히게.
    list.sort((a, b) => (b.src.length - a.src.length) || ((b.scope ? 1 : 0) - (a.scope ? 1 : 0)));
    trGlossList = list;
    trGlossRe = null;
    if (list.length) {
      const parts = list.map((p) => {
        const esc = p.src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // 복수형 -s 를 토큰 안에 함께 삼킨다. 남기면 "rate limits" 가 "[[GCTXT0]]s" 로 새어 나온다.
        const plural = /[A-Za-z]$/.test(p.src) ? '(?:e?s)?' : '';
        const left = /^[\w]/.test(p.src) ? '(?<![\\w])' : '';
        const right = /[\w]$/.test(p.src) ? '(?![\\w])' : '';
        return left + esc + plural + right;
      });
      try {
        // 대소문자 무시 — 실제 페이지에는 `Claude code`·`playwright`·`mcp` 처럼 소문자 표기가 섞인다.
        // 같은 길이의 항목이 겹치면 목록 순서(먼저 적은 쪽)가 이긴다.
        trGlossRe = new RegExp(parts.join('|'), 'gi');
      } catch (e) {
        trGlossRe = null; // lookbehind 미지원 브라우저 → 용어집만 끄고 번역은 계속
        log('glossary disabled (regex): ' + (e && e.message));
      }
    }
    return trGlossList;
  }

  function trMaskGlossary(text, tokens) {
    const list = trGlossary();
    if (!list.length || !trGlossRe) return text;
    return text.replace(trGlossRe, (m) => {
      let dst = m, src = m;
      for (let i = 0; i < list.length; i++) {
        const s2 = list[i].src.toLowerCase();
        const low = m.toLowerCase();
        if (low === s2 || low === s2 + 's' || low === s2 + 'es') { dst = list[i].dst; src = list[i].src; break; }
      }
      // 값이 원문과 같은 "번역 금지" 항목은 **실제 표기를 그대로** 살린다.
      // (대소문자 무시 매칭이라 opencode/OpenCode, playwright/Playwright 가 섞여도 원형이 유지된다.)
      const keep = dst.toLowerCase() === src.toLowerCase() ? m : dst;
      tokens.push(keep);
      return '[[GCTXT' + (tokens.length - 1) + ']]';
    });
  }

  // ---- 따옴표 안의 코드·명령 조각 ----
  // "read ." → "읽었다", "debug please" → "디버그 부탁 부탁" 처럼 명령이 문장으로 번역된다.
  // 따옴표째 통째로 가려서 원문을 유지한다.
  const TR_Q_STRAIGHT = /(["'])([^"'\n]{1,40})\1/g;
  const TR_Q_CURLY = /“([^“”\n]{1,40})”|‘([^‘’\n]{1,40})’/g;

  function trQuotedWorth(m) {
    const inner = m.slice(1, -1);
    // 앞뒤 공백이 있으면 it's / don't 의 아포스트로피가 짝으로 잡힌 것 → 버린다.
    if (!inner || inner !== inner.trim()) return false;
    if (/[가-힣]/.test(inner)) return false;
    const words = inner.split(/\s+/).filter(Boolean);
    if (!words.length || words.length > 3) return false;
    if (/[./()_=:\\<>{}]/.test(inner)) return true; // 코드·경로·명령 모양
    return words.length <= 2 && words.every((w) => /^[a-z][a-z0-9]*$/.test(w));
  }

  function trMaskQuoted(text, tokens) {
    const put = (m) => {
      if (!trQuotedWorth(m)) return m;
      tokens.push(m);
      return '[[GCTXT' + (tokens.length - 1) + ']]';
    };
    return text.replace(TR_Q_STRAIGHT, put).replace(TR_Q_CURLY, put);
  }

  function trMask(text, tokens) {
    let out = trMaskGlossary(text, tokens);
    out = trMaskQuoted(out, tokens);
    const list = isKoTarget() ? TR_TOKENS.concat(TR_TIME_MASK) : TR_TOKENS;
    list.forEach((re) => {
      out = out.replace(re, (m) => {
        tokens.push(m);
        return '[[GCTXT' + (tokens.length - 1) + ']]';
      });
    });
    return out;
  }

  // ---- 조사 교정 ----
  // 용어집으로 영문을 남기면 엔진이 조사를 못 정해 `Cloudflare은(는)` 처럼 양쪽을 다 쓴다.
  // 엔진이 **스스로 애매하다고 표시한** 꼴에만 개입한다(단정적으로 쓴 조사는 건드리지 않는다).
  // 마지막 철자로 받침을 추정한다: m·n·l·ng 는 받침, 나머지는 모음으로 끝난다(트/크/프/드/스…).
  function trParticleConsonant(word) {
    let w = String(word || '').toLowerCase();
    if (!w) return false;
    // 묵음 e 는 한국어 표기에서 앞 자음을 받침으로 만든다: Apple→애플, Google→구글, code→코드.
    // (code→코드처럼 모음으로 끝나는 경우도 있지만, 그 판단은 아래 마지막 철자가 한다.)
    if (w.length >= 3 && w.charAt(w.length - 1) === 'e' && /[bcdfghjklmnpqrstvwxz]/.test(w.charAt(w.length - 2))) {
      w = w.slice(0, -1);
    }
    if (/ng$/.test(w)) return true;
    const c = w.charAt(w.length - 1);
    return c === 'm' || c === 'n' || c === 'l';
  }

  function trPickParticle(word, hedge) {
    const w = String(word || '').toLowerCase();
    const cons = trParticleConsonant(w);
    const last = w.charAt(w.length - 1);
    if (hedge.indexOf('은') >= 0 || hedge.indexOf('는') >= 0) return cons ? '은' : '는';
    if (hedge.indexOf('이') >= 0 || hedge.indexOf('가') >= 0) return cons ? '이' : '가';
    if (hedge.indexOf('을') >= 0 || hedge.indexOf('를') >= 0) return cons ? '을' : '를';
    if (hedge.indexOf('과') >= 0 || hedge.indexOf('와') >= 0) return cons ? '과' : '와';
    if (hedge.indexOf('으') >= 0 || hedge.indexOf('로') >= 0) return (cons && last !== 'l') ? '으로' : '로';
    return hedge;
  }

  const TR_PARTICLE_HEDGE = /([A-Za-z0-9][A-Za-z0-9._+-]*)(은\(는\)|는\(은\)|이\(가\)|가\(이\)|을\(를\)|를\(을\)|과\(와\)|와\(과\)|으로\(로\)|로\(으로\))/g;
  // 엔진이 확신을 갖고 **틀린 조사를 단정**하는 경우도 고친다. 실측: 구글 `Cloudflare은`,
  // `MCPs은`, `opencode은` / 애플 `OpenCode은`, `droid은`. 라틴 토큰 뒤에서만 개입하고,
  // 숫자만 있는 토큰은 한국어 읽기를 알 수 없으므로 건드리지 않는다.
  const TR_PARTICLE_PLAIN = /([A-Za-z][A-Za-z0-9._+-]*)(은|는|이|가|을|를|과|와|으로|로)/g;

  function trFixParticles(text) {
    const hedged = String(text).replace(TR_PARTICLE_HEDGE, (m, word, hedge) => word + trPickParticle(word, hedge));
    return hedged.replace(TR_PARTICLE_PLAIN, (m, word, p) => {
      if (p === '으로' || p === '로') return word + (trParticleConsonant(word) && !/l$/.test(word.toLowerCase()) ? '으로' : '로');
      if (p === '은' || p === '는') return word + (trParticleConsonant(word) ? '은' : '는');
      if (p === '이' || p === '가') return word + (trParticleConsonant(word) ? '이' : '가');
      if (p === '을' || p === '를') return word + (trParticleConsonant(word) ? '을' : '를');
      return word + (trParticleConsonant(word) ? '과' : '와');
    });
  }

  // 가려 둔 상대 시간만 한국어로 되돌린다. `13h ago` → `13시간 전`.
  // 엔진에 맡기면 `7h ago` → `오전 7시` 처럼 시각으로 읽는 경우가 있었다.
  const TR_TIME_AGO = /^\s*(\d{1,3})\s*(s|sec|secs|mo|months?|min|mins|m|hrs?|h|days?|d|wks?|weeks?|w|yrs?|years?|y)\s+ago\s*$/i;

  function trHumanizeToken(t) {
    // 한국어 목적일 때만 한국어 상대 시간 표기로 되돌린다.
    if (!isKoTarget()) return t;
    const m = TR_TIME_AGO.exec(String(t || ''));
    if (!m) return t;
    const n = Number(m[1]);
    const u = m[2].toLowerCase();
    let ko;
    if (/^s/.test(u)) ko = '초';
    else if (/^mo/.test(u)) ko = '개월';
    else if (/^m/.test(u)) ko = '분';
    else if (/^h/.test(u)) ko = '시간';
    else if (/^d/.test(u)) ko = '일';
    else if (/^w/.test(u)) ko = '주';
    else ko = '년';
    return n + ko + ' 전';
  }

  // 토큰은 **중첩**될 수 있다: 용어집이 URL 안의 `Cloudflare` 를 먼저 가리면, 이어지는 URL 규칙이
  // 그 자리표시자를 품은 URL 전체를 또 하나의 토큰으로 감싼다. 한 번만 치환하면 안쪽 토큰이
  // 그대로 새어 나왔다(실측: `https://developers.[[GCTXT2]].com/...`). 안정될 때까지 되짚는다.
  function trUnmask(text, tokens) {
    let out = String(text);
    for (let pass = 0; pass < 4; pass++) {
      const next = out.replace(TR_TOKEN_RE, (m, i) => {
        const t = tokens[Number(i)];
        return typeof t === 'string' ? trHumanizeToken(t) : m;
      });
      if (next === out) break;
      out = next;
    }
    // 조사 교정은 한국어 전용이다.
    return isKoTarget() ? trFixParticles(out) : out;
  }

  // 짧은 라벨은 **모르면 두는 게** 안전하다. 실측: 애플 `Popular`→`인기 있는 with`
  // (배치 옆 문장의 단어가 새어 들어옴), 파파고 `opencodeCLI`→`opencodeC…지리적 요인`.
  // 짧은 원문(3단어·40자 이하)의 번역문에 **원문에 없던 라틴 단어**가 생기면 원문을 유지한다.
  // 비교는 **자리표시자를 뺀 문장**으로 한다 — 코드·용어집이 복원한 단어는 누출이 아니다.
  function trShortKeepOk(src, dst) {
    if (globalThis.__gctxNoKeep) return true; // A/B 측정용
    const s = trStripMarkers(src).replace(/\s+/g, ' ').trim();
    const d = trStripMarkers(dst).replace(/\s+/g, ' ').trim();
    if (!s || !d) return true;
    if (s.length > 40) return true;
    if (s.split(/\s+/).filter(Boolean).length > 3) return true;
    if (/[.!?。！？]$/.test(s)) return true; // 문장은 대상 아님
    const words = (x) => (String(x).match(/[A-Za-z][A-Za-z0-9._+-]*/g) || []).map((w) => w.toLowerCase());
    const srcW = words(s);
    const dstW = words(d);
    for (let i = 0; i < dstW.length; i++) {
      if (srcW.indexOf(dstW[i]) >= 0) continue;
      return false; // 누출·절단된 라틴 단어
    }
    return true;
  }

  // 자리표시자 순서가 0,1,2… 로 온전히 남아 있을 때만 조각을 돌려준다.
  function trSplit(text, count) {
    const parts = [];
    let last = 0, next = 0, ok = true;
    text.replace(TR_NODE_RE, (m, i, off) => {
      if (Number(i) !== next) ok = false;
      parts.push(text.slice(last, off));
      last = off + m.length;
      next++;
      return m;
    });
    parts.push(text.slice(last));
    if (!ok || parts.length !== count) return null;
    return parts;
  }

  // 블록의 **마지막** 요소가 인라인 코드면 `{el, punct}` 를 돌려준다. 수집된 텍스트 노드가
  // 코드보다 뒤에 있으면(문장이 이어지면) 꼬리가 아니다 — 그때는 기존처럼 코드를 빼고 보낸다.
  // `punct` 는 코드 바로 뒤의 마침표 같은 텍스트 노드다. 번역문은 그 **앞**에 넣어
  // `opencode.json에 다음을 추가하세요.` 처럼 마침표가 한 번만 오게 한다.
  function trTailCode(block, list) {
    try {
      if (!block || !block.querySelectorAll) return null;
      const codes = block.querySelectorAll('code,kbd,samp,var');
      for (let i = codes.length - 1; i >= 0; i--) {
        const el = codes[i];
        if (el.closest && el.closest('pre')) continue;
        let after = false;
        list.forEach((s) => {
          if (after) return;
          try { if (el.compareDocumentPosition(s.node) & 4) after = true; } catch (e) {}
        });
        if (after) continue;
        let punct = null;
        let n = el.nextSibling;
        while (n) {
          if (n.nodeType === 3) {
            const v = n.nodeValue || '';
            if (v.trim()) { if (/^[\s.,;:!?)\]}…·]*$/.test(v) && !punct) punct = n; else return null; }
          } else if (n.nodeType === 1) {
            return null;
          }
          n = n.nextSibling;
        }
        return { el: el, punct: punct };
      }
    } catch (e) {}
    return null;
  }

  function trUnits(nodes, maxChars) {
    const byBlock = new Map();
    const order = [];
    nodes.forEach((n) => {
      let el = n.parentElement;
      let block = el;
      while (el && el !== document.body) {
        if (TR_BLOCK.test(el.tagName)) { block = el; break; }
        el = el.parentElement;
      }
      if (!byBlock.has(block)) { byBlock.set(block, []); order.push(block); }
      byBlock.get(block).push(n);
    });
    const units = [];
    order.forEach((block) => {
      const list = byBlock.get(block).map((n) => {
        const v = n.nodeValue || '';
        return {
          node: n,
          lead: (v.match(/^\s+/) || [''])[0],
          trail: (v.match(/\s+$/) || [''])[0],
          core: v.trim()
        };
      });
      const tokens = [];
      let text = '';
      list.forEach((s, i) => {
        if (i) text += '[[GCTXN' + (i - 1) + ']]';
        text += trMask(s.core, tokens);
      });
      // 블록이 인라인 코드로 끝나면 그 코드를 **문장 끝 토큰**으로 넣는다. 코드를 빼고 보내면
      // `add following to [opencode.json]` 이 `add following to` 로 번역돼 코드가 문장 뒤에 남는다
      // (실측: 엣지 `에 다음을 추가하세요opencode.json`, 파파고 `가 opencode.json에 …`).
      // 엔진이 토큰을 앞으로 옮기면 한국어 어순이 맞는다: `[opencode.json]에 다음을 추가하세요.`
      const tail = trTailCode(block, list);
      if (tail) {
        tokens.push(tail.el.textContent || '');
        text += (text && !/\s$/.test(text) ? ' ' : '') + '[[GCTXT' + (tokens.length - 1) + ']]';
      }
      // 한 문단이 배치 상한보다 크면 **연속 노드 묶음**으로 자른다.
      // 노드마다 하나씩 자르면 인라인 요소 자리에서 문장이 끊겨 문단 병합 효과가 사라진다.
      if (text.length > maxChars && list.length > 1) {
        let chunk = [], chunkLen = 0;
        const flush = () => {
          if (!chunk.length) return;
          const tk = [];
          let t = '';
          chunk.forEach((s, i) => {
            if (i) t += '[[GCTXN' + (i - 1) + ']]';
            t += trMask(s.core, tk);
          });
          units.push({ list: chunk, tokens: tk, text: t });
          chunk = [];
          chunkLen = 0;
        };
        list.forEach((s) => {
          const len = s.core.length + 8; // 자리표시자 여유
          if (chunk.length && chunkLen + len > maxChars) flush();
          chunk.push(s);
          chunkLen += len;
        });
        flush();
        return;
      }
      units.push({ list: list, tokens: tokens, text: text, codeTail: tail || null });
    });
    return units;
  }

  // 문장이 **보호 토큰으로 끝나면**(파일명·URL) 엔진이 토큰을 문장 끝에 그대로 두거나,
  // 토큰에 붙을 조사를 문장 앞에 떼어 놓는다. 실측(Reddit `add following to opencode.json`):
  //   엣지 `에 다음을 추가하세요[[GCTXT0]]`      → 조사가 앞에 고아로 남고 토큰이 끝
  //   애플 `에 다음을[[GCTXT0]]에 추가하십시오.`  → 같은 조사가 앞뒤에 중복
  //   파파고 `가 [[GCTXT0]]에 다음을 …`           → 주격 조사가 앞에 고아로 남음
  // 토큰 **뒤**의 조사가 한국어 어순이므로, 앞의 고아 조사를 정리한다.
  const TR_LEAD_PARTICLE = /^(에|에게|에서|으로|로|와|과|은|는|이|가|을|를)\s+/;
  const TR_AFTER_PARTICLE = /^\s*(에|에게|에서|으로|로|와|과|은|는|이|가|을|를)/;

  function trTokenTailFix(raw, tokens, unitText) {
    if (!tokens || !tokens.length) return raw;
    const last = tokens.length - 1;
    // 원문 단위가 **이 토큰으로 끝나야** 대상이다(문장 중간 토큰은 엔진이 놓은 자리가 맞다).
    const gate = new RegExp('\\[{0,2}\\s*GCTXT\\s*' + last + '\\s*\\]{0,2}[\\s.!?。！？]*$', 'i');
    if (!gate.test(String(unitText || ''))) return raw;
    // 엔진이 토큰을 두 번 쓸 수 있으므로 **마지막 출현**을 기준으로 본다.
    const tokRe = new RegExp('\\[{0,2}\\s*GCTXT\\s*' + last + '\\s*\\]{0,2}', 'gi');
    let m = null;
    let mm;
    while ((mm = tokRe.exec(raw))) m = mm;
    // 토큰이 번역문에서 사라졌으면 파일명이 없어진다. 원문을 유지하는 편이 안전하다(null = 적용 취소).
    if (!m) return null;
    // 조사ㆍ어순 정리는 한국어 목적 전용. 토큰 유실 검사는 모든 목적 언어에 적용한다.
    if (!isKoTarget()) return raw;
    // 토큰이 들어가는 **마지막 노드 조각**의 시작. 앞 노드의 번역문은 건드리지 않는다
    // (실측 Reddit: `to enable it<br>add following to opencode.json` 은 두 노드 한 단위다).
    const segRe = /\[{0,2}\s*GCTXN\s*\d+\s*\]{0,2}/gi;
    let segStart = 0;
    let sm;
    while ((sm = segRe.exec(raw))) {
      if (sm.index + sm[0].length <= m.index) segStart = sm.index + sm[0].length;
    }
    const head = raw.slice(0, segStart);
    const seg = raw.slice(segStart, m.index);
    const after = raw.slice(m.index + m[0].length);
    const ws = (seg.match(/^\s*/) || [''])[0];
    const body = seg.slice(ws.length);
    const lead = TR_LEAD_PARTICLE.exec(body);
    // 토큰 뒤에 내용이 없으면(마침표·공백만) 엔진이 토큰을 문장 끝에 둔 것이다.
    const tailOnly = !/[A-Za-z0-9\uAC00-\uD7A3]/.test(after);
    let segOut = seg + m[0];
    if (lead) {
      const rest = body.slice(lead[0].length);
      if (tailOnly && rest.trim()) {
        // `에 다음을 추가하세요[[T]]` → `[[T]]에 다음을 추가하세요`
        segOut = ws + m[0] + lead[1] + ' ' + rest;
      } else if (TR_AFTER_PARTICLE.test(after)) {
        // 토큰 뒤에 이미 조사가 있으면 앞의 것은 엔진이 떼어 놓은 고아다:
        // `에 다음을[[T]]에 …` → `다음을[[T]]에 …`, `가 [[T]]에 …` → `[[T]]에 …`
        segOut = ws + rest + m[0];
      }
    }
    // 한글 바로 옆에 토큰이 붙으면 띄어 쓴다: `추가하세요[[T]]` → `추가하세요 [[T]]`.
    return (head + segOut + after).replace(/([\uAC00-\uD7A3])(\[{1,2}\s*GCTXT)/g, '$1 $2');
  }

  function trApplyUnit(unit, out) {
    const list = unit.list;
    let raw = String(out || '');
    // 코드 꼬리 토큰은 문장 끝이 아니라 **엔진이 옮긴 위치**에 있다. 먼저 떼어 두고,
    // 남은 문장을 노드별로 나눈 뒤 꼬리 부분은 코드 바로 뒤 텍스트로 붙인다.
    let tailAfter = null;
    if (unit.codeTail) {
      // 엔진이 대괄호를 하나 떨어뜨린다(실측 엣지: `[[GCTXT0]]` → `[[GCTXT0]`). 관대한 정규식으로 찾는다.
      const re = new RegExp('\\[{0,2}\\s*GCTXT\\s*' + (unit.tokens.length - 1) + '\\s*\\]{0,2}', 'i');
      const m = re.exec(raw);
      if (m) { tailAfter = raw.slice(m.index + m[0].length); raw = raw.slice(0, m.index); }
    } else {
      // 코드가 아니라 **본문 파일명 토큰**으로 끝나는 문장. 코드 꼬리와 별개로 조사·띄어쓰기만 정리한다.
      const fixed = trTokenTailFix(raw, unit.tokens, unit.text);
      if (fixed == null) return false; // 토큰이 사라진 번역 — 노드 폴백으로 원문 유지
      raw = fixed;
    }
    const parts = list.length === 1 ? [raw] : trSplit(raw, list.length);
    if (!parts) return false;
    const tailMoved = tailAfter != null && /[A-Za-z\u00C0-\u024F\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7A3]/.test(tailAfter);
    // 한국어는 관사·전치사를 없애 한 조각이 통째로 비기도 한다("The " → ""). 그건 실패가 아니라
    // 정상 번역이므로 빈 조각을 허용하고, 전체가 비었을 때만 노드 단위로 재시도한다.
    const texts = [];
    let any = false;
    for (let i = 0; i < list.length; i++) {
      const keep = trUnmask(list[i].core, unit.tokens).replace(/\s+/g, ' ').trim();
      let t = trUnmask(parts[i] || '', unit.tokens).replace(/\s+/g, ' ').trim();
      // 엔진이 한 조각을 빈 문자열로 돌려줘도 **내용이 있던 노드는 지우지 않는다**.
      // 파파고가 `to enable it` 을 빈 값으로 보내 문장이 사라졌다(실측). 관사만 있던 조각
      // (`The ` → ``)은 원래도 내용이 없으므로 그대로 빈 값으로 둔다.
      // 엔진이 코드를 앞으로 옮겨 문장 전체가 꼬리로 갔으면, 마지막 조각이 빈 것이 정상이다.
      const moved = tailMoved && i === list.length - 1 && !String(parts[i] || '').trim();
      if (!t && !moved && /[A-Za-z\u00C0-\u024F\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7A3]/.test(keep)) t = keep;
      // 토큰을 뺀 문장으로 판단한다(코드·용어집 복원 단어는 누출이 아니다).
      if (!trShortKeepOk(list[i].core, parts[i] || '')) t = keep;
      if (t) any = true;
      texts.push(t);
    }
    if (!any && !tailMoved) return false;
    if (list.length === 1 && !texts[0] && !tailMoved) return false;
    applying = true;
    try {
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        if (!orig.has(s.node)) orig.set(s.node, s.node.nodeValue);
        const org = orig.get(s.node);
        s.node.nodeValue = s.lead + texts[i] + s.trail;
        // 같이 보기 모드에서만: 단일 텍스트 자식 부모에 원문 툴팁 (기존 title 보존)
        try {
          const pe = s.node.parentElement;
          if (sideView && pe && pe.childNodes.length === 1 && !pe.hasAttribute('title') && !titled.has(pe)) {
            pe.title = org;
            titled.add(pe);
          }
        } catch (e) {}
      }
      if (tailAfter != null) trWriteTail(unit.codeTail, trUnmask(tailAfter, unit.tokens).replace(/\s+/g, ' ').trim());
    } finally {
      applying = false;
    }
    return true;
  }

  // 코드 꼬리 뒤에 붙는 텍스트 슬롯. 코드 요소는 그대로 두고 **바로 뒤에** 번역문을 끼운다.
  // 다음 번역에서 재사용하고, 원문 복원 때 제거한다.
  const tailSlots = new Map();

  function trWriteTail(tail, text) {
    if (!tail || !tail.el) return;
    const el = tail.el;
    let t = String(text || '');
    // 원문 마침표가 코드 뒤에 남아 있으면 번역문 끝의 같은 마침표는 지운다.
    const pv = tail.punct ? String(tail.punct.nodeValue || '').trim() : '';
    if (pv && t.charAt(t.length - 1) === pv.charAt(0)) t = t.slice(0, -1).replace(/\s+$/, '');
    let slot = tailSlots.get(el);
    try {
      if (!slot || !slot.isConnected) {
        slot = document.createTextNode('');
        const anchor = tail.punct && tail.punct.parentNode ? tail.punct : el.nextSibling;
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(slot, anchor);
        else el.parentNode.insertBefore(slot, el.nextSibling);
        tailSlots.set(el, slot);
      }
      slot.nodeValue = t;
    } catch (e) {}
  }

  // ---- 원문 대조 표시 (자동 수정 없음) ----
  // 부정어 뒤집힘("I doubt it's fresh" → "아마 새로운 세션일 것 같아요")과 숫자 유실은
  // 자동 교정이 불가능하다. 대신 "확인해 보라"고 표시만 한다. 번역 텍스트는 건드리지 않는다.
  const TR_NEG_SRC = /\b(?:not|never|no|none|nothing|without|unless|cannot|can't|don't|doesn't|didn't|isn't|aren't|won't|wouldn't|shouldn't|doubt|neither|nor)\b/i;
  const TR_NEG_DST = /(?:않|없|못|아니|아닌|결코|전혀|절대|불가|의심|제외|미만|이하)/;

  function trStripMarkers(s) {
    return String(s || '').replace(/\[{0,2}\s*GCTX[TN]\s*\d+\s*\]{0,2}/gi, ' ');
  }

  function trCheckUnit(unit, out) {
    // 부정어 목록ㆍ밑줄 문구가 한국어 기준이라 한국어 목적일 때만 표시한다.
    if (!cfg.bridge.check || !isKoTarget()) return;
    try {
      // 토큰을 복원한 **사람이 읽는 문장**으로 비교한다. 가려 둔 시간(`7h ago`)·경로를
      // 자리표시자째 지우면 숫자가 사라진 것처럼 보여 정상 문단이 표시되는 오탐이 났다.
      const src = unit.list.map((s) => trUnmask(s.core, unit.tokens)).join(' ');
      const dst = trUnmask(String(out || ''), unit.tokens);
      if (!dst) return;
      const negLost = TR_NEG_SRC.test(src) && !TR_NEG_DST.test(dst);
      const numLost = /\d/.test(src) && !/\d/.test(dst);
      if (!negLost && !numLost) return;
      let el = unit.list[0].node.parentElement;
      while (el && el !== document.body && !TR_BLOCK.test(el.tagName)) el = el.parentElement;
      if (!el || el === document.body) return;
      if (!checked.has(el)) {
        checked.add(el);
        checkedTitle.set(el, el.hasAttribute('title') ? el.getAttribute('title') : null);
      }
      el.setAttribute('data-gctx-check', '1');
      if (!el.hasAttribute('title')) el.title = tr('원문과 대조 권장 · 부정어나 숫자가 빠졌을 수 있습니다');
      log('check flagged neg=' + negLost + ' num=' + numLost + ' len=' + src.length);
    } catch (e) {}
  }

  // 자리표시자가 깨졌을 때: 문단을 노드 단위로 다시 번역한다.
  // v0.1.51: 노드 재시도를 동시 2개까지 병렬로 보낸다(기존 1개씩 순차 → 폴백 지연을 줄인다).
  function trFallback(unit) {
    const items = unit.list;
    let idx = 0, stopped = false;
    const next = () => {
      if (stopped || cancelled || idx >= items.length) return Promise.resolve(!stopped);
      const s = items[idx++];
      const tokens = [];
      const text = trMask(s.core, tokens);
      return translateOne([text]).then((outs) => {
        if (cancelled) return false;
        const ok = trApplyUnit({ list: [s], tokens: tokens, text: text }, outs[0] || '');
        if (!ok) { stopped = true; return false; }
        return next();
      }, () => { stopped = true; return false; });
    };
    const jobs = [];
    for (let w = 0; w < Math.min(2, items.length); w++) jobs.push(next());
    return Promise.all(jobs).then((rs) => rs.every(Boolean));
  }

  function trInView(unit) {
    try {
      const n = unit && unit.list && unit.list[0] && unit.list[0].node;
      const el = n && n.parentElement;
      if (!el || !el.isConnected) return false;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 0;
      if (!vh) return false;
      const m = Math.min(300, Math.max(80, Math.round(vh * 0.25)));
      return r.width + r.height > 0 && r.bottom >= -m && r.top <= vh + m;
    } catch (e) { return false; }
  }

  // 엔진 참조를 배치ㆍ동시성ㆍ뷰포트 설정 키로 바꾼다. 공급자-모델 참조는 모두 'oai' 로 묶는다.
  function engineFamily(id) {
    return oaiIsRef(id) ? 'oai' : id;
  }

  function translateNodes(nodes, tag) {
    const eng = engineId();
    const fam = engineFamily(eng);
    // 테스트 전용 배치 override — `window.__gctxBatch[eng] = {nodes, chars}`.
    // 실페이지 A/B(배치 크기 vs 누출)를 위해 남긴다. 일반 페이지에는 아무 영향이 없다.
    const lim = (globalThis.__gctxBatch && globalThis.__gctxBatch[eng]) ||
      BATCH_LIMITS[fam] || BATCH_LIMITS.zenchat;
    // 자리표시자·문장부호뿐인 단위는 **보내지 않는다**. 파파고가 `[[GCTXT0]]`(상대 시간만 있는 노드)를
    // `[[문장 시작]]` 으로 바꿔 내보내 원문이 깨졌다(실측: `11h ago` 32건). 복원만 하면 되는 단위는
    // 로컬에서 끝내 엔진에 의존하지 않는다.
    const units = [];
    let localUnits = 0;
    trUnits(nodes, lim.chars).forEach((u) => {
      if (/[A-Za-z\u00C0-\u024F\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7A3]/.test(trStripMarkers(u.text))) {
        units.push(u);
      } else {
        localUnits++;
        trApplyUnit(u, u.text);
      }
    });
    if (localUnits) log('local-only units=' + localUnits);
    // 젠챗은 폰이 1,800자 배치를 업스트림 1회로 보낸다(PLAN_v0.10 §3.2). 4,000자씩 묶으면
    // 요청 하나가 2~3배치가 되어 진행 표시가 멈춘 것처럼 보이고 429 때 잃는 양도 커진다.
    const groupUnits = (list) => {
      const gs = [];
      let cur = [], chars = 0;
      list.forEach((u) => {
        if (cur.length >= lim.nodes || (cur.length && chars + u.text.length > lim.chars)) {
          gs.push(cur); cur = []; chars = 0;
        }
        cur.push(u); chars += u.text.length;
      });
      if (cur.length) gs.push(cur);
      return gs;
    };
    // 뷰포트에 보이는 문단을 1단계로 먼저 끝낸 뒤 나머지를 이어서 번역한다(VIEWPORT_FIRST).
    // 단 한 배치(그룹 1개)에 들어가는 짧은 페이지는 쪼개면 오히려 요청이 늘어나므로 기존 1요청 그대로 둔다.
    let firstGroups = [], laterGroups = [];
    if (VIEWPORT_FIRST[fam]) {
      const all = groupUnits(units);
      if (all.length <= 1) {
        laterGroups = all;
      } else {
        const vis = [], rest = [];
        units.forEach((u) => (trInView(u) ? vis : rest).push(u));
        if (vis.length && rest.length) {
          firstGroups = groupUnits(vis);
          laterGroups = groupUnits(rest);
          log('viewport visible=' + vis.length + ' rest=' + rest.length);
        } else {
          laterGroups = all;
        }
      }
    } else {
      laterGroups = groupUnits(units);
    }
    const allGroups = firstGroups.concat(laterGroups);
    log('translate[' + (tag || 'manual') + '] engine=' + eng +
      ' groups=' + allGroups.length + ' units=' + units.length + ' nodes=' + nodes.length);
    statusProgress(0, allGroups.length);

    // 구글·엣지는 직접 호출이라 병렬로 보낸다(순차 왕복이 체감 지연의 주원인이었다).
    // 젠챗·파파고는 연속 요청에 민감해 1로 둔다.
    // 테스트 전용 동시성 override — `window.__gctxParallel[eng] = n`.
    const conc = Math.max(1, (globalThis.__gctxParallel && globalThis.__gctxParallel[eng]) ||
      TR_PARALLEL[fam] || 1);
    let doneGroups = 0;

    const runGroup = (g) => {
      if (cancelled) return Promise.resolve();
      return translateOne(g.map((u) => u.text)).then((outs) => {
        if (cancelled) return;
        const out = outs || [];
        const retry = [];
        for (let i = 0; i < g.length; i++) {
          if (trApplyUnit(g[i], out[i])) trCheckUnit(g[i], out[i]);
          else retry.push(g[i]);
        }
        if (!retry.length) return;
        log('unit split failed, retry nodes=' + retry.length);
        // v0.1.51: 실패 문단 폴백을 2개씩 병렬로 보낸다(기존 1개씩 순차).
        let ri = 0;
        const retryNext = () => {
          if (cancelled || ri >= retry.length) return Promise.resolve();
          const u = retry[ri++];
          return trFallback(u).then(retryNext);
        };
        const rjobs = [];
        for (let w = 0; w < Math.min(2, retry.length); w++) rjobs.push(retryNext());
        return Promise.all(rjobs);
      }).then(() => {
        if (cancelled) return;
        doneGroups++;
        log('group done ' + doneGroups + '/' + allGroups.length);
        statusProgress(doneGroups, allGroups.length);
      });
    };

    const runGroups = (groups) => {
      if (cancelled || !groups.length) return Promise.resolve();
      let nextGroup = 0;
      const worker = () => {
        if (cancelled) return Promise.resolve();
        const gi = nextGroup++;
        if (gi >= groups.length) return Promise.resolve();
        return runGroup(groups[gi]).then(worker);
      };
      const jobs = [];
      for (let w = 0; w < Math.min(conc, groups.length); w++) jobs.push(worker());
      return Promise.all(jobs);
    };

    // v0.1.54: 보이는 그룹이 동시성보다 적을 때 남는 워커가 놀지 않도록, allGroups(보이는 그룹 먼저 +
    // 나머지)를 단일 큐로 돌린다. 큐 순서상 보이는 그룹이 항상 먼저 배정되고 빈 워커만 아래 그룹을
    // 당겨 쓴다 — 느린 요청 하나가 전체 시작을 막지 않는다.
    return runGroups(allGroups).then(() => undefined);
  }

  // ---- 모바일 창으로 보기 (인페이지 디바이스 프레임 + iframe) ----
  // 제약: UA 헤더 변경 불가(서버 분기 사이트는 데스크탑版이 좁게 보임),
  // DENY 프레임 차단 사이트는 iframe 불가 → 새 창 폴백. 항상 위·투명도는 OS 영역이라 불가.
  function mvSize() {
    return mvLandscape ? { w: mvH, h: mvW } : { w: mvW, h: mvH };
  }

  function mvApply() {
    try {
      const ov = document.getElementById(MV_ID);
      if (!ov) return;
      const s = mvSize();
      const ifr = ov.querySelector('.gctx-mframe iframe');
      const dim = ov.querySelector('.gctx-mdim');
      const sel = ov.querySelector('.gctx-msel');
      if (ifr) {
        // 높이는 화면에 맞게 자름 (같이 보기용). 잘리면 실제 표시 높이 병기.
        const ah = Math.max(320, Math.min(s.h, window.innerHeight - 170));
        ifr.style.width = s.w + 'px';
        ifr.style.height = ah + 'px';
        if (dim) dim.textContent = s.w + ' × ' + s.h +
          (ah < s.h ? tr(' (표시 {h})', { h: ah }) : '') + (mvLandscape ? tr(' (가로)') : '');
      }
      if (sel && sel.value === 'custom' && mvCustom) { /* 표시 유지 */ }
    } catch (e) {}
  }

  function mvCheckBlocked(ov) {
    // X-Frame-Options DENY 차단 감지 → 푸터에 안내 (동기 판정 불가라 타임아웃 휴리스틱)
    try {
      const ifr = ov.querySelector('.gctx-mframe iframe');
      const hint = ov.querySelector('.gctx-mhint');
      setTimeout(() => {
        try {
          if (!document.getElementById(MV_ID)) return;
          let blocked = false;
          try {
            const d = ifr.contentDocument;
            // same-origin이면 접근 가능. 차단·중간 페이지면 null/throw
            if (!d || !d.documentElement) blocked = true;
            else if (d.documentElement.scrollWidth > ifr.clientWidth + 24 && hint) {
              // 고정폭 데스크탑판이 좁은 iframe에 찌그러짐 → UA 전환 안내 (같이 보기 비교용)
              hint.textContent = tr('데스크탑판으로 보임 · 개발자용 메뉴 → iOS UA 후 새로고침');
            }
          } catch (e) { blocked = true; }
          // 크로스오리진 정상 로드도 throw라서 오탐 가능 → 빈 화면일 때만 취급은 못 하므로
          // 문구 노출은 차단 의심 시로 한정하지 않고 상시 폴백 버튼 유지, 여기서는 토스트만 생략
          if (blocked && hint) hint.textContent = tr('빈 화면이면 차단 사이트 → 새 창으로 열기 이용');
        } catch (e) {}
      }, 2500);
    } catch (e) {}
  }

  // ---- 모바일 새창 (팝업 + 상단 툴바) ----
  // Safari가 실행 중 resizeTo를 무시 → 프리셋 변경은 닫고-열기 (생성 시 크기는 적용됨).
  // 탭으로 열리면 리사이즈 불가. UA는 브라우저 전역이라 창별 변경 불가 (수동 iOS UA 필요).
  function mvIsPopup() {
    try { return MV_WIN_RE.test(window.name || ''); } catch (e) { return false; }
  }

  function openMobilePopup(w, h) {
    // 이름 재사용 시 features 무시(크기 그대로) → 매번 새 이름으로 열어 크기 보장
    try {
      const name = 'gctx-mobile-' + w + 'x' + h + '-' + Date.now().toString(36);
      const nx = window.open(location.href, name,
        'width=' + w + ',height=' + h + ',menubar=no,toolbar=no,location=yes');
      if (!nx) toast(tr('새 창 열기 실패 (팝업 허용 확인)'));
    } catch (e) { toast(tr('새 창 열기 실패 (팝업 허용 확인)')); }
  }

  function mvPopupFit(bar, w, h, land) {
    // resizeTo 대신: 목표 크기로 새 창 열고 자신은 닫기 (사용자 제스처 내 호출이라 차단 회피)
    try {
      const dim = bar.querySelector('.gctx-pdim');
      if (dim) dim.textContent = w + ' × ' + h + (land ? tr(' (가로)') : '') + tr(' 여는 중…');
    } catch (e) {}
    try {
      const name = 'gctx-mobile-' + w + 'x' + h + '-' + Date.now().toString(36);
      const nx = window.open(location.href, name,
        'width=' + w + ',height=' + h + ',menubar=no,toolbar=no,location=yes');
      if (nx) { try { window.close(); } catch (e) {} }
      else toast(tr('새 창 열기 차단됨 (팝업 허용 확인)'));
    } catch (e) { toast(tr('새 창 열기 차단됨 (팝업 허용 확인)')); }
  }

  function mvPopupNearest() {
    try {
      let best = 'custom', bd = 1e9;
      MV_PRESETS.forEach((p) => {
        if (!p.w) return;
        [[p.w, p.h], [p.h, p.w]].forEach(([a, b]) => {
          const d = Math.abs(a - window.innerWidth) + Math.abs(b - window.innerHeight);
          if (d < bd) { bd = d; best = p.id; }
        });
      });
      return bd < 60 ? best : 'custom';
    } catch (e) { return 'custom'; }
  }

  function mvPopupInit() {
    ensureStyle();
    if (document.getElementById(MVBAR_ID)) return;
    let tw = window.innerWidth, th = window.innerHeight;
    try {
      const m = MV_WIN_RE.exec(window.name || '');
      if (m && m[1]) { tw = parseInt(m[1], 10); th = parseInt(m[2], 10); }
    } catch (e) {}
    let land = false;
    const bar = document.createElement('div');
    bar.id = MVBAR_ID;
    bar.setAttribute(UI_ATTR, '1');
    const sel = document.createElement('select');
    MV_PRESETS.forEach((p) => {
      const o = document.createElement('option');
      o.value = p.id;
      o.textContent = tr(p.label);
      sel.appendChild(o);
    });
    try { sel.value = mvPopupNearest(); } catch (e) {}
    const dim = document.createElement('span');
    dim.className = 'gctx-pdim';
    dim.textContent = window.innerWidth + ' × ' + window.innerHeight;
    // 데스크탑판/모바일판 표시 (클릭 시 UA 전환 안내). 같이 보기 비교용.
    const plate = document.createElement('button');
    plate.type = 'button';
    plate.className = 'gctx-phint';
    plate.addEventListener('click', () => {
      toast(tr('Safari 설정→고급→개발자용 메뉴 표시→사용자 에이전트→Safari iOS→새로고침'), 4000);
    });
    const paintPlate = () => {
      try {
        const desk = document.documentElement.scrollWidth > window.innerWidth + 24;
        plate.textContent = desk ? tr('데스크탑판!') : tr('모바일판');
        plate.style.color = desk ? '#ff9f0a' : 'rgba(255,255,255,0.55)';
        plate.title = desk ? tr('클릭: iOS UA 전환 안내') : tr('모바일 템플릿으로 보임');
      } catch (e) {}
    };
    const rot = document.createElement('button');
    rot.type = 'button';
    rot.className = 'gctx-prot';
    rot.textContent = tr('가로 ⟳');
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '✕';
    sel.addEventListener('change', () => {
      try {
        const p = MV_PRESETS.filter((x) => x.id === sel.value)[0];
        if (p && p.w) { tw = p.w; th = p.h; land = false; rot.textContent = tr('가로 ⟳'); mvPopupFit(bar, tw, th, false); }
      } catch (e) {}
    });
    rot.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); } catch (e) {}
      land = !land;
      rot.textContent = land ? tr('세로 ⟳') : tr('가로 ⟳');
      // tw/th는 세로 기준 유지, 표시만 swap
      mvPopupFit(bar, land ? th : tw, land ? tw : th, land);
    });
    close.addEventListener('click', () => { try { window.close(); } catch (e) {} });
    bar.appendChild(sel);
    bar.appendChild(dim);
    bar.appendChild(plate);
    bar.appendChild(rot);
    bar.appendChild(close);
    (document.body || document.documentElement).appendChild(bar);
    try {
      // 바에 본문 가림 방지 (뷰포트 너비不変)
      if (document.body) document.body.style.paddingTop =
        ((bar.offsetHeight || 44) + 'px');
    } catch (e) {}
    try { window.addEventListener('resize', () => {
      try {
        dim.textContent = window.innerWidth + ' × ' + window.innerHeight + (land ? tr(' (가로)') : '');
        paintPlate();
      } catch (e) {}
    }); } catch (e) {}
    // 판정 + 프리셋 동기화 (SPA 늦은 렌더 대응 2초 후 1회)
    setTimeout(() => {
      try {
        paintPlate();
        if (document.activeElement !== sel) sel.value = mvPopupNearest();
      } catch (e) {}
    }, 2000);
    log('mobile popup init target=' + tw + 'x' + th);
  }

  function openMobile() {
    ensureStyle();
    let ov = document.getElementById(MV_ID);
    if (!ov) {
      ov = document.createElement('div');
      ov.id = MV_ID;
      ov.setAttribute(UI_ATTR, '1');
      const box = document.createElement('div');
      box.className = 'gctx-mbox';
      box.setAttribute(UI_ATTR, '1');
      // 상단바: 프리셋 + 치수 + 가로/세로 + 닫기
      const bar = document.createElement('div');
      bar.className = 'gctx-mbar';
      const sel = document.createElement('select');
      sel.className = 'gctx-msel';
      MV_PRESETS.forEach((p) => {
        const o = document.createElement('option');
        o.value = p.id;
        o.textContent = tr(p.label);
        if (p.id === cfg.mobile.preset) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', () => {
        try {
          const p = MV_PRESETS.filter((x) => x.id === sel.value)[0];
          mvLandscape = false;
          if (p && p.w) { mvW = p.w; mvH = p.h; }
          else if (mvCustom) { mvW = mvCustom.w; mvH = mvCustom.h; }
          else { mvW = 402; mvH = 874; }
          mvApply();
          // 마지막으로 고른 프리셋을 기본값으로 저장
          cfg.mobile.preset = sel.value;
          cfgSave(() => {});
        } catch (e) {}
      });
      const dim = document.createElement('span');
      dim.className = 'gctx-mdim';
      const rot = document.createElement('button');
      rot.type = 'button';
      rot.className = 'gctx-mbtn gctx-mrot';
      rot.textContent = tr('가로 ⟳');
      rot.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); } catch (e) {}
        mvLandscape = !mvLandscape;
        rot.textContent = mvLandscape ? tr('세로 ⟳') : tr('가로 ⟳');
        mvApply();
      });
      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'gctx-mbtn';
      close.textContent = '✕';
      close.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); } catch (e) {}
        closeMobile();
      });
      bar.appendChild(sel);
      bar.appendChild(dim);
      bar.appendChild(rot);
      bar.appendChild(close);
      // 프레임
      const frame = document.createElement('div');
      frame.className = 'gctx-mframe';
      const ifr = document.createElement('iframe');
      ifr.setAttribute('title', 'mobile preview');
      frame.appendChild(ifr);
      // 리사이즈 핸들
      const handle = document.createElement('div');
      handle.className = 'gctx-mhandle';
      handle.setAttribute(UI_ATTR, '1');
      handle.addEventListener('mousedown', (ev) => {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
        const sx = ev.clientX, sy = ev.clientY;
        const s = mvSize();
        const sw = s.w, sh = parseInt(ifr.style.height || s.h, 10);
        // iframe 위로 포인터가 넘어가면 부모 문서가 move/up을 못 받는다 → 드래그 실드
        const shield = document.createElement('div');
        shield.setAttribute(UI_ATTR, '1');
        shield.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:transparent;cursor:nwse-resize;';
        try { (document.body || document.documentElement).appendChild(shield); } catch (e) {}
        const mv = (e2) => {
          try {
            const nw = Math.max(240, Math.min(sw + (e2.clientX - sx), 1400));
            const nh = Math.max(320, Math.min(sh + (e2.clientY - sy), Math.floor(window.innerHeight * 0.72)));
            if (mvLandscape) { mvW = nh; mvH = nw; } else { mvW = nw; mvH = nh; }
            mvCustom = { w: mvW, h: mvH };
            sel.value = 'custom';
            mvApply();
          } catch (err) {}
        };
        const up = () => {
          try {
            document.removeEventListener('mousemove', mv);
            document.removeEventListener('mouseup', up);
            if (shield.parentNode) shield.parentNode.removeChild(shield);
          } catch (err) {}
          // 드래그한 사용자 크기를 전역 설정에 기억
          try {
            if (mvCustom) {
              cfg.mobile.custom = { w: mvCustom.w, h: mvCustom.h };
              cfg.mobile.preset = 'custom';
              cfgSave(() => {});
            }
          } catch (err) {}
        };
        document.addEventListener('mousemove', mv);
        document.addEventListener('mouseup', up);
      });
      frame.appendChild(handle);
      // 푸터: 새 창 폴백 + 안내
      const foot = document.createElement('div');
      foot.className = 'gctx-mfoot';
      const pop = document.createElement('button');
      pop.type = 'button';
      pop.textContent = tr('새 창으로 열기');
      pop.addEventListener('click', (ev) => {
        // 팝업 차단 회피: 동기 호출 유지. 같은 이름 재사용(중복 창 방지).
        try { ev.stopPropagation(); } catch (e) {}
        openMobilePopup(mvSize().w, mvSize().h);
      });
      const hint = document.createElement('span');
      hint.className = 'gctx-mhint';
      hint.textContent = tr('우하단 드래그로 크기 조절');
      foot.appendChild(pop);
      foot.appendChild(hint);
      box.appendChild(bar);
      box.appendChild(frame);
      box.appendChild(foot);
      ov.appendChild(box);
      // 배경 클릭 닫기 (박스 외)
      ov.addEventListener('mousedown', (ev) => {
        try { if (ev.target === ov) closeMobile(); } catch (e) {}
      });
      (document.body || document.documentElement).appendChild(ov);
    }
    try {
      const ifr = ov.querySelector('.gctx-mframe iframe');
      // 열 때 기본 프리셋 적용 (설정 > 모바일 창)
      const sel0 = ov.querySelector('.gctx-msel');
      const p0 = MV_PRESETS.filter((x) => x.id === cfg.mobile.preset)[0];
      if (p0 && p0.w) { mvW = p0.w; mvH = p0.h; mvLandscape = false; }
      else if (cfg.mobile.custom) { mvW = cfg.mobile.custom.w; mvH = cfg.mobile.custom.h; }
      if (sel0) sel0.value = cfg.mobile.preset;
      const rot0 = ov.querySelector('.gctx-mrot');
      if (rot0) rot0.textContent = mvLandscape ? tr('세로 ⟳') : tr('가로 ⟳');
      // 매번 현재 페이지로 갱신 (뒤로가기 후 메뉴 열어도 최신 URL)
      if (ifr && ifr.getAttribute('src') !== location.href) ifr.setAttribute('src', location.href);
      ov.classList.add('gctx-open');
      mvApply();
      mvCheckBlocked(ov);
      log('mobile open ' + mvW + 'x' + mvH);
    } catch (e) {}
  }

  function closeMobile() {
    try {
      const ov = document.getElementById(MV_ID);
      if (ov) ov.classList.remove('gctx-open');
    } catch (e) {}
  }

  // ---- 설정 패널 (전역: 메뉴 항목·진입 아이콘·읽기 폭·모바일 프리셋) ----
  function sEl(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  function sSection(body, title) {
    const sec = sEl('div', 'gctx-cfg-sec');
    sec.appendChild(sEl('div', 'gctx-cfg-sec-t', title));
    body.appendChild(sec);
    return sec;
  }

  function sRow(sec, label, hint) {
    const row = sEl('div', 'gctx-cfg-row');
    const lab = sEl('div', 'gctx-cfg-lab', label);
    if (hint) lab.appendChild(sEl('span', 'gctx-cfg-hint', hint));
    const ctl = sEl('div', 'gctx-cfg-ctl');
    row.appendChild(lab);
    row.appendChild(ctl);
    sec.appendChild(row);
    return ctl;
  }

  function sCheck(ctl, on, onChange) {
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!on;
    cb.addEventListener('change', () => onChange(!!cb.checked));
    ctl.appendChild(cb);
    return cb;
  }

  function sSelect(ctl, options, value, onChange) {
    const sel = document.createElement('select');
    options.forEach((opt) => {
      const o = document.createElement('option');
      o.value = opt[0];
      o.textContent = opt[1];
      sel.appendChild(o);
    });
    try { sel.value = value; } catch (e) {}
    sel.addEventListener('change', () => onChange(sel.value));
    ctl.appendChild(sel);
    return sel;
  }

  function settingsStatus(msg) {
    try {
      const s = document.querySelector('#' + SETTINGS_ID + ' .gctx-cfg-status');
      if (s) s.textContent = msg || '';
    } catch (e) {}
  }

  function ensureSettings() {
    let ov = document.getElementById(SETTINGS_ID);
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = SETTINGS_ID;
    ov.setAttribute(UI_ATTR, '1');
    const card = sEl('div', 'gctx-cfg-card');
    card.setAttribute(UI_ATTR, '1');
    const hd = sEl('div', 'gctx-cfg-hd');
    const title = sEl('div', 'gctx-cfg-title', tr('컨텍스트 메뉴 설정'));
    title.appendChild(sEl('span', 'gctx-cfg-ver', ' v' + VERSION));
    const x = sEl('button', 'gctx-cfg-x', '✕');
    x.type = 'button';
    x.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
      closeSettings();
    });
    hd.appendChild(title);
    hd.appendChild(x);
    const body = sEl('div', 'gctx-cfg-body');
    const ft = sEl('div', 'gctx-cfg-ft');
    const status = sEl('span', 'gctx-cfg-status');
    const reset = sEl('button', 'gctx-cfg-btn', tr('기본값'));
    reset.type = 'button';
    reset.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); } catch (e) {}
      draft = cfgDefaults();
      renderSettings();
      settingsStatus(tr('기본값으로 되돌림 · 저장을 눌러 적용'));
    });
    const save = sEl('button', 'gctx-cfg-btn gctx-cfg-btn-primary', tr('저장'));
    save.type = 'button';
    save.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); } catch (e) {}
      saveSettings();
    });
    const close = sEl('button', 'gctx-cfg-btn', tr('닫기'));
    close.type = 'button';
    close.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); } catch (e) {}
      closeSettings();
    });
    ft.appendChild(status);
    ft.appendChild(reset);
    ft.appendChild(save);
    ft.appendChild(close);
    card.appendChild(hd);
    card.appendChild(body);
    card.appendChild(ft);
    ov.appendChild(card);
    // 배경 클릭 닫기 (카드 외)
    ov.addEventListener('mousedown', (ev) => {
      try { if (ev.target === ov) closeSettings(); } catch (e) {}
    });
    (document.body || document.documentElement).appendChild(ov);
    return ov;
  }

  function openSettings() {
    ensureStyle();
    ensureSettings();
    // 모달 딤 아래로 상태바가 비쳐 보이지 않게 숨긴다. 진행 중이면 닫을 때 다시 띄운다.
    statusSuppressed = true;
    statusDisarmHide();
    statusHide();
    keyCapture = null;
    closeProviderEditor();
    provDeleteId = '';
    draft = cfgClone(cfg);
    renderSettings();
    settingsStatus('');
    try { document.getElementById(SETTINGS_ID).classList.add('gctx-open'); } catch (e) {}
    log('settings open');
  }

  function closeSettings() {
    try {
      const ov = document.getElementById(SETTINGS_ID);
      if (ov) ov.classList.remove('gctx-open');
    } catch (e) {}
    const wasSuppressed = statusSuppressed;
    statusSuppressed = false;
    // 번역이 아직 진행 중이면 중단 버튼이 필요하므로 다시 보여 준다.
    if (wasSuppressed && busy) {
      try {
        ensureStatus().classList.add('gctx-open');
        statusProgressTextOnly();
      } catch (e) {}
    }
    keyCapture = null;
    closeProviderEditor();
    provDeleteId = '';
    draft = null;
  }

  // 상태바를 다시 띄울 때 현재 진행 문구를 유지한다(새 진행 콜백 없이).
  function statusProgressTextOnly() {
    try {
      const s = document.getElementById(STATUS_ID);
      if (!s) return;
      const b = s.querySelector('.gctx-sbtn');
      if (b) { b.textContent = tr('중단'); b.disabled = false; }
    } catch (e) {}
  }

  let provEditor = null; // 공급자 추가/편집 카드 상태
  let provDeleteId = ''; // 카드 안 삭제 확인을 연 공급자 id

  function oaiSrcLabel(v) {
    const src = cfgOaiSrc(v);
    return src === 'auto' ? tr('자동') : targetLangName(src);
  }

  function newProviderId(provs) {
    const used = Object.create(null);
    (Array.isArray(provs) ? provs : []).forEach((p) => { if (p && p.id) used[p.id] = true; });
    let n = 1;
    let id = 'oai-p' + n;
    while (used[id] || isBuiltinEngineId(id)) { n++; id = 'oai-p' + n; }
    return id;
  }

  function pruneDraftEngines() {
    if (!draft) return;
    if (!Array.isArray(draft.bridge.oaiProviders)) draft.bridge.oaiProviders = [];
    draft.bridge.engine = cfgEngine(draft.bridge.engine, draft.bridge.oaiProviders);
    const map = draft.autoSiteEngines && typeof draft.autoSiteEngines === 'object' ? draft.autoSiteEngines : {};
    const next = {};
    const sites = Array.isArray(draft.autoSites) ? draft.autoSites : [];
    sites.forEach((site) => {
      const raw = map[site];
      if (typeof raw === 'string' && engineRefValid(raw, draft.bridge.oaiProviders)) next[site] = raw;
    });
    draft.autoSiteEngines = next;
  }

  function editorDisplayModels(ed) {
    if (!ed) return [];
    let base = [];
    if (ed.listMode === 'fetched' && Array.isArray(ed.fetched)) base = ed.fetched.slice();
    else if (ed.listMode === 'saved' && Array.isArray(ed.models)) base = ed.models.slice();
    const seen = Object.create(null);
    const out = [];
    base.forEach((m) => {
      if (!m || seen[m]) return;
      seen[m] = true;
      out.push(m);
    });
    Object.keys(ed.checked || {}).forEach((m) => {
      if (ed.checked[m] && !seen[m]) { seen[m] = true; out.push(m); }
    });
    return out;
  }

  function editorSelectedModels(ed) {
    if (!ed) return [];
    const out = [];
    editorDisplayModels(ed).forEach((m) => { if (ed.checked && ed.checked[m]) out.push(m); });
    return out;
  }

  function editorStatusText(ed) {
    if (ed.footerError) return ed.footerError;
    if (ed.loading) return tr('모델 목록 불러오는 중');
    if (ed.listError) return tr('모델 목록을 불러오지 못했습니다');
    const selected = editorSelectedModels(ed);
    const n = selected.length;
    if (!n) return ed.listMode ? tr('모델을 하나 이상 선택하세요') : tr('모델을 불러와 선택하세요');
    if (ed.mode === 'edit') {
      const saved = Array.isArray(ed.models) ? ed.models : [];
      if (n === saved.length && saved.every((m) => !!ed.checked[m])) return tr('저장된 모델 {n}개', { n: n });
    }
    return tr('모델 {n}개 선택됨', { n: n });
  }

  function syncProvEditorMeta() {
    const ov = document.querySelector('#' + SETTINGS_ID + ' .gctx-prov-editor-ov');
    if (!ov || !provEditor) return;
    const ed = provEditor;
    const n = editorSelectedModels(ed).length;
    const mc = ov.querySelector('.gctx-prov-mcount');
    if (mc) mc.textContent = n > 0 ? tr('{n}개 선택', { n: n }) : (ed.listMode ? tr('0개 선택') : '');
    const st = ov.querySelector('.gctx-prov-estatus');
    if (st) st.textContent = editorStatusText(ed);
    const sv = ov.querySelector('.gctx-prov-esave');
    if (sv) sv.disabled = !!(ed.loading || n === 0);
    const hint = ov.querySelector('.gctx-prov-mhint');
    if (hint) {
      hint.textContent = n === 0
        ? tr('쓰려는 모델을 하나 이상 선택하세요. 고른 모델만 공급자에 저장됩니다.')
        : tr('선택한 모델 {n}개가 이 공급자에 저장됩니다.', { n: n });
    }
  }

  function syncProvConnUI() {
    const ov = document.querySelector('#' + SETTINGS_ID + ' .gctx-prov-editor-ov');
    if (!ov || !provEditor) return;
    const out = ov.querySelector('.gctx-prov-connout');
    if (out) {
      out.textContent = provEditor.connText || tr('아직 확인하지 않음');
      out.className = 'gctx-prov-state gctx-prov-connout' + (provEditor.connClass ? ' ' + provEditor.connClass : '');
    }
    const btn = ov.querySelector('.gctx-prov-connbtn');
    if (btn) btn.disabled = !!provEditor.connBusy;
  }

  function closeProviderEditor() {
    const host = document.getElementById(SETTINGS_ID);
    if (host) {
      const ov = host.querySelector('.gctx-prov-editor-ov');
      if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    }
    provEditor = null;
  }

  function openProviderEditor(id) {
    if (!draft) return;
    if (!Array.isArray(draft.bridge.oaiProviders)) draft.bridge.oaiProviders = [];
    const provs = draft.bridge.oaiProviders;
    let p = null;
    if (id) {
      p = oaiFindProvider(provs, id);
      if (!p) return;
    } else if (provs.length >= OAI_MAX_PROVIDERS) {
      settingsStatus(tr('공급자는 최대 {n}개까지 추가할 수 있습니다', { n: OAI_MAX_PROVIDERS }));
      return;
    }
    provDeleteId = '';
    const checkedMap = Object.create(null);
    if (p) (p.models || []).forEach((m) => { checkedMap[m] = true; });
    provEditor = {
      mode: p ? 'edit' : 'add',
      id: p ? p.id : '',
      name: p ? p.name : '',
      url: p ? p.url : '',
      key: p ? p.key : '',
      src: p ? p.src : 'auto',
      models: p ? (p.models || []).slice() : [],
      checked: checkedMap,
      fetched: null,
      listMode: p ? 'saved' : null,
      loading: false,
      listError: '',
      connText: tr('아직 확인하지 않음'),
      connClass: '',
      connBusy: false,
      showKey: false,
      fieldErrors: {},
      footerError: ''
    };
    renderProviderEditor();
  }

  function loadEditorModels() {
    const ed = provEditor;
    if (!ed || ed.loading) return;
    const rawUrl = typeof ed.url === 'string' ? ed.url.trim() : '';
    if (!rawUrl) {
      ed.listError = tr('API 주소를 입력하세요');
      ed.footerError = '';
      renderProviderEditor();
      return;
    }
    const url = cfgOaiUrl(rawUrl, '');
    if (!url) {
      ed.listError = tr('https 또는 루프백 http 주소만 쓸 수 있습니다');
      ed.footerError = '';
      renderProviderEditor();
      return;
    }
    ed.loading = true;
    ed.listError = '';
    ed.footerError = '';
    renderProviderEditor();
    const callProv = {
      id: ed.id || 'draft',
      name: cfgOaiName(ed.name, '') || tr('공급자'),
      url: url,
      key: cfgApiKey(ed.key),
      src: cfgOaiSrc(ed.src),
      models: []
    };
    oaiFetchModels(callProv, 10000).then((ids) => {
      if (provEditor !== ed) return;
      ed.loading = false;
      ed.fetched = ids;
      ed.listMode = 'fetched';
      ed.listError = '';
      renderProviderEditor();
      settingsStatus(ids.length ? tr('{n}개 모델을 불러왔습니다 · 쓸 모델을 선택하세요', { n: ids.length }) : tr('모델 목록이 비어 있습니다'));
    }, (err) => {
      if (provEditor !== ed) return;
      ed.loading = false;
      ed.listError = (err && err.message) || tr('모델을 불러올 수 없습니다');
      ed.footerError = '';
      log('oai models FAILED:', err && err.message || err);
      renderProviderEditor();
    });
  }

  function checkEditorConnection() {
    const ed = provEditor;
    if (!ed || ed.connBusy) return;
    const rawUrl = typeof ed.url === 'string' ? ed.url.trim() : '';
    if (!rawUrl) {
      ed.connText = tr('API 주소를 입력하세요');
      ed.connClass = 'err';
      syncProvConnUI();
      return;
    }
    const url = cfgOaiUrl(rawUrl, '');
    if (!url) {
      ed.connText = tr('https 또는 루프백 http 주소만 쓸 수 있습니다');
      ed.connClass = 'err';
      syncProvConnUI();
      return;
    }
    ed.connBusy = true;
    ed.connText = tr('확인 중…');
    ed.connClass = '';
    syncProvConnUI();
    const callProv = {
      id: ed.id || 'draft',
      name: cfgOaiName(ed.name, '') || tr('공급자'),
      url: url,
      key: cfgApiKey(ed.key),
      src: cfgOaiSrc(ed.src),
      models: []
    };
    oaiFetchModels(callProv, 5000).then((ids) => {
      if (provEditor !== ed) return;
      ed.connBusy = false;
      ed.connText = tr('연결됨 · 모델 {n}개', { n: ids.length });
      ed.connClass = 'ok';
      syncProvConnUI();
      syncProvEditorMeta();
    }, (err) => {
      if (provEditor !== ed) return;
      ed.connBusy = false;
      const status = err && err.status;
      const msg = (err && err.message) || '';
      if (status === 401 || status === 403) {
        ed.connText = tr('인증 실패 ({status}) · API 키를 확인하세요', { status: status });
      } else if ((err && err.net === 'connect') || /연결할 수 없습니다/.test(msg)) {
        ed.connText = tr('서버에 연결할 수 없습니다');
      } else if ((err && err.net === 'timeout') || /응답이 없습니다/.test(msg)) {
        ed.connText = tr('응답이 없습니다 · 잠시 뒤 다시 시도하세요');
      } else {
        ed.connText = msg || tr('서버에 연결할 수 없습니다');
      }
      ed.connClass = 'err';
      syncProvConnUI();
      log('oai health FAILED:', msg);
    });
  }

  function saveProviderEditor() {
    const ed = provEditor;
    if (!ed || ed.loading) return;
    const provs = Array.isArray(draft.bridge.oaiProviders) ? draft.bridge.oaiProviders : (draft.bridge.oaiProviders = []);
    const name = cfgOaiName(ed.name, '');
    const rawUrl = typeof ed.url === 'string' ? ed.url.trim() : '';
    const url = cfgOaiUrl(rawUrl, '');
    const errors = {};
    if (!name) {
      errors.name = tr('공급자 이름을 입력하세요');
    } else {
      const lower = name.toLowerCase();
      const dup = provs.some((p) => p && p.id !== ed.id && cfgOaiName(p.name, '').toLowerCase() === lower);
      if (dup) errors.name = tr('같은 이름의 공급자가 이미 있습니다');
    }
    if (!rawUrl) errors.url = tr('API 주소를 입력하세요');
    else if (!url) errors.url = tr('https 또는 루프백 http 주소만 쓸 수 있습니다');
    const selected = editorSelectedModels(ed);
    if (!selected.length) errors.models = tr('모델을 하나 이상 선택하세요');
    else if (selected.length > OAI_MAX_MODELS) errors.models = tr('모델은 최대 50개까지 저장할 수 있습니다');
    const keys = Object.keys(errors);
    if (keys.length) {
      ed.fieldErrors = errors;
      ed.footerError = errors[keys[0]];
      renderProviderEditor();
      return;
    }
    const key = cfgApiKey(ed.key);
    const src = cfgOaiSrc(ed.src);
    let doneMsg = '';
    if (ed.mode === 'edit') {
      const p = oaiFindProvider(provs, ed.id);
      if (!p) { closeProviderEditor(); return; }
      p.name = name;
      p.url = url;
      p.key = key;
      p.src = src;
      p.models = selected;
      doneMsg = tr('{name} 저장됨 · 저장을 눌러 적용', { name: name });
    } else {
      if (provs.length >= OAI_MAX_PROVIDERS) {
        ed.footerError = tr('공급자는 최대 {n}개까지 추가할 수 있습니다', { n: OAI_MAX_PROVIDERS });
        renderProviderEditor();
        return;
      }
      provs.push({
        id: newProviderId(provs), name: name, url: url, key: key, src: src, models: selected
      });
      doneMsg = tr('{name} 추가됨 · 저장을 눌러 적용', { name: name });
    }
    pruneDraftEngines();
    closeProviderEditor();
    renderSettings();
    settingsStatus(doneMsg);
  }

  function renderProviderEditor() {
    const host = document.getElementById(SETTINGS_ID);
    if (!host) return;
    const old = host.querySelector('.gctx-prov-editor-ov');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    const ed = provEditor;
    if (!ed) return;
    const ov = sEl('div', 'gctx-prov-editor-ov');
    const card = sEl('div', 'gctx-prov-ecard');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-label', ed.mode === 'edit' ? tr('공급자 편집') : tr('공급자 추가'));
    const hd = sEl('div', 'gctx-prov-ehd');
    hd.appendChild(sEl('div', 'gctx-prov-etitle', ed.mode === 'edit' ? tr('공급자 편집') : tr('공급자 추가')));
    const x = sEl('button', 'gctx-cfg-x', '✕');
    x.type = 'button';
    x.setAttribute('aria-label', tr('닫기'));
    x.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
      closeProviderEditor();
    });
    hd.appendChild(x);
    const body = sEl('div', 'gctx-prov-ebody');

    const field = (labelText, optText) => {
      const f = sEl('div', 'gctx-prov-field');
      const l = sEl('label', 'gctx-prov-flabel');
      l.appendChild(document.createTextNode(labelText));
      if (optText) l.appendChild(sEl('span', 'gctx-prov-opt', optText));
      f.appendChild(l);
      body.appendChild(f);
      return f;
    };

    // 1) 공급자 이름
    const fName = field(tr('공급자 이름'), tr('필수'));
    const nameIn = document.createElement('input');
    nameIn.className = 'gctx-prov-input';
    nameIn.type = 'text';
    nameIn.placeholder = tr('예: OpenRouter, 사내 LLM');
    nameIn.maxLength = 40;
    nameIn.spellcheck = false;
    nameIn.autocapitalize = 'off';
    nameIn.value = ed.name || '';
    fName.appendChild(nameIn);
    const nameErr = sEl('div', 'gctx-prov-ferr', ed.fieldErrors.name || '');
    fName.appendChild(nameErr);
    nameIn.addEventListener('input', () => {
      ed.name = nameIn.value;
      ed.footerError = '';
      if (ed.fieldErrors.name) { delete ed.fieldErrors.name; nameErr.textContent = ''; }
      syncProvEditorMeta();
    });

    // 2) API 주소
    const fUrl = field(tr('API 주소'), tr('필수'));
    const urlIn = document.createElement('input');
    urlIn.className = 'gctx-prov-input';
    urlIn.type = 'text';
    urlIn.placeholder = 'https://openrouter.ai/api/v1';
    urlIn.spellcheck = false;
    urlIn.autocapitalize = 'off';
    urlIn.value = ed.url || '';
    fUrl.appendChild(urlIn);
    fUrl.appendChild(sEl('div', 'gctx-prov-fhint', tr('https 또는 루프백 http(localhost, 127.0.0.1, [::1])만 허용합니다.')));
    const urlErr = sEl('div', 'gctx-prov-ferr', ed.fieldErrors.url || '');
    fUrl.appendChild(urlErr);
    urlIn.addEventListener('input', () => {
      ed.url = urlIn.value;
      ed.footerError = '';
      if (ed.fieldErrors.url) { delete ed.fieldErrors.url; urlErr.textContent = ''; }
      syncProvEditorMeta();
    });

    // 3) API 키
    const fKey = field(tr('API 키'), tr('선택'));
    const keyRow = sEl('div', 'gctx-prov-keyrow');
    const keyIn = document.createElement('input');
    keyIn.className = 'gctx-prov-input';
    keyIn.type = ed.showKey ? 'text' : 'password';
    keyIn.placeholder = tr('API 키');
    keyIn.spellcheck = false;
    keyIn.autocapitalize = 'off';
    keyIn.autocomplete = 'off';
    keyIn.value = ed.key || '';
    const eye = sEl('button', 'gctx-prov-eye', ed.showKey ? tr('숨김') : tr('표시'));
    eye.type = 'button';
    eye.setAttribute('aria-label', ed.showKey ? tr('API 키 숨김') : tr('API 키 표시'));
    eye.title = ed.showKey ? tr('API 키 숨김') : tr('API 키 표시');
    eye.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); } catch (e) {}
      ed.showKey = !ed.showKey;
      keyIn.type = ed.showKey ? 'text' : 'password';
      eye.textContent = ed.showKey ? tr('숨김') : tr('표시');
      eye.setAttribute('aria-label', ed.showKey ? tr('API 키 숨김') : tr('API 키 표시'));
      eye.title = ed.showKey ? tr('API 키 숨김') : tr('API 키 표시');
    });
    keyRow.appendChild(keyIn);
    keyRow.appendChild(eye);
    fKey.appendChild(keyRow);
    fKey.appendChild(sEl('div', 'gctx-prov-fhint', tr('이 공급자에게만 저장됩니다. 키가 필요 없는 로컬 서버는 비워 둡니다.')));
    keyIn.addEventListener('input', () => {
      ed.key = keyIn.value;
      ed.footerError = '';
      syncProvEditorMeta();
    });

    // 4) 모델 — 다중 선택 (불러온 목록에서 체크한 모델만 저장)
    const fModels = sEl('div', 'gctx-prov-field');
    const mLabel = sEl('div', 'gctx-prov-flabel gctx-prov-mlabel');
    const mLeft = sEl('span', '');
    mLeft.appendChild(document.createTextNode(tr('모델') + ' '));
    mLeft.appendChild(sEl('span', 'gctx-prov-opt', tr('필수')));
    mLabel.appendChild(mLeft);
    mLabel.appendChild(sEl('span', 'gctx-prov-mcount', ''));
    fModels.appendChild(mLabel);
    body.appendChild(fModels);
    const mBox = sEl('div', 'gctx-prov-mbox');
    fModels.appendChild(mBox);
    let modelErr = null;
    const nameForLoading = cfgOaiName(ed.name, '') || tr('공급자');
    if (ed.loading) {
      const acts = sEl('div', 'gctx-prov-mact');
      const b = sEl('button', 'gctx-cfg-mini');
      b.type = 'button';
      b.disabled = true;
      b.appendChild(sEl('span', 'gctx-prov-spin'));
      b.appendChild(document.createTextNode(tr('불러오는 중…')));
      acts.appendChild(b);
      mBox.appendChild(acts);
      mBox.appendChild(sEl('div', 'gctx-prov-state', tr('{name}에서 모델 목록을 불러오는 중…', { name: nameForLoading })));
    } else {
      if (ed.listError) {
        mBox.appendChild(sEl('div', 'gctx-prov-state err', ed.listError));
        if (!ed.listMode) {
          const acts = sEl('div', 'gctx-prov-mact gctx-prov-mact-gap');
          const retry = sEl('button', 'gctx-cfg-mini', tr('다시 시도'));
          retry.type = 'button';
          retry.addEventListener('click', (ev) => {
            try { ev.stopPropagation(); } catch (e) {}
            ed.listError = '';
            loadEditorModels();
          });
          acts.appendChild(retry);
          mBox.appendChild(acts);
        }
      }
      if (ed.listMode) {
        const shown = editorDisplayModels(ed);
        const tb = sEl('div', 'gctx-prov-mtoolbar');
        const title = ed.listMode === 'fetched'
          ? tr('불러온 모델 {n}개', { n: ed.fetched ? ed.fetched.length : shown.length })
          : tr('저장된 모델 {n}개', { n: ed.models ? ed.models.length : shown.length });
        tb.appendChild(sEl('span', 'gctx-prov-mtlabel', title));
        const reload = sEl('button', 'gctx-prov-link',
          ed.listMode === 'fetched' ? tr('목록 다시 불러오기') : tr('모델 다시 불러오기'));
        reload.type = 'button';
        reload.addEventListener('click', (ev) => {
          try { ev.stopPropagation(); } catch (e) {}
          ed.listError = '';
          loadEditorModels();
        });
        tb.appendChild(reload);
        mBox.appendChild(tb);
        const listEl = sEl('div', 'gctx-prov-mlist' + (ed.listMode === 'saved' ? ' saved' : ''));
        listEl.setAttribute('role', 'group');
        listEl.setAttribute('aria-label', ed.listMode === 'saved' ? tr('저장된 모델 목록') : tr('불러온 모델 목록'));
        shown.forEach((m) => {
          const row = sEl('label', 'gctx-prov-mrow');
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.value = m;
          cb.checked = !!ed.checked[m];
          cb.addEventListener('change', () => {
            if (cb.checked) {
              if (editorSelectedModels(ed).length >= OAI_MAX_MODELS) {
                cb.checked = false;
                ed.footerError = tr('모델은 최대 50개까지 선택할 수 있습니다');
                syncProvEditorMeta();
                return;
              }
              ed.checked[m] = true;
            } else {
              delete ed.checked[m];
            }
            ed.footerError = '';
            if (ed.fieldErrors.models) {
              delete ed.fieldErrors.models;
              if (modelErr) modelErr.textContent = '';
            }
            syncProvEditorMeta();
          });
          row.appendChild(cb);
          const mk = sEl('span', 'gctx-prov-mcheck');
          mk.innerHTML = '<svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">' +
            '<path d="M1.8 5.2l2.1 2.1 4.3-4.6" stroke="currentColor" stroke-width="1.6" ' +
            'stroke-linecap="round" stroke-linejoin="round"/></svg>';
          row.appendChild(mk);
          const mid = sEl('span', 'gctx-prov-mid', m);
          mid.title = m;
          row.appendChild(mid);
          listEl.appendChild(row);
        });
        mBox.appendChild(listEl);
        if (!shown.length) mBox.appendChild(sEl('div', 'gctx-prov-state', tr('모델 목록이 비어 있습니다')));
        mBox.appendChild(sEl('div', 'gctx-prov-state gctx-prov-mhint', ''));
      } else if (!ed.listError) {
        const acts = sEl('div', 'gctx-prov-mact');
        const load = sEl('button', 'gctx-cfg-mini', tr('모델 불러오기'));
        load.type = 'button';
        load.addEventListener('click', (ev) => {
          try { ev.stopPropagation(); } catch (e) {}
          loadEditorModels();
        });
        acts.appendChild(load);
        mBox.appendChild(acts);
        mBox.appendChild(sEl('div', 'gctx-prov-state',
          tr('모델 목록을 불러온 뒤 이 공급자에서 쓸 모델을 직접 고릅니다. 불러오기 전에는 선택된 모델이 없습니다.')));
      }
    }
    modelErr = sEl('div', 'gctx-prov-ferr', ed.fieldErrors.models || '');
    fModels.appendChild(modelErr);

    // 5) 원문 언어
    const fSrc = field(tr('원문 언어'), '');
    const srcSel = document.createElement('select');
    srcSel.className = 'gctx-prov-select';
    [['auto', tr('자동 (문단마다 원문 언어 감지)')]].concat(TARGET_LANGS.map((l) => [l.code, targetLangName(l.code)]))
      .forEach((opt) => {
        const o = document.createElement('option');
        o.value = opt[0];
        o.textContent = opt[1];
        srcSel.appendChild(o);
      });
    try { srcSel.value = cfgOaiSrc(ed.src); } catch (e) {}
    srcSel.addEventListener('change', () => { ed.src = cfgOaiSrc(srcSel.value); });
    fSrc.appendChild(srcSel);

    // 6) 연결 확인
    const fConn = sEl('div', 'gctx-prov-field');
    const cLabel = sEl('div', 'gctx-prov-flabel');
    cLabel.appendChild(document.createTextNode(tr('연결 확인')));
    fConn.appendChild(cLabel);
    const cRow = sEl('div', 'gctx-prov-connrow');
    const cBtn = sEl('button', 'gctx-cfg-mini gctx-prov-connbtn', tr('연결 확인'));
    cBtn.type = 'button';
    cBtn.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); } catch (e) {}
      checkEditorConnection();
    });
    const cOut = sEl('span', 'gctx-prov-state gctx-prov-connout' +
      (ed.connClass ? ' ' + ed.connClass : ''), ed.connText || tr('아직 확인하지 않음'));
    cRow.appendChild(cBtn);
    cRow.appendChild(cOut);
    fConn.appendChild(cRow);
    body.appendChild(fConn);

    const ft = sEl('div', 'gctx-prov-eft');
    ft.appendChild(sEl('span', 'gctx-prov-estatus', ''));
    const cancel = sEl('button', 'gctx-cfg-btn', tr('취소'));
    cancel.type = 'button';
    cancel.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); } catch (e) {}
      closeProviderEditor();
    });
    const save = sEl('button', 'gctx-cfg-btn gctx-cfg-btn-primary gctx-prov-esave',
      ed.mode === 'edit' ? tr('저장') : tr('추가'));
    save.type = 'button';
    save.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); } catch (e) {}
      saveProviderEditor();
    });
    ft.appendChild(cancel);
    ft.appendChild(save);
    card.appendChild(hd);
    card.appendChild(body);
    card.appendChild(ft);
    ov.appendChild(card);
    host.appendChild(ov);
    syncProvEditorMeta();
    syncProvConnUI();
  }

  function renderProviderSection(sec) {
    const provs = Array.isArray(draft.bridge.oaiProviders) ? draft.bridge.oaiProviders : [];
    const head = sEl('div', 'gctx-cfg-sec-head');
    head.appendChild(sEl('div', 'gctx-cfg-sec-t', tr('OpenAI 호환 공급자')));
    const addTop = sEl('button', 'gctx-cfg-mini gctx-prov-addbtn', tr('+ 공급자 추가'));
    addTop.type = 'button';
    addTop.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); } catch (e) {}
      openProviderEditor('');
    });
    head.appendChild(addTop);
    sec.appendChild(head);
    const desc = sEl('p', 'gctx-prov-desc');
    desc.appendChild(document.createTextNode(tr('OpenAI 호환 API(')));
    desc.appendChild(sEl('code', '', '/models'));
    desc.appendChild(document.createTextNode(', '));
    desc.appendChild(sEl('code', '', '/chat/completions'));
    desc.appendChild(document.createTextNode(tr(')를 쓰는 서버를 추가합니다. 불러온 모델 목록에서 쓸 모델을 골라 공급자에 저장합니다.')));
    sec.appendChild(desc);

    if (!provs.length) {
      const empty = sEl('div', 'gctx-prov-empty');
      empty.setAttribute('role', 'status');
      empty.appendChild(sEl('div', 'gctx-prov-empty-ic', '+'));
      empty.appendChild(sEl('div', 'gctx-prov-empty-t', tr('등록된 공급자가 없습니다')));
      empty.appendChild(sEl('div', 'gctx-prov-empty-d',
        tr('공급자를 추가하고 쓸 모델을 고르면 번역 엔진에서 공급자와 모델을 차례로 선택할 수 있습니다.')));
      const addEmpty = sEl('button', 'gctx-cfg-btn gctx-prov-empty-add', tr('공급자 추가'));
      addEmpty.type = 'button';
      addEmpty.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); } catch (e) {}
        openProviderEditor('');
      });
      empty.appendChild(addEmpty);
      sec.appendChild(empty);
      return;
    }

    const list = sEl('div', 'gctx-prov-list');
    provs.forEach((p) => {
      const card = sEl('article', 'gctx-prov-card');
      card.setAttribute('aria-label', p.name || '');
      const top = sEl('div', 'gctx-prov-card-top');
      top.appendChild(sEl('div', 'gctx-prov-name', p.name || p.id));
      const acts = sEl('div', 'gctx-prov-actions');
      const edit = sEl('button', 'gctx-cfg-mini', tr('편집'));
      edit.type = 'button';
      edit.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); } catch (e) {}
        openProviderEditor(p.id);
      });
      const del = sEl('button', 'gctx-cfg-mini gctx-prov-danger', tr('삭제'));
      del.type = 'button';
      del.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); } catch (e) {}
        provDeleteId = p.id;
        renderSettings();
        settingsStatus(tr('{name} 삭제 대기 · 저장을 눌러 적용', { name: p.name || p.id }));
      });
      acts.appendChild(edit);
      acts.appendChild(del);
      top.appendChild(acts);
      card.appendChild(top);

      const url = sEl('div', 'gctx-prov-url', p.url || tr('API 주소 없음'));
      if (p.url) url.title = p.url;
      card.appendChild(url);

      const modelsWrap = sEl('div', 'gctx-prov-models');
      const modelsHead = sEl('div', 'gctx-prov-models-h');
      modelsHead.appendChild(document.createTextNode(tr('모델') + ' '));
      modelsHead.appendChild(sEl('span', 'gctx-prov-count', tr('{n}개', { n: p.models ? p.models.length : 0 })));
      modelsWrap.appendChild(modelsHead);
      if (p.models && p.models.length) {
        const ul = sEl('ul', 'gctx-prov-mlist-view');
        p.models.forEach((m) => {
          const li = document.createElement('li');
          const mid = sEl('span', 'gctx-prov-mid', m);
          mid.title = m;
          li.appendChild(mid);
          if (oaiRef(p.id, m) === draft.bridge.engine) {
            li.appendChild(sEl('span', 'gctx-prov-badge', tr('기본 엔진')));
          }
          ul.appendChild(li);
        });
        modelsWrap.appendChild(ul);
      } else {
        modelsWrap.appendChild(sEl('div', 'gctx-prov-warn', tr('모델 없음 · 편집에서 모델을 추가하세요')));
      }
      card.appendChild(modelsWrap);

      const meta = sEl('div', 'gctx-prov-meta');
      const metaSpan = sEl('span', '');
      metaSpan.appendChild(document.createTextNode(tr('원문 ')));
      metaSpan.appendChild(sEl('b', '', oaiSrcLabel(p.src)));
      meta.appendChild(metaSpan);
      card.appendChild(meta);

      if (provDeleteId === p.id) {
        const conf = sEl('div', 'gctx-prov-confirm');
        conf.appendChild(sEl('strong', '', tr('{name}를 삭제할까요?', { name: p.name || p.id })));
        conf.appendChild(document.createTextNode(tr(' 이 공급자와 모델 {n}개가 목록에서 빠지고, 기본 엔진으로 쓰는 중이면 구글로 바뀌고 사이트별 지정도 해제됩니다.', { n: p.models ? p.models.length : 0 })));
        const cActs = sEl('div', 'gctx-prov-confirm-actions');
        const cancel = sEl('button', 'gctx-cfg-mini', tr('취소'));
        cancel.type = 'button';
        cancel.addEventListener('click', (ev) => {
          try { ev.stopPropagation(); } catch (e) {}
          provDeleteId = '';
          renderSettings();
        });
        const okDel = sEl('button', 'gctx-cfg-mini gctx-prov-danger-solid', tr('삭제'));
        okDel.type = 'button';
        okDel.addEventListener('click', (ev) => {
          try { ev.stopPropagation(); } catch (e) {}
          draft.bridge.oaiProviders = provs.filter((x) => x.id !== p.id);
          provDeleteId = '';
          pruneDraftEngines();
          renderSettings();
          settingsStatus(tr('{name} 삭제됨 · 저장을 눌러 적용', { name: p.name || p.id }));
        });
        cActs.appendChild(cancel);
        cActs.appendChild(okDel);
        conf.appendChild(cActs);
        card.appendChild(conf);
      }
      list.appendChild(card);
    });
    sec.appendChild(list);
  }

  function renderSettings() {
    try {
      const body = document.querySelector('#' + SETTINGS_ID + ' .gctx-cfg-body');
      if (!body || !draft) return;
      pruneDraftEngines();
      // 패널 크롬(제목ㆍ하단 버튼)도 표시 언어를 따라간다 — 미리보기 중에도 즉시 바뀌게 갱신한다.
      try {
        const ov = document.getElementById(SETTINGS_ID);
        if (ov) {
          const tt = ov.querySelector('.gctx-cfg-title');
          if (tt && tt.firstChild) tt.firstChild.nodeValue = tr('컨텍스트 메뉴 설정');
          const fbtns = ov.querySelectorAll('.gctx-cfg-ft .gctx-cfg-btn');
          if (fbtns[0]) fbtns[0].textContent = tr('기본값');
          if (fbtns[1]) fbtns[1].textContent = tr('저장');
          if (fbtns[2]) fbtns[2].textContent = tr('닫기');
        }
      } catch (e) {}
      while (body.firstChild) body.removeChild(body.firstChild);

      // 0) 표시 언어 — UI 문구 언어(목적 언어와 별개). 바꾸면 패널을 즉시 다시 그려 미리 본다.
      const s0 = sSection(body, tr('표시 언어'));
      sSelect(sRow(s0, tr('표시 언어'),
        tr('메뉴와 설정 화면에 표시할 언어입니다. 번역 결과 언어는 `번역 언어`에서 따로 고릅니다.')),
        [['ko', tr('한국어 (기본)')], ['en', 'English'], ['ja', '日本語']],
        cfgUiLang(draft.bridge.uiLang), (v) => {
          draft.bridge.uiLang = cfgUiLang(v);
          renderSettings();
          settingsStatus(tr('표시 언어를 저장하면 적용됩니다'));
        });

      // 1) 메뉴 항목
      const s1 = sSection(body, tr('메뉴 항목'));
      const itemRows = [
        ['translate', tr('{lang}로 번역', { lang: targetLangName(targetLang()) }), tr('끄면 메뉴에서 번역 항목을 숨깁니다. 번역된 동안에는 원문 복원이 대신 표시됩니다.')],
        ['translateSide', tr('같이 보기 번역'), tr('원문 툴팁과 함께 번역합니다.')],
        ['mobile', tr('모바일 창으로 보기'), tr('인페이지 레이어 + 새 창.')],
        ['dark', tr('어둡게 보기'), tr('사이트별로 상태를 기억합니다.')],
        ['reader', tr('읽기 모드로 보기'), tr('본문만 추려 전체 화면으로 보여 줍니다.')],
        ['smartZoom', tr('이 열 확대'), tr('우클릭한 열을 창 폭에 맞춰 확대합니다. page-zoom 스크립트가 없으면 실행 시 안내합니다.')],
      ];
      itemRows.forEach((row) => {
        const ctl = sRow(s1, row[1], row[2]);
        sCheck(ctl, draft.items[row[0]], (v) => { draft.items[row[0]] = v; });
      });

      // 2) 단축키 — 동작별 ON/OFF + 키 캡처
      const sK = sSection(body, tr('단축키'));
      sCheck(sRow(sK, tr('단축키 사용'),
        tr('입력창에 커서가 있을 때는 동작하지 않습니다. 사이트가 먼저 가로챈 키는 동작하지 않을 수 있습니다.')),
        draft.keys.enable, (v) => { draft.keys.enable = v; });
      KEY_ACTIONS.forEach((a) => {
        const slot = draft.keys.map[a.id];
        let hint = typeof a.hint === 'function' ? a.hint() : (a.hint || '');
        if (KEY_RESERVED[slot.bind]) {
          hint += (hint ? ' · ' : '') + tr('{name}에도 쓰이는 키입니다.', { name: tr(KEY_RESERVED[slot.bind]) });
        }
        const ctlK = sRow(sK, typeof a.label === 'function' ? a.label() : a.label, hint);
        sCheck(ctlK, slot.on, (v) => { slot.on = v; });
        const btnK = sEl('button', 'gctx-cfg-key' +
          (keyCapture === a.id ? ' gctx-cfg-key-cap' : '') +
          (KEY_RESERVED[slot.bind] ? ' gctx-cfg-key-warn' : ''),
          keyCapture === a.id ? tr('누르세요…') : keyLabel(slot.bind));
        btnK.type = 'button';
        btnK.title = tr('클릭한 뒤 새 키를 누르세요');
        btnK.addEventListener('click', (ev) => {
          try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
          keyCapture = a.id;
          renderSettings();
          settingsStatus(tr('새 단축키를 누르세요 · Esc 취소'));
        });
        ctlK.appendChild(btnK);
      });
      const kFoot = sEl('div', 'gctx-cfg-minirow');
      const kReset = sEl('button', 'gctx-cfg-mini', tr('단축키 기본값'));
      kReset.type = 'button';
      kReset.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); } catch (e) {}
        draft.keys = cfgDefaults().keys;
        keyCapture = null;
        renderSettings();
        settingsStatus(tr('단축키를 기본값으로 되돌림 · 저장을 눌러 적용'));
      });
      kFoot.appendChild(kReset);
      kFoot.appendChild(sEl('span', 'gctx-cfg-hint',
        tr('수정키(⌃⌥⇧⌘) 하나 이상이 필요합니다. Esc·Tab은 쓸 수 없습니다.')));
      sK.appendChild(kFoot);

      // 3) 진입 아이콘
      const s2 = sSection(body, tr('진입 아이콘'));
      sCheck(sRow(s2, tr('우클릭 시 ••• 아이콘 표시'),
        tr('끄면 ⌥(Option)+우클릭으로만 메뉴를 엽니다. (우클릭 즉시 메뉴는 네이티브 메뉴에 가려짐)')),
        draft.icon.show, (v) => { draft.icon.show = v; });
      sSelect(sRow(s2, tr('아이콘 위치'), tr('오른쪽은 네이티브 메뉴와 겹칠 수 있습니다.')),
        [['left', tr('커서 왼쪽 (기본)')], ['right', tr('커서 오른쪽')]],
        draft.icon.side, (v) => { draft.icon.side = v; });
      sSelect(sRow(s2, tr('자동 숨김'), tr('아이콘·메뉴가 열린 뒤 사라지는 시간')),
        [['3', tr('3초')], ['6', tr('6초 (기본)')], ['10', tr('10초')], ['0', tr('안 숨김')]],
        String(draft.icon.hideSec), (v) => { draft.icon.hideSec = cfgNum(v, 6, 0, 60); });

      // 4) 읽기 모드
      const s3 = sSection(body, tr('읽기 모드'));
      const ctl3 = sRow(s3, tr('본문 폭'), tr('480~1200px · 읽기 모드 본문에만 적용'));
      const num = document.createElement('input');
      num.type = 'number';
      num.min = '480';
      num.max = '1200';
      num.step = '20';
      num.value = String(draft.narrowPx);
      num.addEventListener('change', () => {
        draft.narrowPx = cfgNum(num.value, CFG_DEFAULT.narrowPx, 480, 1200);
        num.value = String(draft.narrowPx);
      });
      ctl3.appendChild(num);
      ctl3.appendChild(sEl('span', 'gctx-cfg-unit', 'px'));

      // 5) 모바일 창
      const s4 = sSection(body, tr('모바일 창'));
      sSelect(sRow(s4, tr('기본 프리셋'), tr('모바일 레이어를 열 때 적용되는 크기')),
        MV_PRESETS.map((p) => [p.id, tr(p.label)]),
        draft.mobile.preset, (v) => { draft.mobile.preset = v; });
      const cu = draft.mobile.custom;
      const ctl4 = sRow(s4, tr('사용자 설정 크기'),
        cu ? tr('저장됨: {w} × {h} · 레이어 우하단 드래그로 갱신', { w: cu.w, h: cu.h })
           : tr('없음 · 레이어 우하단을 드래그하면 자동 저장됩니다.'));
      const clr = sEl('button', 'gctx-cfg-mini', tr('지우기'));
      clr.type = 'button';
      clr.disabled = !cu;
      clr.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); } catch (e) {}
        draft.mobile.custom = null;
        if (draft.mobile.preset === 'custom') draft.mobile.preset = CFG_DEFAULT.mobile.preset;
        renderSettings();
      });
      ctl4.appendChild(clr);

      // 6) 사이트 자동 번역 — 등록한 사이트에 들어가면 1회 자동 번역
      const sAuto = sSection(body, tr('사이트 자동 번역'));
      sAuto.appendChild(sEl('p', 'gctx-cfg-sec-desc',
        tr('목록에 있는 사이트에 들어가면 {lang}로 자동 번역합니다. 하위 도메인 포함(reddit.com → old.reddit.com). 사이트마다 엔진을 따로 고를 수 있고, 지정하지 않으면 기본 번역 엔진(전역)을 씁니다. 저장 후 새로고침부터 적용됩니다.', { lang: targetLangName(draft.bridge.targetLang) })));
      if (!Array.isArray(draft.autoSites)) draft.autoSites = [];
      if (!draft.autoSiteEngines || typeof draft.autoSiteEngines !== 'object') draft.autoSiteEngines = {};
      const addSiteHost = (raw) => {
        const host = cfgSiteHost(raw);
        if (!host) { settingsStatus(tr('사이트 주소를 확인하세요 · 예: reddit.com')); return; }
        if (draft.autoSites.indexOf(host) >= 0) { settingsStatus(tr('{host} 은(는) 이미 목록에 있습니다', { host: host })); return; }
        if (draft.autoSites.length >= 50) { settingsStatus(tr('사이트는 최대 50개까지 넣을 수 있습니다')); return; }
        draft.autoSites.push(host);
        renderSettings();
        settingsStatus(tr('{host} 추가됨 · 저장을 눌러 적용', { host: host }));
      };
      const autoAddRow = sEl('div', 'gctx-cfg-minirow');
      const autoIn = document.createElement('input');
      autoIn.type = 'text';
      autoIn.spellcheck = false;
      autoIn.autocapitalize = 'off';
      autoIn.placeholder = 'reddit.com';
      autoIn.setAttribute('aria-label', tr('자동 번역할 사이트 주소'));
      autoIn.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Enter' || ev.isComposing || ev.keyCode === 229) return;
        ev.preventDefault();
        addSiteHost(autoIn.value);
      });
      const autoAddBtn = sEl('button', 'gctx-cfg-mini', tr('추가'));
      autoAddBtn.type = 'button';
      autoAddBtn.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); } catch (e) {}
        addSiteHost(autoIn.value);
      });
      const autoCurBtn = sEl('button', 'gctx-cfg-mini', tr('현재 사이트 추가'));
      autoCurBtn.type = 'button';
      const autoCurHost = cfgSiteHost(location.hostname);
      if (autoCurHost) autoCurBtn.title = tr('현재 사이트: {host}', { host: autoCurHost });
      else autoCurBtn.disabled = true;
      autoCurBtn.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); } catch (e) {}
        addSiteHost(location.hostname);
      });
      autoAddRow.appendChild(autoIn);
      autoAddRow.appendChild(autoAddBtn);
      autoAddRow.appendChild(autoCurBtn);
      sAuto.appendChild(autoAddRow);
      if (!draft.autoSites.length) {
        sAuto.appendChild(sEl('div', 'gctx-cfg-hint', tr('등록된 사이트가 없습니다.')));
      } else {
        draft.autoSites.forEach((site) => {
          const row = sEl('div', 'gctx-cfg-row gctx-site-row');
          const head = sEl('div', 'gctx-site-head');
          head.appendChild(sEl('div', 'gctx-cfg-lab', site));
          const del = sEl('button', 'gctx-cfg-mini', tr('삭제'));
          del.type = 'button';
          del.addEventListener('click', (ev) => {
            try { ev.stopPropagation(); } catch (e) {}
            draft.autoSites = draft.autoSites.filter((x) => x !== site);
            delete draft.autoSiteEngines[site];
            renderSettings();
            settingsStatus(tr('{site} 삭제됨 · 저장을 눌러 적용', { site: site }));
          });
          head.appendChild(del);
          row.appendChild(head);
          const selEng = buildEngineSelect(row, draft.bridge.oaiProviders, draft.autoSiteEngines[site] || '', true, (v) => {
            if (v && engineRefValid(v, draft.bridge.oaiProviders)) draft.autoSiteEngines[site] = v;
            else delete draft.autoSiteEngines[site];
            settingsStatus(tr('{site} 엔진 저장 대기 · 저장을 눌러 적용', { site: site }));
          });
          selEng.setAttribute('aria-label', tr('{site} 번역 엔진', { site: site }));
          sAuto.appendChild(row);
        });
      }

      // 6.5) 번역 언어 — 목적 언어 선택(기본 한국어). 원문 언어는 엔진·프롬프트가 자동 감지한다.
      const sLang = sSection(body, tr('번역 언어'));
      const tgtNow = cfgTargetLang(draft.bridge.targetLang);
      const langOpts = TARGET_LANGS.map((l) => [
        l.code, l.code === 'ko' ? tr('{name} (기본)', { name: targetLangName(l.code) }) : l.native + ' (' + targetLangName(l.code) + ')'
      ]);
      const langSel = sSelect(sRow(sLang, tr('번역 대상 언어'),
        tr('원문 언어는 자동으로 감지합니다. 기본값은 한국어이며, 저장하면 메뉴 라벨과 번역 결과에 바로 적용됩니다.')),
        langOpts, tgtNow, (v) => {
          draft.bridge.targetLang = cfgTargetLang(v);
          renderSettings();
          settingsStatus(tr('번역 대상 언어를 저장하면 적용됩니다'));
        });
      langSel.setAttribute('aria-label', tr('번역 대상 언어'));

      // 7) 번역 엔진 — 내장 엔진 + 공급자-모델 조합을 하나의 select 로 고른다.
      const s5 = sSection(body, tr('번역 엔진'));
      const engProvs = Array.isArray(draft.bridge.oaiProviders) ? draft.bridge.oaiProviders : [];
      const engBlock = sEl('div', 'gctx-prov-engine');
      const engLab = sEl('div', 'gctx-prov-engine-lab');
      engLab.appendChild(document.createTextNode(tr('기본 번역 엔진')));
      const engHint = sEl('span', 'gctx-prov-engine-hint');
      engHint.appendChild(document.createTextNode(
        tr('내장 엔진과 추가한 공급자의 모델 중에서 하나를 고릅니다. 공급자별 모델은 ')));
      engHint.appendChild(sEl('b', '', tr('공급자 이름 - 모델')));
      engHint.appendChild(document.createTextNode(tr(' 형식의 선택 항목으로 각각 나옵니다.')));
      engLab.appendChild(engHint);
      engBlock.appendChild(engLab);
      const engCtls = sEl('div', 'gctx-prov-engine-ctls');
      const engSel = buildEngineSelect(engCtls, engProvs, draft.bridge.engine, false, (v) => {
        draft.bridge.engine = cfgEngine(v, draft.bridge.oaiProviders);
        renderSettings();
        settingsStatus(tr('엔진을 저장하면 적용됩니다'));
      });
      engSel.setAttribute('aria-label', tr('기본 번역 엔진'));
      engBlock.appendChild(engCtls);
      const engNow = draft.bridge.engine;
      const engDesc = sEl('p', 'gctx-prov-engine-desc');
      if (isBuiltinEngineId(engNow)) {
        engDesc.textContent = tr(ENGINE_HELP[engNow] || '');
      } else {
        const resNow = oaiResolveRef(engNow, engProvs);
        if (resNow) {
          engDesc.textContent = tr('{name} - {model} 모델로 번역합니다. 문단이 이 공급자 서버({url})로 전송됩니다. 주소·API 키·모델은 아래 OpenAI 호환 공급자 섹션에서 편집합니다.', {
            name: oaiProviderName(resNow.provider), model: resNow.model, url: oaiBase(resNow.provider)
          });
        }
      }
      if (engDesc.textContent) engBlock.appendChild(engDesc);
      s5.appendChild(engBlock);
      sLang.appendChild(sEl('p', 'gctx-cfg-sec-desc', tgtNow === 'ko'
        ? tr('한국어 모드 — 기존 조사 교정ㆍ상대 시간 표기ㆍ이미 한국어인 문단 건너뛰기가 적용됩니다.')
        : tr('{lang} 모드 — 한국어 전용 후처리(조사 교정ㆍ한국어 문단 건너뛰기)는 꺼집니다. 이미 {lang}인 문단은 원문을 유지합니다.', { lang: targetLangName(tgtNow) })));
      if (!engineSupportsTarget(engNow, tgtNow)) {
        const onlyKo = engNow === 'apple' || engNow === 'zenchat';
        const engNameNow = engineRefLabel(engNow, engProvs) || engNow;
        const reason = onlyKo ? tr('한국어만') : tr('{lang} 미지원', { lang: targetLangName(tgtNow) });
        s5.appendChild(sEl('div', 'gctx-prov-warn',
          tr('선택한 목적 언어 미지원 · {reason} — 현재 엔진({engine})은(는) {lang} 번역을 지원하지 않습니다. GoogleㆍEdgeㆍPapagoㆍOpenAI 호환 공급자 중 하나를 고르세요.', {
            reason: reason, engine: engNameNow, lang: targetLangName(tgtNow)
          })));
      }

      if (draft.bridge.engine === 'apple') {
        const ctlA = sRow(s5, tr('Apple 번역 주소'),
          tr('ZenChat Bridge 안의 Apple 번역(8794)입니다. 맥 안에서 번역하고 본문이 밖으로 나가지 않습니다. 꺼져 있으면 젠챗(8793)으로 조용히 넘어갑니다. 루프백(http)만 허용.'));
        const aurl = sEl('input');
        aurl.type = 'text';
        aurl.spellcheck = false;
        aurl.autocapitalize = 'off';
        aurl.value = draft.bridge.appleUrl;
        aurl.addEventListener('change', () => {
          draft.bridge.appleUrl = cfgBridgeUrl(aurl.value, APPLE_DEFAULT);
          aurl.value = draft.bridge.appleUrl;
          settingsStatus(tr('번역 엔진 주소를 저장하면 적용됩니다'));
        });
        ctlA.appendChild(aurl);

        const ctlA2 = sRow(s5, tr('연결 확인'), tr('Apple 번역 서버와 언어팩 상태를 확인합니다.'));
        const aOut = sEl('span', 'gctx-cfg-unit', '');
        const aPing = sEl('button', 'gctx-cfg-mini', tr('확인'));
        aPing.type = 'button';
        aPing.addEventListener('click', (ev) => {
          try { ev.stopPropagation(); } catch (e) {}
          aPing.disabled = true;
          aOut.textContent = tr('확인 중…');
          bridgeRequest('GET', '/health', null, 4000, cfgBridgeUrl(draft.bridge.appleUrl, APPLE_DEFAULT)).then((res) => {
            const j = res.json || {};
            const st = j.pair && j.pair.status;
            if (res.status !== 200 || j.engine !== 'apple') { aOut.textContent = tr('Apple 번역이 꺼져 있습니다'); }
            else if (st === 'needsDownload') { aOut.textContent = tr('언어팩 필요 · ZenChat Bridge 설정에서 내려받기'); }
            else if (!j.ok) { aOut.textContent = tr('준비 중 · 잠시 뒤 다시 확인'); }
            else if (st === 'installed') { aOut.textContent = tr('준비됨 · 기기 내 번역'); }
            else { aOut.textContent = tr('응답 이상'); }
            aPing.disabled = false;
          }, (err) => {
            aOut.textContent = tr('Apple 번역이 꺼져 있습니다');
            log('apple health FAILED:', err && err.message || err);
            aPing.disabled = false;
          });
        });
        ctlA2.appendChild(aPing);
        ctlA2.appendChild(aOut);

        sRow(s5, tr('속도'),
          tr('문단당 약 1.4초입니다(40문단 55초). 짧은 글·문단 번역에 알맞고, 긴 글은 젠챗이 빠릅니다. 서버는 한 번에 한 요청만 처리합니다.'));
      } else if (draft.bridge.engine === 'zenchat') {
        const ctl5 = sRow(s5, tr('ZenChat Bridge 주소'),
          tr('맥 앱이 켜져 있어야 합니다. 휴대폰이 같은 와이파이에 있고 Zen이 켜져 있어야 번역됩니다. 루프백(http)만 허용.'));
        const url = sEl('input');
        url.type = 'text';
        url.spellcheck = false;
        url.autocapitalize = 'off';
        url.value = draft.bridge.url;
        url.addEventListener('change', () => {
          draft.bridge.url = cfgBridgeUrl(url.value);
          url.value = draft.bridge.url;
          settingsStatus(tr('번역 엔진 주소를 저장하면 적용됩니다'));
        });
        ctl5.appendChild(url);

        const ctl5b = sRow(s5, tr('연결 확인'), tr('맥 앱과 휴대폰의 연결 상태를 확인합니다.'));
        const pingOut = sEl('span', 'gctx-cfg-unit', '');
        const ping = sEl('button', 'gctx-cfg-mini', tr('확인'));
        ping.type = 'button';
        ping.addEventListener('click', (ev) => {
          try { ev.stopPropagation(); } catch (e) {}
          ping.disabled = true;
          pingOut.textContent = tr('확인 중…');
          bridgeRequest('GET', '/health', null, 4000).then((res) => {
            const ok = res.status === 200 && res.json && res.json.ok;
            const phone = !!(res.json && res.json.phone);
            pingOut.textContent = ok ? (phone ? tr('연결됨') : tr('맥만 켜짐 · 폰 연결 없음')) : tr('응답 이상');
            ping.disabled = false;
          }, (err) => {
            pingOut.textContent = tr('맥 앱에 연결할 수 없습니다');
            log('bridge health FAILED:', err && err.message || err);
            ping.disabled = false;
          });
        });
        ctl5b.appendChild(ping);
        ctl5b.appendChild(pingOut);
      }

      // 8) OpenAI 호환 공급자 — 전용 전체 폭 섹션
      if (!Array.isArray(draft.bridge.oaiProviders)) draft.bridge.oaiProviders = [];
      const sProv = sEl('div', 'gctx-cfg-sec');
      body.appendChild(sProv);
      renderProviderSection(sProv);

      // 9) 품질 보조 — 용어집 · 원문 대조 · 캐시
      const sQ = sSection(body, tr('품질 보조'));
      const gCtl = sRow(sQ, tr('용어집'),
        tr('한 줄에 "원문=번역". 값이 비면 원문 유지(번역 금지). 제품명·전문용어가 문단마다 달라지는 것을 막습니다.'));
      try { gCtl.parentElement.classList.add('gctx-cfg-wide'); } catch (e) {}
      const gta = document.createElement('textarea');
      gta.spellcheck = false;
      gta.autocapitalize = 'off';
      gta.placeholder = tr('Beam=Beam\nLuna=루나\nrate limit=속도 제한');
      gta.value = draft.bridge.glossary || '';
      gta.addEventListener('change', () => {
        draft.bridge.glossary = cfgGlossary(gta.value);
        gta.value = draft.bridge.glossary;
        settingsStatus(tr('용어집을 저장하면 다음 번역부터 적용됩니다'));
      });
      gCtl.appendChild(gta);
      const gBtnRow = sEl('div', 'gctx-cfg-minirow');
      const gBtn = sEl('button', 'gctx-cfg-mini', tr('기술 용어 넣기'));
      gBtn.type = 'button';
      gBtn.addEventListener('click', () => {
        const res = trGlossaryMerge(gta.value, TR_GLOSSARY_PRESET);
        gta.value = cfgGlossary(res.text);
        draft.bridge.glossary = gta.value;
        settingsStatus(res.added
          ? tr('기술 용어 {n}개를 넣었습니다 · 저장하면 다음 번역부터 적용됩니다', { n: res.added })
          : tr('기술 용어가 이미 모두 들어 있습니다'));
      });
      gBtnRow.appendChild(gBtn);
      // 사이트 라벨 — 도메인 한정(`reddit.com|Top=인기`). 전역에 넣으면 다른 사이트에서 깨진다.
      const sBtn = sEl('button', 'gctx-cfg-mini', tr('사이트 라벨 넣기'));
      sBtn.type = 'button';
      sBtn.addEventListener('click', () => {
        const res = trGlossaryMerge(gta.value, TR_SITE_PRESET);
        gta.value = cfgGlossary(res.text);
        draft.bridge.glossary = gta.value;
        settingsStatus(res.added
          ? tr('사이트 라벨 {n}개를 넣었습니다 · 해당 사이트에서만 적용됩니다', { n: res.added })
          : tr('사이트 라벨이 이미 모두 들어 있습니다'));
      });
      gBtnRow.appendChild(sBtn);
      gBtnRow.appendChild(sEl('span', 'gctx-cfg-hint',
        tr('Beam·Playwright·Cloudflare 같은 이름이 음차되거나 번역되는 것을 막습니다. `도메인|원문=번역` 은 그 사이트에서만 적용됩니다. 필요 없는 줄은 지우세요.')));
      gCtl.appendChild(gBtnRow);

      sCheck(sRow(sQ, tr('원문 대조 표시'),
        tr('부정어나 숫자가 빠진 문단에 점선 밑줄을 긋습니다. 텍스트는 고치지 않습니다.')),
        draft.bridge.check, (v) => { draft.bridge.check = v; });
      sCheck(sRow(sQ, tr('번역 캐시'),
        tr('같은 문단은 다시 보내지 않습니다. 원문 복원 뒤 재번역이 즉시 끝나고 요청 제한도 줄어듭니다.')),
        draft.bridge.cache, (v) => { draft.bridge.cache = v; });
    } catch (e) {}
  }

  // 모바일 레이어가 열려 있으면 저장된 값으로 맞춘다
  function syncMobilePanel() {
    try {
      const ov = document.getElementById(MV_ID);
      if (!ov) return;
      const sel = ov.querySelector('.gctx-msel');
      if (sel) sel.value = cfg.mobile.preset;
      const p = MV_PRESETS.filter((x) => x.id === cfg.mobile.preset)[0];
      if (p && p.w) { mvW = p.w; mvH = p.h; mvLandscape = false; }
      else if (cfg.mobile.custom) { mvW = cfg.mobile.custom.w; mvH = cfg.mobile.custom.h; }
      const rot = ov.querySelector('.gctx-mrot');
      if (rot && !mvLandscape) rot.textContent = tr('가로 ⟳');
      mvApply();
    } catch (e) {}
  }

  function saveSettings() {
    if (!draft) return;
    cfg = cfgMerge(draft);
    mvCustom = cfg.mobile.custom;
    if (readerOpen) {
      const art = document.querySelector('#' + READER_ID + ' .gctx-rd-art');
      if (art) art.style.maxWidth = cfg.narrowPx + 'px';
    }
    syncMobilePanel();
    closeSettings();
    // 열린 상태바가 있으면 새 표시 언어로 즉시 다시 그린다.
    try {
      const sb = document.getElementById(STATUS_ID);
      if (sb && sb.classList.contains('gctx-open')) { if (busy) statusProgressTextOnly(); else statusDone(); }
    } catch (e) {}
    cfgSave((mode) => {
      log('settings save mode=' + mode);
      if (mode === 'gm') toast(tr('설정 저장됨'));
      else if (mode === 'local') toast(tr('전역 저장 실패 · 이 사이트에만 적용'), 3500);
      else toast(tr('설정 저장 실패'), 3500);
    });
  }

  // ---- 사이트 자동 번역 (v0.1.48) ----
  // 등록한 호스트에 들어오면 1회 자동으로 번역한다. SPA 처럼 본문이 늦게 붙는 사이트는
  // 내용이 생길 때까지 몇 차례 기다렸다가 시작하고, 그 뒤 추가분은 기존 observer가 이어받는다.
  function autoTryTranslate() {
    if (!autoSiteMatch(location.hostname) || on || busy) return;
    translateMode(false, true);
  }

  function scheduleAutoTranslate() {
    try {
      if (!autoSiteMatch(location.hostname)) return;
      autoTries = 0;
      clearTimeout(autoTimer);
      autoTimer = setTimeout(autoTryTranslate, 600);
      log('auto site match: ' + location.hostname);
    } catch (e) { log('auto translate ERROR:', e && e.message || e); }
  }

  function translateMode(side, auto) {
    if (busy) return;
    if (on) {
      if (auto) return;
      restore(); toast(tr('원문 복원됨')); log('restore'); return;
    }
    // 선택한 목적 언어를 현재 엔진이 지원하지 않으면 문단을 수집하기 전에 안내한다.
    if (!engineSupportsTarget(engineId())) {
      const msg = engineTargetUnsupportedMsg(engineId());
      log('unsupported target: ' + msg);
      if (!auto) toast(msg, 5000);
      return;
    }
    sideView = side;
    const nodes = collect();
    if (!nodes.length) {
      if (auto) {
        // 본문이 아직 렌더되지 않은 SPA — 최대 15초가량 기다렸다가 조용히 포기한다.
        if (autoTries++ < 30) autoTimer = setTimeout(autoTryTranslate, 500);
        return;
      }
      log('nodes=0');
      toast(tr('번역할 내용 없음'));
      return;
    }
    log('nodes=' + nodes.length + (auto ? ' (auto)' : ''));
    skipped = 0;
    autoFails = 0;
    try { clearTimeout(autoTimer); autoTimer = 0; } catch (e) {}
    busy = true;
    cancelled = false;
    on = true; // 중간 추가분도 observer가 이어받게 선행 설정
    statusProgress(0, 0);
    translateNodes(nodes, auto ? 'auto' : 'manual').then(() => {
      if (cancelled) return;
      busy = false;
      startObserver();
      statusDone();
      // 상태바가 "번역됨 · 원문 보기"를 이미 보여 준다 — 같은 자리에 토스트를 또 띄우지 않는다.
      log('done, nodes=' + orig.size + ' skipped=' + skipped);
    }, (err) => {
      if (cancelled) return;
      const msg = err && err.message || String(err);
      log('FAILED:', msg);
      busy = false;
      if (orig.size > 0) {
        // 일부는 번역됐다 — 이미 바뀐 문단은 유지하고 원문 복원은 하단 바에서.
        startObserver();
        statusDone();
        toast(tr('{msg} · 일부만 번역됨', { msg: msg }), 4500);
      } else {
        on = false;
        statusHide();
        // 지금 엔진이 실패하면 다른 엔진으로 바꿀 수 있다는 것을 그 자리에서 알려 준다.
        const id = engineId();
        const hint = oaiIsRef(id) ? tr(' · 설정에서 공급자 주소·API 키·모델을 확인하세요')
          : id === 'zenchat' ? tr(' · 설정에서 구글·엣지로 바꿀 수 있습니다')
          : id === 'google' ? tr(' · 설정에서 엣지로 바꿀 수 있습니다')
          : id === 'apple' ? tr(' · 설정에서 젠챗·구글로 바꿀 수 있습니다')
          : tr(' · 설정에서 구글로 바꿀 수 있습니다');
        toast(msg + hint, 5000);
      }
    });
  }

  // ---- 로드 중 안내 (v0.1.47) ----
  // document-start 부트에서 400ms 넘게 로드 중이면 배지를 띄우고, 로드 중 단축키를 누르면
  // 토스트로 알린다. init() 이 실행되면 배지를 페이드아웃하고 로드 중 리스너를 해제한다.
  let loadDone = false;
  let loadTimer = 0;

  function showLoadBadge() {
    try {
      if (loadDone || globalThis.__gctxInit || document.readyState !== 'loading') return;
      ensureStyle();
      let b = document.getElementById(LOAD_ID);
      if (!b) {
        const host = document.body || document.documentElement;
        if (!host) return;
        b = document.createElement('div');
        b.id = LOAD_ID;
        b.setAttribute(UI_ATTR, '1');
        b.setAttribute('role', 'status');
        b.setAttribute('aria-live', 'polite');
        b.textContent = tr('페이지 로드 중 · 단축키 준비 중');
        host.appendChild(b);
      }
      b.classList.add('gctx-open');
    } catch (e) {}
  }

  function loadingDone() {
    if (loadDone) return;
    loadDone = true;
    clearTimeout(loadTimer);
    try { document.removeEventListener('keydown', loadingKeyHint, true); } catch (e) {}
    // 로드가 끝나면 "로드 중" 안내 토스트는 더 이상 맞지 않으므로 바로 거둔다.
    try {
      const t = document.getElementById(TOAST_ID);
      if (t && t.classList.contains('gctx-open') && (t.textContent === LOAD_HINT || t.textContent === tr(LOAD_HINT))) hideToast();
    } catch (e) {}
    const b = document.getElementById(LOAD_ID);
    if (!b) return;
    b.classList.remove('gctx-open');
    setTimeout(() => { try { if (b.parentNode) b.parentNode.removeChild(b); } catch (e) {} }, 320);
  }

  function loadingKeyHint(ev) {
    try {
      if (loadDone) return;
      if (ev.repeat || ev.isComposing || ev.keyCode === 229) return;
      if (ev.defaultPrevented) return;
      const code = ev.code || '';
      if (!code) return;
      const mods = keyModSet(ev);
      if (!mods.Control && !mods.Alt && !mods.Meta) return;
      const maps = cfg && cfg.keys && cfg.keys.enable && cfg.keys.map;
      if (!maps) return;
      const bind = KEY_MODS.filter((m) => mods[m]).concat([code]).join('+');
      let act = null;
      for (let i = 0; i < KEY_ACTIONS.length; i++) {
        const a = KEY_ACTIONS[i];
        const slot = maps[a.id];
        if (slot && slot.on && slot.bind === bind) { act = a; break; }
      }
      if (!act) return;
      if (isTypingTarget(ev.target)) return;
      // 로드 후 실제로 동작할 조합만 안내한다(꺼 둔 항목·page-zoom 없음 등은 기존 경로가 안내).
      const it = shortcutItem(act.item);
      if (!it || (it.enabled && !it.enabled()) || !shortcutAllowed(act)) return;
      ev.preventDefault();
      ev.stopPropagation();
      ensureStyle();
      toast(tr(LOAD_HINT), 1800);
    } catch (e) {}
  }

  function init() {
    if (globalThis.__gctxInit) return;
    globalThis.__gctxInit = true;
    loadingDone();
    log('init popup=' + mvIsPopup());
    ensureStyle();
    // 모바일 새창이면 상단 툴바 주입 (컨텍스트 메뉴도 그대로 동작)
    if (mvIsPopup()) { try { mvPopupInit(); } catch (e) {} }
    // 네이티브 우클릭 메뉴는 막지 않음. 우리 메뉴만 위에 겹쳐 표시.
    document.addEventListener('contextmenu', (ev) => {
      try {
        if (inUI(ev.target)) { hideAll(); return; }
        // 아이콘 OFF = ⌥(Option)+우클릭으로만 진입 (즉시 메뉴는 네이티브 메뉴에 가림)
        if (!cfg.icon.show && !ev.altKey) return;
        showIcon(ev.clientX, ev.clientY);
      } catch (e) {}
    }, true);
    document.addEventListener('mousedown', (ev) => {
      try {
        if (inUI(ev.target)) return;
        if (ev.button === 0) hideAll();
      } catch (e) {}
    }, true);
    // 키보드 확대는 "커서가 있는 열"을 기준으로 한다 — 우클릭 없이도 좌표를 최신으로 유지.
    document.addEventListener('mousemove', (ev) => {
      try {
        if (inUI(ev.target)) return;
        lastX = ev.clientX;
        lastY = ev.clientY;
      } catch (e) {}
    }, { capture: true, passive: true });
    window.addEventListener('scroll', hideAll, true);
    window.addEventListener('resize', hideAll, true);
    document.addEventListener('keydown', (ev) => {
      try {
        // 설정 패널의 키 캡처 — 이때는 페이지 단축키·브라우저 기본 동작 모두 막는다.
        if (keyCapture && draft) {
          ev.preventDefault();
          ev.stopPropagation();
          if (ev.repeat) return;
          const actId = keyCapture;
          if (ev.key === 'Escape') {
            keyCapture = null;
            renderSettings();
            settingsStatus(tr('단축키 변경 취소'));
            return;
          }
          const bind = keyBindFromEvent(ev);
          if (!bind) return; // 수정키만 눌림 · 계속 기다린다
          keyCapture = null;
          let dup = null;
          KEY_ACTIONS.forEach((a) => {
            if (a.id !== actId && draft.keys.map[a.id].bind === bind) dup = a;
          });
          if (dup) {
            renderSettings();
            settingsStatus(tr('이미 "{name}"에 쓰는 키입니다 · 다른 키를 고르세요', { name: typeof dup.label === 'function' ? dup.label() : dup.label }));
            return;
          }
          draft.keys.map[actId].bind = bind;
          draft.keys.map[actId].on = true;
          renderSettings();
          settingsStatus(KEY_RESERVED[bind]
            ? tr('저장했습니다 · {name}에도 함께 쓰입니다(같이 동작할 수 있음)', { name: tr(KEY_RESERVED[bind]) })
            : tr('단축키를 바꿨습니다 · 저장을 눌러 적용'));
          return;
        }
        if (ev.key === 'Escape') {
          const set = document.getElementById(SETTINGS_ID);
          const ov = document.getElementById(MV_ID);
          if (provEditor) closeProviderEditor();
          else if (readerOpen) closeReader();
          else if (set && set.classList.contains('gctx-open')) closeSettings();
          else if (ov && ov.classList.contains('gctx-open')) closeMobile();
          else hideAll();
          return;
        }
        onShortcut(ev);
      } catch (e) {}
    }, true);
    cacheLoad();
    // 전역 설정 로드 후 사이트별 다크·폭 기억 복원 (조용히, 토스트 없음)
    cfgLoad(() => {
      mvCustom = cfg.mobile.custom;
      try {
        if (localStorage.getItem(DARK_KEY) === '1') { darkOn = true; applyDark(); }
      } catch (e) {}
      scheduleAutoTranslate();
    });
  }

  log('loaded, readyState=' + document.readyState);
  ensureStyle();
  cfgLoad(); // 로드 중 단축키 안내가 사용자 설정 바인딩을 따르도록 미리 읽는다
  loadTimer = setTimeout(showLoadBadge, LOAD_DELAY);
  document.addEventListener('keydown', loadingKeyHint, true);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
    setTimeout(() => { try { init(); } catch (e) {} }, 3000);
  } else {
    init();
  }
})();
