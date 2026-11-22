// ==UserScript==
// @name         Global Context Menu (Safari)
// @namespace    safari-userscript-global-context-menu
// @version      0.1.34
// @description  우클릭 커스텀 메뉴 (확장형 항목 레지스트리: 페이지 번역·모바일 창으로 보기·설정)
// @author       you
// @match        *://*/*
// @run-at       document-idle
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

  const VERSION = '0.1.34';
  const MENU_ID = 'gctx-menu';
  const ICON_ID = 'gctx-icon';
  const STATUS_ID = 'gctx-status';
  const TOAST_ID = 'gctx-toast';
  const MV_ID = 'gctx-mobile';
  const MVBAR_ID = 'gctx-mvbar';
  const SETTINGS_ID = 'gctx-settings';
  const DARK_ID = 'gctx-dark-style';
  const DARK_CLS = 'gctx-dark';
  const DARK_KEY = 'gctx-dark';
  const NARROW_ID = 'gctx-narrow-style';
  const NARROW_CLS = 'gctx-narrow';
  const NARROW_KEY = 'gctx-narrow';
  const CFG_KEY = 'gctx.cfg.v1';
  const MV_WIN_RE = /^gctx-mobile(?:-(\d+)x(\d+))?(?:-.*)?$/;
  const STYLE_ID = 'gctx-style';
  const UI_ATTR = 'data-gctx-ui';
  // v0.1.33: 번역 엔진 세 가지 — **구글**(Chrome 번역과 같은 Google 번역 엔드포인트, 기본),
  // **엣지**(Edge 번역), **젠챗**(ZenChat Bridge → 휴대폰 Zen). 구글·엣지는 맥 앱·폰·키 없이
  // 동작하고 문단이 각 서비스로 전송된다. 젠챗은 페이지 본문을 맥을 거쳐 휴대폰의 Zen 무료
  // 모델로 보내고 API 키는 폰에만 있다.
  const BRIDGE_DEFAULT = 'http://127.0.0.1:8793';
  const BRIDGE_HEADER = 'X-ZenChat-Bridge';
  const EDGE_API = 'https://edge.microsoft.com/translate/translatetext?from=&to=ko&isEnterpriseClient=false';
  // Chrome 번역 페이지가 쓰는 비공식 웹 엔드포인트. 키 없음, CORS `*`, sl=auto면 문단별
  // 감지 언어를 함께 돌려준다(`[[번역, 언어], ...]`). 예고 없이 막힐 수 있다.
  const GOOGLE_API = 'https://translate.googleapis.com/translate_a/t?client=gtx&sl=auto&tl=ko';
  const ENGINE_DEFAULT = 'google';
  // 배치 상한 — 젠챗은 폰이 1,800자 배치를 업스트림 1회로 보낸다(PLAN_v0.10 §3.2).
  // 구글·엣지는 직접 호출이라 조금 크게 묶어도 된다(실측 40노드/5,850자 200 OK).
  const BATCH_LIMITS = {
    zenchat: { nodes: 24, chars: 1800 },
    google: { nodes: 40, chars: 4000 },
    edge: { nodes: 40, chars: 4000 },
  };
  const WRAP_AT = 7; // 실행 버튼 이 개수 이상이면 2열 그리드로 랩 (높이 증가 차단)
  const CURSOR_INSET = 16; // 메뉴 좌변을 커서 왼쪽으로 파고들게 (가로 이동 최소화)

  // ---- 전역 설정 (모든 사이트 공통, GM 저장 / localStorage 폴백) ----
  const CFG_DEFAULT = {
    items: { translate: true, translateSide: true, mobile: true, dark: true, narrow: true },
    icon: { show: true, side: 'left', hideSec: 6 },
    narrowPx: 720,
    mobile: { preset: 'iphone-pro', custom: null },
    // 번역 엔진: 'google'(기본, Chrome 번역 엔드포인트) | 'edge'(Edge 번역) | 'zenchat'(맥 앱 → 폰 Zen).
    // 주소는 루프백만 허용한다 — 스크립트가 임의의 서버로 본문을 보내지 않게.
    bridge: { engine: ENGINE_DEFAULT, url: BRIDGE_DEFAULT },
  };
  let cfg = cfgDefaults();
  let draft = null; // 설정 패널 편집본 (저장 전)

  let on = false;
  let busy = false;
  let cancelled = false;
  let applying = false;
  const orig = new Map();
  let observer = null;
  let hideTimer = 0;
  let scanTimer = 0;
  let lastX = 0, lastY = 0;
  let skipped = 0;
  let statusTimer = 0; // 완료 후 상태바 자동 숨김
  let statusSuppressed = false; // 설정 패널이 열려 있는 동안 상태바 숨김
  let autoFails = 0;
  let sideView = false; // 같이 보기(원문 툴팁) 모드
  const titled = new Set(); // 원문 툴팁 붙인 부모 (복원 시 title 제거용)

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
  function cfgBridgeUrl(v) {
    const s = typeof v === 'string' ? v.trim().replace(/\/+$/, '') : '';
    if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d{1,5})?$/.test(s)) return BRIDGE_DEFAULT;
    return s;
  }

  // 저장된 값이 이상하면 기본(구글)으로 되돌린다.
  function cfgEngine(v) {
    return v === 'edge' || v === 'zenchat' || v === 'google' ? v : ENGINE_DEFAULT;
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
      out.bridge.engine = cfgEngine(br.engine);
      out.bridge.url = cfgBridgeUrl(br.url);
    } catch (e) {}
    return out;
  }

  function hasGM() {
    try {
      return typeof GM !== 'undefined' && GM &&
        typeof GM.getValue === 'function' && typeof GM.setValue === 'function';
    } catch (e) { return false; }
  }

  function cfgLoad(done) {
    const finish = (raw) => {
      cfg = cfgMerge(raw);
      log('cfg loaded icon=' + cfg.icon.show + '/' + cfg.icon.side + '/' + cfg.icon.hideSec +
        ' narrow=' + cfg.narrowPx + ' mobile=' + cfg.mobile.preset);
      try { if (done) done(); } catch (e) {}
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

  // ---- 항목 레지스트리: 새 기능은 여기 한 블록 추가 ----
  // { id, label: () => string, enabled: () => bool, run: () => void }
  const ITEMS = [
    {
      id: 'page-translate',
      label: () => busy ? '번역 중…' : (on ? '원문 복원' : '한국어로 번역'),
      // 오른쪽에 지금 저장된 엔진을 흐리게 표시한다. 번역이 끝난 뒤(원문 복원)에는 숨긴다.
      meta: () => (on && !busy ? '' : '(' + engineLabel() + ')'),
      enabled: () => !busy,
      run: () => translateMode(false),
    },
    {
      id: 'page-translate-side',
      label: () => busy ? '번역 중…' : (on ? '원문 복원' : '한국어로 번역 (같이 보기)'),
      meta: () => (on && !busy ? '' : '(' + engineLabel() + ')'),
      enabled: () => !busy,
      run: () => translateMode(true),
    },
    { id: 'sep-mobile', sep: true },
    {
      id: 'mobile-view',
      label: () => '모바일 창으로 보기',
      enabled: () => !mvIsPopup(),
      run: () => openMobile(),
    },
    { id: 'sep-view', sep: true },
    {
      id: 'dark-mode',
      label: () => darkOn ? '밝게 보기' : '어둡게 보기',
      enabled: () => true,
      run: () => toggleDark(),
    },
    {
      id: 'narrow-mode',
      label: () => narrowOn ? '원래 폭으로' : '읽기 폭으로',
      enabled: () => true,
      run: () => toggleNarrow(),
    },
    { id: 'sep-settings', sep: true },
    {
      id: 'settings',
      label: () => '설정',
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
    'narrow-mode': 'narrow',
  };

  // cfg로 항목을 거르고 앞/뒤/중복 구분선을 정리
  function visibleItems() {
    const list = [];
    ITEMS.forEach((it) => {
      if (!it.sep) {
        const k = ITEM_CFG[it.id];
        // 번역된 동안에는 항목을 꺼 두었어도 "원문 복원"은 남긴다.
        // 상태바는 8초 뒤 자동으로 사라지므로, 이 항목이 없으면 되돌릴 길이 사라진다.
        const restorePath = on && (it.id === 'page-translate' || it.id === 'page-translate-side');
        if (k && !cfg.items[k] && !restorePath) return;
      }
      if (it.sep && (!list.length || list[list.length - 1].sep)) return;
      list.push(it);
    });
    while (list.length && list[list.length - 1].sep) list.pop();
    return list;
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

  // ---- 읽기 폭 (본문 줄 길이 제한 + 중앙 정렬, 사이트별 기억) ----
  // fixed 사이드바·상단바가 어긋날 수 있음 → 토글로 타협
  let narrowOn = false;

  function ensureNarrow() {
    try {
      let st = document.getElementById(NARROW_ID);
      if (!st) {
        st = document.createElement('style');
        st.id = NARROW_ID;
        st.setAttribute(UI_ATTR, '1');
        (document.head || document.documentElement).appendChild(st);
      }
      // 설정에서 폭을 바꾸면 즉시 갱신 (idempotent)
      st.textContent =
        'html.' + NARROW_CLS + ' body{max-width:' + cfg.narrowPx + 'px!important;' +
        'margin-left:auto!important;margin-right:auto!important;}';
    } catch (e) {}
  }

  function applyNarrow() {
    try {
      ensureNarrow();
      document.documentElement.classList.toggle(NARROW_CLS, narrowOn);
      try { localStorage.setItem(NARROW_KEY, narrowOn ? '1' : '0'); } catch (e) {}
    } catch (e) {}
  }

  function toggleNarrow() {
    narrowOn = !narrowOn;
    applyNarrow();
    log('narrow ' + (narrowOn ? 'on' : 'off'));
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
        '#' + TOAST_ID + '{position:fixed;left:50%;bottom:32px;transform:translateX(-50%);' +
        'z-index:2147483647;display:none;background:rgba(28,28,30,0.94);' +
        '-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);color:#fff;' +
        'border:1px solid rgba(255,255,255,0.22);border-radius:999px;padding:8px 16px;' +
        'font-size:13px;font-family:-apple-system,sans-serif;cursor:default;max-width:80vw;' +
        'box-shadow:0 16px 48px rgba(0,0,0,0.6);}' +
        '#' + TOAST_ID + '.gctx-open{display:block;}' +
        '#' + TOAST_ID + '.gctx-link{cursor:pointer;text-decoration:underline;}' +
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
        if (el.id === MENU_ID || el.id === ICON_ID || el.id === STATUS_ID || el.id === TOAST_ID || el.id === MV_ID || el.id === MVBAR_ID) return true;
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
      if (on) { restore(); statusHide(); toast('원문 복원됨'); log('restore'); }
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
      s.querySelector('.gctx-stxt').textContent = '번역 중… ' + done + '/' + total;
      const b = s.querySelector('.gctx-sbtn');
      // 페이지 번역은 요청 상한이 없다 — 멈출 수단을 항상 둔다(사용자 확정, PLAN_v0.10 §0).
      b.textContent = '중단';
      b.disabled = false;
      b.style.display = '';
      if (!statusSuppressed) s.classList.add('gctx-open');
    } catch (e) {}
  }

  function statusDone() {
    try {
      const s = ensureStatus();
      s.querySelector('.gctx-stxt').textContent = skipped > 0
        ? '번역됨 (' + skipped + '건 원문 유지)' + (sideView ? ' (같이 보기)' : '')
        : '번역됨' + (sideView ? ' (같이 보기)' : '');
      const b = s.querySelector('.gctx-sbtn');
      b.textContent = '원문 보기';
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
  // macOS 27: 메뉴 맨 위 'Siri에게 물어보기' 강제 삽입 + 행 높이 변화로 '커서 위' 오프셋이 가려짐
  // → 메뉴가 열리는 쪽(오른쪽)의 반대편, 즉 커서 왼쪽에 붙여 표시 (세로는 커서 중앙 정렬).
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
      // 아이콘 1클릭 = 메뉴 열기 (아이콘 클릭점 기준 앵커 — 우클릭 원점 아님)
      ic.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
        hideIcon();
        clearTimeout(hideTimer);
        let cx = lastX, cy = lastY;
        try {
          if (ev && typeof ev.clientX === 'number' && typeof ev.clientY === 'number') {
            cx = ev.clientX; cy = ev.clientY;
          }
        } catch (e) {}
        showMenu(cx, cy);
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

  // 클릭점 중간 앵커 (최대 이동 h/2) + 버튼 WRAP_AT개 이상이면 2열 랩
  // 네이티브 메뉴는 그대로 둠, preventDefault 없음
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
      const ly = Math.max(4, Math.min(y - h / 2, window.innerHeight - h - 8));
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

  // 페이지 단위 판정 없음 (혼합 페이지 오차단 방지). 노드 단위로만 한국어 제외.
  function collect() {
    const out = [];
    try {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => {
          try {
            if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
            const p = n.parentElement;
            if (!p) return NodeFilter.FILTER_REJECT;
            let el = p;
            while (el) {
              if (el.id === MENU_ID || el.id === ICON_ID || el.id === STATUS_ID || el.id === TOAST_ID || el.id === MV_ID || el.id === MVBAR_ID) return NodeFilter.FILTER_REJECT;
              if (el.hasAttribute && el.hasAttribute(UI_ATTR)) return NodeFilter.FILTER_REJECT;
              el = el.parentElement;
            }
            const tag = p.tagName;
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' ||
              tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT' || tag === 'OPTION') return NodeFilter.FILTER_REJECT;
            if (p.isContentEditable) return NodeFilter.FILTER_REJECT;
            const s = n.nodeValue.trim();
            if (s.length < 2 || s.length > 2000) return NodeFilter.FILTER_REJECT;
            if (!/[A-Za-z\u00C0-\u024F\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7A3]/.test(s)) return NodeFilter.FILTER_REJECT;
            if (koreanHeavy(s)) return NodeFilter.FILTER_REJECT;
            if (orig.has(n)) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          } catch (e) { return NodeFilter.FILTER_REJECT; }
        }
      });
      let n;
      while ((n = w.nextNode())) {
        out.push(n);
        if (out.length >= 2000) break;
      }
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

  function bridgeRequest(method, path, body, timeout) {
    return new Promise((resolve, reject) => {
      let api = null;
      try { api = typeof GM !== 'undefined' && GM && GM.xmlHttpRequest; } catch (e) {}
      if (typeof api !== 'function') {
        reject(new Error('Userscripts 확장 권한이 필요합니다 (GM.xmlHttpRequest)'));
        return;
      }
      const headers = {};
      headers[BRIDGE_HEADER] = '1';
      if (body != null) headers['Content-Type'] = 'application/json';
      try {
        api.call(GM, {
          method: method,
          url: bridgeBase() + path,
          headers: headers,
          data: body == null ? undefined : JSON.stringify(body),
          responseType: 'text',
          timeout: timeout || 80000,
          onload: (res) => {
            let json = null;
            try { json = JSON.parse(res.responseText); } catch (e) {}
            resolve({ status: res.status, json: json });
          },
          onerror: () => reject(new Error('ZenChat Bridge(맥 앱)가 꺼져 있습니다')),
          ontimeout: () => reject(new Error('번역 응답이 없습니다 · 잠시 뒤 다시 시도')),
          onabort: () => reject(new Error('번역이 취소되었습니다')),
        });
      } catch (e) {
        reject(new Error('ZenChat Bridge 요청을 만들지 못했습니다'));
      }
    });
  }

  // 서버가 준 상태를 사용자 문구로 바꾼다. 코드 정본: docs/api/ENDPOINTS.md §맥 연결.
  function bridgeError(res) {
    const code = res.json && res.json.error_code;
    if (res.status === 409 || code === 'E-MAC-XLATE-0002') return '휴대폰에서 Zen이 꺼져 있습니다';
    if (res.status === 429 || code === 'E-MAC-XLATE-0003') return '요청이 몰렸습니다 · 잠시 뒤 다시 시도';
    if (res.status === 403) return 'ZenChat Bridge 가 요청을 거부했습니다';
    if (res.status === 502 && code === 'E-MAC-XLATE-0005') return '휴대폰과 연결되어 있지 않습니다';
    const msg = res.json && res.json.error;
    return msg ? '번역 실패: ' + msg : '번역 실패 (HTTP ' + res.status + ')';
  }

  function bridgeOne(texts) {
    return bridgeRequest('POST', '/translate', { texts: texts, target: 'ko' }, 90000)
      .then((res) => {
        const data = res.json;
        if (res.status !== 200 || !data || !Array.isArray(data.texts)) throw new Error(bridgeError(res));
        if (data.texts.length !== texts.length) throw new Error('번역 응답 개수가 맞지 않습니다');
        return data.texts.map((t, idx) => {
          // 폰이 한국어로 판정한 문단은 `skipped` 로 표시되고 원문이 그대로 돌아온다.
          if (typeof t === 'string' && t) return t;
          skipped++;
          log('skip item, keep original:', String(texts[idx]).slice(0, 40));
          return texts[idx];
        });
      });
  }

  // ---- 번역 엔진 2: Edge 번역 (젠챗이 안 될 때) ----
  // 맥 앱·휴대폰이 필요 없고 키도 없다. 고유명사 등 일부를 빈 문자열로 돌려주면(실측: 近畿)
  // 원문을 유지하고 계속한다. 문단은 외부 번역 서비스로 전송된다 — 설정에 그 사실을 적는다.
  function edgeOne(texts) {
    return fetch(EDGE_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(texts)
    }).then((res) => {
      if (!res.ok) throw new Error('엣지 번역 실패 (HTTP ' + res.status + ')');
      return res.json();
    }).then((data) => {
      if (!Array.isArray(data) || data.length !== texts.length) throw new Error('엣지 번역 응답이 이상합니다');
      return data.map((item, idx) => {
        const t = item && item.translations && item.translations[0] && item.translations[0].text;
        if (typeof t === 'string' && t) return t;
        skipped++;
        log('skip item #' + idx + ' len=' + String(texts[idx]).length);
        return texts[idx];
      });
    });
  }

  // ---- 번역 엔진 3: 구글 번역 (Chrome 번역과 같은 서비스, 기본값) ----
  // Chrome/Safari 의 내장 번역은 JS에 열려 있지 않다. 대신 Chrome 번역 페이지가 쓰는
  // 비공식 엔드포인트를 그대로 호출한다. 키가 없고 CORS 가 `*` 라 fetch 로 보낸다.
  // `sl=auto` 응답은 문단별 [번역, 감지언어] 쌍이라, 감지 언어가 ko 인 문단은 원문을 유지한다.
  function googleOne(texts) {
    const body = new URLSearchParams();
    texts.forEach((t) => body.append('q', t));
    return fetch(GOOGLE_API, { method: 'POST', body: body })
      .then((res) => {
        if (res.status === 429) throw new Error('요청이 몰렸습니다 · 잠시 뒤 다시 시도');
        if (!res.ok) throw new Error('구글 번역 실패 (HTTP ' + res.status + ')');
        return res.json();
      })
      .then((data) => {
        if (!Array.isArray(data) || data.length !== texts.length) throw new Error('구글 번역 응답이 이상합니다');
        return data.map((item, idx) => {
          const pair = Array.isArray(item) ? item : [item, ''];
          const t = pair[0];
          if (pair[1] === 'ko') {
            skipped++;
            log('skip item #' + idx + ' (ko) len=' + String(texts[idx]).length);
            return texts[idx];
          }
          if (typeof t === 'string' && t) return t;
          skipped++;
          log('skip item #' + idx + ' len=' + String(texts[idx]).length);
          return texts[idx];
        });
      });
  }

  // 지금 저장된 엔진. 설정 패널의 편집본(draft)은 저장 전까지 번역에 쓰지 않는다.
  function engineId() {
    return cfgEngine(cfg.bridge.engine);
  }

  // 메뉴에 표시할 엔진 이름 — engineId() 와 같은 값을 쓴다.
  const ENGINE_LABELS = { google: '구글', edge: '엣지', zenchat: '젠챗' };
  function engineLabel() {
    return ENGINE_LABELS[engineId()] || '구글';
  }

  function translateOne(texts) {
    const id = engineId();
    if (id === 'google') return googleOne(texts);
    if (id === 'edge') return edgeOne(texts);
    return bridgeOne(texts);
  }

  function restore() {
    applying = true;
    try {
      orig.forEach((v, n) => {
        try { if (n.isConnected) n.nodeValue = v; } catch (e) {}
      });
    } finally {
      applying = false;
    }
    orig.clear();
    on = false;
    statusHide();
    try { titled.forEach((p) => { try { if (p.isConnected) p.removeAttribute('title'); } catch (e) {} }); } catch (e) {}
    titled.clear();
    try { if (observer) observer.disconnect(); } catch (e) {}
  }

  // 진행 중 "중단" — 이미 바뀐 문단은 원문으로 되돌리고 남은 배치를 보내지 않는다.
  function cancelTranslate() {
    cancelled = true;
    busy = false;
    try { if (observer) observer.disconnect(); } catch (e) {}
    restore();
    statusHide();
    toast('번역을 중단했습니다');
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
      else { if (on) statusDone(); toast('일부만 번역됨 · 하단 바에서 복원'); }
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
          if ((muts[i].addedNodes && muts[i].addedNodes.length) || muts[i].type === 'characterData') {
            scheduleScan(); return;
          }
        }
      });
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e) { log('observer ERROR'); }
  }

  function translateNodes(nodes, tag) {
    const lim = BATCH_LIMITS[engineId()] || BATCH_LIMITS.zenchat;
    const groups = [];
    let cur = [], chars = 0;
    nodes.forEach((n) => {
      const s = n.nodeValue.trim();
      // 젠챗은 폰이 1,800자 배치를 업스트림 1회로 보낸다(PLAN_v0.10 §3.2). 4,000자씩 묶으면
      // 요청 하나가 2~3배치가 되어 진행 표시가 멈춘 것처럼 보이고 429 때 잃는 양도 커진다.
      if (cur.length >= lim.nodes || chars + s.length > lim.chars) { groups.push(cur); cur = []; chars = 0; }
      cur.push(n); chars += s.length;
    });
    if (cur.length) groups.push(cur);
    log('translate[' + (tag || 'manual') + '] engine=' + engineId() +
      ' groups=' + groups.length + ' nodes=' + nodes.length);
    statusProgress(0, groups.length);
    let p = Promise.resolve();
    groups.forEach((g, gi) => {
      p = p.then(() => {
        if (cancelled) return;
        const texts = g.map((n) => n.nodeValue.trim());
        return translateOne(texts).then((outs) => {
          if (cancelled) return;
          applying = true;
          try {
            for (let i = 0; i < g.length; i++) {
              if (!orig.has(g[i])) orig.set(g[i], g[i].nodeValue);
              const org = orig.get(g[i]);
              g[i].nodeValue = outs[i];
              // 같이 보기 모드에서만: 단일 텍스트 자식 부모에 원문 툴팁 (기존 title 보존)
              try {
                const p = g[i].parentElement;
                if (sideView && p && p.childNodes.length === 1 && !p.hasAttribute('title') && !titled.has(p)) {
                  p.title = org;
                  titled.add(p);
                }
              } catch (e) {}
            }
          } finally {
            applying = false;
          }
          log('group done ' + (gi + 1) + '/' + groups.length);
          statusProgress(gi + 1, groups.length);
        });
      });
    });
    return p;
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
          (ah < s.h ? ' (표시 ' + ah + ')' : '') + (mvLandscape ? ' (가로)' : '');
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
              hint.textContent = '데스크탑판으로 보임 · 개발자용 메뉴 → iOS UA 후 새로고침';
            }
          } catch (e) { blocked = true; }
          // 크로스오리진 정상 로드도 throw라서 오탐 가능 → 빈 화면일 때만 취급은 못 하므로
          // 문구 노출은 차단 의심 시로 한정하지 않고 상시 폴백 버튼 유지, 여기서는 토스트만 생략
          if (blocked && hint) hint.textContent = '빈 화면이면 차단 사이트 → 새 창으로 열기 이용';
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
      if (!nx) toast('새 창 열기 실패 (팝업 허용 확인)');
    } catch (e) { toast('새 창 열기 실패 (팝업 허용 확인)'); }
  }

  function mvPopupFit(bar, w, h, land) {
    // resizeTo 대신: 목표 크기로 새 창 열고 자신은 닫기 (사용자 제스처 내 호출이라 차단 회피)
    try {
      const dim = bar.querySelector('.gctx-pdim');
      if (dim) dim.textContent = w + ' × ' + h + (land ? ' (가로)' : '') + ' 여는 중…';
    } catch (e) {}
    try {
      const name = 'gctx-mobile-' + w + 'x' + h + '-' + Date.now().toString(36);
      const nx = window.open(location.href, name,
        'width=' + w + ',height=' + h + ',menubar=no,toolbar=no,location=yes');
      if (nx) { try { window.close(); } catch (e) {} }
      else toast('새 창 열기 차단됨 (팝업 허용 확인)');
    } catch (e) { toast('새 창 열기 차단됨 (팝업 허용 확인)'); }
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
      o.textContent = p.label;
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
      toast('Safari 설정→고급→개발자용 메뉴 표시→사용자 에이전트→Safari iOS→새로고침', 4000);
    });
    const paintPlate = () => {
      try {
        const desk = document.documentElement.scrollWidth > window.innerWidth + 24;
        plate.textContent = desk ? '데스크탑판!' : '모바일판';
        plate.style.color = desk ? '#ff9f0a' : 'rgba(255,255,255,0.55)';
        plate.title = desk ? '클릭: iOS UA 전환 안내' : '모바일 템플릿으로 보임';
      } catch (e) {}
    };
    const rot = document.createElement('button');
    rot.type = 'button';
    rot.className = 'gctx-prot';
    rot.textContent = '가로 ⟳';
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '✕';
    sel.addEventListener('change', () => {
      try {
        const p = MV_PRESETS.filter((x) => x.id === sel.value)[0];
        if (p && p.w) { tw = p.w; th = p.h; land = false; rot.textContent = '가로 ⟳'; mvPopupFit(bar, tw, th, false); }
      } catch (e) {}
    });
    rot.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); } catch (e) {}
      land = !land;
      rot.textContent = land ? '세로 ⟳' : '가로 ⟳';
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
        dim.textContent = window.innerWidth + ' × ' + window.innerHeight + (land ? ' (가로)' : '');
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
        o.textContent = p.label;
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
      rot.textContent = '가로 ⟳';
      rot.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); } catch (e) {}
        mvLandscape = !mvLandscape;
        rot.textContent = mvLandscape ? '세로 ⟳' : '가로 ⟳';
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
      pop.textContent = '새 창으로 열기';
      pop.addEventListener('click', (ev) => {
        // 팝업 차단 회피: 동기 호출 유지. 같은 이름 재사용(중복 창 방지).
        try { ev.stopPropagation(); } catch (e) {}
        openMobilePopup(mvSize().w, mvSize().h);
      });
      const hint = document.createElement('span');
      hint.className = 'gctx-mhint';
      hint.textContent = '우하단 드래그로 크기 조절';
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
      if (rot0) rot0.textContent = mvLandscape ? '세로 ⟳' : '가로 ⟳';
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
    const title = sEl('div', 'gctx-cfg-title', '컨텍스트 메뉴 설정');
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
    const reset = sEl('button', 'gctx-cfg-btn', '기본값');
    reset.type = 'button';
    reset.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); } catch (e) {}
      draft = cfgDefaults();
      renderSettings();
      settingsStatus('기본값으로 되돌림 · 저장을 눌러 적용');
    });
    const save = sEl('button', 'gctx-cfg-btn gctx-cfg-btn-primary', '저장');
    save.type = 'button';
    save.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); } catch (e) {}
      saveSettings();
    });
    const close = sEl('button', 'gctx-cfg-btn', '닫기');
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
    draft = null;
  }

  // 상태바를 다시 띄울 때 현재 진행 문구를 유지한다(새 진행 콜백 없이).
  function statusProgressTextOnly() {
    try {
      const s = document.getElementById(STATUS_ID);
      if (!s) return;
      const b = s.querySelector('.gctx-sbtn');
      if (b) { b.textContent = '중단'; b.disabled = false; }
    } catch (e) {}
  }

  function renderSettings() {
    try {
      const body = document.querySelector('#' + SETTINGS_ID + ' .gctx-cfg-body');
      if (!body || !draft) return;
      while (body.firstChild) body.removeChild(body.firstChild);

      // 1) 메뉴 항목
      const s1 = sSection(body, '메뉴 항목');
      const itemRows = [
        ['translate', '한국어로 번역', '끄면 메뉴에서 번역 항목을 숨깁니다. 번역된 동안에는 원문 복원이 대신 표시됩니다.'],
        ['translateSide', '같이 보기 번역', '원문 툴팁과 함께 번역합니다.'],
        ['mobile', '모바일 창으로 보기', '인페이지 레이어 + 새 창.'],
        ['dark', '어둡게 보기', '사이트별로 상태를 기억합니다.'],
        ['narrow', '읽기 폭으로', '사이트별로 상태를 기억합니다.'],
      ];
      itemRows.forEach((row) => {
        const ctl = sRow(s1, row[1], row[2]);
        sCheck(ctl, draft.items[row[0]], (v) => { draft.items[row[0]] = v; });
      });

      // 2) 진입 아이콘
      const s2 = sSection(body, '진입 아이콘');
      sCheck(sRow(s2, '우클릭 시 ••• 아이콘 표시',
        '끄면 ⌥(Option)+우클릭으로만 메뉴를 엽니다. (우클릭 즉시 메뉴는 네이티브 메뉴에 가려짐)'),
        draft.icon.show, (v) => { draft.icon.show = v; });
      sSelect(sRow(s2, '아이콘 위치', '오른쪽은 네이티브 메뉴와 겹칠 수 있습니다.'),
        [['left', '커서 왼쪽 (기본)'], ['right', '커서 오른쪽']],
        draft.icon.side, (v) => { draft.icon.side = v; });
      sSelect(sRow(s2, '자동 숨김', '아이콘·메뉴가 열린 뒤 사라지는 시간'),
        [['3', '3초'], ['6', '6초 (기본)'], ['10', '10초'], ['0', '안 숨김']],
        String(draft.icon.hideSec), (v) => { draft.icon.hideSec = cfgNum(v, 6, 0, 60); });

      // 3) 읽기 폭
      const s3 = sSection(body, '읽기 폭');
      const ctl3 = sRow(s3, '본문 최대 폭', '480~1200px · 메뉴의 "읽기 폭으로" 토글과 함께 적용');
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

      // 4) 모바일 창
      const s4 = sSection(body, '모바일 창');
      sSelect(sRow(s4, '기본 프리셋', '모바일 레이어를 열 때 적용되는 크기'),
        MV_PRESETS.map((p) => [p.id, p.label]),
        draft.mobile.preset, (v) => { draft.mobile.preset = v; });
      const cu = draft.mobile.custom;
      const ctl4 = sRow(s4, '사용자 설정 크기',
        cu ? '저장됨: ' + cu.w + ' × ' + cu.h + ' · 레이어 우하단 드래그로 갱신'
           : '없음 · 레이어 우하단을 드래그하면 자동 저장됩니다.');
      const clr = sEl('button', 'gctx-cfg-mini', '지우기');
      clr.type = 'button';
      clr.disabled = !cu;
      clr.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); } catch (e) {}
        draft.mobile.custom = null;
        if (draft.mobile.preset === 'custom') draft.mobile.preset = CFG_DEFAULT.mobile.preset;
        renderSettings();
      });
      ctl4.appendChild(clr);

      // 5) 번역 엔진 — 구글(기본, Chrome 번역과 같은 서비스) · 엣지 · 젠챗.
      const s5 = sSection(body, '번역 엔진');
      sSelect(sRow(s5, '엔진',
        '구글·엣지는 맥 앱·휴대폰 없이 동작하고 문단이 해당 서비스로 전송됩니다. 젠챗은 휴대폰의 Zen 무료 모델로 번역합니다.'),
        [['google', '구글 (Chrome 번역)'], ['edge', '엣지 (Edge 번역)'], ['zenchat', '젠챗 (ZenChat Bridge)']],
        draft.bridge.engine, (v) => {
          draft.bridge.engine = cfgEngine(v);
          renderSettings();
          settingsStatus('엔진을 저장하면 적용됩니다');
        });

      if (draft.bridge.engine === 'zenchat') {
        const ctl5 = sRow(s5, 'ZenChat Bridge 주소',
          '맥 앱이 켜져 있어야 합니다. 휴대폰이 같은 와이파이에 있고 Zen이 켜져 있어야 번역됩니다. 루프백(http)만 허용.');
        const url = sEl('input');
        url.type = 'text';
        url.spellcheck = false;
        url.autocapitalize = 'off';
        url.value = draft.bridge.url;
        url.addEventListener('change', () => {
          draft.bridge.url = cfgBridgeUrl(url.value);
          url.value = draft.bridge.url;
          settingsStatus('번역 엔진 주소를 저장하면 적용됩니다');
        });
        ctl5.appendChild(url);

        const ctl5b = sRow(s5, '연결 확인', '맥 앱과 휴대폰의 연결 상태를 확인합니다.');
        const pingOut = sEl('span', 'gctx-cfg-unit', '');
        const ping = sEl('button', 'gctx-cfg-mini', '확인');
        ping.type = 'button';
        ping.addEventListener('click', (ev) => {
          try { ev.stopPropagation(); } catch (e) {}
          ping.disabled = true;
          pingOut.textContent = '확인 중…';
          bridgeRequest('GET', '/health', null, 4000).then((res) => {
            const ok = res.status === 200 && res.json && res.json.ok;
            const phone = !!(res.json && res.json.phone);
            pingOut.textContent = ok ? (phone ? '연결됨' : '맥만 켜짐 · 폰 연결 없음') : '응답 이상';
            ping.disabled = false;
          }, (err) => {
            pingOut.textContent = '맥 앱에 연결할 수 없습니다';
            log('bridge health FAILED:', err && err.message || err);
            ping.disabled = false;
          });
        });
        ctl5b.appendChild(ping);
        ctl5b.appendChild(pingOut);
      } else if (draft.bridge.engine === 'google') {
        sRow(s5, '구글 번역',
          'Chrome 번역과 같은 Google 번역 서비스로 문단을 보냅니다. 키·설치가 필요 없지만 비공식 엔드포인트라 예고 없이 막힐 수 있습니다.');
      } else {
        sRow(s5, '엣지 번역',
          '맥 앱·휴대폰이 필요 없습니다. 번역할 문단이 Microsoft Edge 번역 서비스로 전송됩니다.');
      }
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
      if (rot && !mvLandscape) rot.textContent = '가로 ⟳';
      mvApply();
    } catch (e) {}
  }

  function saveSettings() {
    if (!draft) return;
    cfg = cfgMerge(draft);
    mvCustom = cfg.mobile.custom;
    if (narrowOn) ensureNarrow();
    syncMobilePanel();
    closeSettings();
    cfgSave((mode) => {
      log('settings save mode=' + mode);
      if (mode === 'gm') toast('설정 저장됨');
      else if (mode === 'local') toast('전역 저장 실패 · 이 사이트에만 적용', 3500);
      else toast('설정 저장 실패', 3500);
    });
  }

  function translateMode(side) {
    if (busy) return;
    if (on) { restore(); toast('원문 복원됨'); log('restore'); return; }
    sideView = side;
    const nodes = collect();
    log('nodes=' + nodes.length);
    if (!nodes.length) { toast('번역할 내용 없음'); return; }
    skipped = 0;
    autoFails = 0;
    busy = true;
    cancelled = false;
    on = true; // 중간 추가분도 observer가 이어받게 선행 설정
    statusProgress(0, 0);
    translateNodes(nodes, 'manual').then(() => {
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
        toast(msg + ' · 일부만 번역됨', 4500);
      } else {
        on = false;
        statusHide();
        // 지금 엔진이 실패하면 다른 엔진으로 바꿀 수 있다는 것을 그 자리에서 알려 준다.
        const id = engineId();
        const hint = id === 'zenchat' ? ' · 설정에서 구글·엣지로 바꿀 수 있습니다'
          : id === 'google' ? ' · 설정에서 엣지로 바꿀 수 있습니다'
          : ' · 설정에서 구글로 바꿀 수 있습니다';
        toast(msg + hint, 5000);
      }
    });
  }

  function init() {
    if (globalThis.__gctxInit) return;
    globalThis.__gctxInit = true;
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
    window.addEventListener('scroll', hideAll, true);
    window.addEventListener('resize', hideAll, true);
    document.addEventListener('keydown', (ev) => {
      try {
        if (ev.key === 'Escape') {
          const set = document.getElementById(SETTINGS_ID);
          const ov = document.getElementById(MV_ID);
          if (set && set.classList.contains('gctx-open')) closeSettings();
          else if (ov && ov.classList.contains('gctx-open')) closeMobile();
          else hideAll();
        }
      } catch (e) {}
    }, true);
    // 전역 설정 로드 후 사이트별 다크·폭 기억 복원 (조용히, 토스트 없음)
    cfgLoad(() => {
      mvCustom = cfg.mobile.custom;
      try {
        if (localStorage.getItem(DARK_KEY) === '1') { darkOn = true; applyDark(); }
        if (localStorage.getItem(NARROW_KEY) === '1') { narrowOn = true; applyNarrow(); }
      } catch (e) {}
    });
  }

  log('loaded, readyState=' + document.readyState);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
    setTimeout(() => { try { init(); } catch (e) {} }, 3000);
  } else {
    init();
  }
})();
