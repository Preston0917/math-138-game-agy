/* test/feed-test.js — Validates all 76+ Feed clips via M138ClipLib.validateAll
   and exhaustively tests M138FeedCore (World rotation, Weak Spot weights, sqrt Easy flattening,
   Free Skip + REVIEW_GAP=4, swipe-back progress restore, Easy mode triggers, .lite battery mode,
   shared m138game.v1 sync).
   Run standalone: node test/feed-test.js */
'use strict';

const path = require('path');
const JS_DIR = path.join(__dirname, '..', 'js');

global.window = global;
const Core = require(path.join(JS_DIR, 'core.js'));
const Items = require(path.join(JS_DIR, 'items.js'));
const Fight = require(path.join(JS_DIR, 'fight.js'));
const Worlds = require(path.join(JS_DIR, 'worlds.js'));
const ClipLib = require(path.join(JS_DIR, 'clip-lib.js'));
const FeedClips = require(path.join(JS_DIR, 'feed-clips.js'));
const FeedCore = require(path.join(JS_DIR, 'feed-core.js'));

function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function run() {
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
  function ok(c, m) { if (!c) throw new Error(m || 'assertion failed'); }
  function eq(a, b, m) {
    if (a !== b) throw new Error(`${m ? m + ': ' : ''}expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
  }

  // 1. Validate all 76+ clips
  test('clip-lib: validateAll(M138FeedClips) passes with 0 errors, >=76 clips, 17 topics, 7 worlds', () => {
    ok(Array.isArray(FeedClips) && FeedClips.length >= 76, `expected >= 76 clips, got ${FeedClips.length}`);
    const report = ClipLib.validateAll(FeedClips);
    if (report.errors && report.errors.length) {
      throw new Error(`${report.errors.length} clip validation errors:\n    ` + report.errors.slice(0, 10).join('\n    '));
    }
    const topicsCovered = new Set(FeedClips.map(c => c.topic));
    const worldsCovered = new Set(FeedClips.map(c => c.world));
    eq(topicsCovered.size, 17, 'all 17 topics covered');
    eq(worldsCovered.size, 7, 'all 7 worlds covered');
    Core.TOPICS.forEach(t => ok(topicsCovered.has(t.id), `topic ${t.id} missing from clips`));
    Worlds.WORLD_IDS.forEach(w => ok(worldsCovered.has(w), `world ${w} missing from clips`));
  });

  // 2. Banned-IP rejection
  test('clip-lib: rejects banned IP terms in clip text', () => {
    const sample = JSON.parse(JSON.stringify(FeedClips[0]));
    sample.id = 'banned_ip_test';
    sample.hook = 'Mickey Mouse takes the derivative of x^2';
    const res = ClipLib.validateClip(sample);
    const errs = Array.isArray(res) ? res : (res && res.errors) || [];
    ok((res && res.ok === false) && errs.length > 0 && errs.some(e => /banned|ip/i.test(e)), 'banned IP rejected: ' + JSON.stringify(res));
  });

  // 3. Strict World rotation on every swipe
  test('feed-core: strict World rotation on every swipe across 60 swipes', () => {
    const fs = FeedCore.defaultFeed();
    const S = Core.defaultState();
    const sess = FeedCore.newSession(1000000);
    const rng = makeRng(42);
    const byId = {};
    FeedClips.forEach(c => { byId[c.id] = c; });

    let prevWorld = null;
    for (let i = 0; i < 60; i++) {
      const info = FeedCore.next(FeedClips, sess, fs, S, { rng, now: 1000000 + i * 5000, today: '2026-10-10', C: Core });
      const clip = byId[info.id];
      ok(clip, 'picked valid clip');
      if (prevWorld !== null) {
        ok(clip.world !== prevWorld, `swipe ${i}: world repeated (${clip.world})`);
      }
      prevWorld = clip.world;
    }
  });

  // 4. Weak Spot weights & sqrt Easy flattening
  test('feed-core: Weak Spot weights favor misses & due topics; Easy applies sqrt flattening', () => {
    const fs = FeedCore.defaultFeed();
    const S = Core.defaultState();
    fs.topics.chain = { steps: 10, misses: 9, skips: 0, done: 0 };
    fs.topics.power = { steps: 10, misses: 0, skips: 0, done: 5 };
    Core.recordProblemResult(S, { topic: 'lhop', clean: false, wrongCount: 2, now: '2026-10-01' });

    const normal = FeedCore.topicWeights(fs, S, ['chain', 'power', 'lhop'], { easy: false, today: '2026-10-05', C: Core });
    const easy = FeedCore.topicWeights(fs, S, ['chain', 'power', 'lhop'], { easy: true, today: '2026-10-05', C: Core });
    const mapN = Object.fromEntries(normal.map(w => [w.topic, w]));
    const mapE = Object.fromEntries(easy.map(w => [w.topic, w]));

    ok(mapN.chain.weight > mapN.power.weight, 'high-miss chain outweighs clean power');
    ok(mapN.lhop.due === true, 'lhop marked due');
    ok(Math.abs(mapE.chain.weight - Math.sqrt(mapN.chain.raw)) < 1e-9, 'Easy weight is sqrt(raw)');
    const ratioNormal = mapN.chain.weight / mapN.power.weight;
    const ratioEasy = mapE.chain.weight / mapE.power.weight;
    ok(ratioEasy < ratioNormal, 'Easy mode flattens weight ratio');
  });

  // 5. Free Skip + REVIEW_GAP=4 return + swipe-back progress restore
  test('feed-core: Free Skip returns after REVIEW_GAP=4 & swipe-back restores progress', () => {
    eq(FeedCore.REVIEW_GAP, 4);
    const fs = FeedCore.defaultFeed();
    const S = Core.defaultState();
    const sess = FeedCore.newSession(1000);
    const rng = makeRng(7);
    const byId = {};
    FeedClips.forEach(c => { byId[c.id] = c; });

    // Clip 0: swipe away without finishing -> free skip recorded
    const c0 = FeedCore.next(FeedClips, sess, fs, S, { rng, now: 2000, today: '2026-10-10', C: Core });
    const clip0 = byId[c0.id];
    // Give clip0 a hint so we can check progress restoration later
    FeedCore.hint(sess, clip0);
    const hintsBefore = FeedCore.progressOf(sess, clip0).ss[0].hints;
    eq(hintsBefore, 1);

    // Swipe forward 1 -> clip0 is skipped
    FeedCore.next(FeedClips, sess, fs, S, { rng, now: 3000, today: '2026-10-10', C: Core });
    eq(fs.totals.skips, 1, 'skip counted');
    ok(sess.skipped.some(x => x.id === c0.id), 'clip0 in skipped queue');

    // Swipe back -> exact clip0 and hint progress restored!
    const backId = FeedCore.back(sess);
    eq(backId, c0.id, 'back returns to clip0');
    eq(FeedCore.progressOf(sess, clip0).ss[0].hints, 1, 'step progress preserved on swipe-back');

    // Advance forward past REVIEW_GAP clips until skipped clip circles back
    let returned = false;
    for (let i = 0; i < 10; i++) {
      const info = FeedCore.next(FeedClips, sess, fs, S, { rng, now: 4000 + i * 1000, today: '2026-10-10', C: Core });
      if (info.id === c0.id && info.reason === 'review') {
        returned = true;
        break;
      }
    }
    ok(returned, 'skipped clip circled back with reason=review after REVIEW_GAP');
  });

  // 6. Easy Mode triggers (late night, lying down >= 4s, missStreak >= 3 + 2-correct recovery, slow > 45min, manual)
  test('feed-core: all Easy Mode triggers & 2-correct recovery', () => {
    const sess = FeedCore.newSession(0);
    // Daytime, upright, fresh
    eq(FeedCore.easyMode(sess, 60000, 14).on, false);

    // Late night 23:00–05:00
    eq(FeedCore.easyMode(sess, 60000, 23).on, true, '23:00 triggers Easy');
    eq(FeedCore.easyMode(sess, 60000, 3).on, true, '03:00 triggers Easy');
    eq(FeedCore.easyMode(sess, 60000, 5).on, false, '05:00 does not trigger Easy');

    // Lying down >= 4s
    FeedCore.noteOrientation(sess.sig, 5, 0, 1000);
    eq(sess.sig.lying, false, 'not lying at 0ms');
    FeedCore.noteOrientation(sess.sig, 5, 0, 4999);
    eq(sess.sig.lying, false, 'not lying at 3999ms');
    FeedCore.noteOrientation(sess.sig, 5, 0, 5000);
    eq(sess.sig.lying, true, 'lying at 4000ms');
    eq(FeedCore.easyMode(sess, 5000, 14).on, true, 'lying triggers Easy');
    FeedCore.noteOrientation(sess.sig, 60, 0, 6000);
    eq(sess.sig.lying, false, 'upright clears lying');

    // Slow > 45 min
    const slowSess = FeedCore.newSession(0);
    // 10 fast baseline speeds (3000ms) + 5 slow recent speeds (6000ms > 1.6 * 3000)
    slowSess.sig.speeds = [
      3000, 3000, 3000, 3000, 3000, 3000, 3000, 3000, 3000, 3000,
      6000, 6000, 6000, 6000, 6000
    ];
    eq(FeedCore.easyMode(slowSess, 30 * 60000, 14).on, false, 'not slow before 45 min');
    eq(FeedCore.easyMode(slowSess, 46 * 60000, 14).on, true, 'slow after 45 min triggers Easy');

    // Manual toggle
    FeedCore.toggleManualEasy(sess, true);
    eq(FeedCore.easyMode(sess, 60000, 14).on, true, 'manual toggle on');
    FeedCore.toggleManualEasy(sess, false);
    eq(FeedCore.easyMode(sess, 60000, 14).on, false, 'manual toggle off');

    // missStreak >= 3 triggers rescue, 2 correct answers recover
    const fs = FeedCore.defaultFeed();
    const S = Core.defaultState();
    const s2 = FeedCore.newSession(1000);
    const clip = FeedClips.find(c => c.problem.steps.length >= 2 && c.problem.steps[0].kind === 'mc') || FeedClips[0];
    const step0 = clip.problem.steps[0];
    const wrong0 = step0.kind === 'mc' ? ((step0.answer + 1) % step0.choices.length) : '999999';
    const right0 = step0.answer;

    FeedCore.answer(s2, fs, clip, wrong0, { C: Core, F: Fight, S }, 2000);
    FeedCore.answer(s2, fs, clip, wrong0, { C: Core, F: Fight, S }, 3000);
    eq(s2.sig.rescue, false, '2 misses not rescue yet');
    FeedCore.answer(s2, fs, clip, wrong0, { C: Core, F: Fight, S }, 4000);
    eq(s2.sig.rescue, true, '3 misses activates rescue Easy Mode');
    eq(FeedCore.easyMode(s2, 4000, 14).on, true);

    // 2 correct answers recover rescue
    FeedCore.answer(s2, fs, clip, right0, { C: Core, F: Fight, S }, 5000);
    eq(s2.sig.rescue, true, '1 correct not recovered yet');
    const step1 = clip.problem.steps[1];
    const right1 = step1.answer;
    FeedCore.answer(s2, fs, clip, right1, { C: Core, F: Fight, S }, 6000);
    eq(s2.sig.rescue, false, '2 correct answers clear rescue Easy Mode');
  });

  // 7. Battery .lite mode
  test('feed-core: lite battery mode (<=20% & not charging)', () => {
    eq(FeedCore.lite({ battery: { level: 0.20, charging: false } }), true);
    eq(FeedCore.lite({ battery: { level: 0.15, charging: true } }), false);
    eq(FeedCore.lite({ battery: { level: 0.50, charging: false } }), false);
    eq(FeedCore.lite({ battery: null }), false);
  });

  // 8. Shared m138game.v1 sync
  test('feed-core: syncStepToShared & syncClipDoneToShared sync into shared M138Core state', () => {
    const fs = FeedCore.defaultFeed();
    const S = Core.defaultState();
    const sess = FeedCore.newSession(1000);
    const clip = FeedClips[0];
    let lastRes = null;
    for (let i = 0; i < clip.problem.steps.length; i++) {
      const step = clip.problem.steps[i];
      lastRes = FeedCore.answer(sess, fs, clip, step.answer, { C: Core, F: Fight, S }, 2000 + i * 1000);
      ok(lastRes.correct === true, `step ${i} canonical clip answer accepted`);
      FeedCore.syncStepToShared(S, clip, lastRes, Core, '2026-10-12');
    }
    ok(lastRes.finished === true, 'clip finished');
    FeedCore.syncClipDoneToShared(S, clip, FeedCore.progressOf(sess, clip), Core, '2026-10-12');
    eq(sess.solvedSteps, clip.problem.steps.length, 'session solvedSteps incremented');
    eq(S.day.steps, clip.problem.steps.length, 'shared M138Core daily steps incremented');
    ok(S.xp > 0, 'shared M138Core XP incremented');
    eq(S.topics[clip.topic].seen, 1, 'shared M138Core topic Leitner updated');
  });

  return { name: 'feed-test', passed, failed, failures };
}

if (require.main === module) {
  const res = run();
  console.log(`[${res.name}] ${res.passed} passed, ${res.failed} failed`);
  res.failures.forEach(f => console.error('  FAIL:', f));
  process.exit(res.failed ? 1 : 0);
}

module.exports = { run };
