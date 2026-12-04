/* test/content-math-test.js — Fuzzes 17 topics × 3 levels × 50 seeds (2,550 problems)
   + 191 Stewart textbook exercises + 35 Exam-Pattern drills + Survey 10-Q blueprint
   + zero legacy discrete topics + zero PII across entire repo.
   Run standalone: node test/content-math-test.js */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const JS_DIR = path.join(ROOT, 'js');

global.window = global;
const Core = require(path.join(JS_DIR, 'core.js'));
const Fight = require(path.join(JS_DIR, 'fight.js'));
const Steps = require(path.join(JS_DIR, 'steps.js'));
const Engine = require(path.join(JS_DIR, 'engine.js'));
const Textbook = require(path.join(JS_DIR, 'textbook.js'));
const ExamPatterns = require(path.join(JS_DIR, 'exam-patterns.js'));
const FeedClips = require(path.join(JS_DIR, 'feed-clips.js'));

const VALID_TOPICS = new Set(Core.TOPICS.map(t => t.id));
const LEGACY_TOPICS = new Set(['sets', 'logic', 'counting', 'prob']);
const VALID_KINDS = new Set(['mc', 'num', 'dec', 'table', 'plot']);

function hasBadString(v) {
  if (typeof v !== 'string') return false;
  if (/\bNaN\b|\[object Object\]/.test(v)) return true;
  if (/\bundefined\b/.test(v) && !/\b(?:is|be|are|becomes?|remains?)\s+undefined\b/i.test(v)) return true;
  return false;
}

function buildCanonicalAndWrong(step) {
  if (step.kind === 'mc') {
    const right = step.answer;
    const wrong = (typeof right === 'number') ? ((right + 1) % step.choices.length) : '__wrong_choice__';
    return { right, wrong };
  }
  if (step.kind === 'num' || step.kind === 'dec') {
    const right = String(step.answer);
    const val = Core.parseMathValue(right);
    let wrong;
    if (Number.isFinite(val)) {
      wrong = String(val + 99.12345);
    } else {
      // Special string like DNE / inf / -inf
      wrong = right.toUpperCase() === 'DNE' ? '42' : 'DNE';
    }
    return { right, wrong };
  }
  if (step.kind === 'table') {
    const right = [];
    const wrong = [];
    let flipped = false;
    for (const row of step.table.rows) {
      for (const cell of row.cells) {
        if (cell.kind === 'text') continue;
        right.push(cell.answer);
        if (!flipped) {
          flipped = true;
          if (cell.kind === 'num') {
            const v = Core.parseMathValue(cell.answer);
            wrong.push(Number.isFinite(v) ? String(v + 77.7) : '999');
          } else if (cell.kind === 'sign') {
            wrong.push(String(cell.answer) === '+' ? '-' : '+');
          } else {
            const opts = cell.options || [];
            const alt = opts.find(o => String(o).toLowerCase() !== String(cell.answer).toLowerCase());
            wrong.push(alt !== undefined ? alt : '__wrong_pick__');
          }
        } else {
          wrong.push(cell.answer);
        }
      }
    }
    return { right, wrong };
  }
  if (step.kind === 'plot') {
    if (step.plot.mode === 'regions') {
      const right = step.plot.regions.map(r => r.answer);
      const wrong = right.slice();
      if (wrong.length) {
        const flip = { inc: 'dec', dec: 'inc', up: 'down', down: 'up' };
        wrong[0] = flip[wrong[0]] || '__wrong_reg__';
      }
      return { right, wrong };
    }
    if (step.plot.mode === 'points') {
      const right = step.plot.targets.map(t => [t.x, t.y]);
      const wrong = right.map(([x, y], i) => i === 0 ? [x + 50, y + 50] : [x, y]);
      return { right, wrong };
    }
  }
  return { right: null, wrong: null };
}

function validateProblem(p, label, errors) {
  if (!p || typeof p !== 'object') {
    errors.push(`${label}: problem is not an object`);
    return;
  }
  if (!p.id || typeof p.id !== 'string') errors.push(`${label}: missing id`);
  if (!VALID_TOPICS.has(p.topic)) errors.push(`${label}: invalid topic "${p.topic}"`);
  if (LEGACY_TOPICS.has(p.topic)) errors.push(`${label}: legacy discrete topic "${p.topic}"`);
  if (!p.prompt || typeof p.prompt !== 'string') errors.push(`${label}: missing prompt`);
  if (hasBadString(p.prompt) || hasBadString(p.title)) errors.push(`${label}: NaN/undefined in title/prompt`);
  if (!Array.isArray(p.steps) || p.steps.length === 0) {
    errors.push(`${label}: empty or missing steps`);
    return;
  }

  p.steps.forEach((s, si) => {
    const sl = `${label}.steps[${si}]`;
    if (!VALID_KINDS.has(s.kind)) {
      errors.push(`${sl}: invalid kind "${s.kind}"`);
      return;
    }
    if (!s.prompt || typeof s.prompt !== 'string' || hasBadString(s.prompt)) {
      errors.push(`${sl}: invalid prompt`);
    }
    if (!s.hint || hasBadString(s.hint)) errors.push(`${sl}: missing/bad hint`);
    if (!s.explain || hasBadString(s.explain)) errors.push(`${sl}: missing/bad explain`);
    if (s.trap && hasBadString(s.trap)) errors.push(`${sl}: bad trap`);

    if (s.kind === 'mc') {
      if (!Array.isArray(s.choices) || s.choices.length < 2 || s.choices.length > 4) {
        errors.push(`${sl}: MC must have 2-4 choices (got ${s.choices && s.choices.length})`);
        return;
      }
      const normSet = new Set(s.choices.map(c => String(c).trim()));
      if (normSet.size !== s.choices.length) errors.push(`${sl}: MC choices not unique: ${JSON.stringify(s.choices)}`);
      if (s.choices.some(c => hasBadString(String(c)))) errors.push(`${sl}: MC choice has NaN/undefined`);
      if (typeof s.answer !== 'number' || s.answer < 0 || s.answer >= s.choices.length) {
        errors.push(`${sl}: MC answer out of range: ${s.answer}`);
        return;
      }
    } else if (s.kind === 'table') {
      if (!s.table || !Array.isArray(s.table.headers) || !Array.isArray(s.table.rows) || !s.table.rows.length) {
        errors.push(`${sl}: invalid table structure`);
        return;
      }
    } else if (s.kind === 'plot') {
      if (!s.plot || (s.plot.mode !== 'points' && s.plot.mode !== 'regions')) {
        errors.push(`${sl}: invalid plot mode`);
        return;
      }
      if (s.plot.mode === 'points' && (!Array.isArray(s.plot.targets) || !s.plot.targets.length)) {
        errors.push(`${sl}: plot points missing targets`);
        return;
      }
      if (s.plot.mode === 'regions' && (!Array.isArray(s.plot.regions) || !s.plot.regions.length)) {
        errors.push(`${sl}: plot regions missing regions`);
        return;
      }
    } else {
      if (s.answer === undefined || s.answer === null || hasBadString(String(s.answer))) {
        errors.push(`${sl}: missing/bad num/dec answer`);
        return;
      }
    }

    const { right, wrong } = buildCanonicalAndWrong(s);
    const okRes = Core.checkAnswer(s, right);
    if (!okRes || !okRes.ok) {
      errors.push(`${sl}: canonical answer ${JSON.stringify(right)} failed checkAnswer`);
    }
    const badRes = Core.checkAnswer(s, wrong);
    if (badRes && badRes.ok) {
      errors.push(`${sl}: wrong answer ${JSON.stringify(wrong)} was accepted by checkAnswer`);
    }
  });
}

function collectFiles(dir, out) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (ent.name === '.git' || ent.name === 'node_modules') continue;
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) collectFiles(full, out);
    else if (/\.(html|css|js|md)$/i.test(ent.name)) out.push(full);
  }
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

  // 1. Fuzz 17 topics × 3 levels × 50 seeds = 2,550 generated problems
  test('fuzz: 17 topics × 3 levels × 50 seeds (2,550 generated problems)', () => {
    const errors = [];
    let count = 0;
    const topics = Core.TOPICS.map(t => t.id);
    for (const topic of topics) {
      for (let level = 1; level <= 3; level++) {
        for (let seed = 1; seed <= 50; seed++) {
          const p = Engine.generate(topic, level, seed * 1009 + level * 37);
          validateProblem(p, `gen(${topic},L${level},s${seed})`, errors);
          count++;
        }
      }
    }
    if (count !== 2550) throw new Error(`expected 2550 generated problems, got ${count}`);
    if (errors.length) {
      throw new Error(`${errors.length} errors (first 10):\n    ` + errors.slice(0, 10).join('\n    '));
    }
  });

  // 2. All 191 Stewart textbook exercises
  test('textbook: all 191 Stewart exercises valid & checkAnswer passes/rejects', () => {
    const all = Textbook.all();
    if (all.length !== 191) throw new Error(`expected 191 textbook exercises, got ${all.length}`);
    const errors = [];
    const seenIds = new Set();
    all.forEach((p, i) => {
      if (seenIds.has(p.id)) errors.push(`duplicate textbook id: ${p.id}`);
      seenIds.add(p.id);
      validateProblem(p, `textbook[${i}](${p.id})`, errors);
    });
    if (errors.length) {
      throw new Error(`${errors.length} errors (first 10):\n    ` + errors.slice(0, 10).join('\n    '));
    }
  });

  // 3. All 35 Exam-Pattern drills
  test('exam-patterns: all 35 drills valid & checkAnswer passes/rejects', () => {
    const all = ExamPatterns.all();
    if (all.length !== 35) throw new Error(`expected 35 exam-pattern drills, got ${all.length}`);
    const errors = [];
    const seenIds = new Set();
    all.forEach((p, i) => {
      if (seenIds.has(p.id)) errors.push(`duplicate exam-pattern id: ${p.id}`);
      seenIds.add(p.id);
      validateProblem(p, `exam-pattern[${i}](${p.id})`, errors);
    });
    if (errors.length) {
      throw new Error(`${errors.length} errors (first 10):\n    ` + errors.slice(0, 10).join('\n    '));
    }
  });

  // 4. Survey 10-Q blueprint across 10 seeds
  test('survey: 10-Q Mock Final blueprint matches MOCK_BLUEPRINT across 10 seeds', () => {
    const errors = [];
    for (let seed = 1; seed <= 10; seed++) {
      const qs = Engine.generateSurvey(seed * 7919);
      if (!Array.isArray(qs) || qs.length !== 10) {
        errors.push(`seed ${seed}: expected 10 questions, got ${qs && qs.length}`);
        continue;
      }
      qs.forEach((q, idx) => {
        if (q.topic !== Fight.MOCK_BLUEPRINT[idx]) {
          errors.push(`seed ${seed} Q${idx + 1}: expected topic ${Fight.MOCK_BLUEPRINT[idx]}, got ${q.topic}`);
        }
        validateProblem(q, `survey(s${seed},Q${idx + 1})`, errors);
      });
    }
    if (errors.length) {
      throw new Error(`${errors.length} errors (first 10):\n    ` + errors.slice(0, 10).join('\n    '));
    }
  });

  // 5. Verify interactive table and plot steps exist in content
  test('content: includes interactive table and plot steps', () => {
    let tables = 0, plotsPoints = 0, plotsRegions = 0;
    const pool = [
      ...Textbook.all(),
      ...ExamPatterns.all(),
      ...Core.TOPICS.map(t => Engine.generate(t.id, 2, 12345))
    ];
    for (const p of pool) {
      for (const s of p.steps) {
        if (s.kind === 'table') tables++;
        if (s.kind === 'plot' && s.plot.mode === 'points') plotsPoints++;
        if (s.kind === 'plot' && s.plot.mode === 'regions') plotsRegions++;
      }
    }
    if (tables < 1) throw new Error('expected at least 1 table step');
    if (plotsPoints < 1) throw new Error('expected at least 1 plot(points) step');
    if (plotsRegions < 1) throw new Error('expected at least 1 plot(regions) step');
  });

  // 6. Zero legacy discrete topics anywhere
  test('topics: zero legacy discrete topics (sets/logic/counting/prob)', () => {
    const engTopics = Engine.listTopics();
    for (const t of engTopics) {
      const id = typeof t === 'string' ? t : t.id;
      if (LEGACY_TOPICS.has(id)) throw new Error(`legacy topic in Engine: ${id}`);
    }
    for (const c of FeedClips) {
      if (LEGACY_TOPICS.has(c.topic)) throw new Error(`legacy topic in FeedClips: ${c.id} (${c.topic})`);
    }
  });

  // 7. Zero PII scan across all repo files (excluding test files themselves)
  test('privacy: zero PII strings across all app files', () => {
    const files = [];
    collectFiles(ROOT, files);
    // Patterns for real PII / student IDs / reference photo paths / emails
    const piiPatterns = [
      /reference-photos\//i,
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/,
      /\b\d{3}-\d{2}-\d{4}\b/,
      /\bU\d{8}\b/
    ];
    const hits = [];
    for (const f of files) {
      if (f.includes(`${path.sep}test${path.sep}`) || path.basename(f) === 'CONTRACT.md') continue;
      const text = fs.readFileSync(f, 'utf8');
      for (const rx of piiPatterns) {
        const m = text.match(rx);
        if (m) hits.push(`${path.relative(ROOT, f)}: matched ${rx} -> "${m[0]}"`);
      }
    }
    if (hits.length) throw new Error('PII matches found:\n    ' + hits.join('\n    '));
  });

  return { name: 'content-math-test', passed, failed, failures };
}

if (require.main === module) {
  const res = run();
  console.log(`[${res.name}] ${res.passed} passed, ${res.failed} failed`);
  res.failures.forEach(f => console.error('  FAIL:', f));
  process.exit(res.failed ? 1 : 0);
}

module.exports = { run };
