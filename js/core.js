/* MATH 138 Core Game Logic, Persistence, Streak, Leitner Spaced Review & Safe Math Parser.
   Browser global: window.M138Core | Node: module.exports */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.M138Core = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  var STORAGE_KEY = 'm138game.v1';
  var DAILY_GOAL = 150;
  var STREAK_MOVES = 6;
  var MEND_MOVES = 12;
  var HINT_COST = 2;
  var LEITNER_DAYS = [1, 2, 4, 7];
  var FINAL_DATE = '2026-12-16';
  var SURVEY_SPLIT_START = '2026-12-12';
  var NIGHT_BEFORE_DATE = '2026-12-15';

  var TOPICS = [
    { id: 'chain',    name: 'Chain Rule',                           section: '3.4',     opponentId: 'chain',     weight: 1.00 },
    { id: 'relrates', name: 'Related Rates',                        section: '4.1',     opponentId: 'relrates',  weight: 0.95 },
    { id: 'shapes',   name: 'Sign Charts & Curve Shapes',           section: '4.3',     opponentId: 'signchart', weight: 0.92 },
    { id: 'maxmin',   name: 'Extrema & Critical Points',            section: '4.2',     opponentId: 'signchart', weight: 0.90 },
    { id: 'optim',    name: 'Optimization',                         section: '4.6',     opponentId: 'optim',     weight: 0.88 },
    { id: 'lhop',     name: "L'H\u00F4pital's Rule",                section: '4.5',     opponentId: 'lhop',      weight: 0.85 },
    { id: 'lim',      name: 'Limits & Limit Laws',                  section: '2.2\u20132.3', opponentId: 'limits', weight: 0.82 },
    { id: 'liminf',   name: 'Limits at Infinity & Asymptotes',      section: '2.5',     opponentId: 'limits',    weight: 0.78 },
    { id: 'prodquot', name: 'Product & Quotient Rules',             section: '3.2',     opponentId: 'chain',     weight: 0.75 },
    { id: 'posvel',   name: 'Position, Velocity & Rates',           section: '3.8',     opponentId: 'relrates',  weight: 0.72 },
    { id: 'implicit', name: 'Implicit Differentiation',             section: '3.5',     opponentId: 'chain',     weight: 0.70 },
    { id: 'trig',     name: 'Trig Derivatives',                     section: '3.3',     opponentId: 'chain',     weight: 0.68 },
    { id: 'logder',   name: 'Log & Exp Derivatives',                section: '3.7',     opponentId: 'chain',     weight: 0.68 },
    { id: 'antider',  name: 'Antiderivatives & IVP',                section: '4.8',     opponentId: 'integrals', weight: 0.90 },
    { id: 'riemann',  name: 'Areas & Riemann Sums',                 section: '5.1',     opponentId: 'integrals', weight: 0.80 },
    { id: 'defint',   name: 'Definite Integrals & FTC',             section: '5.2\u20135.4', opponentId: 'integrals', weight: 0.85 },
    { id: 'power',    name: 'Derivatives, Tangents & Parent Curves', section: '2.6\u20133.1', opponentId: 'chain', weight: 0.60 }
  ];

  var TOPIC_MAP = {};
  TOPICS.forEach(function (t) { TOPIC_MAP[t.id] = t; });

  var memoryStore = null;

  function defaultState() {
    return {
      v: 1,
      xp: 0,
      combo: 0,
      bestCombo: 0,
      totalSteps: 0,
      totalCorrect: 0,
      totalHints: 0,
      day: {
        date: null,
        steps: 0,
        surveySteps: 0,
        goalCelebrated: false
      },
      streak: {
        count: 0,
        best: 0,
        lastDate: null,
        restUsedWeek: null,
        freezes: 0,
        comebackDate: null,
        mendActiveDate: null
      },
      nudgeNight: null,
      topics: {},
      fight: {
        wins: {},
        totalWins: 0,
        cardsCompleted: 0,
        style: 0,
        hits: 0,
        counters: 0,
        bestCombo: 0,
        unlockedMoves: ['jab_cross'],
        unlockedGear: [],
        equipped: { gloves: null, headband: null, trunks: null, belt: null, aura: null },
        equippedMove: 'jab_cross',
        fightCard: null,
        lootDrops: 0,
        lastLoot: null,
        bestSurvey: null,
        surveyHistory: []
      },
      notebook: [],
      settings: {
        sound: false,
        lite: false
      }
    };
  }

  function deepMerge(target, src) {
    if (!src || typeof src !== 'object') return target;
    Object.keys(src).forEach(function (k) {
      var val = src[k];
      if (val && typeof val === 'object' && !Array.isArray(val) &&
          target[k] && typeof target[k] === 'object' && !Array.isArray(target[k])) {
        deepMerge(target[k], val);
      } else if (val !== undefined) {
        target[k] = val;
      }
    });
    return target;
  }

  function hasLocalStorage() {
    try {
      if (typeof localStorage === 'undefined' || !localStorage) return false;
      var probe = '__m138_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return true;
    } catch (_) {
      return false;
    }
  }

  function load() {
    var base = defaultState();
    var raw = null;
    if (hasLocalStorage()) {
      try { raw = localStorage.getItem(STORAGE_KEY); } catch (_) { raw = null; }
    } else if (memoryStore) {
      raw = memoryStore;
    }
    if (!raw) return base;
    try {
      var parsed = JSON.parse(raw);
      return deepMerge(base, parsed);
    } catch (_) {
      return base;
    }
  }

  function save(state) {
    var json;
    try { json = JSON.stringify(state); } catch (_) { return false; }
    memoryStore = json;
    if (hasLocalStorage()) {
      try { localStorage.setItem(STORAGE_KEY, json); return true; } catch (_) { return false; }
    }
    return true;
  }

  function resetState() {
    var fresh = defaultState();
    save(fresh);
    return fresh;
  }

  // ---- Calendar & Date Helpers ----
  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function todayKey(date) {
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(date)) {
      return date.slice(0, 10);
    }
    var d = date instanceof Date ? date : (date !== undefined && date !== null ? new Date(date) : new Date());
    if (isNaN(d.getTime())) d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function dayNum(dateStr) {
    var k = todayKey(dateStr);
    var p = k.split('-').map(Number);
    return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000);
  }

  function daysBetween(d1, d2) {
    return dayNum(d2) - dayNum(d1);
  }

  function addDays(dateStr, n) {
    var d = new Date((dayNum(dateStr) + n) * 86400000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }

  function weekKey(dateStr) {
    var n = dayNum(dateStr);
    var dow = ((n + 3) % 7 + 7) % 7; // Monday = 0
    return String(n - dow);
  }

  function daysUntilFinal(date) {
    return daysBetween(todayKey(date), FINAL_DATE);
  }

  function isSurveySplitDay(date) {
    var k = todayKey(date);
    return k >= SURVEY_SPLIT_START && k <= FINAL_DATE;
  }

  function isNightBefore(date) {
    return todayKey(date) === NIGHT_BEFORE_DATE;
  }

  // ---- 1 AM – 4:59 AM Sleep Nudge (once per night, never a hard stop) ----
  function shouldShowSleepNudge(state, date) {
    if (!state) return false;
    var d = date instanceof Date ? date : (date !== undefined && date !== null ? new Date(date) : new Date());
    if (isNaN(d.getTime())) return false;
    var hour = d.getHours();
    if (hour < 1 || hour >= 5) return false;
    return state.nudgeNight !== todayKey(d);
  }

  function dismissSleepNudge(state, date) {
    if (!state) return;
    state.nudgeNight = todayKey(date);
  }

  // ---- Topic State & Leitner Spaced Review (1/2/4/7 days) ----
  function ensureTopic(state, topicId) {
    if (!state.topics || typeof state.topics !== 'object') state.topics = {};
    if (!state.topics[topicId]) {
      state.topics[topicId] = {
        seen: 0,
        correct: 0,
        cleanStreak: 0,
        wrongStreak: 0,
        level: 1,
        box: 0,
        dueDate: null,
        lastDate: null
      };
    }
    return state.topics[topicId];
  }

  function recordProblemResult(state, opts) {
    opts = opts || {};
    var topicId = opts.topic;
    if (!topicId) return null;
    var ts = ensureTopic(state, topicId);
    var today = todayKey(opts.now);
    var wrongCount = opts.wrongCount || 0;
    var revealed = !!opts.revealed;
    var clean = !!opts.clean && !revealed && wrongCount === 0;

    ts.seen++;
    if (!revealed) ts.correct++;

    if (clean) {
      ts.cleanStreak++;
      ts.wrongStreak = 0;
      ts.box = Math.min(LEITNER_DAYS.length - 1, (ts.box || 0) + 1);
      if (ts.cleanStreak >= 2 && ts.level < 3) {
        ts.level++;
        ts.cleanStreak = 0;
      }
    } else if (revealed || wrongCount >= 2) {
      ts.cleanStreak = 0;
      ts.wrongStreak++;
      ts.box = 0;
      if (ts.wrongStreak >= 2 && ts.level > 1) {
        ts.level--;
        ts.wrongStreak = 0;
      }
    } else {
      ts.cleanStreak = 0;
    }

    ts.lastDate = today;
    ts.dueDate = addDays(today, LEITNER_DAYS[ts.box || 0]);
    return ts;
  }

  function isDue(state, topicId, date) {
    var ts = state && state.topics && state.topics[topicId];
    if (!ts || !ts.seen || !ts.dueDate) return false;
    return ts.dueDate <= todayKey(date);
  }

  function dueTopics(state, date) {
    var today = todayKey(date);
    return TOPICS
      .filter(function (t) { return isDue(state, t.id, today); })
      .map(function (t) {
        return {
          id: t.id,
          overdue: daysBetween(state.topics[t.id].dueDate, today),
          weight: t.weight
        };
      })
      .sort(function (a, b) {
        if (b.overdue !== a.overdue) return b.overdue - a.overdue;
        return b.weight - a.weight;
      })
      .map(function (x) { return x.id; });
  }

  function weaknessRank(state) {
    var topics = (state && state.topics) || {};
    return TOPICS.slice().sort(function (a, b) {
      var ta = topics[a.id];
      var tb = topics[b.id];
      var accA = ta ? (ta.correct + 1) / (ta.seen + 2) : 0.5;
      var accB = tb ? (tb.correct + 1) / (tb.seen + 2) : 0.5;
      var scoreA = a.weight * (1.2 - accA);
      var scoreB = b.weight * (1.2 - accB);
      if (Math.abs(scoreB - scoreA) > 1e-9) return scoreB - scoreA;
      return b.weight - a.weight;
    }).map(function (t) { return t.id; });
  }

  // ---- Daily Goal & Dec 12–16 50% Survey Split ----
  function getDailySplitProgress(state, date) {
    var today = todayKey(date);
    var sameDay = !!(state && state.day && state.day.date === today);
    var rawTotal = sameDay ? (state.day.steps || 0) : 0;
    var surveySteps = sameDay ? Math.min(state.day.surveySteps || 0, rawTotal) : 0;
    var practiceSteps = Math.max(0, rawTotal - surveySteps);
    var isSplit = isSurveySplitDay(today);

    if (!isSplit) {
      return {
        total: rawTotal,
        rawTotal: rawTotal,
        goal: DAILY_GOAL,
        isSplit: false,
        practiceSteps: practiceSteps,
        practiceGoal: DAILY_GOAL,
        surveySteps: surveySteps,
        surveyGoal: 0
      };
    }

    var surveyGoal = Math.round(DAILY_GOAL * 0.5);
    var practiceGoal = DAILY_GOAL - surveyGoal;
    var total = Math.min(practiceSteps, practiceGoal) + Math.min(surveySteps, surveyGoal);
    return {
      total: total,
      rawTotal: rawTotal,
      goal: DAILY_GOAL,
      isSplit: true,
      practiceSteps: practiceSteps,
      practiceGoal: practiceGoal,
      surveySteps: surveySteps,
      surveyGoal: surveyGoal
    };
  }

  // ---- Forgiving Streak & Step Recording ----
  function updateStreakForToday(state, today) {
    var st = state.streak;
    if (!st) {
      state.streak = defaultState().streak;
      st = state.streak;
    }
    if (st.lastDate === today) return null;

    var stepsToday = state.day.steps || 0;
    if (stepsToday < STREAK_MOVES) return null;

    var ev = null;
    var before = st.count || 0;
    st.freezes = st.freezes || 0;

    if (!st.lastDate) {
      st.count = 1;
      st.lastDate = today;
      ev = { type: 'started', count: 1, msg: 'Streak started! 1 day.' };
    } else {
      var gap = daysBetween(st.lastDate, today);
      if (gap <= 0) return null;

      if (gap === 1) {
        st.count = before + 1;
        st.lastDate = today;
        ev = { type: 'extended', count: st.count, msg: 'Streak: ' + st.count + ' days.' };
      } else if (gap === 2 && st.restUsedWeek !== weekKey(today)) {
        st.restUsedWeek = weekKey(today);
        st.count = before + 1;
        st.lastDate = today;
        ev = { type: 'rest_covered', count: st.count, msg: 'Free weekly rest day kept your streak alive! ' + st.count + ' days.' };
      } else if (gap >= 2 && st.freezes >= gap - 1) {
        var used = gap - 1;
        st.freezes -= used;
        st.count = before + 1;
        st.lastDate = today;
        ev = { type: 'freeze_covered', count: st.count, freezesUsed: used,
          msg: 'Streak Freeze covered ' + used + ' missed day' + (used > 1 ? 's' : '') + '. Streak: ' + st.count + ' days.' };
      } else if (gap === 2 && before >= 1) {
        if (stepsToday >= MEND_MOVES) {
          st.count = before + 1;
          st.lastDate = today;
          st.mendActiveDate = null;
          ev = { type: 'mended', count: st.count, msg: 'Mend Run complete! Streak: ' + st.count + ' days.' };
        } else {
          if (st.mendActiveDate !== today) {
            st.mendActiveDate = today;
            ev = { type: 'mend_available', steps: stepsToday, need: MEND_MOVES,
              msg: 'Mend Run active: ' + (MEND_MOVES - stepsToday) + ' more steps today saves your ' + before + '-day streak.' };
          }
          return ev;
        }
      } else {
        st.count = Math.max(1, Math.floor(before / 2));
        st.best = Math.max(st.best || 0, before, st.count);
        st.lastDate = today;
        st.comebackDate = today;
        ev = { type: 'comeback', count: st.count, before: before, best: st.best,
          msg: 'Welcome back! Streak is now ' + st.count + ' (best ' + st.best + ' kept). 2\u00D7 XP active today!' };
      }
    }

    if (st.count > (st.best || 0)) st.best = st.count;
    if (st.count > before && st.count % 5 === 0 && st.freezes < 2) {
      st.freezes++;
      ev.freezeEarned = true;
      ev.msg += ' Earned a Streak Freeze!';
    }
    return ev;
  }

  function recordStep(state, opts) {
    opts = opts || {};
    var today = todayKey(opts.now);
    if (!state.day || state.day.date !== today) {
      state.day = { date: today, steps: 0, surveySteps: 0, goalCelebrated: false };
    }
    if (!state.streak) state.streak = defaultState().streak;

    var solved = !!(opts.correct || opts.revealed);
    var streakEvent = null;
    var xpEarned = 0;
    var dailyGoalReached = false;

    if (opts.hintsUsed) {
      state.totalHints = (state.totalHints || 0) + opts.hintsUsed;
    }

    if (solved) {
      state.day.steps = (state.day.steps || 0) + 1;
      state.totalSteps = (state.totalSteps || 0) + 1;
      if (opts.isSurvey) {
        state.day.surveySteps = (state.day.surveySteps || 0) + 1;
      }
      if (opts.correct) {
        state.totalCorrect = (state.totalCorrect || 0) + 1;
      }

      streakEvent = updateStreakForToday(state, today);

      var comeback2x = state.streak.comebackDate === today;
      var isClean = !!opts.correct && !opts.revealed &&
        (opts.clean !== undefined ? !!opts.clean : !(opts.hintsUsed > 0));

      var baseXp;
      if (opts.revealed) {
        baseXp = 1;
      } else if (isClean) {
        baseXp = 6 + Math.min(state.combo || 0, 5);
      } else {
        baseXp = Math.max(2, 6 - 2 * (opts.hintsUsed || 0));
      }

      xpEarned = baseXp * (comeback2x ? 2 : 1);
      state.xp = (state.xp || 0) + xpEarned;

      if (isClean) {
        state.combo = (state.combo || 0) + 1;
        state.bestCombo = Math.max(state.bestCombo || 0, state.combo);
      } else {
        state.combo = 0;
      }

      var split = getDailySplitProgress(state, today);
      if (split.total >= split.goal && !state.day.goalCelebrated) {
        state.day.goalCelebrated = true;
        dailyGoalReached = true;
      }

      return {
        xpEarned: xpEarned,
        streakEvent: streakEvent,
        dailyGoalReached: dailyGoalReached,
        comeback2x: comeback2x
      };
    }

    // Wrong answer: NEVER lose XP, NEVER block, only reset combo.
    state.combo = 0;
    return {
      xpEarned: 0,
      streakEvent: null,
      dailyGoalReached: false,
      comeback2x: state.streak.comebackDate === today
    };
  }

  function spendHint(state) {
    if (!state) return { cost: 0, remainingXp: 0, allowed: true };
    var current = Math.max(0, state.xp || 0);
    var cost = Math.min(current, HINT_COST);
    state.xp = current - cost;
    state.totalHints = (state.totalHints || 0) + 1;
    return { cost: cost, remainingXp: state.xp, allowed: true };
  }

  // ---- Deterministic Safe Math Parser (NO eval, NO Function) ----
  function normalizeSpecial(val) {
    if (val === undefined || val === null) return null;
    var s = String(val).trim().toLowerCase()
      .replace(/\u2212/g, '-')
      .replace(/\s+/g, '');
    if (s === 'dne' || s === 'undefined' || s === 'doesnotexist') return 'dne';
    if (s === 'inf' || s === '+inf' || s === 'infinity' || s === '+infinity' || s === '\u221E' || s === '+\u221E') return 'inf';
    if (s === '-inf' || s === '-infinity' || s === '-\u221E') return '-inf';
    return null;
  }

  function tokenizeMath(str) {
    var s = String(str).trim().toLowerCase()
      .replace(/\u2212/g, '-')
      .replace(/[\u00D7\u00B7]/g, '*')
      .replace(/\u00F7/g, '/')
      .replace(/\u03C0/g, 'pi')
      .replace(/\u221A/g, 'sqrt')
      .replace(/,/g, '');

    var raw = [];
    var i = 0;
    while (i < s.length) {
      var ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        var mNum = /^(?:\d+(?:\.\d*)?|\.\d+)/.exec(s.slice(i));
        if (!mNum) return null;
        raw.push({ t: 'num', v: parseFloat(mNum[0]) });
        i += mNum[0].length;
        continue;
      }
      if (/[a-z]/.test(ch)) {
        var mId = /^[a-z]+/.exec(s.slice(i));
        var word = mId[0];
        i += word.length;
        if (word === 'pi' || word === 'e') {
          raw.push({ t: 'const', v: word });
        } else if (word === 'sqrt' || word === 'ln' || word === 'log' || word === 'abs' ||
                   word === 'sin' || word === 'cos' || word === 'tan' || word === 'exp') {
          raw.push({ t: 'fn', v: word });
        } else {
          return null;
        }
        continue;
      }
      if ('+-*/^()'.indexOf(ch) >= 0) {
        raw.push({ t: ch === '(' || ch === ')' ? ch : 'op', v: ch });
        i++;
        continue;
      }
      return null;
    }

    // Insert implicit multiplication (e.g., 2pi, 2sqrt(2), 2(3), (2)(3), pi(2))
    var out = [];
    for (var k = 0; k < raw.length; k++) {
      var cur = raw[k];
      if (out.length) {
        var prev = out[out.length - 1];
        var prevVal = prev.t === 'num' || prev.t === 'const' || prev.t === ')';
        var curStarts = cur.t === 'num' || cur.t === 'const' || cur.t === 'fn' || cur.t === '(';
        if (prevVal && curStarts) {
          out.push({ t: 'op', v: '*' });
        }
      }
      out.push(cur);
    }
    return out;
  }

  function parseMathValue(input) {
    if (typeof input === 'number') {
      return isNaN(input) ? NaN : input;
    }
    if (input === undefined || input === null) return NaN;
    var str = String(input).trim();
    if (!str) return NaN;

    var sp = normalizeSpecial(str);
    if (sp === 'inf') return Infinity;
    if (sp === '-inf') return -Infinity;
    if (sp === 'dne') return NaN;

    var tokens = tokenizeMath(str);
    if (!tokens || !tokens.length) return NaN;

    var pos = 0;
    function peek() { return tokens[pos]; }
    function next() { return tokens[pos++]; }

    function parseExpr() {
      var val = parseTerm();
      while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        var op = next().v;
        var rhs = parseTerm();
        val = op === '+' ? val + rhs : val - rhs;
      }
      return val;
    }

    function parseTerm() {
      var val = parseUnary();
      while (peek() && peek().t === 'op' && (peek().v === '*' || peek().v === '/')) {
        var op = next().v;
        var rhs = parseUnary();
        if (op === '/') {
          if (rhs === 0) return NaN;
          val = val / rhs;
        } else {
          val = val * rhs;
        }
      }
      return val;
    }

    function parseUnary() {
      if (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        var op = next().v;
        var val = parseUnary();
        return op === '-' ? -val : val;
      }
      return parsePower();
    }

    function parsePower() {
      var base = parsePrimary();
      if (peek() && peek().t === 'op' && peek().v === '^') {
        next();
        var exp = parseUnary();
        return Math.pow(base, exp);
      }
      return base;
    }

    function applyFn(name, arg) {
      if (name === 'sqrt') return arg < 0 ? NaN : Math.sqrt(arg);
      if (name === 'ln') return arg <= 0 ? NaN : Math.log(arg);
      if (name === 'log') return arg <= 0 ? NaN : (Math.log(arg) / Math.LN10);
      if (name === 'abs') return Math.abs(arg);
      if (name === 'sin') return Math.sin(arg);
      if (name === 'cos') return Math.cos(arg);
      if (name === 'tan') return Math.tan(arg);
      if (name === 'exp') return Math.exp(arg);
      return NaN;
    }

    function parsePrimary() {
      var tok = peek();
      if (!tok) return NaN;
      if (tok.t === 'num') { next(); return tok.v; }
      if (tok.t === 'const') {
        next();
        return tok.v === 'pi' ? Math.PI : Math.E;
      }
      if (tok.t === 'fn') {
        var fn = next().v;
        var arg;
        if (peek() && peek().t === '(') {
          next();
          arg = parseExpr();
          if (!peek() || peek().t !== ')') return NaN;
          next();
        } else {
          arg = parsePrimary();
        }
        return applyFn(fn, arg);
      }
      if (tok.t === '(') {
        next();
        var inner = parseExpr();
        if (!peek() || peek().t !== ')') return NaN;
        next();
        return inner;
      }
      return NaN;
    }

    var result = parseExpr();
    if (pos !== tokens.length) return NaN;
    return isFinite(result) ? result : NaN;
  }

  // ---- Answer Checking (mc, num, dec, table, plot) ----
  function normToken(v) {
    return String(v === undefined || v === null ? '' : v)
      .trim()
      .toLowerCase()
      .replace(/\u2212/g, '-');
  }

  function checkTable(step, userInput) {
    var table = step.table;
    if (!table || !Array.isArray(table.rows)) return { ok: false };
    var editable = [];
    for (var r = 0; r < table.rows.length; r++) {
      var cells = (table.rows[r] && table.rows[r].cells) || [];
      for (var c = 0; c < cells.length; c++) {
        if (cells[c] && cells[c].kind !== 'text') {
          editable.push({ r: r, c: c, cell: cells[c] });
        }
      }
    }
    if (!editable.length) return { ok: true };

    var is2D = Array.isArray(userInput) && userInput.length > 0 && Array.isArray(userInput[0]);
    var isFlat = Array.isArray(userInput) && !is2D;

    for (var idx = 0; idx < editable.length; idx++) {
      var item = editable[idx];
      var uVal;
      if (is2D) {
        uVal = userInput[item.r] ? userInput[item.r][item.c] : undefined;
      } else if (isFlat) {
        uVal = userInput[idx];
      } else if (userInput && typeof userInput === 'object') {
        uVal = userInput[item.r + ',' + item.c];
      }

      var cell = item.cell;
      if (cell.kind === 'num') {
        var expN = parseMathValue(cell.answer);
        var gotN = parseMathValue(uVal);
        var tol = typeof cell.tol === 'number' ? cell.tol : 1e-4;
        if (!isFinite(expN) || !isFinite(gotN) || Math.abs(gotN - expN) > Math.max(tol, 1e-6 * Math.abs(expN))) {
          return { ok: false };
        }
      } else {
        if (normToken(uVal) !== normToken(cell.answer)) {
          return { ok: false };
        }
      }
    }
    return { ok: true };
  }

  function checkPlot(step, userInput) {
    var plot = step.plot;
    if (!plot) return { ok: false };

    if (plot.mode === 'regions') {
      var regions = plot.regions || [];
      if (!regions.length) return { ok: true };
      if (!userInput) return { ok: false };
      for (var i = 0; i < regions.length; i++) {
        var got = Array.isArray(userInput) ? userInput[i] : userInput[i];
        if (normToken(got) !== normToken(regions[i].answer)) return { ok: false };
      }
      return { ok: true };
    }

    if (plot.mode === 'points') {
      var targets = plot.targets || [];
      if (!Array.isArray(userInput) || userInput.length !== targets.length) return { ok: false };
      var pts = userInput.map(function (p) {
        return Array.isArray(p) ? { x: Number(p[0]), y: Number(p[1]) } : { x: Number(p.x), y: Number(p.y) };
      });
      var used = new Array(pts.length);
      function matchIdx(ti) {
        if (ti === targets.length) return true;
        var t = targets[ti];
        var tol = typeof t.tol === 'number' ? t.tol : 0.45;
        for (var pi = 0; pi < pts.length; pi++) {
          if (used[pi]) continue;
          var dx = pts[pi].x - t.x;
          var dy = pts[pi].y - t.y;
          if (Math.sqrt(dx * dx + dy * dy) <= tol) {
            used[pi] = true;
            if (matchIdx(ti + 1)) return true;
            used[pi] = false;
          }
        }
        return false;
      }
      return { ok: matchIdx(0) };
    }

    return { ok: false };
  }

  function checkAnswer(step, userInput) {
    if (!step) return { ok: false };
    var kind = step.kind || 'num';

    if (kind === 'mc') {
      if (typeof step.answer === 'number') {
        var idx = typeof userInput === 'number' ? userInput : Number(userInput);
        if (!isNaN(idx) && idx === step.answer) {
          return { ok: true, normalized: String(idx) };
        }
        if (Array.isArray(step.choices) && typeof userInput === 'string') {
          var okText = normToken(userInput) === normToken(step.choices[step.answer]);
          return { ok: okText, normalized: String(userInput).trim() };
        }
        return { ok: false, normalized: String(userInput) };
      }
      return { ok: normToken(userInput) === normToken(step.answer), normalized: String(userInput || '').trim() };
    }

    if (kind === 'table') {
      return checkTable(step, userInput);
    }

    if (kind === 'plot') {
      return checkPlot(step, userInput);
    }

    // 'num' or 'dec'
    var spExp = normalizeSpecial(step.answer);
    var spGot = normalizeSpecial(userInput);
    if (spExp !== null) {
      return { ok: spGot === spExp, normalized: spGot || String(userInput || '').trim() };
    }
    if (spGot !== null) {
      return { ok: false, normalized: spGot };
    }

    var expected = parseMathValue(step.answer);
    var got = parseMathValue(userInput);
    if (!isFinite(expected) || !isFinite(got)) {
      return { ok: false, normalized: String(userInput || '').trim() };
    }

    var tol = kind === 'dec'
      ? (typeof step.tol === 'number' ? step.tol : 0.02)
      : (typeof step.tol === 'number' ? step.tol : 1e-6);
    var diff = Math.abs(got - expected);
    var limit = kind === 'dec' ? tol : Math.max(tol, 1e-6 * Math.abs(expected));
    return { ok: diff <= limit, normalized: String(got) };
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    DAILY_GOAL: DAILY_GOAL,
    STREAK_MOVES: STREAK_MOVES,
    MEND_MOVES: MEND_MOVES,
    HINT_COST: HINT_COST,
    LEITNER_DAYS: LEITNER_DAYS,
    FINAL_DATE: FINAL_DATE,
    SURVEY_SPLIT_START: SURVEY_SPLIT_START,
    NIGHT_BEFORE_DATE: NIGHT_BEFORE_DATE,
    TOPICS: TOPICS,
    TOPIC_MAP: TOPIC_MAP,
    defaultState: defaultState,
    load: load,
    save: save,
    resetState: resetState,
    todayKey: todayKey,
    daysBetween: daysBetween,
    addDays: addDays,
    daysUntilFinal: daysUntilFinal,
    isSurveySplitDay: isSurveySplitDay,
    isNightBefore: isNightBefore,
    shouldShowSleepNudge: shouldShowSleepNudge,
    dismissSleepNudge: dismissSleepNudge,
    recordStep: recordStep,
    recordProblemResult: recordProblemResult,
    spendHint: spendHint,
    isDue: isDue,
    dueTopics: dueTopics,
    weaknessRank: weaknessRank,
    getDailySplitProgress: getDailySplitProgress,
    parseMathValue: parseMathValue,
    checkAnswer: checkAnswer
  };
});
