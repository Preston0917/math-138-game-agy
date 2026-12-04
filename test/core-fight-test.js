/* test/core-fight-test.js — Exhaustive tests for mathfmt, items, core, fight, notebook.
   Run standalone: node test/core-fight-test.js */
'use strict';

const path = require('path');
const JS_DIR = path.join(__dirname, '..', 'js');

global.window = global;
const Fmt = require(path.join(JS_DIR, 'mathfmt.js'));
const Items = require(path.join(JS_DIR, 'items.js'));
const Core = require(path.join(JS_DIR, 'core.js'));
const Fight = require(path.join(JS_DIR, 'fight.js'));
const Notebook = require(path.join(JS_DIR, 'notebook.js'));

function makeRunner(suiteName) {
  let passed = 0;
  let failed = 0;
  const failures = [];

  function test(name, fn) {
    try {
      fn();
      passed++;
    } catch (e) {
      failed++;
      failures.push(`${name}: ${e.message}`);
    }
  }

  function ok(cond, msg) {
    if (!cond) throw new Error(msg || 'assertion failed');
  }

  function eq(actual, expected, msg) {
    if (actual !== expected) {
      throw new Error(`${msg ? msg + ': ' : ''}expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
  }

  function near(actual, expected, tol, msg) {
    tol = tol || 1e-6;
    if (!Number.isFinite(actual) || Math.abs(actual - expected) > tol) {
      throw new Error(`${msg ? msg + ': ' : ''}expected ~${expected} (±${tol}), got ${actual}`);
    }
  }

  return { test, ok, eq, near, summary: () => ({ name: suiteName, passed, failed, failures }) };
}

function run() {
  const R = makeRunner('core-fight-test');
  const { test, ok, eq, near } = R;

  // =========================================================================
  // 1. mathfmt.js
  // =========================================================================
  test('mathfmt: XSS escaping on raw HTML & attributes', () => {
    const xss = '<script>alert(1)</script><img src=x onerror="evil()">';
    const out = Fmt.render(xss);
    ok(!out.includes('<script>'), 'script tag must be escaped');
    ok(!out.includes('<img'), 'img tag must be escaped');
    ok(out.includes('&lt;script&gt;'), 'escaped script tag present');
    const inMath = Fmt.render('$<script>alert(1)</script> + x^2$');
    ok(!inMath.includes('<script>'), 'script inside $...$ must be escaped');
  });

  test('mathfmt: LaTeX subset rendering', () => {
    const s = Fmt.render('$\\frac{1}{2} + \\sqrt{x+1} + \\int_0^1 x^2\\,dx + \\lim_{x\\to\\infty} \\frac{\\pi \\pm \\theta}{\\Delta}$');
    ok(s.includes('class="mf"') || s.includes('mfrac') || s.includes('frac'), 'renders fraction');
    ok(s.includes('√'), 'renders sqrt');
    ok(s.includes('∫'), 'renders integral');
    ok(s.includes('→'), 'renders \\to');
    ok(s.includes('∞'), 'renders \\infty');
    ok(s.includes('π'), 'renders \\pi');
    ok(s.includes('±'), 'renders \\pm');
    ok(s.includes('θ'), 'renders \\theta');
    ok(s.includes('Δ'), 'renders \\Delta');

    const cmp = Fmt.render('$a \\le b \\ge c \\ne d \\cdot e \\times f \\approx g$');
    ok(cmp.includes('≤') && cmp.includes('≥') && cmp.includes('≠'), 'renders comparisons');
    ok(cmp.includes('·') && cmp.includes('×') && cmp.includes('≈'), 'renders operators');
  });

  test('mathfmt: markdown table converts to <table class="mdt">', () => {
    const md = '| x | f(x) |\n|---|---|\n| 0 | 1 |\n| 2 | 5 |';
    const html = Fmt.render(md);
    ok(html.includes('<table class="mdt">'), 'renders mdt table');
    ok(html.includes('<th>') && html.includes('<td>'), 'renders th and td');
  });

  test('mathfmt: renderPlain outputs clean Unicode without HTML tags', () => {
    const plain = Fmt.renderPlain('Find $\\lim_{x\\to\\infty} \\frac{\\pi}{x^2}$ for $x \\ge 1$');
    ok(!plain.includes('<') && !plain.includes('>'), 'no HTML tags in renderPlain');
    ok(plain.includes('π') && plain.includes('∞') && plain.includes('≥'), 'contains unicode math');
  });

  // =========================================================================
  // 2. items.js
  // =========================================================================
  test('items: 19 gear, 12 moves, 3 milestones', () => {
    eq(Items.GEAR.length, 19, 'GEAR count');
    eq(Items.MOVES.length, 12, 'MOVES count');
    eq(Items.MILESTONES.length, 3, 'MILESTONES count');
    const reqGear = [
      'crimson_gloves', 'amber_headband', 'violet_trunks', 'emerald_gloves',
      'sky_headband', 'rose_trunks', 'teal_gloves',
      'gold_gloves', 'champ_belt', 'royal_headband'
    ];
    reqGear.forEach(id => ok(Items.getGear(id), `gear ${id} exists`));
    ok(Items.getMove('jab_cross'), 'starter move exists');
    eq(Items.getGear('nonexistent'), null);
    eq(Items.getMove('nonexistent'), null);
  });

  test('items: lootChance formula and cap at 0.35', () => {
    near(Items.lootChance(0, false), 0.10, 1e-9);
    near(Items.lootChance(0, true), 0.13, 1e-9);
    near(Items.lootChance(10, false), 0.30, 1e-9);
    near(Items.lootChance(10, true), 0.33, 1e-9);
    near(Items.lootChance(25, true), 0.33, 1e-9, 'combo capped at 10');
  });

  test('items: rollLoot only on correct steps and unlocks move/gear/xp', () => {
    const st = Core.defaultState();
    eq(Items.rollLoot(st, { correct: false, combo: 10, clean: true, rng: () => 0.0 }), null, 'no loot on wrong');
    eq(Items.rollLoot(st, { correct: true, combo: 0, clean: false, rng: () => 0.5 }), null, 'no loot above chance');

    // Force move drop: first roll < chance (0.01), tier < 0.08 (0.02), pick index 0 (0.0)
    const seq1 = [0.01, 0.02, 0.0];
    let i1 = 0;
    const d1 = Items.rollLoot(st, { correct: true, combo: 5, clean: true, rng: () => seq1[i1++] });
    eq(d1.type, 'move', 'move drop');
    ok(st.fight.unlockedMoves.includes(d1.item.id), 'move added to unlockedMoves');

    // Force gear drop: first roll < chance, tier in [0.08, 0.35)
    const seq2 = [0.01, 0.20, 0.0];
    let i2 = 0;
    const d2 = Items.rollLoot(st, { correct: true, combo: 5, clean: true, rng: () => seq2[i2++] });
    eq(d2.type, 'gear', 'gear drop');
    ok(st.fight.unlockedGear.includes(d2.item.id), 'gear added to unlockedGear');

    // Force XP drop: tier >= 0.35
    const xpBefore = st.xp;
    const seq3 = [0.01, 0.50, 0.5];
    let i3 = 0;
    const d3 = Items.rollLoot(st, { correct: true, combo: 5, clean: true, rng: () => seq3[i3++] });
    eq(d3.type, 'xp', 'xp drop');
    ok(d3.xp >= 5 && d3.xp <= 15, 'xp crate range');
    eq(st.xp, xpBefore + d3.xp, 'xp credited');
  });

  test('items: equip & getEquipped', () => {
    const st = Core.defaultState();
    const g = Items.equip(st, 'crimson_gloves');
    eq(g.slot, 'gloves');
    Items.equip(st, 'amber_headband');
    const eqp = Items.getEquipped(st);
    eq(eqp.gloves.id, 'crimson_gloves');
    eq(eqp.headband.id, 'amber_headband');
    eq(eqp.trunks, null);
    eq(eqp.belt, null);
    eq(eqp.aura, null);
  });

  // =========================================================================
  // 3. core.js
  // =========================================================================
  test('core: 17 exact MATH 138 topics & constants', () => {
    eq(Core.STORAGE_KEY, 'm138game.v1');
    eq(Core.DAILY_GOAL, 150);
    eq(Core.STREAK_MOVES, 6);
    eq(Core.MEND_MOVES, 12);
    eq(Core.HINT_COST, 2);
    eq(Core.FINAL_DATE, '2026-12-16');
    eq(Core.SURVEY_SPLIT_START, '2026-12-12');
    eq(Core.NIGHT_BEFORE_DATE, '2026-12-15');
    eq(Core.TOPICS.length, 17, '17 topics');
    const expectedIds = [
      'chain', 'relrates', 'shapes', 'maxmin', 'optim', 'lhop',
      'lim', 'liminf', 'prodquot', 'posvel', 'implicit', 'trig',
      'logder', 'antider', 'riemann', 'defint', 'power'
    ];
    expectedIds.forEach(id => ok(Core.TOPIC_MAP[id], `topic ${id} present`));
  });

  test('core: XP never decreases on wrong, spendHint never blocks at 0/1 XP', () => {
    const st = Core.defaultState();
    eq(st.xp, 0);
    // spendHint at 0 XP
    const h0 = Core.spendHint(st);
    eq(st.xp, 0, 'XP stays 0 after hint at 0');
    ok(h0 !== false, 'spendHint never blocks');

    st.xp = 1;
    Core.spendHint(st);
    eq(st.xp, 0, 'spendHint at 1 XP deducts min(1, 2) = 1');

    // Gain XP then answer wrong
    Core.recordStep(st, { topic: 'chain', correct: true, clean: true, now: '2026-10-01' });
    const xpAfterCorrect = st.xp;
    ok(xpAfterCorrect >= 6, 'earned XP on clean step');
    const stepsBefore = st.day.steps;
    const resWrong = Core.recordStep(st, { topic: 'chain', correct: false, clean: false, now: '2026-10-01' });
    eq(resWrong.xpEarned, 0, '0 XP on wrong');
    eq(st.xp, xpAfterCorrect, 'XP never decreases on wrong');
    eq(st.day.steps, stepsBefore, 'wrong answer does not increment daily solved steps');
  });

  test('core: forgiving streak — 6/day, weekly rest, auto freeze (cap 2), 12-step Mend Run, halve+keep best+2x comeback', () => {
    const st = Core.defaultState();
    function doSteps(dateStr, n) {
      let lastEv = null;
      for (let i = 0; i < n; i++) {
        const r = Core.recordStep(st, { topic: 'chain', correct: true, clean: true, now: dateStr });
        if (r.streakEvent) lastEv = r.streakEvent;
      }
      return lastEv;
    }

    // Day 1: 5 steps -> not yet streak; 6th step starts streak
    eq(doSteps('2026-10-01', 5), null, '5 steps does not start streak');
    const ev1 = doSteps('2026-10-01', 1);
    eq(ev1.type, 'started');
    eq(st.streak.count, 1);

    // Days 2..5 -> streak 5 earns 1st Streak Freeze
    doSteps('2026-10-02', 6);
    doSteps('2026-10-03', 6);
    doSteps('2026-10-04', 6);
    const ev5 = doSteps('2026-10-05', 6);
    eq(st.streak.count, 5);
    eq(st.streak.freezes, 1, 'earned 1st freeze at streak 5');
    ok(ev5.freezeEarned, 'freezeEarned flag set');

    // Days 6..10 -> streak 10 earns 2nd freeze; Days 11..15 -> cap stays 2
    for (let d = 6; d <= 15; d++) {
      doSteps(`2026-10-${String(d).padStart(2, '0')}`, 6);
    }
    eq(st.streak.count, 15);
    eq(st.streak.freezes, 2, 'freeze cap is 2');

    // Gap = 2 on 2026-10-17 (missed Oct 16): free weekly rest day covers it!
    const evRest = doSteps('2026-10-17', 6);
    eq(evRest.type, 'rest_covered', 'weekly rest day covers 1 missed day');
    eq(st.streak.count, 16);
    eq(st.streak.freezes, 2, 'freezes untouched when weekly rest used');

    // Gap = 2 again in same week (Oct 19, missed Oct 18): rest already used -> auto freeze covers it!
    // (Note: Oct 17 is Sat, Oct 19 is Mon -> different week; let's test same week: Oct 19 -> Oct 21 -> Oct 23)
    const st2 = Core.defaultState();
    st2.streak = { count: 10, best: 10, lastDate: '2026-10-19', restUsedWeek: null, freezes: 1, comebackDate: null, mendActiveDate: null };
    // Oct 19 (Mon) -> Oct 21 (Wed): gap 2, uses weekly rest
    for (let i = 0; i < 6; i++) Core.recordStep(st2, { topic: 'chain', correct: true, clean: true, now: '2026-10-21' });
    eq(st2.streak.count, 11);
    eq(st2.streak.freezes, 1);

    // Oct 21 (Wed) -> Oct 23 (Fri): same week, gap 2, rest used -> uses auto freeze!
    let evFrz = null;
    for (let i = 0; i < 6; i++) {
      const r = Core.recordStep(st2, { topic: 'chain', correct: true, clean: true, now: '2026-10-23' });
      if (r.streakEvent) evFrz = r.streakEvent;
    }
    eq(evFrz.type, 'freeze_covered', 'auto freeze covers missed day');
    eq(st2.streak.count, 12);
    eq(st2.streak.freezes, 0);

    // Oct 23 (Fri) -> Oct 25 (Sun): same week, gap 2, rest used, 0 freezes -> 12-step Mend Run!
    let evMendStart = null;
    for (let i = 0; i < 6; i++) {
      const r = Core.recordStep(st2, { topic: 'chain', correct: true, clean: true, now: '2026-10-25' });
      if (r.streakEvent) evMendStart = r.streakEvent;
    }
    eq(evMendStart.type, 'mend_available', '6 steps activates Mend Run');
    eq(st2.streak.count, 12, 'count held during Mend Run');

    let evMendDone = null;
    for (let i = 0; i < 6; i++) {
      const r = Core.recordStep(st2, { topic: 'chain', correct: true, clean: true, now: '2026-10-25' });
      if (r.streakEvent) evMendDone = r.streakEvent;
    }
    eq(evMendDone.type, 'mended', '12 steps completes Mend Run');
    eq(st2.streak.count, 13);

    // Longer break (gap = 5 days, 0 freezes): halves count, keeps best, grants 2x XP Comeback!
    st2.streak.best = 13;
    let evComeback = null;
    let comebackXP = 0;
    for (let i = 0; i < 6; i++) {
      const r = Core.recordStep(st2, { topic: 'chain', correct: true, clean: true, now: '2026-10-30' });
      if (r.streakEvent) evComeback = r.streakEvent;
      if (i === 5) comebackXP = r.xpEarned;
    }
    eq(evComeback.type, 'comeback');
    eq(st2.streak.count, 6, 'halved floor(13/2) = 6');
    eq(st2.streak.best, 13, 'best preserved');
    eq(st2.streak.comebackDate, '2026-10-30', 'comebackDate set');
    ok(comebackXP >= 12, '2x XP active on comeback day');
  });

  test('core: Leitner spaced review 1/2/4/7 days', () => {
    const st = Core.defaultState();
    Core.recordProblemResult(st, { topic: 'chain', clean: true, wrongCount: 0, now: '2026-10-01' });
    eq(st.topics.chain.box, 1, 'clean advances box 0->1');
    eq(st.topics.chain.dueDate, '2026-10-03', 'box 1 = +2 days');
    eq(Core.isDue(st, 'chain', '2026-10-02'), false);
    eq(Core.isDue(st, 'chain', '2026-10-03'), true);
    ok(Core.dueTopics(st, '2026-10-03').includes('chain'));

    Core.recordProblemResult(st, { topic: 'chain', clean: true, wrongCount: 0, now: '2026-10-03' });
    eq(st.topics.chain.box, 2);
    eq(st.topics.chain.dueDate, '2026-10-07', 'box 2 = +4 days');

    Core.recordProblemResult(st, { topic: 'chain', clean: true, wrongCount: 0, now: '2026-10-07' });
    eq(st.topics.chain.box, 3);
    eq(st.topics.chain.dueDate, '2026-10-14', 'box 3 = +7 days');

    // Reset to box 0 on revealed or wrongCount >= 2
    Core.recordProblemResult(st, { topic: 'chain', clean: false, wrongCount: 2, now: '2026-10-14' });
    eq(st.topics.chain.box, 0);
    eq(st.topics.chain.dueDate, '2026-10-15', 'box 0 = +1 day');
  });

  test('core: Dec 12-16 50% Survey split & Dec 15 Night-Before', () => {
    eq(Core.isSurveySplitDay('2026-12-11'), false);
    eq(Core.isSurveySplitDay('2026-12-12'), true);
    eq(Core.isSurveySplitDay('2026-12-15'), true);
    eq(Core.isSurveySplitDay('2026-12-16'), true);
    eq(Core.isSurveySplitDay('2026-12-17'), false);
    eq(Core.isNightBefore('2026-12-14'), false);
    eq(Core.isNightBefore('2026-12-15'), true);
    eq(Core.isNightBefore('2026-12-16'), false);

    const st = Core.defaultState();
    for (let i = 0; i < 100; i++) {
      Core.recordStep(st, { topic: 'chain', correct: true, clean: true, isSurvey: false, now: '2026-12-13' });
    }
    const prog = Core.getDailySplitProgress(st, '2026-12-13');
    eq(prog.isSplit, true);
    eq(prog.practiceGoal, 75);
    eq(prog.surveyGoal, 75);
    eq(prog.total, 75, 'practice capped at 75 toward 150 goal until survey steps added');

    for (let i = 0; i < 30; i++) {
      Core.recordStep(st, { topic: 'lim', correct: true, clean: true, isSurvey: true, now: '2026-12-13' });
    }
    const prog2 = Core.getDailySplitProgress(st, '2026-12-13');
    eq(prog2.surveySteps, 30);
    eq(prog2.total, 105);
  });

  test('core: 1-5 AM sleep nudge once per night', () => {
    const st = Core.defaultState();
    const atMidnight = new Date(2026, 9, 10, 0, 30, 0);
    const at2am = new Date(2026, 9, 10, 2, 15, 0);
    const at5am = new Date(2026, 9, 10, 5, 0, 0);
    eq(Core.shouldShowSleepNudge(st, atMidnight), false);
    eq(Core.shouldShowSleepNudge(st, at2am), true);
    eq(Core.shouldShowSleepNudge(st, at5am), false);
    Core.dismissSleepNudge(st, at2am);
    eq(Core.shouldShowSleepNudge(st, at2am), false, 'dismissed for the rest of this night');
    const nextNight2am = new Date(2026, 9, 11, 2, 0, 0);
    eq(Core.shouldShowSleepNudge(st, nextNight2am), true, 'shows again next night');
  });

  test('core: parseMathValue zero-eval & edge cases', () => {
    near(Core.parseMathValue('42'), 42);
    near(Core.parseMathValue('-3/4'), -0.75);
    near(Core.parseMathValue('0.125'), 0.125);
    near(Core.parseMathValue('pi'), Math.PI);
    near(Core.parseMathValue('π'), Math.PI);
    near(Core.parseMathValue('2pi'), 2 * Math.PI);
    near(Core.parseMathValue('pi/6'), Math.PI / 6);
    near(Core.parseMathValue('-pi/3'), -Math.PI / 3);
    near(Core.parseMathValue('sqrt(2)'), Math.SQRT2);
    near(Core.parseMathValue('1/(2*sqrt(2))'), 1 / (2 * Math.SQRT2));
    near(Core.parseMathValue('e'), Math.E);
    near(Core.parseMathValue('ln(2)'), Math.LN2);
    near(Core.parseMathValue('2^3'), 8);
    // Reject invalid/injection inputs
    ok(Number.isNaN(Core.parseMathValue('')), 'empty -> NaN');
    ok(Number.isNaN(Core.parseMathValue('process.exit(1)')), 'code injection -> NaN');
    ok(Number.isNaN(Core.parseMathValue('alert(1)')), 'alert -> NaN');
    ok(Number.isNaN(Core.parseMathValue('1/0')), 'div by zero -> NaN');
  });

  test('core: checkAnswer for mc, num, dec, table, plot (points & regions)', () => {
    // mc
    const mcStep = { kind: 'mc', choices: ['A', 'B', 'C', 'D'], answer: 2 };
    eq(Core.checkAnswer(mcStep, 2).ok, true);
    eq(Core.checkAnswer(mcStep, 1).ok, false);

    // num
    const numStep = { kind: 'num', answer: '-3/4' };
    eq(Core.checkAnswer(numStep, '-0.75').ok, true);
    eq(Core.checkAnswer(numStep, '-3/4').ok, true);
    eq(Core.checkAnswer(numStep, '3/4').ok, false);

    // dec
    const decStep = { kind: 'dec', answer: '1.414', tol: 0.02 };
    eq(Core.checkAnswer(decStep, '1.42').ok, true);
    eq(Core.checkAnswer(decStep, '1.50').ok, false);

    // table
    const tblStep = {
      kind: 'table',
      table: {
        headers: ['Interval', 'Sign', 'Value'],
        rows: [
          { label: '(-inf, 0)', cells: [{ kind: 'text', text: 'x=-1' }, { kind: 'sign', answer: '+' }, { kind: 'num', answer: '3' }] },
          { label: '(0, inf)', cells: [{ kind: 'text', text: 'x=1' }, { kind: 'sign', answer: '-' }, { kind: 'num', answer: '-3' }] }
        ]
      }
    };
    eq(Core.checkAnswer(tblStep, ['+', '3', '-', '-3']).ok, true);
    eq(Core.checkAnswer(tblStep, ['-', '3', '-', '-3']).ok, false);

    // plot points
    const ptsStep = {
      kind: 'plot',
      plot: { mode: 'points', xMin: -5, xMax: 5, yMin: -5, yMax: 5, targets: [{ x: 1, y: 2, tol: 0.45 }, { x: -2, y: 0, tol: 0.45 }] }
    };
    eq(Core.checkAnswer(ptsStep, [[-2, 0], [1, 2]]).ok, true, 'points order-independent');
    eq(Core.checkAnswer(ptsStep, [[1, 2]]).ok, false, 'missing point rejected');

    // plot regions
    const regStep = {
      kind: 'plot',
      plot: {
        mode: 'regions',
        xMin: -4, xMax: 4, yMin: -4, yMax: 4,
        regions: [{ x0: -4, x1: 0, kind: 'incdec', answer: 'inc' }, { x0: 0, x1: 4, kind: 'incdec', answer: 'dec' }]
      }
    };
    eq(Core.checkAnswer(regStep, ['inc', 'dec']).ok, true);
    eq(Core.checkAnswer(regStep, ['dec', 'inc']).ok, false);
  });

  // =========================================================================
  // 4. fight.js
  // =========================================================================
  test('fight: 8 opponents & all 17 topics mapped', () => {
    eq(Fight.OPPONENTS.length, 8);
    eq(Fight.ANIM_MAX_MS, 900);
    eq(Fight.MOCK_BLUEPRINT.length, 10);
    Core.TOPICS.forEach(t => {
      const opp = Fight.opponentForTopic(t.id);
      ok(opp && opp.id !== 'mock', `topic ${t.id} maps to non-mock opponent`);
    });
  });

  test('fight: stepPace & windupMs bounds 5000-9000ms', () => {
    eq(Fight.stepPace({ kind: 'mc', prompt: 'Identify the rule' }), 'recall');
    eq(Fight.stepPace({ kind: 'mc', prompt: 'Differentiate sin(3x)' }), 'compute');
    eq(Fight.stepPace({ kind: 'num', prompt: 'Evaluate at x=2' }), 'compute');
    eq(Fight.stepPace({ kind: 'num', pace: 'recall', prompt: 'Explicit override' }), 'recall');

    eq(Fight.windupMs({ prompt: '' }), 5000, 'min 5000ms');
    eq(Fight.windupMs({ prompt: 'a'.repeat(500) }), 9000, 'max 9000ms');
    const mid = Fight.windupMs({ prompt: 'a'.repeat(100) });
    eq(mid, 6000);
  });

  test('fight: 3x3 Fight Card persists daily & prioritizes due topics', () => {
    const st = Core.defaultState();
    Core.recordProblemResult(st, { topic: 'lhop', clean: false, wrongCount: 2, now: '2026-10-01' });
    const card = Fight.buildFightCard(st, '2026-10-05');
    eq(card.rounds.length, 3);
    card.rounds.forEach(r => eq(r.length, 3));
    eq(card.rounds[0][0].topic, 'lhop', 'overdue topic prioritized first');
    const card2 = Fight.buildFightCard(st, '2026-10-05');
    eq(card2, card, 'persisted same day');
  });

  test('fight: Hit resets combo/style without XP loss; loot ONLY on correct', () => {
    const st = Core.defaultState();
    const r1 = Fight.recordFightStep(st, {
      opponentId: 'chain', topic: 'chain', pace: 'recall', correct: true, clean: true, now: '2026-10-10', rng: () => 0.01
    });
    eq(r1.outcome, 'dodge');
    eq(r1.combo, 1);
    ok(r1.style > 0);
    ok(r1.loot !== null, 'loot can drop on correct');
    const xpBeforeHit = st.xp;

    const rHit = Fight.recordFightStep(st, {
      opponentId: 'chain', topic: 'chain', pace: 'recall', correct: false, timedOut: false, now: '2026-10-10', rng: () => 0.0
    });
    eq(rHit.outcome, 'hit');
    eq(rHit.combo, 0, 'combo reset on hit');
    eq(rHit.style, 0, 'style reset on hit');
    eq(rHit.loot, null, 'no loot on hit');
    eq(st.xp, xpBeforeHit, 'no XP lost on hit');
  });

  test('fight: 1st-win unlocks + milestones (5 wins, 1 Fight Card, 12 wins)', () => {
    const st = Core.defaultState();
    const card = Fight.buildFightCard(st, '2026-10-10');
    const w1 = Fight.recordFightWin(st, 'chain', { cardRound: 0, cardSlot: 0 });
    ok(st.fight.unlockedMoves.includes('chain_uppercut'), '1st win unlocks sig move');
    ok(st.fight.unlockedGear.includes('crimson_gloves'), '1st win unlocks gear');
    ok(w1.newlyUnlocked.length >= 2);

    // Complete remaining 8 slots of the 3x3 Fight Card (total 9 wins -> hits 5-win milestone + Fight Card milestone!)
    let cardDone = false;
    for (let r = 0; r < 3; r++) {
      for (let s = 0; s < 3; s++) {
        if (r === 0 && s === 0) continue;
        const res = Fight.recordFightWin(st, card.rounds[r][s].opponentId, { cardRound: r, cardSlot: s });
        if (res.cardCompleted) cardDone = true;
      }
    }
    eq(cardDone, true, 'Fight Card completed');
    ok(st.fight.unlockedGear.includes('gold_gloves'), '5-win milestone gold_gloves');
    ok(st.fight.unlockedGear.includes('champ_belt'), '1-card milestone champ_belt');

    // 3 more wins -> 12 wins -> royal_headband
    Fight.recordFightWin(st, 'optim');
    Fight.recordFightWin(st, 'lhop');
    Fight.recordFightWin(st, 'integrals');
    eq(st.fight.totalWins, 12);
    ok(st.fight.unlockedGear.includes('royal_headband'), '12-win milestone royal_headband');
  });

  test('fight: Survey scoring & recordSurveyFinish', () => {
    const results = [
      { topic: 'lim', clean: true, wrongCount: 0, hintsUsed: 0, revealed: false },       // 1.0
      { topic: 'liminf', clean: true, wrongCount: 0, hintsUsed: 0, revealed: false },    // 1.0
      { topic: 'power', clean: false, wrongCount: 1, hintsUsed: 0, revealed: false },    // 0.5
      { topic: 'prodquot', clean: false, wrongCount: 0, hintsUsed: 1, revealed: false }, // 0.5
      { topic: 'chain', clean: false, wrongCount: 2, hintsUsed: 0, revealed: true },     // 0.0
      { topic: 'implicit', clean: true, wrongCount: 0, hintsUsed: 0, revealed: false },  // 1.0
      { topic: 'relrates', clean: true, wrongCount: 0, hintsUsed: 0, revealed: false },  // 1.0
      { topic: 'shapes', clean: true, wrongCount: 0, hintsUsed: 0, revealed: false },    // 1.0
      { topic: 'optim', clean: true, wrongCount: 0, hintsUsed: 0, revealed: false },     // 1.0
      { topic: 'defint', clean: true, wrongCount: 0, hintsUsed: 0, revealed: false }     // 1.0
    ];
    const sum = Fight.scoreSurvey(results);
    eq(sum.score, 8);
    eq(sum.max, 10);
    eq(sum.pct, 80);
    eq(sum.gradeLetter, 'B');
    ok(sum.weakTopics.includes('chain'), 'revealed topic in weakTopics');

    const st = Core.defaultState();
    Fight.recordSurveyFinish(st, sum, '2026-12-12');
    eq(st.fight.bestSurvey.score, 8);
    eq(st.fight.surveyHistory.length, 1);
  });

  // =========================================================================
  // 5. notebook.js
  // =========================================================================
  test('notebook: add, filter, resolve, clearResolved, cap 150, zero-PII exportMarkdown', () => {
    const st = Core.defaultState();
    const e1 = Notebook.addMistake(st, {
      topic: 'chain',
      title: 'Chain Rule Drill',
      prompt: 'Differentiate $\\sin(3x)$',
      stepPrompt: 'Inner derivative',
      userAnswer: '1',
      expected: '3',
      trap: 'Forgot inner derivative',
      explain: 'Multiply by d/dx(3x) = 3',
      workedSteps: ['Outer: cos(3x)', 'Inner: 3'],
      now: '2026-10-10'
    });
    const e2 = Notebook.addMistake(st, {
      topic: 'lhop',
      title: 'LHopital 0/0',
      prompt: 'Find $\\lim_{x\\to 0} \\frac{\\sin x}{x}$',
      userAnswer: '0',
      expected: '1',
      now: '2026-10-10'
    });
    eq(Notebook.listMistakes(st).length, 2);
    eq(Notebook.listMistakes(st, { topic: 'chain' }).length, 1);
    eq(Notebook.markResolved(st, e1.id), true);
    eq(Notebook.listMistakes(st, { resolved: true }).length, 1);
    eq(Notebook.listMistakes(st, { resolved: false }).length, 1);

    const md = Notebook.exportMarkdown(st);
    ok(md.includes('# MATH 138 Mistake Notebook'), 'markdown header');
    ok(md.includes('Chain Rule Drill') && md.includes('Forgot inner derivative'), 'contains entry details');
    ok(!/preston|student\s*id|@/i.test(md), 'zero PII in export');

    eq(Notebook.clearResolved(st), 1);
    eq(Notebook.listMistakes(st).length, 1);
    eq(Notebook.listMistakes(st)[0].id, e2.id);

    // Cap at 150
    for (let i = 0; i < 160; i++) {
      Notebook.addMistake(st, { topic: 'chain', title: 'M' + i });
    }
    eq(st.notebook.length, 150, 'capped at 150 entries');
  });

  return R.summary();
}

if (require.main === module) {
  const res = run();
  console.log(`[${res.name}] ${res.passed} passed, ${res.failed} failed`);
  res.failures.forEach(f => console.error('  FAIL:', f));
  process.exit(res.failed ? 1 : 0);
}

module.exports = { run };
