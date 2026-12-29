// ==UserScript==
// @name         [Ethan Lee] Hider
// @namespace    safari-userscript-hider
// @version      0.1.10
// @description  표준 광고 슬롯, 광고 커스텀 엘리먼트, AD/광고/Sponsored 배지 배너, 자가 호스팅/고정 팝업·전면 인터스티셜·인페이지 푸시·영상 슬라이더 광고를 자동으로 숨깁니다. Alt+클릭으로 수동 숨김(사이트별 기억), Alt+Shift+클릭으로 초기화. 화면 숨김만 하며 네트워크 차단은 하지 않습니다.
// @author       Ethan Lee
// @match        *://*/*
// @run-at       document-start
// @grant        none
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';
  if (window.top !== window.self) return; // 최상위 프레임만
  if (globalThis.__bahLoaded) return;
  globalThis.__bahLoaded = true;

  const VERSION = '0.1.10';
  globalThis.__bahVersion = VERSION;

  const HIDDEN_CLASS = 'bah-hidden';
  const DATA_ATTR = 'data-bah';
  const STYLE_ID = 'bah-style';
  const TOAST_ID = 'bah-toast';
  const STORAGE_KEY = 'bah.manual.v1';
  const MAX_RULES_PER_HOST = 80;
  const MAX_RULES_TOTAL = 200;

  // 표준 광고 슬롯·네트워크. .ad_banner 처럼 검색창·댓글에도 쓰이는 넓은 클래스는 넣지 않는다.
  const AUTO_SELECTORS = [
    'ins.adsbygoogle',
    'ins.adsbygoogle + br',
    'ins.kakao_ad_area',
    // Adsterra 등 표준 ad placeholder. 안에 주입되는 고정 오버레이는 구조 감지로도 숨긴다(v0.1.7).
    'ins[data-zoneid]',
    '[data-ad-slot]',
    '[data-ad-client]',
    '[data-ad-unit]',
    '[id^="google_ads_iframe"]',
    '[id^="aswift_"]',
    'iframe[name^="google_ads_iframe"]',
    'iframe[name^="aswift_"]',
    'iframe[src*="doubleclick.net"]',
    'iframe[src*="googlesyndication.com"]',
    'iframe[src*="adservice.google."]',
    'iframe[src*="naverads"]',
    'iframe[src*="adfit"]',
    'iframe[src*="adnxs.com"]',
    'iframe[src*="amazon-adsystem.com"]',
    'iframe[src*="taboola.com"]',
    'iframe[src*="outbrain.com"]',
    'div[id^="div-gpt-ad"]',
    'div[id*="div-gpt-ad"]',
    '#naverAd',
    '.naver_ad',
    '#n_view_shop_wrap',
    '[id^="n_view_shop_"]',
    '.shop_naver',
    // 자가 호스팅(퍼스트파티) 광고 컨테이너. .ad_banner는 클리앙 검색·댓글에도 쓰여 제외한다.
    '[id="ad"]',
    '[id="ads"]',
    '[id^="ad-"]',
    '[id^="ad_"]',
    '[id^="ads-"]',
    '[id^="ads_"]',
    '[id^="advert"]',
    // Gmail은 메일 본문 래퍼가 class="adn ads"라 .ads/.ad를 그대로 쓰면 본문이 통째로 사라진다(v0.1.4).
    '[class~="ad"]:not(.adn)',
    '[class~="ads"]:not(.adn)',
    '[class~="advert"]',
    '[class~="advertisement"]',
    '[class~="ad-banner"]',
    '[class^="ad-banner"]',
    '[class*=" ad-banner"]',
    '[class~="ad-container"]',
    '[class~="ad-wrapper"]',
    '[class~="ad-slot"]',
    '[class~="ad-unit"]',
    '[class~="ad-box"]',
    '[class^="adver"]',
    '[class*=" adver"]'
  ];
  // Gmail·MediaFire는 클래스 토큰 광고 선택자(.ad/.ads)를 적용하지 않는다.
  // - Gmail: 메일 본문 래퍼 class="adn ads"
  // - MediaFire: 다운로드 박스 class="ads dl-box" (v0.1.5)
  const IS_GMAIL_HOST = /(^|\.)mail\.google\.com$/i.test(window.location.hostname || '');
  const IS_MEDIAFIRE_HOST = /(^|\.)mediafire\.com$/i.test(window.location.hostname || '');
  const CLASS_TOKEN_AD_DISABLED = IS_GMAIL_HOST || IS_MEDIAFIRE_HOST;
  const AUTO_LIST = CLASS_TOKEN_AD_DISABLED
    ? AUTO_SELECTORS.filter(function (s) { return s !== '[class~="ad"]:not(.adn)' && s !== '[class~="ads"]:not(.adn)'; })
    : AUTO_SELECTORS;
  const AUTO_SELECTOR_ALL = AUTO_LIST.join(',');

  // 배지 후보: 짧은 텍스트만 검사하므로 span 계열도 포함한다.
  const BADGE_CANDIDATE_SELECTOR = [
    '[class*="ad-label" i]',
    '[class*="ad_label" i]',
    '[class*="adlabel" i]',
    '[class*="ad-badge" i]',
    '[class*="ad_badge" i]',
    '[class*="adbadge" i]',
    '[class*="banner-label" i]',
    '[class*="banner_label" i]',
    '[class*="bannerlabel" i]',
    '[class*="ad-tag" i]',
    '[class*="ad_tag" i]',
    '[class*="ad-flag" i]',
    '[class*="ad_flag" i]',
    '[class*="sponsor" i]',
    '[class*="promo" i]',
    '[data-ad-label]',
    '[aria-label*="광고"]',
    '[aria-label*="sponsor" i]',
    'span',
    'em',
    'small',
    'b',
    'strong',
    'i',
    'label'
  ].join(',');

  // 흔한 자가 호스팅 광고 id(ad1, ad_731, ads2 등). CSS 선택자만으로는 숫자 패턴을 못 잡아 JS로 검사한다.
  const GENERIC_AD_ID_SELECTOR = '[id^="ad" i]';
  const GENERIC_AD_ID_RE = /^(ad|ads|advert|advertise|advertisement)([-_]?\d+)?$/i;

  // Adsterra Social Bar 등이 html/body 직속으로 넣는 전면 광고 iframe.
  // id·class가 container-<32~40자리 hex>이고 src 없이 document.write로 크리에이티브를 채운다(v0.1.6).
  // 이름 규칙이 달라도 html/body 직속 고정·고z-index·빈 src iframe은 같은 방식의 광고 주입으로 본다.
  const INJECTED_AD_FRAME_RE = /^container-[0-9a-f]{20,}$/i;

  // Adsterra In-Page Push·Video Slider·Fullpage Interstitial 등 주입형 오버레이.
  // id/class가 랜덤화돼도 남는 네트워크 위젯 토큰(msg-ipp, msg-video-slider, ex-over-top...)을
  // 보조 신호로 쓴다(v0.1.7).
  const AD_OVERLAY_MARK_RE = /(?:^|[-_])(?:(?:msg|exo)[-_](?:ipp|video[-_]?(?:slider|outstream)|outstream|sticky|im|fullpage|interstitial)|ex[-_]over)(?:[-_]|$)/i;
  const AD_OVERLAY_HOLDER_SELECTOR = 'ins, [class*="msg-" i], [id*="msg-" i], [class*="exo-" i], [id*="exo-" i], [class*="ex-over" i], [id*="ex-over" i], [class*="outstream" i], [id*="outstream" i], [class*="fullpage" i], [id*="fullpage" i], [class*="interstitial" i], [id*="interstitial" i]';
  const AD_OVERLAY_CLOSE_SELECTOR = 'img[alt*="close" i], [aria-label*="close" i], [title*="close" i], [class*="close" i], [id*="close" i]';

  // 자가 호스팅 배너가 이미지 링크로 흔한 광고 리디렉트 경로(/go/, /out/, /click/ 등)를 쓰는 경우.
  const AD_REDIRECT_ANCHOR_SELECTOR = 'a[href*="/go/"], a[href*="/out/"], a[href*="/click/"], a[href*="/adclick/"], a[href*="/banner/"], a[href*="/banners/"], a[href*="/ads/"], a[href*="/ad/"]';
  const AD_REDIRECT_RE = /^(?:https?:\/\/[^/]+)?\/(?:go|out|click|adclick|banner|banners|ads|ad)\//i;

  // 퍼스트파티 이미지에 외부 제휴/광고 링크를 건 배너(예: /img/banner-*.jpg → 외부 ?ttref= 링크).
  // 이미지 전용 + 외부 링크 + (nofollow/sponsored 또는 추적 파라미터) + 표준 배너 크기/배너 힌트 조합만 숨긴다.
  const AFFILIATE_LINK_SELECTOR = [
    'a[rel~="nofollow"]',
    'a[rel~="sponsored"]',
    'a[href*="ttref="]',
    'a[href*="utm_source="]',
    'a[href*="utm_medium="]',
    'a[href*="utm_campaign="]',
    'a[href*="aff="]',
    'a[href*="affiliate="]',
    'a[href*="clickid="]',
    'a[href*="gclid="]',
    'a[href*="fbclid="]'
  ].join(',');
  const AFFILIATE_TRACKING_RE = /[?&](ttref|utm_source|utm_medium|utm_campaign|utm_term|utm_content|aff|aff_id|affiliate|ref|referrer|clickid|click_id|gclid|fbclid|yclid|msclkid|mc_eid|igshid|ttclid|twclid|srsltid)=/i;
  const AD_BANNER_SIZES = [
    [728, 90], [970, 90], [970, 250], [300, 250], [336, 280], [320, 50], [320, 100],
    [468, 60], [160, 600], [300, 600], [300, 100], [250, 250], [234, 60], [120, 600], [125, 125]
  ];
  const AD_MEDIA_HINT_RE = /(^|[\/_.\-])(ad|ads|advert|advertisement|banner|sponsor|sponsored|promo|promotion|affiliate)([\/_.\-]|$)/i;

  const BADGE_RE = /^(ad|ads|advert|adverts|advertisement|sponsored|sponsor|promoted|promotion|광고|스폰서|협찬|프로모션)$/i;
  const AD_TOKEN_RE = /^(ad|ads|advert|adverts|advertisement|advertising|banner|sponsor|sponsored|promo|promoted|promotion|adslot|adunit|adlist)$/i;
  const SKIP_TAGS = {
    SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1, LINK: 1, META: 1
  };
  const STOP_WRAPPER_TAGS = {
    HTML: 1, HEAD: 1, BODY: 1, MAIN: 1, ARTICLE: 1, NAV: 1, HEADER: 1, FOOTER: 1
  };

  let styleApplied = false;
  let toastEl = null;
  let toastTimer = 0;
  let observer = null;
  let scanTimer = 0;
  let pendingRoots = [];
  let pendingAttrScan = false;
  let started = false;
  let storageWarned = false;

  const hostKey = window.location.host || window.location.hostname || 'local';
  let manualRules = loadManualRules();

  function log() {
    try {
      const args = Array.prototype.slice.call(arguments);
      args.unshift('[BAH]');
      if (window.console && console.log) console.log.apply(console, args);
    } catch (e) {}
  }

  function buildCss() {
    return [
      AUTO_SELECTOR_ALL + ' { display: none !important; }',
      '.' + HIDDEN_CLASS + ' { display: none !important; }',
      '#' + TOAST_ID + ' {',
      '  position: fixed !important; right: 16px !important; bottom: 16px !important;',
      '  z-index: 2147483647 !important; max-width: min(340px, calc(100vw - 32px)) !important;',
      '  box-sizing: border-box !important; display: block !important;',
      '  padding: 9px 12px !important; border-radius: 8px !important;',
      '  background: rgba(20, 20, 24, 0.94) !important; color: #fff !important;',
      '  font: 500 12px/1.45 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;',
      '  letter-spacing: 0 !important; text-align: left !important; white-space: normal !important;',
      '  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.28) !important;',
      '  opacity: 0 !important; transform: translateY(6px) !important;',
      '  transition: opacity 0.16s ease, transform 0.16s ease !important;',
      '  pointer-events: none !important;',
      '}',
      '#' + TOAST_ID + '.bah-show { opacity: 1 !important; transform: translateY(0) !important; }'
    ].join('\n');
  }

  function ensureStyle() {
    if (styleApplied) return;
    const css = buildCss();
    try {
      if (typeof CSSStyleSheet === 'function' && 'adoptedStyleSheets' in document) {
        const sheet = new CSSStyleSheet();
        if (sheet && typeof sheet.replaceSync === 'function') {
          sheet.replaceSync(css);
          document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);
          styleApplied = true;
          return;
        }
      }
    } catch (e) {}
    const host = document.head || document.documentElement;
    if (!host) return;
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = css;
      host.appendChild(style);
    }
    styleApplied = true;
  }

  function loadManualRules() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
      const clean = {};
      Object.keys(parsed).forEach(function (host) {
        const list = parsed[host];
        if (!Array.isArray(list)) return;
        const rules = [];
        for (let i = 0; i < list.length && rules.length < MAX_RULES_PER_HOST; i++) {
          const sel = list[i];
          if (typeof sel === 'string' && sel.length > 0 && sel.length <= 500 && rules.indexOf(sel) === -1) {
            rules.push(sel);
          }
        }
        if (rules.length) clean[String(host)] = rules;
      });
      return clean;
    } catch (e) {
      return {};
    }
  }

  function persistManualRules() {
    try {
      const hosts = Object.keys(manualRules);
      // 오래된 호스트부터 정리해 저장소가 무한히 커지지 않게 한다.
      while (hosts.length > MAX_RULES_TOTAL) {
        const old = hosts.shift();
        delete manualRules[old];
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(manualRules));
    } catch (e) {
      if (!storageWarned) {
        storageWarned = true;
        log('저장소 사용 불가 — 이 문서에서만 수동 규칙을 유지합니다.');
      }
    }
  }

  function hostRules() {
    const list = manualRules[hostKey];
    return Array.isArray(list) ? list : [];
  }

  function isOwnNode(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.id === TOAST_ID || el.id === STYLE_ID) return true;
    try {
      return !!(el.closest && el.closest('#' + TOAST_ID));
    } catch (e) {
      return false;
    }
  }

  function isHidden(el) {
    return !!(el && el.nodeType === 1 && el.classList && el.classList.contains(HIDDEN_CLASS));
  }

  function isHiddenOrInside(el) {
    if (!el || el.nodeType !== 1) return false;
    if (isHidden(el)) return true;
    try {
      return !!(el.closest && el.closest('.' + HIDDEN_CLASS));
    } catch (e) {
      return false;
    }
  }

  // Gmail 본문(.adn.ads)·MediaFire 다운로드 박스(.ads.dl-box)처럼
  // 클래스 이름에 ad/ads가 있어도 광고가 아닌 콘텐츠 영역.
  function isProtectedContent(el) {
    if (!el || el.nodeType !== 1) return false;
    try {
      if (IS_GMAIL_HOST && el.closest && el.closest('.adn')) return true;
      if (IS_MEDIAFIRE_HOST && el.closest && el.closest('.dl-box, #download_link, #downloadButton, .dl-btn-form')) return true;
    } catch (e) {}
    return false;
  }

  function containsProtectedContent(el) {
    if (!el || el.nodeType !== 1) return false;
    if (isProtectedContent(el)) return true;
    try {
      if (IS_MEDIAFIRE_HOST && el.querySelector && el.querySelector('.dl-box, #download_link, #downloadButton')) return true;
    } catch (e) {}
    return false;
  }

  function hasAdNameTokens(raw) {
    if (!raw) return false;
    const spaced = String(raw).replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
    const tokens = spaced.split(/[^a-z0-9]+/);
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i] && AD_TOKEN_RE.test(tokens[i])) return true;
    }
    return false;
  }

  function isAdLike(el) {
    if (!el || el.nodeType !== 1) return false;
    if (isProtectedContent(el)) return false;
    let raw = el.id || '';
    const cls = el.className;
    if (typeof cls === 'string') raw += ' ' + cls;
    else if (cls && typeof cls.baseVal === 'string') raw += ' ' + cls.baseVal;
    if (!raw.trim()) return false;
    return hasAdNameTokens(raw);
  }

  const AD_STRICT_TOKEN_RE = /^(ad|ads|advert|adverts|advertisement|advertising|adslot|adunit|adlist|sponsor|sponsored|promoted)$/i;

  // Shreddit(shreddit-ad-post 등)처럼 광고를 커스텀 엘리먼트 태그명으로 렌더링하는 사이트를
  // 사이트명 하드코딩 없이 잡는다. 태그명에 하이픈이 있고 세그먼트가 엄격 광고 토큰이면 후보.
  // v0.1.10: `banner`·`promo` 토큰은 제외한다 — Reddit 설정의 배너 이미지 UI
  // (shreddit-profile-banner, faceplate-banner, banner-controller 등)처럼 일반 UI 태그를 오탐으로 숨기지 않는다.
  function hasAdTagName(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName || '';
    if (tag.indexOf('-') === -1) return false;
    const spaced = String(tag).replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
    const tokens = spaced.split(/[^a-z0-9]+/);
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i] && AD_STRICT_TOKEN_RE.test(tokens[i])) return true;
    }
    return false;
  }
  const AD_MARKER_ATTRS = ['data-testid', 'data-test-id', 'data-before-content', 'data-ad-type'];

  function hasAdDataMarker(el) {
    if (!el || el.nodeType !== 1 || !el.getAttribute) return false;
    for (let i = 0; i < AD_MARKER_ATTRS.length; i++) {
      const value = el.getAttribute(AD_MARKER_ATTRS[i]) || '';
      if (!value) continue;
      const spaced = String(value).replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
      const tokens = spaced.split(/[^a-z0-9]+/);
      for (let j = 0; j < tokens.length; j++) {
        if (tokens[j] && AD_STRICT_TOKEN_RE.test(tokens[j])) return true;
      }
    }
    return false;
  }

  function scanAdCustomElements(root) {
    if (!root) return;
    const candidates = [];
    if (root.nodeType === 1 && (hasAdTagName(root) || hasAdDataMarker(root))) candidates.push(root);
    if (root.querySelectorAll) {
      let all;
      try { all = root.querySelectorAll('*'); } catch (e) { all = null; }
      if (all) {
        for (let i = 0; i < all.length; i++) {
          const el = all[i];
          if (hasAdTagName(el) || hasAdDataMarker(el)) candidates.push(el);
        }
      }
    }
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (!el || el.nodeType !== 1) continue;
      if (SKIP_TAGS[el.tagName] || STOP_WRAPPER_TAGS[el.tagName]) continue;
      if (isOwnNode(el) || isHiddenOrInside(el)) continue;
      if (isProtectedContent(el)) continue;
      // 페이지 본문 전체를 감싸는 레이아웃 래퍼는 건드리지 않는다.
      try {
        if (el.querySelector && el.querySelector('main, [role="main"]')) continue;
      } catch (e) {}
      hideNodeLogged(el, 'ad-element', '광고 엘리먼트 숨김');
    }
  }

  function isCardRect(el, minHeight) {
    if (!el || el.nodeType !== 1) return false;
    if (el === document.body || el === document.documentElement) return false;
    const r = el.getBoundingClientRect();
    if (!r || r.width < 50 || r.height < (minHeight || 18)) return false;
    const vw = window.innerWidth || document.documentElement.clientWidth || 1024;
    const vh = window.innerHeight || document.documentElement.clientHeight || 768;
    if (r.width > vw * 1.3) return false;
    if (r.height > Math.max(320, vh * 0.75)) return false;
    if (r.width * r.height > vw * vh * 0.45) return false;
    return true;
  }

  function canHideWrapper(p) {
    if (!p || p.nodeType !== 1) return false;
    if (p === document.body || p === document.documentElement) return false;
    if (isOwnNode(p)) return false;
    if (containsProtectedContent(p)) return false;
    if (STOP_WRAPPER_TAGS[p.tagName]) return false;
    const kids = p.childNodes;
    let sawElement = false;
    for (let i = 0; i < kids.length; i++) {
      const n = kids[i];
      if (n.nodeType === 3) {
        if (n.nodeValue && n.nodeValue.trim()) return false;
        continue;
      }
      if (n.nodeType !== 1) continue;
      if (isOwnNode(n)) continue;
      if (SKIP_TAGS[n.tagName]) continue;
      sawElement = true;
      if (isHidden(n) || n.getAttribute(DATA_ATTR)) continue;
      let cs = null;
      try { cs = getComputedStyle(n); } catch (e) {}
      if (cs && (cs.display === 'none' || cs.visibility === 'hidden')) continue;
      return false;
    }
    return sawElement;
  }

  function applyHidden(el, reason) {
    el.classList.add(HIDDEN_CLASS);
    el.setAttribute(DATA_ATTR, reason);
    el.style.setProperty('display', 'none', 'important');
  }

  function cleanupWrappers(el, reason) {
    let cur = el;
    for (let depth = 0; depth < 4; depth++) {
      const p = cur.parentElement;
      if (!p || !canHideWrapper(p)) break;
      if (!isHidden(p)) {
        applyHidden(p, reason + '-wrapper');
        log('빈 광고 래퍼 숨김:', p.tagName.toLowerCase() + (p.id ? '#' + p.id : ''));
      }
      cur = p;
    }
  }

  function hideNode(el, reason) {
    if (!el || el.nodeType !== 1) return false;
    if (el === document.body || el === document.documentElement) return false;
    if (SKIP_TAGS[el.tagName]) return false;
    if (isOwnNode(el)) return false;
    if (isHidden(el)) return false;
    applyHidden(el, reason);
    cleanupWrappers(el, reason);
    return true;
  }

  function describeEl(el) {
    if (!el || el.nodeType !== 1) return '';
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const cls = typeof el.className === 'string' ? el.className.trim() : '';
    if (cls) s += '.' + cls.split(/\s+/).slice(0, 2).join('.');
    return s;
  }

  function hideNodeLogged(el, reason, message) {
    if (hideNode(el, reason)) {
      log((message || '숨김') + ' [' + reason + ']:', describeEl(el));
      return true;
    }
    return false;
  }

  function processAuto(root) {
    if (!root) return;
    if (root.nodeType === 1) {
      if (!SKIP_TAGS[root.tagName] && !isOwnNode(root) && !isHiddenOrInside(root)) {
        try {
          if (root.matches(AUTO_SELECTOR_ALL)) hideNodeLogged(root, 'auto', '광고 슬롯 숨김');
        } catch (e) {}
      }
    }
    if (root.querySelectorAll) {
      let found;
      try { found = root.querySelectorAll(AUTO_SELECTOR_ALL); } catch (e) { found = null; }
      if (found) {
        for (let i = 0; i < found.length; i++) {
          const el = found[i];
          if (isOwnNode(el) || isHiddenOrInside(el)) continue;
          hideNodeLogged(el, 'auto', '광고 슬롯 숨김');
        }
      }
    }
    scanGenericAdIds(root);
    scanAdCustomElements(root);
    scanRedirectBanners(root);
    scanAffiliateBanners(root);
    scanFloatingPopups(root);
  }

  function isFixedElement(el) {
    if (!el || el.nodeType !== 1) return false;
    try { return getComputedStyle(el).position === 'fixed'; } catch (e) { return false; }
  }

  function pushFixedCandidates(root, candidates) {
    if (!root || root.nodeType !== 1 || !root.querySelectorAll) return;
    const add = function (el) {
      if (!el || el.nodeType !== 1 || el === document.body || el === document.documentElement) return;
      if (candidates.indexOf(el) === -1) candidates.push(el);
    };
    if (isFixedElement(root)) add(root);
    let nested = null;
    try { nested = root.querySelectorAll('div, section, aside, iframe, ins'); } catch (e) { nested = null; }
    if (!nested || !nested.length) return;
    // 큰 서브트리(사이트 라우트 교체 등)에서 모든 노드의 computed style을 읽지 않는다.
    if (nested.length <= 600) {
      for (let i = 0; i < nested.length; i++) {
        if (isFixedElement(nested[i])) add(nested[i]);
      }
      return;
    }
    let marked = null;
    try {
      marked = root.querySelectorAll('[class*="msg-" i], [id*="msg-" i], [class*="exo-" i], [id*="exo-" i], [class*="ex-over" i], [id*="ex-over" i]');
    } catch (e) { marked = null; }
    if (!marked) return;
    const limit = Math.min(marked.length, 80);
    for (let i = 0; i < limit; i++) {
      let n = marked[i];
      for (let up = 0; up < 4 && n && n !== root.parentElement; up++, n = n.parentElement) {
        if (isFixedElement(n)) { add(n); break; }
      }
    }
  }

  function addFixedAncestorCandidates(start, candidates, includeSelf, maxDepth) {
    let n = start;
    if (!includeSelf && n) n = n.parentElement;
    const add = function (el) {
      if (!el || el.nodeType !== 1 || el === document.body || el === document.documentElement) return;
      if (candidates.indexOf(el) === -1) candidates.push(el);
    };
    const depthLimit = maxDepth || 12;
    for (let depth = 0; n && n.nodeType === 1 && n !== document.body && n !== document.documentElement && depth < depthLimit; depth++, n = n.parentElement) {
      if (isFixedElement(n)) { add(n); break; }
    }
  }

  // 토큰이 랜덤화된(neverblock) 영상 슬라이더는 큰 사이트 루트(#app 등) 안쪽에 들어가
  // 전체 스캔의 후보 탐색에 걸리지 않는다. <video>/<iframe>에서 가장 가까운 고정 조상을 찾아 잡는다.
  function pushFixedMediaAncestors(root, candidates) {
    if (!root || !candidates) return;
    const consider = function (node) {
      if (!node || node.nodeType !== 1) return;
      addFixedAncestorCandidates(node, candidates, true, 12);
    };
    if (root.nodeType === 1 && root.matches) {
      try { if (root.matches('video, iframe')) consider(root); } catch (e) {}
    }
    if (!root.querySelectorAll) return;
    let media = null;
    try { media = root.querySelectorAll('video, iframe'); } catch (e) { media = null; }
    if (!media || !media.length) return;
    const limit = Math.min(media.length, 120);
    for (let i = 0; i < limit; i++) consider(media[i]);
  }

  // 분석·광고 스크립트가 body에 늦게 붙이는 모서리 고정 팝업과 인페이지 푸시·영상 슬라이더.
  function scanFloatingPopups(root) {
    if (!root) return;
    const candidates = [];
    const isFullRoot = root.nodeType === 9 || root === document.documentElement || root === document.body;
    if (root.nodeType === 1 && !isFullRoot) {
      if (root.parentElement === document.body || root.parentElement === document.documentElement) {
        candidates.push(root);
      }
      // 기존 고정 컨테이너 안에 내용만 나중에 채워진 경우(innerHTML/append)도 고정 조상을 다시 검사한다.
      addFixedAncestorCandidates(root, candidates, true, 12);
      // 새로 추가된 서브트리 안의 고정 오버레이도 검사한다(Adsterra 요소는 placeholder 안쪽에 중첩 주입됨).
      pushFixedCandidates(root, candidates);
    }
    pushFixedMediaAncestors(root, candidates);
    if (root.querySelectorAll) {
      let found = null;
      try {
        if (root.nodeType === 9 || root === document.documentElement) {
          found = root.querySelectorAll('html > iframe, html > div, html > section, html > aside, html > ins, body > div, body > section, body > aside, body > iframe, body > ins');
        } else if (root !== document.body) {
          const all = root.querySelectorAll('div, section, aside, iframe, ins');
          found = [];
          for (let i = 0; i < all.length; i++) {
            const p = all[i].parentElement;
            if (p === document.body || p === document.documentElement) found.push(all[i]);
          }
        }
      } catch (e) { found = null; }
      if (found) {
        for (let i = 0; i < found.length; i++) {
          const el = found[i];
          if (candidates.indexOf(el) !== -1) continue;
          candidates.push(el);
          // body 직속 래퍼 안에 고정 카드가 들어 있는 경우(작은 래퍼 또는 광고 위젯 토큰 보유)만 하위를 본다.
          let smallOrMarked = false;
          if (el.tagName === 'INS' || hasAdOverlayMark(el)) {
            smallOrMarked = true;
          } else {
            try {
              const count = el.querySelectorAll('*').length;
              smallOrMarked = count <= 600;
            } catch (e) {}
          }
          if (smallOrMarked) pushFixedCandidates(el, candidates);
        }
      }
      if (isFullRoot) {
        // 초기 스캔에서 placeholder/광고 위젯 토큰 주변의 고정 오버레이도 잡는다.
        let holders = null;
        try {
          holders = root.querySelectorAll(AD_OVERLAY_HOLDER_SELECTOR);
        } catch (e) { holders = null; }
        if (holders && holders.length) {
          const limit = Math.min(holders.length, 120);
          for (let i = 0; i < limit; i++) {
            const h = holders[i];
            if (isHiddenOrInside(h)) continue;
            let fixedAncestor = isFixedElement(h) ? h : null;
            if (!fixedAncestor) {
              let p = h.parentElement;
              for (let up = 0; up < 3 && p && p !== document.body; up++, p = p.parentElement) {
                if (isFixedElement(p)) { fixedAncestor = p; break; }
              }
            }
            if (fixedAncestor && candidates.indexOf(fixedAncestor) === -1) candidates.push(fixedAncestor);
            pushFixedCandidates(h, candidates);
          }
        }
      }
    }
    hideFloatingCandidates(candidates);
  }

  function hideFloatingCandidates(candidates) {
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (!el || el.nodeType !== 1 || isHiddenOrInside(el)) continue;
      if (isInjectedAdFrame(el)) {
        hideNodeLogged(el, 'injected-frame', '광고 네트워크 주입 iframe 숨김');
        continue;
      }
      if (isInjectedAdWrapper(el)) {
        hideNodeLogged(el, 'injected-frame', '광고 네트워크 주입 오버레이 숨김');
        continue;
      }
      if (isFloatingAdPopup(el)) {
        hideNodeLogged(el, 'floating-popup', '고정 팝업 광고 숨김');
        continue;
      }
      if (isFullpageInterstitialAd(el)) {
        hideNodeLogged(el, 'interstitial', '전면 광고 오버레이 숨김');
        continue;
      }
      if (isInPagePushAd(el)) {
        hideNodeLogged(el, 'in-page-push', '인페이지 푸시 광고 숨김');
        continue;
      }
      if (isVideoSliderAd(el)) {
        hideNodeLogged(el, 'video-slider', '영상 슬라이더 광고 숨김');
        continue;
      }
    }
  }

  function scanFixedMediaOverlays() {
    if (!document.documentElement || document.hidden) return;
    const candidates = [];
    pushFixedMediaAncestors(document, candidates);
    if (candidates.length) hideFloatingCandidates(candidates);
  }

  function isNamedInjectedAdFrame(el) {
    const id = el.id || '';
    if (INJECTED_AD_FRAME_RE.test(id)) return true;
    const cls = typeof el.className === 'string' ? el.className.trim() : '';
    if (!cls) return false;
    const tokens = cls.split(/\s+/);
    for (let i = 0; i < tokens.length; i++) {
      if (INJECTED_AD_FRAME_RE.test(tokens[i])) return true;
    }
    return false;
  }

  function isBlankSrcFrame(el) {
    const src = el.getAttribute('src') || '';
    return !src || /^about:blank/i.test(src);
  }

  function isFixedHighZ(el) {
    let cs;
    try { cs = getComputedStyle(el); } catch (e) { return false; }
    if (!cs || cs.position !== 'fixed') return false;
    const z = parseInt(cs.zIndex, 10);
    return isFinite(z) && z >= 1000;
  }

  function hasSiteContent(el) {
    try {
      if (el.querySelector('form, input, textarea, select, main, article, [role="main"]')) return true;
    } catch (e) {}
    try {
      const doc = el.contentDocument;
      if (doc && doc.querySelector && doc.querySelector('form, input, textarea, select, main, article, [role="main"]')) return true;
    } catch (e) {}
    return false;
  }

  function isInjectedAdFrame(el) {
    if (!el || el.nodeType !== 1 || el.tagName !== 'IFRAME') return false;
    if (isOwnNode(el) || isHiddenOrInside(el)) return false;
    const parent = el.parentElement;
    if (parent !== document.documentElement && parent !== document.body) return false;
    if (!isBlankSrcFrame(el)) return false;
    if (!isFixedHighZ(el)) return false;
    if (isNamedInjectedAdFrame(el)) return true;
    // 이름과 무관하게 html/body 직속 고정·고z-index·빈 src iframe은 광고 주입 오버레이로 본다.
    // 광고 스크립트가 처음엔 display:none으로 넣었다가 나중에 켜는 경우도 있어 삽입 시점에 잡는다.
    // 단, 폼·본문을 품은 정상 모달/위젯은 건드리지 않는다.
    if (hasSiteContent(el)) return false;
    return true;
  }

  function isInjectedAdWrapper(el) {
    if (!el || el.nodeType !== 1) return false;
    const tag = el.tagName;
    if (tag !== 'DIV' && tag !== 'SECTION' && tag !== 'ASIDE') return false;
    if (isOwnNode(el) || isHiddenOrInside(el)) return false;
    const parent = el.parentElement;
    if (parent !== document.documentElement && parent !== document.body) return false;
    if (!isFixedHighZ(el)) return false;
    let frames;
    try { frames = el.querySelectorAll('iframe'); } catch (e) { return false; }
    if (!frames || !frames.length) return false;
    for (let i = 0; i < frames.length; i++) {
      if (!isBlankSrcFrame(frames[i])) return false;
      if (hasSiteContent(frames[i])) return false;
    }
    if (hasSiteContent(el)) return false;
    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length > 200) return false;
    return true;
  }

  function edgeOffset(value) {
    if (!value || value === 'auto') return null;
    const n = parseFloat(value);
    return isFinite(n) ? n : null;
  }

  function rawElementNames(el) {
    if (!el || el.nodeType !== 1) return '';
    let raw = el.id || '';
    const cls = el.className;
    if (typeof cls === 'string') raw += ' ' + cls;
    else if (cls && typeof cls.baseVal === 'string') raw += ' ' + cls.baseVal;
    return raw;
  }

  function hasAdOverlayMark(el) {
    if (!el || el.nodeType !== 1) return false;
    const test = function (node) {
      const raw = rawElementNames(node);
      if (!raw) return false;
      const tokens = raw.trim().split(/\s+/);
      for (let i = 0; i < tokens.length; i++) {
        if (AD_OVERLAY_MARK_RE.test(tokens[i])) return true;
      }
      return false;
    };
    if (test(el)) return true;
    let p = el.parentElement;
    for (let depth = 0; p && p !== document.body && p !== document.documentElement && depth < 2; depth++, p = p.parentElement) {
      if (test(p)) return true;
    }
    let nodes = null;
    try { nodes = el.querySelectorAll('[class], [id]'); } catch (e) { nodes = null; }
    if (nodes) {
      const limit = Math.min(nodes.length, 60);
      for (let i = 0; i < limit; i++) {
        if (test(nodes[i])) return true;
      }
    }
    return false;
  }

  function hasCloseControl(el) {
    if (!el || el.nodeType !== 1) return false;
    try {
      if (el.querySelector(AD_OVERLAY_CLOSE_SELECTOR)) return true;
    } catch (e) {}
    // 클래스/속성 힌트가 랜덤화된 경우: 우상단 모서리의 작은 아이콘(img/svg/button)을 닫기 버튼으로 본다.
    const r = el.getBoundingClientRect();
    if (!r || r.width <= 0 || r.height <= 0) return false;
    let nodes = null;
    try { nodes = el.querySelectorAll('img, svg, button'); } catch (e) { nodes = null; }
    if (!nodes) return false;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const b = n.getBoundingClientRect();
      if (!b || b.width <= 0 || b.height <= 0) continue;
      if (b.width > 32 || b.height > 32) continue;
      if (b.left - r.left > r.width * 0.6 && b.top - r.top < r.height * 0.5) return true;
    }
    return false;
  }

  function isExternalMediaUrl(raw) {
    if (!raw || !/^(?:https?:)?\/\//i.test(raw)) return false;
    try {
      const u = new URL(raw, window.location.href);
      return !!(u.host && u.host !== window.location.host);
    } catch (e) { return false; }
  }

  function hasExternalImage(el) {
    let imgs = null;
    try { imgs = el.querySelectorAll('img'); } catch (e) { imgs = null; }
    if (!imgs) return false;
    for (let i = 0; i < imgs.length; i++) {
      const img = imgs[i];
      const alt = img.getAttribute('alt') || '';
      if (/close/i.test(alt)) continue;
      if (isExternalMediaUrl(img.getAttribute('src') || img.currentSrc || '')) return true;
    }
    return false;
  }

  function hasExternalMedia(el) {
    let nodes = null;
    try { nodes = el.querySelectorAll('img, video, iframe, embed, object, source'); } catch (e) { nodes = null; }
    if (!nodes || !nodes.length) return false;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.tagName === 'IMG') {
        const alt = n.getAttribute('alt') || '';
        if (/close|dismiss|닫기/i.test(alt)) continue;
        const r = n.getBoundingClientRect();
        if (r.width > 0 && r.height > 0 && Math.max(r.width, r.height) < 48) continue;
        if (isExternalMediaUrl(n.getAttribute('src') || n.currentSrc || '')) return true;
      } else if (n.tagName === 'VIDEO') {
        if (isExternalMediaUrl(n.getAttribute('src') || '') || isExternalMediaUrl(n.getAttribute('poster') || '')) return true;
        let sources = null;
        try { sources = n.querySelectorAll('source'); } catch (e) { sources = null; }
        if (sources) {
          for (let j = 0; j < sources.length; j++) {
            if (isExternalMediaUrl(sources[j].getAttribute('src') || '')) return true;
          }
        }
      } else if (n.tagName === 'SOURCE') {
        if (n.parentElement && n.parentElement.tagName === 'VIDEO' && isExternalMediaUrl(n.getAttribute('src') || '')) return true;
      } else if (n.tagName === 'IFRAME') {
        if (isExternalMediaUrl(n.getAttribute('src') || '')) return true;
      } else if (isExternalMediaUrl(n.getAttribute('src') || n.getAttribute('data') || '')) {
        return true;
      }
    }
    return false;
  }

  function parseCssColor(value) {
    if (!value) return null;
    let m = value.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
    if (!m) m = value.match(/^rgba?\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/i);
    if (!m) return null;
    return { r: parseFloat(m[1]), g: parseFloat(m[2]), b: parseFloat(m[3]), a: m[4] === undefined ? 1 : parseFloat(m[4]) };
  }

  function isDarkBackdropColor(value) {
    const c = parseCssColor(value);
    if (!c) return false;
    if (!(c.a > 0.15)) return false;
    return (c.r * 0.299 + c.g * 0.587 + c.b * 0.114) <= 110;
  }

  function hasDarkBackdrop(el) {
    if (!el || el.nodeType !== 1) return false;
    let cs;
    try { cs = getComputedStyle(el); } catch (e) { return false; }
    if (!cs) return false;
    if (isDarkBackdropColor(cs.backgroundColor)) return true;
    // 어두운 반투명 그라데이션 배경도 허용한다.
    if (cs.backgroundImage && /gradient/i.test(cs.backgroundImage)) {
      const stops = cs.backgroundImage.match(/rgba?\([^)]+\)/gi) || [];
      for (let i = 0; i < stops.length; i++) {
        if (isDarkBackdropColor(stops[i])) return true;
      }
    }
    // 배경은 자식 레이어가 덮는 변형: 오버레이 대부분을 덮는 어두운 자식 배경을 본다.
    let kids = null;
    try { kids = el.children; } catch (e) { kids = null; }
    if (!kids) return false;
    const er = el.getBoundingClientRect();
    if (!er || er.width <= 0 || er.height <= 0) return false;
    const limit = Math.min(kids.length, 8);
    for (let i = 0; i < limit; i++) {
      const k = kids[i];
      if (!k || k.nodeType !== 1) continue;
      let kcs;
      try { kcs = getComputedStyle(k); } catch (e) { continue; }
      if (!kcs || kcs.position === 'fixed') continue;
      if (!isDarkBackdropColor(kcs.backgroundColor)) continue;
      const kr = k.getBoundingClientRect();
      if (kr.width >= er.width * 0.8 && kr.height >= er.height * 0.8) return true;
    }
    return false;
  }

  function hasExternalAnchorLink(el) {
    let anchors = null;
    try { anchors = el.querySelectorAll('a[href]'); } catch (e) { anchors = null; }
    if (!anchors) return false;
    for (let i = 0; i < anchors.length; i++) {
      const href = anchors[i].getAttribute('href') || '';
      if (!href || href.charAt(0) === '#' || /^javascript:/i.test(href)) continue;
      if (isExternalHref(href)) return true;
    }
    return false;
  }

  function hasInternalAnchor(el) {
    let anchors = null;
    try { anchors = el.querySelectorAll('a[href]'); } catch (e) { anchors = null; }
    if (!anchors) return false;
    for (let i = 0; i < anchors.length; i++) {
      const href = anchors[i].getAttribute('href') || '';
      if (!href || href.charAt(0) === '#' || /^javascript:/i.test(href)) continue;
      try {
        if (new URL(anchors[i].href, window.location.href).host === window.location.host) return true;
      } catch (e) {}
    }
    return false;
  }

  function isCornerDocked(el, margin) {
    let cs;
    try { cs = getComputedStyle(el); } catch (e) { return false; }
    if (!cs || cs.position !== 'fixed') return false;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 1024;
    const vh = window.innerHeight || document.documentElement.clientHeight || 768;
    const m = margin || 48;
    const topM = Math.max(m, 80);
    const rightCss = edgeOffset(cs.right);
    const bottomCss = edgeOffset(cs.bottom);
    const leftCss = edgeOffset(cs.left);
    const topCss = edgeOffset(cs.top);
    const nearRight = (rightCss !== null && rightCss >= 0 && rightCss <= m) || (r.width > 0 && vw - r.right >= 0 && vw - r.right <= m);
    const nearLeft = (leftCss !== null && leftCss >= 0 && leftCss <= m) || (r.width > 0 && r.left >= 0 && r.left <= m);
    const nearBottom = (bottomCss !== null && bottomCss >= 0 && bottomCss <= m) || (r.height > 0 && vh - r.bottom >= 0 && vh - r.bottom <= m);
    const nearTop = (topCss !== null && topCss >= 0 && topCss <= topM) || (r.height > 0 && r.top >= 0 && r.top <= topM);
    return (nearBottom || nearTop) && (nearRight || nearLeft);
  }

  function hasOverlayCloseControl(el) {
    if (hasCloseControl(el)) return true;
    if (!el || el.nodeType !== 1) return false;
    const r = el.getBoundingClientRect();
    if (!r || r.width <= 0 || r.height <= 0) return false;
    let nodes = null;
    try { nodes = el.querySelectorAll('button, [role="button"], img, svg'); } catch (e) { nodes = null; }
    if (!nodes) return false;
    const limit = Math.min(nodes.length, 40);
    for (let i = 0; i < limit; i++) {
      const n = nodes[i];
      const b = n.getBoundingClientRect();
      if (!b || b.width <= 0 || b.height <= 0) continue;
      if (b.width > 96 || b.height > 96) continue;
      const nearTop = (b.top - r.top) <= Math.max(120, r.height * 0.25);
      if (!nearTop) continue;
      if (n.tagName === 'BUTTON' || n.getAttribute('role') === 'button') return true;
      const label = (n.getAttribute('aria-label') || '') + ' ' + (n.getAttribute('title') || '') + ' ' + (n.getAttribute('alt') || '');
      if (/close|dismiss|닫기/i.test(label)) return true;
      const txt = (n.textContent || '').replace(/\s+/g, '');
      if (txt === '×' || txt === '✕' || txt === '✖' || txt === 'X' || txt === 'x') return true;
    }
    return false;
  }

  // Adsterra Fullpage Interstitial 등 전면 주입형 오버레이. 고정·고z-index로 뷰포트 대부분을 덮고
  // 사이트 콘텐츠/내부 링크가 없으며 닫기·외부 미디어를 갖춘 레이어를 숨긴다.
  // 제공자는 처음 display:none으로 넣었다가 나중에 class/style만 바꿔 여므로 토큰 보유 시 숨김 상태도 잡는다.
  function isFullpageInterstitialAd(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el === document.body || el === document.documentElement) return false;
    const tag = el.tagName;
    if (tag !== 'DIV' && tag !== 'SECTION' && tag !== 'ASIDE') return false;
    if (SKIP_TAGS[tag] || isOwnNode(el) || isHiddenOrInside(el)) return false;
    // 인페이지 푸시·영상 슬라이더는 각자 규칙으로 분류한다.
    const names = rawElementNames(el);
    if (/video-slider/i.test(names) || /(?:^|[-_])(?:msg|exo)[-_]ipp(?:[-_]|$)/i.test(names)) return false;
    let cs;
    try { cs = getComputedStyle(el); } catch (e) { return false; }
    if (!cs || cs.position !== 'fixed') return false;
    const z = parseInt(cs.zIndex, 10);
    if (!isFinite(z) || z < 1000) return false;
    if (hasSiteContent(el)) return false;
    if (hasInternalAnchor(el)) return false;
    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length > 600) return false;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 1024;
    const vh = window.innerHeight || document.documentElement.clientHeight || 768;
    const hiddenCss = cs.display === 'none' || cs.visibility === 'hidden';
    const visible = !hiddenCss && r && r.width > 0 && r.height > 0;
    const marked = hasAdOverlayMark(el);
    const close = hasOverlayCloseControl(el);
    const extMedia = hasExternalMedia(el);
    if (!visible) {
      // display:none 초기 레이어: 광고 네트워크 토큰이 있고 닫기/미디어 구조가 있으면 선제적으로 숨긴다.
      if (!marked) return false;
      return !!(close || extMedia || el.children.length > 0);
    }
    const fullCoverage = r.width >= vw * 0.85 && r.height >= vh * 0.7;
    if (!fullCoverage) return false;
    if (marked) return !!(close || extMedia || hasDarkBackdrop(el));
    return !!(close && extMedia && hasDarkBackdrop(el));
  }

  // Adsterra In-Page Push(알림형 카드): 고정·고z-index·소형 카드, 사이트 콘텐츠 없음,
  // 외부 이미지/닫기 버튼/클릭 커서 조합이면 숨긴다. id/class가 랜덤화돼도 구조로 잡는다.
  function isInPagePushAd(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el === document.body || el === document.documentElement) return false;
    const tag = el.tagName;
    if (tag !== 'DIV' && tag !== 'SECTION' && tag !== 'ASIDE' && tag !== 'INS') return false;
    if (SKIP_TAGS[tag] || isOwnNode(el) || isHiddenOrInside(el)) return false;
    let cs;
    try { cs = getComputedStyle(el); } catch (e) { return false; }
    if (!cs || cs.position !== 'fixed') return false;
    const z = parseInt(cs.zIndex, 10);
    if (!isFinite(z) || z < 1000) return false;
    if (hasSiteContent(el)) return false;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 1024;
    const vh = window.innerHeight || document.documentElement.clientHeight || 768;
    if (!r || r.width < 120 || r.height < 40) return false;
    if (r.width > Math.min(560, vw * 0.85) || r.height > Math.min(360, vh * 0.6)) return false;
    if (hasInternalAnchor(el)) return false;
    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length > 400) return false;
    let hasVideo = false;
    try { hasVideo = !!el.querySelector('video'); } catch (e) {}
    if (hasVideo) return false;
    // 영상 슬라이더는 별도 규칙(video-slider)으로 숨겨 로그 이유를 구분한다.
    if (/video-slider/i.test(rawElementNames(el))) return false;
    const marked = hasAdOverlayMark(el);
    const docked = isCornerDocked(el, 48);
    const close = hasCloseControl(el);
    const pointer = cs.cursor === 'pointer';
    const extImg = hasExternalImage(el);
    if (marked) {
      if (!docked && !pointer && !close) return false;
      return !!(close || extImg || pointer || el.querySelector('iframe'));
    }
    return docked && pointer && close && !!extImg;
  }

  // Adsterra Video Slider 등 모서리 고정 영상 오버레이. 처음엔 화면 밖(right:-426px)에서
  // 대기하므로 크기 0/오프스크린이어도 구조(고정·고z-index·<video>/닫기·네트워크 토큰)로 숨긴다.
  function isVideoSliderAd(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el === document.body || el === document.documentElement) return false;
    const tag = el.tagName;
    if (tag !== 'DIV' && tag !== 'SECTION' && tag !== 'ASIDE') return false;
    if (SKIP_TAGS[tag] || isOwnNode(el) || isHiddenOrInside(el)) return false;
    let cs;
    try { cs = getComputedStyle(el); } catch (e) { return false; }
    if (!cs || cs.position !== 'fixed') return false;
    const z = parseInt(cs.zIndex, 10);
    if (!isFinite(z) || z < 1000) return false;
    if (hasSiteContent(el)) return false;
    if (hasInternalAnchor(el)) return false;
    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length > 300) return false;
    const pointer = cs.cursor === 'pointer';
    const close = hasCloseControl(el);
    const marked = hasAdOverlayMark(el);
    let hasVideo = false;
    try { hasVideo = !!el.querySelector('video'); } catch (e) {}
    // 네트워크 위젯 토큰이 있으면 세로형/확장 크리에이티브도 크기 상한 없이 숨긴다.
    if (marked) return !!(hasVideo || close || pointer);
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 1024;
    const vh = window.innerHeight || document.documentElement.clientHeight || 768;
    if (r && r.width > 0 && (r.width < 120 || r.width > Math.min(720, vw * 0.9))) return false;
    if (r && r.height > 0 && (r.height < 60 || r.height > Math.min(760, vh * 0.85))) return false;
    if (!hasVideo || !close || !isCornerDocked(el, 48)) return false;
    // ExoClick 등 영상 오버레이는 컨테이너 전체 cursor:pointer 이거나 외부 클릭 링크를 갖는다.
    return pointer || hasExternalAnchorLink(el);
  }

  function isExternalBlankAnchor(a) {
    if (!a || a.tagName !== 'A') return false;
    if (a.target !== '_blank') return false;
    const href = a.getAttribute('href') || '';
    if (!/^https?:\/\//i.test(href)) return false;
    try {
      return new URL(a.href, window.location.href).host !== window.location.host;
    } catch (e) {
      return false;
    }
  }

  function isFloatingAdPopup(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el === document.body || el === document.documentElement) return false;
    if (SKIP_TAGS[el.tagName] || isOwnNode(el) || isHiddenOrInside(el)) return false;
    let cs;
    try { cs = getComputedStyle(el); } catch (e) { return false; }
    if (!cs || cs.position !== 'fixed') return false;
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    const z = parseInt(cs.zIndex, 10);
    if (!isFinite(z) || z < 1000) return false;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth || 1024;
    const vh = window.innerHeight || document.documentElement.clientHeight || 768;
    if (!r || r.width < 120 || r.height < 70) return false;
    if (r.width > vw * 0.9 || r.height > vh * 0.75) return false;
    // transform 애니메이션 중이어도 모서리 고정 여부를 판정하도록 computed offset을 우선 본다.
    const margin = 48;
    const rightCss = edgeOffset(cs.right);
    const bottomCss = edgeOffset(cs.bottom);
    const leftCss = edgeOffset(cs.left);
    const topCss = edgeOffset(cs.top);
    const nearRight = (rightCss !== null && rightCss >= 0 && rightCss <= margin) || (vw - r.right >= 0 && vw - r.right <= margin);
    const nearLeft = (leftCss !== null && leftCss >= 0 && leftCss <= margin) || (r.left >= 0 && r.left <= margin);
    const nearBottom = (bottomCss !== null && bottomCss >= 0 && bottomCss <= margin) || (vh - r.bottom >= 0 && vh - r.bottom <= margin);
    const nearTop = (topCss !== null && topCss >= 0 && topCss <= 80) || (r.top >= 0 && r.top <= 80);
    if (!((nearBottom || nearTop) && (nearRight || nearLeft))) return false;
    if (el.querySelector('form, input, textarea, select, main, article, [role="main"]')) return false;
    let externalBlank = 0;
    let hasMedia = false;
    const anchors = el.querySelectorAll('a[href]');
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      if (isExternalBlankAnchor(a)) externalBlank++;
      try {
        if (a.querySelector('img, picture, video, canvas')) hasMedia = true;
      } catch (e) {}
    }
    if (!externalBlank || !hasMedia) return false;
    const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (text.length > 400) return false;
    return true;
  }

  function scanRedirectBanners(root) {
    if (!root) return;
    const anchors = [];
    if (root.nodeType === 1 && root.matches) {
      try { if (root.matches(AD_REDIRECT_ANCHOR_SELECTOR)) anchors.push(root); } catch (e) {}
    }
    if (root.querySelectorAll) {
      let found;
      try { found = root.querySelectorAll(AD_REDIRECT_ANCHOR_SELECTOR); } catch (e) { found = null; }
      if (found) {
        for (let i = 0; i < found.length; i++) anchors.push(found[i]);
      }
    }
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      if (!isImageOnlyAdLink(a) || isHiddenOrInside(a)) continue;
      let best = null;
      let n = a.parentElement;
      for (let depth = 0; n && n !== document.body && n !== document.documentElement && depth < 6; depth++, n = n.parentElement) {
        if (isOwnNode(n) || SKIP_TAGS[n.tagName] || STOP_WRAPPER_TAGS[n.tagName]) break;
        if (!isCardRect(n, 10)) break;
        if (!isAllAdAnchors(n)) break;
        best = n;
      }
      if (best && !isHiddenOrInside(best)) {
        hideNodeLogged(best, 'redirect-banner', '리디렉트 배너 숨김');
      }
    }
  }

  function isExternalHref(href) {
    if (!/^https?:\/\//i.test(href)) return false;
    try {
      const u = new URL(href, window.location.href);
      const host = (window.location.hostname || '').toLowerCase();
      const h = (u.hostname || '').toLowerCase();
      if (!h || h === host) return false;
      if (host && (h.endsWith('.' + host) || host.endsWith('.' + h))) return false;
      return true;
    } catch (e) {
      return false;
    }
  }

  function isStandardBannerSize(w, h) {
    if (!w || !h) return false;
    for (let i = 0; i < AD_BANNER_SIZES.length; i++) {
      const s = AD_BANNER_SIZES[i];
      if (Math.abs(w - s[0]) <= Math.max(8, s[0] * 0.06) && Math.abs(h - s[1]) <= Math.max(6, s[1] * 0.12)) return true;
    }
    if (w >= 400 && h >= 40 && h <= 160 && w / h >= 4) return true;
    return false;
  }

  function scanAffiliateBanners(root) {
    if (!root) return;
    const anchors = [];
    if (root.nodeType === 1 && root.matches) {
      try { if (root.matches(AFFILIATE_LINK_SELECTOR)) anchors.push(root); } catch (e) {}
    }
    if (root.querySelectorAll) {
      let found;
      try { found = root.querySelectorAll(AFFILIATE_LINK_SELECTOR); } catch (e) { found = null; }
      if (found) {
        for (let i = 0; i < found.length; i++) anchors.push(found[i]);
      }
    }
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      if (!a || a.nodeType !== 1 || isOwnNode(a) || isHiddenOrInside(a)) continue;
      if (isProtectedContent(a)) continue;
      const href = a.getAttribute('href') || '';
      if (!isExternalHref(href)) continue;
      let media = null;
      try { media = a.querySelector('img, picture, svg, video, canvas'); } catch (e) {}
      if (!media) continue;
      const text = (a.textContent || '').replace(/\s+/g, ' ').trim();
      if (text.length > 8) continue;
      // 인라인 <a>는 줄 높이만 재므로 실제 이미지/미디어 박스로 배너 크기를 판정한다.
      let boxEl = media;
      try { boxEl = a.querySelector('img, video, canvas, svg') || media; } catch (e) {}
      const r = (boxEl && boxEl.getBoundingClientRect) ? boxEl.getBoundingClientRect() : a.getBoundingClientRect();
      if (!r || r.width < 120 || r.height < 30) continue;
      const rel = (a.getAttribute('rel') || '').toLowerCase();
      const hasRel = /\b(nofollow|sponsored)\b/.test(rel);
      const hasTracking = AFFILIATE_TRACKING_RE.test(href);
      if (!hasRel && !hasTracking) continue;
      let hintSrc = href + ' ' + (a.getAttribute('aria-label') || '');
      try {
        const img = a.querySelector('img');
        if (img) {
          hintSrc += ' ' + (img.getAttribute('src') || '') + ' ' + (img.getAttribute('alt') || '') + ' ' + (typeof img.className === 'string' ? img.className : '');
        }
      } catch (e) {}
      const hasHint = AD_MEDIA_HINT_RE.test(hintSrc);
      const bannerSize = isStandardBannerSize(r.width, r.height);
      const bigEnough = r.width >= 200 && r.height >= 40;
      if (!(bannerSize && (hasRel || hasTracking || hasHint)) && !(hasTracking && hasHint && bigEnough)) continue;
      hideNodeLogged(a, 'affiliate-banner', '제휴 배너 광고 숨김');
    }
  }

  function isImageOnlyAdLink(a) {
    if (!a || a.tagName !== 'A') return false;
    const href = a.getAttribute('href') || '';
    if (!AD_REDIRECT_RE.test(href)) return false;
    let hasMedia = false;
    try { hasMedia = !!(a.querySelector('img, picture, svg, video, canvas')); } catch (e) {}
    if (!hasMedia) return false;
    const text = (a.textContent || '').replace(/\s+/g, ' ').trim();
    return text.length <= 8;
  }

  function isAllAdAnchors(el) {
    let sawAd = false;
    let anchors;
    try { anchors = el.querySelectorAll('a[href]'); } catch (e) { return false; }
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      if (isImageOnlyAdLink(a)) { sawAd = true; continue; }
      const href = a.getAttribute('href') || '';
      // 캐러셀 좌우 버튼·인디케이터 같은 UI 컨트롤은 허용한다.
      if (href.charAt(0) === '#' || /^javascript:/i.test(href)) continue;
      return false;
    }
    if (!sawAd) return false;
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    return text.length <= 40;
  }

  function scanGenericAdIds(root) {
    if (!root) return;
    const candidates = [];
    if (root.nodeType === 1 && root.id && GENERIC_AD_ID_RE.test(root.id)) candidates.push(root);
    if (root.querySelectorAll) {
      let found;
      try { found = root.querySelectorAll(GENERIC_AD_ID_SELECTOR); } catch (e) { found = null; }
      if (found) {
        for (let i = 0; i < found.length; i++) candidates.push(found[i]);
      }
    }
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (!el || el.nodeType !== 1) continue;
      if (!GENERIC_AD_ID_RE.test(el.id)) continue;
      if (SKIP_TAGS[el.tagName] || STOP_WRAPPER_TAGS[el.tagName]) continue;
      if (isOwnNode(el) || isHiddenOrInside(el)) continue;
      if (isProtectedContent(el)) continue;
      // 페이지 본문을 품은 레이아웃 래퍼는 건드리지 않는다.
      try {
        if (el.querySelector && el.querySelector('main, article, [role="main"]')) continue;
      } catch (e) {}
      if (!isCardRect(el, 10)) continue;
      hideNodeLogged(el, 'generic', '자동 광고 컨테이너 숨김');
    }
  }

  function normalizeBadgeText(raw) {
    return String(raw || '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^[\[\(（【<·•|/:\-]+/, '')
      .replace(/[\]\)）】>·•|/:;,.]+$/, '');
  }

  function findBadgeTarget(badge) {
    let n = badge.parentElement;
    let linkBest = null;
    for (let i = 0; n && n !== document.body && n !== document.documentElement && i < 10; i++, n = n.parentElement) {
      if (isOwnNode(n)) break;
      if (isAdLike(n) && n.tagName !== 'SPAN' && isCardRect(n, 32)) {
        return n;
      }
      if (!linkBest && n.tagName === 'A' && n.getAttribute('href') !== null && isCardRect(n, 24)) {
        linkBest = n;
      }
    }
    return linkBest;
  }

  function scanBadges(root) {
    if (!root) return;
    const candidates = [];
    if (root.nodeType === 1) {
      try { if (root.matches && root.matches(BADGE_CANDIDATE_SELECTOR)) candidates.push(root); } catch (e) {}
    }
    if (root.querySelectorAll) {
      let found;
      try { found = root.querySelectorAll(BADGE_CANDIDATE_SELECTOR); } catch (e) { found = null; }
      if (found) {
        for (let i = 0; i < found.length; i++) candidates.push(found[i]);
      }
    }
    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (!el || el.nodeType !== 1) continue;
      if (isOwnNode(el) || isHiddenOrInside(el)) continue;
      try {
        if (el.closest && el.closest('#' + TOAST_ID + ', script, style, noscript, template, textarea, select, option')) continue;
        // Gmail 메일 본문·MediaFire 다운로드 박스 안의 텍스트는 배지 광고가 아니다.
        if (isProtectedContent(el)) continue;
      } catch (e) {}
      const raw = el.textContent;
      if (!raw || raw.length > 32) continue;
      const text = normalizeBadgeText(raw);
      if (!text || !BADGE_RE.test(text)) continue;
      const rect = el.getBoundingClientRect();
      if (!rect || rect.width <= 0 || rect.height <= 0) continue;
      if (rect.width > 180 || rect.height > 48) continue;
      const target = findBadgeTarget(el);
      if (!target) continue;
      if (hideNodeLogged(target, 'badge', '배지 배너 숨김')) {
        log('배지:', JSON.stringify(text));
      }
    }
  }

  function escapeIdent(value) {
    const s = String(value);
    if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(s);
    return s.replace(/([^\w-])/g, '\\$1');
  }

  function isValidSelector(sel) {
    try { return !!document.querySelector(sel); } catch (e) { return false; }
  }

  function isUniqueSelector(sel, el) {
    try {
      const list = document.querySelectorAll(sel);
      return list.length === 1 && list[0] === el;
    } catch (e) {
      return false;
    }
  }

  function stableClassList(el) {
    const out = [];
    if (!el.classList) return out;
    for (let i = 0; i < el.classList.length; i++) {
      const c = el.classList[i];
      if (!c || c === HIDDEN_CLASS || c === 'bah-show' || c.indexOf('bah-') === 0) continue;
      if (c.length > 32 || /\d/.test(c)) continue;
      out.push(c);
      if (out.length >= 2) break;
    }
    return out;
  }

  function selectorFor(el) {
    if (!el || el.nodeType !== 1) return null;
    if (el.id) {
      const idSel = '#' + escapeIdent(el.id);
      if (isUniqueSelector(idSel, el)) return idSel;
    }
    const parts = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.body && cur !== document.documentElement && parts.length < 8) {
      let part;
      if (cur.id) {
        part = '#' + escapeIdent(cur.id);
        parts.unshift(part);
        const withId = parts.join(' > ');
        if (isValidSelector(withId)) return withId;
        cur = cur.parentElement;
        continue;
      }
      part = cur.tagName.toLowerCase();
      const classes = stableClassList(cur);
      if (classes.length) part += '.' + classes.map(escapeIdent).join('.');
      const parent = cur.parentElement;
      if (parent) {
        const sameTag = [];
        for (let i = 0; i < parent.children.length; i++) {
          if (parent.children[i].tagName === cur.tagName) sameTag.push(parent.children[i]);
        }
        if (sameTag.length > 1) {
          part += ':nth-of-type(' + (sameTag.indexOf(cur) + 1) + ')';
        }
      }
      parts.unshift(part);
      const sel = parts.join(' > ');
      if (isUniqueSelector(sel, el)) return sel;
      cur = cur.parentElement;
    }
    const finalSel = parts.join(' > ');
    return isValidSelector(finalSel) ? finalSel : null;
  }

  function pickManualTarget(start) {
    if (!start || start.nodeType !== 1) return null;
    if (start === document.body || start === document.documentElement) return null;
    if (isOwnNode(start) || isHiddenOrInside(start)) return null;

    // 1) 광고 성격의 조상이 있으면 가장 바깥쪽 유효 카드까지 숨긴다.
    let adBest = null;
    let n = start;
    for (let i = 0; n && n !== document.body && n !== document.documentElement && i < 12; i++, n = n.parentElement) {
      if (isOwnNode(n)) break;
      if (!isAdLike(n)) continue;
      if (isCardRect(n, 24) && n.tagName !== 'SPAN') {
        adBest = n;
      } else {
        const r = n.getBoundingClientRect();
        const vh = window.innerHeight || document.documentElement.clientHeight || 768;
        if (r && r.height > vh * 0.8) break;
      }
    }
    if (adBest) return adBest;

    // 2) 일반 요소: 클릭 지점에서 가장 가까운 블록/링크 카드.
    let cur = start;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (isOwnNode(cur)) return null;
      const tag = cur.tagName;
      let display = 'block';
      try { display = getComputedStyle(cur).display; } catch (e) {}
      const inline = display === 'inline' || display === 'contents';
      const media = tag === 'IMG' || tag === 'PICTURE' || tag === 'SVG' || tag === 'VIDEO' || tag === 'CANVAS';
      if (!inline && !media && isCardRect(cur, 10)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  function applyManual(root) {
    const rules = hostRules();
    if (!rules.length || !root) return;
    for (let i = 0; i < rules.length; i++) {
      const sel = rules[i];
      const nodes = [];
      if (root.nodeType === 1) {
        try { if (root.matches(sel)) nodes.push(root); } catch (e) {}
      }
      if (root.querySelectorAll) {
        try {
          const found = root.querySelectorAll(sel);
          for (let j = 0; j < found.length; j++) nodes.push(found[j]);
        } catch (e) {}
      }
      for (let j = 0; j < nodes.length; j++) {
        const el = nodes[j];
        if (isOwnNode(el) || isHiddenOrInside(el)) continue;
        hideNode(el, 'manual');
      }
    }
  }

  function addManualRule(el) {
    const selector = selectorFor(el);
    if (!selector) {
      toast('숨길 요소를 찾지 못했습니다.');
      return;
    }
    const rules = hostRules().slice();
    if (rules.indexOf(selector) === -1) {
      rules.push(selector);
      while (rules.length > MAX_RULES_PER_HOST) rules.shift();
      manualRules[hostKey] = rules;
      persistManualRules();
    }
    const ok = hideNode(el, 'manual');
    if (ok) {
      log('수동 숨김:', selector);
      toast('배너를 숨겼습니다 · Alt+Shift+클릭: 이 사이트 규칙 초기화');
    } else {
      toast('이미 숨겨진 요소입니다.');
    }
  }

  function clearManualRules() {
    const rules = hostRules();
    if (!rules.length) {
      toast('초기화할 수동 규칙이 없습니다.');
      return;
    }
    delete manualRules[hostKey];
    persistManualRules();
    let restored = 0;
    const hiddenNodes = document.querySelectorAll('.' + HIDDEN_CLASS);
    for (let i = 0; i < hiddenNodes.length; i++) {
      const el = hiddenNodes[i];
      const reason = el.getAttribute(DATA_ATTR) || '';
      if (reason !== 'manual' && reason.indexOf('manual-') !== 0) continue;
      el.classList.remove(HIDDEN_CLASS);
      el.removeAttribute(DATA_ATTR);
      el.style.removeProperty('display');
      if (!el.getAttribute('style')) el.removeAttribute('style');
      restored++;
    }
    log('수동 규칙 초기화:', hostKey, restored + '개 복원');
    toast('이 사이트의 수동 숨김 규칙을 초기화했습니다.');
  }

  function onGlobalClick(e) {
    if (!e.altKey || e.button !== 0) return;
    if (e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      clearManualRules();
      return;
    }
    let target = e.target;
    if (!target) return;
    if (target.nodeType !== 1) target = target.parentElement;
    if (!target || target.nodeType !== 1) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    const pick = pickManualTarget(target);
    if (!pick) {
      toast('숨길 요소를 찾지 못했습니다.');
      return;
    }
    addManualRule(pick);
  }

  function toast(message) {
    if (!document.documentElement) return;
    if (!toastEl || !toastEl.isConnected) {
      toastEl = document.getElementById(TOAST_ID);
      if (!toastEl) {
        toastEl = document.createElement('div');
        toastEl.id = TOAST_ID;
        toastEl.setAttribute('role', 'status');
        toastEl.setAttribute('aria-live', 'polite');
        (document.body || document.documentElement).appendChild(toastEl);
      }
    }
    toastEl.textContent = message;
    toastEl.classList.add('bah-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastTimer = 0;
      if (toastEl) toastEl.classList.remove('bah-show');
    }, 2300);
  }

  function fullScan() {
    ensureStyle();
    if (!document.documentElement) return;
    processAuto(document);
    scanBadges(document);
    applyManual(document);
  }

  function flushScan() {
    scanTimer = 0;
    ensureStyle();
    const roots = pendingRoots;
    pendingRoots = [];
    const attrScan = pendingAttrScan;
    pendingAttrScan = false;
    if (!roots.length && !attrScan) return;
    let full = roots.length > 80;
    if (!full) {
      for (let i = 0; i < roots.length; i++) {
        if (roots[i] === document.documentElement) { full = true; break; }
      }
    }
    if (full) {
      fullScan();
      return;
    }
    for (let i = 0; i < roots.length; i++) {
      const root = roots[i];
      if (!root || (root.nodeType === 1 && !root.isConnected)) continue;
      if (isOwnNode(root)) continue;
      processAuto(root);
      scanBadges(root);
      applyManual(root);
    }
    // 고정 오버레이가 나중에 class/style 변경으로 드러나는 경우(예: right:-426px → 0)를 다시 검사한다.
    if (attrScan) scanFixedMediaOverlays();
  }

  function scheduleScan(node) {
    if (!node) return;
    if (node.nodeType !== 1 && node.nodeType !== 9 && node.nodeType !== 11) return;
    if (node.nodeType === 1 && isOwnNode(node)) return;
    if (SKIP_TAGS[node.tagName]) return;
    if (pendingRoots.indexOf(document.documentElement) === -1 && pendingRoots.indexOf(node) === -1) {
      pendingRoots.push(node);
    }
    if (pendingRoots.length > 160) pendingRoots = [document.documentElement];
    if (scanTimer) return;
    scanTimer = setTimeout(flushScan, 140);
  }

  function onMutations(mutations) {
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      if (m.type === 'attributes') {
        const t = m.target;
        if (!t || t.nodeType !== 1 || isOwnNode(t)) continue;
        // 모든 style/class 변경(진행바·애니메이션 등)마다 전체 스캔하지 않고,
        // 고정 요소 또는 그 직계 자식의 변경일 때만 고정 오버레이를 재검사한다.
        if (!isFixedElement(t) && !isFixedElement(t.parentElement)) continue;
        pendingAttrScan = true;
        if (!scanTimer) scanTimer = setTimeout(flushScan, 140);
        continue;
      }
      if (m.type !== 'childList' || !m.addedNodes || !m.addedNodes.length) continue;
      for (let j = 0; j < m.addedNodes.length; j++) {
        scheduleScan(m.addedNodes[j]);
      }
    }
  }

  function startDom() {
    if (started || !document.documentElement) return;
    started = true;
    ensureStyle();
    try {
      observer = new MutationObserver(onMutations);
      observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style'] });
    } catch (e) {}
    fullScan();
    // 고정 오버레이가 DOM/속성 변경 없이(또는 늦게) 드러나는 경우를 위한 주기 폴백.
    setInterval(function () {
      if (document.hidden || !document.documentElement) return;
      scanFloatingPopups(document);
    }, 2000);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', fullScan, { once: true });
    } else {
      setTimeout(fullScan, 0);
    }
    window.addEventListener('load', fullScan);
    window.addEventListener('pageshow', function () { setTimeout(fullScan, 60); });
    log('v' + VERSION + ' 시작 — Alt+클릭 수동 숨김 / Alt+Shift+클릭 초기화');
  }

  // 클릭 리스너는 document-start부터 바로 받는다.
  window.addEventListener('click', onGlobalClick, true);

  if (document.documentElement) {
    startDom();
  } else {
    const boot = new MutationObserver(function () {
      if (!document.documentElement) return;
      boot.disconnect();
      startDom();
    });
    try { boot.observe(document, { childList: true }); } catch (e) {}
  }
})();
