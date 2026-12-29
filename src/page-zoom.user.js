// ==UserScript==
// @name         [Ethan Lee] Page Zoom
// @namespace    safari-userscript-page-zoom
// @version      0.1.1
// @description  ⌥+더블클릭으로 클릭한 문단·이미지가 속한 열을 창 폭에 맞춰 확대(Safari 스마트 줌), ⌥ + =/−/0 페이지 배율 100~400%, Esc 복원
// @author       Ethan Lee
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

  const VERSION = '0.1.1';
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

  // 두 가지 확대 방식을 구분한다(둘 다 html의 CSS zoom 사용).
  //  - page : zoom만 건다. WebKit이 레이아웃 뷰포트를 1/z로 줄여 글줄이 다시 흐른다.
  //           Safari ⌘+/⌘− 페이지 배율과 같은 동작(가로 스크롤 없음).
  //  - smart: zoom + width:calc(100% * z). 레이아웃 폭을 원래대로 붙잡아 두고 화면만
  //           확대한다. Safari 두 손가락 두 번 탭(스마트 줌)과 같은 배율 확대 —
  //           글줄은 그대로, 창보다 넓어지면 가로 스크롤로 본다.
  // 폭을 1/z로 줄이면(리플로우) 열이 좁아진 채 글자만 커져 스마트 줌과 전혀 다르다.
  function applyStyle(z, mode) {
    const h = root();
    if (!h) return;
    if (z === 1) {
      h.style.zoom = state.base ? state.base.zoom : '';
      h.style.width = state.base ? state.base.width : '';
    } else {
      h.style.zoom = String(z);
      h.style.width = mode === 'smart' ? 'calc(100% * ' + z + ')' : '';
    }
    state.zoom = z;
    state.mode = z === 1 ? null : mode;
    publish();
  }

  // ---- 컨텍스트 메뉴 브리지 ----
  // global-context-menu 는 콘텐츠 월드(@inject-into content)에서 돌아 JS 값을 공유할 수 없다.
  // 준비·현재 배율·확대한 열의 화면 사각형을 html 속성(문자열)으로 노출하고,
  // 메뉴가 좌표 속성을 채운 뒤 `data-pz-req`(요청 카운터)를 올리면 MutationObserver 가 실행한다.
  // 콘텐츠 월드에서 던진 DOM 이벤트는 전달이 보장되지 않아 쓰지 않는다(속성은 DOM 공유).
  function publish() {
    const h = root();
    if (!h) return;
    let rect = '';
    try {
      if (state.mode === 'smart' && state.target && state.target.getBoundingClientRect) {
        const r = state.target.getBoundingClientRect();
        rect = [r.left, r.top, r.width, r.height].map(function (n) {
          return Math.round(n);
        }).join(',');
      }
    } catch (e) {}
    h.setAttribute('data-pz-ready', '1');
    h.setAttribute('data-pz-zoom', String(state.zoom || 1));
    h.setAttribute('data-pz-mode', state.mode || '');
    h.setAttribute('data-pz-rect', rect);
  }

  // 메뉴가 채운 좌표로 대상 요소를 다시 찾는다(elementFromPoint 결과는 월드 사이에서
  // 넘길 수 없기 때문). 좌표가 없으면 확대하지 않는다 — 엉뚱한 곳을 잡느니 아무것도 안 한다.
  function onBridge() {
    const h = root();
    if (!h) return;
    // 같은 열을 다시 요청했으면 해제. 스마트 줌 직전 배율(페이지 배율)로 돌아간다.
    // 낡은 속성이 남아 있어도 스마트 줌 상태가 아니면 페이지 배율을 건드리지 않는다.
    if (h.getAttribute('data-pz-act') === 'reset') {
      if (state.mode === 'smart') smartReset();
      return;
    }
    const x = parseFloat(h.getAttribute('data-pz-x'));
    const y = parseFloat(h.getAttribute('data-pz-y'));
    const cx = isFinite(x) ? x : window.innerWidth / 2;
    const cy = isFinite(y) ? y : window.innerHeight / 2;
    let t = null;
    try { t = document.elementFromPoint(cx, cy); } catch (e) {}
    if (!t) return;
    smartZoom(t, cy);
  }

  // 메뉴는 콘텐츠 월드라 이벤트를 믿고 쓰지 않는다. 대신 html 의 data-pz-req(요청 카운터)를
  // 올리고, 여기서 그 속성 변화를 MutationObserver 로 받는다. DOM 은 두 월드가 공유한다.
  let lastReq = null;

  function onBridgeAttr() {
    const h = root();
    if (!h) return;
    const v = h.getAttribute('data-pz-req');
    if (v == null || v === lastReq) return;
    lastReq = v;
    onBridge();
  }

  // 스크롤로 확대해 둔 열의 화면 위치가 바뀐다 — 메뉴가 낡은 사각형을 읽지 않도록 갱신.
  let scrollTick = 0;

  function onScroll() {
    if (scrollTick) return;
    scrollTick = requestAnimationFrame(function () {
      scrollTick = 0;
      if (state.mode === 'smart') publish();
    });
  }

  function scrollYMax() {
    const d = document.scrollingElement || root();
    if (!d) return 0;
    // WebKit은 root zoom 상태에서 scroll 좌표도 확대된 화면 px 로 다룬다(실측).
    return Math.max(0, d.scrollHeight - window.innerHeight);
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
    const sx0 = window.scrollX;
    const sy0 = window.scrollY;
    // 커서 아래 콘텐츠가 같은 자리에 남도록: 화면 문서좌표 = (스크롤 + 커서) × 새배율/옛배율 − 커서
    const nx = (sx0 + x) * (z / oldZ) - x;
    const ny = (sy0 + y) * (z / oldZ) - y;
    state.target = null;
    state.prev = null;
    applyStyle(z, 'page');
    window.scrollTo(Math.max(0, nx), Math.max(0, Math.min(ny, scrollYMax())));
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
    publish();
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
    applyStyle(p.zoom, p.mode || 'page');
    window.scrollTo(window.scrollX, Math.max(0, Math.min(p.y, scrollYMax())));
    flashBadge();
    log('smart reset', Math.round(p.zoom * 100) + '%');
  }

  // 화면 위쪽을 덮는 고정 헤더 높이. 줌을 건 뒤에는 그 아래로 스크롤해 제목이 가리지 않게 한다.
  function topInset() {
    if (!document.elementFromPoint) return 0;
    let el = document.elementFromPoint(window.innerWidth / 2, 4);
    let inset = 0;
    let guard = 0;
    while (el && el !== document.body && el !== document.documentElement && guard++ < 10) {
      const cs = getComputedStyle(el);
      if (cs.position === 'fixed' || cs.position === 'sticky') {
        const b = el.getBoundingClientRect().bottom;
        if (b > inset) inset = b;
      }
      el = el.parentElement;
    }
    return inset;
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
    const r = block.getBoundingClientRect();
    // WebKit은 root zoom 상태에서도 getBoundingClientRect를 화면 px로 돌려준다(실측).
    // 그래서 이미 확대된 상태에서도 "지금 화면에서의 열 폭"을 그대로 재서 배율을 구할 수 있다.
    const screenW = Math.max(80, r.width);
    let z = oldZ * (window.innerWidth - GUTTER * 2) / screenW;
    if (!(z > oldZ * 1.08)) z = oldZ > 1 ? oldZ : FALLBACK_STEP; // 이미 창 폭에 가깝다
    z = clampZoom(z);
    if (z < MIN_SMART) z = MIN_SMART;

    state.prev = { zoom: oldZ, y: window.scrollY, mode: state.mode };
    applyStyle(z, 'smart');
    state.target = block;

    if (block === document.body) {
      // 빈 여백을 눌렀으면 클릭한 지점을 그대로 유지한다.
      const x = window.innerWidth / 2;
      const y = clientY == null ? window.innerHeight / 2 : clientY;
      const nx = (window.scrollX + x) * (z / oldZ) - x;
      const ny = (window.scrollY + y) * (z / oldZ) - y;
      window.scrollTo(Math.max(0, nx), Math.max(0, Math.min(ny, scrollYMax())));
    } else {
      // 클릭한 열의 왼쪽 위가 화면의 (여백, 헤더 아래)에 오도록 이동.
      // WebKit은 root zoom 상태에서 스크롤 좌표도 화면 px 이라 rect 델타를 그대로 쓴다.
      const r2 = block.getBoundingClientRect();
      const top = Math.max(window.innerHeight * 0.12, topInset() + 12);
      window.scrollBy(r2.left - GUTTER, r2.top - top);
    }
    flashBadge();
    publish();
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
    // 컨텍스트 메뉴(global-context-menu) 요청 수신. 이벤트는 콘텐츠 월드에서 온 것이라
    // 전달을 보장할 수 없어 속성 변화를 관찰한다.
    lastReq = root().getAttribute('data-pz-req');
    try {
      new MutationObserver(onBridgeAttr).observe(root(), {
        attributes: true,
        attributeFilter: ['data-pz-req']
      });
    } catch (e) {}
    window.addEventListener('scroll', onScroll, { passive: true });
    publish();
    log('ready');
  }

  init();
})();
