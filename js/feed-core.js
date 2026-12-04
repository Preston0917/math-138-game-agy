/* MATH 138 Feed — Pure Feed Engine (no DOM).
   Manages feed state (m138feed.v1), shared progress bridge into M138Core/M138Fight (m138game.v1),
   Weak Spot topic weighting, World variation, Free Skip & Swipe-back, Easy Mode auto-triggers + manual toggle,
   Low-battery Lite mode, Session Score, and "Why this clip?" explanation.
   Classic IIFE attaching window.M138FeedCore (+ CommonJS export). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.M138FeedCore = factory(root);
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';

  var KEY_FEED = 'm138feed.v1';
  var KEY_GAME = 'm138game.v1';

  // Exact 17 MATH 138 prior weights from CONTRACT.md
  var PRIOR = {
    chain: 1.00,
    relrates: 0.95,
    shapes: 0.92,
    maxmin: 0.90,
    antider: 0.90,
    optim: 0.88,
    lhop: 0.85,
    defint: 0.85,
    lim: 0.82,
    riemann: 0.80,
    liminf: 0.78,
    prodquot: 0.75,
    posvel: 0.72,
    implicit: 0.70,
    trig: 0.68,
    logder: 0.68,
    power: 0.60
  };

  var WEIGHTS = { base: 0.25, miss: 4, due: 0.5 };
  var EASY = {
    lateFrom: 23,
    lateTo: 5,
    missStreak: 3,
    recover: 2,
    slowAfterMin: 45,
    slowFactor: 1.6,
    lyingHoldMs: 4000
  };
  var REVIEW_GAP = 4;
  var IDLE_NEW_SESSION_MS = 30 * 60000;
  var LOW_BATTERY = 0.2;

  // ---------------- feed save ----------------
  function defaultFeed() {
    return {
      v: 1,
      topics: {},
      seen: {},
      motion: { asked: false, allowed: false },
      totals: { solvedSteps: 0, clips: 0, skips: 0, bestSession: 0 },
      session: null
    };
  }

  function migrateFeed(x) {
    var d = defaultFeed();
    if (!x || typeof x !== 'object' || x.v !== 1) return d;
    Object.keys(d).forEach(function (k) {
      if (x[k] === undefined) x[k] = d[k];
    });
    if (!x.totals || typeof x.totals !== 'object') x.totals = d.totals;
    Object.keys(d.totals).forEach(function (k) {
      if (x.totals[k] === undefined) x.totals[k] = 0;
    });
    if (!x.motion || typeof x.motion !== 'object') x.motion = d.motion;
    return x;
  }

  function topicStat(fs, t) {
    if (!fs.topics[t]) fs.topics[t] = { steps: 0, misses: 0, skips: 0, done: 0 };
    return fs.topics[t];
  }

  // ---------------- Weak Spot weighting ----------------
  function isTopicDue(S, t, today, C) {
    if (C && typeof C.isDue === 'function') {
      try { return !!C.isDue(S, t, today); } catch (e) { /* fall through */ }
    }
    var g = S && S.topics && S.topics[t];
    return !!(g && g.seen > 0 && g.due && today && g.due <= today);
  }

  function topicWeights(fs, S, topics, opts) {
    opts = opts || {};
    var today = opts.today;
    var C = opts.C || (root && root.M138Core);
    return topics.map(function (t) {
      var f = (fs && fs.topics && fs.topics[t]) || { steps: 0, misses: 0 };
      var g = (S && S.topics && S.topics[t]) || null;
      var gSeen = g ? (g.seen || 0) : 0;
      var gCorrect = g ? (g.correct || 0) : 0;
      var attempts = f.steps + gSeen;
      var misses = f.misses + Math.max(0, gSeen - gCorrect);
      var missRate = (misses + 1) / (attempts + 2); // Laplace smoothing
      var due = isTopicDue(S, t, today, C);
      var prior = PRIOR[t] !== undefined ? PRIOR[t] : 0.6;
      var raw = WEIGHTS.base + prior + WEIGHTS.miss * missRate * missRate + (due ? WEIGHTS.due : 0);
      return {
        topic: t,
        prior: prior,
        attempts: attempts,
        misses: misses,
        missRate: missRate,
        due: due,
        raw: raw,
        weight: opts.easy ? Math.sqrt(raw) : raw
      };
    });
  }

  function weightedPick(items, rng) {
    var rfn = rng || Math.random;
    var tot = items.reduce(function (a, x) { return a + x.weight; }, 0);
    var r = rfn() * tot;
    for (var i = 0; i < items.length; i++) {
      r -= items[i].weight;
      if (r < 0) return items[i];
    }
    return items[items.length - 1];
  }

  // ---------------- Easy Mode & Battery Lite signals ----------------
  function isLate(hour) {
    return hour >= EASY.lateFrom || hour < EASY.lateTo;
  }

  function lyingPose(beta, gamma) {
    if (typeof beta !== 'number' || typeof gamma !== 'number') return false;
    return Math.abs(beta) < 20 || (Math.abs(gamma) > 55 && Math.abs(beta) < 50);
  }

  function newSignals() {
    return {
      missStreak: 0,
      correctStreak: 0,
      rescue: false,
      manualEasy: false,
      speeds: [],
      lying: false,
      lyingSince: null,
      battery: null,
      motion: 'unknown'
    };
  }

  function noteOrientation(sig, beta, gamma, now) {
    var pose = lyingPose(beta, gamma);
    if (!pose) {
      sig.lyingSince = null;
      sig.lying = false;
      return false;
    }
    if (sig.lyingSince === null) sig.lyingSince = now;
    sig.lying = (now - sig.lyingSince) >= EASY.lyingHoldMs;
    return sig.lying;
  }

  function median(arr) {
    if (!arr || !arr.length) return 0;
    var s = arr.slice().sort(function (a, b) { return a - b; });
    var m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }

  function sessionMinutes(sess, now) {
    return (now - sess.start) / 60000;
  }

  function slowing(sig, sessMin) {
    if (sessMin < EASY.slowAfterMin || !sig.speeds || sig.speeds.length < 15) return false;
    var baseline = median(sig.speeds.slice(0, 10));
    if (baseline <= 0) return false;
    return median(sig.speeds.slice(-5)) > EASY.slowFactor * baseline;
  }

  function easyMode(sess, now, hour) {
    var sig = sess.sig || newSignals();
    var reasons = [];
    if (sig.manualEasy) reasons.push('manual toggle');
    if (isLate(hour)) reasons.push('late night (23:00–05:00)');
    if (sig.lying) reasons.push('lying down');
    if (sig.rescue) reasons.push('3+ misses in a row');
    if (slowing(sig, sessionMinutes(sess, now))) reasons.push('answers slowing after 45 min');
    return { on: reasons.length > 0, reasons: reasons, manual: !!sig.manualEasy };
  }

  function toggleManualEasy(sess, forceVal) {
    sess.sig = Object.assign(newSignals(), sess.sig || {});
    sess.sig.manualEasy = typeof forceVal === 'boolean' ? forceVal : !sess.sig.manualEasy;
    return sess.sig.manualEasy;
  }

  function lite(sig) {
    return !!(sig && sig.battery && typeof sig.battery.level === 'number' && sig.battery.level <= LOW_BATTERY && !sig.battery.charging);
  }

  // ---------------- Session + Feed Navigation ----------------
  function newSession(now) {
    return {
      start: now,
      last: now,
      history: [],
      reasons: {},
      idx: -1,
      progress: {},
      skipped: [],
      solvedSteps: 0,
      combo: 0,
      bestCombo: 0,
      clipsDone: 0,
      sig: newSignals()
    };
  }

  function resumeOrNew(fs, now) {
    var s = fs.session;
    if (s && Array.isArray(s.history) && (now - (s.last || 0)) < IDLE_NEW_SESSION_MS) {
      s.sig = Object.assign(newSignals(), s.sig || {});
      s.sig.lying = false;
      s.sig.lyingSince = null;
      if (!s.reasons) s.reasons = {};
      return s;
    }
    if (s && s.solvedSteps > (fs.totals.bestSession || 0)) {
      fs.totals.bestSession = s.solvedSteps;
    }
    return (fs.session = newSession(now));
  }

  function progressOf(sess, clip) {
    var p = sess.progress[clip.id];
    if (!p) {
      p = sess.progress[clip.id] = {
        si: 0,
        ss: clip.problem.steps.map(function () {
          return { wrong: 0, hints: 0, revealed: false, done: false, input: null };
        }),
        done: false,
        startedAt: null,
        shownAt: null,
        xp: 0
      };
    }
    return p;
  }

  function currentId(sess) {
    return sess.idx >= 0 && sess.idx < sess.history.length ? sess.history[sess.idx] : null;
  }

  var idxCache = { clips: null, map: null };
  function indexClips(clips) {
    if (idxCache.clips !== clips) {
      var m = {};
      (clips || []).forEach(function (c) { m[c.id] = c; });
      idxCache = { clips: clips, map: m };
    }
    return idxCache.map;
  }

  function candidatePool(clips, sess, easy) {
    var played = {};
    sess.history.forEach(function (id) { played[id] = 1; });
    var pool = clips.filter(function (c) { return c.verified && !played[c.id]; });
    if (!pool.length) {
      var recent = {};
      sess.history.slice(-6).forEach(function (id) { recent[id] = 1; });
      pool = clips.filter(function (c) { return c.verified && !recent[c.id]; });
    }
    if (!pool.length) pool = clips.filter(function (c) { return c.verified; });

    if (easy) {
      var e1 = pool.filter(function (c) { return c.short && c.level === 1; });
      if (e1.length >= 3) return e1;
      var e2 = pool.filter(function (c) { return c.short; });
      if (e2.length >= 3) return e2;
      var byLen = pool.slice().sort(function (a, b) {
        return a.problem.steps.length - b.problem.steps.length || a.level - b.level;
      });
      return byLen.slice(0, Math.max(3, Math.ceil(byLen.length / 3)));
    }
    return pool;
  }

  function pickNext(clips, sess, fs, S, ctx) {
    ctx = ctx || {};
    var rng = ctx.rng || Math.random;
    var byId = indexClips(clips);
    var cur = byId[currentId(sess)];

    // 1) Free Skip review return after REVIEW_GAP clips (still avoids same world if possible)
    for (var i = 0; i < sess.skipped.length; i++) {
      var sk = sess.skipped[i];
      var c0 = byId[sk.id];
      var p0 = sess.progress[sk.id];
      if (c0 && !(p0 && p0.done) && (sess.history.length - sk.at) >= REVIEW_GAP && (!ctx.easy || c0.short)) {
        if (!cur || c0.world !== cur.world) {
          sess.skipped.splice(i, 1);
          return { id: sk.id, reason: 'review', topic: c0.topic, weights: null };
        }
      }
    }

    // 2) First clip of a session is always a solvable short Level-1 warmup
    var warm = sess.history.length === 0;
    var pool = candidatePool(clips, sess, ctx.easy || warm);

    // 3) World MUST change on every swipe
    if (cur) {
      var otherWorld = pool.filter(function (c) { return c.world !== cur.world; });
      if (otherWorld.length) pool = otherWorld;
    }

    var topics = [];
    pool.forEach(function (c) { if (topics.indexOf(c.topic) < 0) topics.push(c.topic); });
    var ws = topicWeights(fs, S, topics, { easy: ctx.easy, today: ctx.today, C: ctx.C });
    var picked = weightedPick(ws, rng);
    var t = picked.topic;

    var targetLvl = (ctx.easy || warm)
      ? 1
      : Math.max(1, Math.min(3, (S && S.topics && S.topics[t] && S.topics[t].lvl) || 2));

    var inTopic = pool.filter(function (c) { return c.topic === t; });
    var best = inTopic[0], bestScore = Infinity;
    inTopic.forEach(function (c) {
      var seenCount = (fs.seen[c.id] && fs.seen[c.id].n) || 0;
      var sc = Math.abs((c.level || 1) - targetLvl) * 2 + seenCount * 1.5 + rng() * 0.5;
      if (sc < bestScore) { bestScore = sc; best = c; }
    });

    return {
      id: best.id,
      reason: warm ? 'warmup' : ctx.easy ? 'easy' : 'weak',
      topic: t,
      weights: ws
    };
  }

  // Swipe forward. NEVER locked behind a right answer: unfinished clip becomes a free Skip.
  function next(clips, sess, fs, S, ctx) {
    ctx = ctx || {};
    var byId = indexClips(clips);
    var curId = currentId(sess);
    if (curId) {
      var p = sess.progress[curId];
      if (!p || !p.done) {
        if (!sess.skipped.some(function (s) { return s.id === curId; })) {
          sess.skipped.push({ id: curId, at: sess.history.length });
          fs.totals.skips++;
          if (byId[curId]) topicStat(fs, byId[curId].topic).skips++;
        }
      }
    }

    var info;
    if (sess.idx < sess.history.length - 1) {
      sess.idx++;
      var nextId = sess.history[sess.idx];
      info = { id: nextId, reason: (sess.reasons && sess.reasons[nextId]) || 'forward' };
    } else {
      info = pickNext(clips, sess, fs, S, ctx);
      sess.history.push(info.id);
      sess.idx = sess.history.length - 1;
      if (!sess.reasons) sess.reasons = {};
      sess.reasons[info.id] = info.reason;
    }

    var sn = fs.seen[info.id] || (fs.seen[info.id] = { n: 0, last: 0, solved: 0 });
    sn.n++;
    sn.last = ctx.now || Date.now();
    sess.last = ctx.now || sess.last;
    return info;
  }

  // Swipe back: always allowed, restores exact clip and step progress.
  function back(sess) {
    if (sess.idx > 0) sess.idx--;
    return currentId(sess);
  }

  // Peek what comes next so the cliffhanger can tease the real next clip.
  function peekNext(clips, sess, fs, S, ctx) {
    if (sess.idx < sess.history.length - 1) return sess.history[sess.idx + 1];
    var info = pickNext(clips, sess, fs, S, ctx);
    sess.history.push(info.id);
    if (!sess.reasons) sess.reasons = {};
    sess.reasons[info.id] = info.reason;
    return info.id;
  }

  // ---------------- "Why this clip?" explanation string ----------------
  function explainClip(clip, sess, fs, S, ctx) {
    if (!clip) return '';
    ctx = ctx || {};
    var reason = (sess && sess.reasons && sess.reasons[clip.id]) || 'weak';
    var ws = topicWeights(fs, S, [clip.topic], { easy: ctx.easy, today: ctx.today, C: ctx.C })[0];
    var pctMiss = Math.round(ws.missRate * 100);
    var parts = [];
    if (reason === 'warmup') {
      parts.push('Session warmup: short Level-1 clip for a fast first win.');
    } else if (reason === 'review') {
      parts.push('Free-skip return: you skipped this clip ' + REVIEW_GAP + '+ clips ago, so it circled back.');
    } else if (reason === 'easy' || ctx.easy) {
      parts.push('Easy Mode active (' + ((ctx.reasons && ctx.reasons.join(', ')) || 'shorter clips') + '): flattened topic weights & short Level-1 clips.');
    } else {
      parts.push('Weak-Spot pick: "' + clip.topic + '" has weight ' + ws.weight.toFixed(2) + ' (prior ' + ws.prior.toFixed(2) + ', smoothed miss rate ' + pctMiss + '%' + (ws.due ? ', +0.50 due for review' : '') + ').');
    }
    parts.push('World "' + (clip.worldName || clip.world) + '" was rotated so no two consecutive clips share a World.');
    return parts.join(' ');
  }

  // ---------------- Answer checking & step progression ----------------
  function defaultCheckAnswer(step, userInput) {
    if (step.kind === 'mc') {
      var idx = typeof userInput === 'number' ? userInput : parseInt(String(userInput), 10);
      return { ok: idx === step.answer };
    }
    if (step.kind === 'num' || step.kind === 'dec') {
      var CL = root && root.M138ClipLib;
      var parse = CL && CL.parseMathValue ? CL.parseMathValue : function (v) { return Number(v); };
      var u = parse(userInput);
      var a = parse(step.answer);
      if (!isFinite(u) || !isFinite(a)) return { ok: false };
      var tol = step.tol !== undefined ? step.tol : (step.kind === 'dec' ? 0.02 : 1e-4);
      return { ok: Math.abs(u - a) <= tol };
    }
    return { ok: false };
  }

  function checkStepInput(step, userInput, deps) {
    var C = (deps && deps.C) || (root && root.M138Core);
    if (C && typeof C.checkAnswer === 'function') {
      return C.checkAnswer(step, userInput);
    }
    return defaultCheckAnswer(step, userInput);
  }

  function answer(sess, fs, clip, input, deps, now) {
    var p = progressOf(sess, clip);
    if (p.done) return { already: true };
    var step = clip.problem.steps[p.si];
    var ss = p.ss[p.si];
    var sig = sess.sig;
    var res = checkStepInput(step, input, deps);
    var ok = !!(res && res.ok);
    ss.input = input;
    sess.last = now;

    if (!ok) {
      ss.wrong++;
      sig.missStreak++;
      sig.correctStreak = 0;
      sess.combo = 0;
      if (sig.missStreak >= EASY.missStreak) sig.rescue = true;
      return {
        correct: false,
        trap: step.trap || '',
        missBeat: clip.beats.missBeat || clip.beats.miss,
        missStreak: sig.missStreak,
        rescueTriggered: sig.missStreak === EASY.missStreak
      };
    }

    var ms = p.shownAt ? (now - p.shownAt) : 0;
    if (ms > 0 && ms < 15 * 60000) sig.speeds.push(ms);
    sig.missStreak = 0;
    sig.correctStreak++;
    if (sig.rescue && sig.correctStreak >= EASY.recover) sig.rescue = false;
    return finishStep(sess, fs, clip, p, false, now);
  }

  function reveal(sess, fs, clip, now) {
    var p = progressOf(sess, clip);
    if (p.done) return { already: true };
    sess.sig.correctStreak = 0;
    sess.combo = 0;
    return finishStep(sess, fs, clip, p, true, now);
  }

  function hint(sess, clip) {
    var p = progressOf(sess, clip);
    if (p.done) return null;
    var step = clip.problem.steps[p.si];
    var ss = p.ss[p.si];
    var hints = Array.isArray(step.hints) ? step.hints : (step.hint ? [step.hint] : []);
    if (ss.hints >= hints.length) return null;
    return hints[ss.hints++];
  }

  function finishStep(sess, fs, clip, p, revealed, now) {
    var ss = p.ss[p.si];
    var ts = topicStat(fs, clip.topic);
    var clean = !revealed && !ss.wrong && !ss.hints;
    ss.done = true;
    ss.revealed = revealed;
    ts.steps++;
    if (revealed || ss.wrong) ts.misses++;
    if (!revealed) {
      sess.solvedSteps++;
      fs.totals.solvedSteps++;
      if (sess.solvedSteps > fs.totals.bestSession) fs.totals.bestSession = sess.solvedSteps;
    }
    if (clean) {
      sess.combo++;
      sess.bestCombo = Math.max(sess.bestCombo, sess.combo);
    } else {
      sess.combo = 0;
    }

    var stepIndex = p.si;
    var payoff = clip.beats.payoffs[stepIndex];
    p.si++;
    p.shownAt = now;
    var finished = p.si >= clip.problem.steps.length;
    if (finished) {
      p.done = true;
      sess.clipsDone++;
      fs.totals.clips++;
      ts.done++;
      var sn = fs.seen[clip.id];
      if (sn) sn.solved++;
    }

    return {
      correct: !revealed,
      revealed: revealed,
      clean: clean,
      hintsUsed: ss.hints,
      wrongCount: ss.wrong,
      step: stepIndex,
      payoff: revealed ? null : payoff,
      finished: finished,
      finale: finished ? clip.beats.finale : null,
      cliffhanger: finished ? clip.beats.cliffhanger : null
    };
  }

  // ---------------- Shared save bridge (m138game.v1 via CONTRACT.md) ----------------
  function readJSON(storage, key) {
    try {
      var raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function loadFeed(storage) {
    return migrateFeed(readJSON(storage, KEY_FEED));
  }

  function saveFeed(storage, fs) {
    try {
      storage.setItem(KEY_FEED, JSON.stringify(fs));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadShared(storage, C, FG) {
    if (C && typeof C.load === 'function') {
      var S = C.load();
      if (FG && typeof FG.ensureFightState === 'function') FG.ensureFightState(S);
      return S;
    }
    var raw = readJSON(storage, KEY_GAME);
    if (raw) return raw;
    return { v: 1, xp: 0, topics: {}, totals: { steps: 0 }, streak: { count: 0, best: 0, last: null } };
  }

  function saveShared(storage, S, C) {
    if (C && typeof C.save === 'function') {
      C.save(S);
      return true;
    }
    try {
      storage.setItem(KEY_GAME, JSON.stringify(S));
      return true;
    } catch (e) {
      return false;
    }
  }

  function syncStepToShared(S, clip, stepResult, C, now) {
    if (!S || !C || typeof C.recordStep !== 'function') return null;
    return C.recordStep(S, {
      topic: clip.topic,
      correct: !!stepResult.correct,
      clean: !!stepResult.clean,
      hintsUsed: stepResult.hintsUsed || 0,
      revealed: !!stepResult.revealed,
      source: 'feed',
      isSurvey: false,
      now: now
    });
  }

  function syncClipDoneToShared(S, clip, p, C, now) {
    if (!S || !C || typeof C.recordProblemResult !== 'function') return null;
    var wrongCount = 0, revealedCount = 0, hintsCount = 0;
    p.ss.forEach(function (s) {
      wrongCount += s.wrong;
      hintsCount += s.hints;
      if (s.revealed) revealedCount++;
    });
    return C.recordProblemResult(S, {
      topic: clip.topic,
      clean: wrongCount === 0 && revealedCount === 0 && hintsCount === 0,
      wrongCount: wrongCount,
      revealed: revealedCount >= 2,
      now: now
    });
  }

  return {
    KEY_FEED: KEY_FEED,
    KEY_GAME: KEY_GAME,
    PRIOR: PRIOR,
    WEIGHTS: WEIGHTS,
    EASY: EASY,
    REVIEW_GAP: REVIEW_GAP,
    IDLE_NEW_SESSION_MS: IDLE_NEW_SESSION_MS,
    LOW_BATTERY: LOW_BATTERY,
    defaultFeed: defaultFeed,
    migrateFeed: migrateFeed,
    topicWeights: topicWeights,
    weightedPick: weightedPick,
    isLate: isLate,
    lyingPose: lyingPose,
    newSignals: newSignals,
    noteOrientation: noteOrientation,
    median: median,
    sessionMinutes: sessionMinutes,
    slowing: slowing,
    easyMode: easyMode,
    toggleManualEasy: toggleManualEasy,
    lite: lite,
    newSession: newSession,
    resumeOrNew: resumeOrNew,
    progressOf: progressOf,
    currentId: currentId,
    candidatePool: candidatePool,
    pickNext: pickNext,
    next: next,
    back: back,
    peekNext: peekNext,
    explainClip: explainClip,
    answer: answer,
    reveal: reveal,
    hint: hint,
    loadFeed: loadFeed,
    saveFeed: saveFeed,
    loadShared: loadShared,
    saveShared: saveShared,
    syncStepToShared: syncStepToShared,
    syncClipDoneToShared: syncClipDoneToShared
  };
});
