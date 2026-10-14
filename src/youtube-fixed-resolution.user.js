// ==UserScript==
// @name         YouTube Video Tweaks (Safari)
// @namespace    safari-userscript-youtube-quality
// @version      2.7.27
// @description  240p 고정 + H.264 강제, 한국어 아니면 한국어 자막 자동 ON / 한국어면 OFF, PIP 지원
// @author       you
// @match        *://*.youtube.com/*
// @match        *://youtube.com/*
// @match        *://*.youtu.be/*
// @match        *://youtu.be/*
// @run-at       document-start
// @grant        none
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';

  // ===== 설정 =====
  var TARGET_HEIGHT = 240; // 144/240/360/480/720/1080/1440/2160/4320
  var PREF_SUB_LANG = 'ko'; // 외국어 음성일 때 켤 자막
  var AUTO_SUBTITLES = true;
  var AUTO_THEATER = true; // 영화관 모드 자동 적용
  var SHOW_PIP_BUTTON = true; // PIP 버튼 표시 (false면 숨김)
  var BLOCK_VP9 = true; // VP9 차단 → H.264 폴백 (발열 감소, 4K 포기)
  var BLOCK_AV1 = true; // AV1 차단 → H.264 폴백 (M1 Max AV1 하드웨어 디코더 없음)
  // ================

  var LEVEL_HEIGHTS = {
    highres: 4320, hd2880: 2880, hd2160: 2160, hd1440: 1440,
    hd1080: 1080, hd720: 720, large: 480, medium: 360,
    small: 240, tiny: 144
  };

  function getPlayer() {
    try {
      if (location.pathname.indexOf('/shorts/') === 0) {
        var sp = document.querySelector('#shorts-player');
        if (sp) return sp;
      }
      return document.getElementById('movie_player');
    } catch (e) { return null; }
  }
  function getVideo() {
    try {
      var p = getPlayer();
      if (p) {
        var v = p.querySelector('video.html5-main-video') || p.querySelector('video');
        if (v) return v;
      }
      return document.querySelector('video.html5-main-video') || document.querySelector('#movie_player video') || document.querySelector('video');
    } catch (e) { return null; }
  }

  // ---------- 0. 로그 버퍼 (v2.7.12: LOG 복사 버튼용) ----------
  var logBuf = [];
  var LOG_BUF_MAX = 300;
  function logTime() {
    try {
      var d = new Date();
      function p(n) { return (n < 10 ? '0' : '') + n; }
      return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
    } catch (e) { return '??:??:??'; }
  }
  function bufLog(line) {
    try {
      logBuf.push(logTime() + ' ' + line); // v2.7.13: 복사 로그에 시각 prefix
      if (logBuf.length > LOG_BUF_MAX) logBuf.splice(0, logBuf.length - LOG_BUF_MAX);
    } catch (e) {}
  }

  // ---------- 0. 코덱 강제 (v2.7.21: H.264 폴백으로 발열 감소) ----------
  // YouTube 우선순위 AV1 > VP9 > H.264. M1 Max는 AV1 하드웨어 디코더가 없고
  // VP9도 반쪽 가속이라 H.264가 제일 시원함. 지원 여부 질의를 속여 폴백 유도.
  // TARGET_HEIGHT=240이면 H.264 240p는 항상 있어 재생 실패 없음. @run-at
  // document-start라 플레이어보다 먼저 설치됨.
  function isBlockedCodec(type) {
    try {
      var s = String(type || '').toLowerCase();
      if (BLOCK_AV1 && (s.indexOf('av01') >= 0 || /(^|[^a-z0-9])av1([^a-z0-9]|$)/.test(s))) return 'av1';
      if (BLOCK_VP9 && (s.indexOf('vp09') >= 0 || s.indexOf('vp08') >= 0 ||
          /(^|[^a-z0-9])vp9([^a-z0-9]|$)/.test(s) || /(^|[^a-z0-9])vp8([^a-z0-9]|$)/.test(s))) return 'vp9';
    } catch (e) {}
    return null;
  }
  function installCodecBlock() {
    try {
      if (typeof HTMLVideoElement !== 'undefined' && HTMLVideoElement.prototype &&
          typeof HTMLVideoElement.prototype.canPlayType === 'function' &&
          !HTMLVideoElement.prototype.canPlayType.__ytCodecBlocked) {
        var origCPT = HTMLVideoElement.prototype.canPlayType;
        var wrappedCPT = function (type) {
          try { if (isBlockedCodec(type)) return ''; } catch (e) {}
          try { return origCPT.call(this, type); } catch (e2) { return ''; }
        };
        wrappedCPT.__ytCodecBlocked = true;
        HTMLVideoElement.prototype.canPlayType = wrappedCPT;
      }
    } catch (e) {}
    try {
      var sources = [];
      try { if (typeof MediaSource !== 'undefined' && MediaSource) sources.push(MediaSource); } catch (e1) {}
      try { if (typeof ManagedMediaSource !== 'undefined' && ManagedMediaSource) sources.push(ManagedMediaSource); } catch (e2) {}
      for (var i = 0; i < sources.length; i++) {
        try {
          (function (M, orig) {
            if (!M || typeof orig !== 'function' || orig.__ytCodecBlocked) return;
            var wrapped = function (type) {
              try { if (isBlockedCodec(type)) return false; } catch (e3) {}
              try { return orig.call(M, type); } catch (e4) { return false; }
            };
            wrapped.__ytCodecBlocked = true;
            M.isTypeSupported = wrapped;
          })(sources[i], sources[i].isTypeSupported);
        } catch (e3) {}
      }
    } catch (e) {}
    try { bufLog('[YTCodec] block vp9=' + BLOCK_VP9 + ' av1=' + BLOCK_AV1); } catch (e) {}
  }
  installCodecBlock();

  // ---------- 1. 해상도 고정 ----------
  function pickBestLevel(levels) {
    if (!levels || !levels.length) return null;
    var filtered = [];
    for (var i = 0; i < levels.length; i++) {
      if (levels[i] !== 'auto' && LEVEL_HEIGHTS[levels[i]]) filtered.push(levels[i]);
    }
    if (!filtered.length) return null;
    for (var j = 0; j < filtered.length; j++) {
      if (LEVEL_HEIGHTS[filtered[j]] === TARGET_HEIGHT) return filtered[j];
    }
    var best = filtered[0], bestDiff = Math.abs(LEVEL_HEIGHTS[best] - TARGET_HEIGHT);
    for (var k = 1; k < filtered.length; k++) {
      var d = Math.abs(LEVEL_HEIGHTS[filtered[k]] - TARGET_HEIGHT);
      if (d < bestDiff) { best = filtered[k]; bestDiff = d; }
    }
    return best;
  }
  function enforceQuality() {
    var player = getPlayer();
    if (!player || typeof player.getAvailableQualityLevels !== 'function') return;
    var levels = null;
    try { levels = player.getAvailableQualityLevels(); } catch (e) { return; }
    var best = pickBestLevel(levels);
    if (!best) return;
    var cur = null;
    try { cur = player.getPlaybackQuality(); } catch (e) {}
    if (cur === best) return;
    try { player.setPlaybackQualityRange(best, best); } catch (e) {}
    try { player.setPlaybackQuality(best); } catch (e) {}
  }

  // ---------- 2. 오디오 언어 감지 ----------
  function normLang(s) {
    try { return String(s).split(/[._\-]/)[0].toLowerCase(); } catch (e) { return ''; }
  }
  function getAudioLang() {
    var player = getPlayer();
    if (!player) return null;
    audioSrc = ''; // v2.7.18: 이번 호출의 판정 출처 (vid 진단줄에 표시)
    // 방법1: 오디오 트랙 API (더빙 무시하고 원본 위주 - 스크린샷의 Disable auto dubbing과 궁합)
    try {
      if (typeof player.getAudioTrack === 'function') {
        var t = player.getAudioTrack();
        if (t) {
          if (typeof t.getLanguageInfo === 'function') {
            var info = t.getLanguageInfo();
            if (info && info.id && info.id !== 'und') {
              audioSrc = 'm1-info';
              return String(info.id).split('.')[0].split('_')[0].split('-')[0].toLowerCase();
            }
          }
          // 구형 구조: 객체 키 탐색 ('und' 등 미확정은 건너뛰고 방법2로 폴백)
          // v2.7.17: captionTracks 키·배열은 제외 (자막 언어를 음성으로 오판 — icLDWww0kY0)
          // v2.7.18: instanceof 대신 length 판정 (타 렐름 배열 대응)
          // v2.7.19: 오디오 기술자(zO류)만 인정 — V 같은 비오디오 키의 languageCode 무시
          for (var k in t) {
            try {
              if (!k || String(k).toLowerCase() === 'captiontracks') continue;
              if (t[k] && typeof t[k] === 'object' && typeof t[k].length === 'number') continue;
              if (!looksAudioTrack(t[k])) continue;
              if (t[k] && t[k].id) {
                var idv = String(t[k].id).split('.')[0].toLowerCase();
                if (idv && idv !== 'und' && idv !== 'mul' && idv !== 'zxx') { audioSrc = 'm1-loop-id:' + k; return idv; }
              }
              if (t[k] && t[k].languageCode) {
                var lcv = String(t[k].languageCode).split('.')[0].toLowerCase();
                if (lcv && lcv !== 'und' && lcv !== 'mul' && lcv !== 'zxx') { audioSrc = 'm1-loop-lc:' + k; return lcv; }
              }
            } catch (e) {}
          }
          // (방법1b 삭제 v2.7.19 — en ASR이 한국 음성에 붙은 사례(icLDWww0kY0) 확인.
          //  자막은 음성을 함의하지 않음. v2.7.0 교훈으로 복귀. und는 OFF-safe로 처리)
          if (t.languageCode) {
            var tlc = String(t.languageCode).toLowerCase();
            if (tlc !== 'und' && tlc !== 'mul' && tlc !== 'zxx') { audioSrc = 'm1-topLc'; return tlc; }
          }
          if (t.id) {
            var tid = String(t.id).split('.')[0].toLowerCase();
            if (tid !== 'und' && tid !== 'mul' && tid !== 'zxx') { audioSrc = 'm1-topId'; return tid; }
          }
        }
      }
    } catch (e) {}
    // 방법2: player response의 default 오디오 트랙
    try {
      if (typeof player.getPlayerResponse === 'function') {
        var r = player.getPlayerResponse();
        var ctl = r && r.captions && r.captions.playerCaptionsTracklistRenderer;
        if (ctl && ctl.audioTracks && ctl.audioTracks.length) {
          var idx = ctl.defaultAudioTrackIndex || 0;
          var at = ctl.audioTracks[idx] || ctl.audioTracks[0];
          if (at && at.languageCode) { audioSrc = 'm2-lc'; return normLang(at.languageCode); }
          if (at && at.id) { audioSrc = 'm2-id'; return normLang(at.id); }
          if (at && at.audioTrackId) { audioSrc = 'm2-atid'; return normLang(at.audioTrackId); }
        }
        // (방법3 삭제 v2.7.0 — ASR 언어로 음성 추정하면 ko ASR만 있는 외국어 영상을 한국어로 오판)
      }
    } catch (e) {}
    return null;
  }

  // v2.7.19: 오디오 기술자 판별 (V 같은 자막·UI 키의 languageCode 오독 방지 — icLDWww0kY0)
  function looksAudioTrack(o) {
    try {
      if (!o || (typeof o !== 'object' && typeof o !== 'function')) return false;
      return ('isAutoDubbed' in o) || ('audioTrackId' in o);
    } catch (eLT) { return false; }
  }

  // ---------- 2b. 오디오 언어 스무딩 (v2.7.15) ----------
  // 다국어 더빙 영상(nAT=21 등)에서 폴링마다 다른 트랙이 잡혀 lang이 en↔ko로
  // 깜빡이면 자막 ON/OFF가 진동. 같은 값이 연속 N회 나와야 확정.
  var stableLang = null, langCand = null, langCandCount = 0;
  var LANG_SMOOTH_N = 3; // ≈6초 (2초 폴링)
  var audioSrc = ''; // v2.7.18: 이번 폴링의 판정 출처 (m1-info/m1-loop-*/m1-top*/m2-*)
  function resetLangSmooth() { stableLang = null; langCand = null; langCandCount = 0; }
  function getSmoothLang(raw) {
    var r = '';
    try { r = raw ? normLang(raw) : ''; } catch (e) { r = ''; }
    if (!r || r === 'und' || r === 'mul' || r === 'zxx') return null; // 미확정은 그대로 unknown 경로
    if (stableLang === null) {
      stableLang = r;
      dbgSub('lang-lock lang=' + r + ' (first)');
      return r;
    }
    if (r === stableLang) { langCand = null; langCandCount = 0; return stableLang; }
    if (langCand !== r) {
      langCand = r; langCandCount = 1;
      dbgSub('lang-hold stable=' + stableLang + ' raw=' + r);
    } else {
      langCandCount++;
      if (langCandCount >= LANG_SMOOTH_N) {
        dbgSub('lang-switch ' + stableLang + '->' + r);
        stableLang = r; langCand = null; langCandCount = 0;
        return r;
      }
    }
    return stableLang;
  }

  // ---------- 3. 자막 제어 ----------
  function getTracklist() {
    var player = getPlayer();
    if (!player || typeof player.getOption !== 'function') return { mod: 'captions', list: [] };
    try {
      var opts = [];
      try { opts = player.getOptions() || []; } catch (e) {}
      var mod = null;
      for (var i = 0; i < opts.length; i++) {
        if (opts[i] === 'captions' || opts[i] === 'cc') { mod = opts[i]; break; }
      }
      if (!mod) mod = 'captions';
      var list = player.getOption(mod, 'tracklist');
      if (list && list.length) return { mod: mod, list: list };
    } catch (e) {}
    return { mod: 'captions', list: [] };
  }
  var subWindowStart = 0;
  var SUB_WINDOW_MS = 15000; // 영상당 정책 적용 시간 (이후 수동 조작 존중)
  function subWindowOpen() {
    try {
      if (!audioInfoReady()) return false; // 정보 미확정 → 대기, 윈도우 미기산
      var now = Date.now();
      if (!subWindowStart) subWindowStart = now;
      return (now - subWindowStart) < SUB_WINDOW_MS;
    } catch (e) { return false; }
  }
  function isSubtitlesOn() {
    var player = getPlayer();
    try {
      if (player && typeof player.isSubtitlesOn === 'function') return player.isSubtitlesOn();
    } catch (e) {}
    var btn = document.querySelector('.ytp-subtitles-button');
    if (btn) return btn.getAttribute('aria-pressed') === 'true';
    // 쇼츠 등 버튼이 없는 플레이어: 실제 렌더 여부로 판정
    try {
      if (document.querySelector('.ytp-caption-segment')) return true;
      var w = document.querySelector('.ytp-caption-window-container');
      if (w && w.offsetParent !== null && (w.textContent || '').trim()) return true;
    } catch (e) {}
    return false;
  }
  function turnSubtitles(on, langCode) {
    subSeq++; // v2.7.17: 새 결정이 이전 deferred(300ms 재시도·800ms 강제·c키)를 무효화 (ON/OFF 경합 방지)
    var mySeq = subSeq;
    var player = getPlayer();
    if (!player) return;
    var already = isSubtitlesOn();
    if (on) {
      var t = getTracklist();
      var list = t.list || [];
      var mod = t.mod || 'captions';
      var target = null;
      // 우선순위: 한국어 트랙 > 영어 > 첫 트랙
      for (var i = 0; i < list.length; i++) {
        if (String(list[i].languageCode || '').toLowerCase().indexOf(PREF_SUB_LANG) === 0) { target = list[i]; break; }
      }
      if (!target) {
        for (var j = 0; j < list.length; j++) {
          if (String(list[j].languageCode || '').toLowerCase().indexOf('en') === 0) { target = list[j]; break; }
        }
      }
      if (!target && list.length) target = list[0];
      if (!target) target = responseKoTarget();
      // v2.7.20: 목록 객체에 isTranslatable이 없어도 응답 기준 번역 가능이면 ko 자동번역.
      // koCapable(응답까지 봄)=Y인데 pick(목록만 봄)이 en 원문을 그대로 켜는 불일치 방지 (Uh3fnIgjVMo).
      if (target && String(target.languageCode || '').toLowerCase().indexOf(PREF_SUB_LANG) !== 0 && !target.isTranslatable) {
        var rt20 = responseKoTarget();
        if (rt20 && String(rt20.languageCode || '').toLowerCase().indexOf(PREF_SUB_LANG) === 0) { target = rt20; }
        else if (rt20 && rt20.isTranslatable) { target = rt20; }
        else if (!hasKoCapableTrack()) { dbgSub('skip reason=no-ko-target list-n=' + list.length); return; }
      }
      dbgSub('pick mod=' + mod + ' n=' + list.length + ' target=' + (target ? JSON.stringify({ lc: target.languageCode, kind: target.kind, vss: target.vssId || target.vss_id }) : 'null'));
      try {
        if (target) {
          // 번역 가능 + 한국어 트랙이 없으면 영어->한국어 자동번역
          if (String(target.languageCode || '').toLowerCase().indexOf(PREF_SUB_LANG) !== 0 && target.isTranslatable) {
            try {
              player.setOption(mod, 'track', {
                languageCode: target.languageCode,
                translationLanguage: { languageCode: 'ko' }
              });
            } catch (e) {
              player.setOption(mod, 'track', target);
            }
          } else {
            // 전체 객체 → 300ms 후 bare 재시도 (둘 중 하나는 먹음)
            try { player.setOption(mod, 'track', target); } catch (e) {}
            setTimeout(function () {
              if (mySeq !== subSeq) return; // v2.7.17: 이후 OFF가 있으면 재시도 취소
              try {
                if (!isSubtitlesOn()) player.setOption(mod, 'track', { languageCode: target.languageCode });
              } catch (e2) {}
            }, 300);
          }
        }
      } catch (e) {}
      // 800ms 후에도 꺼져 있으면 버튼 클릭 강제
      setTimeout(function () {
        if (mySeq !== subSeq) return; // v2.7.17: 이후 OFF가 있으면 강제 ON 취소 (켜짐 고착 방지)
        if (!isSubtitlesOn()) {
          var how = 'none';
          try {
            var btn = document.querySelector('.ytp-subtitles-button');
            if (btn) { btn.click(); how = 'btn'; }
            else if (typeof player.toggleSubtitlesOn === 'function') { player.toggleSubtitlesOn(); how = 'api1'; }
            else if (typeof player.toggleSubtitles === 'function') { player.toggleSubtitles(); how = 'api2'; }
          } catch (e) { how = 'ERR'; }
          setTimeout(function () {
            dbgSub('fallback how=' + how + ' subsOn=' + isSubtitlesOn());
          }, 600);
        }
      }, 800);
    } else {
      if (!already) return;
      var how2 = 'none';
      try {
        var btn2 = document.querySelector('.ytp-subtitles-button');
        if (!btn2) {
          try { btn2 = document.querySelector('button[aria-label*="자막"], button[aria-label*="Caption"], button[aria-label*="caption"]'); } catch (e0) {}
        }
        // v2.7.10: 토글 역주행 방지 + 절대값 우선.
        // 버튼이 이미 꺼진 표시(pressed=false)인데 API/렌더가 켜짐이면 클릭은 오히려
        // 켜버리므로 절대값 해제(setOption)만 시도. pressed=true일 때만 클릭.
        var pressed = null;
        try { pressed = btn2 ? btn2.getAttribute('aria-pressed') : null; } catch (e0b) {}
        if (btn2 && pressed === 'true') { btn2.click(); how2 = 'btn'; }
        else {
          try { player.setOption('captions', 'track', {}); } catch (e1) {}
          try { player.setOption('cc', 'track', {}); } catch (e2) {}
          how2 = btn2 ? 'set-unpressed' : 'set-nobtn';
          // 버튼이 아예 없는 UI(쇼츠 등)에서만 토글 API를 보조로 허용.
          // 버튼이 있는데 꺼진 표시면 상태 모순이라 토글 금지.
          if (!btn2) {
            try {
              if (typeof player.toggleSubtitles === 'function') { player.toggleSubtitles(); how2 += '+api1'; }
              else if (typeof player.toggleSubtitlesOn === 'function') { player.toggleSubtitlesOn(); how2 += '+api2'; }
            } catch (e1b) {}
          }
        }
      } catch (e) { how2 = 'ERR'; }
      // ON 경로와 같은 형식으로 수단 로그 (토글 역주행 vs 헛손질 구분용)
      // v2.7.20: seq 병기 — 이전 OFF의 지연 로그가 이후 ON과 경합해 subsOn=true로 찍히는 stale 구분용
      setTimeout(function () {
        dbgSub('off how=' + how2 + ' subsOn=' + isSubtitlesOn() + ' seq=' + mySeq + '/' + subSeq);
      }, 600);
      // 최후 수단: 500ms 후에도 켜져 있으면 c 키 (쇼츠 등 버튼 없는 UI)
      setTimeout(function () {
        if (mySeq !== subSeq) return; // v2.7.17: 이후 결정이 있으면 취소 (토글 역주행 방지)
        try {
          if (isSubtitlesOn()) {
            var tgt = document.activeElement || document.body;
            var ev = null;
            try { ev = new KeyboardEvent('keydown', { key: 'c', bubbles: true, cancelable: true }); } catch (e3) { return; }
            try { Object.defineProperty(ev, 'keyCode', { value: 67 }); } catch (e4) {}
            tgt.dispatchEvent(ev);
            setTimeout(function () {
              dbgSub('off ckey subsOn=' + isSubtitlesOn());
            }, 600);
          }
        } catch (e5) {}
      }, 500);
    }
  }

  var lastVideoId = '';
  var lastSubAction = '';
  var subSeq = 0; // v2.7.17: 자막 결정 세대 (deferred 액션 경합 방지)
  var lastDbgVid = '';
  var lastVideoSrc = '';
  var wasAd = false;
  var offFailStreak = 0; // OFF 시도 후에도 꺼진 게 미확인된 연속 횟수 (윈도우 밖 재시도 근거)
  var OFF_STREAK_CAP = 30; // ≈60초. 초과 시 수동 존중으로 중단 + GIVEUP 로그
  // OFF 허용 판정: 윈도우 안은 항상, 밖은 실패 streak 캡까지만
  function offAllowed() {
    try { if (subWindowOpen()) return true; } catch (e) {}
    return offFailStreak < OFF_STREAK_CAP;
  }
  // 광고 재생 중 여부 (광고 중엔 자막 로직 일시 정지)
  function isAdPlaying() {
    try {
      var p = getPlayer();
      if (p && p.classList &&
          (p.classList.contains('ad-showing') || p.classList.contains('ad-interrupting'))) return true;
      if (document.querySelector('.ytp-ad-player-overlay')) return true;
    } catch (e) {}
    return false;
  }
  function dbgSub(msg) {
    try { console.info('[YTSub] ' + msg); } catch (e) {}
    bufLog('[YTSub] ' + msg);
  }
  // 오디오 정보가 응답에 존재하는지 (판단 불가 vs 로딩 전 구분용)
  function audioInfoReady() {
    try {
      var player = getPlayer();
      if (!player || typeof player.getPlayerResponse !== 'function') return false;
      var r = player.getPlayerResponse();
      return !!(r && r.captions && r.captions.playerCaptionsTracklistRenderer);
    } catch (e) { return false; }
  }
  // v2.7.10: lang=null 원시 진단 (영상당 1회, vid 로그에 첨부)
  function audioDbg() {
    try {
      var p = getPlayer();
      var hasAT = !!(p && typeof p.getAudioTrack === 'function');
      var raw = 'none';
      try {
        var t = hasAT ? p.getAudioTrack() : null;
        try { raw = t ? JSON.stringify(t).slice(0, 160) : String(t); } catch (e0) { raw = 'unstringify'; }
      } catch (e1) { raw = 'ERR'; }
      var nAT = -1, ids = 'none', atSel = 'none';
      try {
        if (p && typeof p.getPlayerResponse === 'function') {
          var r = p.getPlayerResponse();
          var ctl = r && r.captions && r.captions.playerCaptionsTracklistRenderer;
          if (ctl && ctl.audioTracks) {
            nAT = ctl.audioTracks.length;
            try { ids = JSON.stringify(ctl.audioTracks).slice(0, 160); } catch (e2) {}
            // v2.7.16: lang 판정에 실제로 쓰인 트랙의 언어 필드 명시 (audioTrackId 등 잘림 방지)
            try {
              var ai = ctl.defaultAudioTrackIndex || 0;
              var a0 = ctl.audioTracks[ai] || ctl.audioTracks[0];
              if (a0) atSel = JSON.stringify({ lc: a0.languageCode, id: a0.id, atid: a0.audioTrackId }).slice(0, 200);
            } catch (e2b) {}
          }
        }
      } catch (e3) {}
      return 'hasAT=' + (hasAT ? 'Y' : 'N') + ' raw=' + raw + ' nAT=' + nAT + ' atSel=' + atSel + ' ids=' + ids;
    } catch (e4) { return 'ERR'; }
  }
  // 한국어 가능 트랙: 한국어(수동·ASR 불문) 또는 ko 번역 가능 트랙
  // getOption 목록 + 응답 목록 둘 다 확인 (형태 미스 대비)
  function hasKoCapableTrack() {
    try {
      var t = getTracklist();
      var list = t.list || [];
      for (var i = 0; i < list.length; i++) {
        if (normLang(list[i].languageCode) === 'ko') return true;
        if (list[i].isTranslatable) return true;
      }
    } catch (e) {}
    try {
      var player = getPlayer();
      if (player && typeof player.getPlayerResponse === 'function') {
        var r = player.getPlayerResponse();
        var ctl = r && r.captions && r.captions.playerCaptionsTracklistRenderer;
        var tracks = ctl && ctl.captionTracks;
        for (var j = 0; tracks && j < tracks.length; j++) {
          if (normLang(tracks[j].languageCode) === 'ko') return true;
          if (tracks[j].isTranslatable) return true;
        }
      }
    } catch (e) {}
    return false;
  }
  // getOption 목록이 비었을 때 응답에서 목표 트랙 구성
  function responseKoTarget() {
    try {
      var player = getPlayer();
      if (player && typeof player.getPlayerResponse === 'function') {
        var r = player.getPlayerResponse();
        var ctl = r && r.captions && r.captions.playerCaptionsTracklistRenderer;
        var tracks = ctl && ctl.captionTracks;
        var fallback = null;
        for (var i = 0; tracks && i < tracks.length; i++) {
          var lc = normLang(tracks[i].languageCode);
          var full = { languageCode: tracks[i].languageCode, kind: tracks[i].kind, vssId: tracks[i].vssId, isTranslatable: tracks[i].isTranslatable };
          if (lc === 'ko') return full;
          if (!fallback && lc === 'en') fallback = full;
        }
        if (fallback) return fallback;
        if (tracks && tracks.length) return { languageCode: tracks[0].languageCode, isTranslatable: tracks[0].isTranslatable };
      }
    } catch (e) {}
    return null;
  }
  function currentVideoId() {
    try {
      var u = new URL(location.href);
      if (u.searchParams.get('v')) return u.searchParams.get('v');
      var m = location.pathname.match(/\/(shorts|embed|live)\/([^\/\?]+)/);
      if (m) return m[2];
    } catch (e) {}
    return location.href;
  }
  // v2.7.13: 영상 ID 없는 페이지(홈·검색·채널 등) 판별 — 자막 로직 스킵용
  function hasVideoId() {
    try {
      var u = new URL(location.href);
      if (u.searchParams.get('v')) return true;
      if (/\/(shorts|embed|live)\/[^\/\?]+/.test(location.pathname)) return true;
      if (/(^|\.)youtu\.be$/.test(u.hostname) && location.pathname.length > 1) return true;
    } catch (e) {}
    return false;
  }
  function enforceSubtitles() {
    if (!AUTO_SUBTITLES) return;
    var player = getPlayer();
    if (!player) return;
    var ad = isAdPlaying();
    if (ad) {
      if (!wasAd) { wasAd = true; dbgSub('ad start — pause subtitle logic'); }
      return;
    }
    if (wasAd) {
      wasAd = false;
      lastVideoId = ''; // 광고 종료 → 상태 리셋 후 본편에 처음부터 재적용
      resetLangSmooth(); // v2.7.15
      dbgSub('ad end — reset and reapply');
    }
    var vid = currentVideoId();
    if (!hasVideoId()) return; // v2.7.13: 홈·검색 등 영상 없는 페이지 — vid=URL 노이즈 방지
    var vsrc = '';
    try {
      var vv = getVideo();
      vsrc = vv ? (vv.currentSrc || vv.src || '') : '';
    } catch (e) {}
    // URL + 실제 영상 src 둘 다 감시 (쇼츠 스크롤은 URL이 늦게 바뀔 수 있음)
    if (vid !== lastVideoId || (vsrc && vsrc !== lastVideoSrc)) {
      lastVideoId = vid; lastSubAction = ''; subWindowStart = 0; lastDbgVid = ''; lastVideoSrc = vsrc; offFailStreak = 0;
      resetLangSmooth(); // v2.7.15: emptied 없이 URL만 바뀐 경우 대비
    }
    // v2.7.9: OFF는 윈도우와 무관하게 "꺼진 거 확인할 때까지" 시도. ON만 윈도우(15초) 게이트.
    // 꺼진 게 한 번이라도 확인되면 streak 해소 → 이후 수동 ON은 존중. 실패만 누적되면 캡까지 재시도.
    // v2.7.15: 확정 언어 사용 (깜빡임 진동 방지)
    var lang = getSmoothLang(getAudioLang());
    var on = isSubtitlesOn();
    var koCap = hasKoCapableTrack();
    if (lastDbgVid !== vid) {
      lastDbgVid = vid;
      dbgSub('vid=' + vid + ' lang=' + lang + ' src=' + audioSrc + ' koCapable=' + (koCap ? 'Y' : 'N') + ' subsOn=' + on + ' ' + audioDbg());
      audDeepLog(vid); // v2.7.18
    }
    if (!on) offFailStreak = 0;
    if (!lang || lang === 'und' || lang === 'mul' || lang === 'zxx') {
      // 1. 음성 언어 판단 불가 → 끔. 단, 이번 윈도우에 우리가 켠 자막은 유지
      //    (und 깜빡임에 켠 자막을 끄면 en-US로 재ON되는 진동 발생)
      if (lastSubAction === 'on-ko') { dbgSub('action=KEEP reason=unknown-audio-after-on'); return; }
      if (on) {
        if (offAllowed()) { turnSubtitles(false); offFailStreak++; dbgSub('action=OFF reason=unknown-audio streak=' + offFailStreak); }
        else dbgSub('action=GIVEUP reason=off-fail-cap');
      }
      lastSubAction = 'off-unknown';
      return;
    }
    if (normLang(lang) === 'ko') {
      // 3. 한국어 음성 → 끔 (윈도우 밖에서도 streak 캡까지 재시도)
      if (on) {
        if (offAllowed()) { turnSubtitles(false); offFailStreak++; dbgSub('action=OFF reason=ko-audio streak=' + offFailStreak); }
        else dbgSub('action=GIVEUP reason=off-fail-cap');
      }
      lastSubAction = 'off-ko';
      return;
    }
    // 외국어 음성인데 한국어 가능 트랙이 없으면 → 끔 (OFF라 윈도우 무관)
    if (!koCap) {
      if (on) {
        if (offAllowed()) { turnSubtitles(false); offFailStreak++; dbgSub('action=OFF reason=no-ko-track streak=' + offFailStreak); }
        else dbgSub('action=GIVEUP reason=off-fail-cap');
      }
      lastSubAction = 'off-no-ko';
      return;
    }
    // 2. 외국어 음성 + ko 트랙 → 켬 (ON만 윈도우 게이트, 수동 존중 유지)
    if (!subWindowOpen()) return;
    if (lastSubAction !== 'on-ko') {
      turnSubtitles(true, PREF_SUB_LANG);
      lastSubAction = 'on-ko';
      dbgSub('action=ON reason=foreign+ko');
    } else if (!on) {
      turnSubtitles(true, PREF_SUB_LANG);
      dbgSub('action=ON-retry');
    }
  }

  // v2.7.18: 영상당 1회 오디오 원시 심층 진단 (잘림 구간·함수 반환·키 목록 노출)
  function audDeepLog(vid) {
    try {
      var p = getPlayer();
      if (!p || typeof p.getAudioTrack !== 'function') { dbgSub('audkeys none'); return; }
      var t = null;
      try { t = p.getAudioTrack(); } catch (e0) {}
      if (!t) { dbgSub('audkeys null'); return; }
      var keys = 'ERR';
      try { keys = Object.keys(t).join(','); } catch (e1) {}
      var infoS = 'none';
      try {
        if (typeof t.getLanguageInfo === 'function') {
          var info = t.getLanguageInfo();
          try { infoS = JSON.stringify(info).slice(0, 200); } catch (e2) { infoS = 'unstringify'; }
        }
      } catch (e3) { infoS = 'ERR'; }
      var caps = 'none';
      try {
        var cts = t.captionTracks || [];
        var parts = [];
        for (var i = 0; i < cts.length && i < 6; i++) {
          parts.push(JSON.stringify({ lc: cts[i].languageCode, kind: cts[i].kind, name: cts[i].name }));
        }
        caps = '[' + parts.join(',') + ']';
      } catch (e4) { caps = 'ERR'; }
      var topLc = 'none';
      try { topLc = String(t.languageCode); } catch (e5) {}
      dbgSub('audkeys keys=' + keys + ' info=' + infoS + ' topLc=' + topLc + ' caps=' + caps);
    } catch (e) {}
  }

  // ---------- 3b. 교체 엣지 이벤트 (v2.7.9) ----------
  // 폴링(URL+src)은 백업으로 유지. 1차 신호: <video> emptied/loadedmetadata + 플레이어 onApiChange.
  var hookedPlayer = null;
  function noteVideoEdge(reason) {
    try {
      lastVideoId = ''; lastSubAction = ''; subWindowStart = 0; lastDbgVid = ''; lastVideoSrc = ''; offFailStreak = 0;
      resetLangSmooth(); // v2.7.15: 새 영상은 첫 판정 즉시 확정
      resetPipState('edge-' + reason); // v2.7.11: 옛 <video> 잔재로 OFF 오판 방지
      dbgSub('edge reason=' + reason);
      // "바뀌면 무조건 OFF": 언어 판정 전이라도 켜져 있으면 먼저 끈다
      try { if (isSubtitlesOn()) turnSubtitles(false); } catch (e0) {}
      setTimeout(enforceSubtitles, 800);
      setTimeout(enforceSubtitles, 2500);
    } catch (e) {}
  }
  function ensurePlayerEvents() {
    try {
      var p = getPlayer();
      if (!p || p === hookedPlayer) return;
      if (typeof p.addEventListener !== 'function') return;
      try {
        p.addEventListener('onApiChange', function () {
          setTimeout(enforceSubtitles, 800);
          setTimeout(enforceSubtitles, 2500);
        });
      } catch (e1) {}
      try {
        p.addEventListener('onStateChange', function () {
          setTimeout(enforceSubtitles, 1000);
        });
      } catch (e2) {}
      hookedPlayer = p;
    } catch (e) {}
  }

  // ---------- 4. PIP (네이티브 시스템 PIP) ----------
  // canvas 합성은 백그라운드 탭에서 rAF가 멈춰 화면이 멈추므로 사용 안 함.
  // 네이티브는 브라우저가 합성해서 탭 전환 후에도 재생. 자막 오버레이는 PiP창에 안 따라옴.
  var pipState = { active: false, src: null };
  // v2.7.26: 텍스트(PIP/LOG) → 심볼(⧉/ⓘ) — 영상 위 텍스트가 걸리적거린다는 피드백 반영
  var PIP_IDLE = '⧉'; // U+29C9 겹친 사각형 = PIP 은유
  var PIP_BUSY = '…'; // 진입 시도 중
  var PIP_FAIL = '⚠'; // 진입 실패 (2.5초 후 ⧉로 복귀)
  var LOG_ICON = 'ⓘ'; // 로그 팝업

  function dbgPip(msg) {
    try { console.info('[YTPIP] ' + msg); } catch (e) {}
    bufLog('[YTPIP] ' + msg);
  }
  function resetPipState(reason) {
    pipState.active = false;
    pipState.src = null;
    try {
      var rb = document.getElementById('yt-pip-subs-btn');
      if (rb) { rb.textContent = PIP_IDLE; rb.style.background = 'rgba(0,0,0,0.55)'; }
    } catch (e) {}
    if (reason) dbgPip('reset reason=' + reason);
  }
  // pipState.src가 현행 <video>와 같은 살아있는 요소인지
  function pipSrcAlive() {
    try {
      if (!pipState.src) return false;
      if (pipState.src !== getVideo()) return false;
      if (typeof pipState.src.isConnected === 'boolean' && !pipState.src.isConnected) return false;
      return true;
    } catch (e) { return false; }
  }

  function isPipActuallyActive() {
    try {
      var cur = getVideo();
      // 현행 영상에 바인딩된 PiP만 인정 — 옛 요소 잔재는 무시 (v2.7.11)
      if (document.pictureInPictureElement) return document.pictureInPictureElement === cur;
      if (pipState.src && pipSrcAlive() && pipState.src.webkitPresentationMode === 'picture-in-picture') return true;
    } catch (e) {}
    return false;
  }
  function tryEnterPip() {
    var src = getVideo();
    if (!src) { dbgPip('enter no-video'); return; }
    // 잔재 정리: 다른 요소 가리키면 리셋, 실패 후 낙관 플래그도 리셋 (토글 OFF 오판 방지)
    if (pipState.src && pipState.src !== src) resetPipState('src-changed');
    else if (pipState.active && !isPipActuallyActive()) resetPipState('stale-active');
    // 다른 요소가 PiP 슬롯을 잡고 있으면 먼저 비우기 (전환은 제스처 면제)
    try {
      if (document.pictureInPictureElement && document.pictureInPictureElement !== src) {
        if (document.exitPictureInPicture) {
          var ex = document.exitPictureInPicture();
          if (ex && typeof ex.catch === 'function') ex.catch(function () {});
        }
      }
    } catch (e0) {}
    var ok = false;
    try {
      if (typeof src.requestPictureInPicture === 'function') {
        var r = src.requestPictureInPicture();
        // v2.7.11: 거부 이유를 삼키지 않고 로그 (NotAllowed vs InvalidState 구분용)
        if (r && typeof r.then === 'function') {
          r.then(function () { dbgPip('enter ok'); }, function (err) {
            try { dbgPip('enter fail name=' + (err && err.name) + ' msg=' + (err && err.message)); } catch (e9) {}
          });
        }
        ok = true;
      } else if (typeof src.webkitSetPresentationMode === 'function') {
        if (typeof src.webkitSupportsPresentationMode !== 'function' ||
            src.webkitSupportsPresentationMode('picture-in-picture')) {
          try {
            src.webkitSetPresentationMode('picture-in-picture');
            ok = true;
          } catch (eW) { dbgPip('webkit fail msg=' + (eW && eW.message)); ok = false; }
        } else { dbgPip('webkit unsupported'); }
      } else { dbgPip('no pip api'); }
    } catch (e) { dbgPip('enter throw msg=' + (e && e.message)); ok = false; }
    if (ok) { pipState.active = true; pipState.src = src; }
  }
  function enterPipWithSubs() {
    var src = getVideo();
    if (!src) return;
    if (pipState.active && !isPipActuallyActive()) { pipState.active = false; pipState.src = null; }
    if (isPipActuallyActive()) {
      // 토글 OFF
      try {
        if (document.pictureInPictureElement && document.exitPictureInPicture) document.exitPictureInPicture();
      } catch (e) {}
      try {
        var cur = pipState.src || src;
        if (cur && cur.webkitPresentationMode === 'picture-in-picture') cur.webkitSetPresentationMode('inline');
      } catch (e) {}
      pipState.active = false;
      pipState.src = null;
      return;
    }
    tryEnterPip();
  }
  // v2.6.0: 구 canvas 합성 PIP 삭제 — 백그라운드 탭에서 rAF가 멈춰 화면이 멈추는 구조적 한계로 네이티브만 사용
  // v2.6.0: 상태 판별은 상단 isPipActuallyActive로 통합
  // 클릭 후 1.5초 시점 미진입이면 1회 자동 재시도, 그래도 안 되면 버튼에 표시
  function pipButtonStatusResolve(retried) {
    var b = document.getElementById('yt-pip-subs-btn');
    if (!b) return;
    if (isPipActuallyActive()) {
      b.textContent = PIP_IDLE;
      try { b.style.background = 'rgba(47,124,246,0.85)'; } catch (eA) {}
      return;
    }
    try { b.style.background = 'rgba(0,0,0,0.55)'; } catch (eB) {}
    if (!retried) {
      tryEnterPip(); // 일시적 거부(화질 전환 중 등) 대응
      setTimeout(function () { pipButtonStatusResolve(true); }, 2500);
      return;
    }
    b.textContent = PIP_FAIL;
    pipState.active = false; // 다음 클릭이 OFF로 오판하지 않게 (v2.7.11)
    dbgPip('enter fail confirmed');
    setTimeout(function () {
      var b3 = document.getElementById('yt-pip-subs-btn');
      if (b3) b3.textContent = PIP_IDLE;
    }, 2500);
  }
  // v2.6.0: 진입/종료는 상단 enterPipWithSubs로 통합 (합성 프록시 제거)

  // PIP 버튼 (플레이어 우하단 — 유튜브 컨트롤이 숨겨지면 같이 숨김)
  // v2.7.12: 아래에 LOG 배지 추가 / v2.7.14: 클릭 시 로그 팝업 레이어 (보기 + 복사하기)
  function fallbackCopy(text, cb) {
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
      document.documentElement.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch (e1) {}
      if (ta.parentNode) ta.parentNode.removeChild(ta);
    } catch (e2) { ok = false; }
    cb(ok, false);
  }
  function copyLogs(cb) {
    var text = '';
    try { text = logBuf.join('\n'); } catch (e) {}
    if (!text) { cb(false, true); return; }
    function done(ok) { cb(ok, false); }
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallbackCopy(text, done); });
        return;
      }
    } catch (e3) {}
    fallbackCopy(text, done);
  }
  function closeLogPanel() {
    try {
      var p = document.getElementById('yt-log-panel');
      if (p) p.style.display = 'none';
    } catch (e) {}
  }
  function paintLogPanel() {
    try {
      var body = document.getElementById('yt-log-panel-body');
      var count = document.getElementById('yt-log-panel-count');
      if (count) { try { count.textContent = logBuf.length + '줄'; } catch (e0) {} }
      if (!body) return;
      while (body.firstChild) body.removeChild(body.firstChild);
      if (!logBuf.length) {
        var em = document.createElement('div');
        em.textContent = '(로그 없음)';
        em.style.cssText = 'opacity:0.5;';
        body.appendChild(em);
        return;
      }
      for (var i = 0; i < logBuf.length; i++) {
        var line = document.createElement('div');
        line.textContent = logBuf[i];
        var c = '#d7dae0';
        if (logBuf[i].indexOf('[YTPIP]') >= 0) c = '#7dd3fc';
        if (/fail|GIVEUP|실패/i.test(logBuf[i])) c = '#f87171';
        line.style.cssText = 'color:' + c + ';padding:1px 0;';
        body.appendChild(line);
      }
      body.scrollTop = body.scrollHeight;
    } catch (e) {}
  }
  function buildLogPanel() {
    try {
      if (document.getElementById('yt-log-panel')) return;
      var bd = document.createElement('div');
      bd.id = 'yt-log-panel';
      bd.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:100000;' +
        'background:rgba(0,0,0,0.62);display:none;align-items:center;justify-content:center;';
      var card = document.createElement('div');
      card.style.cssText = 'width:720px;max-width:92vw;max-height:82vh;display:flex;flex-direction:column;' +
        'background:#16181d;border:1px solid rgba(255,255,255,0.14);border-radius:14px;color:#e8eaed;' +
        'box-shadow:0 18px 60px rgba(0,0,0,0.6);overflow:hidden;';
      var hd = document.createElement('div');
      hd.style.cssText = 'display:flex;align-items:center;gap:8px;padding:12px 16px;' +
        'border-bottom:1px solid rgba(255,255,255,0.1);font-size:13px;font-weight:700;';
      var tt = document.createElement('span');
      tt.textContent = '스크립트 로그';
      var ct = document.createElement('span');
      ct.id = 'yt-log-panel-count';
      ct.style.cssText = 'font-size:11px;font-weight:400;opacity:0.55;';
      hd.appendChild(tt);
      hd.appendChild(ct);
      var by = document.createElement('div');
      by.id = 'yt-log-panel-body';
      by.style.cssText = 'flex:1;overflow-y:auto;margin:0;padding:12px 16px;background:#0c0e12;' +
        'font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.65;word-break:break-all;';
      var ft = document.createElement('div');
      ft.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;padding:12px 16px;' +
        'border-top:1px solid rgba(255,255,255,0.1);';
      var cp = document.createElement('button');
      cp.textContent = '복사하기';
      cp.style.cssText = 'background:#2f7cf6;border:0;color:#fff;border-radius:8px;' +
        'padding:7px 14px;font-size:12px;font-weight:700;cursor:pointer;';
      var cl = document.createElement('button');
      cl.textContent = '닫기';
      cl.style.cssText = 'background:transparent;border:1px solid rgba(255,255,255,0.25);color:#e8eaed;' +
        'border-radius:8px;padding:7px 14px;font-size:12px;font-weight:600;cursor:pointer;';
      cp.addEventListener('click', function (ev) {
        ev.stopPropagation();
        copyLogs(function (ok, empty) {
          cp.textContent = empty ? '없음' : (ok ? '복사됨' : '실패');
          setTimeout(function () { cp.textContent = '복사하기'; }, 1500);
        });
      });
      cl.addEventListener('click', function (ev2) { ev2.stopPropagation(); closeLogPanel(); });
      bd.addEventListener('click', function (ev3) { if (ev3.target === bd) closeLogPanel(); });
      ft.appendChild(cl);
      ft.appendChild(cp);
      card.appendChild(hd);
      card.appendChild(by);
      card.appendChild(ft);
      bd.appendChild(card);
      (document.body || document.documentElement).appendChild(bd);
    } catch (e) {}
  }
  function toggleLogPanel() {
    var p = document.getElementById('yt-log-panel');
    if (!p) { buildLogPanel(); p = document.getElementById('yt-log-panel'); }
    if (!p) return;
    if (p.style.display !== 'none' && p.style.display !== '') { closeLogPanel(); return; }
    paintLogPanel();
    p.style.display = 'flex';
  }
  function ensurePipButton() {
    var existing = document.getElementById('yt-pip-subs-btn');
    var existingLog = document.getElementById('yt-log-copy-btn');
    if (!SHOW_PIP_BUTTON) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      if (existingLog && existingLog.parentNode) existingLog.parentNode.removeChild(existingLog);
      return;
    }
    var hide = false;
    var isSh = false; // 쇼츠: 우측 컨트롤러에 가려지므로 배지를 좌측에 배치
    try {
      var pl0 = getPlayer();
      hide = !!(pl0 && pl0.classList && pl0.classList.contains('ytp-autohide'));
      isSh = location.pathname.indexOf('/shorts/') === 0;
    } catch (e0) {}
    if (existing) {
      try {
        existing.style.display = hide ? 'none' : '';
        existing.style.right = '12px';
        existing.style.left = '';
        if (isSh) { existing.style.top = '50%'; existing.style.bottom = ''; existing.style.transform = 'translateY(-50%)'; }
        else { existing.style.top = '12px'; existing.style.bottom = ''; existing.style.transform = ''; }
        // v2.7.26: PiP 활성 중 파란 하이라이트 동기화 (2초 폴링)
        try {
          if (isPipActuallyActive()) existing.style.background = 'rgba(47,124,246,0.85)';
          else if (existing.textContent !== PIP_FAIL) existing.style.background = 'rgba(0,0,0,0.55)';
        } catch (eA) {}
        // v2.7.27: 구버튼 크기 마이그레이션 (SPA 유지 시)
        try {
          existing.style.fontSize = '16px'; existing.style.padding = '4px 10px';
          existing.style.borderRadius = '8px'; existing.style.opacity = '0.5';
        } catch (eM1) {}
      } catch (e) {}
      if (existingLog) {
        try {
          existingLog.style.display = hide ? 'none' : '';
          existingLog.style.right = '12px';
          existingLog.style.left = '';
          if (isSh) { existingLog.style.top = '50%'; existingLog.style.bottom = ''; existingLog.style.transform = 'translateY(-50%)'; existingLog.style.marginTop = '34px'; }
          else { existingLog.style.top = '48px'; existingLog.style.bottom = ''; existingLog.style.transform = ''; existingLog.style.marginTop = ''; }
          try {
            existingLog.style.fontSize = '15px'; existingLog.style.padding = '3px 9px';
            existingLog.style.borderRadius = '8px'; existingLog.style.opacity = '0.5';
          } catch (eM2) {}
        } catch (eL) {}
        return;
      }
    }
    var player = getPlayer();
    if (!player) return;
    if (!existing) {
      var b = document.createElement('button');
      b.id = 'yt-pip-subs-btn';
      b.textContent = PIP_IDLE;
      b.title = 'PIP로 보기';
      b.style.cssText = 'position:absolute;' + (isSh ? 'right:12px;top:50%;transform:translateY(-50%);' : 'right:12px;top:12px;') + 'z-index:9999;' +
        'background:rgba(0,0,0,0.55);color:#fff;border:1px solid rgba(255,255,255,0.3);' +
        'border-radius:8px;padding:4px 10px;font-size:16px;line-height:1.4;font-weight:600;cursor:pointer;opacity:0.5;';
      b.onmouseover = function () { b.style.opacity = '1'; };
      b.onmouseout = function () { try { b.style.opacity = isPipActuallyActive() ? '1' : '0.5'; } catch (eM) { b.style.opacity = '0.5'; } };
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var was = isPipActuallyActive();
        dbgPip('click was=' + was);
        if (!was) b.textContent = PIP_BUSY;
        enterPipWithSubs();
        if (was) { b.textContent = PIP_IDLE; try { b.style.background = 'rgba(0,0,0,0.55)'; b.style.opacity = '0.5'; } catch (eW) {} return; } // 끄기 동작이면 상태 표시 생략
        setTimeout(function () { pipButtonStatusResolve(false); }, 1500);
      });
      try {
        player.style.position = 'relative';
        player.appendChild(b);
      } catch (e) {
        document.documentElement.appendChild(b);
      }
      existing = b;
    }
    if (!document.getElementById('yt-log-copy-btn')) {
      var lb2 = document.createElement('button');
      lb2.id = 'yt-log-copy-btn';
      lb2.textContent = LOG_ICON;
      lb2.title = '스크립트 로그 보기 (팝업)';
      lb2.style.cssText = 'position:absolute;' + (isSh ? 'right:12px;top:50%;transform:translateY(-50%);margin-top:34px;' : 'right:12px;top:48px;') + 'z-index:9999;' +
        'background:rgba(0,0,0,0.45);color:#fff;border:1px solid rgba(255,255,255,0.25);' +
        'border-radius:8px;padding:3px 9px;font-size:15px;line-height:1.4;font-weight:600;cursor:pointer;opacity:0.5;';
      if (hide) lb2.style.display = 'none';
      lb2.onmouseover = function () { lb2.style.opacity = '1'; };
      lb2.onmouseout = function () { lb2.style.opacity = '0.5'; };
      lb2.addEventListener('click', function (ev2) {
        ev2.stopPropagation();
        toggleLogPanel();
      });
      try {
        (existing && existing.parentNode ? existing.parentNode : player).appendChild(lb2);
      } catch (e2) {
        document.documentElement.appendChild(lb2);
      }
    }
  }

  // ---------- 5. 영화관 모드 자동 ----------
  function enforceTheater() {
    if (!AUTO_THEATER) return;
    try {
      if (location.pathname.indexOf('/shorts/') === 0) return;
      if (location.pathname.indexOf('/embed/') === 0) return;
      if (document.fullscreenElement) return; // 전체화면 중이면 건드리지 않음
      var flexy = document.querySelector('ytd-watch-flexy');
      if (!flexy) return;
      if (flexy.hasAttribute('theater')) return;
      var btn = document.querySelector('.ytp-size-button');
      if (btn) btn.click();
    } catch (e) {}
  }
  function ensureWideCookie() {
    try {
      if (document.cookie.indexOf('wide=1') < 0) {
        document.cookie = 'wide=1; path=/; max-age=31536000';
      }
    } catch (e) {}
  }

  // ---------- 실행 루프 ----------
  setInterval(enforceQuality, 1000);
  setInterval(enforceSubtitles, 2000);
  setInterval(ensurePipButton, 2000);
  setInterval(enforceTheater, 2000);
  setInterval(ensurePlayerEvents, 2000);

  window.addEventListener('loadstart', function (e) {
    if (e.target instanceof window.HTMLMediaElement) {
      setTimeout(enforceQuality, 300);
      setTimeout(enforceQuality, 1200);
      setTimeout(enforceSubtitles, 1500);
      setTimeout(enforceSubtitles, 3500);
    }
  }, true);
  window.addEventListener('emptied', function (e) {
    if (e.target instanceof window.HTMLMediaElement) noteVideoEdge('emptied');
  }, true);
  // v2.7.14: 로그 팝업 ESC로 닫기
  window.addEventListener('keydown', function (e) {
    try {
      if (e.key === 'Escape' || e.keyCode === 27) {
        var lp = document.getElementById('yt-log-panel');
        if (lp && lp.style.display !== 'none' && lp.style.display !== '') {
          e.stopPropagation();
          closeLogPanel();
        }
      }
    } catch (err) {}
  }, true);
  // v2.7.11: 시스템 X 버튼 등으로 PiP가 닫혀도 상태 동기화 (다음 클릭 OFF 오판 방지)
  window.addEventListener('enterpictureinpicture', function (e) {
    try {
      if (e.target instanceof window.HTMLMediaElement) {
        pipState.active = true; pipState.src = e.target; dbgPip('event enter');
      }
    } catch (err) {}
  }, true);
  window.addEventListener('leavepictureinpicture', function (e) {
    try { resetPipState('event-leave'); } catch (err) {}
  }, true);
  window.addEventListener('webkitpresentationmodechanged', function (e) {
    try {
      var t = e.target;
      if (t instanceof window.HTMLMediaElement) {
        if (t.webkitPresentationMode === 'picture-in-picture') {
          pipState.active = true; pipState.src = t; dbgPip('event webkit-enter');
        } else if (pipState.src === t || !pipSrcAlive()) {
          resetPipState('webkit-leave');
        }
      }
    } catch (err) {}
  }, true);
  window.addEventListener('loadedmetadata', function (e) {
    if (e.target instanceof window.HTMLMediaElement) {
      setTimeout(enforceSubtitles, 800);
      setTimeout(enforceSubtitles, 2500);
    }
  }, true);
  window.addEventListener('yt-navigate-finish', function () {
    lastVideoId = '';
    lastSubAction = '';
    offFailStreak = 0;
    wasAd = false;
    resetLangSmooth(); // v2.7.15
    resetPipState('navigate'); // v2.7.11
    setTimeout(enforceQuality, 600);
    setTimeout(enforceSubtitles, 1800);
    setTimeout(enforceSubtitles, 4000);
    setTimeout(ensurePipButton, 1000);
    setTimeout(enforceTheater, 800);
    setTimeout(enforceTheater, 2500);
  }, true);

  ensureWideCookie();
  dbgSub('script loaded (v2.7.27)');
  setTimeout(enforceQuality, 1000);
  setTimeout(enforceSubtitles, 2500);
  setTimeout(ensurePlayerEvents, 1500);
  setTimeout(enforceTheater, 1500);
  setTimeout(enforceTheater, 4000);
})();
