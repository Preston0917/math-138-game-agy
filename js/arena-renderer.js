/* js/arena-renderer.js — Flagship 3D Studio-Sprite + 2D Articulated Fight Arena Engine
 * Exposes window.M138Arena (+ CommonJS module.exports for Node tests).
 * Fulfills specs/ANIMATION-AND-CHARACTERS.md:
 *   - Real Blender 5.3 studio-lit 3D fighter pose sprites (assets/fight-3d/<id>_<pose>.png,
 *     9 fighters × 6 poses: idle, windup, punch, dodge, hit, ko) with crisp 3D / 2D toggle
 *   - 9 completely distinct fighter silhouettes & props (Player + 7 topic bosses + The Survey)
 *   - Live visibly-rendered equipped Player cosmetics (gloves, headband, trunks, belt, aura)
 *   - Chapter-tied signature moves & VFX overlays with anticipation, large ring translation,
 *     squash/stretch, impact spark + <=60ms hitstop, overshoot & settle, motion afterimages
 *   - Hard timing cap: every gameplay animation <= 900ms (ANIM_MAX_MS), immediately interruptible
 *   - Respects prefers-reduced-motion & .lite low-battery mode (graceful 2D fallback)
 */
(function (root) {
  'use strict';

  var ANIM_MAX_MS = 900;
  var SPRITE_BASE = 'assets/fight-3d/';
  var SPRITE_POSES = ['idle', 'windup', 'punch', 'dodge', 'hit', 'ko'];
  var FIGHTER_IDS = ['player', 'chain', 'relrates', 'signchart', 'optim', 'lhop', 'limits', 'integrals', 'mock'];

  var spriteCache = Object.create(null);
  var modeListeners = [];

  function normalizeRenderMode(mode) {
    return mode === '2d' ? '2d' : '3d';
  }

  function readInitialRenderMode() {
    try {
      if (root && root.localStorage) {
        var raw = root.localStorage.getItem('m138game.v1');
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.settings && (parsed.settings.renderMode === '2d' || parsed.settings.renderMode === '3d')) {
            return parsed.settings.renderMode;
          }
        }
        var direct = root.localStorage.getItem('m138game.renderMode');
        if (direct === '2d' || direct === '3d') return direct;
      }
    } catch (_) {}
    return '3d';
  }

  var globalRenderMode = readInitialRenderMode();

  function isBodyLite() {
    try {
      return !!(typeof document !== 'undefined' && document.body && document.body.classList && document.body.classList.contains('lite'));
    } catch (_) {
      return false;
    }
  }

  function setGlobalRenderMode(mode) {
    var next = normalizeRenderMode(mode);
    globalRenderMode = next;
    try {
      if (root && root.localStorage) {
        root.localStorage.setItem('m138game.renderMode', next);
      }
    } catch (_) {}
    for (var i = 0; i < modeListeners.length; i++) {
      try { modeListeners[i](next); } catch (_) {}
    }
    return next;
  }

  function getGlobalRenderMode() {
    return globalRenderMode;
  }

  function normalizeFighterId(id) {
    if (FIGHTER_IDS.indexOf(id) >= 0) return id;
    return 'chain';
  }

  function normalizePoseName(pose) {
    if (SPRITE_POSES.indexOf(pose) >= 0) return pose;
    return 'idle';
  }

  function loadSprite(fighterId, pose, onReady) {
    if (typeof Image === 'undefined') return null;
    var fid = normalizeFighterId(fighterId);
    var p = normalizePoseName(pose);
    var key = fid + '_' + p;
    var entry = spriteCache[key];

    if (entry) {
      if (entry.status === 'ready') {
        return entry.img;
      }
      if (entry.status === 'loading' && onReady && entry.listeners.indexOf(onReady) < 0) {
        entry.listeners.push(onReady);
      }
      return null;
    }

    var img = new Image();
    entry = {
      img: img,
      status: 'loading',
      listeners: onReady ? [onReady] : []
    };
    spriteCache[key] = entry;

    function flushReady(syncCall) {
      if (entry.status === 'ready') return;
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        entry.status = 'ready';
        var cbs = entry.listeners.slice();
        entry.listeners.length = 0;
        if (!syncCall) {
          for (var i = 0; i < cbs.length; i++) {
            try { cbs[i](img); } catch (_) {}
          }
        }
      } else {
        entry.status = 'error';
        entry.listeners.length = 0;
      }
    }

    img.onload = function () { flushReady(false); };
    img.onerror = function () {
      entry.status = 'error';
      entry.listeners.length = 0;
    };
    try { img.decoding = 'sync'; } catch (_) {}
    img.src = SPRITE_BASE + fid + '_' + p + '.png';

    if (img.complete && img.naturalWidth > 0) {
      flushReady(true);
      return entry.img;
    }
    return null;
  }

  function getReadySprite(fighterId, pose, onReady) {
    var img = loadSprite(fighterId, pose, onReady);
    if (img && img.complete && img.naturalWidth > 0) return img;
    return null;
  }

  function preloadFighter(fighterId, onAnyReady) {
    var fid = normalizeFighterId(fighterId);
    for (var i = 0; i < SPRITE_POSES.length; i++) {
      loadSprite(fid, SPRITE_POSES[i], onAnyReady);
    }
  }

  function preloadMatchup(opponentId, onAnyReady) {
    preloadFighter('player', onAnyReady);
    if (opponentId && opponentId !== 'player') {
      preloadFighter(opponentId, onAnyReady);
    }
  }

  function warmIdleRoster() {
    if (typeof Image === 'undefined' || globalRenderMode !== '3d' || isBodyLite()) return;
    for (var i = 0; i < FIGHTER_IDS.length; i++) {
      loadSprite(FIGHTER_IDS[i], 'idle');
    }
  }
  if (typeof Image !== 'undefined' && typeof setTimeout === 'function') {
    setTimeout(warmIdleRoster, 0);
  }

  var FIGHTER_PALETTES = {
    player:    { name: 'Player',          color: '#38bdf8', accent: '#f8fafc', bg1: '#0f172a', bg2: '#1e293b', glow: 'rgba(56,189,248,0.28)' },
    chain:     { name: 'Knuckles Chainz', color: '#ef4444', accent: '#fb923c', bg1: '#230b0e', bg2: '#3f1218', glow: 'rgba(239,68,68,0.30)' },
    relrates:  { name: 'Ladder Larry',    color: '#f59e0b', accent: '#fde047', bg1: '#231708', bg2: '#3d280d', glow: 'rgba(245,158,11,0.28)' },
    signchart: { name: 'Sgt. Sign',       color: '#8b5cf6', accent: '#e879f9', bg1: '#1a0e2e', bg2: '#2e1650', glow: 'rgba(139,92,246,0.30)' },
    optim:     { name: 'Max Payne-ful',   color: '#10b981', accent: '#facc15', bg1: '#072219', bg2: '#0f3b2c', glow: 'rgba(16,185,129,0.28)' },
    lhop:      { name: "Doc L'Hôpital",   color: '#0ea5e9', accent: '#67e8f9', bg1: '#081e2c', bg2: '#0e364f', glow: 'rgba(14,165,233,0.30)' },
    limits:    { name: 'The Squeeze',     color: '#ec4899', accent: '#f9a8d4', bg1: '#280a1c', bg2: '#461231', glow: 'rgba(236,72,153,0.30)' },
    integrals: { name: 'Riemann Rex',     color: '#14b8a6', accent: '#5eead4', bg1: '#072322', bg2: '#0f3f3c', glow: 'rgba(20,184,166,0.30)' },
    mock:      { name: 'The Survey',      color: '#eab308', accent: '#94a3b8', bg1: '#141720', bg2: '#262b3b', glow: 'rgba(234,179,8,0.30)' }
  };

  var GEAR_COLOR_FALLBACK = {
    crimson_gloves: { slot: 'gloves',   color: '#ef4444', accent: '#fca5a5' },
    emerald_gloves: { slot: 'gloves',   color: '#10b981', accent: '#6ee7b7' },
    teal_gloves:    { slot: 'gloves',   color: '#14b8a6', accent: '#5eead4' },
    gold_gloves:    { slot: 'gloves',   color: '#f59e0b', accent: '#fef08a' },
    obsidian_gloves:{ slot: 'gloves',   color: '#334155', accent: '#38bdf8' },
    amber_headband: { slot: 'headband', color: '#f59e0b', accent: '#fef08a' },
    sky_headband:   { slot: 'headband', color: '#0ea5e9', accent: '#bae6fd' },
    royal_headband: { slot: 'headband', color: '#8b5cf6', accent: '#fde047' },
    violet_trunks:  { slot: 'trunks',   color: '#7c3aed', accent: '#e879f9' },
    rose_trunks:    { slot: 'trunks',   color: '#e11d48', accent: '#fda4af' },
    champ_belt:     { slot: 'belt',     color: '#eab308', accent: '#fef9c3' },
    prism_aura:     { slot: 'aura',     color: '#38bdf8', accent: '#c084fc' },
    calc_aura:      { slot: 'aura',     color: '#10b981', accent: '#fde047' },
    golden_aura:    { slot: 'aura',     color: '#f59e0b', accent: '#fef08a' }
  };

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function easeInCubic(t) { t = clamp(t, 0, 1); return t * t * t; }
  function easeOutBack(t) {
    t = clamp(t, 0, 1);
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function resolveEquipped(raw) {
    var out = { gloves: null, headband: null, trunks: null, belt: null, aura: null };
    if (!raw || typeof raw !== 'object') return out;
    var itemsApi = root && root.M138Items;
    ['gloves', 'headband', 'trunks', 'belt', 'aura'].forEach(function (slot) {
      var val = raw[slot];
      if (!val) return;
      if (typeof val === 'string') {
        var found = itemsApi && itemsApi.getGear ? itemsApi.getGear(val) : null;
        out[slot] = found || (GEAR_COLOR_FALLBACK[val] ? Object.assign({ id: val }, GEAR_COLOR_FALLBACK[val]) : { id: val, color: '#f59e0b', accent: '#fef08a' });
      } else if (typeof val === 'object') {
        out[slot] = val;
      }
    });
    return out;
  }

  function getOpponentMeta(id) {
    var fightApi = root && root.M138Fight;
    var opp = fightApi && fightApi.getOpponent ? fightApi.getOpponent(id) : null;
    var pal = FIGHTER_PALETTES[id] || FIGHTER_PALETTES.chain;
    return {
      id: id || 'chain',
      name: (opp && opp.name) || pal.name,
      title: (opp && opp.title) || '',
      sigMove: (opp && opp.sigMove) || 'Signature Strike',
      color: (opp && opp.color) || pal.color,
      accent: (opp && opp.accent) || pal.accent,
      bg1: pal.bg1,
      bg2: pal.bg2,
      glow: pal.glow
    };
  }

  function styleGrade(styleNum) {
    var n = Number(styleNum) || 0;
    if (n >= 12) return 'SS';
    if (n >= 9) return 'S';
    if (n >= 6) return 'A';
    if (n >= 4) return 'B';
    if (n >= 2) return 'C';
    return 'D';
  }

  /* =========================================================================
   * Articulated Fighter Drawing Routines (Base coordinate: feet at (0, 0),
   * height ~ 92px, facing right (+x); flip scale(-1, 1) for right-side fighter)
   * ========================================================================= */

  function drawShadow(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,' + (alpha == null ? 0.42 : alpha) + ')';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLimb(ctx, x1, y1, x2, y2, width, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawGlove(ctx, x, y, r, color, accent) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Specular shine
    ctx.fillStyle = accent || 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.28, y - r * 0.3, r * 0.36, r * 0.22, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ---------- 1. PLAYER (Athletic Boxer with Live Cosmetics) ---------- */
  function drawPlayer(ctx, pose, t, equipped, lite) {
    var eq = equipped || {};
    var gloveCol = (eq.gloves && eq.gloves.color) || '#38bdf8';
    var gloveAcc = (eq.gloves && eq.gloves.accent) || '#bae6fd';
    var trunkCol = (eq.trunks && eq.trunks.color) || '#1d4ed8';
    var trunkAcc = (eq.trunks && eq.trunks.accent) || '#93c5fd';
    var hbCol = eq.headband && eq.headband.color;
    var hbAcc = (eq.headband && eq.headband.accent) || '#ffffff';
    var belt = eq.belt;
    var aura = eq.aura;

    // Aura behind Player
    if (aura && !lite) {
      ctx.save();
      var pulse = 0.72 + 0.28 * Math.sin(t * 7);
      var grad = ctx.createRadialGradient(0, -46, 8, 0, -46, 56 * pulse);
      grad.addColorStop(0, aura.color || '#38bdf8');
      grad.addColorStop(0.55, 'rgba(56,189,248,0.16)');
      grad.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, -46, 56 * pulse, 0, Math.PI * 2);
      ctx.fill();
      // Orbiting energy sparks
      ctx.fillStyle = aura.accent || '#fde047';
      for (var ai = 0; ai < 4; ai++) {
        var ang = t * 4.2 + ai * (Math.PI / 2);
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 32, -48 + Math.sin(ang) * 26, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    var bob = pose.bob || 0;
    var lean = pose.lean || 0;
    var punchExt = pose.punchExt || 0;
    var guardUp = pose.guardUp != null ? pose.guardUp : 1;
    var victory = pose.victory || 0;

    ctx.save();
    ctx.translate(0, bob);

    // Legs (wide athletic boxing stance)
    var stanceSpread = 15 + Math.abs(punchExt) * 8;
    drawLimb(ctx, -6, -34, -stanceSpread, -16, 9, '#0f172a');
    drawLimb(ctx, -stanceSpread, -16, -stanceSpread - 3, -3, 8, '#e2e8f0');
    drawLimb(ctx, 7, -34, stanceSpread, -16, 9, '#0f172a');
    drawLimb(ctx, stanceSpread, -16, stanceSpread + 4, -3, 8, '#e2e8f0');
    // Boxing boots
    ctx.fillStyle = gloveCol;
    ctx.fillRect(-stanceSpread - 9, -6, 13, 6);
    ctx.fillRect(stanceSpread - 1, -6, 14, 6);

    // Boxing trunks (equipped cosmetics!)
    ctx.fillStyle = trunkCol;
    ctx.beginPath();
    ctx.moveTo(-14, -44);
    ctx.lineTo(14, -44);
    ctx.lineTo(17, -26);
    ctx.lineTo(2, -26);
    ctx.lineTo(0, -33);
    ctx.lineTo(-2, -26);
    ctx.lineTo(-17, -26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trunkAcc;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-13, -41);
    ctx.lineTo(-15, -28);
    ctx.moveTo(13, -41);
    ctx.lineTo(15, -28);
    ctx.stroke();

    // Championship belt (if equipped!)
    if (belt) {
      ctx.fillStyle = belt.color || '#eab308';
      ctx.fillRect(-15, -46, 30, 6);
      ctx.fillStyle = belt.accent || '#fef9c3';
      ctx.beginPath();
      ctx.ellipse(3, -43, 6.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.fillStyle = trunkAcc;
      ctx.fillRect(-14, -45, 28, 3.5);
    }

    // Upper body pivots at waist
    ctx.save();
    ctx.translate(0, -44);
    ctx.rotate(lean);

    // Back arm (rear guard or victory fist)
    var backHandX = victory > 0 ? -16 : (12 + guardUp * 5 - punchExt * 10);
    var backHandY = victory > 0 ? (-56 * victory - 18 * (1 - victory)) : (-24 - guardUp * 6);
    drawLimb(ctx, -8, -22, -12, -10, 7.5, '#cbd5e1');
    drawLimb(ctx, -12, -10, backHandX, backHandY, 7.5, '#e2e8f0');
    drawGlove(ctx, backHandX, backHandY, 8.5, gloveCol, gloveAcc);

    // Athletic Torso (tapered V-shape singlet)
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.lineTo(13, 0);
    ctx.lineTo(17, -28);
    ctx.lineTo(-15, -28);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -27);
    ctx.lineTo(0, -17);
    ctx.lineTo(8, -27);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.arc(3, -40, 12.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Determined visor/eyes
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(6, -43, 6.5, 3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(8.5, -42.5, 3.5, 2);

    // Equipped Headband + fluttering ribbon tails!
    if (hbCol) {
      ctx.fillStyle = hbCol;
      ctx.fillRect(-10, -48, 25, 4.5);
      ctx.fillStyle = hbAcc;
      ctx.fillRect(-10, -47, 25, 1.4);
      // Trailing ribbons
      var wave = Math.sin(t * 10) * 4 + (pose.velX || 0) * -0.15;
      ctx.strokeStyle = hbCol;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, -46);
      ctx.quadraticCurveTo(-20, -45 + wave, -28, -41 + wave * 1.4);
      ctx.moveTo(-10, -45);
      ctx.quadraticCurveTo(-18, -40 - wave * 0.5, -25, -35 + wave);
      ctx.stroke();
    } else {
      // Hair silhouette
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(2, -43, 12.5, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill();
    }

    // Lead arm (jab-cross extension!)
    var leadElbowX = 12 + punchExt * 18;
    var leadElbowY = -12 - punchExt * 12;
    var leadHandX = victory > 0 ? 18 : (22 + punchExt * 44);
    var leadHandY = victory > 0 ? (-58 * victory - 18 * (1 - victory)) : (-21 - punchExt * 6);
    drawLimb(ctx, 10, -23, leadElbowX, leadElbowY, 8, '#cbd5e1');
    drawLimb(ctx, leadElbowX, leadElbowY, leadHandX, leadHandY, 8, '#f8fafc');
    drawGlove(ctx, leadHandX, leadHandY, 9.5 + punchExt * 2.5, gloveCol, gloveAcc);

    // Speed punch flare on extended counterattack
    if (punchExt > 0.45 && !lite) {
      ctx.strokeStyle = gloveAcc;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = clamp((punchExt - 0.4) * 1.4, 0, 0.9);
      ctx.beginPath();
      ctx.moveTo(leadHandX - 18, leadHandY - 8);
      ctx.lineTo(leadHandX - 46, leadHandY - 12);
      ctx.moveTo(leadHandX - 18, leadHandY + 8);
      ctx.lineTo(leadHandX - 42, leadHandY + 11);
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
  }

  /* ---------- 2. KNUCKLES CHAINZ (`chain`, #ef4444) ---------- */
  function drawKnucklesChainz(ctx, pose, t, lite) {
    var ext = pose.punchExt || 0;
    var wind = pose.windup || 0;
    var bob = pose.bob || 0;
    ctx.save();
    ctx.translate(0, bob);

    // Orbiting Nested Chain Rings behind/around torso (f(g(x)) visual!)
    ctx.save();
    ctx.translate(-4, -52);
    var crack = ext > 0.15 ? ext * 16 : 0;
    // Outer ring (cracks open during uppercut!)
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-crack * 0.4, 0, 34 + wind * 5, 0.25 + t * 1.6, Math.PI * 1.75 + t * 1.6);
    ctx.stroke();
    // Inner nested core ring (erupts forward!)
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ext * 28, -ext * 10, 20, -t * 2.8, Math.PI * 1.8 - t * 2.8);
    ctx.stroke();
    ctx.restore();

    // Heavy wide brawler legs
    drawLimb(ctx, -11, -32, -18, -4, 12, '#450a0a');
    drawLimb(ctx, 11, -32, 18, -4, 12, '#450a0a');
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(-25, -8, 15, 8);
    ctx.fillRect(11, -8, 16, 8);

    ctx.save();
    ctx.translate(0, -36);
    ctx.rotate(pose.lean || 0);

    // Massive broad chest + jagged shoulder armor
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(-18, 4);
    ctx.lineTo(18, 4);
    ctx.lineTo(25, -34);
    ctx.lineTo(-25, -34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Shoulder spikes
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(-25, -32); ctx.lineTo(-34, -40); ctx.lineTo(-17, -36); ctx.closePath();
    ctx.moveTo(25, -32); ctx.lineTo(34, -40); ctx.lineTo(17, -36); ctx.closePath();
    ctx.fill();

    // Head with fierce brow visor
    ctx.fillStyle = '#fee2e2';
    ctx.beginPath();
    ctx.arc(2, -45, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(-9, -56, 23, 8);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(4, -47, 8, 3.5);

    // Chained Uppercut Gauntlet!
    var gx = 24 + ext * 34 - wind * 12;
    var gy = -14 - ext * 38 + wind * 10;
    // Linked glowing chain segments trailing from shoulder to gauntlet
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 3;
    for (var ci = 1; ci <= 4; ci++) {
      var frac = ci / 5;
      var lx = lerp(16, gx, frac);
      var ly = lerp(-24, gy, frac) + Math.sin(frac * Math.PI) * (ext > 0.2 ? 8 : 3);
      ctx.beginPath();
      ctx.ellipse(lx, ly, 5.5, 3.5, 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Heavy oversized iron gauntlet
    drawGlove(ctx, gx, gy, 13.5 + ext * 3, '#ef4444', '#fde047');
    drawGlove(ctx, -18 - wind * 6, -16, 11.5, '#b91c1c', '#fb923c');

    // Uppercut arc slash
    if (ext > 0.35 && !lite) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(gx - 12, gy + 18, 30, -Math.PI * 0.75, 0.2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  /* ---------- 3. LADDER LARRY (`relrates`, #f59e0b) ---------- */
  function drawLadderLarry(ctx, pose, t, lite) {
    var ext = pose.punchExt || 0;
    var wind = pose.windup || 0;
    var bob = pose.bob || 0;
    ctx.save();
    ctx.translate(0, bob);

    // Leaning Wall-Ladder Right-Triangle Prop behind Larry!
    var slide = Math.sin(t * 3.2) * 5 + ext * 26;
    var wallX = -34;
    var topY = clamp(-84 + slide * 0.85, -88, -26);
    var baseX = clamp(12 + slide, -6, 46);
    ctx.save();
    // Vertical wall & floor guide
    ctx.strokeStyle = 'rgba(245,158,11,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wallX, -92); ctx.lineTo(wallX, 0); ctx.lineTo(baseX + 8, 0);
    ctx.stroke();
    // Glowing Ladder Hypotenuse + rungs
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(wallX + 2, topY);
    ctx.lineTo(baseX, -2);
    ctx.stroke();
    for (var ri = 1; ri <= 4; ri++) {
      var rf = ri / 5;
      var rx = lerp(wallX + 2, baseX, rf);
      var ry = lerp(topY, -2, rf);
      ctx.beginPath();
      ctx.moveTo(rx - 4, ry - 2); ctx.lineTo(rx + 4, ry + 2);
      ctx.stroke();
    }
    // Velocity vectors (dy/dt down, dx/dt out!)
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wallX - 6, topY); ctx.lineTo(wallX - 6, topY + 18);
    ctx.moveTo(baseX, -10); ctx.lineTo(baseX + 16 + ext * 10, -10);
    ctx.stroke();
    ctx.restore();

    // Lean sprinter body
    ctx.save();
    ctx.translate(0, -38);
    ctx.rotate((pose.lean || 0) + 0.14 + ext * 0.22);

    // Sprinter legs (explosive flying side-kick on punch!)
    if (ext > 0.25) {
      drawLimb(ctx, -4, 4, -22, 22, 7.5, '#78350f');
      drawLimb(ctx, 4, 2, 36 + ext * 26, -4 - ext * 8, 8.5, '#f59e0b');
      // Kick boot flare
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(38 + ext * 26, -4 - ext * 8, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawLimb(ctx, -4, 4, -18 - wind * 6, 36, 7.5, '#78350f');
      drawLimb(ctx, 4, 4, 16, 36, 7.5, '#b45309');
    }

    // Streamlined sprinter torso
    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.moveTo(-9, 6); ctx.lineTo(10, 6); ctx.lineTo(14, -26); ctx.lineTo(-11, -26); ctx.closePath();
    ctx.fill();
    // Diagonal velocity stripe
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(11, -22); ctx.stroke();

    // Head + aero visor
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath(); ctx.arc(4, -37, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(4, -41); ctx.lineTo(17, -38); ctx.lineTo(6, -34); ctx.closePath(); ctx.fill();

    // Arms swept for velocity
    drawLimb(ctx, -7, -20, -24, -12, 6.5, '#fde68a');
    drawLimb(ctx, 9, -20, 22 - wind * 10, -14, 6.5, '#fde68a');

    if (ext > 0.3 && !lite) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      for (var si = 0; si < 3; si++) {
        ctx.beginPath();
        ctx.moveTo(-10 - si * 8, -26 + si * 16);
        ctx.lineTo(-42 - si * 10, -26 + si * 16);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.restore();
  }

  /* ---------- 4. SGT. SIGN (`signchart`, #8b5cf6) ---------- */
  function drawSgtSign(ctx, pose, t, lite) {
    var ext = pose.punchExt || 0;
    var flipped = ext > 0.38;
    var bob = pose.bob || 0;
    ctx.save();
    ctx.translate(0, bob);

    // Floating Vertical Zero-Line Barrier (x = 0) with - and + zones!
    var barX = flipped ? -28 : 22;
    ctx.save();
    ctx.strokeStyle = flipped ? '#e879f9' : '#a78bfa';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(barX, -92); ctx.lineTo(barX, 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Zero node
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(barX, -48, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('0', barX, -44.5);
    // Floating - / + aura badges
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = flipped ? '#e879f9' : '#60a5fa';
    ctx.fillText(flipped ? '+' : '−', barX + (flipped ? 18 : -18), -66);
    ctx.restore();

    // Tall general stance
    drawLimb(ctx, -8, -36, -13, -3, 9, '#2e1065');
    drawLimb(ctx, 8, -36, 13, -3, 9, '#2e1065');

    ctx.save();
    ctx.translate(0, -40);
    ctx.rotate(pose.lean || 0);

    // Tailored military coat + broad epaulets
    ctx.fillStyle = flipped ? '#a21caf' : '#5b21b6';
    ctx.beginPath();
    ctx.moveTo(-14, 8); ctx.lineTo(14, 8); ctx.lineTo(19, -32); ctx.lineTo(-19, -32); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-23, -33, 10, 5);
    ctx.fillRect(13, -33, 10, 5);

    // Head + Peaked General Cap
    ctx.fillStyle = '#f3e8ff';
    ctx.beginPath(); ctx.arc(2, -44, 11.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3b0764';
    ctx.beginPath();
    ctx.moveTo(-12, -50); ctx.lineTo(17, -50); ctx.lineTo(12, -62); ctx.lineTo(-14, -58); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-10, -52, 26, 2.5);

    // Glowing - / 0 / + Sign Baton sweeping hook!
    var bx = 20 + ext * 34;
    var by = -20 - Math.sin(t * 4) * 3 - ext * 8;
    drawLimb(ctx, 12, -24, bx, by, 7.5, '#c4b5fd');
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(flipped ? -0.35 : 0.45 + Math.sin(t * 3) * 0.15);
    ctx.strokeStyle = flipped ? '#f0abfc' : '#a78bfa';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(0, 22); ctx.stroke();
    ctx.fillStyle = flipped ? '#fde047' : '#38bdf8';
    ctx.beginPath(); ctx.arc(0, -22, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.restore();
    ctx.restore();
  }

  /* ---------- 5. MAX PAYNE-FUL (`optim`, #10b981) ---------- */
  function drawMaxPayneful(ctx, pose, t, lite) {
    var ext = pose.punchExt || 0;
    var bob = pose.bob || 0;
    ctx.save();
    ctx.translate(0, bob);

    // Glowing Parabolic Peak Arch behind Max (f'(x) = 0 vertex!)
    ctx.save();
    ctx.strokeStyle = 'rgba(16,185,129,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-42, 0);
    ctx.quadraticCurveTo(0, -112, 42, 0);
    ctx.stroke();
    // Vertex tangent horizontal bar at peak
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-16, -56); ctx.lineTo(16, -56); ctx.stroke();
    ctx.restore();

    // Heavyweight mountain legs
    drawLimb(ctx, -12, -32, -19, -4, 13, '#064e3b');
    drawLimb(ctx, 12, -32, 19, -4, 13, '#064e3b');

    ctx.save();
    ctx.translate(0, -35);
    ctx.rotate(pose.lean || 0);

    // Mountain-peak torso silhouette (broad trapezoidal apex)
    ctx.fillStyle = '#059669';
    ctx.beginPath();
    ctx.moveTo(-22, 4); ctx.lineTo(22, 4); ctx.lineTo(28, -32); ctx.lineTo(0, -44); ctx.lineTo(-28, -32); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Head + Floating Golden Vertex Crown!
    ctx.fillStyle = '#d1fae5';
    ctx.beginPath(); ctx.arc(2, -46, 12.5, 0, Math.PI * 2); ctx.fill();
    var crownFloat = -62 + Math.sin(t * 5) * 3;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-10, crownFloat); ctx.lineTo(-6, crownFloat - 10); ctx.lineTo(0, crownFloat - 4);
    ctx.lineTo(4, crownFloat - 12); ctx.lineTo(10, crownFloat - 4); ctx.lineTo(14, crownFloat - 10);
    ctx.lineTo(14, crownFloat); ctx.closePath();
    ctx.fill();

    // Massive overhead haymaker fist
    var hx = 22 + ext * 36;
    var hy = -28 - (1 - ext) * 16 + ext * 22;
    drawLimb(ctx, 18, -28, hx, hy, 11, '#10b981');
    drawGlove(ctx, hx, hy, 14.5 + ext * 3, '#047857', '#facc15');
    drawGlove(ctx, -22, -18, 12, '#065f46', '#6ee7b7');

    ctx.restore();
    ctx.restore();
  }

  /* ---------- 6. DOC L'HÔPITAL (`lhop`, #0ea5e9) ---------- */
  function drawDocLhopital(ctx, pose, t, lite) {
    var ext = pose.punchExt || 0;
    var bob = pose.bob || 0;
    ctx.save();
    ctx.translate(0, bob);

    // Tall sleek legs
    drawLimb(ctx, -6, -34, -12, -3, 7.5, '#0c4a6e');
    drawLimb(ctx, 6, -34, 14, -3, 7.5, '#0c4a6e');

    ctx.save();
    ctx.translate(0, -38);
    ctx.rotate(pose.lean || 0);

    // Flaring White Lab Coat with Cyan Trim
    ctx.fillStyle = '#f0f9ff';
    ctx.beginPath();
    ctx.moveTo(-18, 22); ctx.lineTo(14, 18); ctx.lineTo(14, -30); ctx.lineTo(-14, -30); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Tie / collar
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, -28, 5, 18);

    // Head + Glowing Cyan Monocle
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath(); ctx.arc(2, -42, 11.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(8, -43, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(56,189,248,0.45)';
    ctx.fill();

    // Rapier-pointer + Levitating 0/0 Crystal (shatters into twin f'/g' lightning!)
    var rx = 20 + ext * 38;
    var ry = -22;
    drawLimb(ctx, 10, -22, rx, ry, 6.5, '#bae6fd');

    if (ext < 0.35) {
      // Floating glowing 0/0 Crystal
      var cx = rx + 14;
      var cy = ry - 6 + Math.sin(t * 4) * 4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin(t * 2.5) * 0.12);
      ctx.fillStyle = 'rgba(14,165,233,0.32)';
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -17); ctx.lineTo(14, 0); ctx.lineTo(0, 17); ctx.lineTo(-14, 0); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('0/0', 0, 3.5);
      ctx.restore();
    } else {
      // Shattered twin f'/g' lightning bolts!
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(rx, ry - 10); ctx.lineTo(rx + 18, ry - 18); ctx.lineTo(rx + 14, ry - 8); ctx.lineTo(rx + 36, ry - 14);
      ctx.moveTo(rx, ry + 8); ctx.lineTo(rx + 18, ry + 2); ctx.lineTo(rx + 14, ry + 12); ctx.lineTo(rx + 36, ry + 6);
      ctx.stroke();
      if (!lite) {
        ctx.fillStyle = '#e0f2fe';
        ctx.font = 'bold 11px monospace';
        ctx.fillText("f'/g'", rx + 6, ry - 20);
      }
    }
    ctx.restore();
    ctx.restore();
  }

  /* ---------- 7. THE SQUEEZE (`limits`, #ec4899) ---------- */
  function drawTheSqueeze(ctx, pose, t, lite) {
    var ext = pose.punchExt || 0;
    var wind = pose.windup || 0;
    var bob = pose.bob || 0;
    ctx.save();
    ctx.translate(0, bob);

    // Wide grappler stance
    drawLimb(ctx, -11, -32, -18, -3, 10, '#500724');
    drawLimb(ctx, 11, -32, 18, -3, 10, '#500724');

    ctx.save();
    ctx.translate(0, -36);
    ctx.rotate(pose.lean || 0);

    // Grappler torso
    ctx.fillStyle = '#be185d';
    ctx.beginPath();
    ctx.moveTo(-16, 4); ctx.lineTo(16, 4); ctx.lineTo(20, -30); ctx.lineTo(-20, -30); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Masked grappler head
    ctx.fillStyle = '#fce7f3';
    ctx.beginPath(); ctx.arc(0, -42, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ec4899';
    ctx.fillRect(-11, -46, 22, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(2, -44.5, 6, 3);

    // Twin Hydraulic Bracket Wall Gauntlets: [   L   ] closing inward!
    var spread = 24 + wind * 14 + Math.sin(t * 4.5) * 4 - ext * 16;
    var reachX = 16 + ext * 38;
    // Left closing wall [
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(reachX - spread + 8, -44);
    ctx.lineTo(reachX - spread, -44);
    ctx.lineTo(reachX - spread, -4);
    ctx.lineTo(reachX - spread + 8, -4);
    ctx.stroke();
    // Right closing wall ]
    ctx.beginPath();
    ctx.moveTo(reachX + spread - 8, -44);
    ctx.lineTo(reachX + spread, -44);
    ctx.lineTo(reachX + spread, -4);
    ctx.lineTo(reachX + spread - 8, -4);
    ctx.stroke();

    // Glowing limit dot L trapped between brackets
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(reachX, -24, 5 + (ext > 0.5 ? 3 : 0), 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();
  }

  /* ---------- 8. RIEMANN REX (`integrals`, #14b8a6) ---------- */
  function drawRiemannRex(ctx, pose, t, lite) {
    var ext = pose.punchExt || 0;
    var bob = pose.bob || 0;
    ctx.save();
    ctx.translate(0, bob);

    // Animated Stepped Riemann Rectangles under curve behind/ahead of Rex!
    var bars = ext > 0.3 ? 6 : 4;
    var slamScale = ext > 0.5 ? (1 - (ext - 0.5) * 0.45) : (1 + ext * 0.45);
    ctx.save();
    for (var bi = 0; bi < bars; bi++) {
      var bx = -38 + bi * (76 / bars) + ext * 28;
      var bw = (76 / bars) - 2;
      var bh = (24 + Math.sin(bi * 0.9 + t * 2.5) * 14 + bi * 7) * slamScale;
      ctx.fillStyle = 'rgba(20,184,166,0.34)';
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 1.5;
      ctx.fillRect(bx, -bh, bw, bh);
      ctx.strokeRect(bx, -bh, bw, bh);
    }
    ctx.restore();

    // Towering Juggernaut legs
    drawLimb(ctx, -13, -34, -18, -3, 14, '#134e4a');
    drawLimb(ctx, 13, -34, 18, -3, 14, '#134e4a');

    ctx.save();
    ctx.translate(0, -38);
    ctx.rotate(pose.lean || 0);

    // Stepped Bar-Crest Torso (monolithic juggernaut!)
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(-24, -36, 48, 40);
    // Stepped shoulder bar crests
    ctx.fillStyle = '#2dd4bf';
    ctx.fillRect(-26, -44, 12, 10);
    ctx.fillRect(-12, -50, 12, 16);
    ctx.fillRect(2, -54, 12, 20);
    ctx.fillRect(16, -46, 10, 12);

    // Integral symbol ∫ emblem on chest
    ctx.fillStyle = '#ccfbf1';
    ctx.font = 'bold 22px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('∫', 0, -9);

    // Heavy armored helm
    ctx.fillStyle = '#115e59';
    ctx.fillRect(-10, -64, 22, 15);
    ctx.fillStyle = '#5eead4';
    ctx.fillRect(0, -59, 10, 4);

    // Slamming Slab Gauntlet
    var sx = 24 + ext * 34;
    var sy = -22 + (ext > 0.45 ? 36 * (ext - 0.45) * 2 : -18 * ext);
    drawLimb(ctx, 18, -26, sx, sy, 12, '#14b8a6');
    ctx.fillStyle = '#5eead4';
    ctx.fillRect(sx - 10, sy - 10, 22, 20);
    ctx.strokeStyle = '#042f2e';
    ctx.lineWidth = 2;
    ctx.strokeRect(sx - 10, sy - 10, 22, 20);

    ctx.restore();
    ctx.restore();
  }

  /* ---------- 9. THE SURVEY (`mock`, #64748b + exam gold #eab308) ---------- */
  function drawTheSurvey(ctx, pose, t, lite) {
    var ext = pose.punchExt || 0;
    var hover = Math.sin(t * 3.5) * 5 + (pose.bob || 0);
    ctx.save();
    ctx.translate(0, hover - 8);

    // Concentric Rotating Multi-Chapter Rings behind Sentinel!
    var ringColors = ['#ef4444', '#f59e0b', '#8b5cf6', '#10b981', '#0ea5e9', '#ec4899', '#14b8a6'];
    ctx.save();
    ctx.translate(0, -48);
    if (!lite) {
      ctx.strokeStyle = 'rgba(234,179,8,0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
    }
    for (var ci = 0; ci < ringColors.length; ci++) {
      var ang = t * 1.9 + (ci * Math.PI * 2) / ringColors.length;
      var rad = 36 - ext * 10;
      ctx.fillStyle = ringColors[ci];
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * rad, Math.sin(ang) * rad, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(0, -34);
    ctx.rotate(pose.lean || 0);

    // Flowing Exam-Gold Armored Sentinel Cloak
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-22, 28); ctx.lineTo(20, 28); ctx.lineTo(24, -36); ctx.lineTo(-24, -36); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Gold Exam Chest Crest
    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.moveTo(0, -28); ctx.lineTo(12, -12); ctx.lineTo(0, 4); ctx.lineTo(-12, -12); ctx.closePath();
    ctx.fill();

    // Crowned Sentinel Visor
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-12, -38); ctx.lineTo(12, -38); ctx.lineTo(15, -56); ctx.lineTo(0, -64); ctx.lineTo(-15, -56); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-6, -50, 16, 4);

    // Converged Golden Strike Arm
    var fx = 22 + ext * 44;
    var fy = -20;
    drawLimb(ctx, 14, -24, fx, fy, 9, '#94a3b8');
    drawGlove(ctx, fx, fy, 12 + ext * 3, '#eab308', '#fef9c3');

    if (ext > 0.35 && !lite) {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(fx + 10, fy);
      ctx.lineTo(fx + 52, fy);
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
  }

  function drawFighterById(ctx, fighterId, pose, t, equipped, lite) {
    switch (fighterId) {
      case 'player':    drawPlayer(ctx, pose, t, equipped, lite); break;
      case 'chain':     drawKnucklesChainz(ctx, pose, t, lite); break;
      case 'relrates':  drawLadderLarry(ctx, pose, t, lite); break;
      case 'signchart': drawSgtSign(ctx, pose, t, lite); break;
      case 'optim':     drawMaxPayneful(ctx, pose, t, lite); break;
      case 'lhop':      drawDocLhopital(ctx, pose, t, lite); break;
      case 'limits':    drawTheSqueeze(ctx, pose, t, lite); break;
      case 'integrals': drawRiemannRex(ctx, pose, t, lite); break;
      case 'mock':      drawTheSurvey(ctx, pose, t, lite); break;
      default:          drawKnucklesChainz(ctx, pose, t, lite); break;
    }
  }

  /* =========================================================================
   * 3D Studio-Lit Sprite Renderer + Cosmetics + Chapter-Tied VFX Overlays
   * (Sprites are 256×256 RGBA: player faces right, opponents face left, feet at ~90% y)
   * ========================================================================= */
  var SPRITE_DRAW_SIZE = 152;
  var SPRITE_ANCHOR_X = 0.50;
  var SPRITE_ANCHOR_Y = 0.90;

  function drawSparkleStar(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color || '#fef9c3';
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawPlayerCosmetics3DBack(ctx, pose, t, equipped, lite) {
    var eq = equipped || {};
    if (lite) return;

    // Aura radial glow + orbiting energy motes behind 3D fighter
    if (eq.aura) {
      ctx.save();
      var pulse = 0.80 + 0.20 * Math.sin(t * 6.5);
      var grad = ctx.createRadialGradient(4, -56, 8, 4, -56, 62 * pulse);
      grad.addColorStop(0, eq.aura.color || '#38bdf8');
      grad.addColorStop(0.55, 'rgba(56,189,248,0.18)');
      grad.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(4, -56, 62 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.88;
      ctx.fillStyle = eq.aura.accent || '#fde047';
      for (var ai = 0; ai < 5; ai++) {
        var ang = t * 3.8 + ai * ((Math.PI * 2) / 5);
        ctx.beginPath();
        ctx.arc(4 + Math.cos(ang) * 38, -58 + Math.sin(ang) * 30, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Trunks stance floor ring accent
    if (eq.trunks) {
      ctx.save();
      ctx.strokeStyle = eq.trunks.color || '#7c3aed';
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(2, -1, 30, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPlayerCosmetics3DFront(ctx, pose, t, equipped, lite) {
    var eq = equipped || {};
    var sp = pose.spritePose || 'idle';
    if (sp === 'ko') return;

    ctx.save();

    // Headband shimmer + fluttering energy ribbon tails
    if (eq.headband && !lite) {
      var hx = sp === 'dodge' ? 14 : sp === 'punch' ? 14 : 4;
      var hy = sp === 'dodge' ? -68 : -96;
      var wave = Math.sin(t * 9.5) * 4;
      ctx.save();
      ctx.strokeStyle = eq.headband.color || '#f59e0b';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(hx - 14, hy);
      ctx.quadraticCurveTo(hx - 26, hy + 2 + wave, hx - 36, hy + 6 + wave * 1.3);
      ctx.moveTo(hx - 14, hy + 2);
      ctx.quadraticCurveTo(hx - 24, hy + 8 - wave * 0.5, hx - 31, hy + 12 + wave);
      ctx.stroke();
      ctx.strokeStyle = eq.headband.accent || '#fef08a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(hx - 12, hy - 1);
      ctx.lineTo(hx + 12, hy - 1);
      ctx.stroke();
      ctx.restore();
    }

    // Gloves energy glow rings synced to equipped gloves
    if (eq.gloves) {
      var gx = sp === 'punch' ? 42 : sp === 'dodge' ? 16 : sp === 'windup' ? 12 : 24;
      var gy = sp === 'punch' ? -58 : sp === 'dodge' ? -44 : -64;
      var gr = (sp === 'punch' ? 16 : 11) + Math.sin(t * 8) * 1.4;
      ctx.save();
      var gGrad = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr * 1.45);
      gGrad.addColorStop(0, eq.gloves.accent || '#fef08a');
      gGrad.addColorStop(0.5, eq.gloves.color || '#ef4444');
      gGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = sp === 'punch' ? 0.72 : 0.48;
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.arc(gx, gy, gr * 1.45, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = eq.gloves.accent || '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(gx, gy, gr * 0.78, 0, Math.PI * 2);
      ctx.stroke();

      // Speed flare on counter punch
      if (sp === 'punch' && (pose.punchExt || 0) > 0.35 && !lite) {
        ctx.strokeStyle = eq.gloves.accent || '#bae6fd';
        ctx.lineWidth = 2.6;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(gx - 8, gy - 10); ctx.lineTo(gx - 42, gy - 14);
        ctx.moveTo(gx - 8, gy + 10); ctx.lineTo(gx - 38, gy + 14);
        ctx.stroke();
      }
      ctx.restore();
    } else if (sp === 'punch' && (pose.punchExt || 0) > 0.35 && !lite) {
      // Default cyan counter speed flare
      ctx.save();
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.moveTo(32, -68); ctx.lineTo(-4, -72);
      ctx.moveTo(32, -48); ctx.lineTo(0, -44);
      ctx.stroke();
      ctx.restore();
    }

    // Championship Belt golden gleam + orbiting crown/waist sparkles
    if (eq.belt) {
      var bx = sp === 'dodge' ? -2 : 4;
      var by = sp === 'dodge' ? -44 : -55;
      ctx.save();
      var bGrad = ctx.createRadialGradient(bx, by, 2, bx, by, 22);
      bGrad.addColorStop(0, eq.belt.accent || '#fef9c3');
      bGrad.addColorStop(0.45, eq.belt.color || '#eab308');
      bGrad.addColorStop(1, 'rgba(234,179,8,0)');
      ctx.globalAlpha = 0.58 + 0.22 * Math.sin(t * 7);
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.ellipse(bx, by, 22, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      if (!lite) {
        var sp1 = 5.5 + Math.sin(t * 9) * 2;
        var sp2 = 4.2 + Math.cos(t * 8) * 1.8;
        drawSparkleStar(ctx, bx + 11, by - 4, sp1, '#fef9c3');
        drawSparkleStar(ctx, bx - 10, by + 3, sp2, eq.belt.color || '#facc15');
        drawSparkleStar(ctx, bx + 4, -108 + Math.sin(t * 6) * 2, 4.8, '#fde047');
      }
      ctx.restore();
    }

    ctx.restore();
  }

  /* Chapter-tied VFX overlays for 3D Opponents (local space: feet at (0,0), facing LEFT -x!) */
  function drawChapterVfx3DBack(ctx, fighterId, pose, t, lite) {
    if (lite || pose.spritePose === 'ko') return;
    var ext = pose.punchExt || 0;
    var w = pose.windup || 0;
    var active = Math.max(ext, w * 0.75);

    ctx.save();
    if (fighterId === 'chain') {
      // Glowing concentric nested chain rings f(g(x)) behind Knuckles
      ctx.translate(4, -64);
      var rOut = 42 + w * 6 + ext * 8;
      ctx.strokeStyle = 'rgba(239,68,68,' + (0.35 + active * 0.45) + ')';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, rOut, 0.35 + t * 1.8, Math.PI * 1.7 + t * 1.8);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(251,146,60,' + (0.4 + active * 0.5) + ')';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(-ext * 22, -ext * 8, 25, -t * 3.0, Math.PI * 1.75 - t * 3.0);
      ctx.stroke();
    } else if (fighterId === 'relrates') {
      // Glowing wall-ladder right triangle prop behind Larry
      var slide = Math.sin(t * 3.2) * 5 + ext * 22;
      var wallX = 36;
      var topY = clamp(-96 + slide * 0.85, -102, -32);
      var baseX = clamp(-14 - slide, -48, 8);
      ctx.strokeStyle = 'rgba(245,158,11,' + (0.34 + active * 0.45) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wallX, -104); ctx.lineTo(wallX, 0); ctx.lineTo(baseX - 8, 0);
      ctx.stroke();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wallX - 2, topY); ctx.lineTo(baseX, -2);
      ctx.stroke();
    } else if (fighterId === 'optim') {
      // Glowing parabolic peak arch f'(x)=0 behind Max
      ctx.strokeStyle = 'rgba(16,185,129,' + (0.38 + active * 0.48) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-48, 0);
      ctx.quadraticCurveTo(0, -134 - ext * 16, 48, 0);
      ctx.stroke();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-22, -68 - ext * 8); ctx.lineTo(22, -68 - ext * 8);
      ctx.stroke();
    } else if (fighterId === 'integrals') {
      // Glowing stepped Riemann rectangle slices under curve behind Rex
      var bars = ext > 0.25 ? 6 : 4;
      var slamScale = ext > 0.5 ? (1 - (ext - 0.5) * 0.4) : (1 + ext * 0.45);
      for (var bi = 0; bi < bars; bi++) {
        var bx = -44 + bi * (88 / bars) - ext * 26;
        var bw = (88 / bars) - 2;
        var bh = (26 + Math.sin(bi * 0.9 + t * 2.5) * 14 + bi * 7) * slamScale;
        ctx.fillStyle = 'rgba(20,184,166,' + (0.20 + active * 0.28) + ')';
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 1.5;
        ctx.fillRect(bx, -bh, bw, bh);
        ctx.strokeRect(bx, -bh, bw, bh);
      }
    } else if (fighterId === 'mock') {
      // Concentric rotating 7-chapter-color ring behind The Survey
      var ringColors = ['#ef4444', '#f59e0b', '#8b5cf6', '#10b981', '#0ea5e9', '#ec4899', '#14b8a6'];
      ctx.translate(0, -64);
      ctx.strokeStyle = 'rgba(234,179,8,' + (0.38 + active * 0.45) + ')';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.stroke();
      for (var ci = 0; ci < ringColors.length; ci++) {
        var ang = t * 2.0 + (ci * Math.PI * 2) / ringColors.length;
        var rad = 42 - ext * 10;
        ctx.fillStyle = ringColors[ci];
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * rad, Math.sin(ang) * rad, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawChapterVfx3DFront(ctx, fighterId, pose, t, lite) {
    if (lite || pose.spritePose === 'ko') return;
    var ext = pose.punchExt || 0;
    var w = pose.windup || 0;
    if (ext < 0.08 && w < 0.15) {
      // Subtle signature idle accent for signchart / lhop / limits
      if (fighterId === 'lhop') {
        ctx.save();
        var cy = -72 + Math.sin(t * 4) * 4;
        ctx.translate(-34, cy);
        ctx.fillStyle = 'rgba(14,165,233,0.28)';
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, -14); ctx.lineTo(12, 0); ctx.lineTo(0, 14); ctx.lineTo(-12, 0); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('0/0', 0, 3);
        ctx.restore();
      }
      return;
    }

    ctx.save();
    if (fighterId === 'chain') {
      // Linked fiery chain rings + uppercut slash arc punching LEFT (-x)
      var gx = -28 - ext * 44;
      var gy = -56 - ext * 22;
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 3;
      for (var ci = 1; ci <= 4; ci++) {
        var frac = ci / 5;
        ctx.beginPath();
        ctx.ellipse(lerp(-10, gx, frac), lerp(-60, gy, frac), 6, 3.5, -0.4, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (ext > 0.22) {
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(gx + 10, gy + 12, 34, Math.PI * 0.72, Math.PI * 1.65);
        ctx.stroke();
      }
    } else if (fighterId === 'relrates') {
      // Glowing velocity vector arrows (dy/dt down, dx/dt left!) + speed lines
      ctx.strokeStyle = '#fde047';
      ctx.fillStyle = '#fde047';
      ctx.lineWidth = 2.6;
      var vx = -22 - ext * 46;
      ctx.beginPath();
      ctx.moveTo(vx + 36, -64); ctx.lineTo(vx, -64);
      ctx.moveTo(vx + 8, -70); ctx.lineTo(vx, -64); ctx.lineTo(vx + 8, -58);
      ctx.moveTo(32, -92); ctx.lineTo(32, -58 - (1 - ext) * 14);
      ctx.stroke();
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('dx/dt', vx + 16, -74);
    } else if (fighterId === 'signchart') {
      // Dashed zero-line barrier + sweeping sign-flip beam (- -> +)
      var flipped = ext > 0.35;
      var barX = flipped ? -56 : -24;
      ctx.strokeStyle = flipped ? '#e879f9' : '#a78bfa';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(barX, -112); ctx.lineTo(barX, 2); ctx.stroke();
      ctx.setLineDash([]);
      if (ext > 0.15) {
        var beamGrad = ctx.createLinearGradient(0, -64, -95 * ext, -64);
        beamGrad.addColorStop(0, 'rgba(139,92,246,0.15)');
        beamGrad.addColorStop(1, flipped ? 'rgba(232,121,249,0.85)' : 'rgba(96,165,250,0.8)');
        ctx.strokeStyle = beamGrad;
        ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(-12, -64); ctx.lineTo(-18 - ext * 76, -64); ctx.stroke();
      }
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = flipped ? '#f0abfc' : '#60a5fa';
      ctx.fillText(flipped ? '+ 0 −' : '− 0 +', barX, -86);
    } else if (fighterId === 'optim') {
      // Parabolic peak vertex shockwave slam!
      if (ext > 0.25) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(-28 - ext * 26, -34, 24 + ext * 20, Math.PI * 0.85, Math.PI * 2.15);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText("f'=0", -28 - ext * 24, -64);
      }
    } else if (fighterId === 'lhop') {
      // 0/0 prism shattering into twin f'/g' cyan lightning bolts!
      var rx = -24 - ext * 44;
      var ry = -64;
      if (ext < 0.30) {
        ctx.save();
        ctx.translate(rx, ry);
        ctx.fillStyle = 'rgba(14,165,233,0.38)';
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -18); ctx.lineTo(15, 0); ctx.lineTo(0, 18); ctx.lineTo(-15, 0); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('0/0', 0, 3.5);
        ctx.restore();
      } else {
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(rx + 26, ry - 12); ctx.lineTo(rx + 4, ry - 20); ctx.lineTo(rx + 10, ry - 9); ctx.lineTo(rx - 22, ry - 16);
        ctx.moveTo(rx + 26, ry + 10); ctx.lineTo(rx + 4, ry + 2); ctx.lineTo(rx + 10, ry + 13); ctx.lineTo(rx - 22, ry + 6);
        ctx.stroke();
        ctx.fillStyle = '#e0f2fe';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText("f'/g'", rx - 4, ry - 24);
      }
    } else if (fighterId === 'limits') {
      // Closing squeeze brackets [ L ] clamping inward!
      var spread = 32 + w * 14 - ext * 22;
      var reachX = -22 - ext * 44;
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(reachX - spread + 8, -88);
      ctx.lineTo(reachX - spread, -88);
      ctx.lineTo(reachX - spread, -40);
      ctx.lineTo(reachX - spread + 8, -40);
      ctx.moveTo(reachX + spread - 8, -88);
      ctx.lineTo(reachX + spread, -88);
      ctx.lineTo(reachX + spread, -40);
      ctx.lineTo(reachX + spread - 8, -40);
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(reachX, -64, 5.5 + ext * 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (fighterId === 'integrals') {
      // Forward slamming Riemann slices flash
      if (ext > 0.25) {
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-26 - ext * 38, -82); ctx.lineTo(-26 - ext * 38, -6);
        ctx.stroke();
        ctx.fillStyle = '#ccfbf1';
        ctx.font = 'bold 18px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText('∫', -36 - ext * 34, -52);
      }
    } else if (fighterId === 'mock') {
      // Golden exam convergence beam!
      if (ext > 0.22) {
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-18, -64); ctx.lineTo(-26 - ext * 72, -64);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawFighter3D(ctx, fighterId, pose, t, equipped, lite, img) {
    if (!img) return false;
    var bob = pose.bob || 0;
    var tilt = pose.tilt3d || 0;
    var sz = SPRITE_DRAW_SIZE;
    var pal = FIGHTER_PALETTES[fighterId] || FIGHTER_PALETTES.chain;

    ctx.save();
    ctx.translate(0, bob);

    // Subtle rim backlight halo so 3D studio render pops off dark arena
    if (!lite && pose.spritePose !== 'ko') {
      ctx.save();
      var halo = ctx.createRadialGradient(0, -58, 6, 0, -58, 54);
      halo.addColorStop(0, pal.glow);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -58, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Back cosmetics / chapter VFX
    if (fighterId === 'player') {
      drawPlayerCosmetics3DBack(ctx, pose, t, equipped, lite);
    } else {
      drawChapterVfx3DBack(ctx, fighterId, pose, t, lite);
    }

    // Draw the crisp 256×256 Blender sprite anchored at feet (0, 0)
    ctx.save();
    if (tilt) ctx.rotate(tilt);
    if (ctx.imageSmoothingEnabled !== undefined) ctx.imageSmoothingEnabled = true;
    try { ctx.imageSmoothingQuality = 'high'; } catch (_) {}
    ctx.drawImage(img, -sz * SPRITE_ANCHOR_X, -sz * SPRITE_ANCHOR_Y, sz, sz);
    ctx.restore();

    // Front cosmetics / chapter VFX
    if (fighterId === 'player') {
      drawPlayerCosmetics3DFront(ctx, pose, t, equipped, lite);
    } else {
      drawChapterVfx3DFront(ctx, fighterId, pose, t, lite);
    }

    ctx.restore();
    return true;
  }

  /* =========================================================================
   * Main Arena Mount Controller
   * ========================================================================= */

  function mount(containerEl) {
    if (!containerEl) throw new Error('M138Arena.mount requires a container element');

    var prefersReduced = false;
    try {
      prefersReduced = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {}

    var state = {
      opponentId: 'chain',
      equipped: resolveEquipped(null),
      playerHpPct: 100,
      oppHpPct: 100,
      combo: 0,
      style: 0,
      windup: 0,
      lite: prefersReduced,
      renderMode: globalRenderMode,
      anim: null,          // { type, startMs, durMs, opponentId, onDone, doneCalled, hitstopDone }
      popups: [],          // { text, tone, x, y, startMs, durMs }
      sparks: [],          // { x, y, vx, vy, color, life, maxLife }
      shakeMs: 0,
      flashColor: null,
      flashUntil: 0,
      koSide: null,        // 'player' | 'opp' | null
      victoryHeld: false,
      destroyed: false
    };

    function wants3D() {
      return state.renderMode === '3d' && !state.lite && !isBodyLite();
    }

    // Build DOM Shell (Crisp HUD overlay + High-DPI Canvas)
    containerEl.innerHTML = '';
    var stageEl = document.createElement('div');
    stageEl.className = 'arena-stage';
    stageEl.setAttribute('data-render-mode', wants3D() ? '3d' : '2d');
    stageEl.innerHTML =
      '<div class="arena-hud">' +
        '<div class="arena-hud-side arena-hud-player">' +
          '<div class="arena-hud-label"><span>YOU</span><span class="arena-hp-val" data-role="p-hp-txt">100%</span></div>' +
          '<div class="arena-hp-track"><div class="arena-hp-fill arena-hp-p" data-role="p-hp-bar" style="width:100%"></div></div>' +
        '</div>' +
        '<div class="arena-hud-center">' +
          '<div class="arena-style-badge" data-role="style-badge" data-grade="D">D</div>' +
          '<div class="arena-combo-txt" data-role="combo-txt">0x</div>' +
        '</div>' +
        '<div class="arena-hud-side arena-hud-opp">' +
          '<div class="arena-hud-label"><span class="arena-hp-val" data-role="o-hp-txt">100%</span> <span class="arena-opp-name" data-role="opp-name">Knuckles Chainz</span></div>' +
          '<div class="arena-hp-track"><div class="arena-hp-fill arena-hp-o" data-role="o-hp-bar" style="width:100%"></div></div>' +
        '</div>' +
      '</div>' +
      '<canvas class="arena-canvas" width="460" height="196" aria-label="Calculus Fight Arena"></canvas>' +
      '<div class="arena-banner" data-role="banner" aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap"></div>';

    containerEl.appendChild(stageEl);

    var canvas = stageEl.querySelector('.arena-canvas');
    var pHpBar = stageEl.querySelector('[data-role="p-hp-bar"]');
    var pHpTxt = stageEl.querySelector('[data-role="p-hp-txt"]');
    var oHpBar = stageEl.querySelector('[data-role="o-hp-bar"]');
    var oHpTxt = stageEl.querySelector('[data-role="o-hp-txt"]');
    var oppNameEl = stageEl.querySelector('[data-role="opp-name"]');
    var styleBadge = stageEl.querySelector('[data-role="style-badge"]');
    var comboTxt = stageEl.querySelector('[data-role="combo-txt"]');
    var bannerEl = stageEl.querySelector('[data-role="banner"]');

    var ctx = null;
    try { ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null; } catch (_) { ctx = null; }

    var rafId = null;
    var animTimer = null;
    var cssW = 460;
    var cssH = 196;

    function resizeCanvas() {
      if (!canvas || !stageEl) return;
      var rect = stageEl.getBoundingClientRect ? stageEl.getBoundingClientRect() : { width: 460, height: 196 };
      cssW = Math.max(280, Math.round(rect.width || 460));
      cssH = Math.max(168, Math.round(rect.height || 196));
      var dpr = state.lite ? 1 : Math.min(2, (root.devicePixelRatio || 1));
      var targetW = Math.round(cssW * dpr);
      var targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      if (ctx && ctx.setTransform) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }

    function updateHud() {
      var meta = getOpponentMeta(state.opponentId);
      var pPct = clamp(Math.round(state.playerHpPct), 0, 100);
      var oPct = clamp(Math.round(state.oppHpPct), 0, 100);
      if (pHpBar) pHpBar.style.width = pPct + '%';
      if (pHpTxt) pHpTxt.textContent = pPct + '%';
      if (oHpBar) {
        oHpBar.style.width = oPct + '%';
        oHpBar.style.background = 'linear-gradient(90deg,' + meta.color + ',' + meta.accent + ')';
      }
      if (oHpTxt) oHpTxt.textContent = oPct + '%';
      if (oppNameEl) oppNameEl.textContent = meta.name;
      var grade = styleGrade(state.style);
      if (styleBadge) {
        styleBadge.textContent = grade;
        styleBadge.setAttribute('data-grade', grade);
      }
      if (comboTxt) {
        comboTxt.textContent = state.combo > 0 ? (state.combo + 'x') : '—';
        comboTxt.classList.toggle('is-hot', state.combo >= 3);
      }
      stageEl.setAttribute('data-opp', state.opponentId);
      stageEl.setAttribute('data-render-mode', wants3D() ? '3d' : '2d');
    }

    function spawnSparks(x, y, color, count) {
      if (state.lite) return;
      for (var i = 0; i < count; i++) {
        var ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
        var spd = 70 + Math.random() * 140;
        state.sparks.push({
          x: x, y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 35,
          color: i % 2 === 0 ? color : '#fef08a',
          life: 0,
          maxLife: 0.28 + Math.random() * 0.22
        });
      }
    }

    function addPopup(text, tone, xFrac) {
      if (!text) return;
      state.popups.push({
        text: String(text),
        tone: tone || 'good',
        xFrac: xFrac != null ? xFrac : 0.5,
        startMs: performance.now ? performance.now() : Date.now(),
        durMs: 820
      });
    }

    function computePoses(nowMs) {
      var t = nowMs * 0.001;
      var pBaseX = cssW * 0.25;
      var oBaseX = cssW * 0.75;
      var floorY = cssH - 18;
      var ringSpan = oBaseX - pBaseX;

      var pBreath = Math.sin(t * 4.8);
      var oBreath = Math.sin(t * 4.2 + 1.2);
      var pPose = {
        x: pBaseX, y: floorY, y3d: floorY,
        sx: 1 - pBreath * 0.012, sy: 1 + pBreath * 0.022,
        lean: 0, tilt3d: 0, bob: Math.sin(t * 5.2) * 2.5,
        punchExt: 0, guardUp: 1, victory: 0, velX: 0,
        spritePose: 'idle', afterimages: []
      };
      var oPose = {
        x: oBaseX, y: floorY, y3d: floorY,
        sx: 1 - oBreath * 0.012, sy: 1 + oBreath * 0.022,
        lean: 0, tilt3d: 0, bob: Math.sin(t * 4.4 + 1.2) * 2.2,
        punchExt: 0, windup: state.windup, velX: 0,
        spritePose: 'idle', afterimages: []
      };

      // Held KO or Victory states
      if (state.koSide === 'opp') {
        oPose.lean = -1.35;
        oPose.y = floorY + 12;
        oPose.y3d = floorY + 2;
        oPose.x = oBaseX + 26;
        oPose.bob = 0;
        oPose.sx = 1; oPose.sy = 1;
        oPose.spritePose = 'ko';
        pPose.victory = 1;
        pPose.spritePose = 'punch';
        pPose.bob = Math.abs(Math.sin(t * 6.5)) * -6;
      } else if (state.koSide === 'player') {
        pPose.lean = -1.35;
        pPose.y = floorY + 12;
        pPose.y3d = floorY + 2;
        pPose.x = pBaseX - 26;
        pPose.bob = 0;
        pPose.sx = 1; pPose.sy = 1;
        pPose.spritePose = 'ko';
      }
      if (state.victoryHeld) {
        pPose.victory = 1;
        pPose.spritePose = 'punch';
        pPose.bob = Math.abs(Math.sin(t * 7)) * -8;
      }

      // Windup progressive telegraph (when idle & recall timer active)
      if (!state.anim && state.windup > 0) {
        var w = clamp(state.windup, 0, 1);
        oPose.x = oBaseX + w * 22;
        oPose.lean = -w * 0.24;
        oPose.tilt3d = w * 0.09;
        oPose.sx = 1 + w * 0.10;
        oPose.sy = 1 - w * 0.12;
        oPose.bob = Math.sin(t * (12 + w * 22)) * (1 + w * 2.5);
        oPose.windup = w;
        oPose.spritePose = 'windup';
      }

      var anim = state.anim;
      if (!anim) return { pPose: pPose, oPose: oPose, floorY: floorY };

      var elapsed = nowMs - anim.startMs;
      var dur = anim.durMs;
      // Brief 50ms hitstop at peak impact (~44%-50%) for punch/counter/hit
      var u = clamp(elapsed / dur, 0, 1);
      if (!state.lite && (anim.type === 'counter' || anim.type === 'punch' || anim.type === 'hit')) {
        if (elapsed >= dur * 0.42 && elapsed <= dur * 0.42 + 50) {
          u = 0.44; // Freeze crisp impact frame!
        }
      }

      var type = anim.type;

      if (type === 'counter') {
        // Player explosive counterattack across the ring!
        if (u < 0.20) {
          // Anticipation crouch
          var a = u / 0.20;
          pPose.x = pBaseX - a * 18;
          pPose.sx = 1 + a * 0.12;
          pPose.sy = 1 - a * 0.16;
          pPose.lean = -a * 0.18;
          pPose.tilt3d = -a * 0.08;
          pPose.spritePose = 'windup';
        } else if (u < 0.56) {
          // Explosive lunge across the ring + stretch!
          var l = easeOutCubic((u - 0.20) / 0.36);
          pPose.x = lerp(pBaseX - 18, oBaseX - 42, l);
          pPose.sx = 1 + (1 - l) * 0.18;
          pPose.sy = 1 - (1 - l) * 0.08;
          pPose.lean = 0.22 * l;
          pPose.tilt3d = 0.10 * l;
          pPose.punchExt = clamp((u - 0.24) / 0.22, 0, 1);
          pPose.velX = 120;
          pPose.spritePose = 'punch';
          // Motion afterimages
          if (!state.lite) {
            pPose.afterimages = [
              { x: lerp(pBaseX, pPose.x, 0.35), y: floorY, alpha: 0.20 },
              { x: lerp(pBaseX, pPose.x, 0.68), y: floorY, alpha: 0.34 }
            ];
          }
          // Opponent impact recoil
          if (u >= 0.42) {
            var r = clamp((u - 0.42) / 0.18, 0, 1);
            oPose.x = oBaseX + r * 32;
            oPose.lean = -r * 0.42;
            oPose.tilt3d = r * 0.12;
            oPose.sx = 1 - r * 0.14;
            oPose.sy = 1 + r * 0.12;
            oPose.spritePose = 'hit';
            if (!anim.impactFired) {
              anim.impactFired = true;
              state.shakeMs = 150;
              state.flashColor = 'rgba(56,189,248,0.24)';
              state.flashUntil = nowMs + 120;
              spawnSparks(oBaseX - 18, floorY - 58, '#38bdf8', 12);
            }
          }
        } else {
          // Overshoot & athletic settle back to stance
          var s = easeOutBack((u - 0.56) / 0.44);
          pPose.x = lerp(oBaseX - 42, pBaseX, s);
          pPose.punchExt = Math.max(0, 1 - (u - 0.56) * 4);
          pPose.lean = lerp(0.22, 0, s);
          pPose.tilt3d = lerp(0.10, 0, s);
          pPose.spritePose = u < 0.72 ? 'punch' : 'idle';
          oPose.x = lerp(oBaseX + 32, oBaseX, easeOutCubic((u - 0.56) / 0.44));
          oPose.lean = lerp(-0.42, 0, easeOutCubic((u - 0.56) / 0.44));
          oPose.tilt3d = lerp(0.12, 0, easeOutCubic((u - 0.56) / 0.44));
          oPose.spritePose = u < 0.78 ? 'hit' : 'idle';
        }
      } else if (type === 'dodge') {
        // Opponent lunges with chapter signature AND Player performs deep athletic slip + afterimages!
        if (u < 0.22) {
          var da = u / 0.22;
          oPose.x = oBaseX + da * 22;
          oPose.windup = 0.7 + da * 0.3;
          oPose.spritePose = 'windup';
          pPose.sx = 1 + da * 0.08;
          pPose.sy = 1 - da * 0.10;
          pPose.spritePose = u > 0.14 ? 'dodge' : 'idle';
        } else if (u < 0.62) {
          var dl = easeOutCubic((u - 0.22) / 0.40);
          oPose.x = lerp(oBaseX + 22, pBaseX + 32, dl);
          oPose.punchExt = clamp((u - 0.26) / 0.24, 0, 1);
          oPose.lean = 0.22 * dl;
          oPose.tilt3d = -0.10 * dl;
          oPose.spritePose = 'punch';
          if (state.opponentId === 'optim') {
            // Max climbs parabolic peak then drops!
            oPose.y = floorY - Math.sin(dl * Math.PI) * 52;
            oPose.y3d = oPose.y;
          }
          // Player deep slip back & down!
          var slip = Math.sin(clamp((u - 0.20) / 0.44, 0, 1) * Math.PI);
          pPose.x = pBaseX - slip * 44;
          pPose.y = floorY + slip * 8;
          pPose.y3d = floorY + slip * 4;
          pPose.lean = -slip * 0.52;
          pPose.tilt3d = -slip * 0.10;
          pPose.sy = 1 - slip * 0.14;
          pPose.sx = 1 + slip * 0.12;
          pPose.spritePose = 'dodge';
          if (!state.lite) {
            pPose.afterimages = [
              { x: pBaseX - slip * 12, y: floorY, alpha: 0.28 },
              { x: pBaseX - slip * 26, y: floorY + 3, alpha: 0.18 }
            ];
          }
        } else {
          var ds = easeOutCubic((u - 0.62) / 0.38);
          oPose.x = lerp(pBaseX + 32, oBaseX, ds);
          oPose.punchExt = Math.max(0, 1 - ds * 3);
          oPose.spritePose = u < 0.72 ? 'punch' : 'idle';
          pPose.x = lerp(pBaseX - 18, pBaseX, ds);
          pPose.lean = lerp(-0.18, 0, ds);
          pPose.tilt3d = lerp(-0.06, 0, ds);
          pPose.spritePose = u < 0.72 ? 'dodge' : 'idle';
        }
      } else if (type === 'punch' || type === 'hit') {
        // Opponent chapter signature lands on Player -> heavy recoil + ring shake!
        if (u < 0.22) {
          var pa = u / 0.22;
          oPose.x = oBaseX + pa * 26;
          oPose.windup = 1;
          oPose.sy = 1 - pa * 0.14;
          oPose.sx = 1 + pa * 0.12;
          oPose.tilt3d = pa * 0.08;
          oPose.spritePose = 'windup';
          if (state.opponentId === 'optim') {
            oPose.y = floorY - pa * 46;
            oPose.y3d = oPose.y;
          }
        } else if (u < 0.58) {
          var pl = easeOutCubic((u - 0.22) / 0.36);
          oPose.x = lerp(oBaseX + 26, pBaseX + 38, pl);
          oPose.punchExt = clamp((u - 0.25) / 0.22, 0, 1);
          oPose.lean = 0.25 * pl;
          oPose.tilt3d = -0.10 * pl;
          oPose.spritePose = 'punch';
          if (state.opponentId === 'optim') {
            oPose.y = lerp(floorY - 46, floorY, easeInCubic(pl));
            oPose.y3d = oPose.y;
          } else if (state.opponentId === 'chain') {
            oPose.y = floorY - Math.sin(pl * Math.PI) * 26;
            oPose.y3d = oPose.y;
          }
          if (!state.lite) {
            oPose.afterimages = [
              { x: lerp(oBaseX, oPose.x, 0.4), y: oPose.y, alpha: 0.20 },
              { x: lerp(oBaseX, oPose.x, 0.72), y: oPose.y, alpha: 0.32 }
            ];
          }
          if (u >= 0.42) {
            var pr = clamp((u - 0.42) / 0.18, 0, 1);
            pPose.x = pBaseX - pr * 46;
            pPose.lean = -pr * 0.56;
            pPose.tilt3d = -pr * 0.14;
            pPose.sx = 1 - pr * 0.14;
            pPose.sy = 1 + pr * 0.12;
            pPose.spritePose = 'hit';
            if (!anim.impactFired) {
              anim.impactFired = true;
              state.shakeMs = 200;
              state.flashColor = 'rgba(239,68,68,0.28)';
              state.flashUntil = nowMs + 150;
              spawnSparks(pBaseX + 12, floorY - 56, getOpponentMeta(state.opponentId).color, 14);
            }
          }
        } else {
          var ps = easeOutCubic((u - 0.58) / 0.42);
          oPose.x = lerp(pBaseX + 38, oBaseX, ps);
          oPose.punchExt = Math.max(0, 1 - ps * 3);
          oPose.spritePose = u < 0.72 ? 'punch' : 'idle';
          pPose.x = lerp(pBaseX - 46, pBaseX, ps);
          pPose.lean = lerp(-0.56, 0, ps);
          pPose.tilt3d = lerp(-0.14, 0, ps);
          pPose.spritePose = u < 0.78 ? 'hit' : 'idle';
        }
      } else if (type === 'ko') {
        // Opponent knockdown & hold final frame!
        var ku = easeOutCubic(u);
        oPose.x = oBaseX + ku * 34;
        oPose.y = floorY - Math.sin(ku * Math.PI) * 32 + ku * 14;
        oPose.y3d = floorY - Math.sin(ku * Math.PI) * 26 + ku * 2;
        oPose.lean = -ku * 1.38;
        oPose.tilt3d = 0;
        oPose.bob = 0;
        oPose.sx = 1; oPose.sy = 1;
        oPose.spritePose = u < 0.24 ? 'hit' : 'ko';
        pPose.victory = clamp((u - 0.45) / 0.55, 0, 1);
        pPose.spritePose = u < 0.30 || u > 0.55 ? 'punch' : 'idle';
        if (u > 0.55) pPose.bob = -Math.abs(Math.sin((u - 0.55) * Math.PI * 3)) * 12;
        if (u >= 0.2 && !anim.impactFired) {
          anim.impactFired = true;
          state.shakeMs = 220;
          spawnSparks(oBaseX, floorY - 40, '#facc15', 16);
        }
      } else if (type === 'victory') {
        pPose.victory = easeOutBack(clamp(u * 1.5, 0, 1));
        pPose.spritePose = 'punch';
        pPose.bob = -Math.abs(Math.sin(u * Math.PI * 2)) * 18;
        if (!anim.impactFired) {
          anim.impactFired = true;
          spawnSparks(pBaseX, floorY - 82, '#facc15', 14);
        }
      }

      if (elapsed >= dur) {
        if (type === 'ko') state.koSide = 'opp';
        if (type === 'victory') state.victoryHeld = true;
        var cb = anim.onDone;
        state.anim = null;
        if (cb && !anim.doneCalled) {
          anim.doneCalled = true;
          try { cb(); } catch (_) {}
        }
      }

      return { pPose: pPose, oPose: oPose, floorY: floorY, ringSpan: ringSpan };
    }

    function drawBackdrop(meta, t) {
      // Dynamic chapter spotlight background
      var grad = ctx.createLinearGradient(0, 0, 0, cssH);
      grad.addColorStop(0, meta.bg1);
      grad.addColorStop(0.76, meta.bg2);
      grad.addColorStop(1, '#090d16');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssW, cssH);

      // Subtle chalkboard coordinate grid in background
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.045)';
      ctx.lineWidth = 1;
      for (var gx = 24; gx < cssW; gx += 32) {
        ctx.beginPath(); ctx.moveTo(gx, 36); ctx.lineTo(gx, cssH - 22); ctx.stroke();
      }
      for (var gy = 48; gy < cssH - 20; gy += 28) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(cssW, gy); ctx.stroke();
      }

      // Chapter ambient spotlight cone
      if (!state.lite) {
        var spot = ctx.createRadialGradient(cssW * 0.72, cssH * 0.35, 10, cssW * 0.72, cssH * 0.55, cssW * 0.42);
        spot.addColorStop(0, meta.glow);
        spot.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = spot;
        ctx.fillRect(0, 0, cssW, cssH);
      }

      // Boxing Ring Ropes
      var ropeYs = [cssH - 66, cssH - 46, cssH - 28];
      for (var ri = 0; ri < ropeYs.length; ri++) {
        ctx.strokeStyle = ri === 0 ? meta.color : 'rgba(148,163,184,0.32)';
        ctx.lineWidth = ri === 0 ? 2 : 1.5;
        ctx.beginPath();
        ctx.moveTo(12, ropeYs[ri]);
        ctx.lineTo(cssW - 12, ropeYs[ri]);
        ctx.stroke();
      }
      // Corner Ring Posts
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(6, cssH - 76, 8, 58);
      ctx.fillStyle = meta.color;
      ctx.fillRect(cssW - 14, cssH - 76, 8, 58);

      // Mat Canvas Floor
      var matGrad = ctx.createLinearGradient(0, cssH - 26, 0, cssH);
      matGrad.addColorStop(0, '#1e293b');
      matGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = matGrad;
      ctx.fillRect(0, cssH - 24, cssW, 24);
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, cssH - 24); ctx.lineTo(cssW, cssH - 24); ctx.stroke();

      // Center Ring Emblem
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.ellipse(cssW * 0.5, cssH - 13, 38, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    function drawWindupTelegraph(oPose, meta, t) {
      if (state.windup <= 0.02 || state.anim) return;
      var w = clamp(state.windup, 0, 1);
      ctx.save();
      // Glowing expanding warning arc & tension ring on opponent
      var pulseR = 26 + w * 26 + Math.sin(t * 20) * 3;
      ctx.strokeStyle = w > 0.7 ? '#ef4444' : meta.color;
      ctx.lineWidth = 2.5 + w * 2;
      ctx.globalAlpha = 0.25 + w * 0.55;
      ctx.beginPath();
      ctx.arc(oPose.x, oPose.y - 52, pulseR, -Math.PI * 0.75, Math.PI * 0.75);
      ctx.stroke();

      // Telegraph danger arc sweeping toward Player
      ctx.strokeStyle = w > 0.75 ? '#fde047' : meta.accent;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(oPose.x - 16, oPose.y - 52);
      ctx.quadraticCurveTo(cssW * 0.5, oPose.y - 78 - w * 14, cssW * 0.28, oPose.y - 52);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    var lastFrameMs = 0;

    function renderFrame(nowMs) {
      if (state.destroyed) return;
      if (!ctx) return;

      var dt = lastFrameMs ? Math.min(0.05, (nowMs - lastFrameMs) / 1000) : 0.016;
      lastFrameMs = nowMs;
      var t = nowMs * 0.001;
      var meta = getOpponentMeta(state.opponentId);

      ctx.save();
      // Screen shake on impact
      if (state.shakeMs > 0 && !state.lite) {
        state.shakeMs = Math.max(0, state.shakeMs - dt * 1000);
        var mag = (state.shakeMs / 200) * 6;
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      drawBackdrop(meta, t);

      var poses = computePoses(nowMs);
      var pPose = poses.pPose;
      var oPose = poses.oPose;

      // Ground shadows (subtle pulse synced to breathing bob)
      var pShadScale = clamp(1 - (pPose.bob || 0) * 0.015, 0.82, 1.12);
      var oShadScale = clamp(1 - (oPose.bob || 0) * 0.015, 0.82, 1.12);
      drawShadow(ctx, pPose.x, poses.floorY + 2, 27 * pShadScale, 6 * pShadScale, 0.45);
      drawShadow(ctx, oPose.x, poses.floorY + 2, 30 * oShadScale, 6.5 * oShadScale, 0.45);

      // Windup telegraph arc
      drawWindupTelegraph(oPose, meta, t);

      // Scale fighters cleanly so both read crisp at 390px portrait and 520px desktop
      var figScale = clamp(cssH / 205, 0.80, 1.05);
      var use3d = wants3D();
      var pImg = use3d ? getReadySprite('player', pPose.spritePose) : null;
      var oImg = use3d ? getReadySprite(state.opponentId, oPose.spritePose) : null;

      // Player afterimages
      for (var pi = 0; pi < pPose.afterimages.length; pi++) {
        var ai = pPose.afterimages[pi];
        ctx.save();
        ctx.globalAlpha = ai.alpha;
        ctx.translate(ai.x, ai.y);
        ctx.scale(figScale, figScale);
        if (pImg) {
          ctx.drawImage(pImg, -SPRITE_DRAW_SIZE * SPRITE_ANCHOR_X, -SPRITE_DRAW_SIZE * SPRITE_ANCHOR_Y, SPRITE_DRAW_SIZE, SPRITE_DRAW_SIZE);
        } else {
          drawFighterById(ctx, 'player', { bob: 0, lean: pPose.lean, punchExt: pPose.punchExt }, t, state.equipped, true);
        }
        ctx.restore();
      }

      // Opponent afterimages
      for (var oi = 0; oi < oPose.afterimages.length; oi++) {
        var oai = oPose.afterimages[oi];
        ctx.save();
        ctx.globalAlpha = oai.alpha;
        ctx.translate(oai.x, oai.y);
        if (oImg) {
          ctx.scale(figScale, figScale);
          ctx.drawImage(oImg, -SPRITE_DRAW_SIZE * SPRITE_ANCHOR_X, -SPRITE_DRAW_SIZE * SPRITE_ANCHOR_Y, SPRITE_DRAW_SIZE, SPRITE_DRAW_SIZE);
        } else {
          ctx.scale(-figScale, figScale);
          drawFighterById(ctx, state.opponentId, { bob: 0, lean: oPose.lean, punchExt: oPose.punchExt }, t, null, true);
        }
        ctx.restore();
      }

      // Draw Opponent (3D sprites already face left; 2D vectors flip horizontally)
      ctx.save();
      if (oImg) {
        ctx.translate(oPose.x, oPose.y3d != null ? oPose.y3d : oPose.y);
        ctx.scale(figScale * oPose.sx, figScale * oPose.sy);
        drawFighter3D(ctx, state.opponentId, oPose, t, null, state.lite, oImg);
      } else {
        ctx.translate(oPose.x, oPose.y);
        ctx.scale(-figScale * oPose.sx, figScale * oPose.sy);
        drawFighterById(ctx, state.opponentId, oPose, t, null, state.lite);
      }
      ctx.restore();

      // Draw Player (facing right)
      ctx.save();
      if (pImg) {
        ctx.translate(pPose.x, pPose.y3d != null ? pPose.y3d : pPose.y);
        ctx.scale(figScale * pPose.sx, figScale * pPose.sy);
        drawFighter3D(ctx, 'player', pPose, t, state.equipped, state.lite, pImg);
      } else {
        ctx.translate(pPose.x, pPose.y);
        ctx.scale(figScale * pPose.sx, figScale * pPose.sy);
        drawFighterById(ctx, 'player', pPose, t, state.equipped, state.lite);
      }
      ctx.restore();

      // Impact Flash overlay
      if (state.flashColor && nowMs < state.flashUntil && !state.lite) {
        ctx.fillStyle = state.flashColor;
        ctx.fillRect(0, 0, cssW, cssH);
      }

      // Sparks
      for (var si = state.sparks.length - 1; si >= 0; si--) {
        var sp = state.sparks[si];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          state.sparks.splice(si, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 260 * dt;
        ctx.save();
        ctx.globalAlpha = 1 - sp.life / sp.maxLife;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Floating Damage / XP / Callout Popups
      for (var fi = state.popups.length - 1; fi >= 0; fi--) {
        var pop = state.popups[fi];
        var pu = (nowMs - pop.startMs) / pop.durMs;
        if (pu >= 1) {
          state.popups.splice(fi, 1);
          continue;
        }
        var px = cssW * pop.xFrac;
        var py = Math.max(56, cssH * 0.50 - easeOutCubic(pu) * 26);
        ctx.save();
        ctx.globalAlpha = pu > 0.72 ? (1 - (pu - 0.72) / 0.28) : 1;
        ctx.font = '800 15px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(15,23,42,0.88)';
        ctx.strokeText(pop.text, px, py);
        ctx.fillStyle = pop.tone === 'hit' ? '#fca5a5' : pop.tone === 'gold' ? '#fde047' : '#6ee7b7';
        ctx.fillText(pop.text, px, py);
        ctx.restore();
      }

      ctx.restore();

      if (typeof root.requestAnimationFrame === 'function') {
        rafId = root.requestAnimationFrame(renderFrame);
      }
    }

    function onResize() { resizeCanvas(); }
    function onGlobalModeChange(nextMode) {
      if (state.destroyed) return;
      state.renderMode = normalizeRenderMode(nextMode);
      if (state.renderMode === '3d') preloadMatchup(state.opponentId);
      stageEl.setAttribute('data-render-mode', wants3D() ? '3d' : '2d');
    }
    modeListeners.push(onGlobalModeChange);

    resizeCanvas();
    updateHud();
    if (state.renderMode === '3d') {
      preloadMatchup(state.opponentId);
    }
    if (typeof root.addEventListener === 'function') {
      root.addEventListener('resize', onResize);
    }
    if (ctx && typeof root.requestAnimationFrame === 'function') {
      rafId = root.requestAnimationFrame(renderFrame);
    }

    var controller = {
      setMatchup: function (opts) {
        opts = opts || {};
        if (opts.opponentId) {
          if (opts.opponentId !== state.opponentId) {
            state.koSide = null;
            state.victoryHeld = false;
          }
          state.opponentId = opts.opponentId;
          if (state.renderMode === '3d') preloadMatchup(state.opponentId);
        }
        if ('equipped' in opts) state.equipped = resolveEquipped(opts.equipped);
        if (opts.playerHpPct != null) state.playerHpPct = opts.playerHpPct;
        if (opts.oppHpPct != null) state.oppHpPct = opts.oppHpPct;
        if (opts.combo != null) state.combo = opts.combo;
        if (opts.style != null) state.style = opts.style;
        updateHud();
      },

      setWindup: function (fraction0to1) {
        state.windup = clamp(Number(fraction0to1) || 0, 0, 1);
      },

      setRenderMode: function (mode) {
        var next = normalizeRenderMode(mode);
        state.renderMode = next;
        if (next === '3d') preloadMatchup(state.opponentId);
        stageEl.setAttribute('data-render-mode', wants3D() ? '3d' : '2d');
        return next;
      },

      getRenderMode: function () {
        return state.renderMode;
      },

      play: function (animType, opts) {
        opts = opts || {};
        if (opts.opponentId) {
          state.opponentId = opts.opponentId;
          if (state.renderMode === '3d') preloadMatchup(state.opponentId);
          updateHud();
        }
        // Interrupt any active animation cleanly
        if (animTimer) { clearTimeout(animTimer); animTimer = null; }
        if (state.anim && state.anim.onDone && !state.anim.doneCalled) {
          state.anim.doneCalled = true;
        }

        if (animType === 'idle') {
          state.anim = null;
          state.koSide = null;
          state.victoryHeld = false;
          if (bannerEl) bannerEl.textContent = '';
          if (opts.onDone) opts.onDone();
          return;
        }

        state.koSide = null;
        state.victoryHeld = false;
        state.windup = 0;

        // Hard timing cap <= 900ms (ANIM_MAX_MS)
        var baseDur = {
          dodge:   620,
          counter: 680,
          punch:   720,
          hit:     640,
          ko:      820,
          victory: 780
        }[animType] || 650;
        var durMs = Math.min(ANIM_MAX_MS, state.lite ? Math.min(280, baseDur) : baseDur);

        var meta = getOpponentMeta(state.opponentId);
        var defaultLabel = {
          dodge:   'SLIP! DODGE',
          counter: 'COUNTER!',
          punch:   meta.sigMove.toUpperCase() + '!',
          hit:     'HIT! COMBO RESET',
          ko:      'KNOCKOUT!',
          victory: 'VICTORY!'
        }[animType] || '';

        var label = opts.label || defaultLabel;
        if (label) {
          var tone = (animType === 'hit' || animType === 'punch') ? 'hit' : (animType === 'ko' || animType === 'victory') ? 'gold' : 'good';
          state.popups.length = 0; // deduplicate callout on rapid transitions
          addPopup(label, tone, animType === 'counter' ? 0.68 : animType === 'hit' ? 0.30 : 0.5);
          if (bannerEl) {
            bannerEl.textContent = label;
            bannerEl.setAttribute('data-tone', tone);
          }
        }

        var animObj = {
          type: animType,
          startMs: (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(),
          durMs: durMs,
          opponentId: state.opponentId,
          onDone: opts.onDone || null,
          doneCalled: false,
          impactFired: false
        };
        state.anim = animObj;

        // Guarantee onDone fires within <= 900ms even in headless/background tabs
        animTimer = setTimeout(function () {
          animTimer = null;
          if (state.anim === animObj) {
            if (animType === 'ko') state.koSide = 'opp';
            if (animType === 'victory') state.victoryHeld = true;
            state.anim = null;
          }
          if (animObj.onDone && !animObj.doneCalled) {
            animObj.doneCalled = true;
            try { animObj.onDone(); } catch (_) {}
          }
        }, durMs + 16);
      },

      popText: function (text, tone, xFrac) {
        addPopup(text, tone, xFrac);
      },

      setLite: function (bool) {
        state.lite = !!bool;
        stageEl.classList.toggle('is-lite', state.lite);
        stageEl.setAttribute('data-render-mode', wants3D() ? '3d' : '2d');
        resizeCanvas();
      },

      destroy: function () {
        state.destroyed = true;
        var idx = modeListeners.indexOf(onGlobalModeChange);
        if (idx >= 0) modeListeners.splice(idx, 1);
        if (rafId && typeof root.cancelAnimationFrame === 'function') {
          root.cancelAnimationFrame(rafId);
        }
        if (animTimer) clearTimeout(animTimer);
        if (typeof root.removeEventListener === 'function') {
          root.removeEventListener('resize', onResize);
        }
        containerEl.innerHTML = '';
      }
    };

    return controller;
  }

  /* =========================================================================
   * Locker / Roster Live Fighter Preview Renderer (3D Spotlight Pedestal + 2D)
   * Supports BOTH:
   *   renderFighterPreview(containerEl, { fighterId, equipped, lite, mode, width, height })
   *   renderFighterPreview(canvasEl, fighterId, equipped, opts)
   * ========================================================================= */
  function drawSpotlightPedestal(ctx, cx, floorY, pal, t, lite) {
    ctx.save();
    // Subtle volumetric upward spotlight cone
    if (!lite) {
      var sweep = Math.sin(t * 1.4) * 10;
      var cone = ctx.createLinearGradient(cx + sweep, 0, cx, floorY + 6);
      cone.addColorStop(0, 'rgba(255,255,255,0)');
      cone.addColorStop(0.6, pal.glow);
      cone.addColorStop(1, 'rgba(255,255,255,0.06)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(cx - 28 + sweep, 0);
      ctx.lineTo(cx + 28 + sweep, 0);
      ctx.lineTo(cx + 58, floorY + 6);
      ctx.lineTo(cx - 58, floorY + 6);
      ctx.closePath();
      ctx.fill();
    }

    // Metallic pedestal base ellipse
    var pedGrad = ctx.createRadialGradient(cx, floorY, 4, cx, floorY, 52);
    pedGrad.addColorStop(0, 'rgba(56,189,248,0.28)');
    pedGrad.addColorStop(0.65, 'rgba(30,41,59,0.72)');
    pedGrad.addColorStop(1, 'rgba(15,23,42,0)');
    ctx.fillStyle = pedGrad;
    ctx.beginPath();
    ctx.ellipse(cx, floorY, 52, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rotating glowing pedestal ring segments
    var rot = lite ? 0.4 : (t * 1.6);
    ctx.strokeStyle = pal.color || '#38bdf8';
    ctx.lineWidth = 2;
    for (var s = 0; s < 3; s++) {
      var a0 = rot + s * ((Math.PI * 2) / 3);
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(cx, floorY, 44, 10, 0, a0, a0 + 1.25);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = pal.accent || '#f8fafc';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, floorY, 32, 7.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function renderFighterPreview(targetEl, arg2, arg3, arg4) {
    if (!targetEl) return null;

    var opts, fighterId, equipped;
    if (typeof arg2 === 'string') {
      fighterId = arg2 || 'player';
      equipped = resolveEquipped(arg3);
      opts = arg4 || {};
    } else {
      opts = arg2 || {};
      fighterId = opts.fighterId || 'player';
      equipped = resolveEquipped(opts.equipped);
    }

    var lite = !!opts.lite;
    var explicitMode = (opts.mode === '2d' || opts.mode === '3d') ? opts.mode : null;
    var renderMode = explicitMode || globalRenderMode;

    var isCanvasEl = (targetEl.tagName && String(targetEl.tagName).toUpperCase() === 'CANVAS');
    var canvas;
    var w = opts.width || (isCanvasEl ? (targetEl.clientWidth || targetEl.width || 220) : 220);
    var h = opts.height || (isCanvasEl ? (targetEl.clientHeight || targetEl.height || 160) : 160);
    var dpr = lite ? 1 : Math.min(2, (root.devicePixelRatio || 1));

    if (isCanvasEl) {
      canvas = targetEl;
    } else {
      targetEl.innerHTML = '';
      canvas = document.createElement('canvas');
      canvas.className = 'preview-canvas';
      targetEl.appendChild(canvas);
    }

    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';

    var ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (_) { ctx = null; }
    if (!ctx) {
      return {
        update: function () {},
        setRenderMode: function (m) { renderMode = normalizeRenderMode(m); return renderMode; },
        getRenderMode: function () { return renderMode; },
        destroy: function () {}
      };
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var stopped = false;
    var rafId = null;
    var lastNowMs = 0;

    function wantsPreview3D() {
      if (isBodyLite()) return false;
      return renderMode === '3d';
    }

    function onSpriteReady() {
      if (!stopped && (lite || !rafId)) draw(lastNowMs);
    }

    function draw(nowMs) {
      if (stopped) return;
      lastNowMs = nowMs || 0;
      var t = lastNowMs * 0.001;
      var pal = FIGHTER_PALETTES[fighterId] || FIGHTER_PALETTES.player;
      ctx.clearRect(0, 0, w, h);

      var bg = ctx.createRadialGradient(w * 0.5, h * 0.52, 8, w * 0.5, h * 0.52, w * 0.56);
      bg.addColorStop(0, pal.glow);
      bg.addColorStop(1, 'rgba(15,23,42,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      var use3d = wantsPreview3D();
      var img = use3d ? getReadySprite(fighterId, 'idle', onSpriteReady) : null;
      var floorY = h - 20;

      if (img) {
        drawSpotlightPedestal(ctx, w * 0.5, floorY + 2, pal, t, lite);
        drawShadow(ctx, w * 0.5, floorY + 2, 32, 7, 0.45);
        var breath = lite ? 0 : Math.sin(t * 4.6);
        var bob = lite ? 0 : Math.sin(t * 4.8) * 2.2;
        var sc = clamp((h - 14) / 146, 0.82, 1.32);
        ctx.save();
        ctx.translate(w * 0.5, floorY);
        ctx.scale(sc * (1 - breath * 0.012), sc * (1 + breath * 0.022));
        drawFighter3D(ctx, fighterId, { bob: bob, spritePose: 'idle', punchExt: 0, windup: 0, tilt3d: 0 }, t, equipped, lite, img);
        ctx.restore();
      } else {
        drawShadow(ctx, w * 0.5, h - 18, 34, 7, 0.45);
        ctx.save();
        ctx.translate(w * 0.5, h - 20);
        var sc2 = clamp(h / 135, 0.85, 1.25);
        ctx.scale(sc2, sc2);
        drawFighterById(ctx, fighterId, { bob: lite ? 0 : Math.sin(t * 4.8) * 2.4, lean: 0, punchExt: 0, guardUp: 1 }, t, equipped, lite);
        ctx.restore();
      }

      if (!lite && typeof root.requestAnimationFrame === 'function') {
        rafId = root.requestAnimationFrame(draw);
      }
    }

    function onGlobalModeChange(nextMode) {
      if (stopped || explicitMode) return;
      renderMode = normalizeRenderMode(nextMode);
      if (renderMode === '3d') loadSprite(fighterId, 'idle', onSpriteReady);
      if (lite) draw(lastNowMs);
    }
    modeListeners.push(onGlobalModeChange);

    draw(0);

    return {
      update: function (nextOpts) {
        nextOpts = nextOpts || {};
        if (nextOpts.fighterId) fighterId = nextOpts.fighterId;
        if ('equipped' in nextOpts) equipped = resolveEquipped(nextOpts.equipped);
        if (nextOpts.mode === '2d' || nextOpts.mode === '3d') {
          explicitMode = nextOpts.mode;
          renderMode = nextOpts.mode;
        }
        if (wantsPreview3D()) loadSprite(fighterId, 'idle', onSpriteReady);
        if (lite) draw(lastNowMs);
      },
      setRenderMode: function (mode) {
        var next = normalizeRenderMode(mode);
        explicitMode = null;
        renderMode = next;
        if (next === '3d') loadSprite(fighterId, 'idle', onSpriteReady);
        if (lite) draw(lastNowMs);
        return next;
      },
      getRenderMode: function () {
        return renderMode;
      },
      destroy: function () {
        stopped = true;
        var idx = modeListeners.indexOf(onGlobalModeChange);
        if (idx >= 0) modeListeners.splice(idx, 1);
        if (rafId && typeof root.cancelAnimationFrame === 'function') {
          root.cancelAnimationFrame(rafId);
        }
      }
    };
  }

  var api = {
    ANIM_MAX_MS: ANIM_MAX_MS,
    FIGHTER_PALETTES: FIGHTER_PALETTES,
    SPRITE_POSES: SPRITE_POSES,
    setRenderMode: setGlobalRenderMode,
    getRenderMode: getGlobalRenderMode,
    preloadFighter: preloadFighter,
    preloadMatchup: preloadMatchup,
    mount: mount,
    renderFighterPreview: renderFighterPreview
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.M138Arena = api;
})(typeof window !== 'undefined' ? window : globalThis);
