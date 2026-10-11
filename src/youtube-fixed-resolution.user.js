// ==UserScript==
// @name         YouTube 240p 고정 + 자동자막 + PIP자막
// @namespace    safari-userscript-youtube-quality
// @version      2.7.10
// @description  240p 고정, 한국어 아니면 한국어 자막 자동 ON / 한국어면 OFF, PIP 지원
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
    // 방법1: 오디오 트랙 API (더빙 무시하고 원본 위주 - 스크린샷의 Disable auto dubbing과 궁합)
    try {
      if (typeof player.getAudioTrack === 'function') {
        var t = player.getAudioTrack();
        if (t) {
          if (typeof t.getLanguageInfo === 'function') {
            var info = t.getLanguageInfo();
            if (info && info.id && info.id !== 'und') {
              return String(info.id).split('.')[0].split('_')[0].split('-')[0].toLowerCase();
            }
          }
          // 구형 구조: 객체 키 탐색 ('und' 등 미확정은 건너뛰고 방법2로 폴백)
          for (var k in t) {
            try {
              if (t[k] && t[k].id) {
                var idv = String(t[k].id).split('.')[0].toLowerCase();
                if (idv && idv !== 'und' && idv !== 'mul' && idv !== 'zxx') return idv;
              }
              if (t[k] && t[k].languageCode) {
                var lcv = String(t[k].languageCode).split('.')[0].toLowerCase();
                if (lcv && lcv !== 'und' && lcv !== 'mul' && lcv !== 'zxx') return lcv;
              }
            } catch (e) {}
          }
          if (t.languageCode) {
            var tlc = String(t.languageCode).toLowerCase();
            if (tlc !== 'und' && tlc !== 'mul' && tlc !== 'zxx') return tlc;
          }
          if (t.id) {
            var tid = String(t.id).split('.')[0].toLowerCase();
            if (tid !== 'und' && tid !== 'mul' && tid !== 'zxx') return tid;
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
          if (at && at.languageCode) return normLang(at.languageCode);
          if (at && at.id) return normLang(at.id);
          if (at && at.audioTrackId) return normLang(at.audioTrackId);
        }
        // (방법3 삭제 v2.7.0 — ASR 언어로 음성 추정하면 ko ASR만 있는 외국어 영상을 한국어로 오판)
      }
    } catch (e) {}
    return null;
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
              try {
                if (!isSubtitlesOn()) player.setOption(mod, 'track', { languageCode: target.languageCode });
              } catch (e2) {}
            }, 300);
          }
        }
      } catch (e) {}
      // 800ms 후에도 꺼져 있으면 버튼 클릭 강제
      setTimeout(function () {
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
      setTimeout(function () {
        dbgSub('off how=' + how2 + ' subsOn=' + isSubtitlesOn());
      }, 600);
      // 최후 수단: 500ms 후에도 켜져 있으면 c 키 (쇼츠 등 버튼 없는 UI)
      setTimeout(function () {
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
      var nAT = -1, ids = 'none';
      try {
        if (p && typeof p.getPlayerResponse === 'function') {
          var r = p.getPlayerResponse();
          var ctl = r && r.captions && r.captions.playerCaptionsTracklistRenderer;
          if (ctl && ctl.audioTracks) { nAT = ctl.audioTracks.length; try { ids = JSON.stringify(ctl.audioTracks).slice(0, 160); } catch (e2) {} }
        }
      } catch (e3) {}
      return 'hasAT=' + (hasAT ? 'Y' : 'N') + ' raw=' + raw + ' nAT=' + nAT + ' ids=' + ids;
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
      dbgSub('ad end — reset and reapply');
    }
    var vid = currentVideoId();
    var vsrc = '';
    try {
      var vv = getVideo();
      vsrc = vv ? (vv.currentSrc || vv.src || '') : '';
    } catch (e) {}
    // URL + 실제 영상 src 둘 다 감시 (쇼츠 스크롤은 URL이 늦게 바뀔 수 있음)
    if (vid !== lastVideoId || (vsrc && vsrc !== lastVideoSrc)) {
      lastVideoId = vid; lastSubAction = ''; subWindowStart = 0; lastDbgVid = ''; lastVideoSrc = vsrc; offFailStreak = 0;
    }
    // v2.7.9: OFF는 윈도우와 무관하게 "꺼진 거 확인할 때까지" 시도. ON만 윈도우(15초) 게이트.
    // 꺼진 게 한 번이라도 확인되면 streak 해소 → 이후 수동 ON은 존중. 실패만 누적되면 캡까지 재시도.
    var lang = getAudioLang();
    var on = isSubtitlesOn();
    var koCap = hasKoCapableTrack();
    if (lastDbgVid !== vid) {
      lastDbgVid = vid;
      dbgSub('vid=' + vid + ' lang=' + lang + ' koCapable=' + (koCap ? 'Y' : 'N') + ' subsOn=' + on + ' ' + audioDbg());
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

  // ---------- 3b. 교체 엣지 이벤트 (v2.7.9) ----------
  // 폴링(URL+src)은 백업으로 유지. 1차 신호: <video> emptied/loadedmetadata + 플레이어 onApiChange.
  var hookedPlayer = null;
  function noteVideoEdge(reason) {
    try {
      lastVideoId = ''; lastSubAction = ''; subWindowStart = 0; lastDbgVid = ''; lastVideoSrc = ''; offFailStreak = 0;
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

  function isPipActuallyActive() {
    try {
      if (document.pictureInPictureElement) return true;
      if (pipState.src && pipState.src.webkitPresentationMode === 'picture-in-picture') return true;
    } catch (e) {}
    return false;
  }
  function tryEnterPip() {
    var src = getVideo();
    if (!src) return;
    // 실패 잔재면 정리 (토글 OFF로 빠지지 않게)
    if (pipState.active && !isPipActuallyActive()) { pipState.active = false; pipState.src = null; }
    var ok = false;
    try {
      if (typeof src.requestPictureInPicture === 'function') {
        var r = src.requestPictureInPicture();
        if (r && typeof r.catch === 'function') r.catch(function () {});
        ok = true;
      } else if (typeof src.webkitSetPresentationMode === 'function') {
        if (typeof src.webkitSupportsPresentationMode !== 'function' ||
            src.webkitSupportsPresentationMode('picture-in-picture')) {
          src.webkitSetPresentationMode('picture-in-picture');
          ok = true;
        }
      }
    } catch (e) { ok = false; }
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
    if (isPipActuallyActive()) { b.textContent = 'PIP'; return; }
    if (!retried) {
      tryEnterPip(); // 일시적 거부(화질 전환 중 등) 대응
      setTimeout(function () { pipButtonStatusResolve(true); }, 2500);
      return;
    }
    b.textContent = 'PIP 실패';
    setTimeout(function () {
      var b3 = document.getElementById('yt-pip-subs-btn');
      if (b3) b3.textContent = 'PIP';
    }, 2500);
  }
  // v2.6.0: 진입/종료는 상단 enterPipWithSubs로 통합 (합성 프록시 제거)

  // PIP 버튼 (플레이어 우하단 — 유튜브 컨트롤이 숨겨지면 같이 숨김)
  function ensurePipButton() {
    var existing = document.getElementById('yt-pip-subs-btn');
    if (!SHOW_PIP_BUTTON) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (existing) {
      try {
        var pl = getPlayer();
        existing.style.display = (pl && pl.classList && pl.classList.contains('ytp-autohide')) ? 'none' : '';
      } catch (e) {}
      return;
    }
    var player = getPlayer();
    if (!player) return;
    var b = document.createElement('button');
    b.id = 'yt-pip-subs-btn';
    b.textContent = 'PIP';
    b.title = 'PIP로 보기';
    b.style.cssText = 'position:absolute;right:12px;top:12px;z-index:9999;' +
      'background:rgba(0,0,0,0.55);color:#fff;border:1px solid rgba(255,255,255,0.3);' +
      'border-radius:6px;padding:4px 8px;font-size:11px;font-weight:600;cursor:pointer;opacity:0.7;';
    b.onmouseover = function () { b.style.opacity = '1'; };
    b.onmouseout = function () { b.style.opacity = '0.7'; };
    b.addEventListener('click', function (ev) {
      ev.stopPropagation();
      var was = isPipActuallyActive();
      if (!was) b.textContent = 'PIP…';
      enterPipWithSubs();
      if (was) { b.textContent = 'PIP'; return; } // 끄기 동작이면 상태 표시 생략
      setTimeout(function () { pipButtonStatusResolve(false); }, 1500);
    });
    try {
      player.style.position = 'relative';
      player.appendChild(b);
    } catch (e) {
      document.documentElement.appendChild(b);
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
    setTimeout(enforceQuality, 600);
    setTimeout(enforceSubtitles, 1800);
    setTimeout(enforceSubtitles, 4000);
    setTimeout(ensurePipButton, 1000);
    setTimeout(enforceTheater, 800);
    setTimeout(enforceTheater, 2500);
  }, true);

  ensureWideCookie();
  dbgSub('script loaded (v2.7.10)');
  setTimeout(enforceQuality, 1000);
  setTimeout(enforceSubtitles, 2500);
  setTimeout(ensurePlayerEvents, 1500);
  setTimeout(enforceTheater, 1500);
  setTimeout(enforceTheater, 4000);
})();
