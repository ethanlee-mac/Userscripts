// ==UserScript==
// @name         Page Zoom (Safari)
// @namespace    safari-userscript-page-zoom
// @version      0.1.0
// @description  ⌥+더블클릭으로 클릭한 문단·이미지를 창 폭에 맞춰 확대(Safari 스마트 줌), ⌥ + =/−/0 으로 페이지 배율
// @author       you
// @match        *://*/*
// @run-at       document-start
// @grant        none
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';
  if (window.top !== window.self) return; // 최상위 프레임만 (iframe 안 중복 방지)
  if (globalThis.__pzLoaded) return;
  globalThis.__pzLoaded = true;

  const VERSION = '0.1.0';
  globalThis.__pzVersion = VERSION;

  const BADGE_ID = 'pz-badge';
  // ⌥ + =/− 로 오가는 페이지 배율 단계. 1 미만은 넣지 않는다 —
  // html 폭이 뷰포트보다 넓어져 가로 스크롤이 생긴다(Safari ⌘− 가 이미 그 역할을 한다).
  const LEVELS = [1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4];
  const MIN_ZOOM = 1;
  const MAX_ZOOM = 4;
  const GUTTER = 24;        // 스마트 줌: 창 좌우 여백
  const MIN_SMART = 1.15;   // 스마트 줌 최소 배율
  const FALLBACK_STEP = 1.45; // 이미 창 폭에 가까운 블록을 눌렀을 때의 확대 폭
  const BADGE_MS = 1500;

  // 인라인 요소는 블록 판정에서 건너뛴다(문단까지 올라가야 열 폭이 나온다)
  const INLINE = {
    A: 1, ABBR: 1, B: 1, BDI: 1, BDO: 1, BR: 1, CITE: 1, CODE: 1, DATA: 1, DFN: 1,
    EM: 1, I: 1, KBD: 1, MARK: 1, Q: 1, S: 1, SAMP: 1, SMALL: 1, SPAN: 1, STRONG: 1,
    SUB: 1, SUP: 1, TIME: 1, U: 1, VAR: 1, WBR: 1
  };

  // zoom: 현재 배율 / mode: 'page' | 'smart' / target: 스마트 줌으로 잡은 열
  // base: 최초 변경 전 html 인라인 스타일·스크롤 (해제 시 복원) / prev: 스마트 줌 직전 배율
  const state = { zoom: 1, mode: null, target: null, base: null, prev: null };

  function log() {
    try { console.log.apply(console, ['[PZ] v' + VERSION].concat([].slice.call(arguments))); } catch (e) {}
  }

  function root() {
    return document.documentElement;
  }

  function isEditable(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.isContentEditable) return true;
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
    return !!el.closest('[contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]');
  }

  function clampZoom(z) {
    z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
    return Math.round(z * 100) / 100;
  }

  // ---- 배지 ----
  let badgeTimer = 0;

  function badgeEl() {
    let b = document.getElementById(BADGE_ID);
    if (b) return b;
    b = document.createElement('div');
    b.id = BADGE_ID;
    b.setAttribute('aria-hidden', 'true');
    b.style.cssText =
      'all:initial;position:fixed;top:10px;right:12px;z-index:2147483647;' +
      'display:block;white-space:nowrap;pointer-events:none;opacity:0;' +
      'font:600 12px/1 -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:0.02em;' +
      'color:#fff;background:rgba(22,22,24,0.82);padding:6px 9px;border-radius:8px;' +
      'box-shadow:0 2px 10px rgba(0,0,0,0.22);' +
      '-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);' +
      'transition:opacity .16s ease';
    // body가 아니라 html에 붙인다 — html의 zoom을 1/z 로 되돌려 크기가 일정하게 보인다.
    (document.documentElement || document.body).appendChild(b);
    return b;
  }

  function flashBadge() {
    if (!document.documentElement) return;
    const b = badgeEl();
    b.textContent = Math.round(state.zoom * 100) + '%';
    b.style.zoom = state.zoom === 1 ? '' : String(1 / state.zoom);
    b.style.opacity = '1';
    clearTimeout(badgeTimer);
    badgeTimer = setTimeout(hideBadge, BADGE_MS);
  }

  function hideBadge() {
    clearTimeout(badgeTimer);
    const b = document.getElementById(BADGE_ID);
    if (!b) return;
    b.style.opacity = '0';
    b.style.zoom = '';
  }

  // ---- 배율 적용 ----
  function saveBase() {
    if (state.base) return;
    const h = root();
    if (!h) return;
    state.base = { zoom: h.style.zoom, width: h.style.width, x: window.scrollX, y: window.scrollY };
  }

  // html에 zoom을 걸고, 폭을 1/z 로 줄여 글줄이 창 폭에 맞춰 다시 흐르게 한다.
  // (zoom만 걸면 내용이 커지기만 하고 가로 스크롤이 생긴다 — Safari ⌘+ 와 다른 동작)
  function applyStyle(z) {
    const h = root();
    if (!h) return;
    if (z === 1) {
      h.style.zoom = state.base ? state.base.zoom : '';
      h.style.width = state.base ? state.base.width : '';
    } else {
      h.style.zoom = String(z);
      h.style.width = 'calc(100% / ' + z + ')';
    }
    state.zoom = z;
  }

  function scrollYMax() {
    const d = document.scrollingElement || root();
    if (!d) return 0;
    // scroll 좌표는 CSS px, 화면 높이는 화면 px — 줌만큼 나눠야 실제 바닥이다.
    return Math.max(0, d.scrollHeight - window.innerHeight / (state.zoom || 1));
  }

  function setZoom(z, clientX, clientY) {
    const h = root();
    if (!h) return;
    z = clampZoom(z);
    if (z === (state.zoom || 1)) return;
    saveBase();
    const oldZ = state.zoom || 1;
    const x = clientX == null ? window.innerWidth / 2 : clientX;
    const y = clientY == null ? window.innerHeight / 2 : clientY;
    // 화면 좌표 → 문서 좌표(CSS px). 줌 전에는 1 CSS px = 1 화면 px.
    const docX = window.scrollX + x / oldZ;
    const docY = window.scrollY + y / oldZ;
    state.mode = 'page';
    state.target = null;
    state.prev = null;
    applyStyle(z);
    window.scrollTo(
      Math.max(0, docX - x / z),
      Math.max(0, Math.min(docY - y / z, scrollYMax()))
    );
    flashBadge();
    log('zoom', Math.round(z * 100) + '%', 'from', Math.round(oldZ * 100) + '%');
  }

  function fullReset() {
    const h = root();
    if (h && state.base) {
      h.style.zoom = state.base.zoom;
      h.style.width = state.base.width;
      const x = state.base.x;
      const y = state.base.y;
      state.base = null;
      state.zoom = 1;
      state.mode = null;
      state.target = null;
      state.prev = null;
      window.scrollTo(x, y);
    } else {
      state.zoom = 1;
      state.mode = null;
      state.target = null;
      state.prev = null;
    }
    hideBadge();
    log('reset 100%');
  }

  // ---- 스마트 줌 ----
  // 클릭한 지점에서 올라가며 "같은 폭의 가장 바깥 요소"를 고른다.
  // 예: <p> → <div class=post> → <article> (모두 700px) → <main> (1185px, 여기서 멈춤)
  function pickBlock(el) {
    while (el && el.nodeType === 1 && INLINE[el.tagName]) el = el.parentElement;
    while (el && el.nodeType !== 1) el = el.parentElement;
    if (!el || el === document.documentElement) el = document.body;
    if (!el || el === document.documentElement) return null;
    let cur = el;
    for (let i = 0; i < 16; i++) {
      const p = cur.parentElement;
      if (!p || p === document.body || p === document.documentElement) break;
      const cw = cur.getBoundingClientRect().width;
      const pw = p.getBoundingClientRect().width;
      if (!cw || !pw) break;
      if (pw <= cw * 1.06 + 2) { cur = p; continue; }
      break;
    }
    return cur;
  }

  function smartReset() {
    const p = state.prev;
    state.prev = null;
    state.target = null;
    if (!p || p.zoom === 1) { fullReset(); return; }
    applyStyle(p.zoom);
    state.mode = 'page';
    window.scrollTo(window.scrollX, Math.max(0, Math.min(p.y, scrollYMax())));
    flashBadge();
    log('smart reset', Math.round(p.zoom * 100) + '%');
  }

  function smartZoom(target, clientY) {
    const h = root();
    if (!h) return;
    const block = pickBlock(target);
    if (!block) return;

    // 같은 열을 다시 눌렀으면 해제(두 손가락 두 번 탭의 토글과 같은 느낌)
    if (state.mode === 'smart' && state.target &&
        (state.target === block || state.target.contains(block) || block.contains(state.target))) {
      smartReset();
      return;
    }

    saveBase();
    const oldZ = state.zoom || 1;
    const clickDocY = clientY == null ? null : window.scrollY + clientY / oldZ;
    const r = block.getBoundingClientRect();
    let z;
    if (oldZ === 1) {
      // 100%일 때만 폭을 잰다 — CSS zoom이 걸린 뒤의 rect 단위는 브라우저마다 달라서
      // (Safari는 화면 px, Chrome은 레이아웃 px) 배율 계산에 쓰면 어긋난다.
      const cssW = Math.max(80, r.width);
      z = (window.innerWidth - GUTTER * 2) / cssW;
      if (!(z > 1.08)) z = FALLBACK_STEP; // 열이 이미 창 폭에 가깝다
    } else {
      // 이미 확대된 상태에서는 배율을 유지하고 그 위치로만 이동한다.
      z = oldZ;
    }
    z = clampZoom(z);
    if (z < MIN_SMART) z = MIN_SMART;

    state.prev = { zoom: oldZ, y: window.scrollY };
    applyStyle(z);
    state.mode = 'smart';
    state.target = block;

    // 클릭한 블록이 화면 위쪽 1/8 지점에 오도록 스크롤.
    // scrollIntoView는 브라우저가 줌 단위를 알아서 처리하므로 rect 계산보다 안전하다.
    if (block === document.body && clickDocY != null) {
      const y = Math.max(0, Math.min(clickDocY - window.innerHeight * 0.18 / z, scrollYMax()));
      window.scrollTo(window.scrollX, y);
    } else {
      try { block.scrollIntoView({ block: 'start', inline: 'nearest' }); } catch (e) {}
      const gap = window.innerHeight * 0.12 / z;
      if (gap > 0) window.scrollBy(0, -gap);
    }
    flashBadge();
    log('smart', Math.round(z * 100) + '%', block.tagName, Math.round(r.width) + 'px');
  }

  function stepZoom(dir) {
    const z = state.zoom || 1;
    let next = 0;
    if (dir > 0) {
      for (let i = 0; i < LEVELS.length; i++) {
        if (LEVELS[i] > z + 0.001) { next = LEVELS[i]; break; }
      }
    } else {
      for (let i = LEVELS.length - 1; i >= 0; i--) {
        if (LEVELS[i] < z - 0.001) { next = LEVELS[i]; break; }
      }
    }
    if (!next) return;
    if (next === 1) { fullReset(); return; }
    setZoom(next);
  }

  // ---- 입력 ----
  function onDblClick(e) {
    if (!e.altKey || e.metaKey || e.ctrlKey) return;
    const t = e.target;
    if (!t || t.nodeType !== 1) return;
    if (isEditable(t)) return;
    // Safari의 ⌥+클릭은 링크 내려받기다 — 링크 위에서는 우리가 손대지 않는다.
    if (t.closest('a[href], area[href]')) return;
    e.preventDefault();
    e.stopPropagation();
    smartZoom(t, e.clientY);
  }

  function onKeyDown(e) {
    if (e.metaKey || e.ctrlKey) return;
    if (e.key === 'Escape') {
      if (state.zoom === 1) return;
      e.preventDefault();
      e.stopPropagation();
      fullReset();
      return;
    }
    if (!e.altKey) return;
    const t = e.target;
    if (isEditable(t)) return;
    const code = e.code || '';
    if (code === 'Equal' || code === 'NumpadAdd') {
      e.preventDefault();
      stepZoom(1);
    } else if (code === 'Minus' || code === 'NumpadSubtract') {
      e.preventDefault();
      stepZoom(-1);
    } else if (code === 'Digit0' || code === 'Numpad0') {
      e.preventDefault();
      fullReset();
    }
  }

  function init() {
    if (!document.documentElement) { setTimeout(init, 60); return; }
    window.addEventListener('dblclick', onDblClick, true);
    window.addEventListener('keydown', onKeyDown, true);
    log('ready');
  }

  init();
})();
