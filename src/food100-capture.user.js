// ==UserScript==
// @name         Food100 → MallBridge 상세 저장
// @namespace    mallbridge.local
// @version      0.1.0
// @description  식품백억 상품 상세 API 응답을 MallBridge 인제스트용 JSON 파일로 내려받습니다.
// @author       MallBridge
// @match        https://food100b2b.com/product/*
// @match        https://www.food100b2b.com/product/*
// @run-at       document-start
// @noframes
// @grant        none
// ==/UserScript==

(function () {
  "use strict";

  var API_DETAIL_PATH = /^\/api\/products\/(\d+)\/?$/;
  var FILE_PREFIX = "mallbridge-detail-";
  var MAX_MEMORY = 8;
  var MAX_FALLBACK = 6;
  var FETCH_TIMEOUT_MS = 12000;

  var memory = [];
  var built = false;
  var panelOpen = false;
  var pageTextCache = "";
  var ui = {};
  var state = {
    loading: false,
    candidates: [],
    selected: 0,
    message: "",
    tone: ""
  };

  /* ---------- 상세 응답 수집 ---------- */

  function absoluteUrl(raw) {
    try {
      return new URL(String(raw), location.href).href;
    } catch (error) {
      return String(raw);
    }
  }

  function detailIdxFromUrl(raw) {
    if (!raw) return null;
    try {
      var url = new URL(String(raw), location.href);
      var match = API_DETAIL_PATH.exec(url.pathname);
      return match ? match[1] : null;
    } catch (error) {
      return null;
    }
  }

  /** `{ data: {...} }`·`{ product: {...} }` 래퍼까지 벗겨 상세 객체만 고른다. */
  function pickDetail(payload) {
    if (!payload || typeof payload !== "object") return null;
    if (Object.prototype.toString.call(payload) === "[object Array]") return null;
    if (Object.prototype.toString.call(payload.productOptions) === "[object Array]") {
      return payload;
    }
    if (
      payload.data &&
      typeof payload.data === "object" &&
      Object.prototype.toString.call(payload.data.productOptions) === "[object Array]"
    ) {
      return payload.data;
    }
    if (
      payload.product &&
      typeof payload.product === "object" &&
      Object.prototype.toString.call(payload.product.productOptions) === "[object Array]"
    ) {
      return payload.product;
    }
    return null;
  }

  function makeEntry(rawUrl, payload, fromMemory) {
    var apiIdx = detailIdxFromUrl(rawUrl);
    if (!apiIdx) return null;
    var detail = pickDetail(payload);
    if (!detail) return null;
    return {
      idx: String(detail.idx || apiIdx),
      apiIdx: apiIdx,
      name: typeof detail.name === "string" ? detail.name : "",
      code: typeof detail.productCode === "string" ? detail.productCode : "",
      options: detail.productOptions.length,
      data: detail,
      apiUrl: absoluteUrl(rawUrl),
      pagePath: location.pathname,
      capturedAt: new Date().toISOString(),
      fromMemory: !!fromMemory
    };
  }

  function remember(rawUrl, payload) {
    var entry = makeEntry(rawUrl, payload, true);
    if (!entry) return;
    var next = [];
    for (var i = 0; i < memory.length; i += 1) {
      if (memory[i].idx !== entry.idx || memory[i].pagePath !== entry.pagePath) {
        next.push(memory[i]);
      }
    }
    next.unshift(entry);
    memory = next.slice(0, MAX_MEMORY);
    paintBadge();
  }

  function hookFetch() {
    if (typeof window.fetch !== "function") return;
    var original = window.fetch;
    window.fetch = function (input) {
      var rawUrl =
        typeof input === "string" ? input : input && input.url ? input.url : "";
      var promise = original.apply(this, arguments);
      if (detailIdxFromUrl(rawUrl)) {
        promise.then(function (response) {
          try {
            response
              .clone()
              .json()
              .then(function (payload) {
                remember(rawUrl, payload);
              })
              .catch(function () {});
          } catch (error) {}
        }).catch(function () {});
      }
      return promise;
    };
  }

  function hookXhr() {
    var prototype = XMLHttpRequest.prototype;
    var originalOpen = prototype.open;
    var originalSend = prototype.send;
    prototype.open = function (method, url) {
      this.__mb100Url = url;
      return originalOpen.apply(this, arguments);
    };
    prototype.send = function () {
      var xhr = this;
      var rawUrl = xhr.__mb100Url;
      if (detailIdxFromUrl(rawUrl)) {
        xhr.addEventListener("load", function () {
          try {
            var payload = null;
            if (xhr.responseType === "json") payload = xhr.response;
            else if (xhr.responseType === "" || xhr.responseType === "text") {
              payload = JSON.parse(xhr.responseText);
            }
            if (payload) remember(rawUrl, payload);
          } catch (error) {}
        });
      }
      return originalSend.apply(this, arguments);
    };
  }

  function scanPerformance() {
    var found = [];
    if (!window.performance || typeof window.performance.getEntriesByType !== "function") {
      return found;
    }
    var entries = window.performance.getEntriesByType("resource");
    for (var i = 0; i < entries.length; i += 1) {
      var url = entries[i] && entries[i].name;
      var idx = detailIdxFromUrl(url);
      if (idx) found.push({ idx: idx, url: absoluteUrl(url) });
    }
    var unique = [];
    var seen = {};
    for (i = found.length - 1; i >= 0; i -= 1) {
      if (seen[found[i].url]) continue;
      seen[found[i].url] = true;
      unique.push(found[i]);
      if (unique.length >= MAX_FALLBACK) break;
    }
    return unique;
  }

  function fetchJson(url) {
    return new Promise(function (resolve, reject) {
      var controller =
        typeof AbortController === "function" ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (controller) controller.abort();
        reject(new Error("timeout"));
      }, FETCH_TIMEOUT_MS);
      fetch(url, {
        credentials: "include",
        headers: { Accept: "application/json" },
        signal: controller ? controller.signal : undefined
      })
        .then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          return response.json();
        })
        .then(function (payload) {
          clearTimeout(timer);
          resolve(payload);
        })
        .catch(function (error) {
          clearTimeout(timer);
          reject(error);
        });
    });
  }

  function normalizeText(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[\s\-_/()[\]]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function buildPageText() {
    var parts = [document.title || ""];
    var nodes = document.querySelectorAll("h1, h2, h3");
    for (var i = 0; i < nodes.length && i < 6; i += 1) {
      parts.push(nodes[i].textContent || "");
    }
    return normalizeText(parts.join(" "));
  }

  function scoreEntry(entry) {
    var score = 0;
    if (entry.pagePath === location.pathname) score += 200;
    if (entry.fromMemory) score += 40;
    var name = normalizeText(entry.name);
    if (name) {
      if (pageTextCache.indexOf(name) !== -1) {
        score += 400 + Math.min(name.length, 80);
      } else {
        var tokens = name.split(" ").filter(function (token) {
          return token.length >= 2;
        });
        for (var i = 0; i < tokens.length; i += 1) {
          if (pageTextCache.indexOf(tokens[i]) !== -1) score += 8;
        }
      }
    }
    return score + Math.min(entry.options || 0, 30);
  }

  function collectCandidates() {
    var base = memory.slice();
    var seen = {};
    for (var i = 0; i < base.length; i += 1) seen[base[i].idx] = true;

    var fallback = scanPerformance().filter(function (item) {
      return !seen[item.idx];
    });
    var jobs = fallback.map(function (item) {
      return fetchJson(item.url)
        .then(function (payload) {
          return makeEntry(item.url, payload, false);
        })
        .catch(function () {
          return null;
        });
    });

    return Promise.all(jobs).then(function (results) {
      var list = base.slice();
      for (var j = 0; j < results.length; j += 1) {
        if (results[j]) list.push(results[j]);
      }
      var unique = [];
      var seenIdx = {};
      for (j = 0; j < list.length; j += 1) {
        if (seenIdx[list[j].idx]) continue;
        seenIdx[list[j].idx] = true;
        unique.push(list[j]);
      }
      unique.sort(function (a, b) {
        return scoreEntry(b) - scoreEntry(a);
      });
      return unique;
    });
  }

  function refresh() {
    state.loading = true;
    state.candidates = [];
    state.selected = 0;
    state.message = "이 페이지의 상세 응답을 찾는 중입니다.";
    state.tone = "";
    pageTextCache = buildPageText();
    render();

    collectCandidates()
      .then(function (list) {
        state.candidates = list;
        state.selected = 0;
        state.loading = false;
        if (!list.length) {
          state.message =
            "상세 응답을 찾지 못했습니다. 페이지를 새로고침한 뒤 다시 시도하세요.";
          state.tone = "warn";
        } else {
          state.message = "";
          state.tone = "";
        }
        render();
      })
      .catch(function () {
        state.loading = false;
        state.message = "상세 응답을 확인하지 못했습니다. 잠시 후 다시 시도하세요.";
        state.tone = "warn";
        render();
      });
  }

  function sourcePageUrl() {
    var path = location.pathname.replace(/\/+$/, "");
    if (!/^\/product\/[^/]+$/.test(path)) path = location.pathname;
    return location.origin + path;
  }

  function pad2(value) {
    return value < 10 ? "0" + value : String(value);
  }

  function buildFileName(entry) {
    var code = String(entry.code || entry.idx || "product")
      .replace(/[^A-Za-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
    if (!code) code = "product";
    var date = new Date();
    var stamp =
      date.getFullYear() +
      pad2(date.getMonth() + 1) +
      pad2(date.getDate()) +
      "-" +
      pad2(date.getHours()) +
      pad2(date.getMinutes()) +
      pad2(date.getSeconds());
    return FILE_PREFIX + code + "-" + stamp + ".json";
  }

  function downloadJson() {
    var entry = state.candidates[state.selected];
    if (!entry) return;
    var wrapper = {
      __mallbridge: {
        kind: "food100-detail",
        version: 1,
        sourceUrl: sourcePageUrl(),
        capturedAt: new Date().toISOString()
      },
      detail: entry.data
    };
    var text;
    try {
      text = JSON.stringify(wrapper, null, 2);
    } catch (error) {
      state.message = "JSON으로 변환하지 못했습니다. 페이지를 새로고침한 뒤 다시 시도하세요.";
      state.tone = "warn";
      render();
      return;
    }
    var blob = new Blob([text], { type: "application/json" });
    var objectUrl = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = objectUrl;
    link.download = buildFileName(entry);
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    setTimeout(function () {
      if (link.parentNode) link.parentNode.removeChild(link);
      URL.revokeObjectURL(objectUrl);
    }, 1500);
    state.message = "JSON 파일을 내려받았습니다: " + link.download;
    state.tone = "ok";
    render();
  }

  /* ---------- 화면 ---------- */

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function injectStyle() {
    var css = [
      ".mb100-fab{position:fixed;right:18px;bottom:18px;z-index:2147483000;border:0;border-radius:999px;padding:11px 16px;background:#1F6F5C;color:#fff;font:600 13px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;letter-spacing:.02em;box-shadow:0 8px 24px rgba(15,40,32,.28);cursor:pointer}",
      ".mb100-fab:hover{background:#175a4b}",
      ".mb100-fab.has-capture::after{content:'';display:inline-block;width:7px;height:7px;margin-left:7px;border-radius:50%;background:#F2A33A;vertical-align:1px}",
      ".mb100-panel{position:fixed;right:18px;bottom:70px;z-index:2147483001;width:340px;max-width:calc(100vw - 36px);max-height:calc(100vh - 110px);overflow:auto;background:#F7F4EE;color:#1c2b27;border:1px solid rgba(31,111,92,.25);border-radius:16px;box-shadow:0 18px 48px rgba(15,40,32,.32);font:13px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}",
      ".mb100-panel,.mb100-panel *{box-sizing:border-box}",
      ".mb100-head{display:flex;align-items:center;gap:8px;padding:12px 14px;background:#1F6F5C;color:#fff;border-radius:15px 15px 0 0}",
      ".mb100-title{font-size:13px;font-weight:700;letter-spacing:.01em}",
      ".mb100-count{margin-left:auto;padding:2px 8px;border-radius:999px;background:rgba(242,163,58,.22);color:#ffd899;font-size:11px;font-weight:600}",
      ".mb100-close{border:0;background:transparent;color:#fff;font-size:20px;line-height:1;padding:0 2px;cursor:pointer;opacity:.85}",
      ".mb100-close:hover{opacity:1}",
      ".mb100-body{padding:14px}",
      ".mb100-status{margin:0 0 10px;color:#52635e;font-size:12px;overflow-wrap:anywhere}",
      ".mb100-status.is-warn{padding:7px 9px;border-radius:8px;background:#fff1d6;color:#8a4b00}",
      ".mb100-status.is-ok{padding:7px 9px;border-radius:8px;background:#e4f2ec;color:#175a4b}",
      ".mb100-name{margin:0 0 2px;font-size:15px;font-weight:700;line-height:1.4;overflow-wrap:anywhere}",
      ".mb100-meta{margin:0 0 10px;color:#52635e;font-size:12px;overflow-wrap:anywhere}",
      ".mb100-select{display:block;width:100%;margin:0 0 10px;padding:7px 8px;border:1px solid rgba(31,111,92,.3);border-radius:8px;background:#fff;color:#1c2b27;font:12px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}",
      ".mb100-url-wrap{margin:0 0 12px}",
      ".mb100-label{display:block;margin:0 0 3px;color:#7a8a85;font-size:10px;font-weight:700;letter-spacing:.08em}",
      ".mb100-url{display:block;max-height:54px;overflow:auto;padding:6px 8px;border:1px solid rgba(31,111,92,.16);border-radius:8px;background:#fff;color:#52635e;font:11px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;overflow-wrap:anywhere}",
      ".mb100-actions{display:flex;gap:8px}",
      ".mb100-btn{flex:1;border-radius:9px;padding:9px 10px;font:600 12px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;cursor:pointer}",
      ".mb100-btn:disabled{opacity:.5;cursor:default}",
      ".mb100-btn.primary{border:1px solid #1F6F5C;background:#1F6F5C;color:#fff}",
      ".mb100-btn.primary:hover:not(:disabled){background:#175a4b}",
      ".mb100-btn.ghost{border:1px solid rgba(31,111,92,.35);background:#fff;color:#1F6F5C}",
      ".mb100-btn.ghost:hover:not(:disabled){background:#eef6f2}",
      ".mb100-hint{margin:10px 0 0;color:#7a8a85;font-size:11px;line-height:1.5}"
    ].join("\n");
    var style = el("style");
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
  }

  function buildUi() {
    ui.fab = el("button", "mb100-fab", "MallBridge");
    ui.fab.type = "button";
    ui.fab.title = "식품백억 상세 정보를 JSON으로 저장";
    ui.fab.setAttribute("aria-label", "MallBridge 상세 JSON 저장");
    ui.fab.addEventListener("click", togglePanel);
    document.body.appendChild(ui.fab);

    ui.panel = el("section", "mb100-panel");
    ui.panel.setAttribute("role", "dialog");
    ui.panel.setAttribute("aria-label", "MallBridge 상세 JSON 저장");
    ui.panel.style.display = "none";

    var head = el("div", "mb100-head");
    head.appendChild(el("strong", "mb100-title", "MallBridge 상세 저장"));
    ui.count = el("span", "mb100-count", "");
    head.appendChild(ui.count);
    ui.close = el("button", "mb100-close", "×");
    ui.close.type = "button";
    ui.close.title = "닫기";
    ui.close.addEventListener("click", closePanel);
    head.appendChild(ui.close);

    var body = el("div", "mb100-body");
    ui.status = el("p", "mb100-status", "");
    ui.status.setAttribute("aria-live", "polite");
    ui.name = el("p", "mb100-name", "—");
    ui.meta = el("p", "mb100-meta", "—");

    ui.select = document.createElement("select");
    ui.select.className = "mb100-select";
    ui.select.style.display = "none";
    ui.select.setAttribute("aria-label", "수집할 상품 선택");
    ui.select.addEventListener("change", function () {
      state.selected = Number(ui.select.value) || 0;
      render();
    });

    var urlWrap = el("div", "mb100-url-wrap");
    urlWrap.appendChild(el("span", "mb100-label", "API"));
    ui.url = el("code", "mb100-url", "—");
    urlWrap.appendChild(ui.url);

    var actions = el("div", "mb100-actions");
    ui.refresh = el("button", "mb100-btn ghost", "다시 확인");
    ui.refresh.type = "button";
    ui.refresh.addEventListener("click", refresh);
    ui.download = el("button", "mb100-btn primary", "JSON 다운로드");
    ui.download.type = "button";
    ui.download.addEventListener("click", downloadJson);
    actions.appendChild(ui.refresh);
    actions.appendChild(ui.download);

    body.appendChild(ui.status);
    body.appendChild(ui.name);
    body.appendChild(ui.meta);
    body.appendChild(ui.select);
    body.appendChild(urlWrap);
    body.appendChild(actions);
    body.appendChild(
      el(
        "p",
        "mb100-hint",
        "내려받은 파일을 MallBridge 감시 폴더에 두면 자동으로 반영됩니다. 상품명·옵션 수를 확인한 뒤 저장하세요."
      )
    );

    ui.panel.appendChild(head);
    ui.panel.appendChild(body);
    document.body.appendChild(ui.panel);
  }

  function render() {
    if (!built) return;
    var entry = state.candidates[state.selected] || null;
    ui.status.textContent =
      state.message || (state.loading ? "확인 중입니다." : "준비되었습니다.");
    ui.status.className = "mb100-status" + (state.tone ? " is-" + state.tone : "");
    ui.name.textContent = entry ? entry.name || "(상품명 없음)" : "—";
    ui.meta.textContent = entry
      ? "코드 " + (entry.code || entry.idx) + " · 옵션 " + entry.options + "개 · idx " + entry.apiIdx
      : "—";
    ui.url.textContent = entry ? entry.apiUrl : "—";
    ui.count.textContent = state.candidates.length
      ? state.candidates.length + "건"
      : "";

    if (state.candidates.length > 1) {
      ui.select.style.display = "";
      while (ui.select.firstChild) ui.select.removeChild(ui.select.firstChild);
      for (var i = 0; i < state.candidates.length; i += 1) {
        var option = document.createElement("option");
        option.value = String(i);
        option.textContent =
          (state.candidates[i].name || "(상품명 없음)") +
          " · 옵션 " +
          state.candidates[i].options +
          "개";
        ui.select.appendChild(option);
      }
      ui.select.value = String(state.selected);
    } else {
      ui.select.style.display = "none";
    }

    ui.refresh.disabled = state.loading;
    ui.download.disabled = state.loading || !entry;
    paintBadge();
  }

  function paintBadge() {
    if (!ui.fab) return;
    ui.fab.className = memory.length ? "mb100-fab has-capture" : "mb100-fab";
    ui.fab.title = memory.length
      ? "MallBridge 상세 저장 (" + memory.length + "건 확인됨)"
      : "식품백억 상세 정보를 JSON으로 저장";
  }

  function togglePanel() {
    panelOpen = !panelOpen;
    ui.panel.style.display = panelOpen ? "" : "none";
    if (panelOpen) refresh();
  }

  function closePanel() {
    panelOpen = false;
    ui.panel.style.display = "none";
  }

  function init() {
    if (built) return;
    built = true;
    injectStyle();
    buildUi();
    paintBadge();
  }

  function boot() {
    if (built) return;
    if (!document.body) {
      setTimeout(boot, 100);
      return;
    }
    init();
  }

  hookFetch();
  hookXhr();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
