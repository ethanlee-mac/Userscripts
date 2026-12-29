// ==UserScript==
// @name         [Ethan Lee] YouTube Tweaks
// @namespace    safari-userscript-youtube-tweaks
// @version      2.8.34
// @description  240p 고정 + H.264 강제, 데이터 절약(미리보기 차단·썸네일 저해상도·자동재생 OFF), 한국어 자막 자동 ON/OFF + 자막 위치(드래그 저장), PIP·미니 플레이어·라이브 채팅 보기/가리기, 댓글·제목·설명 한국어화 + AI 요약, ⚙ 설정 패널, 상품·쇼핑 카드·Shorts 쇼핑 스티커 가리기, 스폰서·YouTube Premium 프로모션 카드 숨김·구간 건너뛰기, YouTube 광고 자동 건너뛰기, 임베드(youtube-nocookie 포함) 지원
// @author       Ethan Lee
// @match        *://*.youtube.com/*
// @match        *://youtube.com/*
// @match        *://*.youtube-nocookie.com/*
// @match        *://youtube-nocookie.com/*
// @match        *://*.youtu.be/*
// @match        *://youtu.be/*
// @run-at       document-start
// @grant        none
// @license      MIT
// ==/UserScript==

(function () {
  'use strict';

  // ===== 설정 (⚙ 패널 → localStorage: ytTweaks.cfg.v1) =====
  // v2.8.7: 파일 상단 상수를 직접 고치지 않고 플레이어 ⚙ 버튼에서 바꾼다.
  // 저장 위치는 youtube.com 오리진의 localStorage다 — 기기·브라우저별이며 동기화되지 않고,
  // 사이트 데이터를 지우면 기본값으로 돌아간다. @grant none 유지(권한 팝업 없음).
  var CFG_KEY = 'ytTweaks.cfg.v1';
  var CFG_DEFAULTS = {
    targetHeight: 240,   // 144/240/360/480/720/1080/1440/2160/4320
    prefSubLang: 'ko',   // 외국어 음성일 때 켤 자막
    autoSubtitles: true,
    // v2.8.9: 자막 위치 (0 = 유튜브 기본값)
    // v2.8.25: 가로는 플레이어 왼쪽 끝 기준 % — 0 = 유튜브 기본(가운데), 1~90 = 왼쪽에서 그만큼.
    // v2.8.25: ⚙에서 숫자 입력은 타이핑 즉시 적용. '지금 자막 위치로 고정'은 화면의 실제 자막 창을 %로 저장하고,
    // '자막 위치 초기화'는 0/0(유튜브 기본)으로 되돌린다.
    //          자막을 마우스로 끌어 놓으면 두 값을 자동 저장한다.
    captionBottom: 0,    // 플레이어 아래에서 위로 % — 클수록 위
    captionLeft: 0,      // 플레이어 왼쪽 끝에서 % — 0 = 기본(가운데)
    autoTheater: true,   // 영화관 모드 자동 적용
    showPipButton: true,
    blockVp9: true,      // VP9 차단 → H.264 폴백 (발열 감소, 4K 포기)
    blockAv1: true,      // AV1 차단 → H.264 폴백 (M1 Max AV1 하드웨어 디코더 없음)
    // v2.8.0 한국어 읽기 보조
    autoCommentKo: true, // 댓글·대댓글 자동 번역 (YouTube 번역 버튼 자동 클릭)
    autoMetaKo: true,    // 제목·설명 자동 번역 (YouTube에 요청형 번역이 없어 Edge MT 사용)
    autoSummary: true,   // 질문하기 → 동영상 요약 자동 실행
    showSumButton: true, // 요약(✦) 버튼 표시
    // v2.8.6: 댓글 보려 스크롤해 영상이 화면 밖으로 나가면 좌상단에 작게 고정
    autoMiniPlayer: true,
    miniW: 320,          // 미니 창 너비(px) — 높이는 16:9로 자동 계산
    miniLeft: 16,
    miniTop: 64,         // 유튜브 상단바(56px) 아래
    // v2.8.8: 데이터 절약 (dataSaver가 마스터, 아래 절약 항목은 master가 켜져야 동작)
    dataSaver: true,
    blockPreviews: true, // 호버 미리보기·인라인 재생 차단
    lowThumbs: true,     // i.ytimg.com 썸네일을 320x180으로
    noAutoplay: true,    // 다음 영상 자동재생 끄기
    hideRelated: false,  // 시청 페이지 오른쪽 관련 영상 숨김
    // v2.8.13: 라이브 채팅 보기/가리기 (플레이어 채팅 버튼과 같은 값을 쓴다)
    hideLiveChat: false,
    // v2.8.18: 플레이어 좌하단 상품·쇼핑 카드(제휴 카드) 가리기.
    // 사용자 요청 예외(AGENTS.local.md §6.1) — 광고 차단이 아니라 플레이어 위 정보 카드 숨김.
    hideProductCard: true,
    // v2.8.19: 스폰서 제거 3종 — 사용자 요청 예외(AGENTS.local.md §6.1).
    // v2.8.22: YouTube 광고 시스템도 같은 예외 범위에 포함한다(스킵·숨김만, 네트워크 차단 없음).
    hidePaidPromotion: true,  // 플레이어 '유료 광고 포함' 표시 숨김
    hideSponsoredCards: true, // 피드 스폰서 카드 숨김
    skipSponsor: true,        // 영상 속 스폰서 구간 건너뛰기 (SponsorBlock 공개 API)
    // v2.8.22: YouTube 광고 자동 건너뛰기·광고 슬롯 숨김.
    // v2.8.24: 광고 처리는 uBlock Origin에 맡기고 기본 OFF.
    // v2.8.31: uBlock Origin 없이 유저스크립트가 광고를 담당하므로 기본 ON으로 복원.
    // (기존 저장 설정은 cfgRev 마이그레이션으로 한 번만 ON 전환 — 패널에서 끌 수 있다.)
    blockYtAds: true,
    // v2.8.33: 광고 처리 세부 옵션. YouTube anti-adblock 차단 원인을 하나씩 끄며 가릴 수 있게 분리한다.
    // v2.8.34: 사용자 Safari 실기 확인 결과 합성 스킵 클릭·음소거+16배속이 YouTube "광고 차단 프로그램" 차단 화면을
    //          유발(마스터 ON + 두 옵션 OFF에서는 재생 정상, 슬롯 CSS 숨김은 무관) → 두 옵션은 기본 OFF.
    adSkipClick: false,  // 스킵 버튼 자동 클릭 (차단 유발 가능 — 필요할 때만 켬)
    adFastMute: false,   // 스킵 불가 광고 음소거 + 고배속 (차단 유발 가능 — 필요할 때만 켬)
    adHideSlots: true,   // 광고 슬롯·배너 CSS 숨김
    hideEndScreens: false, // 종료 화면·카드 숨김
    hideShorts: false,   // Shorts 선반·사이드바 항목 숨김
    slimFeed: false,     // 홈 믹스·재생목록 선반 숨김
    bgQuality: true,     // 백그라운드 탭에서 144p
    slowGuard: true,     // 버퍼링 반복 시 144p
    dataMeter: false,    // 추정 데이터 사용량 표시
    // v2.8.8: 시청 편의
    rememberRate: true,
    rateKeys: true,
    rememberVolume: true,
    abLoop: true,
    origAudio: false,    // 자동 더빙 대신 원본 오디오
    shortsToWatch: false, // /shorts/ → /watch 리다이렉트
    fitGuard: true       // 전체화면 영상 크기 자동 복구
  };
  var CFG_HEIGHTS = [144, 240, 360, 480, 720, 1080, 1440, 2160, 4320];
  var CFG_LIMITS = {
    miniW: { min: 200, max: 640 },
    miniLeft: { min: 0, max: 1000 },
    miniTop: { min: 0, max: 1000 },
    captionBottom: { min: 0, max: 90 },
    captionLeft: { min: 0, max: 90 }
  };
  // v2.8.31: 설정 마이그레이션 세대. 1 → 2에서 blockYtAds를 한 번만 기본 ON으로 전환한다.
  // v2.8.34: 2 → 3에서 자동 스킵 클릭·음소거+16배속을 한 번만 기본 OFF로 전환한다(anti-adblock 차단 유발 확인).
  var CFG_REV = 3;
  var CFG_REV_KEY = 'ytTweaks.cfgRev.v1';
  var cfg = cfgMerge(loadCfgRaw());
  cfgMigrate();
  // v2.8.8: 화질 강등 상태 — 백그라운드 탭(144p) · 버퍼링 반복(slowCap)
  var bgqActive = false;
  var slowCap = 0;

  function cfgMigrate() {
    try {
      var rev = Number(localStorage.getItem(CFG_REV_KEY) || 0);
      if (rev >= CFG_REV) return;
      if (loadCfgRaw()) {
        if (rev < 2) {
          cfg.blockYtAds = true;
          cfgLog('migrate rev ' + rev + ' -> 2 blockYtAds=true');
        }
        if (rev < 3) {
          cfg.adSkipClick = false;
          cfg.adFastMute = false;
          cfgLog('migrate rev ' + rev + ' -> 3 adSkipClick=false adFastMute=false');
        }
        saveCfg();
      }
      localStorage.setItem(CFG_REV_KEY, String(CFG_REV));
    } catch (e) {}
  }
  function cfgHas(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function cfgDefaults() {
    var o = {}, k;
    for (k in CFG_DEFAULTS) { if (cfgHas(CFG_DEFAULTS, k)) o[k] = CFG_DEFAULTS[k]; }
    return o;
  }
  function cfgClamp(n, d, min, max) {
    n = Number(n);
    if (!isFinite(n)) return d;
    if (n < min) n = min;
    if (n > max) n = max;
    return Math.round(n);
  }
  function cfgHeight(v) {
    v = Number(v);
    for (var i = 0; i < CFG_HEIGHTS.length; i++) { if (CFG_HEIGHTS[i] === v) return v; }
    return CFG_DEFAULTS.targetHeight;
  }
  function cfgMerge(saved) {
    var out = cfgDefaults(), k;
    if (!saved || typeof saved !== 'object') return out;
    for (k in CFG_DEFAULTS) {
      if (!cfgHas(CFG_DEFAULTS, k) || !cfgHas(saved, k)) continue;
      var dv = CFG_DEFAULTS[k], sv = saved[k];
      if (typeof dv === 'boolean') { if (typeof sv === 'boolean') out[k] = sv; }
      else if (k === 'targetHeight') { out[k] = cfgHeight(sv); }
      else if (typeof dv === 'number') { out[k] = cfgClamp(sv, dv, CFG_LIMITS[k].min, CFG_LIMITS[k].max); }
      else if (typeof sv === 'string' && sv.replace(/\s/g, '')) { out[k] = sv.replace(/\s/g, '').slice(0, 12); }
    }
    return out;
  }
  function loadCfgRaw() {
    try {
      var raw = localStorage.getItem(CFG_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function saveCfg() {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); }
    catch (e) { cfgLog('save fail ' + (e && e.message)); return false; }
    return true;
  }
  function cfgLog(msg) {
    try { bufLog('[YTCfg] ' + msg); } catch (e) {}
    try { console.info('[YTCfg] ' + msg); } catch (e2) {}
  }
  function miniHeight() { return Math.round(cfg.miniW * 9 / 16); }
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
  // v2.8.27: 타 사이트 임베드(youtube.com/embed, youtube-nocookie.com/embed) 공통 판정.
  function isEmbedPage() {
    try { return location.pathname.indexOf('/embed/') === 0; } catch (e) { return false; }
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
  cfgLog('loaded target=' + cfg.targetHeight + ' sub=' + cfg.prefSubLang);

  // ---------- 0. 코덱 강제 (v2.7.21: H.264 폴백으로 발열 감소) ----------
  // YouTube 우선순위 AV1 > VP9 > H.264. M1 Max는 AV1 하드웨어 디코더가 없고
  // VP9도 반쪽 가속이라 H.264가 제일 시원함. 지원 여부 질의를 속여 폴백 유도.
  // cfg.targetHeight=240이면 H.264 240p는 항상 있어 재생 실패 없음. @run-at
  // document-start라 플레이어보다 먼저 설치됨.
  function isBlockedCodec(type) {
    try {
      var s = String(type || '').toLowerCase();
      if (cfg.blockAv1 && (s.indexOf('av01') >= 0 || /(^|[^a-z0-9])av1([^a-z0-9]|$)/.test(s))) return 'av1';
      if (cfg.blockVp9 && (s.indexOf('vp09') >= 0 || s.indexOf('vp08') >= 0 ||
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
    try { bufLog('[YTCodec] block vp9=' + cfg.blockVp9 + ' av1=' + cfg.blockAv1); } catch (e) {}
  }
  installCodecBlock();

  // ---------- 1. 해상도 고정 ----------
  // v2.8.8: 백그라운드/버퍼링 강등을 반영한 실제 목표 화질
  function wantHeight() {
    var h = cfg.targetHeight;
    if (bgqActive && h > 144) h = 144;
    if (slowCap && slowCap < h) h = slowCap;
    return h;
  }
  function pickBestLevel(levels) {
    if (!levels || !levels.length) return null;
    var want = wantHeight();
    var filtered = [];
    for (var i = 0; i < levels.length; i++) {
      if (levels[i] !== 'auto' && LEVEL_HEIGHTS[levels[i]]) filtered.push(levels[i]);
    }
    if (!filtered.length) return null;
    for (var j = 0; j < filtered.length; j++) {
      if (LEVEL_HEIGHTS[filtered[j]] === want) return filtered[j];
    }
    var best = filtered[0], bestDiff = Math.abs(LEVEL_HEIGHTS[best] - want);
    for (var k = 1; k < filtered.length; k++) {
      var d = Math.abs(LEVEL_HEIGHTS[filtered[k]] - want);
      if (d < bestDiff) { best = filtered[k]; bestDiff = d; }
    }
    return best;
  }
  // v2.8.11: 재생 중 화질 강제는 유튜브가 미디어를 다시 붙이면서 재생 위치를 0초로
  // 되감는다(실측: 2.9초 → 0초, emptied→loadstart→playing). 화면으로는 "1초 재생 후
  // 다시 로딩되고 처음부터 재생"으로 보인다. 그래서 화질 지정은 재생 시작 전이나
  // 일시정지 중에만 하고, 재생 중에는 건드리지 않는다.
  var qTryAt = 0, qHoldLogAt = 0, qSetLogAt = 0;
  function dbgQual(msg) {
    try { console.info('[YTQual] ' + msg); } catch (e) {}
    bufLog('[YTQual] ' + msg);
  }
  function levelHeight(x) {
    if (!x) return 0;
    if (LEVEL_HEIGHTS[x]) return LEVEL_HEIGHTS[x];
    var m = /^(\d+)p$/.exec(String(x));
    return m ? Number(m[1]) : 0;
  }
  function playingNow() {
    try {
      var v = getVideo();
      if (!v || v.paused) return false;
      return v.currentTime > 0.4;
    } catch (e) { return false; }
  }
  function enforceQuality() {
    if (isAdPlaying()) return; // 광고 중 화질 전환은 광고를 다시 시작시킨다
    var player = getPlayer();
    if (!player || typeof player.getAvailableQualityLevels !== 'function') return;
    var levels = null;
    try { levels = player.getAvailableQualityLevels(); } catch (e) { return; }
    var best = pickBestLevel(levels);
    if (!best) return;
    var want = LEVEL_HEIGHTS[best] || 0;
    var cur = null;
    try { cur = player.getPlaybackQuality(); } catch (e) {}
    // '240p'처럼 픽셀 문자열로 와도 같은 화질로 인정 (매초 강제 호출 방지)
    if (cur === best || (want && levelHeight(cur) === want)) return;
    if (playingNow()) {
      var now0 = Date.now();
      if (now0 - qHoldLogAt > 10000) {
        qHoldLogAt = now0;
        dbgQual('hold playing cur=' + cur + ' want=' + want + 'p');
      }
      return;
    }
    var now = Date.now();
    if (now - qTryAt < 250) return;
    qTryAt = now;
    if (now - qSetLogAt > 2000) {
      qSetLogAt = now;
      var v0 = getVideo();
      dbgQual('set ' + want + 'p cur=' + cur + ' ct=' + (v0 ? Math.round(v0.currentTime * 10) / 10 : '?') + ' paused=' + (v0 ? v0.paused : '?'));
    }
    try { player.setPlaybackQualityRange(best, best); } catch (e2) {}
    try { player.setPlaybackQuality(best); } catch (e3) {}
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
  // v2.8.10: 오디오 트랙이 und(불명)일 때 ASR 자막 언어로 음성 언어를 추론한다.
  // YouTube ASR은 실제 음성에서 생성되므로 그 언어가 곧 음성 언어다.
  // (예: x_gSSQXiT7A — 오디오 id=und, ASR=en → 영어 음성으로 보고 ko 자동번역)
  // 자동 더빙처럼 ASR 언어가 여러 개면 추론하지 않는다(오판 방지).
  function asrTrackLang() {
    var p = getPlayer();
    var i, lc;
    try {
      if (p && typeof p.getAudioTrack === 'function') {
        var at = p.getAudioTrack();
        var ct = at && at.captionTracks;
        var seen = [];
        for (i = 0; ct && i < ct.length; i++) {
          if (String(ct[i].kind || '').toLowerCase() !== 'asr') continue;
          lc = normLang(ct[i].languageCode);
          if (lc && seen.indexOf(lc) < 0) seen.push(lc);
        }
        if (seen.length === 1) return seen[0];
      }
    } catch (e) {}
    try {
      if (p && typeof p.getPlayerResponse === 'function') {
        var r = p.getPlayerResponse();
        var ctl = r && r.captions && r.captions.playerCaptionsTracklistRenderer;
        var tracks = (ctl && ctl.captionTracks) || [];
        var seen2 = [];
        for (i = 0; i < tracks.length; i++) {
          if (String(tracks[i].kind || '').toLowerCase() !== 'asr') continue;
          lc = normLang(tracks[i].languageCode);
          if (lc && seen2.indexOf(lc) < 0) seen2.push(lc);
        }
        if (seen2.length === 1) return seen2[0];
      }
    } catch (e2) {}
    return '';
  }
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
        if (String(list[i].languageCode || '').toLowerCase().indexOf(cfg.prefSubLang) === 0) { target = list[i]; break; }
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
      if (target && String(target.languageCode || '').toLowerCase().indexOf(cfg.prefSubLang) !== 0 && !target.isTranslatable) {
        var rt20 = responseKoTarget();
        if (rt20 && String(rt20.languageCode || '').toLowerCase().indexOf(cfg.prefSubLang) === 0) { target = rt20; }
        else if (rt20 && rt20.isTranslatable) { target = rt20; }
        else if (!hasKoCapableTrack()) { dbgSub('skip reason=no-ko-target list-n=' + list.length); return; }
      }
      dbgSub('pick mod=' + mod + ' n=' + list.length + ' target=' + (target ? JSON.stringify({ lc: target.languageCode, kind: target.kind, vss: target.vssId || target.vss_id }) : 'null'));
      try {
        if (target) {
          // 번역 가능 + 한국어 트랙이 없으면 영어->한국어 자동번역
          if (String(target.languageCode || '').toLowerCase().indexOf(cfg.prefSubLang) !== 0 && target.isTranslatable) {
            try {
              player.setOption(mod, 'track', {
                languageCode: target.languageCode,
                translationLanguage: { languageCode: 'ko', languageName: '한국어' }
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
      // v2.8.22: 광고 종료 후 남아 있는 숨은 오버레이를 광고로 오인하지 않는다.
      // v2.8.26: display:none만 보던 getClientRects 대신 실제 표시 여부(투명도·가시성 포함) 확인.
      var ov = document.querySelector('.ytp-ad-player-overlay');
      if (ov && adBoxVisible(ov)) return true;
    } catch (e) {}
    return false;
  }

  // ===== v2.8.22: YouTube 광고 자동 건너뛰기 =====
  // @grant none + 페이지 컨텍스트라 네트워크 요청은 건드리지 않는다(Safari 콘텐츠 차단기 영역).
  // 재생 중인 광고를 감지해 ①스킵 버튼을 누르고 ②스킵 불가 광고는 음소거 + 고배속으로
  // 빨리 지나가게 한다. 광고가 끝나면 사용자가 쓰던 속도·음량을 그대로 복원한다.
  // v2.8.26: 중간광고에서 보이지 않거나 비활성인 스킵 버튼을 '눌렀다'고 착각해 고배속이
  // 멈추고 1배속으로 기다리던 문제를 고쳤다. 스킵 클릭과 고배속을 분리하고, 버튼은 실제로
  // 보이고 눌릴 수 있을 때만 클릭한다. 클릭이 실패하면 450ms 뒤 고배속으로 넘어간다.
  var adActive = false, adSavedRate = 1, adSavedMuted = false, adSavedVol = 1;
  var adSkipLogAt = 0, adFastLogged = false, adSkipPending = false;
  var adSkipNextAt = 0, adSkipGraceUntil = 0, adRecheckTimer = 0;
  var AD_FAST_RATE = 16, AD_SKIP_GRACE_MS = 450, AD_SKIP_RETRY_MS = 2000;

  // 광고 오버레이 자체가 실제로 화면에 보이는지(클릭 가능 여부와 별개).
  function adBoxVisible(el) {
    try {
      if (!el || el.nodeType !== 1) return false;
      if (el.hidden || el.getAttribute('aria-hidden') === 'true') return false;
      var cs = getComputedStyle(el);
      if (!cs || cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false;
      if (cs.opacity !== '' && Number(cs.opacity) <= 0.05) return false;
      var r = el.getBoundingClientRect();
      if (!r || r.width < 2 || r.height < 2) return false;
      if (r.bottom <= 0 || r.right <= 0) return false;
      return true;
    } catch (e) { return false; }
  }

  function adStyleVisible(el) {
    try {
      if (!el || el.nodeType !== 1) return false;
      if (el.hidden || el.disabled) return false;
      if (el.getAttribute('aria-hidden') === 'true' || el.getAttribute('aria-disabled') === 'true') return false;
      var cs = getComputedStyle(el);
      if (!cs || cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false;
      if (cs.pointerEvents === 'none') return false;
      if (cs.opacity !== '' && Number(cs.opacity) <= 0.05) return false;
      // v2.8.26: 컨테이너에 ytp-ad-skip-button-disabled가 붙은 '건너뛰기 N초' 상태는
      // 버튼 자체는 보여도 눌러도 스킵되지 않는다. 조상의 숨김·비활성도 같이 거른다.
      var p = el.parentElement, depth = 0;
      while (p && p !== document.body && depth < 8) {
        if (p.hidden || p.getAttribute('aria-hidden') === 'true') return false;
        var cls = typeof p.className === 'string' ? p.className : '';
        if (/skip[^ ]*disabled|disabled[^ ]*skip/i.test(cls)) return false;
        var pcs = getComputedStyle(p);
        if (!pcs) { p = p.parentElement; depth++; continue; }
        if (pcs.display === 'none' || pcs.visibility === 'hidden' || pcs.visibility === 'collapse') return false;
        if (pcs.opacity !== '' && Number(pcs.opacity) <= 0.05) return false;
        p = p.parentElement;
        depth++;
      }
      var selfCls = typeof el.className === 'string' ? el.className : '';
      if (/skip[^ ]*disabled|disabled[^ ]*skip/i.test(selfCls)) return false;
      return adBoxVisible(el);
    } catch (e) { return false; }
  }

  function adClickEl(b) {
    if (!adStyleVisible(b)) return false;
    if (!b.getClientRects || b.getClientRects().length === 0) return false;
    // v2.8.23: Safari에서 .click()만으로 무시되는 경우가 있어 포인터·마우스 이벤트를
    // 먼저 흘려보낸 뒤 클릭한다. v2.8.26: 숨김·비활성 버튼은 건너뛰고, 실제 버튼이 있으면
    // 컨테이너가 아니라 안쪽 버튼을 누른다. 이벤트 순서도 브라우저 기본 순서에 맞춘다.
    try {
      var r = b.getBoundingClientRect();
      var ev = {
        bubbles: true, cancelable: true, view: window, button: 0, detail: 1,
        clientX: r.left + r.width / 2, clientY: r.top + r.height / 2
      };
      if (typeof PointerEvent === 'function') {
        var pev = {
          bubbles: true, cancelable: true, view: window, button: 0,
          pointerId: 1, pointerType: 'mouse', isPrimary: true,
          clientX: ev.clientX, clientY: ev.clientY
        };
        b.dispatchEvent(new PointerEvent('pointerdown', pev));
        b.dispatchEvent(new MouseEvent('mousedown', ev));
        b.dispatchEvent(new PointerEvent('pointerup', pev));
        b.dispatchEvent(new MouseEvent('mouseup', ev));
      } else {
        b.dispatchEvent(new MouseEvent('mousedown', ev));
        b.dispatchEvent(new MouseEvent('mouseup', ev));
      }
    } catch (eEv) {}
    try { b.click(); } catch (eC) { return false; }
    return true;
  }

  function adClickVisible(sel, root) {
    try {
      var els = (root || document).querySelectorAll(sel);
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        var target = el;
        // v2.8.26: 컨테이너 셀렉터가 바깥 div를 잡아도 실제 클릭 핸들러가 있는
        // 안쪽 button·role=button을 우선 누른다.
        try {
          var inner = el.querySelector && el.querySelector('button, [role="button"], a');
          if (inner) target = inner;
        } catch (eIn) {}
        if (adClickEl(target)) return true;
        if (target !== el && adClickEl(el)) return true;
      }
    } catch (e) {}
    return false;
  }

  function adIsSkipLabel(s) {
    s = (s || '').replace(/\s+/g, ' ').trim();
    if (!s || s.length > 40) return false;
    if (/건너뛰기|스킵/.test(s)) return true;
    return /^(?:skip|skip\s+ad|skip\s+ads|skip\s+advert(?:isement)?)$/i.test(s);
  }

  function adClickSkipText(root) {
    try {
      var els = (root || document).querySelectorAll('button, [role="button"]');
      for (var i = 0; i < els.length; i++) {
        var b = els[i];
        if (!adStyleVisible(b)) continue;
        var txt = (b.innerText || b.textContent || '').replace(/\s+/g, ' ').trim();
        var aria = b.getAttribute('aria-label') || '';
        if (!adIsSkipLabel(txt) && !adIsSkipLabel(aria)) continue;
        if (adClickEl(b)) return true;
      }
    } catch (e) {}
    return false;
  }

  function adClickSkip() {
    var p = getPlayer();
    var root = p || document;
    // 2026-12 기준 신·구 UI 스킵 버튼. 컨테이너 안 button·id 기반 변형까지 포함한다.
    var sels = [
      '.ytp-skip-ad-button',
      '.ytp-ad-skip-button-modern',
      '.ytp-ad-skip-button',
      '.ytp-ad-skip-button-container button',
      '.ytp-ad-skip-button-slot button',
      '.ytp-skip-ad-button-container button',
      'button[class*="skip-ad"]',
      '[id^="skip-ad"] button',
      '[id^="skip-button"]',
      '.videoAdUiSkipButton'
    ];
    for (var i = 0; i < sels.length; i++) {
      if (adClickVisible(sels[i], root)) return true;
    }
    if (adClickSkipText(root)) return true;
    // 영상 위에 겹치는 배너 광고의 X 버튼. 숨김 상태면 adStyleVisible이 거른다.
    return adClickVisible('.ytp-ad-overlay-close-button', root);
  }

  function adRestore() {
    adSkipNextAt = 0;
    adSkipGraceUntil = 0;
    adSkipPending = false;
    if (adRecheckTimer) {
      try { clearTimeout(adRecheckTimer); } catch (eT) {}
      adRecheckTimer = 0;
    }
    if (!adActive) return;
    adActive = false;
    try {
      var v = getVideo();
      if (v) {
        v.playbackRate = adSavedRate;
        v.muted = adSavedMuted;
        try { v.volume = adSavedVol; } catch (eV) {}
      }
    } catch (e) {}
    adFastLogged = false;
    dbgSub('ad end — restore rate=' + adSavedRate + ' muted=' + (adSavedMuted ? 'Y' : 'N'));
  }

  function adScheduleRecheck(delay) {
    if (adRecheckTimer) return;
    adRecheckTimer = setTimeout(function () {
      adRecheckTimer = 0;
      adTick();
    }, Math.max(20, delay || 20));
  }

  function adRestoreMuteFast(v) {
    if (!adActive) return;
    adActive = false;
    try {
      if (v) {
        v.playbackRate = adSavedRate;
        v.muted = adSavedMuted;
        try { v.volume = adSavedVol; } catch (eV) {}
      }
    } catch (e) {}
    adFastLogged = false;
  }

  function adTick() {
    // v2.8.33: 광고 처리를 세부 옵션으로 분리했다. 마스터가 꺼져 있거나 하위 옵션이 모두 꺼져 있으면 아무것도 하지 않는다.
    if (!cfg.blockYtAds || (!cfg.adSkipClick && !cfg.adFastMute)) { adRestore(); return; }
    if (!isAdPlaying()) { adRestore(); return; }
    var v = getVideo();
    if (!v) return;
    var clickOn = !!cfg.adSkipClick;
    var fastOn = !!cfg.adFastMute;
    if (fastOn && !adActive) {
      adActive = true;
      adSavedRate = v.playbackRate || 1;
      adSavedMuted = !!v.muted;
      adSavedVol = typeof v.volume === 'number' ? v.volume : 1;
      adSkipNextAt = 0;
      adSkipGraceUntil = 0;
      adSkipPending = false;
      dbgSub('ad start — click=' + (clickOn ? 'Y' : 'N') + ' fast=Y');
    } else if (!fastOn && adActive) {
      // 고배속·음소거 옵션을 광고 도중 껐으면 바로 원래 속도·음량으로 돌린다.
      adRestoreMuteFast(v);
      dbgSub('ad fast off — restored');
    }
    var now = Date.now();
    // 1) 스킵 버튼이 실제로 보이고 눌릴 때만 클릭한다. 클릭이 먹히면 본편으로 바로 넘어가므로
    //    이 짧은 유예(450ms) 동안은 배속을 건드리지 않는다. 유예 뒤에도 광고가 계속되면
    //    클릭 실패로 보고 고배속으로 전환한다. 버튼 재시도는 2초 간격.
    if (clickOn && now >= adSkipNextAt) {
      if (adClickSkip()) {
        adSkipNextAt = now + AD_SKIP_RETRY_MS;
        adSkipGraceUntil = now + AD_SKIP_GRACE_MS;
        adSkipPending = true;
        if (now - adSkipLogAt > 1000) { adSkipLogAt = now; dbgSub('ad skip click'); }
        adScheduleRecheck(AD_SKIP_GRACE_MS + 30);
        return;
      }
    }
    if (clickOn && now < adSkipGraceUntil) {
      adScheduleRecheck(adSkipGraceUntil - now + 30);
      return;
    }
    if (!fastOn) return;
    // 2) 스킵 버튼이 없거나 클릭이 실패해도 고배속·음소거는 계속 유지한다.
    //    유튜브가 광고 중 rate를 되돌리므로 매 틱 다시 적용한다.
    if (adSkipPending) {
      adSkipPending = false;
      if (!adFastLogged) dbgSub('ad skip no effect — fast fallback');
    }
    try {
      if (!v.muted) v.muted = true;
      if (v.playbackRate < AD_FAST_RATE - 0.5) {
        v.playbackRate = AD_FAST_RATE;
        if (!adFastLogged) { adFastLogged = true; dbgSub('ad fast x' + AD_FAST_RATE); }
      }
    } catch (e2) {}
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
    if (!cfg.autoSubtitles) return;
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
      // v2.8.10: 오디오 트랙이 und여도 ASR 자막이 하나면 그 언어가 음성 언어다.
      // (x_gSSQXiT7A: 오디오 id=und · ASR=en → 영어 음성으로 보고 ko 자동번역)
      var asrLc = asrTrackLang();
      if (asrLc && normLang(asrLc) !== 'ko') {
        dbgSub('lang-infer asr=' + asrLc);
        lang = asrLc; // 아래 외국어 경로(koCap 검사 → ON)로 진행
      } else {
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
      turnSubtitles(true, cfg.prefSubLang);
      lastSubAction = 'on-ko';
      dbgSub('action=ON reason=foreign+ko');
    } else if (!on) {
      turnSubtitles(true, cfg.prefSubLang);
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
        p.addEventListener('onStateChange', function (ev) {
          // v2.8.11: 재생 시작 전(cued/unstarted) 상태에서 화질을 지정한다.
          var st = (ev && typeof ev === 'object' && 'data' in ev) ? ev.data : ev;
          if (st === -1 || st === 5) { try { enforceQuality(); } catch (e5) {} }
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
    closeSettingsPanel(); // 두 레이어가 겹치지 않게
    paintLogPanel();
    p.style.display = 'flex';
  }

  // ---------- 4b. ⚙ 설정 패널 (v2.8.7) ----------
  var SETTINGS_BTN_ID = 'yt-settings-btn';
  var SETTINGS_PANEL_ID = 'yt-settings-panel';
  var SETTINGS_CSS_ID = 'yt-settings-css';
  var SETTINGS_STATUS_ID = 'yt-settings-status';
  var settingsResetArmed = 0;

  function cfgSnapshot() {
    var o = {}, k;
    for (k in cfg) { if (cfgHas(cfg, k)) o[k] = cfg[k]; }
    return o;
  }
  function settingsCss() {
    try {
      if (document.getElementById(SETTINGS_CSS_ID)) return;
      var st = document.createElement('style');
      st.id = SETTINGS_CSS_ID;
      st.textContent =
        '#' + SETTINGS_PANEL_ID + '{position:fixed;top:0;left:0;right:0;bottom:0;z-index:2147483010;' +
          'background:rgba(0,0,0,0.62);display:none;align-items:center;justify-content:center;' +
          'font-family:Roboto,Arial,-apple-system,BlinkMacSystemFont,sans-serif;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-card{width:760px;max-width:94vw;max-height:86vh;display:flex;' +
          'flex-direction:column;background:#16181d;border:1px solid rgba(255,255,255,0.14);border-radius:14px;' +
          'color:#e8eaed;box-shadow:0 18px 60px rgba(0,0,0,0.6);overflow:hidden;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-hd{display:flex;align-items:center;gap:10px;padding:14px 18px;' +
          'border-bottom:1px solid rgba(255,255,255,0.1);flex:0 0 auto;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-title{flex:1;font-size:15px;font-weight:700;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-ver{font-size:11px;font-weight:400;opacity:0.5;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-x{width:32px;height:32px;padding:0;background:transparent;border:0;' +
          'color:#aaa;border-radius:50%;font-size:20px;line-height:32px;cursor:pointer;font-family:inherit;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-x:hover{background:rgba(128,128,128,0.18);}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-body{flex:1 1 auto;min-height:0;overflow-y:auto;padding:8px 18px 18px;' +
          'overscroll-behavior:contain;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-sec{margin-top:16px;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-sec:first-child{margin-top:8px;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-sec-t{font-size:11px;font-weight:700;letter-spacing:0.8px;' +
          'text-transform:uppercase;color:#7aa7ff;margin-bottom:4px;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-row{display:flex;align-items:center;gap:14px;padding:9px 0;' +
          'border-bottom:1px solid rgba(255,255,255,0.06);}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-row:last-child{border-bottom:0;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-lab{flex:1;min-width:0;font-size:13px;line-height:1.35;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-hint{display:block;font-size:11px;font-weight:400;opacity:0.5;' +
          'margin-top:2px;line-height:1.4;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-ctl{flex:0 0 auto;display:flex;align-items:center;gap:8px;}' +
        '#' + SETTINGS_PANEL_ID + ' input[type=checkbox]{width:18px;height:18px;margin:0;' +
          'accent-color:#2f7cf6;cursor:pointer;}' +
        '#' + SETTINGS_PANEL_ID + ' select,#' + SETTINGS_PANEL_ID + ' input[type=number]{' +
          'background:#0c0e12;border:1px solid rgba(255,255,255,0.22);border-radius:8px;color:#e8eaed;' +
          'padding:6px 8px;font-size:12px;font-family:inherit;min-width:96px;}' +
        '#' + SETTINGS_PANEL_ID + ' input[type=number]{width:84px;min-width:0;}' +
        '#' + SETTINGS_PANEL_ID + ' select:focus,#' + SETTINGS_PANEL_ID + ' input:focus{' +
          'outline:2px solid #2f7cf6;outline-offset:1px;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-note{font-size:11px;line-height:1.55;opacity:0.55;padding:2px 0 0;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-io{margin-top:10px;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-io-text{width:100%;box-sizing:border-box;height:120px;resize:vertical;' +
          'background:#0c0e12;border:1px solid rgba(255,255,255,0.22);border-radius:8px;color:#e8eaed;' +
          'padding:8px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;line-height:1.5;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-io-text:focus{outline:2px solid #2f7cf6;outline-offset:1px;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-io-ft{display:flex;gap:8px;justify-content:flex-end;margin-top:6px;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-ft{display:flex;align-items:center;gap:8px;padding:12px 18px;' +
          'border-top:1px solid rgba(255,255,255,0.1);flex:0 0 auto;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-status{flex:1;min-height:14px;font-size:11px;color:#8ab4f8;opacity:0.9;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-btn{background:transparent;border:1px solid rgba(255,255,255,0.25);' +
          'color:#e8eaed;border-radius:8px;padding:7px 12px;font-size:12px;font-weight:600;cursor:pointer;' +
          'font-family:inherit;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-btn:hover{background:rgba(255,255,255,0.08);}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-btn-primary{background:#2f7cf6;border-color:#2f7cf6;color:#fff;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-btn-primary:hover{background:#3d88fa;}' +
        '#' + SETTINGS_PANEL_ID + ' .ytcfg-btn-danger{color:#f87171;border-color:rgba(248,113,113,0.4);}' +
        // v2.8.27: 임베드 iframe은 작은 경우가 많아 패널을 조밀하게 줄이고 본문 스크롤을 유지한다.
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-card{width:560px;max-width:96vw;max-height:94vh;border-radius:10px;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-hd{padding:8px 12px;gap:6px;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-title{font-size:13px;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-x{width:28px;height:28px;line-height:28px;font-size:17px;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-body{padding:4px 12px 10px;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-sec{margin-top:10px;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-sec:first-child{margin-top:4px;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-row{padding:6px 0;gap:8px;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-lab{font-size:12px;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-hint{font-size:10px;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-ft{padding:6px 12px;gap:5px;flex-wrap:wrap;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-status{flex:1 1 70px;font-size:10px;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-btn{padding:5px 8px;font-size:11px;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-io-text{height:84px;}' +
        '#' + SETTINGS_PANEL_ID + '.ytcfg-embed .ytcfg-embed-note{margin-bottom:4px;}';
      (document.head || document.documentElement).appendChild(st);
    } catch (e) {}
  }
  function settingsStatus(msg, isErr) {
    var s = document.getElementById(SETTINGS_STATUS_ID);
    if (!s) return;
    try {
      s.textContent = msg || '';
      s.style.color = isErr ? '#f87171' : '#8ab4f8';
    } catch (e) {}
    if (msg) {
      setTimeout(function () {
        try { if (s.textContent === msg) s.textContent = ''; } catch (e2) {}
      }, 2600);
    }
  }
  function cfgRow(labelText, hintText) {
    var row = document.createElement('div');
    row.className = 'ytcfg-row';
    var lab = document.createElement('div');
    lab.className = 'ytcfg-lab';
    lab.appendChild(document.createTextNode(labelText));
    if (hintText) {
      var h = document.createElement('span');
      h.className = 'ytcfg-hint';
      h.textContent = hintText;
      lab.appendChild(h);
    }
    var ctl = document.createElement('div');
    ctl.className = 'ytcfg-ctl';
    row.appendChild(lab);
    row.appendChild(ctl);
    return { row: row, ctl: ctl };
  }
  function cfgSection(title) {
    var sec = document.createElement('div');
    sec.className = 'ytcfg-sec';
    var t = document.createElement('div');
    t.className = 'ytcfg-sec-t';
    t.textContent = title;
    sec.appendChild(t);
    return sec;
  }
  function cfgCommit(key, prev) {
    var ok = saveCfg();
    applyCfg(prev || cfgSnapshot());
    cfgLog('set ' + key + '=' + String(cfg[key]) + (ok ? '' : ' (save fail)'));
    settingsStatus(ok ? '저장됨' : '저장 실패 — 이번 세션에만 적용', !ok);
  }
  function cfgCheck(sec, key, label, hint) {
    var r = cfgRow(label, hint);
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!cfg[key];
    cb.setAttribute('data-cfg-key', key);
    cb.addEventListener('change', function () {
      var prev = cfgSnapshot();
      cfg[key] = !!cb.checked;
      cfgCommit(key, prev);
    });
    r.ctl.appendChild(cb);
    sec.appendChild(r.row);
    return cb;
  }
  function cfgSelect(sec, key, label, hint, options, mapVal) {
    var r = cfgRow(label, hint);
    var sel = document.createElement('select');
    var found = false, i;
    for (i = 0; i < options.length; i++) {
      var o = document.createElement('option');
      o.value = String(options[i].value);
      o.textContent = options[i].label;
      sel.appendChild(o);
      if (o.value === String(cfg[key])) found = true;
    }
    if (!found) {
      var extra = document.createElement('option');
      extra.value = String(cfg[key]);
      extra.textContent = String(cfg[key]);
      sel.appendChild(extra);
    }
    sel.value = String(cfg[key]);
    sel.setAttribute('data-cfg-key', key);
    sel.addEventListener('change', function () {
      var prev = cfgSnapshot();
      cfg[key] = mapVal ? mapVal(sel.value) : sel.value;
      cfgCommit(key, prev);
    });
    r.ctl.appendChild(sel);
    sec.appendChild(r.row);
    return sel;
  }
  function cfgNumber(sec, key, label, hint, min, max, step) {
    var r = cfgRow(label, hint);
    var inp = document.createElement('input');
    inp.type = 'number';
    inp.min = String(min);
    inp.max = String(max);
    inp.step = String(step || 1);
    inp.value = String(cfg[key]);
    inp.setAttribute('data-cfg-key', key);
    // v2.8.25: 'change'(포커스 아웃)만 기다리면 입력이 안 먹는 것처럼 보여서
    // 타이핑 중에도 바로 적용한다. 표시값은 change에서 클램프해 맞춘다.
    inp.addEventListener('input', function () {
      var raw = String(inp.value).replace(/\s+/g, '');
      if (raw === '' || raw === '-') return;
      var n = cfgClamp(raw, CFG_DEFAULTS[key], min, max);
      if (n === cfg[key]) return;
      var prev = cfgSnapshot();
      cfg[key] = n;
      cfgCommit(key, prev);
    });
    inp.addEventListener('change', function () {
      var raw = String(inp.value).replace(/\s+/g, '');
      if (raw === '') { inp.value = String(cfg[key]); return; }
      var prev = cfgSnapshot();
      cfg[key] = cfgClamp(raw, CFG_DEFAULTS[key], min, max);
      inp.value = String(cfg[key]);
      cfgCommit(key, prev);
    });
    r.ctl.appendChild(inp);
    sec.appendChild(r.row);
    return inp;
  }
  // DB(드래그·현재 위치 고정)에서 같이 쓰는 버튼 행. data-cfg-key가 없어 설정 동기화 대상은 아니다.
  function cfgButtons(sec, label, hint, defs) {
    var r = cfgRow(label, hint);
    for (var i = 0; i < defs.length; i++) {
      (function (d) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ytcfg-btn' + (d.primary ? ' ytcfg-btn-primary' : '');
        b.textContent = d.label;
        b.addEventListener('click', function () { try { d.run(); } catch (eB) {} });
        r.ctl.appendChild(b);
      })(defs[i]);
    }
    sec.appendChild(r.row);
    return r.row;
  }
  function settingsRefresh() {
    var p = document.getElementById(SETTINGS_PANEL_ID);
    if (!p) return;
    try {
      var els = p.querySelectorAll('[data-cfg-key]');
      for (var i = 0; i < els.length; i++) {
        var el = els[i], k = el.getAttribute('data-cfg-key');
        if (!k || !cfgHas(cfg, k)) continue;
        if (el.type === 'checkbox') { el.checked = !!cfg[k]; continue; }
        // 가져오기로 목록에 없는 자막 언어가 들어와도 select가 빈 값으로 보이지 않게 옵션을 추가한다.
        if (el.tagName === 'SELECT') {
          var found = false;
          for (var j = 0; j < el.options.length; j++) {
            if (el.options[j].value === String(cfg[k])) { found = true; break; }
          }
          if (!found) {
            var opt = document.createElement('option');
            opt.value = String(cfg[k]);
            opt.textContent = String(cfg[k]);
            el.appendChild(opt);
          }
        }
        el.value = String(cfg[k]);
      }
    } catch (e) {}
  }
  function settingsIoArea(show) {
    var io = document.getElementById('ytcfg-io');
    var ta = document.getElementById('ytcfg-io-text');
    if (io) io.style.display = show ? 'block' : 'none';
    if (show && ta) {
      try { ta.focus(); } catch (e) {}
    }
  }
  function settingsExport() {
    var txt = JSON.stringify(cfg, null, 2);
    var ta = document.getElementById('ytcfg-io-text');
    // 클립보드가 막힌 브라우저에서도 수동 복사할 수 있게 텍스트 영역에도 같이 보여준다.
    if (ta) {
      ta.value = txt;
      settingsIoArea(true);
      try { ta.focus(); ta.select(); } catch (e0) {}
    }
    function done(ok) {
      settingsStatus(ok ? '클립보드에 복사됨 (아래에도 표시)' : '복사 실패 — 아래 텍스트를 직접 복사하세요', !ok);
    }
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { fallbackCopy(txt, done); });
        return;
      }
    } catch (e) {}
    fallbackCopy(txt, done);
  }
  // prompt()는 일부 브라우저·임베드 환경에서 막히므로 패널 안 텍스트 영역을 쓴다.
  function settingsImport() {
    var io = document.getElementById('ytcfg-io');
    var ta = document.getElementById('ytcfg-io-text');
    if (!io || !ta) return;
    var opening = !(io.style.display !== 'none' && io.style.display !== '');
    if (opening) {
      ta.value = '';
      ta.placeholder = '설정 JSON을 붙여넣고 [적용]을 누르세요.';
      settingsIoArea(true);
    } else {
      settingsIoArea(false);
    }
  }
  function settingsApplyImport() {
    var ta = document.getElementById('ytcfg-io-text');
    if (!ta) return;
    var s = String(ta.value || '').replace(/^\s+|\s+$/g, '');
    if (!s) { settingsStatus('적용할 JSON이 없습니다', true); return; }
    var obj = null;
    try { obj = JSON.parse(s); } catch (e) {
      settingsStatus('가져오기 실패: JSON 형식 오류', true);
      return;
    }
    if (!obj || typeof obj !== 'object' || Object.prototype.toString.call(obj) === '[object Array]') {
      settingsStatus('가져오기 실패: 설정 객체가 아닙니다', true);
      return;
    }
    var prev = cfgSnapshot();
    cfg = cfgMerge(obj);
    saveCfg();
    settingsRefresh();
    applyCfg(prev);
    cfgLog('import');
    settingsStatus('가져왔습니다');
    settingsIoArea(false);
  }
  // 초기화는 실수 방지를 위해 3초 안에 한 번 더 눌러야 실행한다(confirm() 차단 환경 대응).
  function settingsReset() {
    var rs = document.getElementById('ytcfg-reset-btn');
    var now = Date.now();
    if (!settingsResetArmed || now - settingsResetArmed > 3000) {
      settingsResetArmed = now;
      if (rs) {
        rs.textContent = '한 번 더 누르면 초기화';
        rs.style.color = '#fca5a5';
      }
      settingsStatus('초기화하려면 3초 안에 한 번 더 누르세요', true);
      setTimeout(function () {
        if (!settingsResetArmed || Date.now() - settingsResetArmed < 3000) return;
        settingsResetArmed = 0;
        if (rs) { rs.textContent = '초기화'; rs.style.color = ''; }
      }, 3100);
      return;
    }
    settingsResetArmed = 0;
    if (rs) { rs.textContent = '초기화'; rs.style.color = ''; }
    var prev = cfgSnapshot();
    cfg = cfgDefaults();
    saveCfg();
    settingsRefresh();
    applyCfg(prev);
    cfgLog('reset');
    settingsStatus('기본값으로 되돌렸습니다');
  }
  // 설정 변경을 즉시 반영한다. 일부 항목(코덱)은 다음 영상 로드부터 적용된다.
  function applyCfg(prev) {
    prev = prev || {};
    try {
      if (prev.targetHeight !== cfg.targetHeight) { try { enforceQuality(); } catch (eQ) {} }
      if (prev.showPipButton !== cfg.showPipButton) { try { ensurePipButton(); } catch (eP) {} }
      if (prev.showSumButton !== cfg.showSumButton || prev.autoSummary !== cfg.autoSummary) {
        if (!cfg.showSumButton || !cfg.autoSummary) {
          try { sumStopTimers(); sumCardClose(); sum.phase = 'idle'; } catch (eS) {}
        }
        if (prev.showSumButton !== cfg.showSumButton) {
          // 버튼을 끄면 열려 있던 고정 레이어도 함께 숨긴다. 다시 켜면 원래 패널을 복원한다.
          try {
            var pp = sumPanelOpen();
            if (pp) {
              if (!cfg.showSumButton) pp.classList.add('ytko-hidden');
              else pp.classList.remove('ytko-hidden');
            }
          } catch (eP0) {}
        }
        if (!cfg.showSumButton) {
          try {
            var g = document.getElementById(SUM_GRIP_ID);
            if (g) g.style.display = 'none';
          } catch (eG) {}
        }
        try { ensureSumButton(); } catch (eB) {}
        if (cfg.showSumButton && cfg.autoSummary) {
          setTimeout(function () { try { sumStart(); } catch (eS2) {} }, 800);
        }
      }
      if (prev.autoMiniPlayer !== cfg.autoMiniPlayer) {
        if (!cfg.autoMiniPlayer) { try { miniExit('setting'); } catch (eM) {} }
        else { try { miniSync(); } catch (eM2) {} }
      }
      if (prev.miniW !== cfg.miniW || prev.miniLeft !== cfg.miniLeft || prev.miniTop !== cfg.miniTop) {
        try {
          var st = document.getElementById(MINI_CSS_ID);
          if (st && st.parentNode) st.parentNode.removeChild(st);
          miniCss();
        } catch (eC) {}
        if (mini.on) {
          try { miniExit('setting-size'); } catch (eM3) {}
          setTimeout(function () { try { miniSync(); } catch (eM4) {} }, 80);
        }
      }
      if (prev.autoCommentKo !== cfg.autoCommentKo) {
        if (!cfg.autoCommentKo) { try { cmtStop(); } catch (eK) {} }
        else { try { cmtEnsure(); } catch (eK2) {} }
      }
      if (prev.autoMetaKo !== cfg.autoMetaKo) {
        if (!cfg.autoMetaKo) { try { metaRestore(); } catch (eR) {} }
        else {
          try { meta.off = false; meta.att = {}; meta.tries = 0; meta.last = 0; metaApply(); } catch (eR2) {}
        }
      }
      // v2.8.8: 데이터 절약·시청 편의 — 변경 즉시 CSS/동작 재적용
      if (!cfg.dataSaver || !cfg.bgQuality) {
        if (bgqActive) { bgqActive = false; try { enforceQuality(); } catch (eBG) {} }
      }
      if (!cfg.dataSaver || !cfg.slowGuard) slowCap = 0;
      try { dsCss(); dsScan(); dsMeterSync(); } catch (eDS) {}
      // 사이드바·채팅 숨김으로 플레이어 상자가 넓어진 경우 영상 레이어를 따라가게 한다.
      try { setTimeout(fitPlayerBox, 350); } catch (eF) {}
      // 채팅 패널 자리를 유튜브 레이아웃에서도 반납받는다(극장·고정 패널).
      try { setTimeout(chatNativeSync, 400); setTimeout(chatNativeSync, 1400); } catch (eCN) {}
      if (prev.origAudio !== cfg.origAudio && cfg.origAudio) {
        setTimeout(function () { try { forceOriginalAudio(true); } catch (eOA) {} }, 400);
      }
      if (prev.shortsToWatch !== cfg.shortsToWatch && cfg.shortsToWatch) {
        setTimeout(function () { try { dsShortsRedirect(); } catch (eSR) {} }, 100);
      }
      // autoSubtitles/autoTheater는 다음 판정부터 적용된다. 현재 상태를 강제로 바꾸지 않는다.
      try { chatPaintButton(); } catch (eCP) {}
      try { ovLayout(); } catch (eO) {}
    } catch (e) {
      cfgLog('apply fail ' + (e && e.message));
    }
  }
  function buildSettingsPanel() {
    try {
      if (document.getElementById(SETTINGS_PANEL_ID)) return;
      settingsCss();
      var embed = isEmbedPage();
      var bd = document.createElement('div');
      bd.id = SETTINGS_PANEL_ID;
      if (embed) bd.className = 'ytcfg-embed';
      var card = document.createElement('div');
      card.className = 'ytcfg-card';
      var hd = document.createElement('div');
      hd.className = 'ytcfg-hd';
      var tt = document.createElement('div');
      tt.className = 'ytcfg-title';
      tt.textContent = embed ? 'YouTube Tweaks 설정 (임베드)' : 'YouTube Tweaks 설정';
      var ver = document.createElement('span');
      ver.className = 'ytcfg-ver';
      ver.textContent = 'v2.8.34';
      var cl = document.createElement('button');
      cl.type = 'button';
      cl.className = 'ytcfg-x';
      cl.textContent = '✕';
      cl.title = '닫기';
      cl.setAttribute('aria-label', '닫기');
      cl.addEventListener('click', function (ev) { ev.stopPropagation(); closeSettingsPanel(); });
      hd.appendChild(tt);
      hd.appendChild(ver);
      hd.appendChild(cl);

      var body = document.createElement('div');
      body.className = 'ytcfg-body';

      if (embed) {
        var en = document.createElement('div');
        en.className = 'ytcfg-note ytcfg-embed-note';
        en.textContent = '임베드 전용 간단 설정입니다. 화질·자막·광고·PIP만 표시합니다.';
        body.appendChild(en);
      }

      if (!embed) {
        var s0 = cfgSection('데이터 절약');
        cfgCheck(s0, 'dataSaver', '데이터 절약 모드', '아래 절약 항목을 한 번에 켜고 끕니다. YouTube 광고 처리는 아래 YouTube 광고 섹션에서 따로 설정합니다.');
        cfgCheck(s0, 'blockPreviews', '호버 미리보기 차단', '썸네일 위에 마우스를 올려도 미리보기 영상을 받지 않습니다.');
        cfgCheck(s0, 'lowThumbs', '썸네일 저해상도', 'i.ytimg.com 썸네일을 320×180으로 낮춥니다.');
        cfgCheck(s0, 'noAutoplay', '다음 영상 자동재생 끄기', '영상이 끝나도 다음 영상을 자동으로 틀지 않습니다.');
        cfgCheck(s0, 'hideRelated', '관련 영상 숨김', '시청 페이지 오른쪽 추천을 숨깁니다.');
        cfgCheck(s0, 'hideEndScreens', '종료 화면·카드 숨김', '영상 끝의 추천 카드·종료 화면·새 UI 추천 그리드를 숨깁니다.');
        cfgCheck(s0, 'hideShorts', 'Shorts 선반 숨김', '홈·구독의 Shorts 선반과 사이드바 항목을 숨깁니다.');
        cfgCheck(s0, 'slimFeed', '홈 추천 선반 축소', '믹스·재생목록 선반을 숨깁니다(브라우저 :has 지원 필요).');
        cfgCheck(s0, 'bgQuality', '백그라운드 화질 낮추기', '다른 탭에 있는 동안 144p로 낮춥니다. PiP 재생은 제외. 재생 중에는 화질을 바꾸지 않습니다.');
        cfgCheck(s0, 'slowGuard', '버퍼링 시 화질 자동 낮추기', '끊김이 반복되면 144p로 낮춥니다(일시정지·다음 영상부터 적용).');
        cfgCheck(s0, 'dataMeter', '데이터 사용량 표시', '화질·재생시간으로 추정한 MB를 플레이어에 표시합니다.');
        body.appendChild(s0);
      }

      var s1 = cfgSection('재생');
      cfgSelect(s1, 'targetHeight', '고정 화질', '없으면 가장 가까운 화질을 선택합니다.', [
        { value: 144, label: '144p' }, { value: 240, label: '240p' }, { value: 360, label: '360p' },
        { value: 480, label: '480p' }, { value: 720, label: '720p' }, { value: 1080, label: '1080p' },
        { value: 1440, label: '1440p' }, { value: 2160, label: '2160p (4K)' }, { value: 4320, label: '4320p (8K)' }
      ], function (v) { return cfgHeight(v); });
      cfgCheck(s1, 'blockVp9', 'VP9 차단', '다음 영상부터 H.264로 폴백합니다. 1440p/4K는 포기.');
      cfgCheck(s1, 'blockAv1', 'AV1 차단', '다음 영상부터 H.264로 폴백합니다. (M1 Max AV1 디코더 없음)');
      body.appendChild(s1);

      var s2 = cfgSection('자막');
      cfgCheck(s2, 'autoSubtitles', '자동 자막', '외국어 음성 + 한국어 트랙이면 켜고, 한국어 음성이면 끕니다.');
      cfgSelect(s2, 'prefSubLang', '선호 자막 언어', '외국어 음성일 때 우선 선택할 자막 언어.', [
        { value: 'ko', label: '한국어 (ko)' }, { value: 'en', label: 'English (en)' },
        { value: 'ja', label: '日本語 (ja)' }, { value: 'zh-Hans', label: '中文 간체 (zh-Hans)' },
        { value: 'zh-Hant', label: '中文 번체 (zh-Hant)' }, { value: 'es', label: 'Español (es)' },
        { value: 'fr', label: 'Français (fr)' }, { value: 'de', label: 'Deutsch (de)' }
      ]);
      // v2.8.9: 드래그는 새로고침하면 사라지므로 값을 직접 저장한다.
      // Safari 네이티브 전체화면은 자막을 OS가 그려서 이 CSS가 적용되지 않는다.
      cfgNumber(s2, 'captionBottom', '자막 세로 위치 (%)', '플레이어 아래에서 위로. 0 = 유튜브 기본, 클수록 위. 자막을 끌어도 저장됩니다.', 0, 90, 1);
      cfgNumber(s2, 'captionLeft', '자막 가로 위치 (%)', '플레이어 왼쪽 끝에서 %. 0 = 유튜브 기본(가운데), 1 = 왼쪽 끝. 자막을 끌어도 저장됩니다.', 0, 90, 1);
      // v2.8.25: 숫자 입력이 어렵거나 유튜브 자체 드래그로 옮겼을 때를 위한 한 번짜리 버튼.
      cfgButtons(s2, '자막 위치', '자막을 원하는 곳에 둔 뒤 "지금 위치로 고정"을 누르면 그 자리 그대로 저장됩니다.', [
        { label: '지금 자막 위치로 고정', primary: true, run: function () {
          var pct = capCurrentPct();
          if (!pct) {
            settingsStatus('자막이 화면에 없습니다 — 자막을 켠 채로 다시 눌러 주세요', true);
            return;
          }
          var prev = cfgSnapshot();
          cfg.captionLeft = pct.left;
          cfg.captionBottom = pct.bottom;
          var ok = saveCfg();
          cfgLog('caption pin left=' + pct.left + '% bottom=' + pct.bottom + '%');
          applyCfg(prev);
          try { settingsRefresh(); } catch (e0) {}
          settingsStatus(ok ? '지금 위치로 고정됨 (가로 ' + pct.left + '%, 세로 ' + pct.bottom + '%)' : '저장 실패 — 이번 세션에만 적용', !ok);
        } },
        { label: '자막 위치 초기화', run: function () {
          var prev = cfgSnapshot();
          cfg.captionLeft = 0;
          cfg.captionBottom = 0;
          var ok = saveCfg();
          cfgLog('caption reset');
          applyCfg(prev);
          try { settingsRefresh(); } catch (e0) {}
          settingsStatus(ok ? '자막 위치를 유튜브 기본으로 되돌렸습니다' : '저장 실패 — 이번 세션에만 적용', !ok);
        } }
      ]);
      body.appendChild(s2);

      if (!embed) {
        var s3 = cfgSection('한국어 읽기 보조');
        cfgCheck(s3, 'autoCommentKo', '댓글 자동 번역', 'YouTube 번역 버튼을 자동으로 누릅니다.');
        cfgCheck(s3, 'autoMetaKo', '제목·설명 자동 번역', 'Edge MT로 번역하며, 설명 아래에서 원문 복원이 가능합니다.');
        cfgCheck(s3, 'autoSummary', 'AI 요약 자동 실행', '영상 진입 시 질문하기 → 요약을 자동 실행합니다.');
        cfgCheck(s3, 'showSumButton', '✦ 요약 버튼 표시', '끄면 플레이어의 요약 버튼과 고정 레이어를 숨깁니다.');
        body.appendChild(s3);
      }

      var s4 = cfgSection('플레이어 UI');
      cfgCheck(s4, 'showPipButton', 'PIP 버튼', '플레이어 우상단 ⧉ 버튼을 표시합니다. (로그 ⓘ·설정 ⚙는 유지)');
      if (!embed) {
        cfgCheck(s4, 'autoTheater', '영화관 모드 자동', '시청 페이지 진입 시 영화관 모드를 적용합니다.');
        cfgCheck(s4, 'autoMiniPlayer', '미니 플레이어', '댓글을 보려 스크롤하면 좌상단에 작게 고정합니다.');
        cfgCheck(s4, 'hideLiveChat', '라이브 채팅 가리기', '채팅 패널을 숨깁니다. 플레이어의 채팅 버튼으로 바로 보기/가리기 할 수 있습니다.');
        cfgCheck(s4, 'hideProductCard', '상품·쇼핑 카드 가리기', '플레이어 좌하단·Shorts 영상 위에 뜨는 제휴 상품 오버레이·쇼핑 스티커(제품 보기·보기·쇼핑하기)를 숨깁니다. 영상에 없으면 아무 영향이 없습니다.');
      }
      body.appendChild(s4);

      if (!embed) {
        var s4b = cfgSection('스폰서');
        cfgCheck(s4b, 'hidePaidPromotion', '유료 광고 포함 표시 숨김', "플레이어에 뜨는 '유료 광고 포함' 배지를 숨깁니다. 표시가 없는 영상은 영향이 없습니다.");
        cfgCheck(s4b, 'hideSponsoredCards', '피드 스폰서·프로모션 카드 가리기', '홈·검색·관련 영상의 스폰서 카드와 YouTube Premium 가입 유도 카드·배너·왼쪽 프롬프트를 숨깁니다.');
        cfgCheck(s4b, 'skipSponsor', '영상 속 스폰서 구간 건너뛰기', 'SponsorBlock 공개 데이터를 영상마다 1회 조회해 스폰서 구간을 자동으로 건너뜁니다.');
        body.appendChild(s4b);
      }

      var s4c = cfgSection('YouTube 광고');
      cfgCheck(s4c, 'blockYtAds', '광고 처리 사용 (마스터)', '끄면 아래 세부 옵션과 관계없이 YouTube 광고를 전혀 건드리지 않습니다. 자동 스킵 클릭과 음소거+16배속은 YouTube "광고 차단 프로그램" 차단 화면을 유발할 수 있어 기본 OFF입니다. 필요할 때만 켜고, 차단 화면이 뜨면 끄세요.');
      cfgCheck(s4c, 'adSkipClick', '스킵 버튼 자동 클릭', '재생 중 광고의 스킵 버튼(배너 X 포함)을 자동으로 누릅니다. 합성 클릭이 YouTube 차단 화면을 유발할 수 있어 기본 OFF입니다.');
      cfgCheck(s4c, 'adFastMute', '스킵 불가 광고 음소거 + 16배속', '스킵 버튼이 없거나 눌리지 않을 때 음소거하고 16배속으로 빨리 지나갑니다. 16배속 시청이 YouTube 차단 화면을 유발할 수 있어 기본 OFF입니다. 광고가 끝나면 원래 속도·음량으로 복원합니다.');
      cfgCheck(s4c, 'adHideSlots', '광고 슬롯·배너 CSS 숨김', '배너·피드 광고·우측 컴패니언 광고 등 광고 슬롯을 display:none으로 숨깁니다(재생 중인 광고 영상 자체는 숨기지 않음).');
      body.appendChild(s4c);

      if (!embed) {
        var s5 = cfgSection('미니 플레이어');
        cfgNumber(s5, 'miniW', '너비 (px)', '높이는 16:9로 자동 계산됩니다.', 200, 640, 20);
        cfgNumber(s5, 'miniLeft', '왼쪽 여백 (px)', '화면 왼쪽에서의 거리입니다.', 0, 1000, 8);
        cfgNumber(s5, 'miniTop', '위 여백 (px)', '유튜브 상단바(56px) 아래를 권장합니다.', 0, 1000, 8);
        body.appendChild(s5);

        var s7 = cfgSection('시청 편의');
        cfgCheck(s7, 'rememberRate', '재생 속도 기억', '영상이 바뀌어도 마지막 재생 속도를 유지합니다.');
        cfgCheck(s7, 'rateKeys', '속도 단축키', 'Alt+[ / Alt+] 로 0.1씩 조절합니다.');
        cfgCheck(s7, 'rememberVolume', '볼륨 기억', '영상이 바뀌어도 볼륨·음소거 상태를 유지합니다.');
        cfgCheck(s7, 'abLoop', 'A-B 구간 반복', 'Alt+A(시작) · Alt+B(끝) · Alt+X(해제).');
        cfgCheck(s7, 'origAudio', '원본 오디오 강제', '자동 더빙 대신 원본 음성 트랙을 선택합니다.');
        cfgCheck(s7, 'shortsToWatch', 'Shorts를 일반 플레이어로', '/shorts/ 링크를 /watch 로 바꿉니다.');
        cfgCheck(s7, 'fitGuard', '전체화면 크기 자동 복구', '전체화면에서 영상이 작아지면 크기를 다시 맞춥니다.');
        body.appendChild(s7);
      }

      var s6 = cfgSection('저장');
      var note = document.createElement('div');
      note.className = 'ytcfg-note';
      if (embed) {
        note.textContent = '임베드 설정은 이 iframe 오리진의 localStorage에 저장됩니다. youtube.com 본사이트·youtube-nocookie.com과 별도일 수 있고, 브라우저가 서드파티 저장소를 막으면 이번 세션에만 적용됩니다. 내보내기·가져오기로 옮길 수 있습니다.';
      } else {
        note.textContent = '설정은 이 브라우저의 youtube.com localStorage에만 저장됩니다. 기기 간 동기화는 없으며, 사이트 데이터를 지우면 기본값으로 돌아갑니다.';
      }
      s6.appendChild(note);
      var io = document.createElement('div');
      io.id = 'ytcfg-io';
      io.className = 'ytcfg-io';
      io.style.display = 'none';
      var ta = document.createElement('textarea');
      ta.id = 'ytcfg-io-text';
      ta.className = 'ytcfg-io-text';
      ta.placeholder = '설정 JSON을 붙여넣고 [적용]을 누르세요.';
      var ioFt = document.createElement('div');
      ioFt.className = 'ytcfg-io-ft';
      var applyIo = document.createElement('button');
      applyIo.type = 'button';
      applyIo.className = 'ytcfg-btn ytcfg-btn-primary';
      applyIo.textContent = '적용';
      applyIo.addEventListener('click', function (ev) { ev.stopPropagation(); settingsApplyImport(); });
      var closeIo = document.createElement('button');
      closeIo.type = 'button';
      closeIo.className = 'ytcfg-btn';
      closeIo.textContent = '닫기';
      closeIo.addEventListener('click', function (ev) { ev.stopPropagation(); settingsIoArea(false); });
      ioFt.appendChild(applyIo);
      ioFt.appendChild(closeIo);
      io.appendChild(ta);
      io.appendChild(ioFt);
      s6.appendChild(io);
      body.appendChild(s6);

      var ft = document.createElement('div');
      ft.className = 'ytcfg-ft';
      var status = document.createElement('span');
      status.id = SETTINGS_STATUS_ID;
      status.className = 'ytcfg-status';
      var rs = document.createElement('button');
      rs.id = 'ytcfg-reset-btn';
      rs.type = 'button';
      rs.className = 'ytcfg-btn ytcfg-btn-danger';
      rs.textContent = '초기화';
      rs.addEventListener('click', function (ev) { ev.stopPropagation(); settingsReset(); });
      var ex = document.createElement('button');
      ex.type = 'button';
      ex.className = 'ytcfg-btn';
      ex.textContent = '내보내기';
      ex.addEventListener('click', function (ev) { ev.stopPropagation(); settingsExport(); });
      var im = document.createElement('button');
      im.type = 'button';
      im.className = 'ytcfg-btn';
      im.textContent = '가져오기';
      im.addEventListener('click', function (ev) { ev.stopPropagation(); settingsImport(); });
      var cl2 = document.createElement('button');
      cl2.type = 'button';
      cl2.className = 'ytcfg-btn ytcfg-btn-primary';
      cl2.textContent = '닫기';
      cl2.addEventListener('click', function (ev) { ev.stopPropagation(); closeSettingsPanel(); });
      ft.appendChild(status);
      ft.appendChild(rs);
      ft.appendChild(ex);
      ft.appendChild(im);
      ft.appendChild(cl2);

      card.appendChild(hd);
      card.appendChild(body);
      card.appendChild(ft);
      bd.appendChild(card);
      bd.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (ev.target === bd) closeSettingsPanel();
      });
      bd.addEventListener('mousedown', function (ev) { ev.stopPropagation(); });
      bd.addEventListener('mouseup', function (ev) { ev.stopPropagation(); });
      (document.body || document.documentElement).appendChild(bd);
      cfgLog('panel built');
    } catch (e) {
      cfgLog('panel build fail ' + (e && e.message));
    }
  }
  function openSettingsPanel() {
    buildSettingsPanel();
    var p = document.getElementById(SETTINGS_PANEL_ID);
    if (!p) return;
    closeLogPanel();
    settingsRefresh();
    p.style.display = 'flex';
    settingsStatus('');
    cfgLog('panel open');
  }
  function closeSettingsPanel() {
    try {
      var p = document.getElementById(SETTINGS_PANEL_ID);
      if (p) p.style.display = 'none';
    } catch (e) {}
  }
  function toggleSettingsPanel() {
    var p = document.getElementById(SETTINGS_PANEL_ID);
    if (p && p.style.display !== 'none' && p.style.display !== '') { closeSettingsPanel(); return; }
    openSettingsPanel();
  }
  // ---------- 4c. 플레이어 오버레이 버튼 공통 정렬 (v2.8.12) ----------
  // PIP·로그·채팅·요약·설정 버튼은 글리프 폭이 달라 상자 크기가 제각각이었다.
  // 같은 크기 상자 + 같은 표면 + 6px 간격으로 통일하고, 꺼진 버튼은 건너뛰어 빈칸 없이 쌓는다.
  var CHAT_BTN_ID = 'yt-chat-btn';
  var OV_BTN_ORDER = ['yt-pip-subs-btn', 'yt-log-copy-btn', CHAT_BTN_ID, 'yt-sum-btn', SETTINGS_BTN_ID];
  var OV_BTN_SIZE = 32;
  var OV_BTN_GAP = 6;
  var OV_BTN_RIGHT = 12;
  var OV_BTN_TOP = 12;
  var OV_BTN_STEP = OV_BTN_SIZE + OV_BTN_GAP;
  var OV_BTN_CSS = 'position:absolute;right:' + OV_BTN_RIGHT + 'px;z-index:9999;' +
    'display:flex;align-items:center;justify-content:center;box-sizing:border-box;' +
    'width:' + OV_BTN_SIZE + 'px;height:' + OV_BTN_SIZE + 'px;padding:0;margin:0;' +
    'background:rgba(0,0,0,0.55);color:#fff;border:1px solid rgba(255,255,255,0.28);' +
    'border-radius:9px;font-family:Roboto,Arial,-apple-system,BlinkMacSystemFont,sans-serif;' +
    'font-size:16px;line-height:1;font-weight:600;cursor:pointer;opacity:0.5;' +
    'transition:opacity 120ms ease,background-color 120ms ease;';
  function ovTopFor(index) {
    return (OV_BTN_TOP + index * OV_BTN_STEP) + 'px';
  }
  function ovLayout() {
    var isSh = location.pathname.indexOf('/shorts/') === 0;
    var list = [], el, i;
    for (i = 0; i < OV_BTN_ORDER.length; i++) {
      el = document.getElementById(OV_BTN_ORDER[i]);
      if (!el || el.style.display === 'none') continue;
      list.push(el);
    }
    for (i = 0; i < list.length; i++) {
      el = list[i];
      el.style.right = OV_BTN_RIGHT + 'px';
      el.style.left = '';
      if (isSh) {
        el.style.top = '50%';
        el.style.transform = 'translateY(-50%)';
        el.style.marginTop = ((i - (list.length - 1) / 2) * OV_BTN_STEP) + 'px';
      } else {
        el.style.top = ovTopFor(i);
        el.style.transform = '';
        el.style.marginTop = '';
      }
    }
  }

  function ensureSettingsButton() {
    var b = document.getElementById(SETTINGS_BTN_ID);
    // v2.8.27: 임베드에서도 ⚙ 최소 설정 패널을 연다.
    // v2.8.33: Shorts에서도 ⚙ 설정 버튼을 표시한다(차단 화면에서 설정에 못 들어가는 문제 대응 포함).
    var player = getPlayer();
    if (!player) return;
    var hide = false;
    try { hide = !!(player.classList && player.classList.contains('ytp-autohide')); } catch (e0) {}
    if (!b) {
      b = document.createElement('button');
      b.id = SETTINGS_BTN_ID;
      b.type = 'button';
      b.textContent = '⚙';
      b.title = '스크립트 설정';
      b.style.cssText = OV_BTN_CSS + 'top:' + ovTopFor(4) + ';';
      b.onmouseover = function () { b.style.opacity = '1'; };
      b.onmouseout = function () { b.style.opacity = '0.5'; };
      b.addEventListener('click', function (ev) { ev.stopPropagation(); toggleSettingsPanel(); });
      try {
        player.style.position = 'relative';
        player.appendChild(b);
      } catch (e1) {
        document.documentElement.appendChild(b);
      }
    } else {
      // SPA 이동(임베드·Shorts↔시청)으로 플레이어가 바뀌면 새 플레이어로 버튼을 옮긴다.
      try {
        if (b.parentNode !== player) {
          player.style.position = 'relative';
          player.appendChild(b);
        }
      } catch (e4) {}
    }
    try {
      b.style.display = hide ? 'none' : '';
    } catch (e2) {}
    try { ovLayout(); } catch (e3) {}
  }

  // ---------- 4d. 라이브 채팅 보기/가리기 (v2.8.13) ----------
  // 채팅 패널이 실제로 있는 페이지에서만 버튼을 만든다. 값은 설정 패널과 공유한다.
  // v2.8.15: 극장·고정 패널 레이아웃에서는 CSS로만 숨기면 패널 자리(검은 여백)가 남는다.
  // 유튜브 자체 '채팅 숨기기'를 같이 눌러 그 자리를 플레이어가 되찾게 한다.
  var chatNativeOwned = false;
  function chatIcon() {
    try {
      var NS = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('width', '17');
      svg.setAttribute('height', '17');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('aria-hidden', 'true');
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', 'M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z');
      svg.appendChild(p);
      return svg;
    } catch (e) { return null; }
  }
  function chatPageOk() {
    var p = location.pathname;
    if (p.indexOf('/shorts/') === 0 || p.indexOf('/embed/') === 0) return false;
    return p === '/watch' || p.indexOf('/live/') === 0;
  }
  function chatFrameExists() {
    try {
      return !!document.querySelector('ytd-watch-flexy #chat, ytd-watch-flexy #chat-container, ytd-watch-flexy ytd-live-chat-frame');
    } catch (e) { return false; }
  }
  // v2.8.15: 유튜브 네이티브 '채팅 숨기기/표시'와 상태를 맞춘다.
  // `ytd-live-chat-frame`의 collapsed 속성이 실제 상태이고, #show-hide-button 버튼이 토글이다.
  function chatNativeSync() {
    try {
      if (!chatPageOk() || !chatFrameExists()) return;
      if (!cfg.hideLiveChat && !chatNativeOwned) return;
      var f = document.querySelector('ytd-watch-flexy ytd-live-chat-frame#chat') || document.getElementById('chat');
      if (!f) return;
      var btn = f.querySelector('#show-hide-button button');
      if (!btn) return;
      var collapsed = false;
      try { collapsed = f.hasAttribute('collapsed'); } catch (e0) {}
      if (cfg.hideLiveChat) {
        if (collapsed) return;
        btn.click();
        chatNativeOwned = true;
        cfgLog('chat native collapse');
      } else if (chatNativeOwned && collapsed) {
        btn.click();
        chatNativeOwned = false;
        cfgLog('chat native expand');
      }
    } catch (e) {}
  }
  function chatPaintButton(b) {
    b = b || document.getElementById(CHAT_BTN_ID);
    if (!b) return;
    var hidden = !!cfg.hideLiveChat;
    var hover = false;
    try { hover = !!(b.matches && b.matches(':hover')); } catch (eH) {}
    try {
      b.style.background = hidden ? 'rgba(47,124,246,0.85)' : 'rgba(0,0,0,0.55)';
      // 2초 틱이 호버 중인 버튼을 흐리게 만들지 않도록 현재 호버 상태를 존중한다.
      b.style.opacity = (hidden || hover) ? '1' : '0.5';
      b.title = hidden ? '라이브 채팅 보기' : '라이브 채팅 가리기';
      b.setAttribute('aria-label', b.title);
      b.setAttribute('aria-pressed', hidden ? 'true' : 'false');
    } catch (e) {}
  }
  function chatToggle() {
    var prev = cfgSnapshot();
    cfg.hideLiveChat = !cfg.hideLiveChat;
    var ok = saveCfg();
    try { applyCfg(prev); } catch (e) {}
    try { settingsRefresh(); } catch (e2) {}
    chatPaintButton();
    cfgLog('set hideLiveChat=' + String(cfg.hideLiveChat) + (ok ? '' : ' (save fail)'));
  }
  function ensureChatButton() {
    var b = document.getElementById(CHAT_BTN_ID);
    if (!chatPageOk() || !chatFrameExists()) {
      if (b && b.parentNode) b.parentNode.removeChild(b);
      return;
    }
    chatNativeSync();
    var player = getPlayer();
    if (!player) return;
    var hide = false;
    try { hide = !!(player.classList && player.classList.contains('ytp-autohide')); } catch (e0) {}
    if (!b) {
      b = document.createElement('button');
      b.id = CHAT_BTN_ID;
      b.type = 'button';
      b.style.cssText = OV_BTN_CSS + 'top:' + ovTopFor(2) + ';';
      b.onmouseover = function () { b.style.opacity = '1'; };
      b.onmouseout = function () { chatPaintButton(b); };
      b.addEventListener('click', function (ev) { ev.stopPropagation(); chatToggle(); });
      var ic = chatIcon();
      if (ic) b.appendChild(ic);
      try {
        player.style.position = 'relative';
        player.appendChild(b);
      } catch (e1) {
        document.documentElement.appendChild(b);
      }
    }
    try { b.style.display = hide ? 'none' : ''; } catch (e2) {}
    chatPaintButton(b);
  }
  function ensurePipButton() {
    var existing = document.getElementById('yt-pip-subs-btn');
    var existingLog = document.getElementById('yt-log-copy-btn');
    // v2.8.7: PIP 버튼 표시와 로그 버튼은 분리한다. PIP를 꺼도 로그·설정 진입은 유지.
    if (!cfg.showPipButton && existing && existing.parentNode) {
      existing.parentNode.removeChild(existing);
      existing = null;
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
        // v2.7.26: PiP 활성 중 파란 하이라이트 동기화 (2초 폴링)
        try {
          if (isPipActuallyActive()) existing.style.background = 'rgba(47,124,246,0.85)';
          else if (existing.textContent !== PIP_FAIL) existing.style.background = 'rgba(0,0,0,0.55)';
        } catch (eA) {}
      } catch (e) {}
    }
    // v2.8.7: PIP 버튼과 로그 버튼 표시를 분리한다. PIP를 꺼도 로그 버튼의 위치·자동 숨김은 계속 동기화한다.
    if (existingLog) {
      try {
        existingLog.style.display = hide ? 'none' : '';
      } catch (eL) {}
      // PIP 버튼이 둘 다 있으면 여기서 끝낸다. PIP를 껐다 켠 경우에는 아래 생성 경로로 계속 진행한다.
      if (existing) return;
    }
    var player = getPlayer();
    if (!player) return;
    if (cfg.showPipButton && !existing) {
      var b = document.createElement('button');
      b.id = 'yt-pip-subs-btn';
      b.textContent = PIP_IDLE;
      b.title = 'PIP로 보기';
      b.style.cssText = OV_BTN_CSS + (isSh
        ? 'top:50%;transform:translateY(-50%);margin-top:0;'
        : 'top:' + ovTopFor(0) + ';');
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
      lb2.style.cssText = OV_BTN_CSS + (isSh
        ? 'top:50%;transform:translateY(-50%);margin-top:0;'
        : 'top:' + ovTopFor(1) + ';');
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

  // ---------- 5. 한국어 읽기 보조 (v2.8.0) ----------
  // A) 댓글·대댓글: YouTube 자체 '번역' 자동 클릭 (화면 근처만)
  // B) 제목·설명: YouTube에 요청형 번역이 없어 Edge MT 사용 (global-context-menu와 동일 엔드포인트)
  // C) AI 요약: 질문하기 → 동영상 요약 자동 실행 + 고정 레이어
  var MT_API = 'https://edge.microsoft.com/translate/translatetext?from=&to=ko&isEnterpriseClient=false';
  var SUM_BTN_ID = 'yt-sum-btn';
  var SUM_GRIP_ID = 'yt-sum-grip';
  var SUM_CARD_ID = 'yt-sum-card';
  var SUM_CSS_ID = 'yt-sum-css';
  var SUM_CARD_CSS_ID = 'yt-sum-card-css';
  var SUM_RECT_KEY = 'ytTweaks.sumRect';
  // v3: v2.8.3까지의 캐시에는 '다른 영상 답변이 섞여 저장된' 오염 항목이 있을 수 있어 키를 올린다.
  var SUM_CACHE_KEY = 'ytTweaks.sumCache.v3';
  var SUM_CACHE_OLD = 'ytTweaks.sumCache.v2';
  var SUM_ICON = '✦';
  var SUM_BUSY = '…';
  var SUM_OK = '✓';
  var SUM_NA = '–';

  function isWatchPage() {
    try {
      var p = location.pathname;
      if (p.indexOf('/watch') === 0) return true;
      if (p.indexOf('/live/') === 0) return true;
      if (p.indexOf('/shorts/') === 0) return false;
      if (p.indexOf('/embed/') === 0) return false;
      if (/(^|\.)youtu\.be$/.test(location.hostname) && p.length > 1) return true;
    } catch (e) {}
    return false;
  }

  function koLog(msg) {
    try { console.info('[YTKO] ' + msg); } catch (e) {}
    bufLog('[YTKO] ' + msg);
  }
  // 한글 비중이 높으면 번역 불필요로 판단.
  // 라틴 문자만 세던 v2.8.1까지는 키릴·그리스·가나·한자 댓글이 '문자 0개'로 오판되어 스킵됐다.
  function isMostlyKo(s) {
    var t = String(s || '');
    var ko = 0, letters = 0, i, c;
    for (i = 0; i < t.length; i++) {
      c = t.charCodeAt(i);
      var isKo = (c >= 0xAC00 && c <= 0xD7A3) ||
                 (c >= 0x1100 && c <= 0x11FF) ||
                 (c >= 0x3130 && c <= 0x318F);
      var isLetter = isKo ||
        (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ||   // 라틴
        (c >= 0xC0 && c <= 0x24F) ||                        // 라틴 확장
        (c >= 0x370 && c <= 0x3FF) ||                       // 그리스
        (c >= 0x400 && c <= 0x4FF) ||                       // 키릴
        (c >= 0x590 && c <= 0x5FF) ||                       // 히브리
        (c >= 0x600 && c <= 0x6FF) ||                       // 아랍
        (c >= 0x3040 && c <= 0x30FF) ||                     // 가나
        (c >= 0x3400 && c <= 0x9FFF) ||                     // 한자
        (c >= 0x0E00 && c <= 0x0E7F);                       // 태국
      if (isKo) { ko++; letters++; }
      else if (isLetter) letters++;
    }
    if (!letters) return true;   // 숫자·기호·이모지만 → 번역 불필요
    return ko * 3 >= letters;    // 한글이 문자수의 1/3 이상이면 한국어로 간주
  }

  // ---- A. 댓글 자동 번역 ----
  var cmt = { io: null, mo: null, section: null, queue: [], busy: false, n: 0, tmr: 0 };

  function cmtText(el) {
    try {
      var t = el.querySelector('#content-text');
      return t ? (t.innerText || t.textContent || '') : '';
    } catch (e) { return ''; }
  }
  function cmtBtn(el) {
    var b = null;
    try {
      b = el.querySelector('ytd-tri-state-button-view-model.translate-button[state="untoggled"]') ||
          el.querySelector('.translate-button[state="untoggled"]') ||
          el.querySelector('#translate-button');
    } catch (e) { return null; }
    if (!b) return null;
    if (b.getAttribute('state') === 'toggled') return null;
    var mark = b.getAttribute('data-ytko');
    if (mark === '1' || mark === 'skip') return null;
    return b;
  }
  function cmtClickable(b) {
    try {
      return b.querySelector('button, tp-yt-paper-button, yt-button-shape button') || b;
    } catch (e) { return b; }
  }
  function cmtPump() {
    if (!cfg.autoCommentKo || cmt.busy) return;
    var b = cmt.queue.shift();
    while (b && (!b.isConnected || b.getAttribute('state') === 'toggled')) b = cmt.queue.shift();
    if (!b) return;
    cmt.busy = true;
    try {
      cmtClickable(b).click();
      b.setAttribute('data-ytko', '1');
      cmt.n++;
      koLog('comment translate n=' + cmt.n);
    } catch (e) {}
    setTimeout(function () { cmt.busy = false; cmtPump(); }, 700);
  }
  function cmtEnqueue(el) {
    var b = cmtBtn(el);
    if (!b) return;
    if (isMostlyKo(cmtText(el))) { b.setAttribute('data-ytko', 'skip'); return; }
    b.setAttribute('data-ytko', 'q');
    cmt.queue.push(b);
    if (cmt.queue.length > 60) cmt.queue.splice(0, cmt.queue.length - 60);
    cmtPump();
  }
  function cmtObserve(root) {
    var items = [];
    try { items = root.querySelectorAll('ytd-comment-view-model, ytd-comment-renderer'); } catch (e) { return; }
    for (var i = 0; i < items.length; i++) {
      try { cmt.io.observe(items[i]); } catch (e) {}
    }
  }
  function cmtEnsure() {
    if (!cfg.autoCommentKo) return;
    var isShorts = location.pathname.indexOf('/shorts/') === 0;
    if (!isWatchPage() && !isShorts) return;
    var sec = null;
    if (!isShorts) {
      try { sec = document.getElementById('comments'); } catch (e) {}
    } else {
      // Shorts는 댓글 패널이 열릴 때 렌더된다 → 패널 우선, 없으면 body 감시
      try { sec = document.querySelector('ytd-engagement-panel-section-list-renderer[target-id*="comment"]'); } catch (e1) {}
      if (!sec) { try { sec = document.getElementById('comments'); } catch (e2) {} }
      if (!sec) { try { sec = document.body; } catch (e3) {} }
    }
    if (!sec) return;
    if (cmt.io && cmt.section === sec) return;
    cmt.section = sec;
    try {
      if (!cmt.io) {
        cmt.io = new IntersectionObserver(function (ents) {
          for (var i = 0; i < ents.length; i++) {
            if (!ents[i].isIntersecting) continue;
            try { cmt.io.unobserve(ents[i].target); } catch (e) {}
            cmtEnqueue(ents[i].target);
            // 대댓글은 부모 댓글 안에 렌더되므로 함께 처리
            var reps = [];
            try { reps = ents[i].target.querySelectorAll('ytd-comment-view-model, ytd-comment-renderer'); } catch (e2) {}
            for (var j = 0; j < reps.length; j++) cmtEnqueue(reps[j]);
          }
        }, { rootMargin: '600px 0px' });
      }
      if (cmt.mo) { try { cmt.mo.disconnect(); } catch (e3) {} }
      cmt.mo = new MutationObserver(function () {
        if (cmt.tmr) return;
        cmt.tmr = setTimeout(function () { cmt.tmr = 0; cmtObserve(sec); }, 400);
      });
      cmt.mo.observe(sec, { childList: true, subtree: true });
      cmtObserve(sec);
      koLog('comment observer ready');
    } catch (e4) {}
  }
  // 설정에서 댓글 자동 번역을 끄면 큐·옵저버를 정리한다. 다시 켜면 cmtEnsure가 재구성한다.
  function cmtStop() {
    try { cmt.queue = []; } catch (e) {}
    try { if (cmt.mo) cmt.mo.disconnect(); } catch (e2) {}
    try { if (cmt.io) cmt.io.disconnect(); } catch (e3) {}
    cmt.mo = null;
    cmt.io = null;
    cmt.section = null;
    cmt.busy = false;
    try { if (cmt.tmr) { clearTimeout(cmt.tmr); cmt.tmr = 0; } } catch (e4) {}
  }

  // ---- B. 제목·설명 번역 (Edge MT) ----
  // YouTube가 설명/제목을 다시 렌더하면 번역이 원문으로 되돌아간다.
  // → 원문→번역 맵을 영상별로 유지하고, DOM이 바뀌면 캐시로 즉시 재적용한다.
  var meta = { vid: '', busy: false, map: {}, att: {}, applied: 0, off: false, pill: null, tries: 0, obs: null, tmr: 0, last: 0 };

  function mtEdge(texts) {
    return fetch(MT_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(texts)
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(function (data) {
      if (!Array.isArray(data) || data.length !== texts.length) throw new Error('응답 이상');
      var out = [];
      for (var i = 0; i < data.length; i++) {
        var t = data[i] && data[i].translations && data[i].translations[0] && data[i].translations[0].text;
        out.push(typeof t === 'string' && t ? t : texts[i]);
      }
      return out;
    });
  }
  function metaNodes(root) {
    var out = [];
    if (!root) return out;
    try {
      var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
      var n;
      while ((n = w.nextNode())) {
        var p = n.parentNode;
        if (!p) continue;
        var tag = String(p.tagName || '').toUpperCase();
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'A' || tag === 'BUTTON') continue;
        if (n.nodeValue && n.nodeValue.trim().length > 1) out.push(n);
      }
    } catch (e) {}
    return out;
  }
  function metaTargets() {
    var title = null, desc = null;
    try {
      title = document.querySelector('ytd-watch-metadata h1 yt-formatted-string') ||
              document.querySelector('#title h1 yt-formatted-string');
      desc = document.querySelector('#description-inline-expander') ||
             document.querySelector('ytd-text-inline-expander#description') ||
             document.querySelector('#description.ytd-watch-metadata');
    } catch (e) {}
    return metaNodes(title).concat(metaNodes(desc));
  }
  function metaPut(node, out) {
    var orig = String(node.nodeValue || '');
    var lead = (orig.match(/^\s*/) || [''])[0];
    var trail = (orig.match(/\s*$/) || [''])[0];
    if (typeof node.__ytkoOrig !== 'string') node.__ytkoOrig = orig;
    node.nodeValue = lead + out + trail;
    node.__ytkoDone = true;
  }
  function metaEnsurePill() {
    if (!cfg.autoMetaKo || meta.off || !meta.applied) return;
    if (meta.pill && meta.pill.isConnected) return;
    meta.pill = null;
    try {
      var desc = document.querySelector('#description-inline-expander') ||
                 document.querySelector('ytd-text-inline-expander#description');
      if (!desc || !desc.parentNode) return;
      var a = document.createElement('button');
      a.textContent = '원문 보기 (한국어 번역됨)';
      a.style.cssText = 'display:inline-block;margin:6px 0 0;padding:2px 8px;font-size:11px;' +
        'background:transparent;border:1px solid rgba(255,255,255,0.22);border-radius:999px;' +
        'color:var(--yt-spec-text-secondary,#aaa);cursor:pointer;';
      a.addEventListener('click', function (ev) {
        ev.stopPropagation();
        metaRestore();
      });
      desc.parentNode.insertBefore(a, desc.nextSibling);
      meta.pill = a;
    } catch (e) {}
  }
  function metaRestore() {
    meta.off = true;
    var nodes = metaTargets();
    for (var i = 0; i < nodes.length; i++) {
      try {
        if (typeof nodes[i].__ytkoOrig === 'string') nodes[i].nodeValue = nodes[i].__ytkoOrig;
        // 설정에서 다시 켰을 때 재번역될 수 있게 완료 표시를 해제한다(원문 보기 이후엔 meta.off가 막는다).
        nodes[i].__ytkoDone = false;
      } catch (e) {}
    }
    try { if (meta.pill && meta.pill.parentNode) meta.pill.parentNode.removeChild(meta.pill); } catch (e2) {}
    meta.pill = null;
    koLog('meta restored off=1');
  }
  // metaApply를 즉시/지연 재호출한다. 이미 예약된 타이머가 있으면 중복 예약하지 않는다.
  function metaSoon(ms) {
    if (meta.tmr) return;
    meta.tmr = setTimeout(function () { meta.tmr = 0; metaApply(); }, ms || 0);
  }
  function metaWatch() {
    if (meta.obs) return;
    var root = null;
    try { root = document.querySelector('ytd-watch-metadata'); } catch (e) {}
    if (!root) return;
    try {
      meta.obs = new MutationObserver(function () { metaSoon(500); });
      meta.obs.observe(root, { childList: true, subtree: true, characterData: true });
    } catch (e2) { meta.obs = null; }
  }
  function metaApply() {
    if (!cfg.autoMetaKo || meta.off) return;
    if (meta.busy) { metaSoon(400); return; }
    if (!hasVideoId() || !isWatchPage()) return;
    var vid = currentVideoId();
    if (meta.vid !== vid) {
      meta.vid = vid;
      meta.map = {};
      meta.att = {};
      meta.applied = 0;
      meta.tries = 0;
      meta.last = 0;
      try { if (meta.pill && meta.pill.parentNode) meta.pill.parentNode.removeChild(meta.pill); } catch (e) {}
      meta.pill = null;
      metaWatch();
    }
    var now = Date.now();
    if (now - meta.last < 600) { metaSoon(620 - (now - meta.last)); return; }
    var nodes = metaTargets();
    if (!nodes.length) return;
    var todo = [], todoNodes = [];
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (node.__ytkoDone) continue;
      var sText = String(node.nodeValue || '').trim();
      if (!sText || isMostlyKo(sText)) continue;
      if (todo.length >= 60) break;
      var hit = meta.map[sText];
      if (typeof hit === 'string' && hit) {
        metaPut(node, hit);
        meta.applied++;
        continue;
      }
      // MT가 원문 그대로 돌려준 문장은 3회에서 포기한다. 전역 tries를 갉아먹어
      // 설명 펼침 후 새 문단까지 막던 문제(v2.8.23)를 막기 위해 문장별로 센다.
      if ((meta.att[sText] || 0) >= 3) { node.__ytkoDone = true; continue; }
      todo.push(sText);
      todoNodes.push(node);
    }
    if (!todo.length) { metaEnsurePill(); return; }
    // tries는 '연속 네트워크 실패'만 센다. 성공 시 0으로 리셋되어 설명 펼침·
    // 재렌더로 새 노드가 생겨도 계속 번역한다. 60초 뒤에는 실패 카운트도 재시도.
    if (meta.tries >= 4) {
      if (now - meta.last < 60000) return;
      meta.tries = 0;
    }
    meta.busy = true;
    meta.tries++;
    meta.last = now;
    koLog('meta translate nodes=' + todo.length + ' try=' + meta.tries);
    var step = 20;
    var p = Promise.resolve();
    for (var k = 0; k < todo.length; k += step) {
      (function (from) {
        p = p.then(function () {
          var slice = todo.slice(from, from + step);
          return mtEdge(slice).then(function (outs) {
            for (var m = 0; m < outs.length; m++) {
              var src = slice[m];
              var out = outs[m];
              meta.att[src] = (meta.att[src] || 0) + 1;
              if (!out || out === src) {
                var fNode = todoNodes[from + m];
                if (fNode && meta.att[src] >= 3) fNode.__ytkoDone = true;
                continue;
              }
              meta.map[src] = out;
              var tNode = todoNodes[from + m];
              if (tNode && tNode.isConnected && !tNode.__ytkoDone) {
                metaPut(tNode, out);
                meta.applied++;
              }
            }
          });
        });
      })(k);
    }
    p.then(function () {
      meta.busy = false;
      if (currentVideoId() !== vid) { meta.tries = 0; return; }
      meta.tries = 0;
      metaEnsurePill();
      koLog('meta done applied=' + meta.applied + ' map=' + Object.keys(meta.map).length);
      metaSoon(300); // 번역 중 새로 렌더된 노드 회수
    }, function (e) {
      meta.busy = false;
      koLog('meta fail ' + (e && e.message));
      if (meta.tries < 4) metaSoon(3000);
    });
  }
  function metaReset() {
    meta.vid = '';
    meta.busy = false;
    meta.map = {};
    meta.att = {};
    meta.applied = 0;
    meta.off = false;
    meta.tries = 0;
    meta.last = 0;
    try { if (meta.obs) meta.obs.disconnect(); } catch (e) {}
    meta.obs = null;
    try { if (meta.tmr) { clearTimeout(meta.tmr); meta.tmr = 0; } } catch (e2) {}
    try { if (meta.pill && meta.pill.parentNode) meta.pill.parentNode.removeChild(meta.pill); } catch (e3) {}
    meta.pill = null;
  }

  // ---- C. AI 요약 + 고정 레이어 ----
  // run: 비동기 루프(패널 폴링·칩 클릭·답변 감시)의 소유권 토큰.
  //      영상이 바뀌거나 요약을 다시 시작하면 증가시켜, 이전 영상의 루프가 새 영상 상태를 덮어쓰지 못하게 한다.
  var sum = { vid: '', phase: 'idle', panel: null, rect: null, timer: 0, answerTimer: 0, run: 0,
    text: '', cands: null, candIdx: 0, baseLines: null, chipSet: null };

  function sumDefaultRect() {
    var w = 400;
    var h = Math.max(320, Math.min(580, window.innerHeight - 180));
    var left = Math.max(8, window.innerWidth - w - 24);
    return { left: left, top: 92, w: w, h: h };
  }
  function sumLoadRect() {
    var r = null;
    try { r = JSON.parse(localStorage.getItem(SUM_RECT_KEY) || 'null'); } catch (e) {}
    if (!r || typeof r.left !== 'number' || typeof r.top !== 'number' ||
        typeof r.w !== 'number' || typeof r.h !== 'number') r = sumDefaultRect();
    return sumClamp(r);
  }
  function sumClamp(r) {
    var maxL = Math.max(0, window.innerWidth - 160);
    var maxT = Math.max(0, window.innerHeight - 80);
    if (r.left > maxL) r.left = maxL;
    if (r.left < 0) r.left = 0;
    if (r.top > maxT) r.top = maxT;
    if (r.top < 0) r.top = 0;
    if (r.w < 300) r.w = 300;
    if (r.h < 220) r.h = 220;
    if (r.w > window.innerWidth) r.w = window.innerWidth;
    if (r.h > window.innerHeight) r.h = window.innerHeight;
    // 창 아래로 삐져나가 본문·푸터가 잘리지 않게: 먼저 높이를 줄이고, 그래도 넘치면 위로 당긴다
    var availH = window.innerHeight - r.top - 16;
    if (r.h > availH) r.h = Math.max(220, availH);
    if (r.top + r.h > window.innerHeight - 8) r.top = Math.max(8, window.innerHeight - r.h - 8);
    return r;
  }
  function sumSaveRect() {
    try { localStorage.setItem(SUM_RECT_KEY, JSON.stringify(sum.rect)); } catch (e) {}
  }
  function sumCacheAll() {
    try { return JSON.parse(localStorage.getItem(SUM_CACHE_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function sumCacheGet(vid) {
    var all = sumCacheAll();
    var it = all[vid];
    if (!it || it.v !== 3 || typeof it.text !== 'string') return '';
    return it.text.trim().length >= 60 ? it.text : '';
  }
  function sumCacheSet(vid, text) {
    try {
      // 현재 영상이 아니면 쓰지 않는다 — 늦게 끝난 이전 영상의 답변이 새 영상 키로 저장되던 경로 차단
      if (!vid || vid !== currentVideoId()) { koLog('summary cache skip (vid mismatch)'); return; }
      var all = sumCacheAll();
      all[vid] = { ts: Date.now(), v: 3, text: String(text).slice(0, 6000) };
      var keys = [];
      for (var k in all) { if (Object.prototype.hasOwnProperty.call(all, k)) keys.push(k); }
      if (keys.length > 12) {
        keys.sort(function (a, b) { return (all[a].ts || 0) - (all[b].ts || 0); });
        for (var i = 0; i < keys.length - 12; i++) delete all[keys[i]];
      }
      localStorage.setItem(SUM_CACHE_KEY, JSON.stringify(all));
    } catch (e) {}
  }
  // v2.8.3까지의 캐시(v2)는 오염 가능성이 있어 1회 제거한다.
  function sumCachePurgeOld() {
    try { localStorage.removeItem(SUM_CACHE_OLD); } catch (e) {}
  }
  // 진행 중인 요약 루프를 모두 무효화하고 타이머를 정리한다.
  function sumStopTimers() {
    sum.run++;
    if (sum.timer) { clearInterval(sum.timer); sum.timer = 0; }
    if (sum.answerTimer) { clearInterval(sum.answerTimer); sum.answerTimer = 0; }
  }
  function sumInjectCss() {
    try {
      if (document.getElementById(SUM_CSS_ID)) return;
      var st = document.createElement('style');
      st.id = SUM_CSS_ID;
      st.textContent =
        '.ytko-hidden{display:none!important;}' +
        'ytd-engagement-panel-section-list-renderer[target-id="PAyouchat"],' +
        'yt-engagement-panel-section-list-view-model[target-id="PAyouchat"]{' +
        'border:1px solid rgba(255,255,255,0.16)!important;border-radius:14px!important;' +
        'overflow:hidden!important;box-shadow:0 18px 60px rgba(0,0,0,0.6)!important;}';
      (document.head || document.documentElement).appendChild(st);
    } catch (e) {}
  }
  function sumPanelStrict() {
    try {
      return document.querySelector('ytd-engagement-panel-section-list-renderer[target-id="PAyouchat"], ' +
        'yt-engagement-panel-section-list-view-model[target-id="PAyouchat"]');
    } catch (e) { return null; }
  }
  function sumPanelOpen() {
    var st = sumPanelStrict();
    if (st && st.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED') return st;
    var all = [];
    try {
      all = document.querySelectorAll(
        'ytd-engagement-panel-section-list-renderer[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"], ' +
        'yt-engagement-panel-section-list-view-model[visibility="ENGAGEMENT_PANEL_VISIBILITY_EXPANDED"]');
    } catch (e) { return null; }
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var tid = el.getAttribute('target-id') || '';
      if (/youchat/i.test(tid)) return el;
      try {
        if (el.querySelector('button.ytwYouChatChipsDataChip, .you-chat-entrypoint-button, [class*="YouChat"]')) return el;
      } catch (e2) {}
    }
    return null;
  }
  function sumPanel() {
    return sumPanelOpen() || sumPanelStrict();
  }
  function sumPanelsInfo() {
    var out = [];
    try {
      var els = document.querySelectorAll('[target-id]');
      for (var i = 0; i < els.length && out.length < 14; i++) {
        var tid = els[i].getAttribute('target-id') || '';
        if (!tid) continue;
        var vis = String(els[i].getAttribute('visibility') || '');
        if (vis.indexOf('EXPANDED') < 0 && !/youchat|chat|comment|transcript/i.test(tid)) continue;
        out.push(tid + ':' + vis.replace('ENGAGEMENT_PANEL_VISIBILITY_', ''));
      }
    } catch (e) {}
    return out.join(', ') || '(none)';
  }
  function sumGeom() {
    if (anyFullscreen()) return; // 전체화면에서는 패널을 고정하지 않는다(레이아웃 충돌)
    var p = sum.panel || sumPanelOpen();
    if (!p) return;
    if (!sum.rect) sum.rect = sumLoadRect();
    var r = sumClamp(sum.rect);
    try {
      p.style.setProperty('position', 'fixed', 'important');
      p.style.setProperty('z-index', '2147483000', 'important');
      p.style.setProperty('max-height', 'none', 'important');
      p.style.setProperty('left', r.left + 'px', 'important');
      p.style.setProperty('top', r.top + 'px', 'important');
      p.style.setProperty('width', r.w + 'px', 'important');
      p.style.setProperty('height', r.h + 'px', 'important');
    } catch (e) {}
    var g = document.getElementById(SUM_GRIP_ID);
    if (g) {
      g.style.left = (r.left + r.w - 18) + 'px';
      g.style.top = (r.top + r.h - 18) + 'px';
    }
  }
  function sumEnsureGrip() {
    var g = document.getElementById(SUM_GRIP_ID);
    if (g) return g;
    g = document.createElement('div');
    g.id = SUM_GRIP_ID;
    g.title = '크기 조절';
    g.style.cssText = 'position:fixed;z-index:2147483001;width:18px;height:18px;cursor:nwse-resize;' +
      'background:linear-gradient(135deg,transparent 50%,rgba(255,255,255,0.5) 50%);' +
      'border-bottom-right-radius:14px;display:none;';
    g.addEventListener('mousedown', function (ev) {
      if (ev.button !== 0) return;
      ev.preventDefault();
      ev.stopPropagation();
      var sx = ev.clientX, sy = ev.clientY;
      var w0 = sum.rect.w, h0 = sum.rect.h;
      function mm(e2) {
        var nw = Math.max(300, w0 + (e2.clientX - sx));
        var nh = Math.max(220, h0 + (e2.clientY - sy));
        sum.rect.w = Math.min(nw, window.innerWidth - sum.rect.left);
        sum.rect.h = Math.min(nh, window.innerHeight - sum.rect.top);
        sumGeom();
      }
      function mu() {
        document.removeEventListener('mousemove', mm, true);
        document.removeEventListener('mouseup', mu, true);
        sumSaveRect();
      }
      document.addEventListener('mousemove', mm, true);
      document.addEventListener('mouseup', mu, true);
    }, true);
    (document.body || document.documentElement).appendChild(g);
    return g;
  }
  function sumBindDrag(p) {
    if (!p || p.__ytkoDrag) return;
    p.__ytkoDrag = true;
    var hd = null;
    try { hd = p.querySelector('#header') || p; } catch (e) { hd = p; }
    try { hd.style.cursor = 'move'; } catch (e1) {}
    hd.addEventListener('mousedown', function (ev) {
      if (ev.button !== 0) return;
      try {
        if (ev.target && ev.target.closest && ev.target.closest('button, a, tp-yt-paper-icon-button, yt-button-shape, yt-icon-button')) return;
      } catch (e0) {}
      ev.preventDefault();
      ev.stopPropagation();
      var sx = ev.clientX, sy = ev.clientY;
      var l0 = sum.rect.left, t0 = sum.rect.top;
      function mm(e2) {
        sum.rect.left = Math.max(0, Math.min(window.innerWidth - 160, l0 + (e2.clientX - sx)));
        sum.rect.top = Math.max(0, Math.min(window.innerHeight - 80, t0 + (e2.clientY - sy)));
        sumGeom();
      }
      function mu() {
        document.removeEventListener('mousemove', mm, true);
        document.removeEventListener('mouseup', mu, true);
        sumSaveRect();
      }
      document.addEventListener('mousemove', mm, true);
      document.addEventListener('mouseup', mu, true);
    }, true);
  }
  function sumPin(p) {
    sum.panel = p;
    // 이 패널이 어느 영상의 것인지 표시 — 영상이 바뀐 뒤 재사용된 패널의 옛 답변을 새 영상 답변으로 오인하지 않게
    try { p.setAttribute('data-ytko-vid', sum.vid || ''); } catch (eP) {}
    if (!sum.rect) sum.rect = sumLoadRect();
    sumInjectCss();
    sumEnsureGrip();
    sumGeom();
    sumBindDrag(p);
  }
  function sumSync() {
    if (!cfg.showSumButton) return;
    if (anyFullscreen()) return; // 전체화면 중에는 패널 고정/그립을 건드리지 않는다
    sumInjectCss();
    var p = sumPanelOpen();
    var exp = !!(p && p.getAttribute('visibility') === 'ENGAGEMENT_PANEL_VISIBILITY_EXPANDED' &&
      !p.classList.contains('ytko-hidden'));
    var g = document.getElementById(SUM_GRIP_ID);
    if (g) g.style.display = exp ? '' : 'none';
    if (exp) {
      if (sum.panel !== p) sumPin(p);
      else sumGeom();
    }
  }
  function sumEntries() {
    var sels = [
      '.you-chat-entrypoint-button',
      'yt-video-description-youchat-section-view-model button',
      'yt-video-description-youchat-section-view-model yt-button-shape button',
      'yt-video-description-youchat-section-view-model',
      '.ytp-suggested-action-badge button',
      '.ytp-suggested-action-badge'
    ];
    var out = [];
    for (var i = 0; i < sels.length; i++) {
      var el = null;
      try { el = document.querySelector(sels[i]); } catch (e) {}
      if (!el) continue;
      var dup = false;
      for (var j = 0; j < out.length; j++) { if (out[j] === el) { dup = true; break; } }
      if (!dup) out.push(el);
    }
    return out;
  }
  function sumVisible(el) {
    try {
      var r = el.getBoundingClientRect();
      return r.width > 2 && r.height > 2;
    } catch (e) { return false; }
  }
  function sumInvoke(el) {
    var t = el;
    try {
      if (String(t.tagName || '').toLowerCase() !== 'button') {
        var inner = t.querySelector('button, tp-yt-paper-button, yt-button-shape button, [role="button"]');
        if (inner) t = inner;
        else {
          var host = t.closest && t.closest('yt-button-view-model, yt-button-shape, tp-yt-paper-button');
          if (host) t = host;
        }
      }
    } catch (e0) {}
    try { t.click(); } catch (e1) {}
    return t;
  }
  function sumTryEntry() {
    if (!sum.cands || sum.candIdx >= sum.cands.length) return false;
    var el = sum.cands[sum.candIdx++];
    var t = sumInvoke(el);
    var info = '';
    try {
      info = String(t.tagName || '').toLowerCase() + '.' + String(t.className || '').split(' ')[0] +
        ' vis=' + (sumVisible(t) ? 1 : 0) +
        ' txt=' + String(t.innerText || t.textContent || '').replace(/\s+/g, ' ').slice(0, 24);
    } catch (e) {}
    koLog('summary entry try#' + sum.candIdx + ' ' + info);
    return true;
  }
  function sumPaintBtn() {
    var b = document.getElementById(SUM_BTN_ID);
    if (!b) return;
    var txt = SUM_ICON;
    var tt = 'AI 요약';
    if (sum.phase === 'panel' || sum.phase === 'answer' || sum.phase === 'entry') { txt = SUM_BUSY; tt = '요약 준비 중…'; }
    else if (sum.phase === 'ready') { txt = SUM_OK; tt = 'AI 요약 (열기·숨기기)'; }
    else if (sum.phase === 'cached') { txt = SUM_ICON; tt = 'AI 요약 (캐시됨)'; }
    else if (sum.phase === 'unavailable') { txt = SUM_NA; tt = 'AI 요약 미지원 영상'; }
    try { b.textContent = txt; b.title = tt; } catch (e) {}
  }
  function sumNorm(s) {
    return String(s || '').replace(/\s+/g, ' ').trim();
  }
  function sumLines(el) {
    try { return String(el.innerText || el.textContent || '').split(/\n+/); } catch (e) { return []; }
  }
  // v2.8.16: 유튜브가 칩 컴포넌트를 갈아끼워도(YouChatChips → Spec 계열) 찾도록
  // 클래스 이름 대신 '패널 안에서 보이는 짧은 버튼'으로 후보를 모은다.
  function sumChipList(p) {
    var out = [];
    // 실제 <button>을 먼저 담는다: 커스텀 엘리먼트(호스트)보다 내부 버튼 클릭이 확실하다.
    var groups = ['button', '[role="button"], yt-chip-cloud-chip-renderer, tp-yt-paper-button, yt-button-shape button'];
    for (var g = 0; g < groups.length; g++) {
      var all = [];
      try { all = p.querySelectorAll(groups[g]); } catch (e) { continue; }
      for (var i = 0; i < all.length; i++) {
        var b = all[i];
        var tx = sumNorm(b.innerText || b.textContent || '');
        if (!tx || tx.length > 60) continue;
        if (/^(닫기|복사|원본 패널 열기|자세히 알아보기|더 보기|취소|보내기|전송)$/.test(tx)) continue;
        var dup = false;
        for (var j = 0; j < out.length; j++) {
          if (out[j] === b || out[j].contains(b) || b.contains(out[j])) { dup = true; break; }
        }
        if (!dup) out.push(b);
      }
    }
    return out;
  }
  function sumChips(p) {
    var list = sumChipList(p), vis = [];
    for (var i = 0; i < list.length; i++) { if (sumVisible(list[i])) vis.push(list[i]); }
    return vis.length ? vis : list;
  }
  // 태그·클래스가 전부 바뀐 경우의 마지막 수단: '요약' 문구를 가진 가장 작은 요소 → 클릭 가능한 조상
  function sumFindByText(p, re) {
    var all = [], best = null, bestLen = 1e9;
    try { all = p.querySelectorAll('*'); } catch (e) { return null; }
    for (var i = 0; i < all.length; i++) {
      var tx = sumNorm(all[i].textContent || '');
      if (!tx || tx.length > 40 || !re.test(tx)) continue;
      if (tx.length < bestLen) { best = all[i]; bestLen = tx.length; }
    }
    if (!best) return null;
    var t = best;
    for (var k = 0; k < 6 && t; k++) {
      var tn = String(t.tagName || '').toLowerCase();
      if (tn === 'button') return t;
      if (t.getAttribute('role') === 'button' || /button|chip/.test(tn)) {
        var inner = null;
        try { inner = t.querySelector('button'); } catch (e2) {}
        return inner || t;
      }
      t = t.parentElement;
    }
    return best;
  }
  function sumChipTexts(p) {
    var out = [], chips = sumChips(p);
    for (var i = 0; i < chips.length; i++) {
      var t = sumNorm(chips[i].innerText || chips[i].textContent || '');
      if (t) out.push(t);
    }
    return out;
  }
  // 칩을 못 찾았을 때 원인 파악용: 패널 안 버튼의 태그·클래스·표시 여부·문구를 한 줄로 남긴다.
  function sumBtnDump(p) {
    var out = [], all = [];
    try { all = p.querySelectorAll('button, [role="button"], yt-button-shape button, [class*="hip"]'); } catch (e) { return '(none)'; }
    for (var i = 0; i < all.length && out.length < 10; i++) {
      var b = all[i], cls = '';
      try { cls = String(b.className && b.className.baseVal !== undefined ? b.className.baseVal : (b.className || '')).split(' ')[0]; } catch (e1) {}
      out.push(String(b.tagName || '').toLowerCase() + (cls ? '.' + cls : '') + '|' +
        (sumVisible(b) ? 'v' : 'h') + '|' + sumNorm(b.innerText || b.textContent || '').slice(0, 16));
    }
    return out.join(' ') || '(none)';
  }
  // 칩을 누르기 직전 패널에 이미 있던 줄(헤더·칩·이전 답변)을 기준선으로 저장한다.
  function sumSnapshot(p) {
    var base = {}, chips = {};
    var lines = sumLines(p);
    for (var i = 0; i < lines.length; i++) {
      var ln = sumNorm(lines[i]);
      if (ln) base[ln] = 1;
    }
    var ct = sumChipTexts(p);
    for (var j = 0; j < ct.length; j++) chips[ct[j]] = 1;
    sum.baseLines = base;
    sum.chipSet = chips;
    koLog('summary snapshot lines=' + lines.length + ' chips=' + ct.length);
  }
  // 패널 UI 라벨·안내문은 답변 텍스트가 아니다 (v2.8.16: 개편판의 AI 고지·Gemini 버튼 추가)
  var SUM_NOISE = /질문하기|동영상에 대해 물어보세요|Ask about this video|AI 요약|복사|원본 패널 열기|닫기|관련 콘텐츠를 추천해 줘|AI도 실수를 할 수 있으니 다시 한번 확인하세요\.?|자세히 알아보기|Gemini에게 물어보기/g;
  function sumNoise(t) { return sumNorm(String(t || '').replace(SUM_NOISE, ' ')); }
  // 문장부호만 남은 줄("…", "...")은 답변으로 보지 않는다.
  function sumHasText(t) { return /[\w\u00C0-\uFFFF]/.test(String(t || '')); }
  // 칩·헤더를 걷어낸 뒤 실제 문장이 40자 이상 남아야 '답변'으로 인정한다.
  function sumAnswerOK(txt) {
    var t = sumNorm(txt);
    if (t.length < 60) return false;
    var probe = t, k;
    for (k in (sum.chipSet || {})) {
      if (Object.prototype.hasOwnProperty.call(sum.chipSet, k) && k.length > 2) probe = probe.split(k).join(' ');
    }
    return sumNoise(probe).length >= 40;
  }
  function sumExtract(p) {
    var sels = ['you-chat-item-view-model', 'yt-chat-item-view-model', 'yt-chat-item-renderer', 'ytd-chat-message-renderer'];
    for (var s = 0; s < sels.length; s++) {
      var items = [];
      try { items = p.querySelectorAll(sels[s]); } catch (e) { continue; }
      if (!items.length) continue;
      var itemTexts = [];
      for (var i = 0; i < items.length; i++) {
        var tx = String(items[i].innerText || '').replace(/\n{3,}/g, '\n\n').trim();
        if (tx.length > 20) itemTexts.push(tx);
      }
      if (itemTexts.length) {
        var fresh = [];
        for (var k = 0; k < itemTexts.length; k++) {
          var n = sumNorm(itemTexts[k]);
          if ((sum.chipSet && sum.chipSet[n]) || (sum.baseLines && sum.baseLines[n])) continue;
          fresh.push(itemTexts[k]);
        }
        if (fresh.length) return fresh.slice(-2).join('\n\n').slice(0, 6000);
        // 아이템이 전부 질문/칩이면 아래 라인 델타로 넘어간다
      }
    }
    // 폴백: 패널 전체 텍스트에서 기준선·칩 줄을 뺀 나머지만 답변으로 본다.
    var keep = [];
    var lines = sumLines(p);
    for (var j = 0; j < lines.length; j++) {
      var ln = sumNorm(lines[j]);
      if (!ln) continue;
      if ((sum.chipSet && sum.chipSet[ln]) || (sum.baseLines && sum.baseLines[ln])) continue;
      var nz = sumNoise(ln);
      if (nz.length < 2 || !sumHasText(nz)) continue;
      keep.push(ln);
    }
    var out = sumNorm(keep.join(' '));
    return out.length > 40 ? out.slice(0, 6000) : '';
  }
  function sumWatchAnswer(p, run) {
    var t0 = Date.now(), last = '', stable = 0;
    var vid = sum.vid;
    var timer = setInterval(function () {
      // 영상 전환·재시작·패널 소멸 시 즉시 중단 (이전 영상 답변이 새 영상 캐시로 새는 것을 막는다)
      if (run !== sum.run || sum.vid !== vid || currentVideoId() !== vid || !p || !p.isConnected) {
        clearInterval(timer);
        if (sum.answerTimer === timer) sum.answerTimer = 0;
        return;
      }
      var txt = '';
      try { txt = sumExtract(p); } catch (e) {}
      if (txt && sumAnswerOK(txt)) {
        if (txt === last) stable++;
        else { stable = 0; last = txt; }
        if (stable >= 3) {
          clearInterval(timer);
          if (sum.answerTimer === timer) sum.answerTimer = 0;
          sum.text = txt;
          sum.phase = 'ready';
          sumCacheSet(vid, sum.text);
          sumPaintBtn();
          koLog('summary ready len=' + txt.length + ' head=' + sumNorm(txt).slice(0, 40));
        }
        return;
      }
      if (Date.now() - t0 > 45000) {
        clearInterval(timer);
        if (sum.answerTimer === timer) sum.answerTimer = 0;
        if (sum.phase !== 'ready') {
          sum.text = '';
          sum.phase = 'unavailable';
          sumPaintBtn();
          koLog('summary giveup len=' + txt.length + ' sample=' + sumNorm(txt).slice(0, 60) +
            ' panels=' + sumPanelsInfo());
        }
      }
    }, 600);
    sum.answerTimer = timer;
  }
  function sumClickChip(p, run, stale) {
    var t0 = Date.now(), triedText = false;
    var vid = sum.vid;
    (function tick() {
      if (run !== sum.run || sum.vid !== vid || currentVideoId() !== vid || !p || !p.isConnected) return;
      var chips = sumChips(p);
      var pick = null;
      for (var i = 0; i < chips.length; i++) {
        var tx = String(chips[i].innerText || chips[i].textContent || '');
        var off = chips[i].disabled === true ||
          chips[i].getAttribute('data-disabled') === 'true' ||
          chips[i].getAttribute('aria-disabled') === 'true';
        if (!off && /요약|summar/i.test(tx)) { pick = chips[i]; break; }
      }
      if (!pick && chips.length) pick = chips[0];
      // 칩을 하나도 못 찾으면 문구로 직접 찾는다(클래스·태그 전면 교체 대비)
      if (!pick && !triedText && Date.now() - t0 > 1200) {
        triedText = true;
        pick = sumFindByText(p, /요약|summar/i);
        if (pick) koLog('summary chip text fallback');
      }
      if (pick) {
        try { sumSnapshot(p); } catch (eS) {}
        try { pick.click(); } catch (e2) {}
        sum.phase = 'answer';
        sumPaintBtn();
        koLog('summary chip click chips=' + chips.length + ' txt=' +
          sumNorm(pick.innerText || pick.textContent || '').slice(0, 24));
        sumWatchAnswer(p, run);
        return;
      }
      if (Date.now() - t0 > 15000) {
        // 다른 영상에서 남은 패널인데 칩이 없으면, 옛 답변을 새 영상 답변으로 채택하지 않고 포기한다.
        if (stale) {
          sum.phase = 'unavailable';
          sumPaintBtn();
          koLog('summary stale panel; skip adoption');
          return;
        }
        sum.phase = 'answer';
        sumPaintBtn();
        koLog('summary chip timeout btns=' + sumBtnDump(p));
        sumWatchAnswer(p, run);
        return;
      }
      setTimeout(tick, 300);
    })();
  }
  function sumPollPanel() {
    if (sum.timer) { clearInterval(sum.timer); sum.timer = 0; }
    var t0 = Date.now(), lastTry = 0;
    var run = sum.run;
    var vid = sum.vid;
    var timer = setInterval(function () {
      if (run !== sum.run || sum.vid !== vid || currentVideoId() !== vid) {
        clearInterval(timer);
        if (sum.timer === timer) sum.timer = 0;
        return;
      }
      var p = sumPanelOpen();
      if (p) {
        clearInterval(timer);
        if (sum.timer === timer) sum.timer = 0;
        sum.phase = 'panel';
        sumPaintBtn();
        sumPin(p);
        koLog('summary panel expanded');
        sumClickChip(p, run);
        return;
      }
      var el = Date.now() - t0;
      // 첫 클릭이 안 먹히는 경우(숨은 진입점 등) 다른 후보를 순차 시도
      if (el > 1800 && el < 9000 && sum.cands && sum.candIdx < sum.cands.length && Date.now() - lastTry > 2200) {
        lastTry = Date.now();
        sumTryEntry();
      }
      if (el > 15000) {
        clearInterval(timer);
        if (sum.timer === timer) sum.timer = 0;
        sum.phase = 'unavailable';
        sumPaintBtn();
        koLog('summary panel timeout; panels=' + sumPanelsInfo());
      }
    }, 250);
    sum.timer = timer;
  }
  function sumStart(force, manual) {
    if (!cfg.showSumButton) return;
    // autoSummary OFF여도 ✦ 버튼을 직접 누르면 동작한다(수동 사용).
    if (!cfg.autoSummary && !manual && !force) return;
    // 전체화면에서는 자동 실행하지 않는다(패널이 열리면 유튜브가 플레이어를 줄인다).
    if (!manual && !force && anyFullscreen()) { koLog('summary skip fullscreen'); return; }
    if (!hasVideoId() || location.pathname.indexOf('/watch') !== 0) return;
    var vid = currentVideoId();
    if (sum.vid === vid && !force && (sum.phase === 'entry' || sum.phase === 'panel' || sum.phase === 'answer' || sum.phase === 'ready')) return;
    sumStopTimers();
    var run = sum.run;
    sum.vid = vid;
    sum.text = '';
    sum.baseLines = null;
    sum.chipSet = null;
    if (!force) {
      var cached = sumCacheGet(vid);
      if (cached && sumAnswerOK(cached)) {
        sum.phase = 'cached';
        sum.text = cached;
        sumPaintBtn();
        koLog('summary cache hit ' + vid);
        return;
      }
      if (cached) koLog('summary cache reject(len=' + cached.length + ') ' + vid);
    }
    var p0 = sumPanelOpen();
    if (p0) {
      var owned = '';
      try { owned = p0.getAttribute('data-ytko-vid') || ''; } catch (eO) {}
      var stale = !!owned && owned !== vid;
      sum.phase = 'panel';
      sumPaintBtn();
      sumPin(p0);
      koLog('summary reuse expanded panel' + (stale ? ' (stale ' + owned + ')' : ''));
      sumClickChip(p0, run, stale);
      return;
    }
    sum.cands = sumEntries();
    sum.candIdx = 0;
    if (!sum.cands.length) {
      sum.phase = 'unavailable';
      sumPaintBtn();
      koLog('summary no entrypoint; panels=' + sumPanelsInfo());
      return;
    }
    sum.phase = 'entry';
    sumPaintBtn();
    try {
      var hp = sumPanel();
      if (hp) hp.classList.remove('ytko-hidden');
    } catch (eH) {}
    koLog('summary candidates=' + sum.cands.length);
    sumTryEntry();
    sumPollPanel();
  }
  function sumCardClose() {
    var c = document.getElementById(SUM_CARD_ID);
    if (c && c.parentNode) c.parentNode.removeChild(c);
    sum.cardBase = null;
  }
  // 창 크기 변경(개발자 도구 도킹 포함) 시 카드가 화면 밖으로 잘리지 않게 다시 맞춘다.
  function sumCardFit() {
    var bd = document.getElementById(SUM_CARD_ID);
    if (!bd || !sum.cardBase) return;
    try {
      var c = sum.cardBase;
      var r = sumClamp({ left: c.left, top: c.top, w: c.w, h: c.h });
      bd.style.left = r.left + 'px';
      bd.style.top = r.top + 'px';
      bd.style.width = r.w + 'px';
      bd.style.height = r.h + 'px';
    } catch (e) {}
  }
  // 카드 내부 렌더링용 스타일 (테마와 무관한 규칙만; 색은 카드의 CSS 변수로 받는다)
  function sumCardCss() {
    try {
      if (document.getElementById(SUM_CARD_CSS_ID)) return;
      var st = document.createElement('style');
      st.id = SUM_CARD_CSS_ID;
      st.textContent =
        '#yt-sum-card .ytko-p{margin:0 0 14px;}' +
        '#yt-sum-card .ytko-p:last-child{margin-bottom:0;}' +
        '#yt-sum-card .ytko-li{display:flex;gap:9px;margin:0 0 12px;}' +
        '#yt-sum-card .ytko-li:last-child{margin-bottom:0;}' +
        '#yt-sum-card .ytko-dot{flex:0 0 auto;opacity:0.92;}' +
        '#yt-sum-card .ytko-b{font-weight:600;}' +
        '#yt-sum-card .ytko-ts{color:var(--ytko-link,#3ea6ff);}' +
        '#yt-sum-card .ytko-x:hover{background:rgba(128,128,128,0.18);}';
      (document.head || document.documentElement).appendChild(st);
    } catch (e) {}
  }
  // 타임스탬프만 링크색으로 감싼다. 요약 텍스트는 신뢰할 수 없으므로 innerHTML을 쓰지 않는다.
  function sumInline(el, text) {
    var re = /\(?\b\d{1,2}:\d{2}(?::\d{2})?\)?/g, last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) el.appendChild(document.createTextNode(text.slice(last, m.index)));
      var sp = document.createElement('span');
      sp.className = 'ytko-ts';
      sp.textContent = m[0];
      el.appendChild(sp);
      last = m.index + m[0].length;
    }
    if (last < text.length) el.appendChild(document.createTextNode(text.slice(last)));
  }
  function sumBullet(text) {
    var row = document.createElement('div');
    row.className = 'ytko-li';
    var dot = document.createElement('span');
    dot.className = 'ytko-dot';
    dot.textContent = '•';
    var tx = document.createElement('div');
    var ci = text.indexOf(': ');
    if (ci > 1 && ci <= 40) {
      var b = document.createElement('span');
      b.className = 'ytko-b';
      b.textContent = text.slice(0, ci + 1);
      tx.appendChild(b);
      sumInline(tx, text.slice(ci + 1));
    } else {
      sumInline(tx, text);
    }
    row.appendChild(dot);
    row.appendChild(tx);
    return row;
  }
  // 캐시된 평문을 유튜브 AI 요약 패널과 같은 문단·글머리표 구조로 그린다.
  function sumRenderBody(box, text) {
    box.textContent = '';
    var raw = String(text || '').trim();
    if (!raw) { box.textContent = '(요약 없음)'; return; }
    var lines = raw.split(/\n/);
    var para = [];
    function flushPara() {
      if (!para.length) return;
      var s = para.join(' ').replace(/\s+/g, ' ').trim();
      para = [];
      if (!s) return;
      var p = document.createElement('div');
      p.className = 'ytko-p';
      if (s.length <= 24 && /:$/.test(s)) {
        var b = document.createElement('span');
        b.className = 'ytko-b';
        b.textContent = s;
        p.appendChild(b);
      } else {
        sumInline(p, s);
      }
      box.appendChild(p);
    }
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i].replace(/\s+$/, '');
      if (!ln.trim()) { flushPara(); continue; }
      var m = ln.match(/^\s*(?:\d+[).]|[-•*·])\s*(.+)$/);
      if (m && m[1]) {
        flushPara();
        box.appendChild(sumBullet(m[1].trim()));
      } else {
        para.push(ln.trim());
      }
    }
    flushPara();
  }

  function sumCardShow() {
    sumCardClose();
    try {
      sumCardCss();
      // 유튜브 youchat 패널과 같은 표면·타이포. 테마(라이트/다크)는 열 때마다 판정한다.
      var dark = true;
      try { dark = document.documentElement.hasAttribute('dark'); } catch (eD) {}
      var C = dark ? {
        bg: '#0f0f0f', fg: '#f1f1f1', fg2: '#aaaaaa', line: 'rgba(255,255,255,0.12)',
        tonal: 'rgba(255,255,255,0.10)', primary: '#f1f1f1', primaryFg: '#0f0f0f', link: '#3ea6ff',
        shadow: '0 16px 48px rgba(0,0,0,0.65)'
      } : {
        bg: '#ffffff', fg: '#0f0f0f', fg2: '#606060', line: 'rgba(0,0,0,0.12)',
        tonal: 'rgba(0,0,0,0.05)', primary: '#0f0f0f', primaryFg: '#ffffff', link: '#065fd4',
        shadow: '0 16px 48px rgba(0,0,0,0.25)'
      };
      var bd = document.createElement('div');
      bd.id = SUM_CARD_ID;
      bd.style.cssText = 'position:fixed;z-index:2147483002;display:flex;flex-direction:column;overflow:hidden;' +
        'max-height:calc(100vh - 16px);' +
        'background:' + C.bg + ';border:1px solid ' + C.line + ';border-radius:12px;' +
        'color:' + C.fg + ';box-shadow:' + C.shadow + ';' +
        'font-family:Roboto,Arial,-apple-system,BlinkMacSystemFont,sans-serif;';
      try { bd.style.setProperty('--ytko-link', C.link); } catch (eV) {}
      if (!sum.rect) sum.rect = sumLoadRect();
      // 창 크기가 바뀌어도 원래 크기로 되돌릴 수 있게, 클램프 전 사각형을 보관한다.
      sum.cardBase = { left: sum.rect.left, top: sum.rect.top, w: sum.rect.w, h: sum.rect.h };
      var r = sumClamp({ left: sum.cardBase.left, top: sum.cardBase.top, w: sum.cardBase.w, h: sum.cardBase.h });
      bd.style.left = r.left + 'px';
      bd.style.top = r.top + 'px';
      bd.style.width = r.w + 'px';
      bd.style.height = r.h + 'px';
      var hd = document.createElement('div');
      hd.style.cssText = 'display:flex;align-items:center;gap:8px;padding:10px 8px 10px 18px;flex:0 0 auto;' +
        'min-height:48px;border-bottom:1px solid ' + C.line + ';';
      var tt = document.createElement('span');
      tt.textContent = 'AI 요약';
      tt.style.cssText = 'flex:1;font-size:18px;font-weight:600;line-height:26px;letter-spacing:0.2px;' +
        'color:' + C.fg + ';';
      var cl = document.createElement('button');
      cl.type = 'button';
      cl.textContent = '✕';
      cl.setAttribute('aria-label', '닫기');
      cl.title = '닫기';
      cl.className = 'ytko-x';
      cl.style.cssText = 'flex:0 0 auto;width:36px;height:36px;padding:0;background:transparent;border:0;' +
        'color:' + C.fg2 + ';border-radius:50%;font-size:20px;line-height:36px;text-align:center;' +
        'cursor:pointer;font-family:inherit;';
      cl.addEventListener('click', function (ev) { ev.stopPropagation(); sumCardClose(); });
      hd.appendChild(tt);
      hd.appendChild(cl);
      var by = document.createElement('div');
      // 유튜브 AI 요약 패널과 같은 본문: 15px/24px, 넉넉한 문단 간격, 글머리표, 링크색 타임스탬프
      // min-height:0 이 없으면 flex 아이템이 내용 높이로 커져 푸터를 카드 밖으로 밀어낼 수 있다.
      by.style.cssText = 'flex:1 1 auto;min-height:0;overflow-y:auto;padding:18px;font-size:15px;line-height:24px;' +
        'letter-spacing:0.2px;color:' + C.fg + ';word-break:break-word;overscroll-behavior:contain;';
      sumRenderBody(by, sum.text);
      var ft = document.createElement('div');
      ft.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;padding:10px 18px 16px;flex:0 0 auto;' +
        'border-top:1px solid ' + C.line + ';';
      var open = document.createElement('button');
      open.textContent = '원본 패널 열기';
      open.style.cssText = 'background:' + C.tonal + ';border:0;color:' + C.fg + ';' +
        'border-radius:18px;padding:9px 16px;font-size:14px;font-weight:500;cursor:pointer;' +
        'font-family:inherit;line-height:20px;';
      open.addEventListener('click', function (ev) {
        ev.stopPropagation();
        sumCardClose();
        sumStart(true);
      });
      var cp = document.createElement('button');
      cp.textContent = '복사';
      cp.style.cssText = 'background:' + C.primary + ';border:0;color:' + C.primaryFg + ';border-radius:18px;' +
        'padding:9px 16px;font-size:14px;font-weight:500;cursor:pointer;font-family:inherit;line-height:20px;';
      cp.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var txt = sum.text || '';
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(txt).then(function () {
              cp.textContent = '복사됨';
              setTimeout(function () { cp.textContent = '복사'; }, 1500);
            }, function () {});
            return;
          }
        } catch (e) {}
        fallbackCopy(txt, function (ok) {
          cp.textContent = ok ? '복사됨' : '실패';
          setTimeout(function () { cp.textContent = '복사'; }, 1500);
        });
      });
      ft.appendChild(open);
      ft.appendChild(cp);
      bd.appendChild(hd);
      bd.appendChild(by);
      bd.appendChild(ft);
      (document.body || document.documentElement).appendChild(bd);
      // 레이아웃 확정 후 본문이 실제로 스크롤되는지 확인용 (푸터가 밀려 사라지는 회귀 감지)
      setTimeout(function () {
        try {
          dbgSub('summary card body=' + by.clientHeight + '/' + by.scrollHeight + ' h=' + bd.style.height +
            ' fs=' + getComputedStyle(by).fontSize);
        } catch (eL) {}
      }, 80);
    } catch (e) {}
  }
  function sumButtonClick() {
    try {
      // yt-navigate-finish를 놓친 경우에도 다른 영상의 요약이 뜨지 않게 마지막 방어
      if (sum.vid && sum.vid !== currentVideoId()) {
        sumStopTimers();
        sumCardClose();
        sum.phase = 'idle';
        sum.vid = '';
        sum.panel = null;
        sum.text = '';
        sum.cands = null;
        sum.candIdx = 0;
      }
      var p = sumPanelOpen();
      var exp = !!p;
      if (exp) {
        if (p.classList.contains('ytko-hidden')) p.classList.remove('ytko-hidden');
        else p.classList.add('ytko-hidden');
        sumSync();
        return;
      }
      if (sum.text) {
        if (document.getElementById(SUM_CARD_ID)) sumCardClose();
        else sumCardShow();
        sumSync();
        return;
      }
      sumStart(false, true);
    } catch (e) {}
  }
  function ensureSumButton() {
    var b = document.getElementById(SUM_BTN_ID);
    if (!cfg.showSumButton) {
      if (b && b.parentNode) b.parentNode.removeChild(b);
      return;
    }
    var isSh = location.pathname.indexOf('/shorts/') === 0;
    var isEmbed = location.pathname.indexOf('/embed/') === 0;
    if (isSh || isEmbed) {
      if (b && b.parentNode) b.parentNode.removeChild(b);
      return;
    }
    var player = getPlayer();
    if (!player) return;
    var hide = false;
    try { hide = !!(player.classList && player.classList.contains('ytp-autohide')); } catch (e0) {}
    if (!b) {
      b = document.createElement('button');
      b.id = SUM_BTN_ID;
      b.textContent = SUM_ICON;
      b.title = 'AI 요약';
      b.style.cssText = OV_BTN_CSS + 'top:' + ovTopFor(3) + ';';
      b.onmouseover = function () { b.style.opacity = '1'; };
      b.onmouseout = function () { b.style.opacity = '0.5'; };
      b.addEventListener('click', function (ev) { ev.stopPropagation(); sumButtonClick(); });
      try {
        player.style.position = 'relative';
        player.appendChild(b);
      } catch (e1) {
        document.documentElement.appendChild(b);
      }
    }
    try {
      b.style.display = hide ? 'none' : '';
    } catch (e2) {}
    sumPaintBtn();
  }

  // ---------- 6. 영화관 모드 자동 ----------
  function enforceTheater() {
    if (!cfg.autoTheater) return;
    try {
      if (location.pathname.indexOf('/shorts/') === 0) return;
      if (location.pathname.indexOf('/embed/') === 0) return;
      // v2.8.8: Safari 네이티브 영상 전체화면도 포함해 모든 전체화면에서 레이아웃을 건드리지 않는다.
      // (전체화면 중 크기 버튼 클릭 → 페이지 폭 기준 재계산 → 영상 축소 버그)
      if (anyFullscreen()) return;
      if (mini.on) return; // 미니 창으로 옮겨 둔 동안에는 유튜브 레이아웃을 건드리지 않는다
      var flexy = document.querySelector('ytd-watch-flexy');
      if (!flexy) return;
      if (flexy.hasAttribute('theater')) return;
      var btn = document.querySelector('.ytp-size-button');
      if (btn) {
        btn.click();
        // 영화관 전환 뒤에도 영상 레이어가 옛 폭에 머무는 경우를 보정한다.
        setTimeout(fitPlayerBox, 700);
        setTimeout(fitPlayerBox, 1800);
      }
    } catch (e) {}
  }
  function ensureWideCookie() {
    try {
      if (document.cookie.indexOf('wide=1') < 0) {
        document.cookie = 'wide=1; path=/; max-age=31536000';
      }
    } catch (e) {}
  }

  // ---------- 7. 미니 플레이어 (v2.8.6) ----------
  // 댓글 보려 스크롤하면 영상이 화면 위로 빠진다. 그때 플레이어를 좌상단에 작게 고정한다.
  // 영상 엘리먼트를 복제하거나 canvas로 합성하면 Safari에서 디코딩·자막 동기화가 깨지므로,
  // 살아있는 #movie_player를 body 직속 host로 옮겨 붙인다(유튜브 자체 미니플레이어와 같은 방식).
  // host를 body에 두는 이유: 플레이어 조상에 걸린 스태킹 컨텍스트(z-index:auto)에 갇히면
  // 뒤에 오는 댓글이 영상 위로 그려진다. body 직속 + z-index면 페이지 콘텐츠 위에 확실히 뜬다.
  var MINI_HOST_ID = 'ytko-mini-host';
  var MINI_SLOT_ID = 'ytko-mini-slot';
  var MINI_CSS_ID = 'ytko-mini-css';
  var MINI_ENTER_GAP = 24; // 플레이어 하단이 뷰포트 위로 이만큼 넘어가면 표시
  var mini = { on: false, h: 0, el: null, parent: null, next: null };

  function dbgMini(msg) {
    try { console.info('[YTMini] ' + msg); } catch (e) {}
    bufLog('[YTMini] ' + msg);
  }
  function miniPipActive() {
    try {
      if (document.pictureInPictureElement) return true;
      if (isPipActuallyActive()) return true;
    } catch (e) {}
    return false;
  }
  // 전체화면(표준 + Safari 네이티브 영상 전체화면) 여부
  function miniFullscreen() { return anyFullscreen(); }
  // 유튜브 자체 미니플레이어가 켜져 있으면 우리 고정과 겹친다
  function miniYtMiniActive() {
    try {
      if (document.querySelector('ytd-miniplayer[active]')) return true;
      var f = document.querySelector('ytd-watch-flexy[miniplayer]');
      if (f) return true;
    } catch (e) {}
    return false;
  }
  // 새로 띄울 조건 (광고 중엔 띄우지 않는다)
  function miniCanEnter() {
    if (!cfg.autoMiniPlayer) return false;
    if (!isWatchPage()) return false; // Shorts·임베드·홈 제외
    if (miniFullscreen()) return false;
    if (miniPipActive()) return false; // 시스템 PiP가 이미 떠 있음
    if (miniYtMiniActive()) return false;
    if (isAdPlaying()) return false;
    return true;
  }
  // 이미 떠 있는 상태 유지 조건 (재생 중 광고로 인해 갑자기 사라지지 않게 광고는 보지 않는다)
  function miniCanStay() {
    if (!cfg.autoMiniPlayer) return false;
    if (!isWatchPage()) return false;
    if (miniFullscreen()) return false;
    if (miniPipActive()) return false;
    if (miniYtMiniActive()) return false;
    return true;
  }
  function miniAnchor() {
    try { return document.getElementById('movie_player'); } catch (e) { return null; }
  }
  function miniHost() {
    var h = document.getElementById(MINI_HOST_ID);
    if (h) return h;
    h = document.createElement('div');
    h.id = MINI_HOST_ID;
    h.setAttribute('aria-hidden', 'true');
    try { document.body.appendChild(h); } catch (e) {
      try { document.documentElement.appendChild(h); } catch (e2) { return null; }
    }
    return h;
  }
  function miniCss() {
    if (document.getElementById(MINI_CSS_ID)) return;
    var st = document.createElement('style');
    st.id = MINI_CSS_ID;
    st.textContent =
      // host는 body 직속 — 페이지 스태킹 컨텍스트에 갇히지 않는다
      '#' + MINI_HOST_ID + '{position:fixed;left:' + cfg.miniLeft + 'px;top:' + cfg.miniTop + 'px;' +
        'width:' + cfg.miniW + 'px;height:' + miniHeight() + 'px;z-index:90000;display:none;' +
        'background:#000;border-radius:10px;overflow:hidden;box-shadow:0 8px 28px rgba(0,0,0,0.6);}' +
      // 옮겨온 플레이어는 host를 꽉 채운다(유튜브 인라인 width/height 무시)
      '#' + MINI_HOST_ID + ' > #movie_player{position:static!important;left:auto!important;top:auto!important;' +
        'right:auto!important;bottom:auto!important;width:100%!important;height:100%!important;' +
        'max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;' +
        'margin:0!important;border-radius:0!important;box-shadow:none!important;}' +
      // 미니 창에서는 영상만 보이게 유튜브 상단 크롬·추천 카드·우리 버튼을 숨긴다
      '#' + MINI_HOST_ID + ' .ytp-chrome-top,' +
      '#' + MINI_HOST_ID + ' .ytp-gradient-top,' +
      '#' + MINI_HOST_ID + ' .ytp-ce-element,' +
      '#' + MINI_HOST_ID + ' .ytp-suggested-action,' +
      '#' + MINI_HOST_ID + ' .ytp-pause-overlay,' +
      '#' + MINI_HOST_ID + ' .ytp-cards-teaser,' +
      '#' + MINI_HOST_ID + ' #yt-pip-subs-btn,' +
      '#' + MINI_HOST_ID + ' #yt-log-copy-btn,' +
      '#' + MINI_HOST_ID + ' #yt-sum-btn,' +
      '#' + MINI_HOST_ID + ' #yt-settings-btn,' +
      '#' + MINI_HOST_ID + ' #yt-data-meter,' +
      '#' + MINI_HOST_ID + ' #yt-sum-grip{display:none!important;}' +
      '#' + MINI_SLOT_ID + '{display:block;width:100%;pointer-events:none;}';
    (document.head || document.documentElement).appendChild(st);
  }
  function miniPoke() {
    // 플레이어를 옮긴 뒤 유튜브가 내부 <video> 크기를 다시 계산하도록 창 resize를 한 번 흘려보낸다.
    // (이걸 안 하면 video가 이전 크기·left 값을 그대로 들고 있어 미니 창에서 잘려 보인다)
    try { window.dispatchEvent(new Event('resize')); } catch (e) {}
  }
  function miniEnter(why) {
    var p = miniAnchor();
    if (!p || mini.on) return;
    var r = p.getBoundingClientRect();
    if (!(r.height > 60)) return; // 아직 레이아웃 전
    miniCss();
    var host = miniHost();
    if (!host) return;
    var parent = p.parentNode;
    var h0 = 0;
    try { h0 = parent ? parent.getBoundingClientRect().height : 0; } catch (eH) {}
    mini.el = p;
    mini.parent = parent;
    mini.next = p.nextSibling;
    // 원래 자리 표시. 유튜브 컨테이너가 높이를 스스로 유지하면 0으로 두고,
    // 플레이어가 빠지며 접히는 경우에만 그 만큼 높이를 준다(이중 여백 방지).
    var slot = null;
    if (parent && parent.nodeType === 1) {
      try {
        slot = document.createElement('div');
        slot.id = MINI_SLOT_ID;
        slot.setAttribute('aria-hidden', 'true');
        slot.style.height = '0px';
        parent.insertBefore(slot, p);
      } catch (eS) { slot = null; }
    }
    host.style.display = 'block';
    try { host.appendChild(p); } catch (eM) {
      host.style.display = 'none';
      if (slot && slot.parentNode) slot.parentNode.removeChild(slot);
      mini.el = null; mini.parent = null; mini.next = null;
      return;
    }
    if (slot && parent && h0 > 60) {
      var h1 = 0;
      try { h1 = parent.getBoundingClientRect().height; } catch (eH2) { h1 = h0; }
      var gap = Math.round(h0 - h1);
      if (gap > 8) {
        try { slot.style.height = gap + 'px'; } catch (e4) {}
      }
    }
    mini.on = true;
    mini.h = Math.round(r.height); // 원래 높이(자리 판정용)
    miniPoke();
    var hr = host.getBoundingClientRect();
    dbgMini('enter why=' + why + ' was=' + Math.round(r.top) + ',' + Math.round(r.bottom) + ' h=' + Math.round(r.height) +
      ' host=' + Math.round(hr.left) + ',' + Math.round(hr.top) + ' ' + Math.round(hr.width) + 'x' + Math.round(hr.height) +
      ' vp=' + window.innerWidth + 'x' + window.innerHeight);
  }
  function miniExit(why) {
    var p = mini.el || miniAnchor();
    // 플레이어를 원래 부모·원래 순서로 되돌린다
    if (mini.on && p && mini.parent) {
      try {
        var nx = (mini.next && mini.next.parentNode === mini.parent) ? mini.next : null;
        mini.parent.insertBefore(p, nx);
      } catch (e0) {}
    }
    try {
      var host = document.getElementById(MINI_HOST_ID);
      if (host) host.style.display = 'none';
    } catch (e1) {}
    try {
      var slot = document.getElementById(MINI_SLOT_ID);
      if (slot && slot.parentNode) slot.parentNode.removeChild(slot);
    } catch (e2) {}
    mini.el = null; mini.parent = null; mini.next = null;
    if (!mini.on) return;
    mini.on = false;
    miniPoke(); // 원래 자리로 돌아간 뒤 내부 video 크기 복원
    dbgMini('exit why=' + why);
  }
  function miniSync() {
    try {
      if (!cfg.autoMiniPlayer) return;
      if (!mini.on) {
        if (!miniCanEnter()) return;
        var p = miniAnchor();
        if (!p) return;
        var r = p.getBoundingClientRect();
        if (r.height < 60) return;
        if (r.bottom > MINI_ENTER_GAP) return; // 아직 화면에 남아 있음
        if ((window.pageYOffset || 0) < 80) return; // 실제로 스크롤한 상태만
        miniEnter('scroll');
        return;
      }
      if (!miniCanStay()) { miniExit('ineligible'); return; }
      var host = document.getElementById(MINI_HOST_ID);
      if (!mini.el || !document.contains(mini.el) || !host || mini.el.parentNode !== host) {
        miniExit('anchor-lost'); return;
      }
      var slot = document.getElementById(MINI_SLOT_ID);
      if (!slot) { miniExit('slot-lost'); return; }
      // 원래 자리(slot 상단 + 원래 높이)가 다시 화면에 걸리면 원위치.
      // slot은 높이 0일 수 있으므로(컨테이너가 스스로 높이를 유지하는 경우) 저장한 높이로 하단을 계산한다.
      var sr = slot.getBoundingClientRect();
      var bottom = sr.top + (mini.h || 0);
      if (bottom > MINI_ENTER_GAP) miniExit('scroll-back');
    } catch (e) {}
  }
  var miniRaf = 0;
  function miniSchedule() {
    try {
      if (miniRaf) return;
      miniRaf = window.requestAnimationFrame(function () { miniRaf = 0; miniSync(); });
    } catch (e) { miniSync(); }
  }

  // ---------- 8. 데이터 절약 · 시청 편의 (v2.8.8) ----------
  // 광고 감지는 원래 자막·화질·미터 로직을 잠시 멈추는 용도만 썼다.
  // v2.8.18 예외: 플레이어 좌하단 제휴 상품 카드(hideProductCard)를 CSS로 숨긴다.
  // v2.8.29: Shorts 영상 위 제휴 상품 쇼핑 스티커까지 같은 토글에 포함한다.
  // v2.8.30: 시청 페이지 플레이어 좌하단 알약형 '제품 보기' 배지(.ytp-suggested-action-badge-expanded)도 포함한다.
  // v2.8.19 예외: 스폰서 표시·피드 카드 숨김 + SponsorBlock 구간 건너뛰기.
  // v2.8.22 예외 확대: YouTube 광고 스킵·음소거/고배속·광고 슬롯 숨김까지 승인 범위다
  // (AGENTS.local.md §6.1). 네트워크 수준 광고 차단은 하지 않는다 — Safari 콘텐츠 차단기 영역.
  var DS_CSS_ID = 'ytko-ds-css';
  var DS_METER_ID = 'yt-data-meter';
  var RATE_KEY = 'ytTweaks.rate.v1';
  var VOL_KEY = 'ytTweaks.vol.v1';
  var dsObs = null, dsScanTimer = 0, dsLastScan = 0, dsInited = false;
  var dsMeter = { vid: '', mb: 0, total: 0, el: null };
  var dsSlow = { t: [], cool: 0 };
  var dsAb = { a: 0, b: 0, hasA: false };
  var dsMediaVid = '';
  var dsFsPrev = false, dsFitFails = 0, dsFitTry = 0, dsFitLastLog = 0, dsFitLast = 0;
  var dsFillLast = 0;
  var dsGapLast = 0;
  var dsOrig = { vid: '' };
  var dsToastTimer = 0;

  function dsLog(msg) {
    try { console.info('[YTData] ' + msg); } catch (e) {}
    bufLog('[YTData] ' + msg);
  }
  function dsFitLog(msg) {
    try { console.info('[YTFit] ' + msg); } catch (e) {}
    bufLog('[YTFit] ' + msg);
  }
  // 데이터 절약 마스터 게이트. 정보·시청 편의 항목은 마스터와 무관하게 동작한다.
  function dsOn(key) {
    if (!cfg[key]) return false;
    var gated = {
      blockPreviews: 1, lowThumbs: 1, noAutoplay: 1, hideRelated: 1, hideEndScreens: 1,
      hideShorts: 1, slimFeed: 1, bgQuality: 1, slowGuard: 1
    };
    if (gated[key] && !cfg.dataSaver) return false;
    return true;
  }
  // 숨김은 CSS로 처리하고, 설정이 꺼지면 규칙 자체가 사라진다.
  function dsCss() {
    var st = document.getElementById(DS_CSS_ID);
    if (!st) {
      try {
        st = document.createElement('style');
        st.id = DS_CSS_ID;
        (document.head || document.documentElement).appendChild(st);
      } catch (e) { return; }
    }
    var css = '';
    if (dsOn('hideRelated')) {
      css += 'ytd-watch-flexy #secondary,ytd-watch-flexy #related{display:none!important;}';
    }
    // v2.8.13: 라이브 채팅 보기/가리기 — 채팅 패널만 숨기고 관련 영상은 유지한다.
    // 전체화면 채팅도 같은 ytd-watch-flexy 안의 ytd-live-chat-frame이라 함께 숨는다.
    // (/live_chat 단독 창은 ytd-watch-flexy가 없어 영향받지 않는다.)
    if (cfg.hideLiveChat) {
      css += 'ytd-watch-flexy #chat,ytd-watch-flexy #chat-container,' +
        'ytd-watch-flexy ytd-live-chat-frame{display:none!important;}';
    }
    // v2.8.18: 플레이어 좌하단 제휴 상품 카드(썸네일 + 상품명 + 보기 + ⋮ + '수수료 지급') 가리기.
    // 2026-11 기준 새 UI는 카드가 #movie_player 밖에 있다:
    //   ytd-watch-flexy #shopping-timely-shelf > yt-shopping-timely-shelf-content-view-model
    //   (플레이어 위에 겹칠 때는 div.ytp-timely-shelf-overlay 로 감싼다)
    // 구 UI는 .ytp-featured-product 이므로 둘 다 넣어 A/B 양쪽을 덮는다.
    // 카드 전용 id/클래스만 쓰고, 같은 .ytp-suggested-action-badge 계열을 쓰는 AI 요약 버튼은
    // 건드리지 않는다. 영상에 카드가 없으면 규칙이 그냥 무시된다.
    if (cfg.hideProductCard) {
      // v2.8.29: Shorts는 영상 위 #sticker-layer > yt-overlay-sticker >
      // .ytOverlayProductStickerHost(제품 이미지 + 쇼핑하기) 구조다.
      // yt-overlay-sticker 자체는 다른 스티커도 감쌀 수 있어 상품 스티커 자손이 있을 때만 숨긴다.
      // v2.8.30: 접힌 알약형 '제품 보기'(View products) 배지는 .ytp-suggested-action-badge-expanded다.
      // AI 요약 버튼은 .ytp-suggested-action 계열이라 이 클래스에는 매칭되지 않는다.
      css += '#shopping-timely-shelf,.ytp-timely-shelf-overlay,' +
        'yt-shopping-timely-shelf-content-view-model.ytShoppingTimelyShelfContentViewModelPlayerHost,' +
        '.ytp-featured-product,' +
        '.ytp-suggested-action-badge-expanded,' +
        '.ytOverlayProductStickerHost,' +
        'yt-overlay-sticker:has(.ytOverlayProductStickerHost),' +
        'yt-overlay-sticker:has(yt-product-sticker-view-model),' +
        'yt-product-sticker-view-model,yt-product-sticker-action,' +
        'ytd-reel-shopping-shelf-renderer{display:none!important;}';
    }
    // v2.8.19: 플레이어 '유료 광고 포함' 배지 — 컨테이너째 숨긴다.
    if (cfg.hidePaidPromotion) {
      css += '.ytp-paid-content-overlay,.ytp-paid-content-overlay-container{display:none!important;}';
    }
    // v2.8.22: YouTube 광고 슬롯·배너 숨김. 재생 중인 광고 영상은 adTick이 스킵/고배속한다.
    // 플레이어 오버레이 전체(.ytp-ad-player-overlay)는 숨기지 않는다 — 스킵 버튼이 그 안에 있다.
    // v2.8.33: 마스터 + adHideSlots 옵션을 모두 켰을 때만 적용한다.
    if (cfg.blockYtAds && cfg.adHideSlots) {
      css += '#masthead-ad,#player-ads,.ytp-ad-overlay-container,.ytp-ad-image-overlay,' +
        '.ytp-ad-text-overlay,.ytp-ad-slot,.ytp-ad-overlay-slot,' +
        // v2.8.23: 2024+ 신형 플레이어 광고 레이어(좌하단 광고 정보·채널 카드·CTA).
        // `.ytp-ad-player-overlay-layout` 전체와 스킵 버튼 컨테이너는 숨기지 않는다.
        '.ytp-ad-player-overlay-layout__ad-info-container,' +
        '.ytp-ad-player-overlay-layout__player-card-container,' +
        '.ytp-ad-player-overlay-layout__ad-disclosure-banner-container,' +
        '.ytp-ad-player-overlay-layout__action-button-container,' +
        '.ytp-ad-player-overlay-flyout-cta,' +
        'ytd-ad-slot-renderer,ytd-in-feed-ad-layout-renderer,' +
        'ytd-promoted-sparkles-web-renderer,ytd-promoted-video-renderer,' +
        'ytd-compact-promoted-video-renderer,ytd-display-ad-renderer,' +
        'ytd-banner-promo-renderer,ytd-companion-slot-renderer,' +
        // v2.8.31: 시청 페이지 오른쪽 액션 컴패니언 광고 카드(예: Google Antigravity).
        'ytd-action-companion-ad-renderer,yt-action-companion-ad-renderer,' +
        'ytd-rich-item-renderer:has(ytd-display-ad-renderer),' +
        'ytd-rich-item-renderer:has(ytd-ad-slot-renderer){display:none!important;}';
    }
    // v2.8.19: 피드·검색·관련 영상의 스폰서 카드. 일반 광고 슬롯이 아니라
    // '스폰서' 라벨이 붙는 인피드 카드 계열만 덮는다.
    // v2.8.20: 시청 페이지 오른쪽의 '스폰서 · 광고주' 디스플레이 카드
    // (배너 이미지 + 구매하기)가 ytd-display-ad-renderer 로 그려져 목록에서 빠져 있었다.
    // v2.8.28: YouTube Premium 가입 유도 카드('YouTube 추천'·'₩0에 1개월 체험하기')와
    // 왼쪽 '프리미엄으로 가입하세요' 프롬프트. 새 피드 카드는 yt-lockup-view-model 안 이미지
    // 링크가 /premium?... 로 시작하고, 가이드·배너·mealbar 계열은 전용 태그로 그려진다.
    if (cfg.hideSponsoredCards) {
      css += 'ytd-ad-slot-renderer,ytd-in-feed-ad-layout-renderer,' +
        'ytd-promoted-sparkles-web-renderer,ytd-promoted-video-renderer,' +
        'ytd-compact-promoted-video-renderer,ytd-display-ad-renderer,' +
        'ytd-banner-promo-renderer,ytd-companion-slot-renderer,' +
        'yt-lockup-view-model.ytLockupViewModelWrapper:has(> div.ytLockupViewModelHost > a.ytLockupViewModelContentImage[href^="/premium?"]),' +
        'yt-lockup-view-model:has(a[href^="/premium?"]),' +
        'yt-lockup-view-model:has(a[href^="/premium"]),' +
        'yt-lockup-view-model:has(a[href*="youtube.com/premium"]),' +
        'ytd-rich-item-renderer:has(a[href^="/premium?"]),' +
        'ytd-rich-item-renderer:has(a[href^="/premium"]),' +
        'ytd-rich-item-renderer:has(a[href*="youtube.com/premium"]),' +
        'ytd-rich-section-renderer:has(a[href^="/premium?"]),' +
        'ytd-rich-section-renderer:has(a[href^="/premium"]),' +
        'ytd-rich-section-renderer:has(a[href*="youtube.com/premium"]),' +
        'yt-premium-spotlight-banner-renderer,ytd-premium-browse-footer-renderer,' +
        'ytd-statement-banner-renderer,ytd-brand-video-shelf-renderer,ytd-brand-video-singleton-renderer,' +
        'yt-mealbar-promo-renderer,.yt-mealbar-promo-renderer,ytd-mealbar-promo-renderer,' +
        'ytd-popup-container ytd-mealbar-promo-renderer,' +
        'ytd-guide-signin-promo-renderer,.ytd-guide-signin-promo-renderer,yt-guide-signin-promo-view-model,' +
        'ytd-guide-entry-renderer:has(ytd-guide-signin-promo-renderer),' +
        'ytd-guide-entry-renderer:has(a[href^="/premium"]),' +
        'ytd-mini-guide-entry-renderer:has(a[href^="/premium"]),' +
        'yt-guide-entry-view-model:has(a[href^="/premium"]),' +
        'ytd-rich-item-renderer:has(ytd-display-ad-renderer),' +
        'ytd-rich-item-renderer:has(ytd-ad-slot-renderer){display:none!important;}';
    }
    if (dsOn('hideEndScreens')) {
      // v2.8.9: 새 UI 종료 화면은 .ytp-fullscreen-grid 안에 추천 그리드로 그려진다.
      // 구형 .html5-endscreen만 숨기면 스크린샷처럼 영상 끝 추천 그리드가 남는다.
      css += '.ytp-ce-element,.ytp-cards-teaser,.html5-endscreen,.ytp-endscreen-content,' +
        '.ytp-fullscreen-grid,.ytp-more-videos-button,.ytp-suggested-action,.ytp-pause-overlay{display:none!important;}';
    }
    if (dsOn('hideShorts')) {
      css += 'ytd-reel-shelf-renderer,ytd-rich-shelf-renderer[is-shorts],' +
        'ytd-guide-entry-renderer:has(a[href="/shorts"]),' +
        'ytd-mini-guide-entry-renderer[aria-label="Shorts"]{display:none!important;}';
    }
    if (dsOn('slimFeed')) {
      css += 'ytd-rich-section-renderer:has(ytd-radio-renderer),' +
        'ytd-rich-section-renderer:has(ytd-playlist-renderer){display:none!important;}';
    }
    if (dsOn('blockPreviews')) {
      css += 'ytd-video-preview,#video-preview{display:none!important;}';
    }
    // v2.8.9: 자막 위치 — 유튜브는 매 자막마다 left:50%/margin-left:-W/2를 다시 쓴다.
    // v2.8.25: 가로를 '왼쪽 끝 기준'으로 바꾼다. left:X% + width:auto(내용 폭) +
    // max-width:(100-X)%면 왼쪽 끝이 정확히 X%가 되고, 긴 자막은 오른쪽 끝에서 줄바꿈된다.
    // (기존 margin-left: X% 방식은 50%+X에서 시작해 오른쪽이 잘렸다.)
    var capB = Number(cfg.captionBottom), capL = Number(cfg.captionLeft);
    if (isFinite(capB) && capB > 0) {
      css += '.caption-window.ytp-caption-window-bottom{bottom:' + capB + '%!important;margin-bottom:0!important;}';
    }
    if (isFinite(capL) && capL > 0) {
      css += '.caption-window.ytp-caption-window-bottom{left:' + capL + '%!important;right:auto!important;' +
        'width:auto!important;max-width:' + Math.max(10, 100 - capL) + '%!important;' +
        'margin-left:0!important;text-align:left!important;}';
    }
    // v2.8.25: 드래그 미리보기 — 인라인 스타일을 건드리지 않고 translate 변수로만 움직인다.
    // mouseup 뒤 클래스를 빼면 위 정식 규칙(또는 0일 때 YouTube 기본값)으로 돌아간다.
    css += 'html.ytcap-drag .caption-window.ytp-caption-window-bottom{' +
      'transform:translate(var(--ytcap-dx,0px),var(--ytcap-dy,0px))!important;' +
      'transition:none!important;cursor:grabbing!important;}';
    try { st.textContent = css; } catch (e2) {}
    if (!dsOn('blockPreviews')) {
      try {
        var hs = document.querySelectorAll('#video-preview, ytd-video-preview');
        for (var i = 0; i < hs.length; i++) { try { hs[i].style.display = ''; } catch (e3) {} }
      } catch (e4) {}
    }
  }

  // (1) 호버 미리보기 차단 — 유튜브가 미리보기 플레이어를 만들 때 보내는 커스텀 이벤트를 끊는다.
  function dsPreviewInit() {
    try {
      var evs = ['yt-open-video-preview-action', 'yt-video-preview-action'];
      for (var i = 0; i < evs.length; i++) {
        (function (name) {
          window.addEventListener(name, function (e) {
            if (!dsOn('blockPreviews')) return;
            try { e.stopImmediatePropagation(); } catch (e0) {}
            try { e.preventDefault(); } catch (e1) {}
          }, true);
        })(evs[i]);
      }
    } catch (e) {}
  }
  // 이미 만들어진 미리보기 플레이어는 즉시 멈추고 숨긴다(이미 받은 바이트는 되돌릴 수 없음).
  function dsKillPreviews() {
    if (!dsOn('blockPreviews')) return;
    try {
      var vs = document.querySelectorAll(
        '#video-preview video,ytd-video-preview video,.inline-preview-player video,.ytp-inline-preview-mode video');
      for (var i = 0; i < vs.length; i++) {
        var v = vs[i];
        try { if (!v.paused) v.pause(); } catch (e0) {}
        try { v.muted = true; } catch (e1) {}
      }
      var hs = document.querySelectorAll('#video-preview,ytd-video-preview');
      for (var j = 0; j < hs.length; j++) {
        try { if (hs[j].style.display !== 'none') hs[j].style.display = 'none'; } catch (e2) {}
      }
    } catch (e) {}
  }

  // (2) 썸네일 저해상도 — i.ytimg.com/vi/<id>/hq720.jpg → mqdefault.jpg (320x180)
  function dsThumbUrl(u) {
    if (!u || u.indexOf('i.ytimg.com/vi/') < 0) return u;
    return u.replace(/\/(hqdefault|hq720|maxresdefault|sddefault|mqdefault|default)(\.(?:jpg|jpeg|webp|png))/i, '/mqdefault$2');
  }
  function dsThumbImg(img) {
    try {
      var src = img.getAttribute('src') || '';
      var ns = dsThumbUrl(src);
      if (ns !== src) img.setAttribute('src', ns);
      var ss = img.getAttribute('srcset');
      if (ss && ss.indexOf('i.ytimg.com/vi/') >= 0) {
        var parts = ss.split(','), changed = false;
        for (var i = 0; i < parts.length; i++) {
          var piece = parts[i].replace(/^\s+|\s+$/g, '');
          if (!piece) continue;
          var sp = piece.lastIndexOf(' ');
          var url = sp > 0 ? piece.slice(0, sp) : piece;
          var tail = sp > 0 ? piece.slice(sp) : '';
          var nu = dsThumbUrl(url);
          if (nu !== url) { parts[i] = nu + tail; changed = true; }
        }
        if (changed) img.setAttribute('srcset', parts.join(','));
      }
    } catch (e) {}
  }
  function dsThumbs() {
    if (!dsOn('lowThumbs')) return;
    try {
      var imgs = document.querySelectorAll(
        'img[src*="i.ytimg.com/vi/"][src*="hqdefault"],img[src*="i.ytimg.com/vi/"][src*="hq720"],' +
        'img[src*="i.ytimg.com/vi/"][src*="maxresdefault"],img[src*="i.ytimg.com/vi/"][src*="sddefault"],' +
        'img[srcset*="i.ytimg.com/vi/"][srcset*="hqdefault"],img[srcset*="i.ytimg.com/vi/"][srcset*="hq720"],' +
        'img[srcset*="i.ytimg.com/vi/"][srcset*="maxresdefault"],img[srcset*="i.ytimg.com/vi/"][srcset*="sddefault"]');
      for (var i = 0; i < imgs.length; i++) dsThumbImg(imgs[i]);
    } catch (e) {}
  }

  // (3) 다음 영상 자동재생 끄기 — 유튜브 자체 토글을 끈 상태로 유지한다(강제로 켜지 않음).
  function dsAutoplay() {
    if (!dsOn('noAutoplay')) return;
    try {
      var b = document.querySelector('.ytp-autonav-toggle-button');
      if (b && b.getAttribute('aria-checked') === 'true') b.click();
    } catch (e) {}
  }

  // (4) Shorts → 일반 플레이어
  function dsShortsRedirect() {
    if (!cfg.shortsToWatch) return;
    try {
      var m = location.pathname.match(/^\/shorts\/([A-Za-z0-9_-]{6,})/);
      if (m) location.replace('/watch?v=' + m[1]);
    } catch (e) {}
  }

  // (5) 백그라운드 화질 강등 — PiP·전체화면에서는 건드리지 않는다.
  function dsVisibility() {
    try {
      if (!dsOn('bgQuality')) {
        if (bgqActive) { bgqActive = false; enforceQuality(); }
        return;
      }
      if (bgqActive && miniPipActive()) { bgqActive = false; enforceQuality(); return; }
      if (document.hidden) {
        if (!bgqActive && !miniPipActive() && !anyFullscreen()) {
          bgqActive = true;
          dsLog('bg 144p');
          enforceQuality();
        }
      } else if (bgqActive) {
        bgqActive = false;
        dsLog('bg restore ' + cfg.targetHeight + 'p');
        enforceQuality();
      }
    } catch (e) {}
  }

  // (6) 버퍼링 반복 시 자동 강등 (90초 안 3회 → 144p, 3분 쿨다운)
  // v2.8.11: Safari는 정상 재생 중에도 stalled를 자주 보낸다(세그먼트 전환 등).
  // stalled는 버리고, 같은 정지의 중복·재생 10초 이전·화질 전환 직후 3초는 세지 않는다.
  // 실제 강등은 재생 중이 아닐 때(일시정지 또는 다음 영상 시작) 적용된다.
  function dsSlowEvent(kind) {
    if (!dsOn('slowGuard')) return;
    if (kind === 'stalled') return;
    var v = getVideo();
    if (!v || v.currentTime < 10) return;
    var now = Date.now();
    if (now - dsSlow.cool < 180000) return;
    if (dsSlow.t.length && now - dsSlow.t[dsSlow.t.length - 1] < 5000) return;
    if (now - qTryAt < 3000) return;
    dsSlow.t.push(now);
    while (dsSlow.t.length && now - dsSlow.t[0] > 90000) dsSlow.t.shift();
    if (dsSlow.t.length >= 3 && slowCap !== 144) {
      slowCap = 144;
      dsSlow.cool = now;
      dsSlow.t = [];
      dsLog('slow guard 144p');
      enforceQuality();
      dsToast('버퍼링이 잦아 144p로 낮춥니다');
    }
  }

  // (7) 데이터 사용량 미터 — 화질 비트레이트 표로 추정한다(정확값 아님).
  function dsBitrate(h) {
    if (h >= 2160) return 20000;
    if (h >= 1440) return 8000;
    if (h >= 1080) return 5000;
    if (h >= 720) return 2500;
    if (h >= 480) return 1000;
    if (h >= 360) return 700;
    if (h >= 240) return 300;
    return 100;
  }
  function dsMeterSync() {
    var el = document.getElementById(DS_METER_ID);
    var on = dsOn('dataMeter');
    var skip = location.pathname.indexOf('/shorts/') === 0 || location.pathname.indexOf('/embed/') === 0;
    if (!on || skip) {
      if (el && el.parentNode) el.parentNode.removeChild(el);
      dsMeter.el = null;
      return;
    }
    var p = document.getElementById('movie_player');
    if (!p) return;
    try {
      if (window.getComputedStyle && getComputedStyle(p).position === 'static') p.style.position = 'relative';
    } catch (eP0) {}
    if (!el || !document.contains(el)) {
      try {
        el = document.createElement('div');
        el.id = DS_METER_ID;
        el.style.cssText = 'position:absolute;right:12px;bottom:110px;z-index:9999;' +
          'background:rgba(0,0,0,0.55);color:#fff;border:1px solid rgba(255,255,255,0.18);' +
          'border-radius:7px;padding:2px 7px;font-size:11px;line-height:1.5;font-weight:600;' +
          'pointer-events:none;opacity:0.55;';
        p.appendChild(el);
      } catch (e) { return; }
      dsMeter.el = el;
    }
    try {
      var vid = currentVideoId();
      if (vid && vid !== dsMeter.vid) { dsMeter.vid = vid; dsMeter.mb = 0; }
      el.textContent = '≈ ' + dsMeter.mb.toFixed(1) + ' MB';
      el.title = '이 영상 추정 사용량 (화질·재생시간 기준, 정확값 아님) · 이번 페이지 ' +
        dsMeter.total.toFixed(1) + ' MB';
    } catch (e2) {}
  }
  function dsMeterTick() {
    if (!dsOn('dataMeter')) return;
    var v = getVideo();
    if (!v || v.paused || v.seeking || isAdPlaying()) return;
    var h = 0;
    try { h = v.videoHeight || 0; } catch (e) {}
    if (!h) return;
    var inc = dsBitrate(h) / 8 / 1024; // kbps → MB/s
    dsMeter.mb += inc;
    dsMeter.total += inc;
    try {
      var el = dsMeter.el || document.getElementById(DS_METER_ID);
      if (el) el.textContent = '≈ ' + dsMeter.mb.toFixed(1) + ' MB';
    } catch (e2) {}
  }

  // (8) 재생 속도·볼륨 기억
  function dsStoreGet(k) {
    try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; }
  }
  function dsStoreSet(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  function dsSaveRate() {
    if (!cfg.rememberRate) return;
    if (isAdPlaying()) return; // 광고 고배속을 사용자 속도로 저장하지 않는다
    var v = getVideo();
    if (!v) return;
    dsStoreSet(RATE_KEY, { r: Math.round(v.playbackRate * 100) / 100 });
  }
  function dsApplyRate() {
    if (!cfg.rememberRate) return;
    if (isAdPlaying()) return; // 광고 중에는 adTick이 배속을 관리한다
    var v = getVideo();
    if (!v) return;
    var s = dsStoreGet(RATE_KEY);
    if (!s || !isFinite(s.r)) return;
    var r = Math.min(4, Math.max(0.25, Number(s.r)));
    if (Math.abs(v.playbackRate - r) < 0.01) return;
    try { v.playbackRate = r; } catch (e) {}
  }
  function dsSaveVolume() {
    if (!cfg.rememberVolume) return;
    if (isAdPlaying()) return; // 광고 음소거를 사용자 볼륨으로 저장하지 않는다
    var v = getVideo();
    if (!v) return;
    dsStoreSet(VOL_KEY, { v: Math.round(v.volume * 100) / 100, m: !!v.muted });
  }
  function dsApplyVolume() {
    if (!cfg.rememberVolume) return;
    if (isAdPlaying()) return; // 광고 중에는 adTick이 음소거를 관리한다
    var v = getVideo();
    if (!v) return;
    var s = dsStoreGet(VOL_KEY);
    if (!s) return;
    try {
      if (isFinite(s.v)) v.volume = Math.min(1, Math.max(0, Number(s.v)));
      if (typeof s.m === 'boolean') v.muted = s.m;
    } catch (e) {}
  }
  function dsMediaTick() {
    var v = getVideo();
    if (!v) return;
    var vid = currentVideoId() || (v.currentSrc ? String(v.currentSrc).slice(-24) : '');
    if (vid && vid !== dsMediaVid) {
      dsMediaVid = vid;
      dsAb.a = 0; dsAb.b = 0; dsAb.hasA = false;
      dsApplyRate();
      dsApplyVolume();
    }
    if (vid) sbEnsure(vid);
  }

  // ---------- 8.1 스폰서 구간 건너뛰기 (v2.8.19) ----------
  // SponsorBlock 공개 API로 영상별 스폰서 구간을 1회 조회한다.
  // 광고 차단이 아니라 영상에 표시된 스폰서 구간을 건너뛰는 기능이다(AGENTS.local.md §6.1 예외).
  var SB_API = 'https://sponsor.ajay.app/api/skipSegments';
  var SB_CATS = ['sponsor'];
  var sb = { vid: '', segs: null, loading: false };
  var sbLast = { end: -1, at: 0 };
  var sbBound = false;

  function sbReset() {
    sb.vid = ''; sb.segs = null; sb.loading = false;
    sbLast.end = -1; sbLast.at = 0;
  }
  // categories를 지정하면 [{videoID, segments:[...]}] 형태로 온다. 둘 다 받아 정규화한다.
  // mute 액션이 걸린 구간은 소리만 줄이는 용도라 건너뛰지 않는다.
  function sbCollect(data) {
    var out = [], i, j, arr, s;
    if (!data || !data.length) return out;
    for (i = 0; i < data.length; i++) {
      arr = data[i] && data[i].segments;
      if (arr && arr.length) {
        for (j = 0; j < arr.length; j++) {
          s = arr[j];
          if (s && s.segment && s.segment.length === 2 &&
              (!s.actionType || s.actionType === 'skip')) out.push(s);
        }
      } else if (data[i] && data[i].segment && data[i].segment.length === 2 &&
                 (!data[i].actionType || data[i].actionType === 'skip')) {
        out.push(data[i]);
      }
    }
    out.sort(function (a, b) { return a.segment[0] - b.segment[0]; });
    return out;
  }
  function sbEnsure(vid) {
    // v2.8.20: 홈·검색처럼 영상 ID가 없는 페이지에서 currentVideoId() 폴백(location.href)이
    // URL을 그대로 videoID로 보내던 것을 막는다.
    if (!cfg.skipSponsor || !vid || !hasVideoId()) return;
    if (sb.vid === vid && (sb.loading || sb.segs)) return;
    sb.vid = vid; sb.segs = null; sb.loading = true;
    var url = SB_API + '?videoID=' + encodeURIComponent(vid) +
      '&categories=' + encodeURIComponent(JSON.stringify(SB_CATS));
    try {
      fetch(url, { credentials: 'omit' }).then(function (res) {
        if (res.status === 404) return []; // DB에 없는 영상 = 스폰서 구간 없음
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      }).then(function (data) {
        if (sb.vid !== vid) return;
        sb.segs = sbCollect(data);
        sb.loading = false;
        dsLog('SB ' + vid + ' 스폰서 구간 ' + sb.segs.length + '개');
      }).catch(function (err) {
        if (sb.vid !== vid) return;
        sb.segs = [];
        sb.loading = false;
        dsLog('SB 조회 실패: ' + (err && err.message ? err.message : err));
      });
    } catch (e) {
      sb.segs = [];
      sb.loading = false;
      dsLog('SB 조회 예외: ' + (e && e.message ? e.message : e));
    }
  }
  function sbTick(v) {
    if (!cfg.skipSponsor || !v || !sb.segs || !sb.segs.length) return;
    if (isAdPlaying()) return;
    var t = v.currentTime;
    for (var i = 0; i < sb.segs.length; i++) {
      var a = sb.segs[i].segment[0], b = sb.segs[i].segment[1];
      if (!(t >= a && t < b - 0.4)) continue;
      // 같은 끝점으로 3초 안에 반복 점프하지 않는다(시킹 루프 방지).
      if (b === sbLast.end && Date.now() - sbLast.at < 3000) return;
      sbLast.end = b; sbLast.at = Date.now();
      try { v.currentTime = b; } catch (e) { return; }
      dsToast('스폰서 구간 건너뜀');
      dsLog('SB skip ' + a.toFixed(1) + 's → ' + b.toFixed(1) + 's');
      return;
    }
  }
  function sbBind() {
    if (sbBound) return;
    try {
      document.addEventListener('timeupdate', function (e) {
        var v = e.target;
        if (!v || v.tagName !== 'VIDEO') return;
        sbTick(v);
      }, true);
      sbBound = true;
    } catch (e) {}
  }

  function dsRateKey(e) {
    if (!cfg.rateKeys || !e.altKey || e.ctrlKey || e.metaKey) return false;
    var code = e.code || '';
    if (code !== 'BracketLeft' && code !== 'BracketRight') return false;
    var v = getVideo();
    if (!v) return false;
    var r = Math.round((v.playbackRate + (code === 'BracketRight' ? 0.1 : -0.1)) * 10) / 10;
    r = Math.min(4, Math.max(0.25, r));
    try { v.playbackRate = r; } catch (e2) { return false; }
    dsSaveRate();
    dsToast('속도 ' + r.toFixed(1) + '×');
    e.preventDefault();
    e.stopPropagation();
    return true;
  }

  // (9) A-B 구간 반복 — Alt+A 시작 · Alt+B 끝 · Alt+X 해제
  function dsAbKey(e) {
    if (!cfg.abLoop || !e.altKey || e.ctrlKey || e.metaKey) return false;
    var code = e.code || '';
    if (code !== 'KeyA' && code !== 'KeyB' && code !== 'KeyX') return false;
    var v = getVideo();
    if (!v) return false;
    if (code === 'KeyA') {
      dsAb.a = v.currentTime;
      dsAb.hasA = true;
      if (dsAb.b && dsAb.b <= dsAb.a + 0.3) dsAb.b = 0;
      dsToast('A ' + dsAb.a.toFixed(1) + 's');
    } else if (code === 'KeyB') {
      if (!dsAb.hasA) { dsToast('먼저 Alt+A로 시작 지점을 잡으세요'); return true; }
      dsAb.b = v.currentTime;
      if (dsAb.b <= dsAb.a + 0.3) { dsAb.b = 0; dsToast('B는 A보다 0.3초 이상 뒤여야 합니다'); }
      else dsToast('A-B ' + dsAb.a.toFixed(1) + ' – ' + dsAb.b.toFixed(1) + 's');
    } else {
      dsAb.a = 0; dsAb.b = 0; dsAb.hasA = false; dsToast('A-B 해제');
    }
    e.preventDefault();
    e.stopPropagation();
    return true;
  }
  function dsAbTick() {
    if (!cfg.abLoop || !dsAb.hasA || !dsAb.b) return;
    var v = getVideo();
    if (!v) return;
    if (v.currentTime >= dsAb.b - 0.05) {
      try { v.currentTime = dsAb.a; } catch (e) {}
    }
  }

  // (10) 원본 오디오 강제 — defaultAudioTrackIndex로 원본 트랙을 찾아 setAudioTrack.
  function dsTrackId(t) {
    if (!t) return '';
    try { if (t.id) return String(t.id); } catch (e) {}
    try { var li = t.getLanguageInfo && t.getLanguageInfo(); if (li && li.id) return String(li.id); } catch (e2) {}
    return '';
  }
  function dsOrigId(p) {
    try {
      var resp = p.getPlayerResponse && p.getPlayerResponse();
      var r = resp && resp.captions && resp.captions.playerCaptionsTracklistRenderer;
      if (!r) return '';
      var idx = r.defaultAudioTrackIndex, at = r.audioTracks;
      if (!at || !at.length || idx === undefined || idx === null) return '';
      return String((at[idx] && at[idx].audioTrackId) || '');
    } catch (e) { return ''; }
  }
  function forceOriginalAudio(force) {
    if (!cfg.origAudio) return;
    var vid = currentVideoId();
    if (!force && dsOrig.vid === vid) return;
    var p = getPlayer();
    if (!p || typeof p.getAvailableAudioTracks !== 'function') return;
    var list = null;
    try { list = p.getAvailableAudioTracks(); } catch (e) { return; }
    if (!list || list.length <= 1) return;
    var want = dsOrigId(p);
    var target = null, i;
    for (i = 0; i < list.length; i++) {
      if (want && dsTrackId(list[i]) === want) { target = list[i]; break; }
    }
    if (!target) {
      for (i = 0; i < list.length; i++) {
        if (list[i] && list[i].isOriginalTrack === true) { target = list[i]; break; }
      }
    }
    if (!target) {
      for (i = 0; i < list.length; i++) {
        var nm = '';
        try { var li = list[i].getLanguageInfo && list[i].getLanguageInfo(); nm = (li && li.name) || ''; } catch (e1) {}
        if (nm && /(원본|original)/i.test(nm) && !/auto|더빙|dubbed/i.test(nm)) { target = list[i]; break; }
      }
    }
    if (!target) return;
    var cur = null;
    try { cur = p.getAudioTrack(); } catch (e2) {}
    var curId = dsTrackId(cur);
    if (want && curId && curId === want) { dsOrig.vid = vid; return; }
    if (target === cur) { dsOrig.vid = vid; return; }
    try {
      p.setAudioTrack(target);
      dsOrig.vid = vid;
      dsLog('orig audio ' + (want || 'name'));
    } catch (e3) {
      dsLog('orig audio fail ' + (e3 && e3.message));
    }
  }

  // (11) 전체화면 판정 + 크기 자동 복구 (v2.8.8 버그 픽스)
  // Safari의 유튜브 전체화면은 <video> 네이티브 전체화면이라 document.fullscreenElement가 null이다.
  function anyFullscreen() {
    try {
      if (document.fullscreenElement) return true;
      if (document.webkitFullscreenElement) return true;
      if (document.webkitCurrentFullScreenElement) return true;
      var v = getVideo();
      if (v && v.webkitDisplayingFullscreen) return true;
      var p = getPlayer();
      if (p && p.classList && p.classList.contains('ytp-fullscreen')) return true;
    } catch (e) {}
    return false;
  }
  function dsClosePanel() {
    var p = null;
    try { p = sumPanelOpen() || sum.panel; } catch (e) {}
    if (!p) return;
    var btn = null;
    try {
      btn = p.querySelector('#visibility-button button,yt-button-shape#visibility-button button,' +
        'button[aria-label="Close"],button[aria-label="닫기"]');
    } catch (e2) {}
    if (btn) {
      try { btn.click(); dsFitLog('summary panel closed'); } catch (e3) {}
    }
  }
  function dsUnpinPanel() {
    var p = null;
    try { p = sum.panel || sumPanelOpen(); } catch (e) {}
    if (!p) return;
    try {
      var props = ['position', 'z-index', 'max-height', 'left', 'top', 'width', 'height'];
      for (var i = 0; i < props.length; i++) p.style.removeProperty(props[i]);
    } catch (e2) {}
    try { sum.panel = null; } catch (e3) {}
  }
  function dsFsChanged(entering) {
    var v = getVideo();
    var r = null;
    try { r = v ? v.getBoundingClientRect() : null; } catch (e0) {}
    dsFitLog((entering ? 'enter' : 'exit') + ' vp=' + (window.innerWidth || 0) + 'x' + (window.innerHeight || 0) +
      (r ? ' video=' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) : ''));
    if (entering) {
      // 전체화면에서는 AI 요약을 자동으로 열지 않는다: 패널이 열리면 유튜브가 페이지 폭 기준으로
      // 플레이어를 줄여 전체화면 영상이 작아지는 원인이 된다.
      try { sumStopTimers(); sumCardClose(); sum.phase = 'idle'; } catch (e1) {}
      try { dsClosePanel(); dsUnpinPanel(); } catch (e2) {}
      try {
        var g = document.getElementById(SUM_GRIP_ID);
        if (g) g.style.display = 'none';
      } catch (e3) {}
    } else {
      dsFitFails = 0;
      dsFitTry = 0;
      try { window.dispatchEvent(new Event('resize')); } catch (e4) {}
      setTimeout(function () { try { sumStart(); } catch (e5) {} }, 1500);
      if (cfg.origAudio) setTimeout(function () { try { forceOriginalAudio(true); } catch (e6) {} }, 1500);
    }
  }
  // v2.8.14: 사이드바·채팅을 숨기면 플레이어 상자는 넓어지는데 <video> 레이어가 옛 크기에
  // 머물러 오른쪽에 검은 여백이 남는다. 유튜브 플레이어의 setSize()로 영상 레이어를 다시 맞춘다.
  function fitPlayerBox() {
    try {
      if (mini && mini.on) return;
      if (anyFullscreen()) return;
      if (location.pathname.indexOf('/shorts/') === 0) return;
      if (location.pathname.indexOf('/embed/') === 0) return;
      var p = getPlayer();
      var v = getVideo();
      if (!p || !v || typeof p.setSize !== 'function') return;
      var pw = p.clientWidth, ph = p.clientHeight;
      if (!pw || !ph) return;
      var vw = v.clientWidth, vh = v.clientHeight;
      // 진단(v2.8.15): 관련 영상을 숨겼는데 플레이어 오른쪽이 비어 있으면 상태를 남긴다.
      try {
        if (dsOn('hideRelated') && Date.now() - dsGapLast > 30000) {
          var rb = p.getBoundingClientRect();
          var gap = Math.round((window.innerWidth || 0) - rb.right);
          if (gap > 120) {
            dsGapLast = Date.now();
            var cf = document.querySelector('ytd-live-chat-frame#chat');
            dsFitLog('gap ' + gap + ' player=' + Math.round(rb.width) + ' chat=' + (cfg.hideLiveChat ? 'off' : 'on') +
              ' collapsed=' + (cf ? cf.hasAttribute('collapsed') : 'none'));
          }
        }
      } catch (eG) {}
      if (Math.abs(pw - vw) <= 8 && Math.abs(ph - vh) <= 8) return;
      var now = Date.now();
      if (now - dsFillLast < 1200) return;
      dsFillLast = now;
      p.setSize();
      dsFitLog('fill ' + pw + 'x' + ph + ' video=' + vw + 'x' + vh);
    } catch (e) {}
  }
  function dsFitCheck() {
    var fs = anyFullscreen();
    if (fs !== dsFsPrev) {
      dsFsPrev = fs;
      dsFsChanged(fs);
    }
    if (!fs) {
      fitPlayerBox();
      dsFitFails = 0;
      return;
    }
    if (!cfg.fitGuard) { dsFitFails = 0; return; }
    var now = Date.now();
    if (now - dsFitLast < 600) return; // 전환 직후 측정 흔들림 무시
    dsFitLast = now;
    var v = getVideo();
    if (!v) return;
    var r = null;
    try { r = v.getBoundingClientRect(); } catch (e) { return; }
    var sw = window.innerWidth || 0;
    if (!sw || r.width < 80 || r.height < 60) return;
    var off = Math.abs((r.left + r.width / 2) - sw / 2);
    if (off > 32) {
      dsFitFails++;
      if (now - dsFitLastLog > 30000) {
        dsFitLastLog = now;
        dsFitLog('off-center ' + Math.round(off) + ' video=' + Math.round(r.left) + ',' + Math.round(r.top) +
          ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' vp=' + sw + 'x' + (window.innerHeight || 0));
      }
      if (dsFitFails >= 2 && dsFitTry < 4) {
        dsFitTry++;
        try { window.dispatchEvent(new Event('resize')); } catch (e2) {}
        dsFitLog('repair poke ' + dsFitTry);
      }
    } else {
      dsFitFails = 0;
      dsFitTry = 0;
    }
  }

  function dsToast(msg) {
    try {
      var host = document.getElementById('movie_player') || document.body || document.documentElement;
      var el = document.getElementById('yt-ds-toast');
      if (!el) {
        el = document.createElement('div');
        el.id = 'yt-ds-toast';
        el.style.cssText = 'position:absolute;left:50%;bottom:96px;transform:translateX(-50%);z-index:9999;' +
          'background:rgba(0,0,0,0.78);color:#fff;border:1px solid rgba(255,255,255,0.2);' +
          'border-radius:8px;padding:6px 12px;font-size:13px;font-weight:600;pointer-events:none;' +
          'opacity:0;transition:opacity .15s;white-space:nowrap;';
        host.appendChild(el);
      }
      el.textContent = msg;
      el.style.opacity = '1';
      clearTimeout(dsToastTimer);
      dsToastTimer = setTimeout(function () { try { el.style.opacity = '0'; } catch (e) {} }, 1400);
    } catch (e) {}
  }

  // ---------- 8.2 스폰서 카드 숨김 (v2.8.21) ----------
  // 셀렉터만으로 잡히지 않는 카드가 있어 배지·메타 텍스트로도 판별한다.
  // 판별 실패 시 페이지당 최대 4회(6초 간격) 프로브 로그([YTData] SPONSOR probe)로 실제 태그를 남긴다.
  var DS_SP_HOSTS = 'ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ' +
    'ytd-grid-video-renderer, ytd-playlist-video-renderer, ytd-reel-item-renderer, ' +
    'ytd-display-ad-renderer, ytd-promoted-sparkles-web-renderer, ytd-promoted-video-renderer, ' +
    'ytd-in-feed-ad-layout-renderer, ytd-ad-slot-renderer, yt-lockup-view-model';
  var DS_SP_BADGES = 'ytd-badge-supported-renderer, .badge-shape-wiz__text, .ytBadgeShapeText, #badges, ' +
    '.yt-content-metadata-view-model-wiz__metadata-row, yt-content-metadata-view-model, #metadata-line';
  // v2.8.28: YouTube Premium 가입 유도 카드·왼쪽 프롬프트 호스트.
  // 카드 호스트(DS_SP_HOSTS) 밖의 가이드·배너·mealbar·팝업 계열도 문구·링크로 판별한다.
  var DS_PR_HOSTS = 'yt-premium-spotlight-banner-renderer, ytd-premium-browse-footer-renderer, ' +
    'ytd-statement-banner-renderer, ytd-banner-promo-renderer, ytd-brand-video-shelf-renderer, ' +
    'ytd-brand-video-singleton-renderer, yt-mealbar-promo-renderer, ytd-mealbar-promo-renderer, ' +
    '.yt-mealbar-promo-renderer, ytd-guide-signin-promo-renderer, .ytd-guide-signin-promo-renderer, ' +
    'yt-guide-signin-promo-view-model, ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer, ' +
    // v2.8.32: ytd-guide-section-renderer 는 제거 — 새 YouTube 가이드에서 Premium 링크 하나 때문에
    // 섹션 전체(홈·구독 등 모든 항목)가 숨겨져 사이드바가 빈 채로 남고 본문이 밀리던 문제.
    'yt-guide-entry-view-model, ytd-rich-section-renderer, ' +
    'ytd-popup-container ytd-popup-container, ' +
    'ytd-popup-container .ytd-popup-container[position-type="OPEN_POPUP_POSITION_BOTTOMLEFT"]';
  var dsSpLogs = {}, dsSpUrl = '', dsSpAt = 0, dsSpTries = 0;

  function dsSpMatch(txt) {
    return /(^|\s)(스폰서|sponsored)(\s|·|\.|$)/i.test(txt);
  }

  function dsPrMatch(txt) {
    return /YouTube\s*추천|Recommended by YouTube|프리미엄으로\s*가입하세요|Premium으로\s*언제\s*어디서나|체험하기/i.test(txt);
  }

  function dsPrLinkHit(n) {
    var links = n.querySelectorAll ? n.querySelectorAll('a[href]') : [], i, h;
    for (i = 0; i < links.length; i++) {
      h = links[i].getAttribute('href') || '';
      if (/^(?:https?:\/\/(?:www\.)?youtube\.com)?\/premium(?:[/?#]|$)/i.test(h)) return true;
    }
    return false;
  }

  function dsPromoHit(n) {
    // v2.8.32: 가이드 섹션은 여러 항목의 컨테이너라 절대 통째로 숨기지 않는다.
    // (Premium 항목 하나가 섞였다고 홈·구독 등 전체 사이드바가 사라지면 안 된다.)
    var tn = n && n.tagName ? String(n.tagName).toUpperCase() : '';
    if (tn === 'YTD-GUIDE-SECTION-RENDERER' || tn === 'YTD-GUIDE-RENDERER') return false;
    var all = (n.textContent || '').replace(/\s+/g, ' ').trim();
    if (!all) return false;
    var hasPremium = /Premium|프리미엄/i.test(all);
    var hasYtRec = /YouTube\s*추천|Recommended by YouTube/i.test(all);
    // 왼쪽 '프리미엄으로 가입하세요' 프롬프트는 링크가 없거나 버튼 커맨드여도 문구만으로 잡는다.
    if (/프리미엄으로\s*가입하세요/i.test(all)) return true;
    if (dsPrLinkHit(n) && (hasPremium || hasYtRec || dsPrMatch(all))) return true;
    if (hasYtRec && hasPremium) return true;
    return false;
  }

  function dsSpProbe() {
    if (dsSpUrl !== location.href) { dsSpUrl = location.href; dsSpAt = 0; dsSpTries = 0; }
    if (dsSpTries >= 4) return;
    var now = Date.now();
    if (now - dsSpAt < 6000) return;
    dsSpAt = now;
    dsSpTries++;
    try {
      var roots = document.querySelectorAll('#secondary, ytd-rich-grid-renderer, ytd-two-column-search-results-renderer, ytd-guide-renderer, ytd-mini-guide-renderer, ytd-popup-container');
      var i, w, node, el, host, txt, isSp, isPr, out = [], guard = 0;
      for (i = 0; i < roots.length && out.length < 5; i++) {
        w = document.createTreeWalker(roots[i], 4, null, false);
        while ((node = w.nextNode()) && guard < 5000) {
          guard++;
          txt = (node.nodeValue || '').replace(/\s+/g, ' ').trim();
          isSp = dsSpMatch(txt);
          isPr = !isSp && dsPrMatch(txt);
          if (!txt || txt.length > 80 || (!isSp && !isPr)) continue;
          el = node.parentElement;
          if (!el) continue;
          // 이미 숨겨진 배지·카드는 프로브에서 제외 — display:none 노드 반복 로그 방지.
          if (!el.getClientRects || el.getClientRects().length === 0) continue;
          host = el.closest(DS_SP_HOSTS + ', ' + DS_PR_HOSTS);
          out.push((isSp ? 'SPONSOR ' : 'PROMO ') + (host ? host.tagName.toLowerCase() : '?') +
            ' > ' + el.tagName.toLowerCase() + ' [' + String(el.className || '').slice(0, 36) +
            '] "' + txt.slice(0, 32) + '"');
        }
      }
      if (out.length) { dsLog('PROMO/SPONSOR probe ' + out.length + '건 ' + out.join(' | ')); dsSpTries = 4; }
      return;
    } catch (e) {}
  }

  function dsSpCardHit(n) {
    var all = n.textContent || '', els, j, txt;
    if (all.indexOf('스폰서') < 0 && all.toLowerCase().indexOf('sponsored') < 0) return false;
    els = n.querySelectorAll(DS_SP_BADGES);
    for (j = 0; j < els.length; j++) {
      txt = (els[j].textContent || '').replace(/\s+/g, ' ').trim();
      if (txt && dsSpMatch(txt)) return true;
    }
    // 배지 클래스가 다른 경우: 메타 영역 텍스트 줄이 '스폰서'로 시작하는지 본다.
    els = n.querySelectorAll('#metadata, #byline-container, yt-content-metadata-view-model');
    for (j = 0; j < els.length; j++) {
      txt = (els[j].textContent || '').replace(/\s+/g, ' ');
      if (dsSpMatch(' ' + txt)) return true;
    }
    return false;
  }

  function dsHideSponsorCards() {
    var nodes, i, n, txt, key, isSp, isPr;
    if (!dsOn('hideSponsoredCards')) {
      nodes = document.querySelectorAll('[data-ytds-sponsor="1"]');
      for (i = 0; i < nodes.length; i++) {
        nodes[i].style.display = '';
        nodes[i].removeAttribute('data-ytds-sponsor');
      }
      return;
    }
    nodes = document.querySelectorAll(DS_SP_HOSTS);
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      isSp = dsSpCardHit(n);
      isPr = !isSp && dsPromoHit(n);
      if (isSp || isPr) {
        if (n.getAttribute('data-ytds-sponsor') !== '1') {
          n.setAttribute('data-ytds-sponsor', '1');
          txt = (n.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48);
          key = (isPr ? 'PROMO|' : 'SPONSOR|') + n.tagName + '|' + txt;
          if (!dsSpLogs[key]) {
            dsSpLogs[key] = 1;
            dsLog((isPr ? 'PROMO' : 'SPONSOR') + ' hide <' + n.tagName.toLowerCase() + '> ' + txt);
          }
        }
        n.style.display = 'none';
      } else if (n.getAttribute('data-ytds-sponsor') === '1') {
        // 가상 스크롤로 노드가 재사용돼 일반 영상이 되면 원복한다.
        n.style.display = '';
        n.removeAttribute('data-ytds-sponsor');
      }
    }
    nodes = document.querySelectorAll(DS_PR_HOSTS);
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      if (dsPromoHit(n)) {
        if (n.getAttribute('data-ytds-sponsor') !== '1') {
          n.setAttribute('data-ytds-sponsor', '1');
          txt = (n.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48);
          key = 'PROMO|' + n.tagName + '|' + txt;
          if (!dsSpLogs[key]) {
            dsSpLogs[key] = 1;
            dsLog('PROMO hide <' + n.tagName.toLowerCase() + '> ' + txt);
          }
        }
        n.style.display = 'none';
      } else if (n.getAttribute('data-ytds-sponsor') === '1') {
        n.style.display = '';
        n.removeAttribute('data-ytds-sponsor');
      }
    }
    dsSpProbe();
  }

  function dsScan() {
    dsThumbs();
    dsHideSponsorCards();
    dsKillPreviews();
    dsAutoplay();
    dsMeterSync();
  }
  function dsScanSoon() {
    var now = Date.now();
    if (dsScanTimer || now - dsLastScan < 800) return;
    dsLastScan = now;
    dsScanTimer = setTimeout(function () {
      dsScanTimer = 0;
      dsScan();
    }, 120);
  }
  function dsObserve() {
    if (dsObs || typeof MutationObserver === 'undefined') return;
    try {
      dsObs = new MutationObserver(function () { dsScanSoon(); });
      dsObs.observe(document.documentElement, { childList: true, subtree: true });
    } catch (e) {}
  }
  function dsInit() {
    if (dsInited) return;
    dsInited = true;
    dsCss();
    dsPreviewInit();
    dsObserve();
    dsShortsRedirect();
    dsScan();
    dsVisibility();
    try {
      document.addEventListener('visibilitychange', dsVisibility, true);
      document.addEventListener('timeupdate', dsAbTick, true);
      document.addEventListener('ratechange', function () { dsSaveRate(); }, true);
      document.addEventListener('volumechange', function () { dsSaveVolume(); }, true);
      document.addEventListener('waiting', function (e) {
        if (e.target instanceof window.HTMLMediaElement) dsSlowEvent('waiting');
      }, true);
      document.addEventListener('stalled', function (e) {
        if (e.target instanceof window.HTMLMediaElement) dsSlowEvent('stalled');
      }, true);
    } catch (e) {}
    dsLog('init saver=' + (cfg.dataSaver ? 'on' : 'off'));
  }


  setInterval(enforceQuality, 1000);
  // v2.8.22: 광고 감지·스킵. v2.8.26: 0.25초 주기 — 스킵 버튼 반응·광고 종료 복원을 빠르게.
  setInterval(adTick, 250);
  // v2.8.8: 2초 주기 유지보수를 타이머 하나로 통합(DOM 조회 9회 → 1회, 타이머 8개 → 1개).
  // 함수 하나가 예외를 던져도 나머지가 계속 돌도록 각각 try/catch.
  var slowTickFns = [
    enforceSubtitles, ensurePipButton, ensureChatButton, enforceTheater, ensurePlayerEvents,
    cmtEnsure, metaApply, ensureSumButton, ensureSettingsButton, ovLayout, dsVisibility
  ];
  setInterval(function () {
    for (var i = 0; i < slowTickFns.length; i++) {
      try { slowTickFns[i](); } catch (e) {}
    }
  }, 2000);
  setInterval(sumSync, 1000);
  // v2.8.6: 미니 플레이어 — 스크롤 rAF + 1초 폴링(레이아웃 변화 백업)
  setInterval(miniSync, 1000);
  window.addEventListener('scroll', miniSchedule, { capture: true, passive: true });
  // v2.8.8: 데이터 절약·시청 편의
  setInterval(dsScan, 3000);
  setInterval(dsMeterTick, 1000);
  setInterval(dsFitCheck, 1000);
  setInterval(dsMediaTick, 1000);
  setTimeout(dsInit, 600);
  setTimeout(dsInit, 2500);

  window.addEventListener('loadstart', function (e) {
    if (e.target instanceof window.HTMLMediaElement) {
      // v2.8.11: 재생이 시작되기 전에 화질을 잡아야 재생 중 전환(0초 되감김)을 피한다.
      try { enforceQuality(); } catch (e0) {}
      setTimeout(enforceQuality, 150);
      setTimeout(enforceQuality, 500);
      setTimeout(enforceSubtitles, 1500);
      setTimeout(enforceSubtitles, 3500);
    }
  }, true);
  // 메타데이터·재생 가능 시점에도 한 번 더 (둘 다 재생 시작 전에 온다)
  window.addEventListener('loadedmetadata', function (e) {
    if (e.target instanceof window.HTMLMediaElement) { try { enforceQuality(); } catch (e0) {} }
  }, true);
  window.addEventListener('canplay', function (e) {
    if (e.target instanceof window.HTMLMediaElement) { try { enforceQuality(); } catch (e0) {} }
  }, true);
  window.addEventListener('emptied', function (e) {
    if (e.target instanceof window.HTMLMediaElement) noteVideoEdge('emptied');
  }, true);
  // v2.7.14: 로그 팝업 ESC로 닫기 / v2.8.7: 설정 패널 ESC·키 입력 격리
  window.addEventListener('keydown', function (e) {
    try {
      var sp = document.getElementById(SETTINGS_PANEL_ID);
      var spOpen = !!(sp && sp.style.display !== 'none' && sp.style.display !== '');
      if (spOpen) {
        if (e.key === 'Escape' || e.keyCode === 27) {
          e.stopPropagation();
          closeSettingsPanel();
          return;
        }
        // 패널이 열려 있는 동안 YouTube 단축키(space·k·j·l 등)가 재생을 건드리지 않게 한다.
        // stopPropagation은 입력·버튼 기본 동작을 막지 않는다.
        e.stopPropagation();
        return;
      }
      // v2.8.8: 데이터 절약·시청 편의 단축키 (Alt 조합만 사용)
      if (dsRateKey(e) || dsAbKey(e)) return;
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
    // v2.8.8: Safari 네이티브 전체화면 진입/해제 — 레이아웃 복구 판정
    setTimeout(function () { try { dsFitCheck(); } catch (e2) {} }, 60);
    setTimeout(function () { try { dsFitCheck(); } catch (e3) {} }, 500);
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
    // v2.8.0: 새 영상 → 번역·요약 상태 리셋
    metaReset();
    cmt.queue = [];
    cmt.section = null;
    sumCardClose();
    closeSettingsPanel(); // v2.8.7: 인페이지 이동 시 설정 레이어 닫기
    sumStopTimers(); // 이전 영상의 폴링·답변 감시 중단
    sum.phase = 'idle';
    sum.vid = '';
    sum.panel = null;
    sum.text = '';
    sum.cands = null;
    sum.candIdx = 0;
    try {
      var gp0 = document.getElementById(SUM_GRIP_ID);
      if (gp0) gp0.style.display = 'none';
    } catch (eN0) {}
    setTimeout(enforceQuality, 600);
    setTimeout(enforceSubtitles, 1800);
    setTimeout(enforceSubtitles, 4000);
    setTimeout(ensurePipButton, 1000);
    setTimeout(ensureSettingsButton, 1000);
    setTimeout(ensureChatButton, 1000);
    setTimeout(fitPlayerBox, 1200);
    setTimeout(fitPlayerBox, 2600);
    setTimeout(enforceTheater, 800);
    setTimeout(enforceTheater, 2500);
    setTimeout(metaApply, 1200);
    setTimeout(metaApply, 3000);
    setTimeout(cmtEnsure, 2500);
    setTimeout(sumStart, 3000);
    // v2.8.6: 새 영상은 위로 스크롤된 상태로 시작 → 미니 창 해제
    miniExit('navigate');
    // v2.8.8: 데이터 절약·시청 편의 상태 리셋 + 재적용
    dsMediaVid = '';
    dsAb.a = 0; dsAb.b = 0; dsAb.hasA = false;
    sbReset(); // v2.8.19: 새 영상 → 스폰서 구간 다시 조회
    dsMeter.mb = 0; dsMeter.vid = '';
    slowCap = 0; dsSlow.t = []; dsSlow.cool = 0;
    dsOrig.vid = '';
    dsShortsRedirect();
    dsScan();
    setTimeout(dsScan, 1200);
    setTimeout(dsMeterSync, 800);
    if (cfg.origAudio) {
      setTimeout(function () { try { forceOriginalAudio(); } catch (eOA1) {} }, 1500);
      setTimeout(function () { try { forceOriginalAudio(); } catch (eOA2) {} }, 4000);
    }
  }, true);

  window.addEventListener('resize', function () {
    try { sumCardFit(); } catch (e) {}
    try { miniSync(); } catch (e2) {}
    try { setTimeout(fitPlayerBox, 300); } catch (e3) {}
  }, true);
  // 전체화면 진입/해제 시 고정을 풀어 유튜브 전체화면 레이아웃과 충돌하지 않게 한다
  window.addEventListener('fullscreenchange', function () {
    try { miniSync(); } catch (e) {}
    try { dsFitCheck(); } catch (e2) {}
    setTimeout(function () { try { dsFitCheck(); } catch (e3) {} }, 400);
  }, true);

  // ---------- v2.8.25: 자막을 끌어 위치 저장 ----------
  // YouTube는 자막마다 인라인 left/top/bottom을 다시 쓰고, 자체 드래그도 다음 자막에서 초기화된다.
  // 그래서 mousedown을 창 캡처에서 끊고(네이티브 드래그 차단), 드래그 중에는 html.ytcap-drag +
  // translate 변수로만 미리보기한다. 놓는 순간 위치를 %로 환산해 설정에 저장한다.
  // v2.8.25: ⚙ '지금 자막 위치로 고정' — 화면에 떠 있는 자막 창의 실제 위치를 %로 환산한다.
  // 드래그 저장(capDragOnUp)과 같은 기준: 플레이어 왼쪽/아래 끝, 가로 1~90·세로 0~90.
  function capLiveWindow() {
    try {
      var p = getPlayer();
      if (!p) return null;
      var list = p.querySelectorAll('.caption-window.ytp-caption-window-bottom');
      for (var i = 0; i < list.length; i++) {
        var wr = list[i].getBoundingClientRect();
        if (wr.width > 1 && wr.height > 1) {
          var pr = p.getBoundingClientRect();
          if (!(pr.width > 1 && pr.height > 1)) return null;
          return { p: p, w: list[i], pr: pr, wr: wr };
        }
      }
      return null;
    } catch (e0) { return null; }
  }
  function capCurrentPct() {
    var hit = capLiveWindow();
    if (!hit) return null;
    var leftPct = Math.round((hit.wr.left - hit.pr.left) / hit.pr.width * 100);
    var bottomPct = Math.round((hit.pr.bottom - hit.wr.bottom) / hit.pr.height * 100);
    if (leftPct < 1) leftPct = 1; else if (leftPct > 90) leftPct = 90;
    if (bottomPct < 0) bottomPct = 0; else if (bottomPct > 90) bottomPct = 90;
    return { left: leftPct, bottom: bottomPct };
  }
  var CAP_DRAG_CLASS = 'ytcap-drag';
  var capDrag = null;
  var capDragClick = false;
  function capDragHit(e) {
    try {
      var t = e.target;
      if (!t || !t.closest) return null;
      var w = t.closest('.caption-window.ytp-caption-window-bottom');
      if (!w) return null;
      var p = getPlayer();
      if (!p || !p.contains(w)) return null;
      return { w: w, p: p };
    } catch (e0) { return null; }
  }
  function capDragClear() {
    capDrag = null;
    try {
      document.documentElement.classList.remove(CAP_DRAG_CLASS);
      document.documentElement.style.removeProperty('--ytcap-dx');
      document.documentElement.style.removeProperty('--ytcap-dy');
    } catch (e0) {}
  }
  function capDragOnDown(e) {
    if (capDrag || e.button !== 0) return;
    var hit = capDragHit(e);
    if (!hit) return;
    var pr = hit.p.getBoundingClientRect();
    var wr = hit.w.getBoundingClientRect();
    if (!(pr.width > 1 && pr.height > 1 && wr.width > 1 && wr.height > 1)) return;
    // YouTube 자체 드래그·클릭 처리를 여기서 끊는다(창 캡처가 가장 먼저다).
    try { e.preventDefault(); } catch (e1) {}
    try { e.stopImmediatePropagation(); } catch (e2) {}
    capDrag = {
      w: hit.w, p: hit.p, pr: pr, wr: wr,
      sx: e.clientX, sy: e.clientY, moved: false, leftPx: 0, bottomPx: 0
    };
  }
  function capDragPreview() {
    var d = capDrag;
    if (!d) return;
    var baseLeft = d.wr.left - d.pr.left;
    var baseBottom = d.pr.bottom - d.wr.bottom;
    var maxLeft = d.pr.width - d.wr.width;
    if (maxLeft < 0) maxLeft = 0;
    var maxBottom = d.pr.height - d.wr.height;
    if (maxBottom < 0) maxBottom = 0;
    var leftPx = d.leftPx, bottomPx = d.bottomPx;
    if (leftPx < 0) leftPx = 0; else if (leftPx > maxLeft) leftPx = maxLeft;
    if (bottomPx < 0) bottomPx = 0; else if (bottomPx > maxBottom) bottomPx = maxBottom;
    d.leftPx = leftPx;
    d.bottomPx = bottomPx;
    try {
      var st = document.documentElement.style;
      st.setProperty('--ytcap-dx', (leftPx - baseLeft) + 'px');
      st.setProperty('--ytcap-dy', (baseBottom - bottomPx) + 'px');
    } catch (e0) {}
  }
  function capDragOnMove(e) {
    var d = capDrag;
    if (!d) return;
    var dx = e.clientX - d.sx, dy = e.clientY - d.sy;
    if (!d.moved) {
      if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
      d.moved = true;
      try { document.documentElement.classList.add(CAP_DRAG_CLASS); } catch (e0) {}
    }
    try { e.preventDefault(); } catch (e1) {}
    d.leftPx = (d.wr.left - d.pr.left) + dx;
    d.bottomPx = (d.pr.bottom - d.wr.bottom) - dy;
    capDragPreview();
  }
  function capDragOnUp() {
    var d = capDrag;
    if (!d) return;
    var moved = d.moved;
    var leftPct = 0, bottomPct = 0;
    if (moved) {
      leftPct = Math.round(d.leftPx / d.pr.width * 100);
      bottomPct = Math.round(d.bottomPx / d.pr.height * 100);
      if (leftPct < 1) leftPct = 1; else if (leftPct > 90) leftPct = 90;
      if (bottomPct < 0) bottomPct = 0; else if (bottomPct > 90) bottomPct = 90;
    }
    capDragClear();
    if (!moved) return;
    var prev = cfgSnapshot();
    cfg.captionLeft = leftPct;
    cfg.captionBottom = bottomPct;
    var ok = saveCfg();
    cfgLog('caption drag left=' + leftPct + '% bottom=' + bottomPct + '%');
    applyCfg(prev);
    try { settingsRefresh(); } catch (e0) {}
    settingsStatus(ok ? '자막 위치 저장됨 (가로 ' + leftPct + '%, 세로 ' + bottomPct + '%)' : '저장 실패 — 이번 세션에만 적용', !ok);
    // 드래그 끝에 따라오는 click이 재생/일시정지를 건드리지 않게 한 번 막는다.
    capDragClick = true;
    setTimeout(function () { capDragClick = false; }, 300);
  }
  function capDragOnClick(e) {
    if (!capDragClick) return;
    capDragClick = false;
    try { e.stopImmediatePropagation(); } catch (e0) {}
    try { e.preventDefault(); } catch (e1) {}
  }
  window.addEventListener('mousedown', capDragOnDown, true);
  window.addEventListener('mousemove', capDragOnMove, true);
  window.addEventListener('mouseup', capDragOnUp, true);
  window.addEventListener('click', capDragOnClick, true);
  window.addEventListener('blur', capDragClear, true);
  window.addEventListener('yt-navigate-finish', capDragClear, true);

  ensureWideCookie();
  sumCachePurgeOld();
  sbBind();
  dbgSub('script loaded (v2.8.34)');
  setTimeout(enforceQuality, 1000);
  setTimeout(enforceSubtitles, 2500);
  setTimeout(ensurePlayerEvents, 1500);
  setTimeout(enforceTheater, 1500);
  setTimeout(enforceTheater, 4000);
  // v2.8.0
  setTimeout(metaApply, 1500);
  setTimeout(metaApply, 3500);
  setTimeout(cmtEnsure, 3000);
  setTimeout(ensureSumButton, 1200);
  setTimeout(ensureSettingsButton, 1200);
  setTimeout(ensureChatButton, 1400);
  setTimeout(sumStart, 3500);
})();
