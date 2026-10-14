// ==UserScript==
// @name         Global Context Menu (Safari)
// @namespace    safari-userscript-global-context-menu
// @version      0.1.16
// @description  우클릭 커스텀 메뉴 (확장형 항목 레지스트리: 페이지 번역·구글 번역으로 열기)
// @author       you
// @match        *://*/*
// @run-at       document-idle
// @grant        none
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';
  if (window.top !== window.self) return; // 최상위 프레임만 (iframe 중복 로그·고아 번역 방지)
  if (globalThis.__gctxLoaded) return;
  globalThis.__gctxLoaded = true;

  const VERSION = '0.1.16';
  const MENU_ID = 'gctx-menu';
  const ICON_ID = 'gctx-icon';
  const STATUS_ID = 'gctx-status';
  const TOAST_ID = 'gctx-toast';
  const STYLE_ID = 'gctx-style';
  const UI_ATTR = 'data-gctx-ui';
  const API = 'https://edge.microsoft.com/translate/translatetext?from=&to=ko&isEnterpriseClient=false';
  const HIDE_MS = 6000;

  let on = false;
  let busy = false;
  let applying = false;
  const orig = new Map();
  let observer = null;
  let hideTimer = 0;
  let scanTimer = 0;
  let lastX = 0, lastY = 0;
  let skipped = 0;
  let autoFails = 0;
  let sideView = false; // 같이 보기(원문 툴팁) 모드
  const titled = new Set(); // 원문 툴팁 붙인 부모 (복원 시 title 제거용)

  function log() {
    try {
      console.log.apply(console, ['[GCTX] v' + VERSION].concat([].slice.call(arguments)));
    } catch (e) {}
  }

  // ---- 항목 레지스트리: 새 기능은 여기 한 블록 추가 ----
  // { id, label: () => string, enabled: () => bool, run: () => void }
  const ITEMS = [
    {
      id: 'page-translate',
      label: () => busy ? '번역 중…' : (on ? '원문 복원' : '한국어로 번역'),
      enabled: () => !busy,
      run: () => translateMode(false),
    },
    {
      id: 'page-translate-side',
      label: () => busy ? '번역 중…' : (on ? '원문 복원' : '한국어로 번역 (같이 보기)'),
      enabled: () => !busy,
      run: () => translateMode(true),
    },
  ];

  function ensureStyle() {
    try {
      if (document.getElementById(STYLE_ID)) return;
      const st = document.createElement('style');
      st.id = STYLE_ID;
      st.setAttribute(UI_ATTR, '1');
      st.textContent =
        '#' + MENU_ID + '{position:fixed;z-index:2147483647;display:none;min-width:210px;' +
        'background:rgba(28,28,30,0.94);-webkit-backdrop-filter:blur(24px) saturate(180%);' +
        'backdrop-filter:blur(24px) saturate(180%);' +
        'border:1px solid rgba(255,255,255,0.22);border-radius:12px;' +
        'box-shadow:0 16px 48px rgba(0,0,0,0.6);padding:5px;font-family:-apple-system,sans-serif;}' +
        '#' + MENU_ID + '.gctx-open{display:block;}' +
        '#' + MENU_ID + ' button{display:block;width:100%;box-sizing:border-box;text-align:left;' +
        'background:transparent;color:#fff;border:none;border-radius:7px;padding:7px 12px;' +
        'font-size:14px;font-weight:500;line-height:1.4;cursor:pointer;font-family:inherit;white-space:nowrap;' +
        '-webkit-appearance:none;appearance:none;margin:0;}' +
        '#' + MENU_ID + ' button:hover{background:rgba(255,255,255,0.16);}' +
        '#' + MENU_ID + ' button:disabled{opacity:0.55;cursor:default;}' +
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
        '#' + STATUS_ID + '{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);' +
        'z-index:2147483647;display:none;align-items:center;gap:10px;' +
        'background:rgba(28,28,30,0.94);' +
        '-webkit-backdrop-filter:blur(24px) saturate(180%);backdrop-filter:blur(24px) saturate(180%);color:#fff;' +
        'border:1px solid rgba(255,255,255,0.22);border-radius:999px;padding:7px 8px 7px 16px;' +
        'font-size:13px;font-family:-apple-system,sans-serif;white-space:nowrap;' +
        'box-shadow:0 16px 48px rgba(0,0,0,0.6);}' +
        '#' + STATUS_ID + '.gctx-open{display:flex;}' +
        '#' + STATUS_ID + ' .gctx-sbtn{background:#0a84ff;color:#fff;border:none;border-radius:999px;' +
        'padding:5px 12px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;' +
        '-webkit-appearance:none;appearance:none;margin:0;white-space:nowrap;}' +
        '#' + STATUS_ID + ' .gctx-sbtn:disabled{opacity:0.55;cursor:default;}';
      (document.head || document.documentElement).appendChild(st);
    } catch (e) {}
  }

  // 텍스트 노드 타겟 대응: parentElement는 텍스트에서 undefined라 parentNode로 순회
  function inUI(t) {
    try {
      let el = t;
      while (el) {
        if (el.hasAttribute && el.hasAttribute(UI_ATTR)) return true;
        if (el.id === MENU_ID || el.id === ICON_ID || el.id === STATUS_ID || el.id === TOAST_ID) return true;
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
    s.addEventListener('mousedown', (ev) => { try { ev.preventDefault(); ev.stopPropagation(); } catch (e) {} }, true);
    const txt = document.createElement('span');
    txt.className = 'gctx-stxt';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gctx-sbtn';
    btn.tabIndex = -1;
    btn.addEventListener('click', (ev) => {
      try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
      if (on && !busy) { restore(); statusHide(); toast('원문 복원됨'); log('restore'); }
    });
    s.appendChild(txt);
    s.appendChild(btn);
    (document.body || document.documentElement).appendChild(s);
    return s;
  }

  function statusProgress(done, total) {
    try {
      ensureStyle();
      const s = ensureStatus();
      s.querySelector('.gctx-stxt').textContent = '번역 중… ' + done + '/' + total;
      const b = s.querySelector('.gctx-sbtn');
      b.textContent = '중단';
      b.disabled = true;
      b.style.display = 'none'; // busy 중 죽은 버튼 숨김
      s.classList.add('gctx-open');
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
      s.classList.add('gctx-open');
    } catch (e) {}
  }

  function statusHide() {
    try {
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

  // 우클릭 지점 위쪽에 작은 진입 아이콘만 표시. 클릭 시 전체 메뉴로 확장.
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
      // 아이콘 1클릭 = 메뉴 열기
      ic.addEventListener('click', (ev) => {
        try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {}
        hideIcon();
        clearTimeout(hideTimer);
        showMenu(lastX, lastY);
      });
      (document.body || document.documentElement).appendChild(ic);
    }
    try {
      const s = 32, gap = 10;
      const lx = Math.max(4, Math.min(x - s / 2, window.innerWidth - s - 8));
      let ly = y - s - gap;
      if (ly < 4) ly = Math.max(4, Math.min(y + 14, window.innerHeight - s - 8));
      ic.style.left = lx + 'px';
      ic.style.top = ly + 'px';
    } catch (e) {}
    ic.classList.add('gctx-open');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideAll, HIDE_MS);
  }

  // 우클릭 지점 위쪽에 표시 (네이티브 메뉴는 그대로 둠, preventDefault 없음)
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
    ITEMS.forEach((it) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      try {
        btn.textContent = it.label();
        btn.disabled = !it.enabled();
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
      const lx = Math.max(4, Math.min(x, window.innerWidth - w - 8));
      let ly = y - h - 10;
      if (ly < 4) ly = Math.max(4, Math.min(y + 14, window.innerHeight - h - 8));
      m.style.left = lx + 'px';
      m.style.top = ly + 'px';
    } catch (e) {}
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideAll, HIDE_MS);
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
              if (el.id === MENU_ID || el.id === ICON_ID || el.id === STATUS_ID || el.id === TOAST_ID) return NodeFilter.FILTER_REJECT;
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

  function edgeOne(texts) {
    return fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(texts)
    }).then((res) => {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then((data) => {
      if (!Array.isArray(data) || data.length !== texts.length) throw new Error('응답 이상');
      return data.map((item, idx) => {
        // Edge가 고유명사 등 일부를 빈 문자열로 반환 (실측: 近畿) → 원문 유지하고 계속
        const t = item && item.translations && item.translations[0] && item.translations[0].text;
        if (typeof t === 'string' && t) return t;
        skipped++;
        log('skip item, keep original:', String(texts[idx]).slice(0, 40));
        return texts[idx];
      });
    });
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
    const groups = [];
    let cur = [], chars = 0;
    nodes.forEach((n) => {
      const s = n.nodeValue.trim();
      if (cur.length >= 40 || chars + s.length > 4000) { groups.push(cur); cur = []; chars = 0; }
      cur.push(n); chars += s.length;
    });
    if (cur.length) groups.push(cur);
    log('translate[' + (tag || 'manual') + '] groups=' + groups.length + ' nodes=' + nodes.length);
    statusProgress(0, groups.length);
    let p = Promise.resolve();
    groups.forEach((g, gi) => {
      p = p.then(() => {
        if (!on && orig.size > 0) return;
        const texts = g.map((n) => n.nodeValue.trim());
        return edgeOne(texts).then((outs) => {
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
    on = true; // 중간 추가분도 observer가 이어받게 선행 설정
    statusProgress(0, 0);
    translateNodes(nodes, 'manual').then(() => {
      busy = false;
      startObserver();
      statusDone();
      toast('번역됨 · 하단 바에서 복원');
      log('done, nodes=' + orig.size + ' skipped=' + skipped);
    }, (err) => {
      const msg = err && err.message || String(err);
      log('FAILED:', msg);
      if (/Failed to fetch|TypeError|NetworkError/i.test(msg)) {
        // CSP 차단 사이트(reddit 등)는 인페이지 fetch 불가 (새탭 우회도 리전 차단으로 제거)
        busy = false; on = false;
        statusHide();
        toast('인페이지 번역 차단됨');
      } else {
        // 배치 실패해도 된 부분은 유지하고 종료 (원문 복원 가능)
        busy = false;
        startObserver();
        statusDone();
        toast('일부만 번역됨 · 하단 바에서 복원');
      }
    });
  }

  function init() {
    if (globalThis.__gctxInit) return;
    globalThis.__gctxInit = true;
    log('init');
    ensureStyle();
    // 네이티브 우클릭 메뉴는 막지 않음. 우리 메뉴만 위에 겹쳐 표시.
    document.addEventListener('contextmenu', (ev) => {
      try {
        if (inUI(ev.target)) { hideAll(); return; }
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
      try { if (ev.key === 'Escape') hideAll(); } catch (e) {}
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
