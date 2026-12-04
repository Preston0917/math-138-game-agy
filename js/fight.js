/* MATH 138 Fight Mode Progression, Opponents, Fight Card & Mock Final Survey Scoring.
   Browser global: window.M138Fight | Node: module.exports */
(function (root, factory) {
  'use strict';
  var core = (root && root.M138Core) || (typeof require === 'function' ? require('./core.js') : null);
  var items = (root && root.M138Items) || (typeof require === 'function' ? require('./items.js') : null);
  var api = factory(core, items);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.M138Fight = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (Core, Items) {
  'use strict';

  var ANIM_MAX_MS = 900;
  var MOCK_LEN = 10;
  var CARD_ROUNDS = 3;
  var CARD_PER_ROUND = 3;

  var MOCK_BLUEPRINT = [
    'lim', 'liminf', 'power', 'prodquot', 'chain',
    'implicit', 'relrates', 'shapes', 'optim', 'defint'
  ];

  var OPPONENTS = [
    {
      id: 'chain',
      name: 'Knuckles Chainz',
      title: 'Chain Rule Brawler',
      color: '#ef4444',
      accent: '#fca5a5',
      topics: ['chain', 'prodquot', 'implicit', 'trig', 'logder', 'power'],
      sigMove: 'Chain Uppercut',
      sigMoveId: 'chain_uppercut',
      sigDesc: 'Outer derivative hook followed by an inner derivative uppercut.',
      gearId: 'crimson_gloves',
      hp: 100,
      tagline: 'Peel every layer. Forget one inner derivative and he lands clean.'
    },
    {
      id: 'relrates',
      name: 'Ladder Larry',
      title: 'Related Rates Striker',
      color: '#f59e0b',
      accent: '#fde68a',
      topics: ['relrates', 'posvel'],
      sigMove: 'Ladder Kick',
      sigMoveId: 'ladder_kick',
      sigDesc: 'Sweeping related-rates kick timed to the exact instant.',
      gearId: 'amber_headband',
      hp: 100,
      tagline: 'Relate the variables, differentiate in t, then plug in.'
    },
    {
      id: 'signchart',
      name: 'Sgt. Sign',
      title: 'Sign Chart Boss',
      color: '#8b5cf6',
      accent: '#c4b5fd',
      topics: ['shapes', 'maxmin'],
      sigMove: 'Sign-Flip Hook',
      sigMoveId: 'sign_flip_hook',
      sigDesc: 'Reverses direction right at the critical number.',
      gearId: 'violet_trunks',
      hp: 100,
      tagline: 'Critical numbers, test points, signs across every interval.'
    },
    {
      id: 'optim',
      name: 'Max Payne-ful',
      title: 'The Optimizer',
      color: '#10b981',
      accent: '#6ee7b7',
      topics: ['optim'],
      sigMove: 'Max-Power Haymaker',
      sigMoveId: 'max_haymaker',
      sigDesc: 'Optimized for maximum impact on the closed interval.',
      gearId: 'emerald_gloves',
      hp: 100,
      tagline: 'Constraint, objective, derivative zero, then verify the extreme.'
    },
    {
      id: 'lhop',
      name: "Doc L'H\u00F4pital",
      title: '0/0 Specialist',
      color: '#0ea5e9',
      accent: '#7dd3fc',
      topics: ['lhop'],
      sigMove: "L'H\u00F4pital Double Tap",
      sigMoveId: 'lhop_double_tap',
      sigDesc: 'Top prime over bottom prime, never the quotient rule.',
      gearId: 'sky_headband',
      hp: 100,
      tagline: 'Verify 0/0 or \u221E/\u221E first, then differentiate top and bottom.'
    },
    {
      id: 'limits',
      name: 'The Squeeze',
      title: 'Limits Grappler',
      color: '#ec4899',
      accent: '#f9a8d4',
      topics: ['lim', 'liminf'],
      sigMove: 'Squeeze Clinch',
      sigMoveId: 'squeeze_clinch',
      sigDesc: 'Traps the opponent between upper and lower bounds.',
      gearId: 'rose_trunks',
      hp: 100,
      tagline: 'Direct plug-in first; factor, cancel, or check infinity behavior.'
    },
    {
      id: 'integrals',
      name: 'Riemann Rex',
      title: 'Integrals Heavyweight',
      color: '#14b8a6',
      accent: '#5eead4',
      topics: ['antider', 'riemann', 'defint'],
      sigMove: 'Area-Under Slam',
      sigMoveId: 'area_slam',
      sigDesc: 'Stacks Riemann power into a full FTC slam.',
      gearId: 'teal_gloves',
      hp: 120,
      tagline: 'Find \u0394x, sum the rectangles, and evaluate F(b) \u2212 F(a).'
    },
    {
      id: 'mock',
      name: 'The Survey',
      title: 'Mock Final Boss',
      color: '#64748b',
      accent: '#cbd5e1',
      topics: MOCK_BLUEPRINT.slice(),
      sigMove: 'Jab-Cross',
      sigMoveId: 'jab_cross',
      sigDesc: 'Ten exam-order questions across every chapter, untimed.',
      gearId: null,
      hp: 150,
      tagline: 'Ten questions. Every chapter. No clock. Partial credit per step.'
    }
  ];

  var OPP_MAP = {};
  OPPONENTS.forEach(function (o) { OPP_MAP[o.id] = o; });

  function getOpponent(id) {
    return (id && OPP_MAP[id]) || null;
  }

  function opponentForTopic(topicId) {
    if (Core && Core.TOPIC_MAP && Core.TOPIC_MAP[topicId]) {
      var oppId = Core.TOPIC_MAP[topicId].opponentId;
      if (OPP_MAP[oppId]) return OPP_MAP[oppId];
    }
    for (var i = 0; i < OPPONENTS.length; i++) {
      if (OPPONENTS[i].id === 'mock') continue;
      if (OPPONENTS[i].topics.indexOf(topicId) >= 0) return OPPONENTS[i];
    }
    return OPPONENTS[0];
  }

  function ensureFightState(state) {
    if (!state.fight || typeof state.fight !== 'object') {
      state.fight = {};
    }
    var fs = state.fight;
    if (!fs.wins || typeof fs.wins !== 'object') fs.wins = {};
    if (typeof fs.totalWins !== 'number') fs.totalWins = 0;
    if (typeof fs.cardsCompleted !== 'number') fs.cardsCompleted = 0;
    if (typeof fs.style !== 'number') fs.style = 0;
    if (typeof fs.hits !== 'number') fs.hits = 0;
    if (typeof fs.counters !== 'number') fs.counters = 0;
    if (typeof fs.bestCombo !== 'number') fs.bestCombo = 0;
    if (!Array.isArray(fs.unlockedMoves)) fs.unlockedMoves = ['jab_cross'];
    if (!Array.isArray(fs.unlockedGear)) fs.unlockedGear = [];
    if (!fs.equipped || typeof fs.equipped !== 'object') {
      fs.equipped = { gloves: null, headband: null, trunks: null, belt: null, aura: null };
    }
    if (!fs.equippedMove) fs.equippedMove = 'jab_cross';
    if (fs.fightCard === undefined) fs.fightCard = null;
    if (typeof fs.lootDrops !== 'number') fs.lootDrops = 0;
    if (fs.lastLoot === undefined) fs.lastLoot = null;
    if (fs.bestSurvey === undefined) fs.bestSurvey = null;
    if (!Array.isArray(fs.surveyHistory)) fs.surveyHistory = [];
    return fs;
  }

  function stepPace(step) {
    if (!step) return 'compute';
    if (step.pace === 'recall' || step.pace === 'compute') return step.pace;
    if (step.kind !== 'mc') return 'compute';
    return /^\s*Differentiate/i.test(String(step.prompt || '')) ? 'compute' : 'recall';
  }

  function windupMs(step) {
    var len = step && step.prompt ? String(step.prompt).length : 0;
    return Math.max(5000, Math.min(9000, 3500 + len * 25));
  }

  function buildFightCard(state, date) {
    var today = Core ? Core.todayKey(date) : new Date().toISOString().slice(0, 10);
    var fs = ensureFightState(state);
    if (fs.fightCard && fs.fightCard.date === today &&
        Array.isArray(fs.fightCard.rounds) && fs.fightCard.rounds.length === CARD_ROUNDS) {
      return fs.fightCard;
    }

    var due = Core ? Core.dueTopics(state, today) : [];
    var weak = Core ? Core.weaknessRank(state) : MOCK_BLUEPRINT.slice();
    var pool = due.slice();
    weak.forEach(function (t) {
      if (pool.indexOf(t) < 0) pool.push(t);
    });

    var totalSlots = CARD_ROUNDS * CARD_PER_ROUND;
    var chosen = [];
    for (var i = 0; i < totalSlots; i++) {
      var topicId = pool[i % pool.length];
      var opp = opponentForTopic(topicId);
      chosen.push({
        opponentId: opp.id,
        topic: topicId,
        done: false
      });
    }

    var rounds = [];
    for (var r = 0; r < CARD_ROUNDS; r++) {
      rounds.push(chosen.slice(r * CARD_PER_ROUND, (r + 1) * CARD_PER_ROUND));
    }

    fs.fightCard = {
      date: today,
      rounds: rounds,
      completed: false
    };
    return fs.fightCard;
  }

  function recordFightStep(state, opts) {
    opts = opts || {};
    var fs = ensureFightState(state);
    var prevCombo = state.combo || 0;
    var isClean = !!opts.correct && !opts.revealed &&
      (opts.clean !== undefined ? !!opts.clean : !(opts.hintsUsed > 0));

    var coreRes = Core ? Core.recordStep(state, {
      topic: opts.topic,
      correct: opts.correct,
      clean: isClean,
      hintsUsed: opts.hintsUsed,
      revealed: opts.revealed,
      source: 'fight',
      isSurvey: opts.isSurvey,
      now: opts.now
    }) : { xpEarned: 0, streakEvent: null, dailyGoalReached: false, comeback2x: false };

    var outcome;
    var loot = null;

    if (opts.revealed) {
      state.combo = 0;
      fs.style = 0;
      outcome = 'reveal';
    } else if (!opts.correct || opts.timedOut) {
      // Hit: combo & style reset to 0; NEVER lose XP or lives.
      state.combo = 0;
      fs.style = 0;
      fs.hits = (fs.hits || 0) + 1;
      outcome = 'hit';
    } else {
      state.combo = prevCombo + 1;
      state.bestCombo = Math.max(state.bestCombo || 0, state.combo);
      fs.bestCombo = Math.max(fs.bestCombo || 0, state.combo);
      var gain = isClean ? 12 + Math.min(state.combo, 8) * 2 : 5;
      fs.style = Math.min(100, (fs.style || 0) + gain);
      fs.counters = (fs.counters || 0) + 1;
      outcome = opts.pace === 'recall' ? 'dodge' : 'counter';
      loot = Items ? Items.rollLoot(state, {
        correct: true,
        combo: state.combo,
        clean: isClean,
        rng: opts.rng
      }) : null;
    }

    return {
      outcome: outcome,
      xpEarned: coreRes.xpEarned,
      combo: state.combo || 0,
      style: fs.style || 0,
      loot: loot,
      streakEvent: coreRes.streakEvent
    };
  }

  function recordFightWin(state, opponentId, opts) {
    opts = opts || {};
    var fs = ensureFightState(state);
    var opp = getOpponent(opponentId);
    var newlyUnlocked = [];
    var cardCompleted = false;

    fs.wins[opponentId] = (fs.wins[opponentId] || 0) + 1;
    fs.totalWins = (fs.totalWins || 0) + 1;

    if (opp && fs.wins[opponentId] === 1) {
      if (opp.sigMoveId && fs.unlockedMoves.indexOf(opp.sigMoveId) < 0) {
        fs.unlockedMoves.push(opp.sigMoveId);
        newlyUnlocked.push({ type: 'move', id: opp.sigMoveId, name: opp.sigMove });
      }
      if (opp.gearId && fs.unlockedGear.indexOf(opp.gearId) < 0) {
        fs.unlockedGear.push(opp.gearId);
        var g = Items && Items.getGear(opp.gearId);
        newlyUnlocked.push({ type: 'gear', id: opp.gearId, name: g ? g.name : opp.gearId });
      }
    }

    if (fs.fightCard && Array.isArray(fs.fightCard.rounds) &&
        typeof opts.cardRound === 'number' && typeof opts.cardSlot === 'number') {
      var round = fs.fightCard.rounds[opts.cardRound];
      var slot = round && round[opts.cardSlot];
      if (slot && !slot.done) {
        slot.done = true;
        var allDone = fs.fightCard.rounds.every(function (r) {
          return Array.isArray(r) && r.every(function (s) { return !!s.done; });
        });
        if (allDone && !fs.fightCard.completed) {
          fs.fightCard.completed = true;
          fs.cardsCompleted = (fs.cardsCompleted || 0) + 1;
          cardCompleted = true;
        }
      }
    }

    if (Items && Array.isArray(Items.MILESTONES)) {
      Items.MILESTONES.forEach(function (m) {
        if (m.check(fs) && fs.unlockedGear.indexOf(m.gearId) < 0) {
          fs.unlockedGear.push(m.gearId);
          var mg = Items.getGear(m.gearId);
          newlyUnlocked.push({
            type: 'gear',
            id: m.gearId,
            name: mg ? mg.name : m.gearId,
            milestone: m.id
          });
        }
      });
    }

    return {
      newlyUnlocked: newlyUnlocked,
      cardCompleted: cardCompleted
    };
  }

  function gradeForPct(pct) {
    if (pct >= 90) return 'A';
    if (pct >= 85) return 'B+';
    if (pct >= 80) return 'B';
    if (pct >= 75) return 'C+';
    if (pct >= 70) return 'C';
    if (pct >= 60) return 'D';
    return 'F';
  }

  function scoreSurvey(results) {
    var list = Array.isArray(results) ? results : [];
    var max = list.length || MOCK_LEN;
    var score = 0;
    var topicPenalty = {};

    list.forEach(function (r) {
      if (!r) return;
      var pts;
      if (r.revealed) {
        pts = 0;
      } else if (r.clean === true || (r.clean === undefined && !r.helped && !(r.wrongCount > 0) && !(r.hintsUsed > 0))) {
        pts = 1;
      } else {
        pts = 0.5;
      }
      score += pts;
      if (pts < 1 && r.topic) {
        topicPenalty[r.topic] = (topicPenalty[r.topic] || 0) + (1 - pts);
      }
    });

    var pct = max > 0 ? Math.round((score / max) * 100) : 0;
    var weakTopics = Object.keys(topicPenalty).sort(function (a, b) {
      return topicPenalty[b] - topicPenalty[a];
    });

    return {
      score: score,
      max: max,
      pct: pct,
      gradeLetter: gradeForPct(pct),
      weakTopics: weakTopics
    };
  }

  function recordSurveyFinish(state, summary, now) {
    var fs = ensureFightState(state);
    var today = Core ? Core.todayKey(now) : new Date().toISOString().slice(0, 10);
    var entry = {
      date: today,
      score: summary ? summary.score : 0,
      max: summary ? summary.max : MOCK_LEN,
      pct: summary ? summary.pct : 0,
      gradeLetter: summary ? summary.gradeLetter : 'F',
      weakTopics: summary && Array.isArray(summary.weakTopics) ? summary.weakTopics.slice() : []
    };

    var prev = fs.bestSurvey;
    var isNewBest = !prev || entry.pct > prev.pct ||
      (entry.pct === prev.pct && entry.score > prev.score);
    if (isNewBest) {
      fs.bestSurvey = entry;
    }

    fs.surveyHistory.push(entry);
    if (fs.surveyHistory.length > 30) {
      fs.surveyHistory = fs.surveyHistory.slice(-30);
    }

    return {
      entry: entry,
      bestSurvey: fs.bestSurvey,
      isNewBest: isNewBest
    };
  }

  return {
    ANIM_MAX_MS: ANIM_MAX_MS,
    MOCK_LEN: MOCK_LEN,
    CARD_ROUNDS: CARD_ROUNDS,
    CARD_PER_ROUND: CARD_PER_ROUND,
    OPPONENTS: OPPONENTS,
    MOCK_BLUEPRINT: MOCK_BLUEPRINT,
    getOpponent: getOpponent,
    opponentForTopic: opponentForTopic,
    ensureFightState: ensureFightState,
    stepPace: stepPace,
    windupMs: windupMs,
    buildFightCard: buildFightCard,
    recordFightStep: recordFightStep,
    recordFightWin: recordFightWin,
    scoreSurvey: scoreSurvey,
    recordSurveyFinish: recordSurveyFinish
  };
});
