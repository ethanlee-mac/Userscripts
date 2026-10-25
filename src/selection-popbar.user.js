// ==UserScript==
// @name         Selection Popbar (Safari)
// @namespace    safari-userscript-selection-popbar
// @version      0.1.39
// @description  텍스트 선택 시 PopClip식 플로팅 바: 복사·읽기·Duck·>>(번역·사전·앱 검색)
// @author       you
// @match        *://*/*
// @run-at       document-start
// @grant        none
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';
  if (globalThis.__spopLoaded) return;
  globalThis.__spopLoaded = true;

  const VERSION = '0.1.39';
  globalThis.__spopVersion = VERSION; // 콘솔에서 실행 중 버전 확인용
  const BAR_ID = 'spop-bar';
  const DROP_ID = 'spop-drop';
  const STYLE_ID = 'spop-style';
  const XLATE_ID = 'spop-xlate';
  const XLATE_MAX_BYTES = 450; // MyMemory 요청당 ~500바이트 제한 여유분
  const SHOW_BELOW_EDGE = 8;

  const CSS = '#' + BAR_ID + '{position:fixed;z-index:2147483647;display:none;' +
    'background:#1c1c1e;color:#fff;border:1px solid rgba(255,255,255,0.2);border-radius:999px;' +
    'box-shadow:0 8px 28px rgba(0,0,0,0.55);padding:4px;font-family:-apple-system,sans-serif;}' +
    '#' + BAR_ID + '.spop-open{display:flex;gap:2px;align-items:center;}' +
    '.spop-btn{background:transparent;color:#fff;border:none;border-radius:999px;' +
    'padding:6px 12px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap;' +
    'font-family:inherit;line-height:inherit;margin:0;-webkit-appearance:none;appearance:none;' +
    'text-decoration:none;display:inline-block;}' +
    '.spop-btn:hover{background:rgba(255,255,255,0.14);}' +
    // 사이트 CSS 누수 차단 (페이지 내 a:hover 색상 등이 우리 링크에 먹지 않게)
    '#spop-bar .spop-btn,#spop-bar .spop-btn:hover,#spop-bar .spop-btn:active,#spop-bar .spop-btn:visited,' +
    '#spop-drop .spop-btn,#spop-drop .spop-btn:hover,#spop-drop .spop-btn:active,#spop-drop .spop-btn:visited,' +
    '#spop-xlate .spop-btn,#spop-xlate .spop-btn:hover,#spop-xlate .spop-btn:active,#spop-xlate .spop-btn:visited' +
    '{color:#fff !important;text-decoration:none !important;}' +
    '#spop-bar .spop-btn:hover,#spop-drop .spop-btn:hover,#spop-xlate .spop-btn:hover' +
    '{background:rgba(255,255,255,0.14) !important;}' +
    '#' + DROP_ID + '{position:fixed;z-index:2147483647;display:none;min-width:130px;' +
    'background:#1c1c1e;color:#fff;border:1px solid rgba(255,255,255,0.2);border-radius:12px;' +
    'box-shadow:0 12px 40px rgba(0,0,0,0.55);padding:6px;font-family:-apple-system,sans-serif;' +
    'font-size:13px;}' +
    '#' + DROP_ID + '.spop-open{display:block;}' +
    '.spop-row{display:block;width:100%;box-sizing:border-box;text-align:left;border-radius:8px;}' +
    '#' + XLATE_ID + '{position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483647;display:none;' +
    'align-items:center;justify-content:center;background:rgba(0,0,0,0.45);' +
    'font-family:-apple-system,sans-serif;}' +
    '#' + XLATE_ID + '.spop-open{display:flex;}' +
    '.spop-card{width:min(420px,calc(100vw - 32px));max-height:min(440px,calc(100vh - 64px));' +
    'display:flex;flex-direction:column;background:#1c1c1e;color:#fff;' +
    'border:1px solid rgba(255,255,255,0.2);border-radius:16px;' +
    'box-shadow:0 20px 60px rgba(0,0,0,0.6);overflow:hidden;}' +
    '.spop-xhead{display:flex;align-items:center;justify-content:space-between;gap:8px;' +
    'padding:10px 8px 6px 12px;font-size:13px;font-weight:700;}' +
    '.spop-xsels{display:flex;gap:6px;align-items:center;min-width:0;flex-wrap:wrap;}' +
    '.spop-xsel{background:#2c2c2e;color:#fff;border:1px solid rgba(255,255,255,0.25);' +
    'border-radius:8px;padding:4px 6px;font-size:12px;font-weight:600;max-width:120px;}' +
    '.spop-xarrow{opacity:0.7;font-size:12px;}' +
    '.spop-xbody{padding:4px 16px 12px;font-size:14px;line-height:1.6;overflow:hidden;' +
    'display:flex;flex-direction:column;min-height:0;flex:1 1 auto;}' +
    '.spop-xlabel{font-size:11px;font-weight:700;opacity:0.55;margin:8px 0 4px;}' +
    '.spop-xorig{font-size:12px;line-height:1.5;opacity:0.65;max-height:90px;flex:0 0 auto;overflow-y:auto;' +
    'white-space:pre-wrap;word-break:break-word;}' +
    '.spop-xres{font-size:14px;line-height:1.6;white-space:pre-wrap;word-break:break-word;' +
    'flex:1 1 auto;min-height:40px;overflow-y:auto;}' +
    '.spop-xfoot{display:flex;gap:8px;justify-content:flex-end;padding:0 12px 12px;}';

  let pendingText = '';
  const xlateState = { text: '', src: 'auto', tgt: 'ko', done: '', mode: 'xlate' };
  let speaking = false;
  let speakFor = '';

  // 달러↔원 환율 (frankfurter 무료 API, 24h 캐시, 폴백 1400)
  let usdKrw = 0;
  const RATE_KEY = 'spop-usdkrw';
  const RATE_FALLBACK = 1400;

  function getRate() {
    if (usdKrw > 0) return usdKrw;
    try {
      const c = JSON.parse(localStorage.getItem(RATE_KEY) || 'null');
      if (c && c.rate > 0 && Date.now() - c.ts < 24 * 3600 * 1000) { usdKrw = c.rate; return usdKrw; }
    } catch (e) {}
    return RATE_FALLBACK;
  }

  function fetchRate(onDone) {
    try {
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

  // 선택 텍스트 읽기 (시스템 TTS. 짧은 문장용. 같은 선택 재클릭=중지)
  function pickVoice(lang) {
    try {
      const vs = (typeof speechSynthesis !== 'undefined' && speechSynthesis.getVoices()) || [];
      const want = lang === 'ko' ? 'ko' : 'en';
      for (let i = 0; i < vs.length; i++) {
        if (String(vs[i].lang || '').toLowerCase().indexOf(want) === 0) return vs[i];
      }
    } catch (e) {}
    return null;
  }

  function stopSpeak() {
    speaking = false;
    speakFor = '';
    try { if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel(); } catch (e) {}
  }

  function speakText(text) {
    try {
      if (typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') {
        flash('읽기 미지원'); return;
      }
      const t = String(text || '').slice(0, 2000);
      if (!t) return;
      try { speechSynthesis.cancel(); } catch (e) {}
      if (speaking && speakFor === t) { stopSpeak(); flash('중지됨'); return; }
      const lang = detectLang(t);
      // 긴 글은 문장 단위로 끊어 순차 재생 (Safari 장문 끊김 대응)
      const chunks = t.match(/[^.!?。！？\n]{1,800}[.!?。！？\n\s]*|.+/g) || [t];
      speaking = true;
      speakFor = t;
      flash(lang === 'ko' ? '읽는 중…' : 'Reading…');
      let i = 0;
      const next = () => {
        if (!speaking) return;
        if (i >= chunks.length) { stopSpeak(); return; }
        try {
          const u = new SpeechSynthesisUtterance(chunks[i++]);
          u.lang = lang === 'ko' ? 'ko-KR' : 'en-US';
          u.rate = 1;
          const v = pickVoice(lang);
          if (v) u.voice = v;
          u.onend = next;
          u.onerror = () => { stopSpeak(); };
          speechSynthesis.speak(u);
        } catch (e) { stopSpeak(); }
      };
      next();
      log('speak start: lang=' + lang + ' chunks=' + chunks.length);
    } catch (e) { try { flash('읽기 실패'); } catch (e2) {} }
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

  function duckUrl() {
    return 'https://duckduckgo.com/?q=' + encodeURIComponent(pendingText.slice(0, 500));
  }

  // ---- 앱 이름 검색 (>> 드롭다운) ----
  const APP_SEARCH_BASE = 'https://appstorrent.ru/?do=search&subaction=search&story=';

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
    return APP_SEARCH_BASE + encodeURIComponent(q);
  }

  // 앱 이름으로 볼 만한 선택인가: 한 줄·60자 이내·URL 아님·문장 종결부호로 끝나지 않음
  function appShowable(text) {
    try {
      const t = String(text || '').trim();
      if (!t || t.length > 60 || /[\r\n]/.test(t)) return false;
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

  // >> 오버플로: 번역…·사전(한 줄·40자 이내)·앱 검색(한 줄·60자 이내, URL·문장 제외)
  function dropItems() {
    const t = pendingText;
    if (!t) return [];
    const items = [
      { label: '번역…', run: () => openXlate(t) },
    ];
    if (dictShowable(t)) items.push({ label: '사전', run: () => openDict(t) });
    if (appShowable(t)) items.push({ label: '앱 검색', url: appUrl(appQuery(t)) });
    return items;
  }

  function dictShowable(text) {
    try {
      const t = String(text || '').trim();
      return !!t && t.length <= 40 && !/[\r\n]/.test(t);
    } catch (e) { return false; }
  }

  // 원문 언어 판정 (문자 체계 다수결. MyMemory는 langpair 원본 명시 필수라 로컬 판정)
  // MyMemory langpair용 언어 목록 (2자 ISO·RFC3066)
  const XLATE_LANGS = [
    { code: 'ko', label: '한국어' },
    { code: 'en', label: '영어' },
    { code: 'ja', label: '일본어' },
    { code: 'zh-CN', label: '중국어(간체)' },
    { code: 'zh-TW', label: '중국어(번체)' },
    { code: 'ru', label: '러시아어' },
    { code: 'de', label: '독일어' },
    { code: 'fr', label: '프랑스어' },
    { code: 'es', label: '스페인어' },
    { code: 'it', label: '이탈리아어' },
    { code: 'pt', label: '포르투갈어' },
    { code: 'nl', label: '네덜란드어' },
    { code: 'vi', label: '베트남어' },
    { code: 'th', label: '태국어' },
    { code: 'id', label: '인도네시아어' },
    { code: 'tr', label: '터키어' },
    { code: 'pl', label: '폴란드어' },
    { code: 'uk', label: '우크라이나어' },
    { code: 'ar', label: '아랍어' },
    { code: 'hi', label: '힌디어' },
    { code: 'sv', label: '스웨덴어' },
    { code: 'cs', label: '체코어' },
    { code: 'ro', label: '루마니아어' },
    { code: 'el', label: '그리스어' },
    { code: 'he', label: '히브리어' },
  ];

  function detectLang(text) {
    try {
      const s = String(text);
      const count = (re) => (s.match(re) || []).length;
      const ko = count(/[\uAC00-\uD7A3\u3131-\u318E\u1100-\u11FF]/g);
      const ru = count(/[\u0400-\u04FF\u0500-\u052F]/g);
      const kana = count(/[\u3040-\u309F\u30A0-\u30FF]/g);
      const han = count(/[\u4E00-\u9FFF\u3400-\u4DBF]/g);
      const cands = [
        ['ko', ko],
        ['ru', ru],
        ['ja', kana > 0 ? kana + han : 0],
        ['zh-CN', kana > 0 ? 0 : han],
      ];
      let best = 'en', bestN = 0;
      for (let i = 0; i < cands.length; i++) {
        if (cands[i][1] > bestN) { best = cands[i][0]; bestN = cands[i][1]; }
      }
      return best;
    } catch (e) { return 'en'; }
  }

  // 현재 선택 텍스트 + 화면 rect (input/textarea·비밀번호창은 제외)
  function readSelection() {
    try {
      const ae = document.activeElement;
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return null;
    } catch (e) {}
    try {
      const s = window.getSelection();
      if (!s || s.isCollapsed || s.rangeCount === 0) return null;
      const text = String(s.toString() || '').trim();
      if (!text) return null;
      const r = s.getRangeAt(0).getBoundingClientRect();
      if (!r || (r.width === 0 && r.height === 0)) return null;
      return { text: text.slice(0, 2000), rect: r };
    } catch (e) { return null; }
  }

  function closeDrop() {
    try {
      const d = document.getElementById(DROP_ID);
      if (d) { d.classList.remove('spop-open'); d.__for = null; }
    } catch (e) {}
  }

  // >> 드롭다운: 바 아래 레이어. 아래 넘치면 위로. 항목 없으면 열지 않음.
  function toggleDrop(anchor) {
    ensureStyle();
    log('>> click, pending len=' + (pendingText && pendingText.length || 0));
    if (!pendingText) return;
    const items = dropItems();
    log('drop items=' + items.length);
    if (!items.length) return;
    let d = document.getElementById(DROP_ID);
    if (!d) {
      d = document.createElement('div');
      d.id = DROP_ID;
      d.setAttribute('role', 'menu');
      // mousedown 차단 → 선택영역 유지
      d.addEventListener('mousedown', (ev) => {
        try { ev.preventDefault(); } catch (e) {}
      });
      (document.body || document.documentElement).appendChild(d);
    }
    if (d.__for === anchor && d.classList.contains('spop-open')) { closeDrop(); return; }
    while (d.firstChild) d.removeChild(d.firstChild);
    items.forEach((it) => {
      if (it.url) { addLink(d, 'spop-btn spop-row', it.label, it.url); return; }
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'spop-btn spop-row';
      btn.textContent = it.label;
      btn.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
        log('drop item click:', it.label);
        try { it.run(); } catch (err) { log('drop run ERROR:', err && err.message || err); }
        hideBar();
      });
      d.appendChild(btn);
    });
    d.classList.add('spop-open');
    // >> 버튼 바로 아래, 좌측 정렬. 아래 넘치면 바 위로.
    try {
      d.style.left = '0px'; d.style.top = '0px';
      const ar = anchor.getBoundingClientRect();
      const dw = d.offsetWidth || 140, dh = d.offsetHeight || 80;
      const lx = Math.max(4, Math.min(ar.left, window.innerWidth - dw - 8));
      const b = document.getElementById(BAR_ID);
      const br = b ? b.getBoundingClientRect() : ar;
      let ly = br.bottom + 6;
      if (ly + dh > window.innerHeight - 4) ly = Math.max(4, br.top - dh - 6);
      d.style.left = lx + 'px'; d.style.top = ly + 'px';
    } catch (e) { /* keep */ }
    d.__for = anchor;
  }

  function byteLen(s) {
    try { return new TextEncoder().encode(s).length; }
    catch (e) { return String(s).length * 3; }
  }

  // 제한 초과 단일 문장 강제 절단 (문자 단위 바이트 누적)
  function splitLong(s) {
    const parts = [];
    let cur = '', curB = 0;
    for (const ch of String(s)) {
      const b = byteLen(ch);
      if (curB + b > XLATE_MAX_BYTES && cur) { parts.push(cur); cur = ''; curB = 0; }
      cur += ch; curB += b;
    }
    if (cur) parts.push(cur);
    return parts.length ? parts : [s];
  }

  // MyMemory 요청당 ~500바이트 제한 → 문장 단위로 묶어 순차 호출
  function xlateChunks(text) {
    const chunks = [];
    let cur = '';
    const sents = String(text).match(/[^.!?。！？\n]+[.!?。！？\n\s]*|.+/g) || [text];
    sents.forEach((s) => {
      if (byteLen(s) > XLATE_MAX_BYTES) {
        if (cur) { chunks.push(cur); cur = ''; }
        splitLong(s).forEach((p) => chunks.push(p));
        return;
      }
      if (byteLen(cur + s) > XLATE_MAX_BYTES) { chunks.push(cur); cur = s; }
      else cur += s;
    });
    if (cur) chunks.push(cur);
    return chunks.length ? chunks : [text];
  }

  function xlateOne(chunk, pair) {
    const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(chunk) +
      '&langpair=' + pair;
    if (typeof fetch !== 'function') return Promise.reject(new Error('fetch 없음'));
    return fetch(url).then((res) => {
      log('xlate http:', res.status, pair);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then((data) => {
      const t = data && data.responseData && data.responseData.translatedText;
      if (typeof t !== 'string' || !t) throw new Error('응답 이상');
      if (/^MYMEMORY WARNING/i.test(t) || /^QUERY LENGTH LIMIT/i.test(t) || /^INVALID/i.test(t)) {
        throw new Error(t.slice(0, 80));
      }
      log('xlate ok, out chars=' + t.length);
      return t;
    });
  }

  function googleUrl(text, tl) {
    return 'https://translate.google.com/?sl=auto&tl=' + tl + '&text=' +
      encodeURIComponent(String(text).slice(0, 2000)) + '&op=translate';
  }

  function stripHtml(h) {
    try {
      const tmp = document.createElement('div');
      tmp.innerHTML = h;
      return (tmp.textContent || '').replace(/\s+/g, ' ').trim();
    } catch (e) { return String(h).replace(/<[^>]*>/g, '').trim(); }
  }

  // Wiktionary 조회용 키 별칭 + 모국어판 호스트 (en판에 해당 언어 섹션 없을 때)
  function wikiKeysFor(lang) {
    if (lang === 'zh-CN') return ['zh-CN', 'zh', 'cmn'];
    return [lang];
  }

  const WIKI_HOST = { ko: 'ko', ja: 'ja', 'zh-CN': 'zh', ru: 'ru' };

  // Wiktionary 정의 → 순수 텍스트 (품사 최대 3·뜻 최대 3)
  function dictTextFromWiki(data, langs) {
    if (!data || typeof data !== 'object') throw new Error('응답 이상');
    const keys = Object.keys(data);
    if (!keys.length) throw new Error('항목 없음');
    const tryList = (langs && langs.length ? langs : []).concat(['en']);
    let pick = '';
    for (let i = 0; i < tryList.length; i++) {
      if (keys.indexOf(tryList[i]) !== -1) { pick = tryList[i]; break; }
    }
    if (!pick) pick = keys[0];
    const first = langs && langs[0];
    const entries = data[pick] || [];
    const lines = [];
    for (let i = 0; i < entries.length && lines.length < 12; i++) {
      const pos = entries[i] && entries[i].partOfSpeech;
      const defs = (entries[i] && entries[i].definitions) || [];
      const senses = [];
      for (let j = 0; j < defs.length && senses.length < 3; j++) {
        const d = stripHtml(defs[j] && defs[j].definition || '');
        if (d) senses.push((senses.length + 1) + '. ' + d);
      }
      if (senses.length) {
        lines.push((pos ? '[' + pos + ']' : '[?]') + (pick !== first ? ' (' + pick + ')' : ''));
        for (let k = 0; k < senses.length; k++) lines.push(senses[k]);
      }
    }
    if (!lines.length) throw new Error('뜻풀이 없음');
    return lines.join('\n');
  }

  function fetchWikiOn(host, word, langs) {
    const url = 'https://' + host + '.wiktionary.org/api/rest_v1/page/definition/' + encodeURIComponent(String(word).trim());
    if (typeof fetch !== 'function') return Promise.reject(new Error('fetch 없음'));
    return fetch(url).then((res) => {
      log('dict wiki http:', host, res.status);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then((data) => dictTextFromWiki(data, langs));
  }

  function dictTextFromDev(data) {
    if (!Array.isArray(data) || !data.length) throw new Error('응답 이상');
    const entry = data[0];
    const lines = [];
    const meanings = entry.meanings || [];
    for (let i = 0; i < meanings.length && lines.length < 12; i++) {
      const pos = meanings[i] && meanings[i].partOfSpeech;
      const defs = (meanings[i] && meanings[i].definitions) || [];
      const senses = [];
      for (let j = 0; j < defs.length && senses.length < 3; j++) {
        const d = String((defs[j] && defs[j].definition) || '').trim();
        if (d) senses.push((senses.length + 1) + '. ' + d);
      }
      if (senses.length) {
        lines.push(pos ? '[' + pos + ']' : '[?]');
        for (let k = 0; k < senses.length; k++) lines.push(senses[k]);
      }
    }
    if (!lines.length) throw new Error('뜻풀이 없음');
    const head = entry.word + (entry.phonetic ? ' ' + entry.phonetic : '');
    return head + '\n' + lines.join('\n');
  }

  function fetchDev(word) {
    const url = 'https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(String(word).trim());
    if (typeof fetch !== 'function') return Promise.reject(new Error('fetch 없음'));
    return fetch(url).then((res) => {
      log('dict dev http:', res.status);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(dictTextFromDev);
  }

  function runDict() {
    const x = document.getElementById(XLATE_ID);
    if (!x) { log('runDict: no layer'); return; }
    const text = xlateState.text;
    if (!text) { log('runDict: empty text'); return; }
    let src = xlateState.src;
    const isAuto = (!src || src === 'auto');
    if (isAuto) src = detectLang(text);
    const res = x.querySelector('.spop-xres');
    log('runDict start: lang=' + src + ' len=' + text.length);
    showDetected(x, src, isAuto);
    if (res) res.textContent = '찾는 중…';
    xlateState.done = '';
    const langs = wikiKeysFor(src);
    const host = WIKI_HOST[src] || 'en';
    const ok = (t) => {
      if (!x.classList.contains('spop-open')) { log('runDict: closed, abort'); return; }
      xlateState.done = t;
      if (res) res.textContent = t;
      log('runDict done, out len=' + t.length);
    };
    const failed = () => {
      if (!x.classList.contains('spop-open')) return;
      if (res) res.textContent = '사전 실패 (항목 없음·네트워크 가능). 하단 링크로 Wiktionary에서 확인.';
    };
    let p = fetchWikiOn('en', text, langs);
    if (host !== 'en') p = p.catch(() => fetchWikiOn(host, text, langs));
    if (src !== 'ko') p = p.catch(() => fetchWikiOn('ko', text, ['ko'])); // 한국어 풀이 우선
    if (src === 'en') p = p.catch(() => fetchDev(text));
    p.then(ok, (err) => {
      log('runDict ERROR:', err && err.message || err);
      failed();
    });
  }

  function openDict(text) {
    log('openDict, len=' + (text && text.length || 0));
    ensureStyle();
    const x = ensureXlate();
    xlateState.mode = 'dict';
    xlateState.text = text;
    xlateState.src = 'auto';
    xlateState.done = '';
    try {
      x.querySelector('.spop-xsels').style.display = '';
      x.querySelector('.spop-xsrc').value = 'auto';
      const arr = x.querySelector('.spop-xarrow');
      if (arr) arr.style.display = 'none';
      const tg = x.querySelector('.spop-xtgt');
      if (tg) tg.style.display = 'none';
      const labels = x.querySelectorAll('.spop-xlabel');
      if (labels[0]) labels[0].textContent = '단어';
      if (labels[1]) labels[1].textContent = '뜻풀이';
      x.querySelector('.spop-xorig').textContent = text;
      x.querySelector('.spop-xres').textContent = '찾는 중…';
      const gl = x.querySelector('.spop-xgoog');
      if (gl) {
        gl.textContent = 'Wiktionary에서 열기';
        gl.href = 'https://ko.wiktionary.org/wiki/' + encodeURIComponent(String(text).trim());
      }
    } catch (err) { log('openDict render ERROR:', err && err.message || err); }
    x.classList.add('spop-open');
    log('openDict: layer shown');
    runDict();
  }

  function ensureXlate() {
    let x = document.getElementById(XLATE_ID);
    if (x) return x;
    log('build layer');
    x = document.createElement('div');
    x.id = XLATE_ID;
    // 배경 클릭 시 닫힘 (카드 안 mousedown은 막지 않음 → select 정상 동작)
    x.addEventListener('click', (ev) => {
      try { if (ev.target === x) closeXlate(); } catch (e) {}
    });
    const card = document.createElement('div');
    card.className = 'spop-card';
    const head = document.createElement('div');
    head.className = 'spop-xhead';
    const titleWrap = document.createElement('div');
    titleWrap.className = 'spop-xsels';
    const srcSel = document.createElement('select');
    srcSel.className = 'spop-xsel spop-xsrc';
    const auto = document.createElement('option');
    auto.value = 'auto';
    auto.className = 'spop-xauto';
    auto.textContent = '자동감지';
    srcSel.appendChild(auto);
    XLATE_LANGS.forEach((L) => {
      const o = document.createElement('option');
      o.value = L.code;
      o.textContent = L.label;
      srcSel.appendChild(o);
    });
    srcSel.value = 'auto';
    srcSel.addEventListener('change', () => {
      xlateState.src = srcSel.value;
      log('src change:', xlateState.src);
      if (xlateState.mode === 'dict') runDict();
      else runXlate();
    });
    const arrow = document.createElement('span');
    arrow.className = 'spop-xarrow';
    arrow.textContent = '→';
    const tgtSel = document.createElement('select');
    tgtSel.className = 'spop-xsel spop-xtgt';
    XLATE_LANGS.forEach((L) => {
      const o = document.createElement('option');
      o.value = L.code;
      o.textContent = L.label;
      tgtSel.appendChild(o);
    });
    tgtSel.value = 'ko';
    tgtSel.addEventListener('change', () => {
      xlateState.tgt = tgtSel.value;
      log('tgt change:', xlateState.tgt);
      if (xlateState.mode === 'dict') runDict();
      else runXlate();
    });
    titleWrap.appendChild(srcSel);
    titleWrap.appendChild(arrow);
    titleWrap.appendChild(tgtSel);
    head.appendChild(titleWrap);
    const xc = document.createElement('button');
    xc.type = 'button';
    xc.className = 'spop-btn';
    xc.textContent = '닫기';
    xc.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
      closeXlate();
    });
    head.appendChild(xc);
    const body = document.createElement('div');
    body.className = 'spop-xbody';
    const origLabel = document.createElement('div');
    origLabel.className = 'spop-xlabel';
    origLabel.textContent = '원문';
    const orig = document.createElement('div');
    orig.className = 'spop-xorig';
    const resLabel = document.createElement('div');
    resLabel.className = 'spop-xlabel';
    resLabel.textContent = '번역문';
    const res = document.createElement('div');
    res.className = 'spop-xres';
    body.appendChild(origLabel);
    body.appendChild(orig);
    body.appendChild(resLabel);
    body.appendChild(res);
    const foot = document.createElement('div');
    foot.className = 'spop-xfoot';
    const cp = document.createElement('button');
    cp.type = 'button';
    cp.className = 'spop-btn';
    cp.textContent = '복사';
    cp.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
      if (!xlateState.done) { flash('번역 결과가 없음'); return; }
      copyText(xlateState.done);
    });
    const gl = document.createElement('a');
    gl.className = 'spop-btn spop-xgoog';
    gl.textContent = '구글에서 열기';
    gl.target = '_blank';
    gl.rel = 'noopener';
    foot.appendChild(cp);
    foot.appendChild(gl);
    card.appendChild(head);
    card.appendChild(body);
    card.appendChild(foot);
    x.appendChild(card);
    (document.body || document.documentElement).appendChild(x);
    return x;
  }

  function closeXlate() {
    try {
      const x = document.getElementById(XLATE_ID);
      if (x) x.classList.remove('spop-open');
    } catch (e) {}
  }

  // 자동감지 옵션에 감지 결과 표시: 자동감지 (중국어)
  function showDetected(x, src, isAuto) {
    try {
      const autoOpt = x.querySelector('.spop-xauto');
      if (!autoOpt) return;
      let autoLabel = '자동감지';
      if (isAuto) {
        for (let i = 0; i < XLATE_LANGS.length; i++) {
          if (XLATE_LANGS[i].code === src) { autoLabel += ' (' + XLATE_LANGS[i].label + ')'; break; }
        }
      }
      autoOpt.textContent = autoLabel;
    } catch (e) {}
  }

  function runXlate() {
    const x = document.getElementById(XLATE_ID);
    if (!x) { log('runXlate: no layer'); return; }
    const text = xlateState.text;
    if (!text) { log('runXlate: empty text'); return; }
    let src = xlateState.src;
    const auto = (src === 'auto');
    if (auto) src = detectLang(text);
    const tgt = xlateState.tgt;
    const pair = src + '|' + tgt;
    const res = x.querySelector('.spop-xres');
    const gl = x.querySelector('.spop-xgoog');
    log('runXlate start: pair=' + pair + ' len=' + text.length);
    showDetected(x, src, auto);
    if (gl) gl.href = googleUrl(text, tgt);
    if (src === tgt) {
      xlateState.done = text; // 같은 언어 → 원문 그대로
      if (res) res.textContent = text;
      log('runXlate: same lang, echo');
      return;
    }
    xlateState.done = '';
    if (res) res.textContent = '번역 중…';
    const chunks = xlateChunks(text);
    log('runXlate: chunks=' + chunks.length);
    const acc = [];
    (function next(i) {
      if (i >= chunks.length) {
        xlateState.done = acc.join('');
        if (res) res.textContent = xlateState.done;
        log('runXlate done, out len=' + xlateState.done.length);
        return;
      }
      xlateOne(chunks[i], pair).then((t) => {
        if (!x.classList.contains('spop-open')) { log('runXlate: closed, abort'); return; }
        acc.push(t);
        if (res) res.textContent = '번역 중… (' + (i + 1) + '/' + chunks.length + ')';
        next(i + 1);
      }, (err) => {
        if (!x.classList.contains('spop-open')) return;
        log('runXlate ERROR:', err && err.message || err);
        if (res) res.textContent = '번역 실패 (네트워크·CSP 차단·일일 한도 가능). 하단 ‘구글에서 열기’로 확인.';
      });
    })(0);
  }

  function openXlate(text) {
    log('openXlate, len=' + (text && text.length || 0));
    ensureStyle();
    const x = ensureXlate();
    xlateState.mode = 'xlate';
    xlateState.text = text;
    xlateState.src = 'auto';
    xlateState.tgt = 'ko';
    xlateState.done = '';
    try {
      x.querySelector('.spop-xsels').style.display = '';
      const arr = x.querySelector('.spop-xarrow');
      if (arr) arr.style.display = '';
      const tg = x.querySelector('.spop-xtgt');
      if (tg) tg.style.display = '';
      const labels = x.querySelectorAll('.spop-xlabel');
      if (labels[0]) labels[0].textContent = '원문';
      if (labels[1]) labels[1].textContent = '번역문';
      x.querySelector('.spop-xsrc').value = 'auto';
      x.querySelector('.spop-xtgt').value = 'ko';
      x.querySelector('.spop-xorig').textContent = text;
      x.querySelector('.spop-xres').textContent = '번역 중…';
      const gl = x.querySelector('.spop-xgoog');
      if (gl) gl.textContent = '구글에서 열기';
    } catch (err) { log('openXlate render ERROR:', err && err.message || err); }
    x.classList.add('spop-open');
    log('openXlate: layer shown');
    try {
      const cs = window.getComputedStyle(x);
      const r = x.getBoundingClientRect();
      log('layer check: display=' + cs.display + ' visibility=' + cs.visibility +
        ' rect=' + [r.left, r.top, r.width, r.height].join(','));
    } catch (err) { log('layer check ERROR:', err && err.message || err); }
    runXlate();
  }

  function hideBar() {
    try {
      const b = document.getElementById(BAR_ID);
      if (b) b.classList.remove('spop-open');
    } catch (e) {}
    closeDrop();
    pendingText = '';
  }

  function ensureBar() {
    let b = document.getElementById(BAR_ID);
    if (b) return b;
    b = document.createElement('div');
    b.id = BAR_ID;
    b.setAttribute('role', 'toolbar');
    // mousedown 기본 차단 → 버튼 클릭 시 선택영역 유지
    b.addEventListener('mousedown', (ev) => {
      try { ev.preventDefault(); } catch (e) {}
    });
    (document.body || document.documentElement).appendChild(b);
    return b;
  }

  function buildBar(sel) {
    ensureStyle();
    pendingText = sel.text;
    const b = ensureBar();
    while (b.firstChild) b.removeChild(b.firstChild);
    function addBtn(label, run) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'spop-btn';
      btn.textContent = label;
      btn.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
        try { run(); } catch (e2) {}
        hideBar();
      });
      b.appendChild(btn);
      return btn;
    }
    addBtn('복사', () => copyText(pendingText));
    const url = normUrl(pendingText);
    log('showBar: url=' + (url ? 'yes' : 'no') + ' len=' + pendingText.length);
    if (url) addLink(b, 'spop-btn', '이동', url); // URL이면 이동 추가 (진짜 링크 → 새탭)
    addLink(b, 'spop-btn', '검색', duckUrl()); // 진짜 링크 → 항상 새탭, 현재 페이지 불변
    // 금액 선택이면 환율 변환 버튼 (라벨=결과, 클릭=복사)
    const mo = parseMoney(pendingText);
    if (mo) {
      const mb = addBtn(moneyLabel(mo) || '환율…', () => {
        const l = moneyLabel(mo);
        if (l) copyText(l.replace(/^≈\s*/, ''));
        else flash('환율 확인 중…');
      });
      mb.classList.add('spop-money');
      fetchRate(() => {
        try {
          const bar = document.getElementById(BAR_ID);
          if (bar && bar.classList.contains('spop-open')) {
            const btn = bar.querySelector('.spop-money');
            if (btn) btn.textContent = moneyLabel(mo) || btn.textContent;
          }
        } catch (e) {}
      });
    }
    addBtn('읽기', () => speakText(pendingText));
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'spop-btn';
    more.textContent = '>>';
    more.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
      toggleDrop(more); // 바 유지, 아래 드롭다운만 토글
    });
    b.appendChild(more);
    b.classList.add('spop-open');
    return b;
  }

  function showBar(sel) {
    placeBarCenter(buildBar(sel), sel);
  }

  function showBarAt(sel, px, py) {
    placeBarAtPointer(buildBar(sel), px, py);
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

  function refresh() {
    const sel = readSelection();
    if (sel) {
      try {
        // 번역 레이어가 열려 있고 같은 선택이면 우리 UI 클릭 여파 → 레이어 유지
        const x = document.getElementById(XLATE_ID);
        if (x && x.classList.contains('spop-open') && sel.text === xlateState.text) {
          log('refresh: same selection, keep layer');
          return;
        }
      } catch (e) {}
      log('refresh: new selection, show bar');
      closeXlate();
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
      const b = document.getElementById(BAR_ID);
      if (b && (b === t || b.contains(t))) return true;
      const d = document.getElementById(DROP_ID);
      if (d && (d === t || d.contains(t))) return true;
      const x = document.getElementById(XLATE_ID);
      if (x && (x === t || x.contains(t))) return true;
    } catch (e) {}
    return false;
  }

  function scheduleRefresh() {
    try {
      if (isDown) return; // 드래그 중 selectionchange 무시
      clearTimeout(selTimer);
      selTimer = setTimeout(refresh, 200);
    } catch (e) {}
  }

  // mouseup 0.5초 후 표시 (포인터 기준 배치)
  function refreshMouse() {
    try {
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
    // 새 드래그 시작·스크롤·리사이즈·ESC → 숨김 (바·드롭다운·레이어 내 클릭은 유지)
    window.addEventListener('mousedown', (ev) => {
      try {
        isDown = true;
        clearShowTimer(); // 예정된 표시 취소
        if (inUI(ev.target)) return;
        stopSpeak(); // 새 선택 시작 → 읽기 중지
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
        if (ev.key === 'Escape') { hideBar(); closeXlate(); stopSpeak(); }
      } catch (e) {}
    }, true);
  }

  log('loaded, readyState=' + document.readyState);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
    setTimeout(() => { try { init(); } catch (e) {} }, 3000);
  } else {
    init();
  }
})();
