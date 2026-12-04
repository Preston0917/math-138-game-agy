/* js/app.js — Unified MATH 138 Fight Club + Scroll Learning Feed App Controller
 * Coordinates:
 *   - Arena Home (Exam Countdown, 150-step Daily Goal w/ Dec 12–16 50% Survey Split,
 *     Forgiving Streak / Mend Run / 2x Comeback, Daily Fight Card 3x3, Opponent Roster)
 *   - Live Fight & Survey (Mock Final) Solver with M138Arena, Recall Wind-up (5–9s) vs
 *     Charge-up Untimed, Worked Worksheet (.work), M138Widgets, Hints (-2 XP, never blocks),
 *     Trap Banner on Hit (zero lives/XP lost), Variable Loot Drops, Mistake Notebook logging
 *   - Bank View (191 Stewart Textbook Exercises + Exam/Quiz Mistake Patterns)
 *   - Mistake Notebook View (topic filters, Drill My Mistakes, offline Markdown export)
 *   - Locker View (Live Player Fighter Preview with equipped cosmetics, Moves, Milestones)
 *   - Dec 15 "Night Before" Checklist, Settings, & 1 AM Sleep Nudge modal
 *   - Seamless Feed Tab mounting M138Feed sharing m138game.v1 + cross-tab storage sync
 */
(function (root) {
  'use strict';

  var Core     = root.M138Core;
  var Fight    = root.M138Fight;
  var Items    = root.M138Items;
  var Notebook = root.M138Notebook;
  var Fmt      = root.M138Fmt;
  var Engine   = root.M138Engine;
  var Textbook = root.M138Textbook;
  var Patterns = root.M138ExamPatterns;
  var Arena    = root.M138Arena;
  var Widgets  = root.M138Widgets;

  var appEl      = document.getElementById('app');
  var feedEl     = document.getElementById('feed-panel');
  var tabbarEl   = document.getElementById('tabbar');
  var toastEl    = document.getElementById('toast');
  var modalRoot  = document.getElementById('modal-root');

  var state = null;
  var activeTab = 'fight';
  var view = 'home'; // home | fight | summary | survey-report | bank | notebook | locker | checklist | settings
  var feedCtrl = null;
  var arenaCtrl = null;
  var widgetCtrl = null;
  var previewCtrl = null;
  var toastTimer = null;
  var windupRaf = null;
  var windupInterval = null;

  // Subview UI filters
  var bankMode = 'textbook'; // textbook | patterns
  var bankSection = 'all';
  var bankTopic = 'all';
  var bankQuery = '';
  var nbTopic = 'all';
  var nbShowResolved = false;

  // Active Fight / Survey Session
  var session = null;

  var OPP_SHORT = {
    chain:     'Knuckles',
    relrates:  'Larry',
    signchart: 'Sgt. Sign',
    optim:     'Max',
    lhop:      "Doc L'H",
    limits:    'Squeeze',
    integrals: 'Rex',
    mock:      'Survey'
  };

  var TOPIC_SHORT = {
    chain:    'Chain Rule',
    relrates: 'Rel. Rates',
    shapes:   'Sign Charts',
    maxmin:   'Extrema',
    optim:    'Optim.',
    lhop:     "L'Hôpital",
    lim:      'Limits',
    liminf:   'Lim. ∞',
    prodquot: 'Prod/Quot',
    posvel:   'Pos/Vel',
    implicit: 'Implicit',
    trig:     'Trig Deriv.',
    logder:   'Log/Exp',
    antider:  'Antideriv.',
    riemann:  'Riemann',
    defint:   'Integrals',
    power:    'Power/Tang.'
  };

  var NIGHT_BEFORE_ITEMS = [
    { id: 'room',     text: 'Confirm final exam time & room: Wed Dec 16, 2026 • 3:15–5:45 PM ET • KUPF 104 (double-check NJIT Registrar).' },
    { id: 'survey',   text: 'Complete 1 full untimed Survey (Mock Final) and review every missed step.' },
    { id: 'mistakes', text: 'Scan Mistake Notebook top traps: chain rule inner factor, related-rates signs, inflection y = f(c), L\'Hôpital vs quotient rule.' },
    { id: 'formulas', text: 'Quick cold-recall check: trig derivatives, ln/exp derivatives, FTC Part 1 & 2, Riemann Δx = (b−a)/n.' },
    { id: 'pack',     text: 'Pack photo ID, 2 sharpened pencils + backup pen, clean eraser, and water.' },
    { id: 'sleep',    text: 'Stop studying before 1 AM ET — 7+ hours of sleep beats late-night cramming.' }
  ];

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function fmt(s) {
    if (Fmt && typeof Fmt.render === 'function') return Fmt.render(s == null ? '' : String(s));
    return esc(s);
  }

  function getNow() {
    try {
      var override = root.localStorage && root.localStorage.getItem('m138game.testNow');
      if (override) {
        var d = new Date(override);
        if (!isNaN(d.getTime())) return d;
      }
    } catch (_) {}
    return new Date();
  }

  function loadState() {
    state = Core ? Core.load() : {};
    if (Fight && Fight.ensureFightState) Fight.ensureFightState(state);
    if (Notebook && Notebook.ensureNotebook) Notebook.ensureNotebook(state);
    if (!state.settings) state.settings = { sound: false, lite: false, renderMode: '3d' };
    if (state.settings.renderMode !== '2d' && state.settings.renderMode !== '3d') {
      state.settings.renderMode = '3d';
    }
    if (!state.checklist) state.checklist = {};
    applyLiteClass();
    syncRenderMode();
  }

  function getRenderMode() {
    return (state && state.settings && state.settings.renderMode === '2d') ? '2d' : '3d';
  }

  function syncRenderMode() {
    var mode = getRenderMode();
    if (Arena && typeof Arena.setRenderMode === 'function') {
      Arena.setRenderMode(mode);
    }
    if (arenaCtrl && typeof arenaCtrl.setRenderMode === 'function') {
      arenaCtrl.setRenderMode(mode);
    }
    if (previewCtrl && typeof previewCtrl.setRenderMode === 'function') {
      previewCtrl.setRenderMode(mode);
    }
    if (appEl) {
      appEl.querySelectorAll('.mode-pill[data-rmode]').forEach(function (btn) {
        var on = btn.getAttribute('data-rmode') === mode;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
  }

  function setRenderMode(nextMode, silent) {
    var mode = nextMode === '2d' ? '2d' : '3d';
    if (!state.settings) state.settings = { sound: false, lite: false, renderMode: mode };
    state.settings.renderMode = mode;
    saveState();
    syncRenderMode();
    if (!silent) {
      var isLite = document.body.classList.contains('lite');
      if (mode === '3d' && isLite) {
        toast('3D saved (2D active while Lite Mode is on)', 'info');
      } else {
        toast(mode === '3d' ? '3D Studio Fighters active' : '2D Vector Fighters active', 'info');
      }
    }
  }

  function renderModeToggleHtml(extraClass) {
    var mode = getRenderMode();
    return (
      '<div class="mode-toggle' + (extraClass ? ' ' + extraClass : '') + '" role="group" aria-label="Fighter render mode">' +
        '<button type="button" class="mode-pill' + (mode === '3d' ? ' is-active' : '') + '" data-rmode="3d" aria-pressed="' + (mode === '3d' ? 'true' : 'false') + '">3D</button>' +
        '<button type="button" class="mode-pill' + (mode === '2d' ? ' is-active' : '') + '" data-rmode="2d" aria-pressed="' + (mode === '2d' ? 'true' : 'false') + '">2D</button>' +
      '</div>'
    );
  }

  function bindModeToggles(container) {
    if (!container) return;
    container.querySelectorAll('.mode-pill[data-rmode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = btn.getAttribute('data-rmode');
        if (target === getRenderMode()) return;
        setRenderMode(target);
      });
    });
  }

  function saveState() {
    if (Core && Core.save) Core.save(state);
  }

  function applyLiteClass() {
    var reduced = false;
    try { reduced = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) {}
    var isLite = !!(reduced || (state && state.settings && state.settings.lite));
    document.body.classList.toggle('lite', isLite);
    if (arenaCtrl && arenaCtrl.setLite) arenaCtrl.setLite(isLite);
  }

  function initBatteryWatcher() {
    try {
      if (navigator && typeof navigator.getBattery === 'function') {
        navigator.getBattery().then(function (bat) {
          function checkBat() {
            if (bat.level <= 0.20 && !bat.charging) {
              document.body.classList.add('lite');
              if (arenaCtrl && arenaCtrl.setLite) arenaCtrl.setLite(true);
            } else {
              applyLiteClass();
            }
          }
          checkBat();
          bat.addEventListener('levelchange', checkBat);
          bat.addEventListener('chargingchange', checkBat);
        }).catch(function () {});
      }
    } catch (_) {}
  }

  function toast(msg, tone) {
    if (!toastEl || !msg) return;
    toastEl.textContent = msg;
    toastEl.setAttribute('data-tone', tone || 'info');
    toastEl.classList.add('is-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('is-show');
    }, 2800);
  }

  function stopWindup() {
    if (windupRaf && typeof root.cancelAnimationFrame === 'function') {
      root.cancelAnimationFrame(windupRaf);
      windupRaf = null;
    }
    if (windupInterval) {
      clearInterval(windupInterval);
      windupInterval = null;
    }
    if (arenaCtrl && arenaCtrl.setWindup) arenaCtrl.setWindup(0);
  }

  function cleanupViewResources() {
    stopWindup();
    if (widgetCtrl && widgetCtrl.destroy) { widgetCtrl.destroy(); widgetCtrl = null; }
    if (arenaCtrl && arenaCtrl.destroy) { arenaCtrl.destroy(); arenaCtrl = null; }
    if (previewCtrl && previewCtrl.destroy) { previewCtrl.destroy(); previewCtrl = null; }
  }

  /* =========================================================================
   * 1 AM ET Sleep Nudge Modal (once per night, tap-through, never blocks)
   * ========================================================================= */
  function checkSleepNudge() {
    var now = getNow();
    if (!Core || !Core.shouldShowSleepNudge || !Core.shouldShowSleepNudge(state, now)) return;
    showModal({
      title: '🌙 Past 1 AM — Rest Check',
      body: 'Memory consolidates while you sleep, and your streak is safe. Want to call it a night or keep going?',
      actions: [
        {
          label: 'Stop for tonight (Save & Rest)',
          cls: 'btn btn-primary btn-block',
          onClick: function () {
            Core.dismissSleepNudge(state, now);
            saveState();
            closeModal();
            toast('Progress saved. Sleep well — see you tomorrow!', 'good');
          }
        },
        {
          label: 'Keep going',
          cls: 'btn btn-block',
          onClick: function () {
            Core.dismissSleepNudge(state, now);
            saveState();
            closeModal();
          }
        }
      ]
    });
  }

  function showModal(cfg) {
    if (!modalRoot) return;
    modalRoot.hidden = false;
    modalRoot.innerHTML =
      '<div class="modal-card" role="dialog" aria-modal="true">' +
        '<h2 class="modal-title">' + esc(cfg.title) + '</h2>' +
        '<p class="modal-body">' + esc(cfg.body) + '</p>' +
        '<div class="modal-actions"></div>' +
      '</div>';
    var actWrap = modalRoot.querySelector('.modal-actions');
    (cfg.actions || []).forEach(function (a) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = a.cls || 'btn btn-block';
      b.textContent = a.label;
      b.addEventListener('click', a.onClick);
      actWrap.appendChild(b);
    });
  }

  function closeModal() {
    if (!modalRoot) return;
    modalRoot.hidden = true;
    modalRoot.innerHTML = '';
  }

  /* =========================================================================
   * Tab Switching (Fight Arena <-> Scroll Learning Feed)
   * ========================================================================= */
  function setActiveTab(nextTab) {
    if (nextTab !== 'fight' && nextTab !== 'feed') nextTab = 'fight';
    activeTab = nextTab;

    if (tabbarEl) {
      tabbarEl.querySelectorAll('.tab-btn').forEach(function (btn) {
        var on = btn.getAttribute('data-tab') === activeTab;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
        btn.tabIndex = on ? 0 : -1;
      });
    }

    if (activeTab === 'feed') {
      stopWindup();
      appEl.hidden = true;
      feedEl.hidden = false;
      if (!feedCtrl && root.M138Feed && typeof root.M138Feed.mount === 'function') {
        feedCtrl = root.M138Feed.mount(feedEl, {
          onProgressChange: function () {
            loadState();
          }
        });
      }
      if (feedCtrl && feedCtrl.activate) feedCtrl.activate();
      try { if (root.location.hash !== '#feed') root.history.replaceState(null, '', '#feed'); } catch (_) {}
    } else {
      if (feedCtrl && feedCtrl.deactivate) feedCtrl.deactivate();
      feedEl.hidden = true;
      appEl.hidden = false;
      loadState();
      if (view === 'home') renderHome();
      try { if (root.location.hash === '#feed') root.history.replaceState(null, '', '#'); } catch (_) {}
    }
  }

  /* =========================================================================
   * View 1: Arena Home Dashboard
   * ========================================================================= */
  function renderHome() {
    cleanupViewResources();
    view = 'home';
    var now = getNow();
    var today = Core.todayKey(now);
    var daysLeft = Core.daysUntilFinal(now);
    var split = Core.getDailySplitProgress(state, now);
    var card = Fight.buildFightCard(state, now);
    var dueList = Core.dueTopics(state, now);
    var openMistakes = Notebook.listMistakes(state, { resolved: false }).length;
    var isNightBefore = Core.isNightBefore(now);

    var practicePct = Math.min(100, Math.round((split.practiceSteps / split.goal) * 100));
    var surveyPct = split.isSplit ? Math.min(100 - practicePct, Math.round((split.surveySteps / split.goal) * 100)) : 0;
    var totalPct = Math.min(100, Math.round((split.total / split.goal) * 100));

    var html = '';

    // Top Header
    html +=
      '<div class="topbar">' +
        '<div class="topbar-title">🥊 MATH 138 Arena</div>' +
        '<div class="topbar-actions">' +
          renderModeToggleHtml() +
          '<button type="button" class="icon-btn" data-nav="checklist" title="Dec 15 Night-Before Checklist">🌙 Dec 15</button>' +
          '<button type="button" class="icon-btn" data-nav="settings" title="Settings">⚙️</button>' +
        '</div>' +
      '</div>';

    // Exam Countdown + Daily Goal Hero
    html +=
      '<div class="hero-countdown">' +
        '<div class="hero-top">' +
          '<div>' +
            '<div class="hero-brand">Calculus I Final Prep</div>' +
            '<div class="hero-exam">Wed Dec 16, 2026 • 3:15 PM ET • KUPF 104</div>' +
          '</div>' +
          '<div class="hero-days">' +
            '<div class="hero-days-num">' + (daysLeft > 0 ? daysLeft + 'd' : daysLeft === 0 ? 'TODAY' : 'DONE') + '</div>' +
            '<div class="tiny">to final</div>' +
          '</div>' +
        '</div>' +
        '<div class="stat-strip">' +
          '<span class="pill pill-gold">🔥 ' + (state.streak.count || 0) + 'd streak (best ' + (state.streak.best || 0) + ')</span>' +
          '<span class="pill pill-accent">⚡ ' + (state.xp || 0) + ' XP</span>' +
          '<span class="pill">❄️ ' + (state.streak.freezes || 0) + ' freeze' + ((state.streak.freezes || 0) === 1 ? '' : 's') + '</span>' +
          '<span class="pill pill-good">🏆 ' + (state.fight.totalWins || 0) + ' wins</span>' +
        '</div>' +
        '<div class="goal-bar-wrap">' +
          '<div class="goal-bar-hd">' +
            '<span>' + (split.isSplit ? 'Daily Goal (50% Survey Split Active)' : 'Daily Goal') + '</span>' +
            '<span>' + split.total + ' / ' + split.goal + ' steps (' + totalPct + '%)</span>' +
          '</div>' +
          '<div class="bar-track">' +
            (split.isSplit
              ? '<div class="bar-fill" style="width:' + practicePct + '%"></div><div class="bar-fill-survey" style="width:' + surveyPct + '%"></div>'
              : '<div class="bar-fill" style="width:' + totalPct + '%"></div>') +
          '</div>' +
          (split.isSplit
            ? '<div class="split-legend"><span>Practice: ' + split.practiceSteps + ' / ' + split.practiceGoal + '</span><span>Survey: ' + split.surveySteps + ' / ' + split.surveyGoal + '</span></div>'
            : '') +
        '</div>' +
      '</div>';

    // Contextual Streak / Comeback / Mend Run / Night Before Banners
    if (state.streak.comebackDate === today) {
      html += '<div class="banner-notice banner-gold"><span>⚡ <strong>2× XP Comeback Active!</strong> Every solved step earns double XP today.</span></div>';
    }
    if (state.streak.mendActiveDate === today) {
      var mendRem = Math.max(0, Core.MEND_MOVES - (state.day.steps || 0));
      html += '<div class="banner-notice banner-warn"><span>🩹 <strong>24h Mend Run:</strong> Solve ' + mendRem + ' more step' + (mendRem === 1 ? '' : 's') + ' today to mend your streak!</span></div>';
    }
    if (isNightBefore) {
      html +=
        '<div class="banner-notice banner-gold">' +
          '<span>🌙 <strong>Dec 15 Night-Before Mode:</strong> Final Survey + Checklist ready.</span>' +
          '<button type="button" class="btn btn-gold btn-sm" data-nav="checklist">Open</button>' +
        '</div>';
    }
    if (dueList.length) {
      html += '<div class="banner-notice banner-accent"><span>🔁 <strong>' + dueList.length + ' topic' + (dueList.length === 1 ? '' : 's') + ' due</strong> for Leitner spaced review — prioritized on your Fight Card.</span></div>';
    }

    // Quick Nav Grid
    var bestSurvey = state.fight.bestSurvey;
    var surveySub = bestSurvey ? ('Best: ' + bestSurvey.score + '/10 (' + bestSurvey.gradeLetter + ')') : '10-Q untimed exam order';
    html +=
      '<div class="nav-grid">' +
        '<button type="button" class="nav-tile nav-tile-gold" data-action="start-survey">' +
          '<span class="nav-tile-title">👑 Survey (Mock Final)</span>' +
          '<span class="nav-tile-sub">' + esc(surveySub) + '</span>' +
        '</button>' +
        '<button type="button" class="nav-tile" data-nav="bank">' +
          '<span class="nav-tile-title">📚 Textbook &amp; Patterns</span>' +
          '<span class="nav-tile-sub">' + (Textbook ? Textbook.count() : 191) + ' Stewart + ' + (Patterns ? Patterns.count() : 25) + ' exam drills</span>' +
        '</button>' +
        '<button type="button" class="nav-tile" data-nav="notebook">' +
          '<span class="nav-tile-title">📓 Mistake Notebook</span>' +
          '<span class="nav-tile-sub">' + openMistakes + ' open trap' + (openMistakes === 1 ? '' : 's') + ' to drill</span>' +
        '</button>' +
        '<button type="button" class="nav-tile" data-nav="locker">' +
          '<span class="nav-tile-title">🥊 Gear Locker</span>' +
          '<span class="nav-tile-sub">' + (state.fight.unlockedGear || []).length + ' gear • ' + (state.fight.unlockedMoves || []).length + ' moves</span>' +
        '</button>' +
      '</div>';

    // Daily Fight Card (3 rounds x 3 fights)
    var doneCount = 0;
    card.rounds.forEach(function (r) { r.forEach(function (s) { if (s.done) doneCount++; }); });
    html +=
      '<div class="card">' +
        '<div class="card-hd">' +
          '<span class="card-title">🎫 Daily Fight Card</span>' +
          '<span class="pill ' + (card.completed ? 'pill-good' : 'pill-accent') + '">' + doneCount + ' / 9 ' + (card.completed ? 'CLEAR ✓' : '') + '</span>' +
        '</div>' +
        '<div class="card-rounds">';

    card.rounds.forEach(function (round, rIdx) {
      html += '<div class="round-row"><div class="round-lbl">Rd ' + (rIdx + 1) + '</div><div class="round-slots">';
      round.forEach(function (slot, sIdx) {
        var opp = Fight.getOpponent(slot.opponentId);
        var topObj = Core.TOPIC_MAP[slot.topic];
        var label = TOPIC_SHORT[slot.topic] || (topObj ? topObj.name : slot.topic);
        var oppShort = OPP_SHORT[slot.opponentId] || (opp ? opp.name : '');
        html +=
          '<button type="button" class="slot-btn ' + (slot.done ? 'is-done' : '') + '" ' +
            'data-card-r="' + rIdx + '" data-card-s="' + sIdx + '" data-opp="' + esc(slot.opponentId) + '" data-topic="' + esc(slot.topic) + '" ' +
            'style="border-top:3px solid ' + esc((opp && opp.color) || '#38bdf8') + '">' +
            '<span>' + (slot.done ? '✓ ' : '') + esc(label) + '</span>' +
            '<span class="tiny">' + esc(oppShort) + '</span>' +
          '</button>';
      });
      html += '</div></div>';
    });
    html += '</div></div>';

    // Opponent Roster (7 topic bosses + The Survey)
    html +=
      '<div class="card">' +
        '<div class="card-hd">' +
          '<span class="card-title">⚔️ Opponent Roster</span>' +
          '<span class="tiny">Tap to fight</span>' +
        '</div>' +
        '<div class="roster-grid">';

    Fight.OPPONENTS.forEach(function (opp) {
      var wins = (state.fight.wins && state.fight.wins[opp.id]) || 0;
      var hasDue = (opp.topics || []).some(function (t) { return dueList.indexOf(t) >= 0; });
      html +=
        '<button type="button" class="opp-card" data-fight-opp="' + esc(opp.id) + '" style="--opp-color:' + esc(opp.color) + '">' +
          '<div class="opp-card-name">' + esc(opp.name) + '</div>' +
          '<div class="opp-card-title">' + esc(opp.title) + '</div>' +
          '<div class="opp-card-meta">' +
            '<span style="color:' + esc(opp.color) + '">' + wins + 'W</span>' +
            (hasDue ? '<span class="pill pill-warn" style="padding:1px 6px;font-size:10px">DUE</span>' : '<span class="tiny">' + esc(opp.sigMove) + '</span>') +
          '</div>' +
        '</button>';
    });
    html += '</div></div>';

    appEl.innerHTML = html;
    bindModeToggles(appEl);

    // Bind home events
    appEl.querySelectorAll('[data-nav]').forEach(function (el) {
      el.addEventListener('click', function () {
        var target = el.getAttribute('data-nav');
        if (target === 'bank') renderBank();
        else if (target === 'notebook') renderNotebook();
        else if (target === 'locker') renderLocker();
        else if (target === 'checklist') renderChecklist();
        else if (target === 'settings') renderSettings();
      });
    });

    var surveyBtn = appEl.querySelector('[data-action="start-survey"]');
    if (surveyBtn) surveyBtn.addEventListener('click', startSurvey);

    appEl.querySelectorAll('[data-card-r]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var rIdx = parseInt(btn.getAttribute('data-card-r'), 10);
        var sIdx = parseInt(btn.getAttribute('data-card-s'), 10);
        var oppId = btn.getAttribute('data-opp');
        var topicId = btn.getAttribute('data-topic');
        startFight({ opponentId: oppId, topic: topicId, cardRound: rIdx, cardSlot: sIdx });
      });
    });

    appEl.querySelectorAll('[data-fight-opp]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var oppId = btn.getAttribute('data-fight-opp');
        if (oppId === 'mock') startSurvey();
        else startFight({ opponentId: oppId });
      });
    });
  }

  /* =========================================================================
   * View 2: Live Fight & Survey Solver
   * ========================================================================= */
  function startFight(opts) {
    opts = opts || {};
    var oppId = opts.opponentId || (opts.problem ? Fight.opponentForTopic(opts.problem.topic).id : 'chain');
    var problem = opts.problem;
    if (!problem && Engine) {
      if (opts.topic) problem = Engine.generate(opts.topic, opts.level || 2);
      else problem = Engine.generateForOpponent(oppId, opts.level || 2);
    }
    if (!problem || !Array.isArray(problem.steps) || !problem.steps.length) {
      toast('Could not generate problem for this topic.', 'warn');
      return;
    }

    session = {
      isSurvey: false,
      opponentId: oppId,
      cardRound: opts.cardRound,
      cardSlot: opts.cardSlot,
      queue: opts.queue || [problem],
      qIdx: 0,
      stepIdx: 0,
      playerHp: 100,
      oppHp: 100,
      workedLines: [],
      stepHints: 0,
      stepWrong: 0,
      stepTimedOut: false,
      stepRevealed: false,
      stepDone: false,
      probWrong: 0,
      probHints: 0,
      probRevealed: false,
      xpEarnedTotal: 0,
      surveyResults: [],
      mistakeEntryId: opts.mistakeEntryId || null,
      returnTo: opts.returnTo || 'home'
    };

    renderFightView();
  }

  function startSurvey() {
    if (!Engine || !Engine.generateSurvey) {
      toast('Survey generator unavailable.', 'warn');
      return;
    }
    var problems = Engine.generateSurvey();
    if (!problems || !problems.length) {
      toast('Could not generate Survey.', 'warn');
      return;
    }
    session = {
      isSurvey: true,
      opponentId: 'mock',
      queue: problems,
      qIdx: 0,
      stepIdx: 0,
      playerHp: 100,
      oppHp: 100,
      workedLines: [],
      stepHints: 0,
      stepWrong: 0,
      stepTimedOut: false,
      stepRevealed: false,
      stepDone: false,
      probWrong: 0,
      probHints: 0,
      probRevealed: false,
      xpEarnedTotal: 0,
      surveyResults: [],
      returnTo: 'home'
    };
    renderFightView();
  }

  function currentProblem() {
    return session && session.queue[session.qIdx];
  }

  function currentStep() {
    var p = currentProblem();
    return p && p.steps[session.stepIdx];
  }

  function renderFightView() {
    cleanupViewResources();
    view = 'fight';
    var prob = currentProblem();
    var opp = Fight.getOpponent(session.opponentId);
    var topicObj = Core.TOPIC_MAP[prob.topic];

    var headerTitle = session.isSurvey
      ? ('👑 Survey Q ' + (session.qIdx + 1) + '/' + session.queue.length)
      : ('⚔️ ' + opp.name);

    appEl.innerHTML =
      '<div class="topbar">' +
        '<button type="button" class="icon-btn" id="btn-back-fight">← Exit</button>' +
        '<div class="topbar-title">' + esc(headerTitle) + '</div>' +
        '<div class="topbar-actions">' +
          renderModeToggleHtml() +
          '<span class="pill pill-accent">⚡ ' + (state.xp || 0) + '</span>' +
        '</div>' +
      '</div>' +
      '<div id="arena-mount"></div>' +
      '<div id="pace-slot"></div>' +
      '<div class="problem-card">' +
        '<div class="problem-meta">' +
          '<span class="pill pill-violet">' + esc((topicObj && topicObj.name) || prob.topic) + (prob.section ? ' • §' + esc(prob.section) : '') + '</span>' +
          '<span class="pill" id="step-counter">Step 1 / ' + prob.steps.length + '</span>' +
        '</div>' +
        '<div class="problem-stem">' + fmt(prob.prompt) + '</div>' +
        '<div id="prompt-graph" class="prompt-graph-box" hidden></div>' +
        '<div id="work-sheet" class="work" hidden><div class="work-hd">Worked Sheet</div><div id="work-lines"></div></div>' +
      '</div>' +
      '<div class="step-box" id="step-box"></div>';

    bindModeToggles(appEl);
    document.getElementById('btn-back-fight').addEventListener('click', function () {
      var back = session && session.returnTo;
      session = null;
      if (back === 'bank') renderBank();
      else if (back === 'notebook') renderNotebook();
      else renderHome();
    });

    // Mount M138Arena
    var mountEl = document.getElementById('arena-mount');
    arenaCtrl = Arena.mount(mountEl);
    applyLiteClass();
    if (arenaCtrl && arenaCtrl.setRenderMode) arenaCtrl.setRenderMode(getRenderMode());
    arenaCtrl.setMatchup({
      opponentId: session.opponentId,
      equipped: Items.getEquipped(state),
      playerHpPct: session.playerHp,
      oppHpPct: session.oppHp,
      combo: state.combo || 0,
      style: state.fight.style || 0
    });

    // Optional Prompt Graph
    if (prob.graph) {
      var pg = document.getElementById('prompt-graph');
      pg.hidden = false;
      Widgets.renderPromptGraph(pg, prob.graph);
    }

    renderWorkedLines();
    renderCurrentStep();
  }

  function renderWorkedLines() {
    var sheet = document.getElementById('work-sheet');
    var list = document.getElementById('work-lines');
    if (!sheet || !list) return;
    if (!session.workedLines.length) {
      sheet.hidden = true;
      list.innerHTML = '';
      return;
    }
    sheet.hidden = false;
    list.innerHTML = session.workedLines.map(function (ln) {
      return '<div class="work-line"><span>' + fmt(ln.text) + '</span>' +
        (ln.shown ? '<span class="work-shown">shown</span>' : '') + '</div>';
    }).join('');
  }

  function startRecallWindup(step) {
    stopWindup();
    var paceSlot = document.getElementById('pace-slot');
    if (!paceSlot) return;

    var pace = session.isSurvey ? 'compute' : Fight.stepPace(step);
    var timed = (!session.isSurvey && pace === 'recall' && !session.stepTimedOut && session.stepWrong === 0);

    if (!timed) {
      paceSlot.innerHTML =
        '<div class="pace-bar">' +
          '<span class="pill pill-good">' + (session.isSurvey ? '📝 Survey (Untimed)' : '⚡ Charge-up (Untimed)') + '</span>' +
          '<span class="tiny">' + (session.stepTimedOut ? 'Now untimed — take your time.' : 'Solve cleanly to launch counterattack!') + '</span>' +
        '</div>';
      return;
    }

    var totalMs = Fight.windupMs(step);
    var startMs = Date.now();
    paceSlot.innerHTML =
      '<div class="pace-bar">' +
        '<span class="pill pill-warn">🥊 Recall Wind-up</span>' +
        '<div class="windup-track"><div class="windup-fill" id="windup-fill"></div></div>' +
        '<span class="tiny" id="windup-sec">' + (totalMs / 1000).toFixed(1) + 's</span>' +
      '</div>';

    var fillEl = document.getElementById('windup-fill');
    var secEl = document.getElementById('windup-sec');

    windupInterval = setInterval(function () {
      if (!session || session.stepDone || activeTab !== 'fight' || view !== 'fight') {
        stopWindup();
        return;
      }
      var elapsed = Date.now() - startMs;
      var frac = Math.min(1, elapsed / totalMs);
      if (fillEl) fillEl.style.width = (frac * 100).toFixed(1) + '%';
      if (secEl) secEl.textContent = Math.max(0, (totalMs - elapsed) / 1000).toFixed(1) + 's';
      if (arenaCtrl) arenaCtrl.setWindup(frac);

      if (frac >= 1) {
        stopWindup();
        onStepHit(step, { timedOut: true, userDisplay: '(timed out)' });
      }
    }, 60);
  }

  function renderCurrentStep() {
    var prob = currentProblem();
    var step = currentStep();
    if (!prob || !step) return;

    session.stepHints = 0;
    session.stepWrong = 0;
    session.stepTimedOut = false;
    session.stepRevealed = false;
    session.stepDone = false;

    var counterEl = document.getElementById('step-counter');
    if (counterEl) counterEl.textContent = 'Step ' + (session.stepIdx + 1) + ' / ' + prob.steps.length;

    var box = document.getElementById('step-box');
    box.innerHTML =
      '<div class="step-prompt">' + fmt(step.prompt) + '</div>' +
      '<div id="widget-mount"></div>' +
      '<div id="step-feedback"></div>' +
      '<div class="step-actions" id="step-tools">' +
        '<button type="button" class="btn btn-sm" id="btn-hint">💡 Hint (−2 XP)</button>' +
        '<button type="button" class="btn btn-sm" id="btn-reveal">👁 Reveal Step</button>' +
      '</div>';

    if (widgetCtrl && widgetCtrl.destroy) widgetCtrl.destroy();
    var wMount = document.getElementById('widget-mount');
    widgetCtrl = Widgets.renderStepInput(wMount, step, {
      fightMode: true,
      allowKeyboard: true,
      onSubmit: function (userInput, meta) {
        handleStepSubmit(step, userInput, meta || {});
      }
    });

    document.getElementById('btn-hint').addEventListener('click', function () {
      if (session.stepDone) return;
      session.stepHints++;
      session.probHints++;
      Core.spendHint(state);
      saveState();
      updateTopXp();
      var fb = document.getElementById('step-feedback');
      if (fb) {
        var hb = document.createElement('div');
        hb.className = 'hint-box';
        hb.innerHTML = '<strong>Hint:</strong> ' + fmt(step.hint || 'Check the rule for this chapter carefully.');
        fb.appendChild(hb);
      }
    });

    document.getElementById('btn-reveal').addEventListener('click', function () {
      if (session.stepDone) return;
      handleStepReveal(step);
    });

    startRecallWindup(step);
  }

  function updateTopXp() {
    var pill = appEl.querySelector('.topbar .pill-accent');
    if (pill) pill.textContent = '⚡ ' + (state.xp || 0);
  }

  function handleStepSubmit(step, userInput, meta) {
    if (session.stepDone) return;
    var check = Core.checkAnswer(step, userInput);
    if (widgetCtrl && widgetCtrl.setFeedback) {
      widgetCtrl.setFeedback({ ok: check.ok, chosen: userInput, answer: step.answer });
    }

    if (check.ok) {
      stopWindup();
      session.stepDone = true;
      if (widgetCtrl && widgetCtrl.lock) widgetCtrl.lock();

      var prob = currentProblem();
      var pace = session.isSurvey ? 'compute' : Fight.stepPace(step);
      var clean = (session.stepWrong === 0 && session.stepHints === 0 && !session.stepTimedOut);

      var res = Fight.recordFightStep(state, {
        opponentId: session.opponentId,
        topic: prob.topic,
        pace: pace,
        correct: true,
        clean: clean,
        hintsUsed: session.stepHints,
        revealed: false,
        timedOut: false,
        isSurvey: session.isSurvey,
        now: getNow()
      });
      saveState();
      updateTopXp();
      session.xpEarnedTotal += (res.xpEarned || 0);

      // Update Opponent HP proportionally across problem steps
      var dmg = Math.ceil(100 / Math.max(1, prob.steps.length));
      session.oppHp = Math.max(0, session.oppHp - dmg);
      var isLastStep = (session.stepIdx >= prob.steps.length - 1);
      if (isLastStep) session.oppHp = 0;

      arenaCtrl.setMatchup({
        opponentId: session.opponentId,
        equipped: Items.getEquipped(state),
        playerHpPct: session.playerHp,
        oppHpPct: session.oppHp,
        combo: res.combo,
        style: res.style
      });

      var animType = isLastStep ? 'ko' : (res.outcome === 'dodge' ? 'dodge' : 'counter');
      arenaCtrl.play(animType, {
        opponentId: session.opponentId,
        label: '+' + (res.xpEarned || 0) + ' XP ' + (isLastStep ? '• KO!' : (animType === 'dodge' ? '• DODGE!' : '• COUNTER!'))
      });

      if (res.loot) {
        toast('🎁 Loot Drop: ' + res.loot.label + '!', 'loot');
      } else if (res.streakEvent && res.streakEvent.type === 'mended') {
        toast('🩹 Streak Mended! You are back on track!', 'good');
      }

      // Append worked line
      var workText = step.workLine || (step.explain || ('Answer: ' + formatExpected(step)));
      session.workedLines.push({ text: workText, shown: false });
      renderWorkedLines();

      showContinueBar(step, true, false);
    } else {
      onStepHit(step, { timedOut: false, userDisplay: meta.display || String(userInput) });
    }
  }

  function onStepHit(step, info) {
    stopWindup();
    var prob = currentProblem();
    session.stepWrong++;
    session.probWrong++;
    if (info.timedOut) session.stepTimedOut = true;

    var res = Fight.recordFightStep(state, {
      opponentId: session.opponentId,
      topic: prob.topic,
      pace: Fight.stepPace(step),
      correct: false,
      clean: false,
      hintsUsed: session.stepHints,
      revealed: false,
      timedOut: !!info.timedOut,
      isSurvey: session.isSurvey,
      now: getNow()
    });

    // Auto-log to Mistake Notebook
    Notebook.addMistake(state, {
      topic: prob.topic,
      problemId: prob.id,
      title: prob.title || prob.id,
      prompt: prob.prompt,
      stepPrompt: step.prompt,
      userAnswer: info.userDisplay || '',
      expected: formatExpected(step),
      trap: step.trap || '',
      explain: step.explain || '',
      workedSteps: session.workedLines.map(function (l) { return l.text; }),
      now: getNow()
    });
    saveState();

    // Visual player HP dip (cosmetic — never causes lockout or game over!)
    session.playerHp = Math.max(15, session.playerHp - 18);
    arenaCtrl.setMatchup({
      opponentId: session.opponentId,
      equipped: Items.getEquipped(state),
      playerHpPct: session.playerHp,
      oppHpPct: session.oppHp,
      combo: res.combo,
      style: res.style
    });
    arenaCtrl.play(info.timedOut ? 'punch' : 'hit', {
      opponentId: session.opponentId,
      label: info.timedOut ? 'WIND-UP HIT! NOW UNTIMED' : 'HIT! COMBO RESET'
    });

    // Switch pace bar to untimed
    startRecallWindup(step);

    // Show exact Trap / Mistake Banner
    var fb = document.getElementById('step-feedback');
    if (fb) {
      var trapMsg = step.trap || step.hint || 'Check the sign, inner factor, or formula and try again!';
      fb.innerHTML =
        '<div class="trap-box">' +
          '<strong>' + (info.timedOut ? '⏱ Wind-up landed (step is now untimed): ' : '⚠️ Trap caught (no XP lost — logged to Notebook): ') + '</strong>' +
          fmt(trapMsg) +
        '</div>';
    }
  }

  function handleStepReveal(step) {
    stopWindup();
    session.stepDone = true;
    session.stepRevealed = true;
    session.probRevealed = true;
    if (widgetCtrl && widgetCtrl.reveal) widgetCtrl.reveal();

    var prob = currentProblem();
    var res = Fight.recordFightStep(state, {
      opponentId: session.opponentId,
      topic: prob.topic,
      pace: Fight.stepPace(step),
      correct: false,
      clean: false,
      hintsUsed: session.stepHints,
      revealed: true,
      timedOut: false,
      isSurvey: session.isSurvey,
      now: getNow()
    });

    Notebook.addMistake(state, {
      topic: prob.topic,
      problemId: prob.id,
      title: prob.title || prob.id,
      prompt: prob.prompt,
      stepPrompt: step.prompt,
      userAnswer: '(revealed)',
      expected: formatExpected(step),
      trap: step.trap || '',
      explain: step.explain || '',
      workedSteps: session.workedLines.map(function (l) { return l.text; }),
      now: getNow()
    });
    saveState();
    updateTopXp();
    session.xpEarnedTotal += (res.xpEarned || 0);

    var workText = step.workLine || ('Answer: ' + formatExpected(step));
    session.workedLines.push({ text: workText, shown: true });
    renderWorkedLines();

    showContinueBar(step, false, true);
  }

  function formatExpected(step) {
    if (!step) return '';
    if (step.kind === 'mc' && Array.isArray(step.choices)) {
      return step.choices[Number(step.answer)] || String(step.answer);
    }
    if (step.kind === 'table' && step.table) {
      var vals = [];
      (step.table.rows || []).forEach(function (r) {
        (r.cells || []).forEach(function (c) { if (c && c.kind !== 'text') vals.push(c.answer); });
      });
      return vals.join(', ');
    }
    if (step.kind === 'plot' && step.plot) {
      if (step.plot.mode === 'regions') {
        return (step.plot.regions || []).map(function (r) { return r.answer; }).join(', ');
      }
      return (step.plot.targets || []).map(function (t) { return '(' + t.x + ',' + t.y + ')'; }).join(', ');
    }
    return String(step.answer != null ? step.answer : '');
  }

  function showContinueBar(step, wasCorrect, wasRevealed) {
    var fb = document.getElementById('step-feedback');
    var tools = document.getElementById('step-tools');
    var prob = currentProblem();
    var isLastStep = (session.stepIdx >= prob.steps.length - 1);

    if (fb) {
      fb.innerHTML =
        '<div class="explain-box">' +
          '<strong>' + (wasRevealed ? '👁 Step Revealed: ' : '✓ Clean Hit: ') + '</strong>' +
          fmt(step.explain || step.workLine || 'Nice work!') +
        '</div>';
    }
    if (tools) {
      var nextLbl = isLastStep
        ? (session.isSurvey
            ? (session.qIdx < session.queue.length - 1 ? 'Next Survey Question →' : 'Finish Survey & Grade →')
            : 'Finish Fight 🏆')
        : 'Next Step →';
      tools.innerHTML = '<button type="button" class="btn btn-primary btn-block" id="btn-next-step">' + nextLbl + '</button>';
      var nb = document.getElementById('btn-next-step');
      nb.addEventListener('click', advanceStepOrFinish);
      nb.focus();
    }
  }

  function advanceStepOrFinish() {
    var prob = currentProblem();
    if (session.stepIdx < prob.steps.length - 1) {
      session.stepIdx++;
      renderCurrentStep();
      return;
    }

    // Record Leitner result for this completed problem
    var probClean = (!session.probRevealed && session.probWrong === 0 && session.probHints === 0);
    if (Core.recordProblemResult) {
      Core.recordProblemResult(state, {
        topic: prob.topic,
        clean: probClean,
        wrongCount: session.probWrong,
        revealed: session.probRevealed,
        now: getNow()
      });
    }

    if (session.mistakeEntryId && probClean) {
      Notebook.markResolved(state, session.mistakeEntryId);
    }

    // Survey mode: collect question result & proceed through all 10 questions
    if (session.isSurvey) {
      session.surveyResults.push({
        topic: prob.topic,
        clean: probClean,
        wrongCount: session.probWrong,
        hintsUsed: session.probHints,
        revealed: session.probRevealed
      });
      saveState();

      if (session.qIdx < session.queue.length - 1) {
        session.qIdx++;
        session.stepIdx = 0;
        session.workedLines = [];
        session.probWrong = 0;
        session.probHints = 0;
        session.probRevealed = false;
        session.oppHp = Math.max(10, Math.round(((session.queue.length - session.qIdx) / session.queue.length) * 100));
        renderFightView();
        return;
      }

      // Finalize Survey!
      var summary = Fight.scoreSurvey(session.surveyResults);
      Fight.recordSurveyFinish(state, summary, getNow());
      var winInfo = Fight.recordFightWin(state, 'mock', { now: getNow() });
      saveState();
      renderSurveyReport(summary, winInfo);
      checkSleepNudge();
      return;
    }

    // Standard Fight or Queue finish
    if (session.qIdx < session.queue.length - 1) {
      session.qIdx++;
      session.stepIdx = 0;
      session.workedLines = [];
      session.probWrong = 0;
      session.probHints = 0;
      session.probRevealed = false;
      session.oppHp = 100;
      renderFightView();
      return;
    }

    var winRes = Fight.recordFightWin(state, session.opponentId, {
      cardRound: session.cardRound,
      cardSlot: session.cardSlot,
      now: getNow()
    });
    saveState();
    renderVictorySummary(winRes);
    checkSleepNudge();
  }

  function renderVictorySummary(winRes) {
    var opp = Fight.getOpponent(session.opponentId);
    var xp = session.xpEarnedTotal;
    var unlocks = (winRes && winRes.newlyUnlocked) || [];
    var cardCleared = !!(winRes && winRes.cardCompleted);
    var returnTo = session.returnTo || 'home';
    var lastOppId = session.opponentId;

    cleanupViewResources();
    view = 'summary';

    var unlockHtml = '';
    if (unlocks.length) {
      unlockHtml += '<div class="card"><div class="card-title" style="margin-bottom:8px">🎁 Unlocked Rewards</div>';
      unlocks.forEach(function (u) {
        var name = (u.item && u.item.name) || u.label || u.id || 'Reward';
        unlockHtml += '<div class="banner-notice banner-gold"><span>✨ <strong>' + esc(name) + '</strong></span><span class="pill pill-gold">' + esc(u.type || 'new') + '</span></div>';
      });
      unlockHtml += '</div>';
    }

    appEl.innerHTML =
      '<div class="topbar"><div class="topbar-title">🏆 Victory!</div><span class="pill pill-accent">⚡ ' + (state.xp || 0) + ' XP</span></div>' +
      '<div class="hero-countdown" style="text-align:center">' +
        '<div style="font-size:34px;margin-bottom:4px">🥊</div>' +
        '<div class="hero-brand">Defeated ' + esc(opp.name) + '!</div>' +
        '<div class="hero-exam">+' + xp + ' XP earned • Streak ' + (state.streak.count || 0) + 'd • Daily ' + (state.day.steps || 0) + '/' + Core.DAILY_GOAL + '</div>' +
        (cardCleared ? '<div class="pill pill-gold" style="margin-top:8px">🎫 Daily Fight Card Cleared!</div>' : '') +
      '</div>' +
      unlockHtml +
      '<div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">' +
        '<button type="button" class="btn btn-primary btn-block" id="btn-rematch">⚔️ Rematch ' + esc(opp.name) + '</button>' +
        (unlocks.length ? '<button type="button" class="btn btn-gold btn-block" id="btn-go-locker">🥊 Equip in Locker</button>' : '') +
        '<button type="button" class="btn btn-block" id="btn-go-home">← Back to ' + (returnTo === 'bank' ? 'Bank' : returnTo === 'notebook' ? 'Notebook' : 'Arena Home') + '</button>' +
      '</div>';

    document.getElementById('btn-rematch').addEventListener('click', function () { startFight({ opponentId: lastOppId }); });
    var lk = document.getElementById('btn-go-locker');
    if (lk) lk.addEventListener('click', renderLocker);
    document.getElementById('btn-go-home').addEventListener('click', function () {
      if (returnTo === 'bank') renderBank();
      else if (returnTo === 'notebook') renderNotebook();
      else renderHome();
    });
  }

  function renderSurveyReport(summary) {
    cleanupViewResources();
    view = 'survey-report';
    var best = state.fight.bestSurvey;
    var weak = summary.weakTopics || [];

    var html =
      '<div class="topbar"><div class="topbar-title">👑 Survey Report Card</div><span class="pill pill-gold">Best: ' + (best ? best.score + '/10' : '—') + '</span></div>' +
      '<div class="hero-countdown" style="text-align:center">' +
        '<div style="font-size:40px;font-weight:900;color:var(--gold);line-height:1">' + esc(summary.gradeLetter) + '</div>' +
        '<div class="hero-brand" style="margin-top:6px">' + summary.score + ' / ' + summary.max + ' (' + summary.pct + '%)</div>' +
        '<div class="hero-exam">Clean = 1 pt • Helped/Retry = 0.5 pt • Revealed = 0 pt</div>' +
      '</div>';

    if (weak.length) {
      html += '<div class="card"><div class="card-title" style="margin-bottom:8px">🎯 Weak-Topic Rematches</div>';
      weak.forEach(function (tid) {
        var tObj = Core.TOPIC_MAP[tid];
        var opp = Fight.opponentForTopic(tid);
        html +=
          '<div class="list-item">' +
            '<div><strong>' + esc((tObj && tObj.name) || tid) + '</strong><div class="tiny">vs ' + esc(opp.name) + '</div></div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-rematch-topic="' + esc(tid) + '">Drill →</button>' +
          '</div>';
      });
      html += '</div>';
    } else {
      html += '<div class="banner-notice banner-gold"><span>🌟 Flawless Survey! Zero weak topics detected.</span></div>';
    }

    html +=
      '<div style="display:flex;flex-direction:column;gap:8px;margin-top:10px">' +
        '<button type="button" class="btn btn-gold btn-block" id="btn-retake-survey">👑 Run Another Survey</button>' +
        '<button type="button" class="btn btn-block" id="btn-survey-home">← Arena Home</button>' +
      '</div>';

    appEl.innerHTML = html;
    appEl.querySelectorAll('[data-rematch-topic]').forEach(function (b) {
      b.addEventListener('click', function () {
        var tid = b.getAttribute('data-rematch-topic');
        var opp = Fight.opponentForTopic(tid);
        startFight({ opponentId: opp.id, topic: tid });
      });
    });
    document.getElementById('btn-retake-survey').addEventListener('click', startSurvey);
    document.getElementById('btn-survey-home').addEventListener('click', renderHome);
  }

  /* =========================================================================
   * View 3: Textbook (191) & Exam Patterns Bank
   * ========================================================================= */
  function renderBank() {
    cleanupViewResources();
    view = 'bank';

    var sections = Textbook && Textbook.sections ? Textbook.sections() : [];
    var items = bankMode === 'textbook'
      ? (Textbook ? Textbook.all() : [])
      : (Patterns ? Patterns.byWeakness() : []);

    var filtered = items.filter(function (p) {
      if (bankMode === 'textbook' && bankSection !== 'all' && p.section !== bankSection) return false;
      if (bankTopic !== 'all' && p.topic !== bankTopic) return false;
      if (bankQuery) {
        var q = bankQuery.toLowerCase();
        var hay = ((p.title || '') + ' ' + (p.prompt || '') + ' ' + (p.section || '') + ' ' + (p.topic || '')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    var html =
      '<div class="topbar">' +
        '<button type="button" class="icon-btn" id="btn-bank-home">← Home</button>' +
        '<div class="topbar-title">📚 Problem Bank</div>' +
        '<span class="pill">' + filtered.length + ' shown</span>' +
      '</div>' +
      '<div class="step-actions" style="margin-top:0;margin-bottom:8px">' +
        '<button type="button" class="btn btn-sm ' + (bankMode === 'textbook' ? 'btn-primary' : '') + '" style="flex:1" data-bmode="textbook">📘 Stewart (' + (Textbook ? Textbook.count() : 191) + ')</button>' +
        '<button type="button" class="btn btn-sm ' + (bankMode === 'patterns' ? 'btn-primary' : '') + '" style="flex:1" data-bmode="patterns">🎯 Exam Patterns (' + (Patterns ? Patterns.count() : 25) + ')</button>' +
      '</div>' +
      '<input type="search" id="bank-search" placeholder="Filter by section, rule, keyword…" value="' + esc(bankQuery) + '" ' +
        'style="width:100%;min-height:40px;padding:8px 12px;border-radius:10px;background:var(--card);border:1px solid var(--border);margin-bottom:8px">';

    if (bankMode === 'textbook' && sections.length) {
      html += '<div class="filter-row">';
      html += '<button type="button" class="chip ' + (bankSection === 'all' ? 'is-active' : '') + '" data-bsec="all">All §§</button>';
      sections.forEach(function (sec) {
        html += '<button type="button" class="chip ' + (bankSection === sec ? 'is-active' : '') + '" data-bsec="' + esc(sec) + '">§' + esc(sec) + '</button>';
      });
      html += '</div>';
    }

    html += '<div class="filter-row">';
    html += '<button type="button" class="chip ' + (bankTopic === 'all' ? 'is-active' : '') + '" data-btop="all">All Topics</button>';
    Core.TOPICS.forEach(function (t) {
      html += '<button type="button" class="chip ' + (bankTopic === t.id ? 'is-active' : '') + '" data-btop="' + esc(t.id) + '">' + esc(t.name.split(' ')[0]) + '</button>';
    });
    html += '</div>';

    var shown = filtered.slice(0, 60);
    if (!shown.length) {
      html += '<div class="card"><div class="sub">No matching problems. Try clearing filters.</div></div>';
    } else {
      shown.forEach(function (p) {
        html +=
          '<div class="list-item">' +
            '<div style="min-width:0;flex:1">' +
              '<div style="font-weight:800;font-size:13.5px">' + esc(p.title || p.id) + ' <span class="pill" style="font-size:10.5px">§' + esc(p.section || '') + '</span></div>' +
              '<div class="tiny" style="margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(Fmt ? Fmt.renderPlain(p.prompt) : p.prompt) + '</div>' +
            '</div>' +
            '<button type="button" class="btn btn-primary btn-sm" data-launch-id="' + esc(p.id) + '">Solve →</button>' +
          '</div>';
      });
      if (filtered.length > shown.length) {
        html += '<div class="tiny" style="text-align:center;padding:6px">Showing first 60 of ' + filtered.length + '. Use section/topic chips to narrow down.</div>';
      }
    }

    appEl.innerHTML = html;

    document.getElementById('btn-bank-home').addEventListener('click', renderHome);
    appEl.querySelectorAll('[data-bmode]').forEach(function (b) {
      b.addEventListener('click', function () { bankMode = b.getAttribute('data-bmode'); bankSection = 'all'; renderBank(); });
    });
    appEl.querySelectorAll('[data-bsec]').forEach(function (b) {
      b.addEventListener('click', function () { bankSection = b.getAttribute('data-bsec'); renderBank(); });
    });
    appEl.querySelectorAll('[data-btop]').forEach(function (b) {
      b.addEventListener('click', function () { bankTopic = b.getAttribute('data-btop'); renderBank(); });
    });
    var searchEl = document.getElementById('bank-search');
    if (searchEl) {
      searchEl.addEventListener('input', function () { bankQuery = searchEl.value.trim(); renderBank(); });
    }
    appEl.querySelectorAll('[data-launch-id]').forEach(function (b) {
      b.addEventListener('click', function () {
        var pid = b.getAttribute('data-launch-id');
        var prob = bankMode === 'textbook' ? Textbook.get(pid) : Patterns.get(pid);
        if (prob) startFight({ problem: prob, returnTo: 'bank' });
      });
    });
  }

  /* =========================================================================
   * View 4: Mistake Notebook (Filter, Drill My Mistakes, Export Markdown)
   * ========================================================================= */
  function renderNotebook() {
    cleanupViewResources();
    view = 'notebook';
    var list = Notebook.listMistakes(state, {
      topic: nbTopic === 'all' ? undefined : nbTopic,
      resolved: nbShowResolved ? undefined : false
    });

    var html =
      '<div class="topbar">' +
        '<button type="button" class="icon-btn" id="btn-nb-home">← Home</button>' +
        '<div class="topbar-title">📓 Mistake Notebook</div>' +
        '<button type="button" class="icon-btn" id="btn-nb-export">⬇ .md</button>' +
      '</div>' +
      '<div class="step-actions" style="margin-top:0;margin-bottom:8px">' +
        '<button type="button" class="btn btn-primary" style="flex:1" id="btn-drill-mistakes" ' + (list.length ? '' : 'disabled') + '>🎯 Drill My Mistakes (' + list.length + ')</button>' +
        '<button type="button" class="btn btn-sm" id="btn-nb-toggle">' + (nbShowResolved ? 'Hide Resolved' : 'Show All') + '</button>' +
      '</div>' +
      '<div class="filter-row">' +
        '<button type="button" class="chip ' + (nbTopic === 'all' ? 'is-active' : '') + '" data-nbtop="all">All</button>';

    Core.TOPICS.forEach(function (t) {
      html += '<button type="button" class="chip ' + (nbTopic === t.id ? 'is-active' : '') + '" data-nbtop="' + esc(t.id) + '">' + esc(t.name.split(' ')[0]) + '</button>';
    });
    html += '</div>';

    if (!list.length) {
      html += '<div class="card"><div class="sub">No open mistakes logged yet. Any missed or revealed step automatically lands here with its trap &amp; solution.</div></div>';
    } else {
      list.forEach(function (entry) {
        var tObj = Core.TOPIC_MAP[entry.topic];
        html +=
          '<div class="card">' +
            '<div class="card-hd">' +
              '<span class="pill pill-violet">' + esc((tObj && tObj.name) || entry.topic) + '</span>' +
              '<div style="display:flex;gap:6px">' +
                '<button type="button" class="btn btn-primary btn-sm" data-drill-one="' + esc(entry.id) + '">Drill</button>' +
                '<button type="button" class="btn btn-sm" data-resolve-one="' + esc(entry.id) + '">' + (entry.resolved ? '✓ Resolved' : 'Mark Done') + '</button>' +
              '</div>' +
            '</div>' +
            '<div style="font-weight:700;font-size:13.5px;margin-bottom:4px">' + fmt(entry.stepPrompt || entry.prompt) + '</div>' +
            '<div class="tiny">Expected: <strong style="color:#6ee7b7">' + fmt(entry.expected) + '</strong>' + (entry.userAnswer ? (' • Yours: ' + esc(entry.userAnswer)) : '') + '</div>' +
            (entry.trap ? '<div class="trap-box" style="margin-top:6px;padding:7px 9px"><strong>Trap:</strong> ' + fmt(entry.trap) + '</div>' : '') +
            (entry.explain ? '<div class="tiny" style="margin-top:5px;color:#cbd5e1">' + fmt(entry.explain) + '</div>' : '') +
          '</div>';
      });
    }

    appEl.innerHTML = html;

    document.getElementById('btn-nb-home').addEventListener('click', renderHome);
    document.getElementById('btn-nb-toggle').addEventListener('click', function () { nbShowResolved = !nbShowResolved; renderNotebook(); });
    document.getElementById('btn-nb-export').addEventListener('click', function () {
      var md = Notebook.exportMarkdown(state);
      try {
        var blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'math138-mistake-notebook-' + Core.todayKey(getNow()) + '.md';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        toast('Exported Mistake Notebook (.md)', 'good');
      } catch (_) {
        toast('Could not download file in this browser.', 'warn');
      }
    });

    var drillBtn = document.getElementById('btn-drill-mistakes');
    if (drillBtn && list.length) {
      drillBtn.addEventListener('click', function () {
        var first = list[0];
        var prob = (Textbook && Textbook.get(first.problemId)) || (Patterns && Patterns.get(first.problemId)) || Engine.generate(first.topic, 2);
        startFight({ problem: prob, mistakeEntryId: first.id, returnTo: 'notebook' });
      });
    }

    appEl.querySelectorAll('[data-nbtop]').forEach(function (b) {
      b.addEventListener('click', function () { nbTopic = b.getAttribute('data-nbtop'); renderNotebook(); });
    });
    appEl.querySelectorAll('[data-drill-one]').forEach(function (b) {
      b.addEventListener('click', function () {
        var eid = b.getAttribute('data-drill-one');
        var entry = list.find(function (x) { return x.id === eid; });
        if (!entry) return;
        var prob = (Textbook && Textbook.get(entry.problemId)) || (Patterns && Patterns.get(entry.problemId)) || Engine.generate(entry.topic, 2);
        startFight({ problem: prob, mistakeEntryId: entry.id, returnTo: 'notebook' });
      });
    });
    appEl.querySelectorAll('[data-resolve-one]').forEach(function (b) {
      b.addEventListener('click', function () {
        Notebook.markResolved(state, b.getAttribute('data-resolve-one'));
        saveState();
        renderNotebook();
      });
    });
  }

  /* =========================================================================
   * View 5: Gear Locker (Live Cosmetic Fighter Preview, Moves, Milestones)
   * ========================================================================= */
  function renderLocker() {
    cleanupViewResources();
    view = 'locker';
    var unlockedGear = state.fight.unlockedGear || [];
    var unlockedMoves = state.fight.unlockedMoves || [];
    var equipped = state.fight.equipped || {};

    var html =
      '<div class="topbar">' +
        '<button type="button" class="icon-btn" id="btn-lk-home">← Home</button>' +
        '<div class="topbar-title">🥊 Gear Locker</div>' +
        '<span class="pill pill-gold">' + unlockedGear.length + ' / ' + Items.GEAR.length + '</span>' +
      '</div>' +
      '<div class="locker-stage">' +
        '<div class="locker-stage-hd">' +
          '<span class="locker-stage-lbl">Live Fighter Preview</span>' +
          renderModeToggleHtml() +
        '</div>' +
        '<div id="locker-preview"></div>' +
        '<div class="tiny" style="margin-top:4px">Tap unlocked gear below to equip live!</div>' +
      '</div>';

    // Milestones
    html += '<div class="card"><div class="card-title" style="margin-bottom:8px">🏅 Milestones</div>';
    Items.MILESTONES.forEach(function (m) {
      var done = m.check(state.fight);
      var g = Items.getGear(m.gearId);
      html +=
        '<div class="list-item" style="margin-bottom:6px">' +
          '<div><strong>' + esc(m.label) + '</strong><div class="tiny">Unlocks ' + esc((g && g.name) || m.gearId) + '</div></div>' +
          '<span class="pill ' + (done ? 'pill-good' : '') + '">' + (done ? 'UNLOCKED ✓' : 'In Progress') + '</span>' +
        '</div>';
    });
    html += '</div>';

    // Gear Grid
    html += '<div class="card"><div class="card-title" style="margin-bottom:8px">🧤 Cosmetics &amp; Gear</div><div class="gear-grid">';
    Items.GEAR.forEach(function (g) {
      var has = unlockedGear.indexOf(g.id) >= 0;
      var isEq = equipped[g.slot] === g.id;
      html +=
        '<button type="button" class="gear-card ' + (isEq ? 'is-equipped' : '') + ' ' + (!has ? 'is-locked' : '') + '" data-equip-id="' + esc(g.id) + '" ' + (!has ? 'disabled' : '') + '>' +
          '<div style="display:flex;align-items:center;justify-content:space-between">' +
            '<span class="swatch" style="background:' + esc(g.color) + '"></span>' +
            '<span class="pill" style="font-size:10px">' + esc(g.slot) + '</span>' +
          '</div>' +
          '<strong style="font-size:13px">' + esc(g.name) + '</strong>' +
          '<span class="tiny">' + (isEq ? '✓ Equipped' : has ? 'Tap to equip' : esc(g.source || 'Beat boss / loot drop')) + '</span>' +
        '</button>';
    });
    html += '</div></div>';

    // Signature Moves
    html += '<div class="card"><div class="card-title" style="margin-bottom:8px">💥 Signature Moves (' + unlockedMoves.length + '/' + Items.MOVES.length + ')</div>';
    Items.MOVES.forEach(function (mv) {
      var has = unlockedMoves.indexOf(mv.id) >= 0;
      html +=
        '<div class="list-item" style="margin-bottom:6px;opacity:' + (has ? '1' : '0.5') + '">' +
          '<div><strong>' + esc(mv.name) + '</strong><div class="tiny">' + esc(mv.desc) + '</div></div>' +
          '<span class="pill ' + (has ? 'pill-good' : '') + '">' + (has ? 'Unlocked' : 'Locked') + '</span>' +
        '</div>';
    });
    html += '</div>';

    appEl.innerHTML = html;
    bindModeToggles(appEl);

    previewCtrl = Arena.renderFighterPreview(document.getElementById('locker-preview'), {
      fighterId: 'player',
      equipped: Items.getEquipped(state),
      mode: getRenderMode(),
      lite: document.body.classList.contains('lite')
    });

    document.getElementById('btn-lk-home').addEventListener('click', renderHome);
    appEl.querySelectorAll('[data-equip-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var gid = btn.getAttribute('data-equip-id');
        var g = Items.getGear(gid);
        if (!g) return;
        if (state.fight.equipped[g.slot] === gid) {
          state.fight.equipped[g.slot] = null;
          toast('Unequipped ' + g.name, 'info');
        } else {
          Items.equip(state, gid);
          toast('Equipped ' + g.name + '!', 'good');
        }
        saveState();
        renderLocker();
      });
    });
  }

  /* =========================================================================
   * View 6: Dec 15 "Night Before" Checklist
   * ========================================================================= */
  function renderChecklist() {
    cleanupViewResources();
    view = 'checklist';
    var checkedCount = NIGHT_BEFORE_ITEMS.filter(function (it) { return !!(state.checklist && state.checklist[it.id]); }).length;

    var html =
      '<div class="topbar">' +
        '<button type="button" class="icon-btn" id="btn-ck-home">← Home</button>' +
        '<div class="topbar-title">🌙 Night-Before Checklist</div>' +
        '<span class="pill pill-good">' + checkedCount + '/' + NIGHT_BEFORE_ITEMS.length + '</span>' +
      '</div>' +
      '<div class="hero-countdown">' +
        '<div class="hero-brand">Dec 15 Game Plan</div>' +
        '<div class="hero-exam">Final Exam: Wed Dec 16, 2026 • 3:15–5:45 PM ET • KUPF 104</div>' +
      '</div>' +
      '<div class="card">';

    NIGHT_BEFORE_ITEMS.forEach(function (it) {
      var on = !!(state.checklist && state.checklist[it.id]);
      html +=
        '<label class="check-row">' +
          '<input type="checkbox" data-ck="' + esc(it.id) + '" ' + (on ? 'checked' : '') + '>' +
          '<span>' + esc(it.text) + '</span>' +
        '</label>';
    });
    html += '</div>' +
      '<div class="step-actions">' +
        '<button type="button" class="btn btn-gold" style="flex:1" id="btn-ck-survey">👑 Launch Final Survey</button>' +
        '<button type="button" class="btn" id="btn-ck-nb">📓 Review Traps</button>' +
      '</div>';

    appEl.innerHTML = html;
    document.getElementById('btn-ck-home').addEventListener('click', renderHome);
    document.getElementById('btn-ck-survey').addEventListener('click', startSurvey);
    document.getElementById('btn-ck-nb').addEventListener('click', renderNotebook);
    appEl.querySelectorAll('[data-ck]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        state.checklist[cb.getAttribute('data-ck')] = cb.checked;
        saveState();
        renderChecklist();
      });
    });
  }

  /* =========================================================================
   * View 7: Settings (Reduced Motion, Test Date Helper, Safe Reset)
   * ========================================================================= */
  function renderSettings() {
    cleanupViewResources();
    view = 'settings';
    var testNow = '';
    try { testNow = (root.localStorage && root.localStorage.getItem('m138game.testNow')) || ''; } catch (_) {}

    appEl.innerHTML =
      '<div class="topbar">' +
        '<button type="button" class="icon-btn" id="btn-st-home">← Home</button>' +
        '<div class="topbar-title">⚙️ Settings</div>' +
        '<span></span>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-title" style="margin-bottom:8px">Display &amp; Motion</div>' +
        '<div class="setting-row">' +
          '<div><strong>Fighter Graphics</strong><br><span class="tiny">3D Blender Studio Sprites or 2D Vector Canvas (auto-switches to 2D in Lite mode).</span></div>' +
          renderModeToggleHtml('mode-toggle-lg') +
        '</div>' +
        '<label class="check-row">' +
          '<input type="checkbox" id="st-lite" ' + (state.settings.lite ? 'checked' : '') + '>' +
          '<span><strong>Lite / Reduced Motion Mode</strong><br><span class="tiny">Disables heavy canvas sparks, hitstop, and blur effects for low battery or focus.</span></span>' +
        '</label>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-title" style="margin-bottom:6px">Calendar Preview (Test Helper)</div>' +
        '<div class="tiny" style="margin-bottom:8px">Preview Dec 12–16 50% Survey Split, Dec 15 Night-Before mode, or 1:30 AM Sleep Nudge.</div>' +
        '<div class="filter-row">' +
          '<button type="button" class="chip" data-set-date="">Real Clock</button>' +
          '<button type="button" class="chip" data-set-date="2026-12-12T15:00:00">Dec 12 Split</button>' +
          '<button type="button" class="chip" data-set-date="2026-12-15T19:00:00">Dec 15 Eve</button>' +
          '<button type="button" class="chip" data-set-date="2026-12-10T01:30:00">1:30 AM Nudge</button>' +
        '</div>' +
        '<div class="tiny">Current clock: <code>' + esc(testNow || 'Live System Clock') + '</code></div>' +
      '</div>' +
      '<div class="card">' +
        '<div class="card-title" style="margin-bottom:8px">Save Data (Offline Local Only)</div>' +
        '<div class="tiny" style="margin-bottom:10px">All progress stays in your browser (<code>m138game.v1</code>). Zero network calls, zero tracking.</div>' +
        '<button type="button" class="btn btn-danger btn-block" id="btn-reset-all">🗑 Reset All Progress</button>' +
      '</div>';

    document.getElementById('btn-st-home').addEventListener('click', renderHome);
    bindModeToggles(appEl);
    document.getElementById('st-lite').addEventListener('change', function (e) {
      state.settings.lite = e.target.checked;
      saveState();
      applyLiteClass();
      toast(state.settings.lite ? 'Lite mode enabled' : 'Full animations enabled', 'info');
    });
    appEl.querySelectorAll('[data-set-date]').forEach(function (b) {
      b.addEventListener('click', function () {
        var val = b.getAttribute('data-set-date');
        try {
          if (val) root.localStorage.setItem('m138game.testNow', val);
          else root.localStorage.removeItem('m138game.testNow');
        } catch (_) {}
        toast(val ? ('Clock set to ' + val) : 'Restored live clock', 'info');
        renderSettings();
        checkSleepNudge();
      });
    });
    document.getElementById('btn-reset-all').addEventListener('click', function () {
      showModal({
        title: 'Reset all MATH 138 progress?',
        body: 'This clears XP, streak, Fight Card, unlocked gear, and Mistake Notebook on this device.',
        actions: [
          {
            label: 'Yes, Reset Everything',
            cls: 'btn btn-danger btn-block',
            onClick: function () {
              Core.resetState();
              loadState();
              closeModal();
              toast('Progress reset.', 'warn');
              renderHome();
            }
          },
          { label: 'Cancel', cls: 'btn btn-block', onClick: closeModal }
        ]
      });
    });
  }

  /* =========================================================================
   * Global Keyboard Routing (Mac Desktop + Mobile External Keyboard)
   * ========================================================================= */
  function onKeyDown(e) {
    if (!e) return;
    // Do not intercept typing inside search inputs
    var tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (!modalRoot.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closeModal(); }
      return;
    }

    if (activeTab === 'feed') {
      if (feedCtrl && feedCtrl.handleKey) feedCtrl.handleKey(e);
      return;
    }

    if (view === 'fight') {
      if (session && session.stepDone && e.key === 'Enter') {
        e.preventDefault();
        advanceStepOrFinish();
        return;
      }
      if (widgetCtrl && widgetCtrl.handleKey && widgetCtrl.handleKey(e)) return;
      if (e.key === 'h' || e.key === 'H' || e.key === '?') {
        var hb = document.getElementById('btn-hint');
        if (hb && !session.stepDone) { e.preventDefault(); hb.click(); }
      }
    }
  }

  /* =========================================================================
   * Boot Sequence
   * ========================================================================= */
  function boot() {
    loadState();
    initBatteryWatcher();

    if (tabbarEl) {
      tabbarEl.querySelectorAll('.tab-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          setActiveTab(btn.getAttribute('data-tab'));
        });
      });
    }

    root.addEventListener('keydown', onKeyDown);
    root.addEventListener('storage', function (ev) {
      if (ev && ev.key === Core.STORAGE_KEY) {
        loadState();
        if (activeTab === 'fight' && view === 'home') renderHome();
        if (activeTab === 'feed' && feedCtrl && feedCtrl.refresh) feedCtrl.refresh();
      }
    });

    renderHome();
    if (root.location && root.location.hash === '#feed') {
      setActiveTab('feed');
    }
    checkSleepNudge();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  var appApi = {
    getState: function () { return state; },
    setActiveTab: setActiveTab,
    setRenderMode: setRenderMode,
    getRenderMode: getRenderMode,
    startFight: startFight,
    startSurvey: startSurvey,
    renderHome: renderHome
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = appApi;
  if (root) root.M138App = appApi;
})(typeof window !== 'undefined' ? window : globalThis);
