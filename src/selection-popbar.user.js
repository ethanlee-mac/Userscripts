// ==UserScript==
// @name         Selection Popbar (Safari)
// @namespace    safari-userscript-selection-popbar
// @version      0.1.40
// @description  텍스트 선택 시 PopClip식 플로팅 바: 복사·검색(Duck)·읽기·앱 검색·환율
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

  const VERSION = '0.1.40';
  globalThis.__spopVersion = VERSION; // 콘솔에서 실행 중 버전 확인용
  const BAR_ID = 'spop-bar';
  const STYLE_ID = 'spop-style';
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
    '#spop-bar .spop-btn,#spop-bar .spop-btn:hover,#spop-bar .spop-btn:active,#spop-bar .spop-btn:visited' +
    '{color:#fff !important;text-decoration:none !important;}' +
    '#spop-bar .spop-btn:hover' +
    '{background:rgba(255,255,255,0.14) !important;}';

  let pendingText = '';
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

  // ---- 앱 이름 검색 (바 직접 버튼) ----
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

  function hideBar() {
    try {
      const b = document.getElementById(BAR_ID);
      if (b) b.classList.remove('spop-open');
    } catch (e) {}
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
    // 앱 이름 선택이면 앱 배포 사이트 검색 (진짜 링크 → 새탭)
    if (appShowable(pendingText)) {
      addLink(b, 'spop-btn', '앱 검색', appUrl(appQuery(pendingText)));
    }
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
      const b = document.getElementById(BAR_ID);
      if (b && (b === t || b.contains(t))) return true;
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
        if (ev.key === 'Escape') { hideBar(); stopSpeak(); }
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
