/* MATH 138 Feed — Scroll Learning Feed UI.
   Mounts inside containerEl with class .feed-root (zero CSS collision with Fight Arena).
   M138Feed.mount(containerEl, { onProgressChange }) -> { activate(), deactivate(), refresh(), handleKey(e), destroy() }
   Classic IIFE attaching window.M138Feed (+ CommonJS export). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.M138Feed = factory(root);
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';

  function mount(containerEl, opts) {
    opts = opts || {};
    var onProgressChange = typeof opts.onProgressChange === 'function' ? opts.onProgressChange : function () {};

    var W = root.M138Worlds;
    var CL = root.M138ClipLib;
    var FC = root.M138FeedCore;
    var SC = root.M138FeedScenes;
    var C = root.M138Core;
    var FG = root.M138Fight;
    var MF = root.M138Fmt;

    var CLIPS = (root.M138FeedClips || []).map(function (c) {
      return CL && CL.normalizeClip ? CL.normalizeClip(c) : c;
    }).filter(function (c) { return !!c.verified; });

    var BY_ID = {};
    CLIPS.forEach(function (c) { BY_ID[c.id] = c; });

    // Storage fallback for restricted file:// environments
    var store = (function () {
      try {
        var k = '__m138feed_probe';
        localStorage.setItem(k, '1');
        localStorage.removeItem(k);
        return localStorage;
      } catch (e) {
        var mem = {};
        return {
          getItem: function (k) { return k in mem ? mem[k] : null; },
          setItem: function (k, v) { mem[k] = String(v); },
          removeItem: function (k) { delete mem[k]; }
        };
      }
    })();

    var isActive = false;
    var destroyed = false;
    var fs = FC.loadFeed(store);
    var S = FC.loadShared(store, C, FG);
    var sess = FC.resumeOrNew(fs, Date.now());
    var view = null; // { clip, card, buf, msg, msgCls, badIdx }
    var panelEl = null;
    var wheelLockUntil = 0;
    var timers = [];
    var RENDER_MODE_KEY = 'm138feed.renderMode';
    var preloadedUrls = {};

    function now() { return Date.now(); }
    function hour() { return new Date(now()).getHours(); }
    function todayStr() {
      if (C && typeof C.todayKey === 'function') return C.todayKey();
      var d = new Date(now());
      return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
    }

    function isLiteMode() {
      return FC.lite(sess.sig) || !!(S && S.settings && S.settings.lite);
    }

    function getRenderPref() {
      if (S && S.settings && (S.settings.renderMode === '2d' || S.settings.renderMode === '3d')) {
        return S.settings.renderMode;
      }
      var saved = store.getItem(RENDER_MODE_KEY);
      if (saved === '2d' || saved === '3d') return saved;
      return '3d';
    }

    function is3DActive() {
      return getRenderPref() === '3d' && !isLiteMode();
    }

    function setRenderPref(mode) {
      var next = mode === '2d' ? '2d' : '3d';
      if (S) {
        if (!S.settings || typeof S.settings !== 'object') S.settings = {};
        S.settings.renderMode = next;
      }
      try { store.setItem(RENDER_MODE_KEY, next); } catch (e) { }
      persist();
      onProgressChange(S);
      return next;
    }

    function preloadUrl(url) {
      if (!url || preloadedUrls[url] || typeof Image !== 'function') return;
      preloadedUrls[url] = true;
      var img = new Image();
      img.decoding = 'async';
      img.src = url;
    }

    function preloadUpcoming(clip) {
      if (!is3DActive() || !SC || typeof SC.preloadUrlsForClip !== 'function') return;
      if (clip) {
        // Warm current clip's _react poses so step payoff / miss swaps have zero flicker
        SC.preloadUrlsForClip(clip, true).forEach(preloadUrl);
      }
      try {
        var nextId = FC.peekNext(CLIPS, sess, fs, S, ctx());
        var nextClip = nextId && BY_ID[nextId];
        if (nextClip) {
          SC.preloadUrlsForClip(nextClip, false).forEach(preloadUrl);
        }
      } catch (e) { }
      if (clip && W && Array.isArray(W.WORLD_IDS) && typeof SC.world3DSrc === 'function') {
        var idx = W.WORLD_IDS.indexOf(clip.world);
        if (idx >= 0) {
          preloadUrl(SC.world3DSrc(W.WORLD_IDS[(idx + 1) % W.WORLD_IDS.length]));
        }
      }
    }

    function syncRootClasses() {
      var lite = isLiteMode();
      var use3D = is3DActive();
      rootEl.classList.toggle('lite', lite);
      rootEl.classList.toggle('mode-3d', use3D);
      rootEl.classList.toggle('mode-2d', !use3D);
    }

    function persist() {
      fs.session = sess;
      FC.saveFeed(store, fs);
      FC.saveShared(store, S, C);
    }

    function ctx() {
      var em = FC.easyMode(sess, now(), hour());
      return { easy: em.on, reasons: em.reasons, manual: em.manual, today: todayStr(), now: now(), rng: Math.random, C: C };
    }

    function h(tag, attrs, kids) {
      var n = document.createElement(tag);
      if (attrs) {
        Object.keys(attrs).forEach(function (k) {
          var v = attrs[k];
          if (v === undefined || v === null || v === false) return;
          if (k === 'class') n.className = v;
          else if (k === 'text') n.textContent = v;
          else if (k === 'html') n.innerHTML = v;
          else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
          else n.setAttribute(k, v);
        });
      }
      (kids || []).forEach(function (c) {
        if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
      });
      return n;
    }

    function mh(str) {
      if (MF && typeof MF.render === 'function') return MF.render(String(str || ''));
      return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    // Build root shell
    containerEl.innerHTML = '';
    var rootEl = h('div', { class: 'feed-root' });
    var stage = h('div', { class: 'feed-stage' });
    var toastEl = h('div', { class: 'feed-toast', role: 'status' });
    rootEl.appendChild(stage);
    rootEl.appendChild(toastEl);
    containerEl.appendChild(rootEl);
    syncRootClasses();

    var toastT = null;
    function toast(text) {
      toastEl.textContent = text;
      toastEl.classList.add('on');
      clearTimeout(toastT);
      toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2200);
    }

    // ---------- Orientation (lying down) & Battery (.lite) ----------
    var orientOn = false;
    function onDeviceOrientation(e) {
      if (!isActive || destroyed || e.beta === null) return;
      sess.sig.motion = 'on';
      var was = sess.sig.lying;
      FC.noteOrientation(sess.sig, e.beta, e.gamma, now());
      if (was !== sess.sig.lying) refreshHud();
    }

    function startOrientation() {
      if (orientOn || typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
      orientOn = true;
      window.addEventListener('deviceorientation', onDeviceOrientation);
    }

    function askMotionPermission() {
      fs.motion.asked = true;
      var D = typeof window !== 'undefined' && window.DeviceOrientationEvent;
      if (D && typeof D.requestPermission === 'function') {
        D.requestPermission().then(function (st) {
          fs.motion.allowed = st === 'granted';
          if (fs.motion.allowed) startOrientation();
          persist();
          refreshHud();
        }).catch(function () {
          fs.motion.allowed = false;
          persist();
          refreshHud();
        });
      } else {
        fs.motion.allowed = true;
        startOrientation();
        persist();
        refreshHud();
      }
    }

    if (fs.motion.allowed) startOrientation();

    var batteryObj = null;
    function onBatteryChange() {
      if (!batteryObj || destroyed) return;
      sess.sig.battery = { level: batteryObj.level, charging: batteryObj.charging };
      syncRenderModeUI();
    }
    if (typeof navigator !== 'undefined' && navigator.getBattery) {
      navigator.getBattery().then(function (b) {
        if (destroyed) return;
        batteryObj = b;
        onBatteryChange();
        b.addEventListener('levelchange', onBatteryChange);
        b.addEventListener('chargingchange', onBatteryChange);
      }).catch(function () { });
    }

    // ---------- Card Navigation (NEVER locked!) ----------
    function cur() { return view && view.clip; }
    function prog() { return view ? FC.progressOf(sess, view.clip) : null; }
    function curStep() {
      var p = prog();
      return p && !p.done ? view.clip.problem.steps[p.si] : null;
    }

    function closePanel() {
      if (panelEl && panelEl.parentNode) panelEl.parentNode.removeChild(panelEl);
      panelEl = null;
    }

    function showClip(clipId, dir) {
      var clip = BY_ID[clipId];
      if (!clip) return;
      closePanel();
      var p = FC.progressOf(sess, clip);
      var fresh = !p.startedAt;
      if (fresh) p.startedAt = now();
      p.shownAt = now();

      var oldCard = view && view.card;
      view = { clip: clip, card: null, buf: '', msg: '', msgCls: '', badIdx: -1 };
      var card = buildCard(clip, !fresh);
      view.card = card;

      if (oldCard) {
        card.classList.add(dir >= 0 ? 'from-below' : 'from-above');
        stage.appendChild(card);
        void card.offsetWidth;
        card.classList.remove('from-below', 'from-above');
        oldCard.classList.add(dir >= 0 ? 'to-above' : 'to-below');
        timers.push(setTimeout(function () {
          if (oldCard.parentNode) oldCard.parentNode.removeChild(oldCard);
        }, 300));
      } else {
        stage.appendChild(card);
      }

      if (SC && SC.applyMotion) SC.applyMotion(card, p.si, p.done ? 'payoff' : (p.si === 0 ? 'setup' : 'build'), null);
      preloadUpcoming(clip);

      if (fresh) {
        timers.push(setTimeout(function () {
          if (view && view.card === card) card.classList.add('intro-done');
        }, Math.min(2600, (clip.beats.questionMs || 1400) + 450)));
      }
      persist();
    }

    function goNext() {
      if (!CLIPS.length) return null;
      var info = FC.next(CLIPS, sess, fs, S, ctx());
      showClip(info.id, 1);
      return info;
    }

    function goBack() {
      if (sess.idx <= 0) {
        toast('First clip of this session');
        return null;
      }
      var id = FC.back(sess);
      showClip(id, -1);
      return id;
    }

    // ---------- Scene Mounting & Mode Sync ----------
    function renderSceneMedia(scene, clip) {
      if (!scene || !clip || !SC) return;
      var use3D = is3DActive();
      var mode = use3D ? '3d' : '2d';
      var old3D = scene.querySelector('.scene-3d');
      var oldSVG = scene.querySelector('.scene-svg');
      if (old3D && old3D._poseTimer) {
        clearTimeout(old3D._poseTimer);
        old3D._poseTimer = null;
      }
      if (old3D && old3D.parentNode) old3D.parentNode.removeChild(old3D);
      if (oldSVG && oldSVG.parentNode) oldSVG.parentNode.removeChild(oldSVG);

      var html = (typeof SC.sceneHTML === 'function')
        ? SC.sceneHTML(clip, { mode: mode })
        : SC.sceneSVG(clip);
      var tmp = document.createElement('div');
      tmp.innerHTML = html;
      var mediaEl = tmp.firstElementChild;
      if (mediaEl) {
        scene.insertBefore(mediaEl, scene.firstChild);
      }
      scene.setAttribute('data-render-mode', mode);
      if (use3D && typeof SC.bind3DFallbacks === 'function') {
        SC.bind3DFallbacks(scene, clip);
      }
    }

    function syncRenderModeUI() {
      syncRootClasses();
      if (view && view.card && view.clip) {
        var scene = view.card.querySelector('.feed-scene');
        var wantMode = is3DActive() ? '3d' : '2d';
        if (scene && scene.getAttribute('data-render-mode') !== wantMode) {
          renderSceneMedia(scene, view.clip);
          var p = prog();
          if (p && SC && SC.applyMotion) {
            SC.applyMotion(view.card, p.si, p.done ? 'payoff' : (p.si === 0 ? 'setup' : 'build'), null);
          }
          if (wantMode === '3d') preloadUpcoming(view.clip);
        }
        renderBoard();
      }
      refreshHud();
    }

    // ---------- Build Card ----------
    function buildCard(clip, resumed) {
      var card = h('section', {
        class: 'feed-card w-' + clip.world + (resumed ? ' intro-done' : ''),
        'data-clip': clip.id,
        'data-world': clip.world
      });

      var scene = h('div', { class: 'feed-scene' });
      renderSceneMedia(scene, clip);
      scene.appendChild(h('div', { class: 'feed-caption hook', text: clip.beats.hook.text }));
      scene.appendChild(h('div', { class: 'feed-caption payoff' }));
      card.appendChild(scene);

      var hud = h('header', { class: 'feed-hud' });
      card.appendChild(hud);

      var rail = h('nav', { class: 'feed-rail', 'aria-label': 'Feed controls' }, [
        h('button', { title: 'Previous clip (↑ / k)', 'aria-label': 'Previous clip', text: '▲', onclick: function (e) { e.stopPropagation(); goBack(); } }),
        h('button', { title: 'Next / Free Skip (↓ / j)', 'aria-label': 'Next clip', text: '▼', onclick: function (e) { e.stopPropagation(); goNext(); } }),
        h('button', { title: 'Hint (h)', 'aria-label': 'Hint', text: '💡', onclick: function (e) { e.stopPropagation(); doHint(); } }),
        h('button', { title: 'Why this clip? (?)', 'aria-label': 'Why this clip', text: '?', onclick: function (e) { e.stopPropagation(); toggleWhyPanel(); } })
      ]);
      card.appendChild(rail);

      var board = h('div', { class: 'feed-board b-' + (clip.board || 'white') });
      card.appendChild(board);

      view.card = card;
      renderHudInto(hud);
      renderBoardInto(board);
      return card;
    }

    function refreshHud() {
      if (!view || !view.card) return;
      var hud = view.card.querySelector('.feed-hud');
      if (hud) renderHudInto(hud);
    }

    function renderHudInto(hud) {
      hud.innerHTML = '';
      var c = ctx();
      var scoreEl = h('div', { class: 'feed-score', title: 'Solved steps this session' }, [
        h('b', { text: String(sess.solvedSteps) }),
        h('span', { text: 'steps' })
      ]);
      hud.appendChild(scoreEl);

      // Synced streak / daily goal pill from M138Core
      if (C && S) {
        var streakCount = (S.streak && S.streak.count) || 0;
        var dailyTotal = (C.getDailySplitProgress ? C.getDailySplitProgress(S).total : ((S.totals && S.totals.steps) || 0));
        hud.appendChild(h('span', { class: 'feed-pill', title: 'Shared daily steps & streak', text: '🔥 ' + streakCount + ' · ' + dailyTotal + '/150' }));
      }

      hud.appendChild(h('div', { class: 'feed-hud-spacer' }));

      // 3D / 2D Render Mode pill
      var use3D = is3DActive();
      var liteNow = isLiteMode();
      var renderBtn = h('button', {
        class: 'feed-pill render-pill' + (use3D ? ' is-3d' : ''),
        'aria-pressed': use3D ? 'true' : 'false',
        title: liteNow
          ? 'Low-battery Lite mode uses lightweight 2D scenes'
          : (use3D ? '3D Blender scenes active — tap for 2D SVG' : '2D SVG scenes active — tap for 3D Blender'),
        text: use3D ? '3D' : '2D',
        onclick: function (e) {
          e.stopPropagation();
          if (isLiteMode()) {
            toast('Lite mode active — using lightweight 2D scenes');
            return;
          }
          var next = setRenderPref(getRenderPref() === '3d' ? '2d' : '3d');
          syncRenderModeUI();
          toast(next === '3d' ? '3D Blender scenes ON' : '2D SVG mode ON');
        }
      });
      hud.appendChild(renderBtn);

      // Easy Mode toggle pill
      var easyBtn = h('button', {
        class: 'feed-pill' + (c.easy ? ' easy-on' : ''),
        title: c.easy ? ('Easy Mode ON: ' + c.reasons.join(', ')) : 'Tap to toggle Easy Mode',
        text: c.easy ? '🌿 Easy ON' : '🌿 Easy',
        onclick: function (e) {
          e.stopPropagation();
          var on = FC.toggleManualEasy(sess);
          persist();
          refreshHud();
          toast(on ? 'Easy Mode ON (short Level-1 clips)' : 'Manual Easy Mode OFF');
        }
      });
      hud.appendChild(easyBtn);

      // One-time Motion Permission button on capable devices
      if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window && !fs.motion.asked) {
        hud.appendChild(h('button', {
          class: 'feed-pill motion-ask',
          title: 'Allow posture check for lying-down Easy Mode',
          'aria-label': 'Allow posture check',
          text: '📱 Tilt',
          onclick: function (e) { e.stopPropagation(); askMotionPermission(); }
        }));
      }

      if (FC.lite(sess.sig)) {
        hud.appendChild(h('span', { class: 'feed-pill lite-on', title: 'Battery <= 20% — reduced animations', text: '🔋 Lite' }));
      }
    }

    function renderBoard() {
      if (!view || !view.card) return;
      var board = view.card.querySelector('.feed-board');
      if (board) renderBoardInto(board);
    }

    function renderBoardInto(board) {
      board.innerHTML = '';
      var clip = cur();
      var p = prog();
      if (!clip || !p) return;

      // 1 AM Sleep Nudge (from M138Core)
      if (C && typeof C.shouldShowSleepNudge === 'function' && C.shouldShowSleepNudge(S)) {
        board.appendChild(h('div', { class: 'feed-nudge' }, [
          h('div', { text: 'Late-night check-in: Easy Mode is active. Rest whenever you want — your streak is safe.' }),
          h('div', { class: 'feed-actions' }, [
            h('button', { class: 'feed-btn', text: 'Got it', onclick: function () { C.dismissSleepNudge(S); persist(); renderBoard(); } })
          ])
        ]));
      }

      // Meta row with character avatar portrait (3D Blender badge in 3D mode, SVG in 2D/.lite) + World + Topic/Section + Step counter
      var hero = (clip.cast || []).filter(function (c) { return c.role === 'hero'; })[0] || (clip.cast && clip.cast[0]);
      var topicName = (C && C.TOPIC_MAP && C.TOPIC_MAP[clip.topic] && C.TOPIC_MAP[clip.topic].name) || clip.topic;
      var metaRow = h('div', { class: 'feed-meta-row' });
      if (W && hero) {
        if (is3DActive() && typeof W.avatar3D === 'function') {
          var avWrap = h('div', { class: 'feed-avatar-wrap', html: W.avatar3D(clip.world, 'hero', 40) });
          var avImg = avWrap.querySelector('.feed-avatar-3d-img');
          var avBadge = avWrap.querySelector('.feed-avatar-3d');
          if (avImg && avBadge) {
            avImg.addEventListener('error', function () {
              avBadge.classList.add('is-fallback');
            });
          }
          metaRow.appendChild(avWrap);
        } else if (typeof W.avatarSVG === 'function') {
          metaRow.appendChild(h('div', { class: 'feed-avatar-wrap', html: W.avatarSVG(hero, 38) }));
        }
      }
      metaRow.appendChild(h('div', { class: 'feed-tag' }, [
        h('b', { text: clip.worldName || clip.world }),
        h('span', { class: 'feed-badge', text: topicName + ' §' + (clip.section || '') }),
        h('span', { class: 'feed-badge', text: 'L' + (clip.level || 1) + (clip.short ? ' · Short' : '') })
      ]));
      board.appendChild(metaRow);

      // Teacher-written prompt
      board.appendChild(h('div', { class: 'feed-stem', html: mh(clip.problem.prompt) }));

      // Completed work lines
      var doneSteps = [];
      for (var i = 0; i < p.si; i++) {
        var st = clip.problem.steps[i];
        var ss = p.ss[i];
        var lineText = st.workLine || (st.kind === 'mc' ? st.choices[st.answer] : String(st.answer));
        doneSteps.push(h('li', {}, [
          h('span', { class: ss.revealed ? 'rv' : 'ok', text: ss.revealed ? '→' : '✓' }),
          h('span', { html: mh(lineText) })
        ]));
      }
      if (doneSteps.length) board.appendChild(h('ul', { class: 'feed-work' }, doneSteps));

      // Clip finished -> Finale + Cliffhanger
      if (p.done) {
        board.appendChild(h('div', { class: 'feed-finale', text: clip.beats.finale.text }));
        var nextId = FC.peekNext(CLIPS, sess, fs, S, ctx());
        var nextClip = BY_ID[nextId];
        var cliffText = typeof clip.beats.cliffhanger === 'string' ? clip.beats.cliffhanger : clip.beats.cliffhanger.text;
        board.appendChild(h('div', { class: 'feed-cliff' }, [
          h('div', { text: cliffText }),
          nextClip ? h('small', { text: 'Up next: ' + nextClip.worldName + ' — ' + nextClip.title }) : null
        ]));
        board.appendChild(h('div', { class: 'feed-actions' }, [
          h('button', { class: 'feed-btn primary', text: 'Next Clip ↓', onclick: function () { goNext(); } }),
          h('button', { class: 'feed-btn', text: 'Why this clip?', onclick: function () { toggleWhyPanel(); } })
        ]));
        return;
      }

      // Active step
      var step = curStep();
      board.appendChild(h('div', { class: 'feed-step-k', text: 'Step ' + (p.si + 1) + ' of ' + clip.problem.steps.length }));
      board.appendChild(h('div', { class: 'feed-step-prompt', html: mh(step.prompt) }));

      if (view.msg) {
        board.appendChild(h('div', { class: 'feed-msg ' + (view.msgCls || ''), html: mh(view.msg) }));
      }

      if (step.kind === 'mc') {
        var list = h('div', { class: 'feed-choices' });
        (step.choices || []).forEach(function (ch, idx) {
          list.appendChild(h('button', {
            class: 'feed-choice' + (view.badIdx === idx ? ' bad' : ''),
            onclick: function () { submitAnswer(idx); }
          }, [
            h('span', { class: 'keycap', text: String(idx + 1) }),
            h('span', { html: mh(ch) })
          ]));
        });
        board.appendChild(list);
      } else if (step.kind === 'num' || step.kind === 'dec') {
        var field = h('div', { class: 'feed-numfield', 'aria-label': 'Answer input' }, [
          view.buf
            ? h('span', { text: view.buf })
            : h('span', { class: 'ph', text: 'Type or tap answer (e.g. -3/4, 2*pi)...' }),
          h('span', { class: 'cur' })
        ]);
        board.appendChild(field);

        var keys = ['7', '8', '9', '⌫', '4', '5', '6', '/', '1', '2', '3', '-', '0', '.', step.allowPi ? 'pi' : 'e', '✓'];
        var pad = h('div', { class: 'feed-keypad' });
        keys.forEach(function (k) {
          var cls = k === '✓' ? 'ok' : (/[0-9.]/.test(k) ? '' : 'fn');
          var nk = k === '-' ? 'neg' : (k === '✓' ? 'go' : (k === '⌫' ? 'bs' : k));
          pad.appendChild(h('button', {
            class: cls,
            'data-nk': nk,
            text: k === 'pi' ? 'π' : k,
            onclick: function () { pressKey(k); }
          }));
        });
        board.appendChild(pad);
      }

      board.appendChild(h('div', { class: 'feed-actions' }, [
        h('button', { class: 'feed-btn', text: 'Hint (h)', onclick: function () { doHint(); } }),
        h('button', { class: 'feed-btn', text: 'Reveal step', onclick: function () { doReveal(); } }),
        h('button', { class: 'feed-btn', text: 'Skip ↓', onclick: function () { goNext(); } })
      ]));
    }

    function pressKey(k) {
      if (!view) return;
      if (k === '⌫') view.buf = view.buf.slice(0, -1);
      else if (k === '✓') { submitAnswer(view.buf); return; }
      else view.buf += k;
      renderBoard();
    }

    function playBeat(text, anim, isMiss) {
      if (!view || !view.card) return;
      var cap = view.card.querySelector('.feed-caption.payoff');
      if (cap && text) {
        cap.textContent = text;
        cap.className = 'feed-caption payoff' + (isMiss ? ' miss' : '');
        void cap.offsetWidth;
        cap.classList.add('show');
      }
      if (anim) {
        var has3D = !!view.card.querySelector('.scene-3d');
        var target = has3D
          ? view.card.querySelector(isMiss ? '.scene-3d-actor[data-role="hero"] .scene-3d-actor-body' : '.scene-3d-prop-body')
          : (view.card.querySelector(isMiss ? '#hero .actor-body' : '#prop .prop-body') || view.card.querySelector('.scene-svg'));
        if (target) {
          target.classList.remove('a-' + anim);
          void target.getBoundingClientRect();
          target.classList.add('a-' + anim);
        }
      }
    }

    function submitAnswer(input) {
      var clip = cur();
      var step = curStep();
      if (!clip || !step) return;
      if ((step.kind === 'num' || step.kind === 'dec') && !String(input || '').trim()) {
        toast('Enter an answer first');
        return;
      }

      var res = FC.answer(sess, fs, clip, input, { C: C }, now());
      if (res.already) return;

      if (!res.correct) {
        view.badIdx = step.kind === 'mc' ? input : -1;
        var mb = res.missBeat;
        var mbText = typeof mb === 'string' ? mb : (mb && mb.text);
        if (SC && SC.applyMotion) SC.applyMotion(view.card, prog().si, 'miss', 'beat');
        playBeat(mbText, 'shake', true);
        view.msg = (res.trap ? res.trap + ' ' : '') + 'Try again, tap Hint, or swipe to skip!';
        view.msgCls = '';
        if (res.rescueTriggered) toast('Easy Mode activated to keep momentum!');
        persist();
        refreshHud();
        renderBoard();
        return;
      }

      // Sync solved step to shared M138Core state
      FC.syncStepToShared(S, clip, res, C, now());
      if (res.finished) FC.syncClipDoneToShared(S, clip, prog(), C, now());
      persist();
      onProgressChange(S);

      view.buf = '';
      view.badIdx = -1;
      view.msg = step.explain || 'Nice!';
      view.msgCls = 'good';

      if (SC && SC.applyMotion) SC.applyMotion(view.card, prog().si, res.finished ? 'payoff' : 'build', 'beat');
      if (res.payoff) playBeat(res.payoff.text, res.payoff.anim, false);
      if (res.finished && res.finale) {
        timers.push(setTimeout(function () { playBeat(res.finale.text, res.finale.anim, false); }, 380));
      }

      refreshHud();
      renderBoard();
    }

    function doHint() {
      var clip = cur();
      if (!clip) return;
      var hintText = FC.hint(sess, clip);
      if (!hintText) {
        toast('No more hints for this step — try Reveal or Skip');
        return;
      }
      view.msg = 'Hint: ' + hintText;
      view.msgCls = 'hint';
      persist();
      renderBoard();
    }

    function doReveal() {
      var clip = cur();
      var step = curStep();
      if (!clip || !step) return;
      var res = FC.reveal(sess, fs, clip, now());
      if (res.already) return;
      FC.syncStepToShared(S, clip, res, C, now());
      if (res.finished) FC.syncClipDoneToShared(S, clip, prog(), C, now());
      persist();
      onProgressChange(S);

      view.buf = '';
      view.badIdx = -1;
      view.msg = 'Answer revealed: ' + (step.explain || '');
      view.msgCls = 'hint';
      if (SC && SC.applyMotion) SC.applyMotion(view.card, prog().si, res.finished ? 'payoff' : 'build', null);
      refreshHud();
      renderBoard();
    }

    // ---------- "Why this clip?" Panel ----------
    function toggleWhyPanel() {
      if (panelEl) { closePanel(); return; }
      var clip = cur();
      var c = ctx();
      var explanation = FC.explainClip(clip, sess, fs, S, c);
      var allTopics = Object.keys(FC.PRIOR);
      var ws = FC.topicWeights(fs, S, allTopics, { easy: c.easy, today: c.today, C: C })
        .sort(function (a, b) { return b.weight - a.weight; })
        .slice(0, 8);

      var rows = ws.map(function (w) {
        return h('tr', {}, [
          h('td', { text: w.topic + (w.topic === (clip && clip.topic) ? ' ★' : '') }),
          h('td', { text: w.prior.toFixed(2) }),
          h('td', { text: Math.round(w.missRate * 100) + '%' }),
          h('td', { text: w.weight.toFixed(2) })
        ]);
      });

      panelEl = h('div', { class: 'feed-panel', role: 'dialog', 'aria-label': 'Why this clip' }, [
        h('h3', { text: 'Why this clip?' }),
        h('p', { text: explanation }),
        h('p', { text: 'Easy Mode: ' + (c.easy ? ('ON (' + c.reasons.join(', ') + ')') : 'OFF') + ' · Visuals: ' + (is3DActive() ? '3D' : (isLiteMode() ? '2D (Lite)' : '2D')) + ' · Session Score: ' + sess.solvedSteps + ' steps' }),
        h('table', {}, [
          h('thead', {}, [h('tr', {}, [h('th', { text: 'Topic' }), h('th', { text: 'Prior' }), h('th', { text: 'Miss%' }), h('th', { text: 'Weight' })])]),
          h('tbody', {}, rows)
        ]),
        h('div', { class: 'feed-actions', style: 'margin-top:10px' }, [
          h('button', { class: 'feed-btn primary', text: 'Close (Esc)', onclick: function () { closePanel(); } })
        ])
      ]);
      rootEl.appendChild(panelEl);
    }

    // ---------- Touch Swipe & Mouse Wheel ----------
    var touchStartY = null, touchDeltaY = 0, dragging = false;
    function onTouchStart(e) {
      if (!e.touches || e.touches.length !== 1) return;
      var board = view && view.card && view.card.querySelector('.feed-board');
      if (board && board.contains(e.target) && board.scrollHeight > board.clientHeight + 4 && board.scrollTop > 0) return;
      touchStartY = e.touches[0].clientY;
      touchDeltaY = 0;
      dragging = false;
    }
    function onTouchMove(e) {
      if (touchStartY === null || !view || !view.card) return;
      touchDeltaY = e.touches[0].clientY - touchStartY;
      if (Math.abs(touchDeltaY) > 14) {
        dragging = true;
        view.card.classList.add('dragging');
        view.card.style.transform = 'translateY(' + (touchDeltaY * 0.45).toFixed(1) + 'px)';
      }
    }
    function onTouchEnd() {
      if (touchStartY === null) return;
      if (view && view.card) {
        view.card.classList.remove('dragging');
        view.card.style.transform = '';
      }
      var dy = touchDeltaY;
      touchStartY = null;
      touchDeltaY = 0;
      if (dragging && Math.abs(dy) >= 56) {
        if (dy < 0) goNext();
        else goBack();
      }
      dragging = false;
    }

    function onWheel(e) {
      if (!isActive || panelEl) return;
      var board = view && view.card && view.card.querySelector('.feed-board');
      if (board && board.contains(e.target)) {
        var atTop = board.scrollTop <= 1;
        var atBot = board.scrollTop + board.clientHeight >= board.scrollHeight - 2;
        if ((e.deltaY > 0 && !atBot) || (e.deltaY < 0 && !atTop)) return;
      }
      if (Math.abs(e.deltaY) < 28) return;
      var t = now();
      if (t < wheelLockUntil) return;
      wheelLockUntil = t + 420;
      if (e.deltaY > 0) goNext();
      else goBack();
    }

    stage.addEventListener('touchstart', onTouchStart, { passive: true });
    stage.addEventListener('touchmove', onTouchMove, { passive: true });
    stage.addEventListener('touchend', onTouchEnd, { passive: true });
    stage.addEventListener('wheel', onWheel, { passive: true });

    // ---------- Keyboard Handler ----------
    function handleKey(e) {
      if (!isActive || destroyed) return false;
      var k = e.key;
      if (k === 'Escape' && panelEl) { closePanel(); e.preventDefault(); return true; }
      if (k === '?' || (k === '/' && e.shiftKey)) { toggleWhyPanel(); e.preventDefault(); return true; }
      if (panelEl) return false;

      if (k === 'ArrowDown' || k === 'j') { goNext(); e.preventDefault(); return true; }
      if (k === 'ArrowUp' || k === 'k') { goBack(); e.preventDefault(); return true; }
      if (k === 'h' || k === 'H') { doHint(); e.preventDefault(); return true; }

      var step = curStep();
      if (!step) {
        if (k === 'Enter' || k === ' ') { goNext(); e.preventDefault(); return true; }
        return false;
      }

      if (step.kind === 'mc') {
        if (/^[1-4]$/.test(k)) {
          var idx = parseInt(k, 10) - 1;
          if (step.choices && idx < step.choices.length) {
            submitAnswer(idx);
            e.preventDefault();
            return true;
          }
        }
      } else if (step.kind === 'num' || step.kind === 'dec') {
        if (/^[0-9./\-+*()e]$/.test(k)) {
          view.buf += k;
          renderBoard();
          e.preventDefault();
          return true;
        }
        if (k === 'p' || k === 'P') {
          view.buf += 'pi';
          renderBoard();
          e.preventDefault();
          return true;
        }
        if (k === 'Backspace') {
          view.buf = view.buf.slice(0, -1);
          renderBoard();
          e.preventDefault();
          return true;
        }
        if (k === 'Enter') {
          submitAnswer(view.buf);
          e.preventDefault();
          return true;
        }
      }
      return false;
    }

    // ---------- Public Controller API ----------
    function activate() {
      isActive = true;
      S = FC.loadShared(store, C, FG);
      sess = FC.resumeOrNew(fs, now());
      syncRootClasses();
      if (!view) {
        var cid = FC.currentId(sess);
        if (cid && BY_ID[cid]) showClip(cid, 1);
        else goNext();
      } else {
        var p = prog();
        if (p) p.shownAt = now();
        syncRenderModeUI();
      }
    }

    function deactivate() {
      isActive = false;
      closePanel();
      persist();
    }

    function refresh() {
      S = FC.loadShared(store, C, FG);
      syncRenderModeUI();
    }

    function destroy() {
      destroyed = true;
      isActive = false;
      timers.forEach(clearTimeout);
      clearTimeout(toastT);
      if (view && view.card) {
        var s3 = view.card.querySelector('.scene-3d');
        if (s3 && s3._poseTimer) {
          clearTimeout(s3._poseTimer);
          s3._poseTimer = null;
        }
      }
      if (orientOn && typeof window !== 'undefined') window.removeEventListener('deviceorientation', onDeviceOrientation);
      if (batteryObj) {
        batteryObj.removeEventListener('levelchange', onBatteryChange);
        batteryObj.removeEventListener('chargingchange', onBatteryChange);
      }
      stage.removeEventListener('touchstart', onTouchStart);
      stage.removeEventListener('touchmove', onTouchMove);
      stage.removeEventListener('touchend', onTouchEnd);
      stage.removeEventListener('wheel', onWheel);
      containerEl.innerHTML = '';
    }

    return {
      activate: activate,
      deactivate: deactivate,
      refresh: refresh,
      handleKey: handleKey,
      destroy: destroy
    };
  }

  return { mount: mount };
});
