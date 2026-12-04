/* MATH 138 Feed — Strict Deterministic Clip Validator, Schema Checker,
   Banned-IP Enforcer, and Code Math Re-Solver (ZERO eval/Function).
   Classic IIFE attaching window.M138ClipLib (+ CommonJS export). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.M138ClipLib = factory(root);
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';

  var LIMITS = {
    questionMsMax: 3000,
    payoffMsMax: 800,
    finaleMsMax: 1000,
    minCast: 2,
    maxCast: 4,
    minSteps: 1,
    maxSteps: 8,
    shortSteps: 3
  };

  var VALID_WORLDS = ['neon', 'ink', 'reef', 'pixel', 'mesa', 'orbit', 'fruit'];

  var VALID_TOPICS = [
    'chain', 'relrates', 'shapes', 'maxmin', 'optim', 'lhop',
    'lim', 'liminf', 'prodquot', 'posvel', 'implicit', 'trig',
    'logder', 'antider', 'riemann', 'defint', 'power'
  ];

  // Licensed characters/franchises that must never appear in any clip
  var BANNED_IP = [
    'batman', 'gotham', 'superman', 'spider-?man', 'marvel comics', 'avengers',
    'mario', 'luigi', 'bowser', 'princess peach', 'nintendo', 'zelda', 'pokemon',
    'pok[eé]mon', 'pikachu', 'sonic the hedgehog', 'minecraft', 'fortnite',
    'disney', 'pixar', 'mickey', 'star wars', 'jedi', 'darth', 'harry potter',
    'hogwarts', 'naruto', 'goku', 'dragon ball', 'love island', 'shrek',
    'barbie', 'transformers', 'kirby', 'master chief', 'spongebob', 'simpsons'
  ];
  var BANNED_RE = new RegExp('\\b(' + BANNED_IP.join('|') + ')\\b', 'i');

  // ---------- Safe Deterministic Recursive-Descent Math Evaluator (NO eval) ----------
  function tokenize(expr) {
    var s = String(expr || '')
      .replace(/−/g, '-')
      .replace(/π/g, 'pi')
      .replace(/×/g, '*')
      .replace(/·/g, '*')
      .replace(/÷/g, '/')
      .trim();
    var tokens = [], i = 0;
    while (i < s.length) {
      var ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        var j = i;
        while (j < s.length && /[0-9.]/.test(s[j])) j++;
        if (j < s.length && (s[j] === 'e' || s[j] === 'E') && /[+-0-9]/.test(s[j + 1] || '')) {
          j++;
          if (s[j] === '+' || s[j] === '-') j++;
          while (j < s.length && /[0-9]/.test(s[j])) j++;
        }
        tokens.push({ t: 'num', v: parseFloat(s.slice(i, j)) });
        i = j;
        continue;
      }
      if (/[a-zA-Z_]/.test(ch)) {
        var k = i;
        while (k < s.length && /[a-zA-Z0-9_]/.test(s[k])) k++;
        tokens.push({ t: 'id', v: s.slice(i, k) });
        i = k;
        continue;
      }
      if ('+-*/^(),'.indexOf(ch) >= 0) {
        tokens.push({ t: 'op', v: ch });
        i++;
        continue;
      }
      throw new Error('Unexpected character "' + ch + '" in "' + expr + '"');
    }
    return tokens;
  }

  var FUNCS = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    sec: function (x) { return 1 / Math.cos(x); },
    csc: function (x) { return 1 / Math.sin(x); },
    cot: function (x) { return 1 / Math.tan(x); },
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    ln: Math.log,
    log: Math.log,
    log10: function (x) { return Math.log(x) / Math.LN10; },
    exp: Math.exp,
    sqrt: Math.sqrt,
    cbrt: function (x) { return x < 0 ? -Math.pow(-x, 1 / 3) : Math.pow(x, 1 / 3); },
    abs: Math.abs
  };

  function evalExpr(expr, vars) {
    if (typeof expr === 'number') return expr;
    var raw = String(expr || '').trim();
    if (!raw) return NaN;
    if (/^\+?inf(inity)?$/i.test(raw)) return Infinity;
    if (/^-inf(inity)?$/i.test(raw)) return -Infinity;

    var tokens = tokenize(raw);
    var pos = 0;
    var env = Object.assign({ pi: Math.PI, e: Math.E }, vars || {});

    function peek() { return tokens[pos]; }
    function take() { return tokens[pos++]; }

    function parseAdd() {
      var left = parseMul();
      while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        var op = take().v;
        var right = parseMul();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseMul() {
      var left = parseUnary();
      while (peek()) {
        if (peek().t === 'op' && (peek().v === '*' || peek().v === '/')) {
          var op = take().v;
          var right = parseUnary();
          left = op === '*' ? left * right : left / right;
        } else if (peek().t === 'id' || (peek().t === 'op' && peek().v === '(')) {
          // Implicit multiplication like 2pi or 3x or 2(x+1)
          left = left * parseUnary();
        } else {
          break;
        }
      }
      return left;
    }

    function parseUnary() {
      if (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        var op = take().v;
        var v = parseUnary();
        return op === '-' ? -v : v;
      }
      return parsePow();
    }

    function parsePow() {
      var base = parsePrimary();
      if (peek() && peek().t === 'op' && peek().v === '^') {
        take();
        var exp = parseUnary();
        return Math.pow(base, exp);
      }
      return base;
    }

    function parsePrimary() {
      var tok = peek();
      if (!tok) throw new Error('Unexpected end of expression');
      if (tok.t === 'num') { take(); return tok.v; }
      if (tok.t === 'op' && tok.v === '(') {
        take();
        var v = parseAdd();
        if (!peek() || peek().t !== 'op' || peek().v !== ')') throw new Error('Missing )');
        take();
        return v;
      }
      if (tok.t === 'id') {
        take();
        var name = tok.v;
        if (FUNCS[name] && peek() && peek().t === 'op' && peek().v === '(') {
          take();
          var arg = parseAdd();
          if (!peek() || peek().t !== 'op' || peek().v !== ')') throw new Error('Missing ) after ' + name);
          take();
          return FUNCS[name](arg);
        }
        if (name in env) return env[name];
        throw new Error('Unknown identifier: ' + name);
      }
      throw new Error('Unexpected token: ' + tok.v);
    }

    var result = parseAdd();
    if (pos !== tokens.length) throw new Error('Trailing tokens in "' + expr + '"');
    return result;
  }

  function parseMathValue(input) {
    if (typeof input === 'number') return input;
    var s = String(input == null ? '' : input).trim();
    if (!s) return NaN;
    try {
      return evalExpr(s, {});
    } catch (e) {
      return NaN;
    }
  }

  // ---------- Numerical Verification Engine ----------
  function checkSpec(spec, expected) {
    if (!spec || typeof spec !== 'object') return 'missing verify spec';
    var tol = spec.tol || 1e-4;
    var vName = spec.varName || 'x';
    function f(x) {
      var vars = Object.assign({}, spec.vars || {});
      vars[vName] = x;
      return evalExpr(spec.fn, vars);
    }

    try {
      if (spec.kind === 'eval') {
        var got = evalExpr(spec.expr, spec.vars || {});
        if (!isFinite(got) || !isFinite(expected)) {
          return got === expected ? '' : 'expected ' + expected + ' but eval gave ' + got;
        }
        return Math.abs(got - expected) <= tol ? '' : 'eval=' + got + ' vs answer=' + expected;
      }
      if (spec.kind === 'deriv') {
        var h = spec.h || 1e-5;
        var d = (f(spec.x + h) - f(spec.x - h)) / (2 * h);
        return Math.abs(d - expected) <= Math.max(tol, 1e-3 * Math.abs(expected)) ? '' : 'deriv=' + d + ' vs answer=' + expected;
      }
      if (spec.kind === 'deriv2') {
        var h2 = spec.h || 1e-4;
        var d2 = (f(spec.x + h2) - 2 * f(spec.x) + f(spec.x - h2)) / (h2 * h2);
        return Math.abs(d2 - expected) <= Math.max(tol, 1e-2 * Math.abs(expected)) ? '' : 'deriv2=' + d2 + ' vs answer=' + expected;
      }
      if (spec.kind === 'limit') {
        var eps = spec.eps || 1e-6;
        var vL = f(spec.x - eps), vR = f(spec.x + eps);
        var val = spec.side === 'left' ? vL : spec.side === 'right' ? vR : (vL + vR) / 2;
        if (spec.side !== 'left' && spec.side !== 'right' && Math.abs(vL - vR) > 1e-2) {
          return 'left/right limit mismatch (' + vL + ' vs ' + vR + ')';
        }
        return Math.abs(val - expected) <= Math.max(tol, 1e-3 * Math.abs(expected)) ? '' : 'limit=' + val + ' vs answer=' + expected;
      }
      if (spec.kind === 'liminf') {
        var big = spec.dir === '-' ? -1e5 : 1e5;
        var vInf = f(big);
        return Math.abs(vInf - expected) <= Math.max(tol, 1e-2) ? '' : 'liminf=' + vInf + ' vs answer=' + expected;
      }
      if (spec.kind === 'integral') {
        var n = spec.n || 200;
        if (n % 2 !== 0) n++;
        var a = spec.a, b = spec.b, dx = (b - a) / n;
        var sum = f(a) + f(b);
        for (var i = 1; i < n; i++) {
          sum += (i % 2 === 0 ? 2 : 4) * f(a + i * dx);
        }
        var area = sum * dx / 3;
        return Math.abs(area - expected) <= Math.max(tol, 1e-3 * Math.abs(expected)) ? '' : 'integral=' + area + ' vs answer=' + expected;
      }
      if (spec.kind === 'riemann') {
        var rn = spec.n, ra = spec.a, rb = spec.b, rdx = (rb - ra) / rn, rsum = 0;
        for (var ri = 0; ri < rn; ri++) {
          var rx = spec.mode === 'left' ? ra + ri * rdx
            : spec.mode === 'right' ? ra + (ri + 1) * rdx
              : ra + (ri + 0.5) * rdx;
          rsum += f(rx);
        }
        var rest = rsum * rdx;
        return Math.abs(rest - expected) <= Math.max(tol, 1e-3 * Math.abs(expected)) ? '' : 'riemann=' + rest + ' vs answer=' + expected;
      }
      if (spec.kind === 'root') {
        var rval = f(expected);
        return Math.abs(rval) <= Math.max(tol, 1e-4) ? '' : 'f(' + expected + ')=' + rval + ' ≠ 0';
      }
      if (spec.kind === 'equiv') {
        var pts = spec.pts || [0.37, 1.13, 2.41];
        for (var pi = 0; pi < pts.length; pi++) {
          var pv = {}; pv[vName] = pts[pi];
          var va = evalExpr(spec.a, pv);
          var vb = evalExpr(spec.b, pv);
          if (Math.abs(va - vb) > Math.max(tol, 1e-3 * Math.abs(va))) {
            return 'equiv mismatch at ' + vName + '=' + pts[pi] + ': ' + va + ' vs ' + vb;
          }
        }
        return '';
      }
      if (spec.kind === 'derivEquiv') {
        var dpts = spec.pts || [0.43, 1.17, 2.09];
        var dh = spec.h || 1e-5;
        for (var di = 0; di < dpts.length; di++) {
          var xx = dpts[di];
          var dv = {}; dv[vName] = xx;
          var numD = (f(xx + dh) - f(xx - dh)) / (2 * dh);
          var symD = evalExpr(spec.derivExpr, dv);
          if (Math.abs(numD - symD) > Math.max(1e-3, 1e-2 * Math.abs(numD))) {
            return 'derivEquiv mismatch at ' + vName + '=' + xx + ': num=' + numD + ' vs sym=' + symD;
          }
        }
        return '';
      }
      if (spec.kind === 'antiderEquiv') {
        var apts = spec.pts || [0.51, 1.29, 2.17];
        var ah = spec.h || 1e-5;
        for (var ai = 0; ai < apts.length; ai++) {
          var ax = apts[ai];
          var av1 = {}; av1[vName] = ax + ah;
          var av2 = {}; av2[vName] = ax - ah;
          var av0 = {}; av0[vName] = ax;
          var numF = (evalExpr(spec.F, av1) - evalExpr(spec.F, av2)) / (2 * ah);
          var origF = evalExpr(spec.f, av0);
          if (Math.abs(numF - origF) > Math.max(1e-3, 1e-2 * Math.abs(origF))) {
            return 'antiderEquiv mismatch at ' + vName + '=' + ax + ': F\'=' + numF + ' vs f=' + origF;
          }
        }
        return '';
      }
      return 'unknown verify kind: ' + spec.kind;
    } catch (err) {
      return 'verify error: ' + err.message;
    }
  }

  function allText(clip) {
    var out = [];
    (function walk(v) {
      if (typeof v === 'string') out.push(v);
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') {
        Object.keys(v).forEach(function (k) {
          if (k !== 'curve' && k !== 'pts') walk(v[k]);
        });
      }
    })(clip);
    return out.join('\n');
  }

  function normalizeClip(clip) {
    if (!clip || !clip.problem || !Array.isArray(clip.problem.steps)) return clip;
    clip.short = clip.problem.steps.length <= LIMITS.shortSteps;
    return clip;
  }

  function getWorldCastIds(worldId) {
    var W = (root && root.M138Worlds) || (typeof require === 'function' ? (function () { try { return require('./worlds.js'); } catch (e) { return null; } })() : null);
    if (!W || !W.worldById) return null;
    var w = W.worldById(worldId);
    return w ? w.cast.map(function (c) { return c.id; }) : null;
  }

  function verifyClipMath(clip) {
    var errors = [], checks = 0;
    var steps = clip && clip.problem && Array.isArray(clip.problem.steps) ? clip.problem.steps : [];
    steps.forEach(function (s, i) {
      var label = 'step ' + (i + 1) + ' (' + s.kind + ')';
      if (!s.prompt || !String(s.prompt).trim()) errors.push(label + ': missing prompt');
      if (!s.hint || !String(s.hint).trim()) errors.push(label + ': missing hint');
      if (!s.explain || !String(s.explain).trim()) errors.push(label + ': missing explain');

      if (s.kind === 'mc') {
        var ch = s.choices || [];
        var seen = {};
        ch.forEach(function (c) { seen[c] = true; });
        if (ch.length < 2 || Object.keys(seen).length !== ch.length) {
          errors.push(label + ': needs 2+ distinct choices');
        }
        if (typeof s.answer !== 'number' || s.answer < 0 || s.answer >= ch.length || Math.floor(s.answer) !== s.answer) {
          errors.push(label + ': mc answer index out of range');
        }
        if (s.verify) {
          var mcExp = s.verify.expected !== undefined ? parseMathValue(s.verify.expected) : NaN;
          var mcErr = checkSpec(s.verify, mcExp);
          checks++;
          if (mcErr) errors.push(label + ': ' + mcErr);
        }
      } else if (s.kind === 'num' || s.kind === 'dec') {
        var val = parseMathValue(s.answer);
        if (!isFinite(val)) {
          errors.push(label + ': non-numeric answer "' + s.answer + '"');
        } else if (!s.verify) {
          errors.push(label + ': numeric step missing verify spec');
        } else {
          var nErr = checkSpec(s.verify, val);
          checks++;
          if (nErr) errors.push(label + ': ' + nErr);
        }
      } else {
        errors.push(label + ': unsupported step kind "' + s.kind + '"');
      }
    });
    if (checks === 0) errors.push('clip has zero code-verified math steps');
    return { ok: errors.length === 0, errors: errors, checks: checks };
  }

  function validateClip(clip) {
    var errors = [];
    if (!clip || typeof clip !== 'object') return { ok: false, errors: ['clip is not an object'], checks: 0 };

    if (!clip.id || typeof clip.id !== 'string') errors.push('missing id');
    if (VALID_WORLDS.indexOf(clip.world) < 0) errors.push('invalid world "' + clip.world + '"');
    if (VALID_TOPICS.indexOf(clip.topic) < 0) errors.push('invalid topic "' + clip.topic + '"');
    if (clip.verified !== true) errors.push('clip must have verified: true');

    // Cast check: 2-4 characters from that world
    var worldCastIds = getWorldCastIds(clip.world);
    if (!Array.isArray(clip.cast) || clip.cast.length < LIMITS.minCast || clip.cast.length > LIMITS.maxCast) {
      errors.push('cast must have ' + LIMITS.minCast + '–' + LIMITS.maxCast + ' characters');
    } else {
      clip.cast.forEach(function (c) {
        if (!c || !c.id || !c.name || !c.shape || !c.color) errors.push('cast member missing id/name/shape/color');
        if (worldCastIds && worldCastIds.indexOf(c.id) < 0) {
          errors.push('cast member "' + c.id + '" does not belong to world "' + clip.world + '"');
        }
      });
    }

    // Steps check
    var steps = clip.problem && Array.isArray(clip.problem.steps) ? clip.problem.steps : [];
    if (steps.length < LIMITS.minSteps || steps.length > LIMITS.maxSteps) {
      errors.push('steps must be ' + LIMITS.minSteps + '–' + LIMITS.maxSteps + ' (got ' + steps.length + ')');
    }
    var expectedShort = steps.length <= LIMITS.shortSteps;
    if (clip.short !== undefined && Boolean(clip.short) !== expectedShort) {
      errors.push('clip.short should be ' + expectedShort + ' for ' + steps.length + ' steps');
    }

    // Beats check
    var b = clip.beats || {};
    if (!b.hook || b.hook.t !== 0 || !b.hook.text) {
      errors.push('hook must open on conflict at t = 0 with text');
    }
    var qMs = b.questionMs !== undefined ? b.questionMs : b.questionAt;
    if (!(typeof qMs === 'number' && qMs >= 0 && qMs <= LIMITS.questionMsMax)) {
      errors.push('questionMs must be 0–' + LIMITS.questionMsMax + ' (got ' + qMs + ')');
    }
    if (!Array.isArray(b.payoffs) || b.payoffs.length !== steps.length) {
      errors.push('payoffs must have exactly 1 entry per step (' + steps.length + ')');
    } else {
      b.payoffs.forEach(function (p, i) {
        if (!p || !p.text) errors.push('payoff ' + (i + 1) + ' missing text');
        if (!(typeof p.ms === 'number' && p.ms > 0 && p.ms <= LIMITS.payoffMsMax)) {
          errors.push('payoff ' + (i + 1) + ' ms must be 1–' + LIMITS.payoffMsMax + ' (got ' + (p && p.ms) + ')');
        }
      });
    }
    if (!b.finale || !b.finale.text || !(typeof b.finale.ms === 'number' && b.finale.ms > 0 && b.finale.ms <= LIMITS.finaleMsMax)) {
      errors.push('finale must have text and ms <= ' + LIMITS.finaleMsMax);
    }
    var mb = b.missBeat || b.miss;
    if (!mb || !(typeof mb === 'string' ? mb.trim() : mb.text)) {
      errors.push('missBeat must be non-empty so story continues on miss');
    }
    var ch = b.cliffhanger;
    if (!ch || !(typeof ch === 'string' ? ch.trim() : ch.text)) {
      errors.push('cliffhanger must be non-empty');
    }

    // Banned IP check
    var ipMatch = BANNED_RE.exec(allText(clip));
    if (ipMatch) errors.push('banned licensed IP term "' + ipMatch[1] + '"');

    // Math re-solve check
    var mathRes = verifyClipMath(clip);
    errors = errors.concat(mathRes.errors);

    return { ok: errors.length === 0, errors: errors, checks: mathRes.checks };
  }

  function validateAll(clips) {
    var results = [], failed = [], seenIds = {}, topicCounts = {}, worldCounts = {}, totalChecks = 0;
    VALID_TOPICS.forEach(function (t) { topicCounts[t] = 0; });
    VALID_WORLDS.forEach(function (w) { worldCounts[w] = 0; });

    (clips || []).forEach(function (clip, idx) {
      var r = validateClip(clip);
      if (clip && clip.id) {
        if (seenIds[clip.id]) {
          r.ok = false;
          r.errors.push('duplicate clip id "' + clip.id + '"');
        }
        seenIds[clip.id] = true;
      }
      if (clip && topicCounts[clip.topic] !== undefined) topicCounts[clip.topic]++;
      if (clip && worldCounts[clip.world] !== undefined) worldCounts[clip.world]++;
      totalChecks += r.checks;
      results.push({ id: clip ? clip.id : ('#' + idx), ok: r.ok, errors: r.errors, checks: r.checks });
      if (!r.ok) failed.push({ id: clip ? clip.id : ('#' + idx), errors: r.errors });
    });

    var missingTopics = VALID_TOPICS.filter(function (t) { return topicCounts[t] === 0; });
    var missingWorlds = VALID_WORLDS.filter(function (w) { return worldCounts[w] === 0; });

    return {
      ok: failed.length === 0 && missingTopics.length === 0 && missingWorlds.length === 0,
      count: (clips || []).length,
      totalChecks: totalChecks,
      failed: failed,
      missingTopics: missingTopics,
      missingWorlds: missingWorlds,
      topicCounts: topicCounts,
      worldCounts: worldCounts,
      results: results
    };
  }

  return {
    LIMITS: LIMITS,
    VALID_WORLDS: VALID_WORLDS,
    VALID_TOPICS: VALID_TOPICS,
    BANNED_IP: BANNED_IP,
    evalExpr: evalExpr,
    parseMathValue: parseMathValue,
    normalizeClip: normalizeClip,
    verifyClipMath: verifyClipMath,
    validateClip: validateClip,
    validateAll: validateAll
  };
});
