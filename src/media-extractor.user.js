// ==UserScript==
// @name         Media Extractor (Safari)
// @namespace    safari-userscript-media-extractor
// @version      0.1.6
// @description  우클릭 시 마법사 아이콘 → 이미지·영상 URL 나열 + 복사 + 호버 큰 미리보기
// @author       you
// @match        *://*/*
// @run-at       document-start
// @grant        none
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';
  if (globalThis.__mexLoaded) return;
  globalThis.__mexLoaded = true;

  const VERSION = '0.1.6';
  globalThis.__mexVersion = VERSION;
  const P = 'mex-';
  const WIZ_ID = P + 'wiz';
  const PANEL_ID = P + 'panel';
  const STYLE_ID = P + 'style';
  const PREV_ID = P + 'prev';
  const WIZ_HIDE_MS = 4000;
  const WIZ_SIZE = 36;

  function log() {
    try {
      console.log.apply(console, ['[MEX] v' + VERSION].concat([].slice.call(arguments)));
    } catch (e) {}
  }

  function injectCss() {
    if (document.getElementById(STYLE_ID)) return;
    const root = document.head || document.documentElement;
    if (!root) return; // document-start 시점에는 head/Element가 없을 수 있음
    const st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent =
      '#' + WIZ_ID + '{position:fixed;z-index:2147483647;display:none;width:' + WIZ_SIZE + 'px;height:' + WIZ_SIZE + 'px;' +
      'align-items:center;justify-content:center;font-size:20px;cursor:pointer;' +
      'background:#1c1c1e;border:1px solid rgba(255,255,255,0.25);border-radius:50%;' +
      'box-shadow:0 8px 28px rgba(0,0,0,0.55);font-family:-apple-system,sans-serif;}' +
      '#' + WIZ_ID + '.' + P + 'open{display:flex;}' +
      '#' + PANEL_ID + '{position:fixed;z-index:2147483647;display:none;' +
      'width:min(380px,calc(100vw - 24px));max-height:min(480px,calc(100vh - 48px));' +
      'flex-direction:column;background:#1c1c1e;color:#fff;overflow:hidden;' +
      'border:1px solid rgba(255,255,255,0.2);border-radius:14px;' +
      'box-shadow:0 20px 60px rgba(0,0,0,0.6);font-family:-apple-system,sans-serif;font-size:12px;}' +
      '#' + PANEL_ID + '.' + P + 'open{display:flex;}' +
      '#' + PANEL_ID + ' .' + P + 'head{display:flex;align-items:center;gap:6px;' +
      'padding:10px 8px 8px 12px;font-weight:700;}' +
      '#' + PANEL_ID + ' .' + P + 'tabs{display:flex;gap:4px;}' +
      '#' + PANEL_ID + ' .' + P + 'tab{background:transparent;color:#fff;border:none;' +
      'border-radius:8px;padding:6px 10px;font-size:12px;font-weight:600;cursor:pointer;}' +
      '#' + PANEL_ID + ' .' + P + 'tab.' + P + 'on{background:rgba(255,255,255,0.18);}' +
      '#' + PANEL_ID + ' .' + P + 'x{margin-left:auto;background:transparent;color:#fff;' +
      'border:none;font-size:14px;cursor:pointer;padding:4px 8px;}' +
      '#' + PANEL_ID + ' .' + P + 'list{overflow-y:auto;padding:0 8px 10px 8px;}' +
      '#' + PANEL_ID + ' .' + P + 'row{display:flex;align-items:center;gap:8px;' +
      'padding:6px;border-radius:8px;}' +
      '#' + PANEL_ID + ' .' + P + 'row:hover{background:rgba(255,255,255,0.08);}' +
      '#' + PANEL_ID + ' .' + P + 'thumb{width:44px;height:44px;object-fit:cover;' +
      'border-radius:6px;background:#000;flex:none;}' +
      '#' + PANEL_ID + ' .' + P + 'url{flex:1;min-width:0;overflow:hidden;' +
      'text-overflow:ellipsis;white-space:nowrap;opacity:0.85;display:block;}' +
      '#' + PANEL_ID + ' .' + P + 'txt{flex:1;min-width:0;}' +
      '#' + PANEL_ID + ' .' + P + 'dim{display:inline-block;margin-top:2px;font-size:11px;' +
      'opacity:0.55;background:rgba(255,255,255,0.1);border-radius:4px;padding:0 5px;}' +
      '#' + PANEL_ID + ' .' + P + 'filter{display:flex;align-items:center;gap:6px;' +
      'padding:0 12px 8px 12px;opacity:0.85;}' +
      '#' + PANEL_ID + ' .' + P + 'sel{background:#2c2c2e;color:#fff;' +
      'border:1px solid rgba(255,255,255,0.25);border-radius:6px;font-size:12px;padding:3px 6px;}' +
      '#' + PANEL_ID + ' .' + P + 'copy{background:#2c2c2e;color:#fff;flex:none;' +
      'border:1px solid rgba(255,255,255,0.25);border-radius:8px;' +
      'padding:5px 10px;font-size:12px;cursor:pointer;}' +
      '#' + PANEL_ID + ' .' + P + 'empty{padding:18px;text-align:center;opacity:0.6;}' +
      '#' + PREV_ID + '{position:fixed;z-index:2147483647;display:none;pointer-events:none;' +
      'max-width:280px;max-height:280px;border-radius:10px;' +
      'border:1px solid rgba(255,255,255,0.3);box-shadow:0 12px 40px rgba(0,0,0,0.6);}';
    (document.head || document.documentElement).appendChild(st);
  }
  function firstHttp() {
    for (let i = 0; i < arguments.length; i++) {
      const u = arguments[i];
      if (u && u.indexOf('http') === 0) return u;
    }
    return null;
  }

  function pickLargestSrcset(img) {
    const ss = img.getAttribute('srcset');
    if (!ss) return null;
    let best = null, bestW = 0;
    const parts = ss.split(',');
    for (let i = 0; i < parts.length; i++) {
      const sp = parts[i].trim().split(/\s+/);
      const url = sp[0], desc = sp[1] || '';
      const w = /w$/.test(desc) ? parseInt(desc, 10) : 0;
      if (url && w > bestW) { best = url; bestW = w; }
    }
    return best;
  }

  function absUrl(u) {
    try { return new URL(u, location.href).href; } catch (e) { return null; }
  }

  function collectImages() {
    const out = [], seen = {};
    const JUNK = /\/(null|undefined)(\?|#|$)|blank|spacer|pixel|1x1/i;
    const add = function (url, w, h) {
      const a = absUrl(url);
      if (!a || a.indexOf('http') !== 0 || seen[a]) return;
      if (JUNK.test(a)) return; // lazy 플레이스홀더·1px 짜리 제외
      seen[a] = 1;
      out.push({ url: a, w: w || 0, h: h || 0 });
    };
    const sizeOf = function (img) {
      let w = 0, h = 0;
      try { w = img.naturalWidth || 0; h = img.naturalHeight || 0; } catch (e) {}
      if (!w || !h) {
        try {
          const r = img.getBoundingClientRect();
          w = Math.round(r.width) || 0; h = Math.round(r.height) || 0;
        } catch (e2) {}
      }
      return [w, h];
    };
    const imgs = document.images || [];
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      let ds = null;
      try { ds = img.dataset && (img.dataset.src || img.dataset.original || img.dataset.lazySrc); } catch (e) {}
      const s = sizeOf(img);
      add(firstHttp(pickLargestSrcset(img), img.currentSrc, img.src, ds), s[0], s[1]);
    }
    // og:image 우선
    const metas = document.querySelectorAll('meta[property="og:image"], meta[property="og:image:url"], meta[property="og:image:secure_url"]');
    for (let i = 0; i < metas.length; i++) {
      const c = metas[i].content;
      if (c && c.indexOf('http') === 0) {
        const a = absUrl(c);
        if (a && !seen[a]) { seen[a] = 1; out.unshift({ url: a, w: 0, h: 0 }); }
      }
    }
    // CSS 배경이미지 (상위 2000 노드, 과부하 방지)
    // 비싼 getComputedStyle 전에 getBoundingClientRect로 0크기 먼저 제외
    try {
      const els = document.querySelectorAll('*');
      const n = Math.min(els.length, 2000);
      for (let i = 0; i < n; i++) {
        const el = els[i];
        if (el.id && el.id.indexOf('mex-') === 0) continue; // 자기 UI 제외
        let rw = 0, rh = 0;
        try {
          const r = el.getBoundingClientRect();
          rw = Math.round(r.width) || 0; rh = Math.round(r.height) || 0;
        } catch (e2) {}
        if (!rw || !rh) continue;
        let bg = null;
        try { bg = getComputedStyle(el).backgroundImage; } catch (e) {}
        if (bg && bg.indexOf('url(') === 0) {
          const m = bg.match(/url\(["']?(https?:[^"')]+)["']?\)/);
          if (m) add(m[1], rw, rh);
        }
      }
    } catch (e) {}
    return out;
  }

  function collectVideos() {
    const out = [], seen = {};
    const add = function (url) {
      const a = absUrl(url);
      if (!a || a.indexOf('http') !== 0 || seen[a]) return;
      seen[a] = 1;
      out.push(a);
    };
    const og = [];
    const metas = document.querySelectorAll('meta[property="og:video"], meta[property="og:video:url"]');
    for (let i = 0; i < metas.length; i++) {
      if (metas[i].content && metas[i].content.indexOf('http') === 0) og.push(metas[i].content);
    }
    const vs = document.querySelectorAll('video');
    for (let i = 0; i < vs.length; i++) {
      const v = vs[i];
      const src = v.currentSrc || v.src;
      if (src && src.indexOf('http') === 0) add(src);
      else if (og[0]) add(og[0]);
      const ss = v.querySelectorAll('source[src]');
      for (let j = 0; j < ss.length; j++) add(ss[j].src);
    }
    // 인라인 스크립트 내 직접 파일 URL
    try {
      const rx = /(?:file|source|src)\s*[:=]\s*["'](https?:\/\/[^"']+?\.(?:mp4|m3u8|mpd)(?:\?[^"']*)?)["']/gi;
      const scs = document.querySelectorAll('script:not([src])');
      for (let i = 0; i < scs.length; i++) {
        const t = scs[i].textContent || '';
        let m;
        rx.lastIndex = 0;
        while ((m = rx.exec(t)) !== null) add(m[1]);
      }
    } catch (e) {}
    // 네트워크 리소스에서 미디어 후보
    try {
      const es = performance.getEntriesByType('resource') || [];
      for (let i = 0; i < es.length; i++) {
        if (/\.(mp4|m3u8|mpd|webm|mov)(\?|$)/i.test(es[i].name)) add(es[i].name);
      }
    } catch (e) {}
    for (let i = 0; i < og.length; i++) add(og[i]);
    return out;
  }

  function copyText(t, btn) {
    const done = function () {
      if (!btn) return;
      const old = btn.textContent;
      btn.textContent = '됨';
      setTimeout(function () { btn.textContent = old; }, 900);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(done, function () { fallback(); });
    } else fallback();
    function fallback() {
      try {
        const ta = document.createElement('textarea');
        ta.value = t;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        done();
      } catch (e) { log('copy fail'); }
    }
  }

  let wiz = null, panel = null, prev = null, wizTimer = null, tab = 'img';
  let lastX = 0, lastY = 0;
  let minW = 0; // 이미지 너비 필터 (0=전체)

  function ensureDom() {
    if (!document.documentElement) return false; // document-start 이른 시점 가드
    injectCss();
    if (!wiz) {
      wiz = document.createElement('div');
      wiz.id = WIZ_ID;
      wiz.textContent = '🪄';
      wiz.title = '미디어 추출';
      wiz.addEventListener('click', function (e) {
        e.stopPropagation();
        openPanel();
      });
      document.documentElement.appendChild(wiz);
    }
    if (!panel) {
      panel = document.createElement('div');
      panel.id = PANEL_ID;
      document.documentElement.appendChild(panel);
    }
    if (!prev) {
      prev = document.createElement('img');
      prev.id = PREV_ID;
      document.documentElement.appendChild(prev);
    }
    return true;
  }

  function clampPos(el, x, y) {
    const w = 380, h = 480;
    el.style.left = Math.max(8, Math.min(x, window.innerWidth - w - 8)) + 'px';
    el.style.top = Math.max(8, Math.min(y, window.innerHeight - h - 8)) + 'px';
  }

  function render() {
    const imgs = tab === 'img' ? collectImages() : [];
    const vids = tab === 'vid' ? collectVideos() : [];
    // 크기 필터: 너비 기준. 0(불명)은 측정 불가라 통과.
    const shown = tab === 'img'
      ? imgs.filter(function (im) { return !minW || !im.w || im.w >= minW; })
      : vids;
    const list = tab === 'img' ? shown : vids;
    let h = '<div class="' + P + 'head"><span>🪄 미디어 추출</span>' +
      '<div class="' + P + 'tabs">' +
      '<button class="' + P + 'tab' + (tab === 'img' ? ' ' + P + 'on' : '') + '" data-t="img">이미지' +
      (tab === 'img' ? ' (' + shown.length + '/' + imgs.length + ')' : '') + '</button>' +
      '<button class="' + P + 'tab' + (tab === 'vid' ? ' ' + P + 'on' : '') + '" data-t="vid">영상' +
      (tab === 'vid' ? ' (' + vids.length + ')' : '') + '</button>' +
      '</div><button class="' + P + 'x">✕</button></div>';
    if (tab === 'img') {
      h += '<div class="' + P + 'filter"><span>크기</span><select class="' + P + 'sel">' +
        '<option value="0">전체</option>' +
        '<option value="200"' + (minW === 200 ? ' selected' : '') + '>너비 200+</option>' +
        '<option value="500"' + (minW === 500 ? ' selected' : '') + '>너비 500+</option>' +
        '<option value="1000"' + (minW === 1000 ? ' selected' : '') + '>너비 1000+</option>' +
        '</select></div>';
    }
    h += '<div class="' + P + 'list">';
    if (!list.length) {
      h += '<div class="' + P + 'empty">' + (tab === 'img' ? '이미지 없음' : '영상 없음 (blob·DRM 제외)') + '</div>';
    } else {
      for (let i = 0; i < list.length; i++) {
        const raw = tab === 'img' ? list[i].url : list[i];
        const u = raw.replace(/&/g, '&amp;').replace(/</g, '&lt;');
        const dim = tab === 'img'
          ? '<span class="' + P + 'dim">' + (list[i].w ? list[i].w + '×' + list[i].h : '?') + '</span>'
          : '';
        h += '<div class="' + P + 'row" data-u="' + u + '">' +
          (tab === 'img' ? '<img class="' + P + 'thumb" src="' + u + '" loading="lazy">' : '<span>🎬</span>') +
          '<span class="' + P + 'txt"><span class="' + P + 'url" title="' + u + '">' + u + '</span>' + dim + '</span>' +
          '<button class="' + P + 'copy">복사</button></div>';
      }
    }
    panel.innerHTML = h + '</div>';
    const sel = panel.querySelector('.' + P + 'sel');
    if (sel) {
      sel.addEventListener('change', function () {
        minW = parseInt(sel.value, 10) || 0;
        render();
      });
    }
    const tabs = panel.querySelectorAll('[data-t]');
    for (let i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        tab = this.getAttribute('data-t');
        render();
      });
    }
    panel.querySelector('.' + P + 'x').addEventListener('click', closePanel);
    const rows = panel.querySelectorAll('.' + P + 'row');
    for (let i = 0; i < rows.length; i++) {
      (function (row) {
        const url = row.getAttribute('data-u');
        row.querySelector('.' + P + 'copy').addEventListener('click', function () {
          copyText(url, this);
        });
        if (tab === 'img') {
          row.addEventListener('mouseenter', function () {
            prev.src = url;
            const r = row.getBoundingClientRect();
            prev.style.display = 'block';
            prev.style.left = Math.max(8, r.left - 292) + 'px';
            prev.style.top = Math.max(8, Math.min(r.top, window.innerHeight - 292)) + 'px';
          });
          row.addEventListener('mouseleave', function () {
            prev.style.display = 'none';
            prev.removeAttribute('src');
          });
        }
      })(rows[i]);
    }
  }

  function openPanel() {
    if (!ensureDom() || !panel) return;
    hideWiz();
    render();
    clampPos(panel, lastX, lastY);
    panel.classList.add(P + 'open');
    log('open tab=' + tab);
  }

  function closePanel() {
    if (panel) panel.classList.remove(P + 'open');
    if (prev) { prev.style.display = 'none'; prev.removeAttribute('src'); }
  }

  // 네이티브 메뉴는 별도 OS 창 → 위치·크기를 JS로 읽을 수 없고 z-index로 덮을 수도 없다.
  // macOS 27: 메뉴 맨 위 'Siri에게 물어보기' 삽입으로 커서 주변 오프셋이 깨짐
  // → 커서 반대편 레일(같은 높이)에 표시해 메뉴가 커지든 위로 뒤집히든 겹치지 않게.
  function showWiz(x, y) {
    if (!ensureDom() || !wiz) return;
    lastX = x; lastY = y;
    closePanel();
    wiz.classList.add(P + 'open');
    const s = WIZ_SIZE, RAIL = 12;
    const lx = (x < window.innerWidth / 2) ? window.innerWidth - s - RAIL : RAIL;
    const ly = Math.max(8, Math.min(y - s / 2, window.innerHeight - s - 8));
    wiz.style.left = lx + 'px';
    wiz.style.top = ly + 'px';
    if (wizTimer) clearTimeout(wizTimer);
    wizTimer = setTimeout(hideWiz, WIZ_HIDE_MS);
  }

  function hideWiz() {
    if (wiz) wiz.classList.remove(P + 'open');
    if (wizTimer) { clearTimeout(wizTimer); wizTimer = null; }
  }

  function bind() {
    // 네이티브 메뉴 유지: preventDefault 호출 금지
    document.addEventListener('contextmenu', function (e) {
      try { showWiz(e.clientX, e.clientY); } catch (err) {}
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closePanel(); hideWiz(); }
    }, true);
    document.addEventListener('mousedown', function (e) {
      if (panel && panel.classList.contains(P + 'open') && wiz &&
          !panel.contains(e.target) && e.target !== wiz && !wiz.contains(e.target)) {
        closePanel();
      }
    }, true);
    window.addEventListener('scroll', function () { hideWiz(); }, true);
    window.addEventListener('resize', function () { hideWiz(); closePanel(); }, true);
  }

  // 리스너를 먼저 걸어 document-start 예외와 무관하게 우클릭 감지 보장.
  // DOM 생성은 documentElement가 준비된 뒤 (실패 시 DOMContentLoaded에서 재시도).
  bind();
  ensureDom();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { ensureDom(); });
  }
  log('loaded');
})();
