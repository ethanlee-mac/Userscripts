// ==UserScript==
// @name         Global Context Menu (Safari)
// @namespace    safari-userscript-global-context-menu
// @version      0.1.26
// @description  우클릭 커스텀 메뉴 (확장형 항목 레지스트리: 페이지 번역·모바일 창으로 보기)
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

  const VERSION = '0.1.26';
  const MENU_ID = 'gctx-menu';
  const ICON_ID = 'gctx-icon';
  const STATUS_ID = 'gctx-status';
  const TOAST_ID = 'gctx-toast';
  const MV_ID = 'gctx-mobile';
  const MVBAR_ID = 'gctx-mvbar';
  const DARK_ID = 'gctx-dark-style';
  const DARK_CLS = 'gctx-dark';
  const DARK_KEY = 'gctx-dark';
  const NARROW_ID = 'gctx-narrow-style';
  const NARROW_CLS = 'gctx-narrow';
  const NARROW_KEY = 'gctx-narrow';
  const NARROW_PX = 720;
  const MV_WIN_RE = /^gctx-mobile(?:-(\d+)x(\d+))?(?:-.*)?$/;
  const STYLE_ID = 'gctx-style';
  const UI_ATTR = 'data-gctx-ui';
  const API = 'https://edge.microsoft.com/translate/translatetext?from=&to=ko&isEnterpriseClient=false';
  const HIDE_MS = 6000;
  const WRAP_AT = 7; // 실행 버튼 이 개수 이상이면 2열 그리드로 랩 (높이 증가 차단)
  const CURSOR_INSET = 16; // 메뉴 좌변을 커서 왼쪽으로 파고들게 (가로 이동 최소화)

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
  ];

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
      if (document.getElementById(NARROW_ID)) return;
      const st = document.createElement('style');
      st.id = NARROW_ID;
      st.setAttribute(UI_ATTR, '1');
      st.textContent =
        'html.' + NARROW_CLS + ' body{max-width:' + NARROW_PX + 'px!important;' +
        'margin-left:auto!important;margin-right:auto!important;}';
      (document.head || document.documentElement).appendChild(st);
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
        '#' + MENU_ID + ' button{display:block;width:100%;box-sizing:border-box;text-align:left;' +
        'background:transparent;color:#fff;border:none;border-radius:7px;padding:7px 12px;' +
        'font-size:14px;font-weight:500;line-height:1.4;cursor:pointer;font-family:inherit;white-space:nowrap;' +
        '-webkit-appearance:none;appearance:none;margin:0;}' +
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
        '#' + STATUS_ID + ' .gctx-sbtn:disabled{opacity:0.55;cursor:default;}' +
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
        'font-family:inherit;padding:0 2px;white-space:nowrap;color:rgba(255,255,255,0.55);}';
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

  // 우클릭 시 진입 아이콘만 표시. 클릭 시 전체 메뉴로 확장.
  // 네이티브 메뉴는 별도 OS 창 → 위치·크기를 JS로 읽을 수 없고 z-index로 덮을 수도 없다.
  // macOS 27: 메뉴 맨 위 'Siri에게 물어보기' 강제 삽입 + 행 높이 변화로 커서 주변 오프셋이 깨짐
  // → 커서 반대편 레일(같은 높이)에 표시해 메뉴가 커지든 위로 뒤집히든 겹치지 않게.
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
      const s = 32, RAIL = 12;
      const lx = (x < window.innerWidth / 2) ? window.innerWidth - s - RAIL : RAIL;
      const ly = Math.max(4, Math.min(y - s / 2, window.innerHeight - s - 8));
      ic.style.left = lx + 'px';
      ic.style.top = ly + 'px';
    } catch (e) {}
    ic.classList.add('gctx-open');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hideAll, HIDE_MS);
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
    let btnCount = 0;
    ITEMS.forEach((it) => { if (!it.sep) btnCount++; });
    try { m.classList.toggle('gctx-2col', btnCount >= WRAP_AT); } catch (e) {}
    ITEMS.forEach((it) => {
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
        if (p.id === 'iphone-pro') o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', () => {
        try {
          const p = MV_PRESETS.filter((x) => x.id === sel.value)[0];
          if (p && p.w) { mvW = p.w; mvH = p.h; mvLandscape = false; }
          else if (mvCustom) { mvW = mvCustom.w; mvH = mvCustom.h; }
          mvApply();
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
    log('init popup=' + mvIsPopup());
    ensureStyle();
    // 사이트별 다크·폭 기억 복원 (조용히, 토스트 없음)
    try {
      if (localStorage.getItem(DARK_KEY) === '1') { darkOn = true; applyDark(); }
      if (localStorage.getItem(NARROW_KEY) === '1') { narrowOn = true; applyNarrow(); }
    } catch (e) {}
    // 모바일 새창이면 상단 툴바 주입 (컨텍스트 메뉴도 그대로 동작)
    if (mvIsPopup()) { try { mvPopupInit(); } catch (e) {} }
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
      try {
        if (ev.key === 'Escape') {
          const ov = document.getElementById(MV_ID);
          if (ov && ov.classList.contains('gctx-open')) closeMobile();
          else hideAll();
        }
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
