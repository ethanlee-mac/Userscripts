// ==UserScript==
// @name         Selection Popbar (Safari)
// @namespace    safari-userscript-selection-popbar
// @version      0.1.43
// @description  텍스트 선택 시 PopClip식 플로팅 바: 복사·검색·앱 검색·환율 + ⚙ 설정 패널
// @author       you
// @match        *://*/*
// @run-at       document-start
// @grant        GM.getValue
// @grant        GM.setValue
// @inject-into  content
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';
  if (globalThis.__spopLoaded) return;
  globalThis.__spopLoaded = true;

  const VERSION = '0.1.43';
  globalThis.__spopVersion = VERSION; // 콘솔에서 실행 중 버전 확인용
  const BAR_ID = 'spop-bar';
  const PANEL_ID = 'spop-settings';
  const STYLE_ID = 'spop-style';
  const SHOW_BELOW_EDGE = 8;

  // ===== 설정 (⚙ 패널 → GM 전역 저장, 없으면 localStorage) =====
  // v0.1.43: 모든 사이트에 같은 설정을 쓰기 위해 GM.getValue/setValue를 사용한다.
  // Userscripts 앱에서 @grant가 있으면 content scope로 주입되며, DOM만 쓰므로 동작 영향은 없다.
  const CFG_KEY = 'spop.cfg.v1';
  const CFG_DEFAULTS = {
    showCopy: true,
    showMove: true,
    showSearch: true,
    showMoney: true,
    showApp: true,
    showSettingsButton: true,
    searchEngine: 'duckduckgo',
    customSearchUrl: '',
    appSearchBase: 'https://appstorrent.ru/?do=search&subaction=search&story=',
    theme: 'dark',
    position: 'auto',
    minLength: 1,
    includeInputs: false,
    rateFallback: 1400,
    rateRefreshHours: 24,
    buttonOrder: ['copy', 'move', 'search', 'money', 'app']
  };
  const CFG_LIMITS = {
    minLength: { min: 1, max: 2000 },
    rateFallback: { min: 500, max: 5000 },
    rateRefreshHours: { min: 1, max: 168 }
  };
  const BTN_KEYS = ['copy', 'move', 'search', 'money', 'app'];
  const BTN_LABELS = { copy: '복사', move: '이동', search: '검색', money: '환율', app: '앱 검색' };
  const ENGINE_KEYS = ['duckduckgo', 'google', 'naver', 'bing', 'custom'];
  const THEME_KEYS = ['dark', 'light', 'auto'];
  const POSITION_KEYS = ['auto', 'pointer', 'selection', 'below'];

  let cfg = cfgDefaults();

  function hasGM() {
    try {
      return typeof GM !== 'undefined' && GM &&
        typeof GM.getValue === 'function' && typeof GM.setValue === 'function';
    } catch (e) { return false; }
  }
  function cfgDefaults() {
    const o = {};
    for (const k in CFG_DEFAULTS) {
      if (Object.prototype.hasOwnProperty.call(CFG_DEFAULTS, k)) {
        o[k] = Array.isArray(CFG_DEFAULTS[k]) ? CFG_DEFAULTS[k].slice() : CFG_DEFAULTS[k];
      }
    }
    return o;
  }
  function cfgClamp(n, d, min, max) {
    n = Number(n);
    if (!isFinite(n)) return d;
    if (n < min) n = min;
    if (n > max) n = max;
    return Math.round(n);
  }
  function cfgOrder(arr) {
    const out = [];
    if (Array.isArray(arr)) {
      for (let i = 0; i < arr.length; i++) {
        if (BTN_KEYS.indexOf(arr[i]) >= 0 && out.indexOf(arr[i]) < 0) out.push(arr[i]);
      }
    }
    for (let j = 0; j < BTN_KEYS.length; j++) {
      if (out.indexOf(BTN_KEYS[j]) < 0) out.push(BTN_KEYS[j]);
    }
    return out;
  }
  function cfgMerge(saved) {
    const out = cfgDefaults();
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return out;
    for (const k in out) {
      if (!Object.prototype.hasOwnProperty.call(out, k) || !Object.prototype.hasOwnProperty.call(saved, k)) continue;
      const dv = out[k], sv = saved[k];
      if (typeof dv === 'boolean') {
        if (typeof sv === 'boolean') out[k] = sv;
      } else if (typeof dv === 'number') {
        out[k] = cfgClamp(sv, dv, CFG_LIMITS[k].min, CFG_LIMITS[k].max);
      } else if (Array.isArray(dv)) {
        if (Array.isArray(sv)) out[k] = cfgOrder(sv);
      } else if (typeof sv === 'string') {
        out[k] = sv.trim().slice(0, 500);
      }
    }
    if (ENGINE_KEYS.indexOf(out.searchEngine) < 0) out.searchEngine = CFG_DEFAULTS.searchEngine;
    if (THEME_KEYS.indexOf(out.theme) < 0) out.theme = CFG_DEFAULTS.theme;
    if (POSITION_KEYS.indexOf(out.position) < 0) out.position = CFG_DEFAULTS.position;
    if (!out.appSearchBase) out.appSearchBase = CFG_DEFAULTS.appSearchBase;
    return out;
  }
  function cfgLoad() {
    return new Promise((resolve) => {
      let done = false;
      const finish = (saved) => {
        if (done) return;
        done = true;
        cfg = cfgMerge(saved);
        try { log('cfg loaded (' + (hasGM() ? 'gm' : 'local') + ')'); } catch (e) {}
        resolve(cfg);
      };
      try {
        if (hasGM()) {
          Promise.resolve(GM.getValue(CFG_KEY, null)).then(finish, () => finish(null));
          setTimeout(() => finish(null), 1500); // 저장소가 응답하지 않아도 기본값으로 시작
          return;
        }
      } catch (e) {}
      try { finish(JSON.parse(localStorage.getItem(CFG_KEY) || 'null')); }
      catch (e2) { finish(null); }
    });
  }
  function cfgSave(onDone) {
    const done = (ok) => { try { if (onDone) onDone(ok); } catch (e) {} };
    try {
      if (hasGM()) {
        Promise.resolve(GM.setValue(CFG_KEY, cfg)).then(() => done(true), () => done(false));
        return;
      }
    } catch (e) {}
    try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); done(true); }
    catch (e2) { done(false); }
  }
  // ================

  function barCss() {
    return '#' + BAR_ID + '{--spop-bg:#1c1c1e;--spop-fg:#fff;--spop-border:rgba(255,255,255,0.2);' +
        '--spop-hover:rgba(255,255,255,0.14);position:fixed;z-index:2147483646;display:none;' +
        'background:var(--spop-bg);color:var(--spop-fg);border:1px solid var(--spop-border);border-radius:999px;' +
        'box-shadow:0 8px 28px rgba(0,0,0,0.55);padding:4px;font-family:-apple-system,sans-serif;}' +
      '#' + BAR_ID + '.spop-light{--spop-bg:#fff;--spop-fg:#111;--spop-border:rgba(0,0,0,0.18);' +
        '--spop-hover:rgba(0,0,0,0.08);box-shadow:0 8px 28px rgba(0,0,0,0.18);}' +
      '@media (prefers-color-scheme: light){#' + BAR_ID + '.spop-auto{--spop-bg:#fff;--spop-fg:#111;' +
        '--spop-border:rgba(0,0,0,0.18);--spop-hover:rgba(0,0,0,0.08);box-shadow:0 8px 28px rgba(0,0,0,0.18);}}' +
      '#' + BAR_ID + '.spop-open{display:flex;gap:2px;align-items:center;}' +
      '.spop-btn{background:transparent;color:var(--spop-fg);border:none;border-radius:999px;' +
        'padding:6px 12px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;' +
        'font-family:inherit;line-height:inherit;margin:0;-webkit-appearance:none;appearance:none;' +
        'text-decoration:none;display:inline-block;}' +
      '.spop-btn:hover{background:var(--spop-hover);}' +
      '.spop-gear{font-size:14px;padding:5px 9px;opacity:0.8;}' +
      // 사이트 CSS 누수 차단 (페이지 내 a:hover 색상 등이 우리 링크에 먹지 않게)
      '#spop-bar .spop-btn,#spop-bar .spop-btn:hover,#spop-bar .spop-btn:active,#spop-bar .spop-btn:visited' +
        '{color:var(--spop-fg) !important;text-decoration:none !important;}' +
      '#spop-bar .spop-btn:hover{background:var(--spop-hover) !important;}';
  }

  function panelCss() {
    return '#' + PANEL_ID + '{position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483647;' +
        'background:rgba(0,0,0,0.62);display:none;align-items:center;justify-content:center;' +
        'font-family:-apple-system,BlinkMacSystemFont,Roboto,Arial,sans-serif;}' +
      '#' + PANEL_ID + ' .spop-cfg-card{width:740px;max-width:94vw;max-height:86vh;display:flex;' +
        'flex-direction:column;background:#16181d;border:1px solid rgba(255,255,255,0.14);border-radius:14px;' +
        'color:#e8eaed;box-shadow:0 18px 60px rgba(0,0,0,0.6);overflow:hidden;}' +
      '#' + PANEL_ID + ' .spop-cfg-hd{display:flex;align-items:center;gap:10px;padding:14px 18px;' +
        'border-bottom:1px solid rgba(255,255,255,0.1);flex:0 0 auto;}' +
      '#' + PANEL_ID + ' .spop-cfg-title{flex:1;font-size:15px;font-weight:700;}' +
      '#' + PANEL_ID + ' .spop-cfg-ver{font-size:11px;font-weight:400;opacity:0.5;}' +
      '#' + PANEL_ID + ' .spop-cfg-x{width:32px;height:32px;padding:0;background:transparent;border:0;' +
        'color:#aaa;border-radius:50%;font-size:20px;line-height:32px;cursor:pointer;font-family:inherit;}' +
      '#' + PANEL_ID + ' .spop-cfg-x:hover{background:rgba(128,128,128,0.18);}' +
      '#' + PANEL_ID + ' .spop-cfg-body{flex:1 1 auto;min-height:0;overflow-y:auto;padding:8px 18px 18px;' +
        'overscroll-behavior:contain;}' +
      '#' + PANEL_ID + ' .spop-cfg-sec{margin-top:16px;}' +
      '#' + PANEL_ID + ' .spop-cfg-sec:first-child{margin-top:8px;}' +
      '#' + PANEL_ID + ' .spop-cfg-sec-t{font-size:11px;font-weight:700;letter-spacing:0.8px;' +
        'text-transform:uppercase;color:#7aa7ff;margin-bottom:4px;}' +
      '#' + PANEL_ID + ' .spop-cfg-row{display:flex;align-items:center;gap:14px;padding:9px 0;' +
        'border-bottom:1px solid rgba(255,255,255,0.06);}' +
      '#' + PANEL_ID + ' .spop-cfg-row:last-child{border-bottom:0;}' +
      '#' + PANEL_ID + ' .spop-cfg-lab{flex:1;min-width:0;font-size:13px;line-height:1.35;}' +
      '#' + PANEL_ID + ' .spop-cfg-hint{display:block;font-size:11px;font-weight:400;opacity:0.5;' +
        'margin-top:2px;line-height:1.4;}' +
      '#' + PANEL_ID + ' .spop-cfg-ctl{flex:0 0 auto;display:flex;align-items:center;gap:8px;}' +
      '#' + PANEL_ID + ' input[type=checkbox]{width:18px;height:18px;margin:0;accent-color:#2f7cf6;cursor:pointer;}' +
      '#' + PANEL_ID + ' select,#' + PANEL_ID + ' input[type=number],#' + PANEL_ID + ' input[type=text]{' +
        'background:#0c0e12;border:1px solid rgba(255,255,255,0.22);border-radius:8px;color:#e8eaed;' +
        'padding:6px 8px;font-size:12px;font-family:inherit;min-width:120px;box-sizing:border-box;}' +
      '#' + PANEL_ID + ' input[type=number]{width:92px;min-width:0;}' +
      '#' + PANEL_ID + ' input[type=text]{width:300px;max-width:52vw;}' +
      '#' + PANEL_ID + ' select:focus,#' + PANEL_ID + ' input:focus{' +
        'outline:2px solid #2f7cf6;outline-offset:1px;}' +
      '#' + PANEL_ID + ' .spop-cfg-note{font-size:11px;line-height:1.55;opacity:0.55;padding:2px 0 0;}' +
      '#' + PANEL_ID + ' .spop-cfg-order{display:flex;flex-direction:column;gap:4px;margin-top:6px;}' +
      '#' + PANEL_ID + ' .spop-cfg-order-row{display:flex;align-items:center;gap:8px;padding:5px 8px;' +
        'background:rgba(255,255,255,0.04);border-radius:8px;}' +
      '#' + PANEL_ID + ' .spop-cfg-order-name{flex:1;font-size:12px;}' +
      '#' + PANEL_ID + ' .spop-cfg-mini{background:transparent;border:1px solid rgba(255,255,255,0.2);' +
        'color:#e8eaed;border-radius:6px;padding:2px 7px;font-size:11px;cursor:pointer;font-family:inherit;}' +
      '#' + PANEL_ID + ' .spop-cfg-mini:disabled{opacity:0.3;cursor:default;}' +
      '#' + PANEL_ID + ' .spop-cfg-io{margin-top:10px;}' +
      '#' + PANEL_ID + ' .spop-cfg-io-text{width:100%;box-sizing:border-box;height:110px;resize:vertical;' +
        'background:#0c0e12;border:1px solid rgba(255,255,255,0.22);border-radius:8px;color:#e8eaed;' +
        'padding:8px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;line-height:1.5;}' +
      '#' + PANEL_ID + ' .spop-cfg-io-text:focus{outline:2px solid #2f7cf6;outline-offset:1px;}' +
      '#' + PANEL_ID + ' .spop-cfg-io-ft{display:flex;gap:8px;justify-content:flex-end;margin-top:6px;}' +
      '#' + PANEL_ID + ' .spop-cfg-ft{display:flex;align-items:center;gap:8px;padding:12px 18px;' +
        'border-top:1px solid rgba(255,255,255,0.1);flex:0 0 auto;}' +
      '#' + PANEL_ID + ' .spop-cfg-status{flex:1;min-height:14px;font-size:11px;color:#8ab4f8;opacity:0.9;}' +
      '#' + PANEL_ID + ' .spop-cfg-btn{background:transparent;border:1px solid rgba(255,255,255,0.25);' +
        'color:#e8eaed;border-radius:8px;padding:7px 12px;font-size:12px;font-weight:600;cursor:pointer;' +
        'font-family:inherit;}' +
      '#' + PANEL_ID + ' .spop-cfg-btn:hover{background:rgba(255,255,255,0.08);}' +
      '#' + PANEL_ID + ' .spop-cfg-btn-primary{background:#2f7cf6;border-color:#2f7cf6;color:#fff;}' +
      '#' + PANEL_ID + ' .spop-cfg-btn-primary:hover{background:#3d88fa;}' +
      '#' + PANEL_ID + ' .spop-cfg-btn-danger{color:#f87171;border-color:rgba(248,113,113,0.4);}';
  }

  const CSS = barCss() + panelCss();

  let pendingText = '';

  // 달러↔원 환율 (frankfurter 무료 API, 설정한 시간 캐시, 설정한 폴백)
  let usdKrw = 0;
  const RATE_KEY = 'spop-usdkrw';

  function rateCacheFresh() {
    try {
      const c = JSON.parse(localStorage.getItem(RATE_KEY) || 'null');
      return !!(c && c.rate > 0 && Date.now() - c.ts < cfg.rateRefreshHours * 3600 * 1000);
    } catch (e) { return false; }
  }

  function getRate() {
    if (usdKrw > 0) return usdKrw;
    try {
      const c = JSON.parse(localStorage.getItem(RATE_KEY) || 'null');
      if (c && c.rate > 0 && Date.now() - c.ts < cfg.rateRefreshHours * 3600 * 1000) {
        usdKrw = c.rate;
        return usdKrw;
      }
    } catch (e) {}
    return cfg.rateFallback;
  }

  function fetchRate(onDone) {
    try {
      if (rateCacheFresh()) { if (onDone) onDone(); return; }
      if (typeof fetch !== 'function') return;
      fetch('https://api.frankfurter.app/v1/latest?base=USD&symbols=KRW').then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      }).then((data) => {
        const rate = data && data.rates && +data.rates.KRW;
        if (!(rate > 0)) throw new Error('응답 이상');
        usdKrw = rate;
        try { localStorage.setItem(RATE_KEY, JSON.stringify({ rate: rate, ts: Date.now() })); } catch (e) {}
        log('rate updated: ' + rate);
        if (onDone) onDone();
      }).catch((err) => { log('rate ERROR:', err && err.message || err); });
    } catch (e) {}
  }

  function parseNum(s) {
    try {
      const n = parseFloat(String(s).replace(/,/g, ''));
      return isFinite(n) ? n : NaN;
    } catch (e) { return NaN; }
  }

  // 금액 판별: $1,234.56·USD 100·100달러 ↔ ₩12,000·12,000원·KRW 5000 (한 줄·40자 이내)
  function parseMoney(text) {
    try {
      const t = String(text || '').trim();
      if (!t || t.length > 40 || /[\r\n]/.test(t)) return null;
      let m = t.match(/^\$\s*([\d,]+(?:\.\d+)?)$/);
      if (m) return { cur: 'USD', amt: parseNum(m[1]) };
      m = t.match(/^USD\s*([\d,]+(?:\.\d+)?)$/i);
      if (m) return { cur: 'USD', amt: parseNum(m[1]) };
      m = t.match(/^([\d,]+(?:\.\d+)?)\s*달러$/);
      if (m) return { cur: 'USD', amt: parseNum(m[1]) };
      m = t.match(/^[₩￦]\s*([\d,]+)$/);
      if (m) return { cur: 'KRW', amt: parseNum(m[1]) };
      m = t.match(/^([\d,]+)\s*원$/);
      if (m) return { cur: 'KRW', amt: parseNum(m[1]) };
      m = t.match(/^KRW\s*([\d,]+)$/i);
      if (m) return { cur: 'KRW', amt: parseNum(m[1]) };
      return null;
    } catch (e) { return null; }
  }

  function moneyLabel(mo) {
    try {
      if (!mo || !(mo.amt >= 0)) return null;
      const rate = getRate();
      if (mo.cur === 'USD') return '≈ ₩' + Math.round(mo.amt * rate).toLocaleString('en-US');
      return '≈ $' + (mo.amt / rate).toLocaleString('en-US', { maximumFractionDigits: 2 });
    } catch (e) { return null; }
  }


  function log() {
    try {
      console.log.apply(console, ['[SPOP] v' + VERSION].concat([].slice.call(arguments)));
    } catch (e) {}
  }

  function ensureStyle() {
    try {
      if (document.getElementById(STYLE_ID)) return;
      const st = document.createElement('style');
      st.id = STYLE_ID;
      st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    } catch (e) { /* noop */ }
  }

  function flash(msg) {
    try {
      let f = document.getElementById('spop-flash');
      if (!f) {
        f = document.createElement('div');
        f.id = 'spop-flash';
        f.style.cssText = 'position:fixed;left:50%;bottom:32px;transform:translateX(-50%);z-index:2147483647;' +
          'background:#111;color:#fff;border:1px solid rgba(255,255,255,0.3);border-radius:999px;' +
          'padding:8px 16px;font-size:13px;font-family:-apple-system,sans-serif;display:none;';
        (document.body || document.documentElement).appendChild(f);
      }
      f.textContent = msg;
      f.style.display = 'block';
      clearTimeout(f.__t);
      f.__t = setTimeout(() => { try { f.style.display = 'none'; } catch (e) {} }, 1200);
    } catch (e) {}
  }

  function copyText(text) {
    const done = () => flash('복사됨');
    const fail = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
        (document.body || document.documentElement).appendChild(ta);
        ta.select();
        let ok = false;
        try { ok = document.execCommand('copy'); } catch (e1) { ok = false; }
        if (ta.parentNode) ta.parentNode.removeChild(ta);
        flash(ok ? '복사됨' : '복사 실패');
      } catch (e2) { flash('복사 실패'); }
    };
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(done, fail);
      } else fail();
    } catch (e) { fail(); }
  }

  // URL 동작은 진짜 링크로 — 팝업 차단 없이 항상 새탭, 현재 페이지 불변
  function addLink(parent, cls, label, url) {
    const a = document.createElement('a');
    a.className = cls;
    a.textContent = label;
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.addEventListener('click', () => { try { hideBar(); } catch (e) {} });
    parent.appendChild(a);
    return a;
  }

  // 검색 URL (⚙ 설정의 엔진·직접 URL 사용)
  function searchUrl(q) {
    const t = encodeURIComponent(String(q || '').slice(0, 500));
    const engine = cfg.searchEngine;
    if (engine === 'google') return 'https://www.google.com/search?q=' + t;
    if (engine === 'naver') return 'https://search.naver.com/search.naver?query=' + t;
    if (engine === 'bing') return 'https://www.bing.com/search?q=' + t;
    if (engine === 'custom') {
      const base = String(cfg.customSearchUrl || '').trim();
      if (!base) return 'https://duckduckgo.com/?q=' + t;
      return base.indexOf('{q}') >= 0 ? base.split('{q}').join(t) : base + t;
    }
    return 'https://duckduckgo.com/?q=' + t;
  }

  // 선택 텍스트를 검색어로 정리: 공백 정규화 → 'for Mac'·괄호 빌드번호·버전 접미사·끝 문장부호 제거 → 60자 컷
  function appQuery(text) {
    try {
      return String(text || '')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/\s+for\s+(mac|macos|os\s*x)$/i, '')
        .replace(/\s*\([^()]*\d[^()]*\)$/, '')   // (1234)·(Build 570) 같은 빌드 표기
        .replace(/\s+v?\d{1,3}(\.\d+)+$/i, '')   // 3.6.1·v0.1.39 같은 점 표기 버전
        .replace(/\s+v?\d{1,3}$/i, '')           // 끝자리 짧은 빌드 번호 (연도 2024는 보존)
        .replace(/[\s.,;:!?。？！]+$/, '')
        .trim()
        .slice(0, 60);
    } catch (e) { return ''; }
  }

  function appUrl(q) {
    return String(cfg.appSearchBase || CFG_DEFAULTS.appSearchBase) + encodeURIComponent(q);
  }

  // 앱 이름으로 볼 만한 선택인가: 한 줄·60자 이내·URL 아님·문장 종결부호로 끝나지 않음
  // 라틴 문자만으로 된 이름인가 — 한글·한자·가나·키릴·그리스·아랍·히브리·태국·데바나가리 문자가 섞이면 제외
  const NON_LATIN_RE = /[\u0370-\u03FF\u0400-\u052F\u0590-\u05FF\u0600-\u06FF\u0900-\u097F\u0E00-\u0E7F\u1100-\u11FF\u3040-\u30FF\u3130-\u318F\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7A3]/;
  function latinName(t) {
    try { return /[A-Za-z\u00C0-\u024F]/.test(t) && !NON_LATIN_RE.test(t); } catch (e) { return false; }
  }

  // 앱 이름으로 볼 만한 선택인가: 한 줄·60자 이내·URL 아님·문장 종결부호 없음·라틴 문자만
  function appShowable(text) {
    try {
      const t = String(text || '').trim();
      if (!t || t.length > 60 || /[\r\n]/.test(t)) return false;
      if (!latinName(t)) return false;
      if (normUrl(t)) return false;
      if (/[.!?。？！]$/.test(t)) return false;
      return !!appQuery(t);
    } catch (e) { return false; }
  }

  // 베어 도메인 허용 TLD (오탐 방지: v0.1.16·file.txt·node.js 제외용)
  const URL_TLDS = { com: 1, net: 1, org: 1, edu: 1, gov: 1, co: 1, io: 1, app: 1, dev: 1, ai: 1,
    me: 1, info: 1, biz: 1, xyz: 1, top: 1, site: 1, online: 1, store: 1, blog: 1, page: 1,
    cloud: 1, tech: 1, pro: 1, name: 1, tv: 1, cc: 1, mobi: 1, asia: 1, us: 1,
    kr: 1, jp: 1, cn: 1, uk: 1, de: 1, fr: 1, ru: 1, es: 1, it: 1, nl: 1, br: 1, in: 1,
    au: 1, ca: 1, ch: 1, se: 1, no: 1, fi: 1, dk: 1, pl: 1, tw: 1, hk: 1, sg: 1, th: 1,
    vn: 1, id: 1, my: 1, ph: 1, tr: 1, ae: 1, mx: 1, nz: 1 };

  // URL 판별: scheme(http/https)·www.·베어 도메인(host.TLD+허용 목록). 앞뒤 포장 문자 제거.
  function normUrl(text) {
    try {
      let u = String(text || '').trim().replace(/^[\(\[\{\<'"«¿¡]+/, '').replace(/[.,;:!?\)\]\}'"»]+$/, '');
      if (/\s/.test(u)) return '';
      if (/^https?:\/\//i.test(u)) return u;
      if (/^www\./i.test(u)) return 'https://' + u;
      const m = u.match(/^([a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+)((\/|\?|#)[^\s]*)?$/i);
      if (!m) return '';
      const tld = m[1].split('.').pop().toLowerCase();
      if (!URL_TLDS[tld]) return '';
      return 'https://' + u;
    } catch (e) { return ''; }
  }

  // 현재 선택 텍스트 + 화면 rect (input/textarea는 includeInputs일 때만, 비밀번호창은 제외)
  function readSelection() {
    try {
      const ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) {
        if (!cfg.includeInputs) return null;
        if (String(ae.type || '').toLowerCase() === 'password') return null;
        const start = ae.selectionStart, end = ae.selectionEnd;
        if (typeof start !== 'number' || typeof end !== 'number' || end <= start) return null;
        const text = String(ae.value || '').slice(start, end).trim();
        if (!text || text.length < cfg.minLength) return null;
        const r = ae.getBoundingClientRect();
        if (!r || (r.width === 0 && r.height === 0)) return null;
        return { text: text.slice(0, 2000), rect: r, input: true };
      }
      if (ae && ae.isContentEditable && !cfg.includeInputs) return null;
    } catch (e) {}
    try {
      const s = window.getSelection();
      if (!s || s.isCollapsed || s.rangeCount === 0) return null;
      const text = String(s.toString() || '').trim();
      if (!text || text.length < cfg.minLength) return null;
      const r = s.getRangeAt(0).getBoundingClientRect();
      if (!r || (r.width === 0 && r.height === 0)) return null;
      return { text: text.slice(0, 2000), rect: r };
    } catch (e) { return null; }
  }

  function hideBar() {
    try {
      const b = document.getElementById(BAR_ID);
      if (b) b.classList.remove('spop-open');
    } catch (e) {}
    pendingText = '';
  }

  function applyThemeToBar() {
    try {
      const b = document.getElementById(BAR_ID);
      if (!b) return;
      b.classList.remove('spop-light');
      b.classList.remove('spop-auto');
      if (cfg.theme === 'light') b.classList.add('spop-light');
      else if (cfg.theme === 'auto') b.classList.add('spop-auto');
    } catch (e) {}
  }

  function ensureBar() {
    let b = document.getElementById(BAR_ID);
    if (b) { applyThemeToBar(); return b; }
    b = document.createElement('div');
    b.id = BAR_ID;
    b.setAttribute('role', 'toolbar');
    // mousedown 기본 차단 → 버튼 클릭 시 선택영역 유지
    b.addEventListener('mousedown', (ev) => {
      try { ev.preventDefault(); } catch (e) {}
    });
    (document.body || document.documentElement).appendChild(b);
    applyThemeToBar();
    return b;
  }

  function buildBar(sel) {
    ensureStyle();
    pendingText = sel.text;
    const b = ensureBar();
    while (b.firstChild) b.removeChild(b.firstChild);
    b.classList.remove('spop-open');
    function addBtn(label, run, extra) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'spop-btn' + (extra ? ' ' + extra : '');
      btn.textContent = label;
      btn.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
        try { run(); } catch (e2) {}
        hideBar();
      });
      b.appendChild(btn);
      return btn;
    }

    const url = normUrl(pendingText);
    const mo = parseMoney(pendingText);
    const appOk = appShowable(pendingText);
    log('showBar: url=' + (url ? 'yes' : 'no') + ' len=' + pendingText.length);

    // 설정된 순서·표시 여부대로 버튼 구성
    const order = cfgOrder(cfg.buttonOrder);
    for (let i = 0; i < order.length; i++) {
      const key = order[i];
      if (key === 'copy') {
        if (!cfg.showCopy) continue;
        addBtn('복사', () => copyText(pendingText));
      } else if (key === 'move') {
        if (!cfg.showMove || !url) continue;
        addLink(b, 'spop-btn', '이동', url); // 진짜 링크 → 새탭
      } else if (key === 'search') {
        if (!cfg.showSearch) continue;
        addLink(b, 'spop-btn', '검색', searchUrl(pendingText)); // 진짜 링크 → 항상 새탭
      } else if (key === 'money') {
        if (!cfg.showMoney || !mo) continue;
        // 금액 선택이면 환율 변환 버튼 (라벨=결과, 클릭=복사)
        addBtn(moneyLabel(mo) || '환율…', () => {
          const l = moneyLabel(mo);
          if (l) copyText(l.replace(/^≈\s*/, ''));
          else flash('환율 확인 중…');
        }, 'spop-money');
        fetchRate(() => {
          try {
            const bar = document.getElementById(BAR_ID);
            if (bar && bar.classList.contains('spop-open')) {
              const btn = bar.querySelector('.spop-money');
              if (btn) btn.textContent = moneyLabel(mo) || btn.textContent;
            }
          } catch (e) {}
        });
      } else if (key === 'app') {
        if (!cfg.showApp || !appOk) continue;
        addLink(b, 'spop-btn', '앱 검색', appUrl(appQuery(pendingText))); // 진짜 링크 → 새탭
      }
    }
    if (cfg.showSettingsButton) {
      addBtn('⚙', openSettingsPanel, 'spop-gear'); // 설정 패널 열기
    }
    if (b.firstChild) b.classList.add('spop-open'); // 모두 끄면 빈 바를 띄우지 않음
    return b;
  }

  function showBar(sel) {
    showBarAt(sel, null, null);
  }

  function showBarAt(sel, px, py) {
    const b = buildBar(sel);
    const hasPointer = typeof px === 'number' && typeof py === 'number';
    const mode = cfg.position;
    if (mode === 'below') placeBarBelow(b, sel);
    else if (mode === 'selection') placeBarCenter(b, sel);
    else if (mode === 'pointer') {
      if (hasPointer) placeBarAtPointer(b, px, py);
      else placeBarCenter(b, sel);
    } else if (hasPointer) placeBarAtPointer(b, px, py); // auto
    else placeBarCenter(b, sel);
  }

  // 선택영역 위 중앙 배치, 위 공간 부족 시 아래로 (키보드 선택용)
  function placeBarCenter(b, sel) {
    try {
      b.style.left = '0px'; b.style.top = '0px';
      const bw = b.offsetWidth || 260, bh = b.offsetHeight || 36;
      const cx = sel.rect.left + sel.rect.width / 2;
      let lx = Math.max(4, Math.min(cx - bw / 2, window.innerWidth - bw - 8));
      let ly = sel.rect.top - bh - SHOW_BELOW_EDGE;
      if (ly < 4) ly = Math.min(sel.rect.bottom + SHOW_BELOW_EDGE, window.innerHeight - bh - 8);
      b.style.left = lx + 'px'; b.style.top = Math.max(4, ly) + 'px';
    } catch (e) { /* keep */ }
  }

  // 선택영역 아래 중앙 (position: below)
  function placeBarBelow(b, sel) {
    try {
      b.style.left = '0px'; b.style.top = '0px';
      const bw = b.offsetWidth || 260, bh = b.offsetHeight || 36;
      const cx = sel.rect.left + sel.rect.width / 2;
      const lx = Math.max(4, Math.min(cx - bw / 2, window.innerWidth - bw - 8));
      let ly = sel.rect.bottom + SHOW_BELOW_EDGE;
      if (ly + bh > window.innerHeight - 8) ly = sel.rect.top - bh - SHOW_BELOW_EDGE;
      ly = Math.max(4, Math.min(ly, window.innerHeight - bh - 8));
      b.style.left = lx + 'px'; b.style.top = ly + 'px';
    } catch (e) { /* keep */ }
  }

  // 복사 버튼 중심=포인터 바로 위 (마우스 드래그용. 넘침 시 화면 안으로만 클램프)
  function placeBarAtPointer(b, px, py) {
    try {
      b.style.left = '0px'; b.style.top = '0px';
      const bw = b.offsetWidth || 260, bh = b.offsetHeight || 36;
      let fx = 40; // 복사 버튼 중심 기본값
      try {
        const first = b.firstChild;
        if (first && first.offsetWidth) fx = 4 + first.offsetWidth / 2; // 바 padding 4px + 복사 절반
      } catch (e2) {}
      let lx = px - fx;
      let ly = py - bh - 8;
      lx = Math.max(4, Math.min(lx, window.innerWidth - bw - 8));
      if (ly < 4) {
        ly = py + 12;
        ly = Math.max(4, Math.min(ly, window.innerHeight - bh - 8));
      }
      b.style.left = lx + 'px'; b.style.top = ly + 'px';
    } catch (e) { /* keep */ }
  }

  // ===== ⚙ 설정 패널 =====
  let panelOpen = false;
  let settingsSaveTimer = 0;

  function panelEl(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function panelStatus(msg) {
    try {
      const s = document.getElementById('spop-cfg-status');
      if (!s) return;
      s.textContent = msg || '';
      clearTimeout(s.__t);
      if (msg) s.__t = setTimeout(() => { try { s.textContent = ''; } catch (e) {} }, 2200);
    } catch (e) {}
  }

  function settingsSaveNow() {
    clearTimeout(settingsSaveTimer);
    cfgSave((ok) => panelStatus(ok ? '저장됨' : '저장 실패'));
  }

  function settingsSaveSoon() {
    clearTimeout(settingsSaveTimer);
    settingsSaveTimer = setTimeout(() => {
      cfgSave((ok) => panelStatus(ok ? '저장됨' : '저장 실패'));
    }, 450);
  }

  function settingRow(label, hint) {
    const row = panelEl('div', 'spop-cfg-row');
    const lab = panelEl('div', 'spop-cfg-lab', label);
    if (hint) lab.appendChild(panelEl('span', 'spop-cfg-hint', hint));
    row.appendChild(lab);
    const ctl = panelEl('div', 'spop-cfg-ctl');
    row.appendChild(ctl);
    return { row: row, ctl: ctl };
  }

  function addCheckRow(parent, id, label, hint, get, set) {
    const o = settingRow(label, hint);
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.id = id;
    cb.checked = !!get();
    cb.addEventListener('change', () => { set(!!cb.checked); });
    o.ctl.appendChild(cb);
    parent.appendChild(o.row);
    return cb;
  }

  function addSelectRow(parent, id, label, hint, options, get, set) {
    const o = settingRow(label, hint);
    const sel = document.createElement('select');
    sel.id = id;
    for (let i = 0; i < options.length; i++) {
      const opt = document.createElement('option');
      opt.value = options[i][0];
      opt.textContent = options[i][1];
      sel.appendChild(opt);
    }
    sel.value = get();
    sel.addEventListener('change', () => { set(sel.value); });
    o.ctl.appendChild(sel);
    parent.appendChild(o.row);
    return sel;
  }

  function addNumberRow(parent, id, label, hint, min, max, get, set) {
    const o = settingRow(label, hint);
    const inp = document.createElement('input');
    inp.type = 'number';
    inp.id = id;
    inp.min = String(min);
    inp.max = String(max);
    inp.step = '1';
    inp.value = String(get());
    const push = () => { set(inp.value); };
    inp.addEventListener('input', push);
    inp.addEventListener('change', push);
    o.ctl.appendChild(inp);
    parent.appendChild(o.row);
    return inp;
  }

  function addTextRow(parent, id, label, hint, placeholder, get, set) {
    const o = settingRow(label, hint);
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.id = id;
    inp.placeholder = placeholder || '';
    inp.value = get() || '';
    inp.addEventListener('input', () => { set(inp.value); });
    o.ctl.appendChild(inp);
    parent.appendChild(o.row);
    return inp;
  }

  function syncCustomSearch() {
    try {
      const inp = document.getElementById('spop-cfg-custom-url');
      if (!inp) return;
      const off = cfg.searchEngine !== 'custom';
      inp.disabled = off;
      inp.style.opacity = off ? '0.45' : '1';
    } catch (e) {}
  }

  function setPanelCheck(id, v) {
    const e = document.getElementById(id);
    if (e) e.checked = !!v;
  }
  function setPanelValue(id, v) {
    const e = document.getElementById(id);
    if (e) e.value = v;
  }

  function renderOrderRows() {
    const wrap = document.getElementById('spop-cfg-order');
    if (!wrap) return;
    while (wrap.firstChild) wrap.removeChild(wrap.firstChild);
    cfg.buttonOrder = cfgOrder(cfg.buttonOrder);
    for (let i = 0; i < cfg.buttonOrder.length; i++) {
      (function (idx) {
        const key = cfg.buttonOrder[idx];
        const row = panelEl('div', 'spop-cfg-order-row');
        row.appendChild(panelEl('span', 'spop-cfg-order-name', BTN_LABELS[key] || key));
        const up = panelEl('button', 'spop-cfg-mini', '↑');
        up.type = 'button';
        up.title = '위로';
        up.disabled = idx === 0;
        up.addEventListener('click', () => {
          const a = cfg.buttonOrder;
          const t = a[idx - 1]; a[idx - 1] = a[idx]; a[idx] = t;
          settingsSaveNow();
          renderOrderRows();
        });
        const dn = panelEl('button', 'spop-cfg-mini', '↓');
        dn.type = 'button';
        dn.title = '아래로';
        dn.disabled = idx === cfg.buttonOrder.length - 1;
        dn.addEventListener('click', () => {
          const a = cfg.buttonOrder;
          const t = a[idx + 1]; a[idx + 1] = a[idx]; a[idx] = t;
          settingsSaveNow();
          renderOrderRows();
        });
        row.appendChild(up);
        row.appendChild(dn);
        wrap.appendChild(row);
      })(i);
    }
  }

  function settingsRefresh() {
    setPanelCheck('spop-cfg-show-copy', cfg.showCopy);
    setPanelCheck('spop-cfg-show-move', cfg.showMove);
    setPanelCheck('spop-cfg-show-search', cfg.showSearch);
    setPanelCheck('spop-cfg-show-money', cfg.showMoney);
    setPanelCheck('spop-cfg-show-app', cfg.showApp);
    setPanelCheck('spop-cfg-show-settings', cfg.showSettingsButton);
    setPanelValue('spop-cfg-engine', cfg.searchEngine);
    setPanelValue('spop-cfg-custom-url', cfg.customSearchUrl);
    setPanelValue('spop-cfg-app-base', cfg.appSearchBase);
    setPanelValue('spop-cfg-theme', cfg.theme);
    setPanelValue('spop-cfg-position', cfg.position);
    setPanelValue('spop-cfg-min-length', cfg.minLength);
    setPanelCheck('spop-cfg-include-inputs', cfg.includeInputs);
    setPanelValue('spop-cfg-rate-fallback', cfg.rateFallback);
    setPanelValue('spop-cfg-rate-hours', cfg.rateRefreshHours);
    syncCustomSearch();
    renderOrderRows();
  }

  function buildSettingsPanel() {
    let panel = document.getElementById(PANEL_ID);
    if (panel) return panel;

    panel = panelEl('div');
    panel.id = PANEL_ID;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Selection Popbar 설정');

    const card = panelEl('div', 'spop-cfg-card');
    card.addEventListener('click', (ev) => { try { ev.stopPropagation(); } catch (e) {} });
    panel.appendChild(card);

    // 헤더
    const hd = panelEl('div', 'spop-cfg-hd');
    const title = panelEl('div', 'spop-cfg-title', 'Selection Popbar 설정');
    title.appendChild(panelEl('span', 'spop-cfg-ver', ' v' + VERSION));
    hd.appendChild(title);
    const x = panelEl('button', 'spop-cfg-x', '×');
    x.type = 'button';
    x.title = '닫기 (Esc)';
    x.addEventListener('click', closeSettingsPanel);
    hd.appendChild(x);
    card.appendChild(hd);

    const body = panelEl('div', 'spop-cfg-body');
    card.appendChild(body);

    function section(t) {
      const sec = panelEl('div', 'spop-cfg-sec');
      sec.appendChild(panelEl('div', 'spop-cfg-sec-t', t));
      body.appendChild(sec);
      return sec;
    }

    // --- 버튼 ---
    const secBtn = section('버튼');
    addCheckRow(secBtn, 'spop-cfg-show-copy', '복사', '선택 텍스트를 클립보드로 복사합니다.',
      () => cfg.showCopy, (v) => { cfg.showCopy = v; settingsSaveNow(); });
    addCheckRow(secBtn, 'spop-cfg-show-move', '이동', '선택이 URL일 때만 표시됩니다.',
      () => cfg.showMove, (v) => { cfg.showMove = v; settingsSaveNow(); });
    addCheckRow(secBtn, 'spop-cfg-show-search', '검색', '선택 텍스트를 검색 엔진으로 검색합니다.',
      () => cfg.showSearch, (v) => { cfg.showSearch = v; settingsSaveNow(); });
    addCheckRow(secBtn, 'spop-cfg-show-money', '환율', '선택이 금액일 때만 표시됩니다.',
      () => cfg.showMoney, (v) => { cfg.showMoney = v; settingsSaveNow(); });
    addCheckRow(secBtn, 'spop-cfg-show-app', '앱 검색', '선택이 영문 앱 이름일 때만 표시됩니다.',
      () => cfg.showApp, (v) => { cfg.showApp = v; settingsSaveNow(); });

    const orderHead = settingRow('버튼 순서', '위/아래로 바 버튼의 순서를 바꿉니다. 끈 버튼은 표시되지 않습니다.');
    secBtn.appendChild(orderHead.row);
    const orderWrap = panelEl('div', 'spop-cfg-order');
    orderWrap.id = 'spop-cfg-order';
    secBtn.appendChild(orderWrap);

    addCheckRow(secBtn, 'spop-cfg-show-settings', '설정(⚙) 버튼', '바 오른쪽에 표시합니다. 끄면 ⌥⇧S 단축키로만 열 수 있습니다.',
      () => cfg.showSettingsButton, (v) => { cfg.showSettingsButton = v; settingsSaveNow(); });

    // --- 검색 ---
    const secSearch = section('검색');
    addSelectRow(secSearch, 'spop-cfg-engine', '검색 엔진', '검색 버튼이 사용할 엔진입니다.',
      [['duckduckgo', 'DuckDuckGo'], ['google', 'Google'], ['naver', '네이버'], ['bing', 'Bing'], ['custom', '직접 URL']],
      () => cfg.searchEngine, (v) => {
        cfg.searchEngine = v;
        syncCustomSearch();
        settingsSaveNow();
      });
    addTextRow(secSearch, 'spop-cfg-custom-url', '직접 URL', '검색어 자리에 {q}를 넣으세요. {q}가 없으면 끝에 붙입니다.',
      'https://example.com/search?q={q}', () => cfg.customSearchUrl,
      (v) => { cfg.customSearchUrl = String(v || '').trim().slice(0, 500); settingsSaveSoon(); });
    addTextRow(secSearch, 'spop-cfg-app-base', '앱 검색 URL', '선택한 앱 이름(인코딩)이 뒤에 붙는 주소입니다.',
      'https://example.com/search?q=', () => cfg.appSearchBase,
      (v) => { cfg.appSearchBase = String(v || '').trim().slice(0, 500); settingsSaveSoon(); });

    // --- 표시 ---
    const secDisp = section('표시');
    addSelectRow(secDisp, 'spop-cfg-theme', '바 테마', '플로팅 바의 색상입니다.',
      [['dark', '다크'], ['light', '라이트'], ['auto', '시스템 자동']],
      () => cfg.theme, (v) => { cfg.theme = v; applyThemeToBar(); settingsSaveNow(); });
    addSelectRow(secDisp, 'spop-cfg-position', '바 위치', '자동은 마우스 선택이면 포인터 위, 키보드 선택이면 선택 영역 위입니다.',
      [['auto', '자동'], ['pointer', '포인터 위'], ['selection', '선택 영역 위'], ['below', '선택 영역 아래']],
      () => cfg.position, (v) => { cfg.position = v; settingsSaveNow(); });
    addNumberRow(secDisp, 'spop-cfg-min-length', '최소 글자 수', '이보다 짧은 선택은 무시합니다. (1~2000)',
      1, 2000, () => cfg.minLength,
      (v) => { cfg.minLength = cfgClamp(v, CFG_DEFAULTS.minLength, 1, 2000); settingsSaveSoon(); });
    addCheckRow(secDisp, 'spop-cfg-include-inputs', '입력창 선택 포함', 'input·textarea·편집영역 안의 선택에도 바를 표시합니다. (비밀번호창 제외)',
      () => cfg.includeInputs, (v) => { cfg.includeInputs = v; settingsSaveNow(); });

    // --- 환율 ---
    const secRate = section('환율');
    addNumberRow(secRate, 'spop-cfg-rate-fallback', '폴백 환율', '실시간 환율을 받지 못했을 때 쓰는 값입니다. (원/USD)',
      500, 5000, () => cfg.rateFallback,
      (v) => { cfg.rateFallback = cfgClamp(v, CFG_DEFAULTS.rateFallback, 500, 5000); settingsSaveSoon(); });
    addNumberRow(secRate, 'spop-cfg-rate-hours', '갱신 주기', '환율을 다시 받아오는 주기입니다. (시간, 1~168)',
      1, 168, () => cfg.rateRefreshHours,
      (v) => { cfg.rateRefreshHours = cfgClamp(v, CFG_DEFAULTS.rateRefreshHours, 1, 168); settingsSaveSoon(); });
    secRate.appendChild(panelEl('div', 'spop-cfg-note',
      '환율은 frankfurter.app 무료 API에서 가져오며, 받아온 값은 이 사이트의 localStorage에 캐시됩니다.'));

    // --- 백업 ---
    const secIo = section('내보내기 / 가져오기');
    secIo.appendChild(panelEl('div', 'spop-cfg-note',
      '아래에 현재 설정이 JSON으로 표시됩니다. 복사해 보관하거나, 다른 브라우저·기기에서 붙여넣고 가져오기를 누르세요.'));
    const io = panelEl('div', 'spop-cfg-io');
    const ta = document.createElement('textarea');
    ta.className = 'spop-cfg-io-text';
    ta.id = 'spop-cfg-io';
    ta.spellcheck = false;
    ta.placeholder = '{\n  "theme": "dark"\n}';
    io.appendChild(ta);
    const ioFt = panelEl('div', 'spop-cfg-io-ft');
    const exp = panelEl('button', 'spop-cfg-btn', '내보내기');
    exp.type = 'button';
    exp.addEventListener('click', () => {
      try {
        ta.value = JSON.stringify(cfg, null, 2);
        ta.focus();
        ta.select();
        panelStatus('현재 설정을 표시했습니다');
      } catch (e) { panelStatus('내보내기 실패'); }
    });
    const imp = panelEl('button', 'spop-cfg-btn', '가져오기');
    imp.type = 'button';
    imp.addEventListener('click', () => {
      let parsed = null;
      try { parsed = JSON.parse(String(ta.value || '')); }
      catch (e) { panelStatus('JSON을 읽을 수 없습니다'); return; }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        panelStatus('설정 객체가 아닙니다');
        return;
      }
      cfg = cfgMerge(parsed);
      applyThemeToBar();
      settingsRefresh();
      settingsSaveNow();
      panelStatus('가져왔습니다');
    });
    ioFt.appendChild(exp);
    ioFt.appendChild(imp);
    io.appendChild(ioFt);
    secIo.appendChild(io);

    // 푸터
    const ft = panelEl('div', 'spop-cfg-ft');
    const status = panelEl('div', 'spop-cfg-status', '변경하면 자동으로 저장됩니다.');
    status.id = 'spop-cfg-status';
    ft.appendChild(status);
    const reset = panelEl('button', 'spop-cfg-btn spop-cfg-btn-danger', '초기화');
    reset.type = 'button';
    reset.addEventListener('click', () => {
      try {
        if (typeof confirm === 'function' && !confirm('모든 설정을 기본값으로 되돌릴까요?')) return;
      } catch (e) {}
      cfg = cfgDefaults();
      applyThemeToBar();
      settingsRefresh();
      settingsSaveNow();
      panelStatus('기본값으로 초기화했습니다');
    });
    const closeBtn = panelEl('button', 'spop-cfg-btn spop-cfg-btn-primary', '닫기');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', closeSettingsPanel);
    ft.appendChild(reset);
    ft.appendChild(closeBtn);
    card.appendChild(ft);

    panel.addEventListener('click', (ev) => {
      try { if (ev.target === panel) closeSettingsPanel(); } catch (e) {}
    });

    (document.body || document.documentElement).appendChild(panel);
    return panel;
  }

  function openSettingsPanel() {
    try {
      ensureStyle();
      const panel = buildSettingsPanel();
      settingsRefresh();
      panel.style.display = 'flex';
      panelOpen = true;
      try {
        const body = panel.querySelector('.spop-cfg-body');
        if (body) body.scrollTop = 0;
      } catch (e2) {}
      hideBar();
    } catch (e) {}
  }

  function closeSettingsPanel() {
    try {
      const panel = document.getElementById(PANEL_ID);
      if (panel) panel.style.display = 'none';
    } catch (e) {}
    panelOpen = false;
  }

  function refresh() {
    if (panelOpen) return;
    const sel = readSelection();
    if (sel) {
      log('refresh: new selection, show bar');
      showBar(sel);
    } else hideBar();
  }

  let selTimer = 0;
  let isDown = false; // 드래그 중 (mousedown~mouseup)
  let showTimer = 0; // mouseup 후 지연 표시 타이머
  let lastPX = 0, lastPY = 0; // 마지막 mouseup 포인터 좌표
  const SHOW_DELAY = 200;

  function clearShowTimer() {
    try { clearTimeout(showTimer); } catch (e) {}
  }

  function inUI(t) {
    try {
      const ids = [BAR_ID, PANEL_ID];
      for (let i = 0; i < ids.length; i++) {
        const n = document.getElementById(ids[i]);
        if (n && (n === t || n.contains(t))) return true;
      }
    } catch (e) {}
    return false;
  }

  function scheduleRefresh() {
    try {
      if (isDown || panelOpen) return; // 드래그 중·설정 패널 열림 시 selectionchange 무시
      clearTimeout(selTimer);
      selTimer = setTimeout(refresh, 200);
    } catch (e) {}
  }

  // mouseup 0.2초 후 표시 (포인터 기준 배치)
  function refreshMouse() {
    try {
      if (panelOpen) return;
      const sel = readSelection();
      if (sel) showBarAt(sel, lastPX, lastPY);
      else hideBar();
    } catch (e) {}
  }

  function init() {
    if (globalThis.__spopInit) { log('init skipped (dup)'); return; }
    globalThis.__spopInit = true;
    log('init');
    ensureStyle();
    try { fetchRate(); } catch (e) {} // 환율 예열 (24h 캐시)
    // 마우스 선택: mouseup 0.5초 후 포인터 기준 표시 (우리 UI 내 클릭은 제외)
    window.addEventListener('mouseup', (ev) => {
      try {
        isDown = false;
        if (inUI(ev.target)) return;
        lastPX = ev.clientX; lastPY = ev.clientY;
        hideBar();
        clearShowTimer();
        showTimer = setTimeout(refreshMouse, SHOW_DELAY);
        log('mouseup: show in ' + SHOW_DELAY + 'ms at ' + lastPX + ',' + lastPY);
      } catch (e) {}
    }, true);
    // 키보드 선택(Shift+방향키 등): selectionchange 디바운스
    document.addEventListener('selectionchange', scheduleRefresh);
    // 새 드래그 시작·스크롤·리사이즈·ESC → 숨김 (바 내부 클릭은 유지)
    window.addEventListener('mousedown', (ev) => {
      try {
        isDown = true;
        clearShowTimer(); // 예정된 표시 취소
        if (inUI(ev.target)) return;
        hideBar();
      } catch (e) {}
    }, true);
    window.addEventListener('touchstart', () => {
      try { isDown = true; clearShowTimer(); } catch (e) {}
    }, true);
    window.addEventListener('touchend', (ev) => {
      try {
        isDown = false;
        if (inUI(ev.target)) return;
        const t = ev.changedTouches && ev.changedTouches[0];
        if (t) { lastPX = t.clientX; lastPY = t.clientY; }
        hideBar();
        clearShowTimer();
        showTimer = setTimeout(refreshMouse, SHOW_DELAY);
      } catch (e) {}
    }, true);
    window.addEventListener('scroll', hideBar, true);
    window.addEventListener('resize', hideBar, true);
    window.addEventListener('keydown', (ev) => {
      try {
        const toggleKey = ev.altKey && ev.shiftKey && (ev.code === 'KeyS' || ev.key === 'S' || ev.key === 's');
        if (panelOpen) {
          if (ev.key === 'Escape') {
            try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
            closeSettingsPanel();
            return;
          }
          if (toggleKey) {
            try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
            closeSettingsPanel();
            return;
          }
          // 패널이 열린 동안 페이지 단축키(space·k 등)가 뒤에서 동작하지 않게 격리
          try { ev.stopPropagation(); } catch (e) {}
          return;
        }
        if (toggleKey) {
          try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {}
          openSettingsPanel();
          return;
        }
        if (ev.key === 'Escape') hideBar();
      } catch (e) {}
    }, true);
  }

  // 설정을 먼저 읽은 뒤 초기화 (GM.getValue는 비동기, 1.5초 내 응답 없으면 기본값)
  log('loaded, readyState=' + document.readyState);
  function start() { try { init(); } catch (e) {} }
  const readyP = document.readyState === 'loading'
    ? new Promise((res) => document.addEventListener('DOMContentLoaded', res, { once: true }))
    : Promise.resolve();
  Promise.all([readyP, cfgLoad()]).then(start, start);
  setTimeout(start, 4000); // 안전망 (중복 init은 가드로 무시)
})();
