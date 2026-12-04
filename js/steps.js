/* MATH 138 — Multi-Step Guided Problem Generators (All 17 Calculus Topics, Levels 1–3)
 * Classic IIFE attaching window.M138Steps + Node module.exports.
 */
(function (root) {
  'use strict';

  function gcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) { var t = a % b; a = b; b = t; }
    return a || 1;
  }

  function frac(n, d) {
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    n = Math.round(n / g);
    d = Math.round(d / g);
    return d === 1 ? n : (n + '/' + d);
  }

  function rInt(rng, lo, hi) {
    return lo + Math.floor(rng() * (hi - lo + 1));
  }

  function pick(rng, arr) {
    return arr[Math.floor(rng() * arr.length)];
  }

  function shuffleMC(rng, correctText, distractors) {
    var items = [{ text: correctText, ok: true }];
    var seen = {};
    seen[correctText] = true;
    for (var i = 0; i < distractors.length; i++) {
      if (!seen[distractors[i]]) {
        seen[distractors[i]] = true;
        items.push({ text: distractors[i], ok: false });
      }
    }
    for (var j = items.length - 1; j > 0; j--) {
      var k = Math.floor(rng() * (j + 1));
      var tmp = items[j];
      items[j] = items[k];
      items[k] = tmp;
    }
    var ansIdx = 0;
    var choices = [];
    for (var m = 0; m < items.length; m++) {
      choices.push(items[m].text);
      if (items[m].ok) ansIdx = m;
    }
    return { choices: choices, answer: ansIdx };
  }

  function sTerm(coef, sym, isFirst) {
    if (coef === 0) return '';
    var sign = coef < 0 ? (isFirst ? '-' : ' - ') : (isFirst ? '' : ' + ');
    var abs = Math.abs(coef);
    if (!sym) return sign + abs;
    return sign + (abs === 1 ? '' : abs) + sym;
  }

  function polyStr(terms) {
    var out = '';
    for (var i = 0; i < terms.length; i++) {
      var part = sTerm(terms[i][0], terms[i][1], out.length === 0);
      out += part;
    }
    return out || '0';
  }

  function linFactor(r) {
    if (r === 0) return 'x';
    return r > 0 ? '(x - ' + r + ')' : '(x + ' + (-r) + ')';
  }

  function sampleCurve(fn, x0, x1, n) {
    var pts = [];
    var steps = n || 44;
    for (var i = 0; i <= steps; i++) {
      var x = x0 + (x1 - x0) * (i / steps);
      var y = fn(x);
      if (Number.isFinite(y)) {
        pts.push([Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]);
      }
    }
    return pts;
  }

  function makeId(topic, level, rng) {
    var tag = Math.floor(rng() * 1e6).toString(36);
    return 'gen-' + topic + '-L' + level + '-' + tag;
  }

  /* 1. CHAIN RULE (3.4) */
  function genChain(level, rng) {
    if (level === 1) {
      var a = rInt(rng, 2, 5);
      var x0 = rInt(rng, 0, 2);
      var u0 = pick(rng, [-2, -1, 1, 2]);
      var b = u0 - a * x0;
      if (b === 0) { x0 = 1; b = u0 - a; }
      var n = rInt(rng, 3, 5);
      var inner = polyStr([[a, 'x'], [b, '']]);
      var ansVal = n * a * Math.pow(u0, n - 1);
      var mc1 = shuffleMC(rng,
        'Outer $u^' + n + '$, inner $u = ' + inner + '$',
        [
          'Outer $' + a + 'u$, inner $u = x^' + n + '$',
          'Product of $(' + inner + ')$ and $' + n + '$',
          'Outer $u^' + (n - 1) + '$, inner $u = ' + a + 'x$'
        ]
      );
      var mc2 = shuffleMC(rng,
        '$' + (n * a) + '(' + inner + ')^' + (n - 1) + '$',
        [
          '$' + n + '(' + inner + ')^' + (n - 1) + '$',
          '$' + (n * a) + '(' + inner + ')^' + n + '$',
          '$' + n + '(' + a + ')^' + (n - 1) + '$'
        ]
      );
      return {
        id: makeId('chain', 1, rng),
        topic: 'chain',
        section: '3.4',
        level: 1,
        source: 'gen',
        title: 'Chain Rule: Power of a Linear Function',
        prompt: 'Differentiate $f(x) = (' + inner + ')^' + n + '$ and evaluate $f\'(' + x0 + ')$.',
        steps: [
          {
            kind: 'mc', pace: 'recall',
            prompt: 'Identify the outer and inner functions.',
            choices: mc1.choices, answer: mc1.answer,
            hint: 'Look at what is inside the parentheses raised to the power $' + n + '$.',
            explain: 'Outer function is $u^' + n + '$ with inner $u = ' + inner + '$.',
            trap: 'Treating $(' + inner + ')^' + n + '$ like a simple power $x^' + n + '$ without an inner derivative.',
            workLine: 'u = ' + inner + ',\\; f(u) = u^' + n
          },
          {
            kind: 'mc', pace: 'compute',
            prompt: 'Find $f\'(x)$ using the Chain Rule.',
            choices: mc2.choices, answer: mc2.answer,
            hint: 'Bring down $' + n + '$, lower the exponent to $' + (n - 1) + '$, and multiply by $u\' = ' + a + '$.',
            explain: '$f\'(x) = ' + n + '(' + inner + ')^' + (n - 1) + ' \\cdot ' + a + ' = ' + (n * a) + '(' + inner + ')^' + (n - 1) + '$.',
            trap: 'Dropping the inner derivative factor $' + a + '$!',
            workLine: 'f\'(x) = ' + (n * a) + '(' + inner + ')^' + (n - 1)
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Evaluate $f\'(' + x0 + ')$.',
            answer: ansVal,
            hint: 'First compute $' + inner + '$ at $x = ' + x0 + '$, which equals $' + u0 + '$.',
            explain: '$f\'(' + x0 + ') = ' + (n * a) + '(' + u0 + ')^' + (n - 1) + ' = ' + ansVal + '$.',
            trap: 'Watch the sign on $(' + u0 + ')^' + (n - 1) + '$.',
            workLine: 'f\'(' + x0 + ') = ' + ansVal
          }
        ]
      };
    }

    if (level === 2) {
      var n2 = rInt(rng, 3, 7);
      var mcA = shuffleMC(rng,
        '$\\frac{' + n2 + '(\\ln x)^' + (n2 - 1) + '}{x}$',
        [
          '$' + n2 + '(\\ln x)^' + (n2 - 1) + '$',
          '$\\frac{' + n2 + '}{x}$',
          '$' + n2 + 'x(\\ln x)^' + (n2 - 1) + '$'
        ]
      );
      return {
        id: makeId('chain', 2, rng),
        topic: 'chain',
        section: '3.4',
        level: 2,
        source: 'gen',
        title: 'Chain Rule: Power of ln x',
        prompt: 'Differentiate $f(x) = (\\ln x)^' + n2 + '$ and evaluate $f\'(e)$.',
        steps: [
          {
            kind: 'mc', pace: 'compute',
            prompt: 'Apply the Chain Rule to find $f\'(x)$.',
            choices: mcA.choices, answer: mcA.answer,
            hint: 'Outer derivative $' + n2 + 'u^' + (n2 - 1) + '$ times inner derivative $(\\ln x)\' = 1/x$.',
            explain: '$f\'(x) = ' + n2 + '(\\ln x)^' + (n2 - 1) + '\\cdot \\frac{1}{x}$.',
            trap: 'Forgetting to multiply by $(\\ln x)\' = 1/x$.',
            workLine: 'f\'(x) = \\frac{' + n2 + '(\\ln x)^' + (n2 - 1) + '}{x}'
          },
          {
            kind: 'dec', pace: 'compute',
            prompt: 'Evaluate $f\'(e)$ (decimal to 2 places).',
            answer: Math.round((n2 / Math.E) * 10000) / 10000,
            tol: 0.03,
            hint: '$\\ln(e) = 1$, so $f\'(e) = ' + n2 + '/e$.',
            explain: '$f\'(e) = ' + n2 + '(1)^' + (n2 - 1) + '/e \\approx ' + (n2 / Math.E).toFixed(2) + '$.',
            trap: 'Confusing $\\ln(e) = 1$ with $\\ln(1) = 0$.',
            workLine: 'f\'(e) = \\frac{' + n2 + '}{e} \\approx ' + (n2 / Math.E).toFixed(2)
          }
        ]
      };
    }

    // Level 3: sqrt(a*x^2 + b) at x = 1 with a + b = m^2
    var m = pick(rng, [3, 4, 5]);
    var a3 = rInt(rng, 2, m * m - 2);
    var b3 = m * m - a3;
    var ans3 = frac(a3, m);
    var mc3 = shuffleMC(rng,
      '$\\frac{' + a3 + 'x}{\\sqrt{' + a3 + 'x^2 + ' + b3 + '}}$',
      [
        '$\\frac{1}{2\\sqrt{' + a3 + 'x^2 + ' + b3 + '}}$',
        '$\\frac{' + (2 * a3) + 'x}{\\sqrt{' + a3 + 'x^2 + ' + b3 + '}}$',
        '$\\frac{' + a3 + '}{\\sqrt{' + a3 + 'x^2 + ' + b3 + '}}$'
      ]
    );
    return {
      id: makeId('chain', 3, rng),
      topic: 'chain',
      section: '3.4',
      level: 3,
      source: 'gen',
      title: 'Chain Rule: Square Root Composite',
      prompt: 'Differentiate $f(x) = \\sqrt{' + a3 + 'x^2 + ' + b3 + '}$ and find $f\'(1)$.',
      steps: [
        {
          kind: 'mc', pace: 'compute',
          prompt: 'Find $f\'(x)$ and simplify the factor of $2$.',
          choices: mc3.choices, answer: mc3.answer,
          hint: '$(\\sqrt{u})\' = \\frac{u\'}{2\\sqrt{u}}$ with $u\' = ' + (2 * a3) + 'x$.',
          explain: '$\\frac{' + (2 * a3) + 'x}{2\\sqrt{' + a3 + 'x^2 + ' + b3 + '}} = \\frac{' + a3 + 'x}{\\sqrt{' + a3 + 'x^2 + ' + b3 + '}}$.',
          trap: 'Forgetting the inner derivative $' + (2 * a3) + 'x$ or forgetting to divide by $2$.',
          workLine: 'f\'(x) = \\frac{' + a3 + 'x}{\\sqrt{' + a3 + 'x^2 + ' + b3 + '}}'
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'Evaluate $f\'(1)$ (exact fraction).',
          answer: ans3,
          hint: 'At $x = 1$, $' + a3 + '(1)^2 + ' + b3 + ' = ' + (m * m) + '$, whose square root is $' + m + '$.',
          explain: '$f\'(1) = \\frac{' + a3 + '}{' + m + '} = ' + ans3 + '$.',
          trap: 'Forgetting to take the square root of $' + (m * m) + '$.',
          workLine: 'f\'(1) = ' + ans3
        }
      ]
    };
  }

  /* 2. RELATED RATES (4.1) */
  function genRelrates(level, rng) {
    if (level === 1) {
      var s0 = rInt(rng, 3, 9);
      var rate = rInt(rng, 2, 6);
      var mc = shuffleMC(rng,
        '$\\frac{dA}{dt} = 2s\\frac{ds}{dt}$',
        ['$\\frac{dA}{dt} = s^2\\frac{ds}{dt}$', '$\\frac{dA}{dt} = 2\\frac{ds}{dt}$', '$\\frac{dA}{dt} = 2s$']
      );
      return {
        id: makeId('relrates', 1, rng),
        topic: 'relrates',
        section: '4.1',
        level: 1,
        source: 'gen',
        title: 'Related Rates: Expanding Square',
        prompt: 'Each side of a square grows at $\\frac{ds}{dt} = ' + rate + '\\text{ cm/s}$. Find $\\frac{dA}{dt}$ when $s = ' + s0 + '\\text{ cm}$.',
        steps: [
          {
            kind: 'mc', pace: 'recall',
            prompt: 'Differentiate $A = s^2$ with respect to $t$.',
            choices: mc.choices, answer: mc.answer,
            hint: 'Apply chain rule to $s^2$ with respect to $t$.',
            explain: '$\\frac{dA}{dt} = 2s\\frac{ds}{dt}$.',
            trap: 'Dropping $\\frac{ds}{dt}$ when differentiating w.r.t. $t$.',
            workLine: '\\frac{dA}{dt} = 2s\\frac{ds}{dt}'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Compute $\\frac{dA}{dt}$ when $s = ' + s0 + '$.',
            answer: 2 * s0 * rate,
            hint: '$2(' + s0 + ')(' + rate + ')$.',
            explain: '$\\frac{dA}{dt} = 2(' + s0 + ')(' + rate + ') = ' + (2 * s0 * rate) + '\\text{ cm}^2/\\text{s}$.',
            trap: 'Squaring $' + rate + '$ instead of multiplying $2s(ds/dt)$.',
            workLine: '\\frac{dA}{dt} = ' + (2 * s0 * rate)
          }
        ]
      };
    }

    if (level === 2) {
      var r0 = rInt(rng, 3, 8);
      var dr = rInt(rng, 1, 4);
      var coef = 2 * r0 * dr;
      var mc2 = shuffleMC(rng,
        '$\\frac{dA}{dt} = 2\\pi r\\frac{dr}{dt}$',
        ['$\\frac{dA}{dt} = \\pi r^2\\frac{dr}{dt}$', '$\\frac{dA}{dt} = 2r\\frac{dr}{dt}$', '$\\frac{dA}{dt} = \\pi\\frac{dr}{dt}$']
      );
      return {
        id: makeId('relrates', 2, rng),
        topic: 'relrates',
        section: '4.1',
        level: 2,
        source: 'gen',
        title: 'Related Rates: Expanding Circle',
        prompt: 'A circular ripple expands at $\\frac{dr}{dt} = ' + dr + '\\text{ m/s}$. Find $\\frac{dA}{dt}$ when $r = ' + r0 + '\\text{ m}$.',
        steps: [
          {
            kind: 'mc', pace: 'recall',
            prompt: 'Differentiate $A = \\pi r^2$ with respect to $t$.',
            choices: mc2.choices, answer: mc2.answer,
            hint: 'Keep $\\pi$ as a constant multiplier.',
            explain: '$\\frac{dA}{dt} = 2\\pi r\\frac{dr}{dt}$.',
            trap: 'Dropping $\\pi$ or $r$.',
            workLine: '\\frac{dA}{dt} = 2\\pi r\\frac{dr}{dt}'
          },
          {
            kind: 'dec', pace: 'compute', allowPi: true,
            prompt: 'Compute $\\frac{dA}{dt}$ (enter `' + coef + 'pi` or decimal).',
            answer: Math.round(coef * Math.PI * 1000) / 1000,
            tol: 0.15,
            hint: '$2\\pi(' + r0 + ')(' + dr + ') = ' + coef + '\\pi$.',
            explain: '$\\frac{dA}{dt} = ' + coef + '\\pi \\approx ' + (coef * Math.PI).toFixed(2) + '$.',
            trap: 'Squaring $r = ' + r0 + '$ instead of computing $2\\pi r$.',
            workLine: '\\frac{dA}{dt} = ' + coef + '\\pi'
          }
        ]
      };
    }

    // Level 3: Sliding ladder
    var triple = pick(rng, [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]);
    var x0 = triple[0], y0 = triple[1], L = triple[2];
    var dx = rInt(rng, 1, 4);
    var dyAns = frac(-x0 * dx, y0);
    var mcL = shuffleMC(rng,
      '$x^2 + y^2 = ' + (L * L) + '$',
      ['$' + x0 + '^2 + y^2 = ' + (L * L) + '$', '$x + y = ' + L + '$', '$x^2 + y^2 = ' + L + '$']
    );
    return {
      id: makeId('relrates', 3, rng),
      topic: 'relrates',
      section: '4.1',
      level: 3,
      source: 'gen',
      title: 'Related Rates: Sliding Ladder',
      prompt: 'A $' + L + '\\text{-ft}$ ladder leans against a wall. Its bottom slides away at $\\frac{dx}{dt} = ' + dx + '\\text{ ft/s}$. Find $\\frac{dy}{dt}$ when $x = ' + x0 + '\\text{ ft}$.',
      steps: [
        {
          kind: 'mc', pace: 'recall',
          prompt: 'Set up the geometric equation BEFORE plugging in $x = ' + x0 + '$.',
          choices: mcL.choices, answer: mcL.answer,
          hint: 'Keep $x$ and $y$ as variables; only the ladder length $L = ' + L + '$ is constant.',
          explain: '$x^2 + y^2 = ' + L + '^2 = ' + (L * L) + '$.',
          trap: 'Substituting $x = ' + x0 + '$ BEFORE differentiating!',
          workLine: 'x^2 + y^2 = ' + (L * L)
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'Find the current wall height $y$ when $x = ' + x0 + '$.',
          answer: y0,
          hint: '$y = \\sqrt{' + (L * L) + ' - ' + (x0 * x0) + '}$.',
          explain: '$y = \\sqrt{' + (y0 * y0) + '} = ' + y0 + '\\text{ ft}$.',
          trap: 'Using $L = ' + L + '$ instead of $y = ' + y0 + '$.',
          workLine: 'y = ' + y0
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'From $2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0$, solve for $\\frac{dy}{dt}$ (include sign!).',
          answer: dyAns,
          hint: '$\\frac{dy}{dt} = -\\frac{x}{y}\\frac{dx}{dt} = -\\frac{' + x0 + '}{' + y0 + '}(' + dx + ')$.',
          explain: '$\\frac{dy}{dt} = ' + dyAns + '\\text{ ft/s}$ (negative because the top moves down).',
          trap: 'Dropping the minus sign! The top slides DOWN so $dy/dt < 0$.',
          workLine: '\\frac{dy}{dt} = ' + dyAns + '\\text{ ft/s}'
        }
      ]
    };
  }

  /* 3. SHAPES OF CURVES (4.3) */
  function genShapes(level, rng) {
    var r1 = rInt(rng, -2, 1);
    var d = pick(rng, [1, 2]);
    var r2 = r1 + 2 * d;
    var xInf = r1 + d;
    var c = rInt(rng, -3, 4);
    var b2 = -3 * xInf;
    var b1 = 3 * r1 * r2;
    var fExpr = polyStr([[1, 'x^3'], [b2, 'x^2'], [b1, 'x'], [c, '']]);
    var fpExpr = polyStr([[3, 'x^2'], [2 * b2, 'x'], [b1, '']]);
    var fppExpr = polyStr([[6, 'x'], [2 * b2, '']]);
    function fVal(x) { return x * x * x + b2 * x * x + b1 * x + c; }

    var correctFact = '$3' + linFactor(r1) + linFactor(r2) + ' \\implies x = ' + r1 + ',\\;' + r2 + '$';
    var candDist = [
      '$3' + linFactor(-r1) + linFactor(-r2) + ' \\implies x = ' + (-r1) + ',\\;' + (-r2) + '$',
      '$3' + linFactor(r1) + linFactor(-r2) + ' \\implies x = ' + r1 + ',\\;' + (-r2) + '$',
      '$3' + linFactor(xInf) + '^2 \\implies x = ' + xInf + '$',
      '$3' + linFactor(r1 - 1) + linFactor(r2 + 1) + ' \\implies x = ' + (r1 - 1) + ',\\;' + (r2 + 1) + '$',
      '$3' + linFactor(r1 + 1) + linFactor(r2 + 2) + ' \\implies x = ' + (r1 + 1) + ',\\;' + (r2 + 2) + '$'
    ];
    var dist3 = [];
    var seenDist = {};
    seenDist[correctFact] = true;
    for (var di = 0; di < candDist.length && dist3.length < 3; di++) {
      if (!seenDist[candDist[di]]) {
        seenDist[candDist[di]] = true;
        dist3.push(candDist[di]);
      }
    }
    var mcFact = shuffleMC(rng, correctFact, dist3);

    if (level === 1) {
      return {
        id: makeId('shapes', 1, rng),
        topic: 'shapes',
        section: '4.3',
        level: 1,
        source: 'gen',
        title: 'Sign Chart for Increasing & Decreasing',
        prompt: 'Build the $f\'$ sign chart for $f(x) = ' + fExpr + '$ and find the local maximum value.',
        steps: [
          {
            kind: 'mc', pace: 'compute',
            prompt: 'Factor $f\'(x) = ' + fpExpr + '$ to find critical numbers.',
            choices: mcFact.choices, answer: mcFact.answer,
            hint: 'Factor out $3$ first.',
            explain: '$f\'(x) = 3' + linFactor(r1) + linFactor(r2) + '$ gives $x = ' + r1 + ', ' + r2 + '$.',
            trap: 'Sign flip when factoring the quadratic.',
            workLine: 'f\'(x) = 3' + linFactor(r1) + linFactor(r2)
          },
          {
            kind: 'table', pace: 'compute',
            prompt: 'Complete the sign chart for $f\'(x)$.',
            answer: 'table',
            table: {
              headers: ['Interval', 'Sign of $f\'$', 'Behavior'],
              rows: [
                { label: '$(-\\infty, ' + r1 + ')$', cells: [{ kind: 'sign', answer: '+' }, { kind: 'pick', options: ['↗', '↘'], answer: '↗' }] },
                { label: '$(' + r1 + ', ' + r2 + ')$', cells: [{ kind: 'sign', answer: '-' }, { kind: 'pick', options: ['↗', '↘'], answer: '↘' }] },
                { label: '$(' + r2 + ', \\infty)$', cells: [{ kind: 'sign', answer: '+' }, { kind: 'pick', options: ['↗', '↘'], answer: '↗' }] }
              ]
            },
            hint: 'Test $x = ' + (r1 - 1) + '$, $x = ' + xInf + '$, and $x = ' + (r2 + 1) + '$ in $f\'(x)$.',
            explain: '$f\'$ is $+, -, +$ across the three intervals.',
            trap: 'Not testing a point in the middle interval $(' + r1 + ', ' + r2 + ')$.',
            workLine: 'f\'\\text{ signs: } +, -, +'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Compute the local maximum VALUE $f(' + r1 + ')$.',
            answer: fVal(r1),
            hint: 'Plug $x = ' + r1 + '$ into the ORIGINAL $f(x) = ' + fExpr + '$.',
            explain: '$f(' + r1 + ') = ' + fVal(r1) + '$.',
            trap: 'Giving $x = ' + r1 + '$ instead of the $y$-value $f(' + r1 + ')$.',
            workLine: 'f(' + r1 + ') = ' + fVal(r1)
          }
        ]
      };
    }

    if (level === 2) {
      var xMin = r1 - 2, xMax = r2 + 2;
      var yVals = [fVal(r1), fVal(r2)];
      var yLo = Math.min(yVals[0], yVals[1]) - 3;
      var yHi = Math.max(yVals[0], yVals[1]) + 3;
      return {
        id: makeId('shapes', 2, rng),
        topic: 'shapes',
        section: '4.3',
        level: 2,
        source: 'gen',
        title: 'Curve Shape & Interactive Regions',
        prompt: 'Map the increasing/decreasing regions of $f(x) = ' + fExpr + '$.',
        steps: [
          {
            kind: 'mc', pace: 'compute',
            prompt: 'Factor $f\'(x) = ' + fpExpr + '$.',
            choices: mcFact.choices, answer: mcFact.answer,
            hint: 'Factor out $3$ and solve $f\'(x) = 0$.',
            explain: 'Critical numbers are $x = ' + r1 + '$ and $x = ' + r2 + '$.',
            trap: 'Missing the factor of $3$ or flipping signs.',
            workLine: 'x = ' + r1 + ',\\;' + r2
          },
          {
            kind: 'plot', pace: 'compute',
            prompt: 'Tap each region to mark increasing (↗) or decreasing (↘).',
            answer: 'plot',
            plot: {
              mode: 'regions',
              xMin: xMin, xMax: xMax, yMin: yLo, yMax: yHi,
              curves: [{ pts: sampleCurve(fVal, xMin, xMax, 48), color: '#38bdf8' }],
              regions: [
                { x0: xMin, x1: r1, kind: 'incdec', answer: 'inc', label: '(-∞, ' + r1 + ')' },
                { x0: r1, x1: r2, kind: 'incdec', answer: 'dec', label: '(' + r1 + ', ' + r2 + ')' },
                { x0: r2, x1: xMax, kind: 'incdec', answer: 'inc', label: '(' + r2 + ', ∞)' }
              ]
            },
            hint: 'Since leading term is $+x^3$, $f$ rises, falls between $' + r1 + '$ and $' + r2 + '$, then rises.',
            explain: 'Increasing on $(-\\infty, ' + r1 + ') \\cup (' + r2 + ', \\infty)$, decreasing on $(' + r1 + ', ' + r2 + ')$.',
            trap: 'Reversing increasing and decreasing in the middle interval.',
            workLine: '\\text{Inc, Dec, Inc}'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Find the local minimum value $f(' + r2 + ')$.',
            answer: fVal(r2),
            hint: 'Plug $x = ' + r2 + '$ into $f(x) = ' + fExpr + '$.',
            explain: '$f(' + r2 + ') = ' + fVal(r2) + '$.',
            trap: 'Evaluating $f\'(' + r2 + ') = 0$ instead of $f(' + r2 + ')$.',
            workLine: 'f(' + r2 + ') = ' + fVal(r2)
          }
        ]
      };
    }

    // Level 3: Concavity & Inflection y-value
    var xMin3 = xInf - 3, xMax3 = xInf + 3;
    var yInf = fVal(xInf);
    return {
      id: makeId('shapes', 3, rng),
      topic: 'shapes',
      section: '4.3',
      level: 3,
      source: 'gen',
      title: 'Concavity & Inflection Point',
      prompt: 'Find the concavity intervals and inflection point of $f(x) = ' + fExpr + '$.',
      steps: [
        {
          kind: 'num', pace: 'compute',
          prompt: 'Solve $f\'\'(x) = ' + fppExpr + ' = 0$ for the inflection $x$-value.',
          answer: xInf,
          hint: 'Set $' + fppExpr + ' = 0$.',
          explain: '$x = ' + xInf + '$.',
          trap: 'Solving $f\'(x) = 0$ instead of $f\'\'(x) = 0$.',
          workLine: 'f\'\'(x) = ' + fppExpr + ' = 0 \\implies x = ' + xInf
        },
        {
          kind: 'table', pace: 'compute',
          prompt: 'Complete the concavity sign chart for $f\'\'(x) = ' + fppExpr + '$.',
          answer: 'table',
          table: {
            headers: ['Interval', 'Sign of $f\'\'$', 'Concavity'],
            rows: [
              { label: '$(-\\infty, ' + xInf + ')$', cells: [{ kind: 'sign', answer: '-' }, { kind: 'pick', options: ['∪', '∩'], answer: '∩' }] },
              { label: '$(' + xInf + ', \\infty)$', cells: [{ kind: 'sign', answer: '+' }, { kind: 'pick', options: ['∪', '∩'], answer: '∪' }] }
            ]
          },
          hint: 'Test $x = ' + (xInf - 1) + '$ ($-$) and $x = ' + (xInf + 1) + '$ ($+$) in $f\'\'(x)$.',
          explain: 'Concave down (∩) for $x < ' + xInf + '$, concave up (∪) for $x > ' + xInf + '$.',
          trap: 'Reversing concave up ($f\'\' > 0$, ∪) and concave down ($f\'\' < 0$, ∩).',
          workLine: '\\text{CD on } (-\\infty,' + xInf + '),\\; \\text{CU on } (' + xInf + ',\\infty)'
        },
        {
          kind: 'plot', pace: 'compute',
          prompt: 'Tap each region to mark concave down (∩) or concave up (∪).',
          answer: 'plot',
          plot: {
            mode: 'regions',
            xMin: xMin3, xMax: xMax3, yMin: yInf - 10, yMax: yInf + 10,
            curves: [{ pts: sampleCurve(fVal, xMin3, xMax3, 48), color: '#a78bfa' }],
            regions: [
              { x0: xMin3, x1: xInf, kind: 'concav', answer: 'down', label: '(-∞, ' + xInf + ')' },
              { x0: xInf, x1: xMax3, kind: 'concav', answer: 'up', label: '(' + xInf + ', ∞)' }
            ]
          },
          hint: '$f\'\' < 0$ is concave down (∩); $f\'\' > 0$ is concave up (∪).',
          explain: 'Concavity switches from down to up at $x = ' + xInf + '$.',
          trap: 'Confusing concavity with increasing/decreasing.',
          workLine: '\\text{IP at } x = ' + xInf
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'Find the $y$-coordinate of the inflection point: $f(' + xInf + ')$.',
          answer: yInf,
          hint: 'Plug $x = ' + xInf + '$ into the ORIGINAL $f(x)$ — NOT $f\'\'(x)$!',
          explain: '$f(' + xInf + ') = ' + yInf + '$, so inflection point is $(' + xInf + ', ' + yInf + ')$.',
          trap: 'Plugging into $f\'\'(' + xInf + ') = 0$ instead of original $f(' + xInf + ')$!',
          workLine: 'f(' + xInf + ') = ' + yInf
        }
      ]
    };
  }

  /* 4. EXTREMA & CRITICAL POINTS (4.2) */
  function genMaxmin(level, rng) {
    if (level === 1) {
      var a = pick(rng, [-2, -1, 1, 2]);
      var h = rInt(rng, -2, 2);
      var k = rInt(rng, -2, 2);
      var b = -2 * a * h;
      var c = a * h * h + k;
      var fExpr = polyStr([[a, 'x^2'], [b, 'x'], [c, '']]);
      var fpExpr = polyStr([[2 * a, 'x'], [b, '']]);
      function qVal(x) { return a * x * x + b * x + c; }
      return {
        id: makeId('maxmin', 1, rng),
        topic: 'maxmin',
        section: '4.2',
        level: 1,
        source: 'gen',
        title: 'Critical Point & Vertex Plot',
        prompt: 'Find and plot the critical point of $f(x) = ' + fExpr + '$.',
        steps: [
          {
            kind: 'num', pace: 'compute',
            prompt: 'Solve $f\'(x) = ' + fpExpr + ' = 0$ for the critical number $x$.',
            answer: h,
            hint: '$' + fpExpr + ' = 0$.',
            explain: '$x = ' + h + '$, and $f(' + h + ') = ' + k + '$.',
            trap: 'Sign error when moving the constant term.',
            workLine: 'f\'(x) = ' + fpExpr + ' = 0 \\implies x = ' + h
          },
          {
            kind: 'plot', pace: 'compute',
            prompt: 'Tap the critical point $(' + h + ', ' + k + ')$ on the graph.',
            answer: 'plot',
            plot: {
              mode: 'points',
              xMin: -4, xMax: 4, yMin: -5, yMax: 5,
              curves: [{ pts: sampleCurve(qVal, -4, 4, 48), color: '#38bdf8' }],
              targets: [{ x: h, y: k, tol: 0.65, label: '(' + h + ', ' + k + ')' }]
            },
            hint: 'Locate $x = ' + h + '$ and $y = f(' + h + ') = ' + k + '$.',
            explain: 'The vertex $(' + h + ', ' + k + ')$ is the unique critical point.',
            trap: 'Swapping $x$ and $y$ coordinates.',
            workLine: '\\text{Vertex: } (' + h + ', ' + k + ')'
          }
        ]
      };
    }

    // Level 2 & 3: Closed-interval cubic
    var neg = (level === 3);
    var r1 = rInt(rng, -1, 1);
    var d = 1;
    var r2 = r1 + 2 * d;
    var c0 = rInt(rng, -2, 3);
    var sgn = neg ? -1 : 1;
    var b2 = -3 * (r1 + d) * sgn;
    var b1 = 3 * r1 * r2 * sgn;
    var fExpr2 = polyStr([[sgn, 'x^3'], [b2, 'x^2'], [b1, 'x'], [c0, '']]);
    function f2(x) { return sgn * x * x * x + b2 * x * x + b1 * x + c0; }

    var lo = r1 - 1;
    var hi = neg ? (r2 - 1) : (r2 + 1); // Level 3 excludes r2 from [lo, hi]!
    var cand = [lo, r1, hi];
    if (!neg) cand = [lo, r1, r2, hi];
    var vals = cand.map(f2);
    var absMax = Math.max.apply(null, vals);
    var absMin = Math.min.apply(null, vals);

    var keepMsg = neg
      ? 'Only $x = ' + r1 + '$ (discard $x = ' + r2 + '$ outside $[' + lo + ', ' + hi + ']$)'
      : 'Both $x = ' + r1 + '$ and $x = ' + r2 + '$';
    var mcC = shuffleMC(rng, keepMsg, [
      neg ? 'Both $x = ' + r1 + '$ and $x = ' + r2 + '$' : 'Only $x = ' + r1 + '$',
      'Only $x = ' + r2 + '$',
      'No critical numbers exist'
    ]);

    return {
      id: makeId('maxmin', level, rng),
      topic: 'maxmin',
      section: '4.2',
      level: level,
      source: 'gen',
      title: 'Closed-Interval Absolute Extrema',
      prompt: 'Find the absolute extrema of $f(x) = ' + fExpr2 + '$ on $[' + lo + ', ' + hi + ']$.',
      steps: [
        {
          kind: 'mc', pace: 'compute',
          prompt: 'Which critical numbers of $f$ lie INSIDE $[' + lo + ', ' + hi + ']$?',
          choices: mcC.choices, answer: mcC.answer,
          hint: 'Solve $f\'(x) = 0$ (roots $' + r1 + '$ and $' + r2 + '$) and keep only roots in $[' + lo + ', ' + hi + ']$.',
          explain: keepMsg + '.',
          trap: 'Including a critical point outside $[' + lo + ', ' + hi + ']$!',
          workLine: '\\text{Test } x \\in \\{' + cand.join(', ') + '\\}'
        },
        {
          kind: 'table', pace: 'compute',
          prompt: 'Evaluate $f(x)$ at all endpoints and interior critical points.',
          answer: 'table',
          table: {
            headers: ['$x$', '$f(x)$'],
            rows: cand.map(function (xv) {
              return { label: '$x = ' + xv + '$', cells: [{ kind: 'num', answer: f2(xv) }] };
            })
          },
          hint: 'Plug each candidate $x$ into $f(x) = ' + fExpr2 + '$.',
          explain: 'Values: ' + cand.map(function (xv) { return 'f(' + xv + ')=' + f2(xv); }).join(', ') + '.',
          trap: 'Forgetting to evaluate the endpoints $x = ' + lo + '$ and $x = ' + hi + '$.',
          workLine: cand.map(function (xv) { return 'f(' + xv + ')=' + f2(xv); }).join(',\\; ')
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'What is the absolute MAXIMUM value on $[' + lo + ', ' + hi + ']$?',
          answer: absMax,
          hint: 'Pick the largest $f(x)$ in your table.',
          explain: 'Absolute max is $' + absMax + '$ (and absolute min is $' + absMin + '$).',
          trap: 'Answering with the $x$-value instead of $f(x)$.',
          workLine: '\\text{Abs max} = ' + absMax + ',\\; \\text{Abs min} = ' + absMin
        }
      ]
    };
  }

  /* 5. OPTIMIZATION (4.6) */
  function genOptim(level, rng) {
    if (level === 1) {
      var k = rInt(rng, 5, 18);
      var S = 2 * k;
      var mc1 = shuffleMC(rng, '$P(x) = ' + S + 'x - x^2$', ['$P(x) = ' + S + ' - x^2$', '$P(x) = x^2 - ' + S + 'x$', '$P(x) = ' + S + 'x$']);
      return {
        id: makeId('optim', 1, rng),
        topic: 'optim',
        section: '4.6',
        level: 1,
        source: 'gen',
        title: 'Maximize Product with Fixed Sum',
        prompt: 'Find two positive numbers whose sum is $' + S + '$ and whose product is as large as possible.',
        steps: [
          {
            kind: 'mc', pace: 'recall',
            prompt: 'With $y = ' + S + ' - x$, write the product $P(x) = xy$.',
            choices: mc1.choices, answer: mc1.answer,
            hint: 'Substitute $y = ' + S + ' - x$ into $xy$.',
            explain: '$P(x) = x(' + S + ' - x) = ' + S + 'x - x^2$.',
            trap: 'Differentiating before eliminating $y$.',
            workLine: 'P(x) = ' + S + 'x - x^2'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Solve $P\'(x) = 0$ for the optimal $x$.',
            answer: k,
            hint: '$' + S + ' - 2x = 0$.',
            explain: '$x = ' + k + '$ (and $y = ' + k + '$).',
            trap: 'Forgetting to divide by $2$.',
            workLine: 'P\'(x) = ' + S + ' - 2x = 0 \\implies x = ' + k
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Compute the maximum product $xy$.',
            answer: k * k,
            hint: '$' + k + ' \\times ' + k + '$.',
            explain: 'Maximum product is $' + (k * k) + '$.',
            trap: 'Reporting $x = ' + k + '$ instead of the product $' + (k * k) + '$.',
            workLine: 'P_{\\max} = ' + (k * k)
          }
        ]
      };
    }

    if (level === 2) {
      var k2 = pick(rng, [50, 75, 100, 125, 150, 200, 250]);
      var P = 4 * k2;
      var mc2 = shuffleMC(rng, '$y = ' + P + ' - 2x$', ['$y = ' + (P / 2) + ' - x$', '$y = ' + P + ' - x$', '$y = ' + P + '/(2x)$']);
      return {
        id: makeId('optim', 2, rng),
        topic: 'optim',
        section: '4.6',
        level: 2,
        source: 'gen',
        title: 'River Fence Area Optimization',
        prompt: 'Enclose a rectangular pasture along a straight river (3 fenced sides) using $' + P + '\\text{ m}$ of fencing. Maximize the area.',
        steps: [
          {
            kind: 'mc', pace: 'recall',
            prompt: 'Express the river-parallel side $y$ in terms of perpendicular side $x$.',
            choices: mc2.choices, answer: mc2.answer,
            hint: 'Only 3 sides need fencing: $2x + y = ' + P + '$.',
            explain: '$y = ' + P + ' - 2x$.',
            trap: 'Using $2x + 2y = ' + P + '$ (fencing the river side!).',
            workLine: '2x + y = ' + P + ' \\implies y = ' + P + ' - 2x'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Maximize $A(x) = ' + P + 'x - 2x^2$. Find the optimal $x$.',
            answer: k2,
            hint: '$A\'(x) = ' + P + ' - 4x = 0$.',
            explain: '$x = ' + k2 + '\\text{ m}$ and $y = ' + (2 * k2) + '\\text{ m}$.',
            trap: 'Setting $x = y$ instead of solving $A\'(x) = 0$.',
            workLine: 'A\'(x) = ' + P + ' - 4x = 0 \\implies x = ' + k2
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Compute the maximum area $A = xy$ (in $\\text{m}^2$).',
            answer: 2 * k2 * k2,
            hint: '$' + k2 + ' \\times ' + (2 * k2) + '$.',
            explain: '$A_{\\max} = ' + (2 * k2 * k2) + '\\text{ m}^2$.',
            trap: 'Stopping at $x$ without computing $xy$.',
            workLine: 'A_{\\max} = ' + (2 * k2 * k2)
          }
        ]
      };
    }

    // Level 3: Closest point on y = sqrt(x) to (k, 0)
    var k3 = rInt(rng, 2, 6);
    var lin = 2 * k3 - 1;
    var xAns = frac(lin, 2);
    var yAns = Math.sqrt(lin / 2);
    var mc3 = shuffleMC(rng,
      '$S(x) = x^2 - ' + lin + 'x + ' + (k3 * k3) + '$',
      [
        '$S(x) = x^2 - ' + (2 * k3) + 'x + ' + (k3 * k3) + '$',
        '$S(x) = x^2 - ' + (2 * k3 + 1) + 'x + ' + (k3 * k3) + '$',
        '$S(x) = (x - ' + k3 + ')^2 + \\sqrt{x}$'
      ]
    );
    return {
      id: makeId('optim', 3, rng),
      topic: 'optim',
      section: '4.6',
      level: 3,
      source: 'gen',
      title: 'Closest Point on y = √x',
      prompt: 'Find the point $(x, y)$ on $y = \\sqrt{x}$ closest to $(' + k3 + ', 0)$.',
      steps: [
        {
          kind: 'mc', pace: 'recall',
          prompt: 'Minimize squared distance $S(x) = (x - ' + k3 + ')^2 + (\\sqrt{x})^2$. Simplify $S(x)$.',
          choices: mc3.choices, answer: mc3.answer,
          hint: 'Expand $(x - ' + k3 + ')^2$ and add $x$.',
          explain: '$S(x) = x^2 - ' + (2 * k3) + 'x + ' + (k3 * k3) + ' + x = x^2 - ' + lin + 'x + ' + (k3 * k3) + '$.',
          trap: 'Forgetting to add $+x$ from $(\\sqrt{x})^2$ or differentiating $\\sqrt{\\dots}$ directly.',
          workLine: 'S(x) = x^2 - ' + lin + 'x + ' + (k3 * k3)
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'Solve $S\'(x) = 2x - ' + lin + ' = 0$ for $x$ (exact fraction).',
          answer: xAns,
          hint: '$2x = ' + lin + '$.',
          explain: '$x = ' + xAns + '$.',
          trap: 'Leaving it blank — $S\'(x) = 0$ is linear!',
          workLine: 'x = ' + xAns
        },
        {
          kind: 'dec', pace: 'compute',
          prompt: 'Find $y = \\sqrt{x}$ to 2 decimal places.',
          answer: Math.round(yAns * 10000) / 10000,
          tol: 0.03,
          hint: '$y = \\sqrt{' + (lin / 2) + '} \\approx ' + yAns.toFixed(2) + '$.',
          explain: 'Closest point is $(' + xAns + ', ' + yAns.toFixed(2) + ')$.',
          trap: 'Forgetting to compute $y = \\sqrt{x}$.',
          workLine: 'y = \\sqrt{' + xAns + '} \\approx ' + yAns.toFixed(2)
        }
      ]
    };
  }

  /* 6. L'HÔPITAL'S RULE (4.5) */
  function genLhop(level, rng) {
    if (level === 1) {
      var a = rInt(rng, 2, 7);
      var b = rInt(rng, 1, 5);
      var mc = shuffleMC(rng,
        '$\\lim_{x\\to 0}\\frac{' + a + 'e^{' + a + 'x}}{' + b + '}$',
        [
          '$\\lim_{x\\to 0}\\frac{e^{' + a + 'x}}{' + b + '}$',
          '$\\lim_{x\\to 0}\\frac{' + a + 'bx e^{' + a + 'x} - ' + b + '(e^{' + a + 'x}-1)}{(' + b + 'x)^2}$',
          '$\\lim_{x\\to 0}\\frac{' + a + 'e^{' + a + 'x} - 1}{' + b + '}$'
        ]
      );
      return {
        id: makeId('lhop', 1, rng),
        topic: 'lhop',
        section: '4.5',
        level: 1,
        source: 'gen',
        title: 'L\'Hôpital: 0/0 Exponential',
        prompt: 'Evaluate $\\lim_{x \\to 0} \\frac{e^{' + a + 'x} - 1}{' + (b === 1 ? '' : b) + 'x}$.',
        steps: [
          {
            kind: 'mc', pace: 'recall',
            prompt: 'At $x = 0$ the form is $0/0$. Apply L\'Hôpital\'s Rule.',
            choices: mc.choices, answer: mc.answer,
            hint: 'Differentiate top and bottom SEPARATELY — never use the Quotient Rule!',
            explain: '$\\frac{(e^{' + a + 'x}-1)\'}{(' + b + 'x)\'} = \\frac{' + a + 'e^{' + a + 'x}}{' + b + '}$.',
            trap: 'Misusing the Quotient Rule or dropping the chain factor $' + a + '$!',
            workLine: '\\lim_{x\\to 0}\\frac{' + a + 'e^{' + a + 'x}}{' + b + '}'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Evaluate the limit (exact fraction).',
            answer: frac(a, b),
            hint: 'Plug in $x = 0$ ($e^0 = 1$).',
            explain: 'Limit $= ' + frac(a, b) + '$.',
            trap: 'Writing $e^0 = 0$ instead of $1$.',
            workLine: '= ' + frac(a, b)
          }
        ]
      };
    }

    if (level === 2) {
      var a2 = rInt(rng, 2, 7);
      var b2 = rInt(rng, 2, 6);
      var mc2 = shuffleMC(rng,
        '$\\frac{' + a2 + '\\cos(' + a2 + 'x)}{' + b2 + '\\sec^2(' + b2 + 'x)}$',
        [
          '$\\frac{\\cos(' + a2 + 'x)}{\\sec^2(' + b2 + 'x)}$',
          '$\\frac{-' + a2 + '\\cos(' + a2 + 'x)}{' + b2 + '\\sec^2(' + b2 + 'x)}$',
          '$\\frac{' + a2 + '\\cos(' + a2 + 'x)}{' + b2 + '\\tan(' + b2 + 'x)}$'
        ]
      );
      return {
        id: makeId('lhop', 2, rng),
        topic: 'lhop',
        section: '4.5',
        level: 2,
        source: 'gen',
        title: 'L\'Hôpital: Trig Chain Factors',
        prompt: 'Evaluate $\\lim_{x \\to 0} \\frac{\\sin(' + a2 + 'x)}{\\tan(' + b2 + 'x)}$.',
        steps: [
          {
            kind: 'mc', pace: 'compute',
            prompt: 'Form is $0/0$. Differentiate top and bottom separately.',
            choices: mc2.choices, answer: mc2.answer,
            hint: 'Keep both chain factors $' + a2 + '$ and $' + b2 + '$.',
            explain: '$(\\sin ' + a2 + 'x)\' = ' + a2 + '\\cos(' + a2 + 'x)$ and $(\\tan ' + b2 + 'x)\' = ' + b2 + '\\sec^2(' + b2 + 'x)$.',
            trap: 'Forgetting the chain factors $' + a2 + '$ and $' + b2 + '$!',
            workLine: '\\lim_{x\\to 0}\\frac{' + a2 + '\\cos(' + a2 + 'x)}{' + b2 + '\\sec^2(' + b2 + 'x)}'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Evaluate the limit (exact fraction).',
            answer: frac(a2, b2),
            hint: '$\\cos 0 = 1$ and $\\sec 0 = 1$.',
            explain: 'Limit $= ' + frac(a2, b2) + '$.',
            trap: 'Treating $\\sec(0)$ as $0$ instead of $1$.',
            workLine: '= ' + frac(a2, b2)
          }
        ]
      };
    }

    // Level 3: Two applications of L'Hopital: (1 - cos(ax)) / (bx^2)
    var a3 = rInt(rng, 2, 5);
    var b3 = rInt(rng, 1, 4);
    var ans3 = frac(a3 * a3, 2 * b3);
    var mc3 = shuffleMC(rng,
      '$\\lim_{x\\to 0}\\frac{' + a3 + '\\sin(' + a3 + 'x)}{' + (2 * b3) + 'x}$ (still $0/0$)',
      [
        '$\\lim_{x\\to 0}\\frac{-' + a3 + '\\sin(' + a3 + 'x)}{' + (2 * b3) + 'x}$',
        '$\\lim_{x\\to 0}\\frac{\\sin(' + a3 + 'x)}{' + b3 + 'x}$',
        '$0$'
      ]
    );
    return {
      id: makeId('lhop', 3, rng),
      topic: 'lhop',
      section: '4.5',
      level: 3,
      source: 'gen',
      title: 'L\'Hôpital Applied Twice',
      prompt: 'Evaluate $\\lim_{x \\to 0} \\frac{1 - \\cos(' + a3 + 'x)}{' + (b3 === 1 ? '' : b3) + 'x^2}$.',
      steps: [
        {
          kind: 'mc', pace: 'compute',
          prompt: 'Apply L\'Hôpital the FIRST time.',
          choices: mc3.choices, answer: mc3.answer,
          hint: '$(1 - \\cos(' + a3 + 'x))\' = +' + a3 + '\\sin(' + a3 + 'x)$ (double negative!).',
          explain: 'First L\'Hôpital gives $\\frac{' + a3 + '\\sin(' + a3 + 'x)}{' + (2 * b3) + 'x}$, which is STILL $0/0$.',
          trap: 'Sign error on $-(\\cos u)\' = +\\sin u \\cdot u\'$.',
          workLine: '= \\lim_{x\\to 0}\\frac{' + a3 + '\\sin(' + a3 + 'x)}{' + (2 * b3) + 'x}'
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'Apply L\'Hôpital a SECOND time and evaluate (exact fraction).',
          answer: ans3,
          hint: 'Differentiate again: $\\frac{' + (a3 * a3) + '\\cos(' + a3 + 'x)}{' + (2 * b3) + '}$ at $x = 0$.',
          explain: '$\\frac{' + (a3 * a3) + '}{' + (2 * b3) + '} = ' + ans3 + '$.',
          trap: 'Forgetting the second chain factor $' + a3 + '$ (giving $' + a3 + '$ instead of $' + (a3 * a3) + '$).',
          workLine: '= \\frac{' + (a3 * a3) + '}{' + (2 * b3) + '} = ' + ans3
        }
      ]
    };
  }

  /* 7. LIMITS & LIMIT LAWS (2.2–2.3) */
  function genLim(level, rng) {
    if (level === 1) {
      var a = rInt(rng, -1, 3);
      var L = rInt(rng, 0, 3);
      var dotY = L + pick(rng, [-2, -1, 1, 2]);
      if (dotY < -2) dotY = L + 2;
      if (dotY > 5) dotY = L - 2;
      var m = pick(rng, [-1, 1]);
      var mcC = shuffleMC(rng,
        'No, because $\\lim_{x\\to ' + a + '} f(x) \\ne f(' + a + ')$',
        ['Yes, because the limit exists', 'Yes, because $f(' + a + ')$ is defined', 'No, because the limit is DNE']
      );
      return {
        id: makeId('lim', 1, rng),
        topic: 'lim',
        section: '2.2',
        level: 1,
        source: 'gen',
        title: 'Graph Limit at a Hole',
        prompt: 'Use the graph of $f(x)$ to find $\\lim_{x \\to ' + a + '} f(x)$ and $f(' + a + ')$.',
        graph: {
          xMin: a - 3, xMax: a + 3, yMin: Math.min(L, dotY) - 2, yMax: Math.max(L, dotY) + 2,
          curves: [
            { pts: [[a - 3, L - 3 * m], [a - 0.06, L - 0.06 * m]], color: '#38bdf8' },
            { pts: [[a + 0.06, L + 0.06 * m], [a + 3, L + 3 * m]], color: '#38bdf8' }
          ],
          holes: [[a, L]],
          dots: [[a, dotY]]
        },
        steps: [
          {
            kind: 'num', pace: 'compute',
            prompt: 'Read $\\lim_{x \\to ' + a + '} f(x)$ from the graph.',
            answer: L,
            hint: 'Follow the curve from both sides toward $x = ' + a + '$; ignore the isolated dot!',
            explain: 'Both sides head to height $y = ' + L + '$. A hole does NOT make the limit DNE!',
            trap: 'Answering DNE because of the hole, or answering $' + dotY + '$ (the solid dot).',
            workLine: '\\lim_{x\\to ' + a + '} f(x) = ' + L
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Read the solid-dot value $f(' + a + ')$.',
            answer: dotY,
            hint: 'Look for the filled dot at $x = ' + a + '$.',
            explain: '$f(' + a + ') = ' + dotY + '$.',
            trap: 'Confusing $f(' + a + ')$ with the limit $' + L + '$.',
            workLine: 'f(' + a + ') = ' + dotY
          },
          {
            kind: 'mc', pace: 'recall',
            prompt: 'Is $f$ continuous at $x = ' + a + '$?',
            choices: mcC.choices, answer: mcC.answer,
            hint: 'Continuity requires limit = function value.',
            explain: 'Since $' + L + ' \\ne ' + dotY + '$, $f$ has a removable discontinuity.',
            trap: 'Assuming a solid dot guarantees continuity.',
            workLine: L + ' \\ne ' + dotY + ' \\implies \\text{discontinuous}'
          }
        ]
      };
    }

    if (level === 2) {
      var a2 = rInt(rng, 2, 5);
      var b2 = pick(rng, [-3, -2, -1, 1, 2, 3, 4].filter(function (v) { return v !== a2; }));
      var denPoly = polyStr([[1, 'x^2'], [-(a2 + b2), 'x'], [a2 * b2, '']]);
      var limAns = frac(2 * a2, a2 - b2);
      var mcF = shuffleMC(rng,
        '$\\frac{' + linFactor(a2) + linFactor(-a2) + '}{' + linFactor(a2) + linFactor(b2) + '}$',
        [
          '$\\frac{' + linFactor(a2) + linFactor(-a2) + '}{' + linFactor(-a2) + linFactor(-b2) + '}$',
          '$\\frac{' + linFactor(a2) + '^2}{' + linFactor(a2) + linFactor(b2) + '}$',
          '$\\frac{' + linFactor(a2) + linFactor(-a2) + '}{' + linFactor(a2) + linFactor(-b2) + '}$'
        ]
      );
      return {
        id: makeId('lim', 2, rng),
        topic: 'lim',
        section: '2.3',
        level: 2,
        source: 'gen',
        title: 'Algebraic Limit: Factor & Cancel',
        prompt: 'Evaluate $\\lim_{x \\to ' + a2 + '} \\frac{x^2 - ' + (a2 * a2) + '}{' + denPoly + '}$.',
        steps: [
          {
            kind: 'mc', pace: 'compute',
            prompt: 'Factor numerator and denominator.',
            choices: mcF.choices, answer: mcF.answer,
            hint: 'Since $x = ' + a2 + '$ makes both $0$, $' + linFactor(a2) + '$ MUST be a factor of both!',
            explain: 'Numerator $= ' + linFactor(a2) + linFactor(-a2) + '$, denominator $= ' + linFactor(a2) + linFactor(b2) + '$.',
            trap: 'Factoring $' + denPoly + '$ with wrong signs.',
            workLine: '\\frac{' + linFactor(a2) + linFactor(-a2) + '}{' + linFactor(a2) + linFactor(b2) + '}'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Cancel $' + linFactor(a2) + '$ and substitute $x = ' + a2 + '$ (exact fraction).',
            answer: limAns,
            hint: '$\\frac{' + a2 + ' + ' + a2 + '}{' + a2 + ' - (' + b2 + ')} = \\frac{' + (2 * a2) + '}{' + (a2 - b2) + '}$.',
            explain: 'Limit $= ' + limAns + '$.',
            trap: 'Forgetting to simplify after cancelling $' + linFactor(a2) + '$.',
            workLine: '= ' + limAns
          }
        ]
      };
    }

    // Level 3: Rationalize (sqrt(x + k) - sqrt(k)) / x
    var k3 = pick(rng, [1, 2, 3, 4, 9]);
    var exactSq = (k3 === 1 || k3 === 4 || k3 === 9);
    var sq = Math.round(Math.sqrt(k3));
    var mcR = shuffleMC(rng,
      'Multiply top & bottom by $\\sqrt{x + ' + k3 + '} + \\sqrt{' + k3 + '}$',
      ['Square the fraction', 'Conclude the limit is $-\\infty$', 'Divide by $\\sqrt{x}$']
    );
    var finalStep = exactSq
      ? {
          kind: 'num', pace: 'compute',
          prompt: 'Cancel $x$ and plug in $x = 0$ (exact fraction).',
          answer: frac(1, 2 * sq),
          hint: '$\\frac{1}{\\sqrt{' + k3 + '} + \\sqrt{' + k3 + '}} = \\frac{1}{' + (2 * sq) + '}$.',
          explain: 'Limit $= \\frac{1}{' + (2 * sq) + '}$.',
          trap: 'Adding $\\sqrt{' + k3 + '} + \\sqrt{' + k3 + '}$ as $' + sq + '$ instead of $' + (2 * sq) + '$.',
          workLine: '= \\frac{1}{' + (2 * sq) + '}'
        }
      : {
          kind: 'dec', pace: 'compute',
          prompt: 'Cancel $x$ and plug in $x = 0$ (decimal to 2 places or `1/(2*sqrt(' + k3 + '))`).',
          answer: Math.round((1 / (2 * Math.sqrt(k3))) * 10000) / 10000,
          tol: 0.02,
          hint: '$\\frac{1}{2\\sqrt{' + k3 + '}} \\approx ' + (1 / (2 * Math.sqrt(k3))).toFixed(3) + '$.',
          explain: 'Limit $= \\frac{1}{2\\sqrt{' + k3 + '}} \\approx ' + (1 / (2 * Math.sqrt(k3))).toFixed(3) + '$.',
          trap: 'Writing $\\sqrt{' + k3 + '} + \\sqrt{' + k3 + '} = ' + k3 + '$ instead of $2\\sqrt{' + k3 + '}$.',
          workLine: '= \\frac{1}{2\\sqrt{' + k3 + '}}'
        };
    return {
      id: makeId('lim', 3, rng),
      topic: 'lim',
      section: '2.3',
      level: 3,
      source: 'gen',
      title: 'Algebraic Limit: Rationalizing Conjugate',
      prompt: 'Evaluate $\\lim_{x \\to 0} \\frac{\\sqrt{x + ' + k3 + '} - \\sqrt{' + k3 + '}}{x}$.',
      steps: [
        {
          kind: 'mc', pace: 'recall',
          prompt: 'How do you clear the $0/0$ radical?',
          choices: mcR.choices, answer: mcR.answer,
          hint: 'Use the conjugate $(A - B)(A + B) = A^2 - B^2$.',
          explain: 'Multiplying by the conjugate turns the numerator into $(x + ' + k3 + ') - ' + k3 + ' = x$.',
          trap: 'Assuming $0/0$ with a square root goes to $-\\infty$.',
          workLine: '\\cdot\\frac{\\sqrt{x+' + k3 + '}+\\sqrt{' + k3 + '}}{\\sqrt{x+' + k3 + '}+\\sqrt{' + k3 + '}}'
        },
        finalStep
      ]
    };
  }

  /* 8. LIMITS AT INFINITY & ASYMPTOTES (2.5) */
  function genLiminf(level, rng) {
    if (level === 1) {
      var v = rInt(rng, -2, 2);
      var h = rInt(rng, -2, 2);
      var leftPts = sampleCurve(function (x) { return 1 / (x - v) + h; }, v - 4, v - 0.22, 30);
      var rightPts = sampleCurve(function (x) { return 1 / (x - v) + h; }, v + 0.22, v + 4, 30);
      var mc1 = shuffleMC(rng, '$+\\infty$', ['$-\\infty$', h === 0 ? '$1$' : ('$' + h + '$'), '$0$']);
      return {
        id: makeId('liminf', 1, rng),
        topic: 'liminf',
        section: '2.5',
        level: 1,
        source: 'gen',
        title: 'Read Asymptotes from a Graph',
        prompt: 'Use the graph of $f(x) = \\frac{1}{' + linFactor(v) + '}' + (h === 0 ? '' : (h > 0 ? ' + ' + h : ' - ' + (-h))) + '$ to identify its asymptotes.',
        graph: {
          xMin: v - 4, xMax: v + 4, yMin: h - 5, yMax: h + 5,
          curves: [
            { pts: leftPts, color: '#38bdf8' },
            { pts: rightPts, color: '#38bdf8' }
          ],
          asymptotes: [
            { type: 'v', val: v, label: 'x=' + v },
            { type: 'h', val: h, label: 'y=' + h }
          ]
        },
        steps: [
          {
            kind: 'num', pace: 'compute',
            prompt: 'Find the horizontal asymptote value $\\lim_{x \\to \\infty} f(x)$.',
            answer: h,
            hint: 'Look at the horizontal dashed line the curve settles onto as $x \\to \\infty$.',
            explain: '$\\lim_{x\\to\\infty} f(x) = ' + h + '$, so $y = ' + h + '$ is the HA.',
            trap: 'Swapping the horizontal asymptote $y = ' + h + '$ with the vertical asymptote $x = ' + v + '$.',
            workLine: '\\text{HA: } y = ' + h
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Find the vertical asymptote $x = \\text{?}$.',
            answer: v,
            hint: 'Where does the denominator $' + linFactor(v) + '$ vanish?',
            explain: 'Vertical asymptote at $x = ' + v + '$.',
            trap: 'Flipping the sign of $' + v + '$.',
            workLine: '\\text{VA: } x = ' + v
          },
          {
            kind: 'mc', pace: 'compute',
            prompt: 'What is $\\lim_{x \\to ' + v + '^+} f(x)$?',
            choices: mc1.choices, answer: mc1.answer,
            hint: 'Just to the RIGHT of $x = ' + v + '$, $x - (' + v + ') > 0$ is tiny and positive.',
            explain: 'The curve shoots upward to $+\\infty$ on the right side of $x = ' + v + '$.',
            trap: 'Confusing the left side ($-\\infty$) with the right side ($+\\infty$).',
            workLine: '\\lim_{x\\to ' + v + '^+} f(x) = +\\infty'
          }
        ]
      };
    }

    if (level === 2) {
      var a = rInt(rng, 2, 9);
      var b = rInt(rng, -5, 5);
      var d = rInt(rng, 1, 5);
      var e = rInt(rng, -5, 5);
      var top = polyStr([[a, 'x^2'], [b, 'x'], [1, '']]);
      var bot = polyStr([[d, 'x^2'], [e, 'x'], [-3, '']]);
      var ans = frac(a, d);
      var mc2 = shuffleMC(rng, 'Divide leading coefficients: $' + a + '/' + d + '$', ['Zero', '$\\infty$', 'Divide constant terms: $-1/3$']);
      return {
        id: makeId('liminf', 2, rng),
        topic: 'liminf',
        section: '2.5',
        level: 2,
        source: 'gen',
        title: 'Rational Limit at Infinity',
        prompt: 'Evaluate $\\lim_{x \\to \\infty} \\frac{' + top + '}{' + bot + '}$.',
        steps: [
          {
            kind: 'mc', pace: 'recall',
            prompt: 'Numerator and denominator have the same degree ($2$). How do you find the limit?',
            choices: mc2.choices, answer: mc2.answer,
            hint: 'Divide every term by $x^2$; lower-degree terms go to $0$.',
            explain: 'Same degree means ratio of leading coefficients.',
            trap: 'Using the constant terms instead of the leading $x^2$ coefficients.',
            workLine: '\\lim_{x\\to\\infty}\\frac{' + a + '}{' + d + '}'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Compute the limit (exact fraction).',
            answer: ans,
            hint: 'Simplify $' + a + '/' + d + '$.',
            explain: 'Limit $= ' + ans + '$.',
            trap: 'Forgetting to reduce the fraction.',
            workLine: '= ' + ans
          }
        ]
      };
    }

    // Level 3: Radical as x -> -infinity (sqrt(x^2) = -x!)
    var a3 = rInt(rng, 2, 5);
    var b3 = rInt(rng, 1, 7);
    var c3 = rInt(rng, 1, 4);
    var d3 = rInt(rng, 1, 5);
    var ans3 = frac(-a3, c3);
    var mc3 = shuffleMC(rng, '$\\sqrt{x^2} = |x| = -x$ (negative because $x < 0$)', ['$\\sqrt{x^2} = x$', '$\\sqrt{x^2} = x^2$', '$\\sqrt{x^2} = 1$']);
    return {
      id: makeId('liminf', 3, rng),
      topic: 'liminf',
      section: '2.5',
      level: 3,
      source: 'gen',
      title: 'Radical Limit as x → −∞',
      prompt: 'Evaluate $\\lim_{x \\to -\\infty} \\frac{\\sqrt{' + (a3 * a3) + 'x^2 + ' + b3 + '}}{' + (c3 === 1 ? '' : c3) + 'x + ' + d3 + '}$.',
      steps: [
        {
          kind: 'mc', pace: 'recall',
          prompt: 'When factoring $x^2$ out of $\\sqrt{\\dots}$ for $x \\to -\\infty$, what is $\\sqrt{x^2}$?',
          choices: mc3.choices, answer: mc3.answer,
          hint: 'Square roots are ALWAYS non-negative, and $x$ is negative, so $-x > 0$!',
          explain: 'For $x < 0$, $\\sqrt{x^2} = |x| = -x$.',
          trap: 'Writing $\\sqrt{x^2} = +x$ when $x \\to -\\infty$ (misses the minus sign!).',
          workLine: '\\sqrt{x^2} = -x \\text{ for } x < 0'
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'Evaluate the limit (exact fraction, include sign!).',
          answer: ans3,
          hint: '$\\frac{-' + a3 + 'x}{' + c3 + 'x} \\to ' + ans3 + '$.',
          explain: 'Limit $= ' + ans3 + '$.',
          trap: 'Dropping the minus sign from $\\sqrt{x^2} = -x$.',
          workLine: '= ' + ans3
        }
      ]
    };
  }

  /* 9. PRODUCT & QUOTIENT RULES (3.2) */
  function genProdquot(level, rng) {
    if (level === 1) {
      var a = rInt(rng, 1, 4), b = rInt(rng, -3, 4), c = rInt(rng, 1, 3), d = rInt(rng, 1, 5);
      var f1 = polyStr([[a, 'x'], [b, '']]);
      var g1 = polyStr([[c, 'x^2'], [d, '']]);
      var val = a * (c + d) + (a + b) * (2 * c);
      var mc = shuffleMC(rng, '$(fg)\' = f\'g + fg\'$', ['$(fg)\' = f\' \\cdot g\'$', '$(fg)\' = f\'g - fg\'$', '$(fg)\' = f\' + g\'$']);
      return {
        id: makeId('prodquot', 1, rng),
        topic: 'prodquot',
        section: '3.2',
        level: 1,
        source: 'gen',
        title: 'Product Rule Evaluation',
        prompt: 'Let $h(x) = (' + f1 + ')(' + g1 + ')$. Find $h\'(1)$.',
        steps: [
          {
            kind: 'mc', pace: 'recall',
            prompt: 'Which formula differentiates a product $f(x)g(x)$?',
            choices: mc.choices, answer: mc.answer,
            hint: 'First times derivative of second PLUS second times derivative of first.',
            explain: '$(fg)\' = f\'g + fg\'$.',
            trap: 'Multiplying $f\' \\cdot g\'$ directly.',
            workLine: 'h\'(x) = ' + a + '(' + g1 + ') + (' + f1 + ')(' + (2 * c) + 'x)'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Evaluate $h\'(1)$.',
            answer: val,
            hint: '$' + a + '(' + (c + d) + ') + (' + (a + b) + ')(' + (2 * c) + ')$.',
            explain: '$h\'(1) = ' + (a * (c + d)) + ' + ' + ((a + b) * 2 * c) + ' = ' + val + '$.',
            trap: 'Dropping one of the two Product Rule terms.',
            workLine: 'h\'(1) = ' + val
          }
        ]
      };
    }

    if (level === 2) {
      var a2 = rInt(rng, 1, 5), b2 = rInt(rng, -3, 4), c2 = rInt(rng, 1, 4), d2 = rInt(rng, 1, 4);
      if (a2 * d2 === b2 * c2) b2 += 1;
      var numS = polyStr([[a2, 'x'], [b2, '']]);
      var denS = polyStr([[c2, 'x'], [d2, '']]);
      var ans2 = frac(a2 * d2 - b2 * c2, d2 * d2);
      var mc2 = shuffleMC(rng, '$\\frac{f\'g - fg\'}{g^2}$', ['$\\frac{f\'}{g\'}$', '$\\frac{f\'g + fg\'}{g^2}$', '$\\frac{fg\' - f\'g}{g^2}$']);
      return {
        id: makeId('prodquot', 2, rng),
        topic: 'prodquot',
        section: '3.2',
        level: 2,
        source: 'gen',
        title: 'Quotient Rule Evaluation',
        prompt: 'Differentiate $f(x) = \\frac{' + numS + '}{' + denS + '}$ and find $f\'(0)$.',
        steps: [
          {
            kind: 'mc', pace: 'recall',
            prompt: 'Recall the Quotient Rule for $(f/g)\'$.',
            choices: mc2.choices, answer: mc2.answer,
            hint: 'Low d-high MINUS high d-low, over low squared.',
            explain: '$(f/g)\' = (f\'g - fg\') / g^2$.',
            trap: 'Reversing the subtraction order ($fg\' - f\'g$) or dividing $f\'/g\'$.',
            workLine: 'f\'(x) = \\frac{' + (a2 * d2 - b2 * c2) + '}{(' + denS + ')^2}'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Evaluate $f\'(0)$ (exact fraction).',
            answer: ans2,
            hint: '$\\frac{' + a2 + '(' + d2 + ') - (' + b2 + ')(' + c2 + ')}{' + d2 + '^2}$.',
            explain: '$f\'(0) = ' + ans2 + '$.',
            trap: 'Forgetting to square the denominator $' + d2 + '^2 = ' + (d2 * d2) + '$.',
            workLine: 'f\'(0) = ' + ans2
          }
        ]
      };
    }

    // Level 3: Expand cubic (x - r1)(x + r2)(x + r3) and find f''(1)
    var r1 = rInt(rng, 1, 3), r2 = rInt(rng, 1, 3), r3 = rInt(rng, 2, 4);
    var B = r2 + r3 - r1;
    var C = r2 * r3 - r1 * (r2 + r3);
    var D = -r1 * r2 * r3;
    var expStr = polyStr([[1, 'x^3'], [B, 'x^2'], [C, 'x'], [D, '']]);
    var fpStr = polyStr([[3, 'x^2'], [2 * B, 'x'], [C, '']]);
    var fpp1 = 6 + 2 * B;
    var mc3 = shuffleMC(rng, '$' + expStr + '$', [
      '$' + polyStr([[1, 'x^3'], [B + 2, 'x^2'], [C, 'x'], [D, '']]) + '$',
      '$' + polyStr([[1, 'x^3'], [B, 'x^2'], [C - 2, 'x'], [D, '']]) + '$',
      '$' + polyStr([[1, 'x^3'], [B === 0 ? -2 : -B, 'x^2'], [C, 'x'], [D, '']]) + '$'
    ]);
    return {
      id: makeId('prodquot', 3, rng),
      topic: 'prodquot',
      section: '3.2',
      level: 3,
      source: 'gen',
      title: 'Expand Triple Product for y\' and y\'\'',
      prompt: 'Expand $y = (x - ' + r1 + ')(x + ' + r2 + ')(x + ' + r3 + ')$ to find $y\'$ and $y\'\'(1)$.',
      steps: [
        {
          kind: 'mc', pace: 'compute',
          prompt: 'Expand $(x - ' + r1 + ')(x + ' + r2 + ')(x + ' + r3 + ')$ cleanly.',
          choices: mc3.choices, answer: mc3.answer,
          hint: 'First multiply $(x + ' + r2 + ')(x + ' + r3 + ') = x^2 + ' + (r2 + r3) + 'x + ' + (r2 * r3) + '$, then distribute $(x - ' + r1 + ')$.',
          explain: '$y = ' + expStr + '$.',
          trap: 'Sign or cross-term slip when multiplying three binomials.',
          workLine: 'y = ' + expStr
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'Differentiate twice ($y\' = ' + fpStr + '$) and evaluate $y\'\'(1)$.',
          answer: fpp1,
          hint: '$y\'\'(x) = 6x + ' + (2 * B) + '$. Plug in $x = 1$.',
          explain: '$y\'\'(1) = 6(1) + ' + (2 * B) + ' = ' + fpp1 + '$.',
          trap: 'Evaluating $y\'(1)$ instead of $y\'\'(1)$.',
          workLine: 'y\'\'(1) = ' + fpp1
        }
      ]
    };
  }

  /* 10. POSITION, VELOCITY & RATES (3.8) */
  function genPosvel(level, rng) {
    if (level === 1) {
      var h0 = pick(rng, [80, 100, 120, 150]);
      var v0 = rInt(rng, 4, 16);
      var t0 = rInt(rng, 1, 3);
      var vAns = -v0 - 32 * t0;
      var mc = shuffleMC(rng, '$v(t) = -' + v0 + ' - 32t$', ['$v(t) = -9.8t$', '$v(t) = -' + v0 + ' - 16t$', '$v(t) = ' + h0 + ' - 32t$']);
      return {
        id: makeId('posvel', 1, rng),
        topic: 'posvel',
        section: '3.8',
        level: 1,
        source: 'gen',
        title: 'Velocity from Given s(t)',
        prompt: 'A ball is thrown downward with height $s(t) = ' + h0 + ' - ' + v0 + 't - 16t^2$ (ft, $t$ in s). Find $v(' + t0 + ')$.',
        steps: [
          {
            kind: 'mc', pace: 'recall',
            prompt: 'Differentiate $s(t)$ to find $v(t)$.',
            choices: mc.choices, answer: mc.answer,
            hint: 'Differentiate the GIVEN $s(t)$ — do NOT inject $g = 9.8$!',
            explain: '$v(t) = s\'(t) = -' + v0 + ' - 32t$.',
            trap: 'Using $g = 9.8\\text{ m/s}^2$ instead of differentiating the given $s(t)$!',
            workLine: 'v(t) = -' + v0 + ' - 32t'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Compute $v(' + t0 + ')$ (include sign!).',
            answer: vAns,
            hint: '$-' + v0 + ' - 32(' + t0 + ')$.',
            explain: '$v(' + t0 + ') = ' + vAns + '\\text{ ft/s}$.',
            trap: 'Forgetting the minus sign (downward velocity is negative).',
            workLine: 'v(' + t0 + ') = ' + vAns + '\\text{ ft/s}'
          }
        ]
      };
    }

    if (level === 2) {
      var k = rInt(rng, 1, 4);
      var h02 = pick(rng, [10, 20, 32, 48]);
      var maxH = h02 + 16 * k * k;
      return {
        id: makeId('posvel', 2, rng),
        topic: 'posvel',
        section: '3.8',
        level: 2,
        source: 'gen',
        title: 'Projectile Peak Height',
        prompt: 'A projectile has height $s(t) = ' + h02 + ' + ' + (32 * k) + 't - 16t^2$ (ft). Find its maximum height.',
        steps: [
          {
            kind: 'num', pace: 'compute',
            prompt: 'Set velocity $v(t) = ' + (32 * k) + ' - 32t = 0$ to find the peak time $t$.',
            answer: k,
            hint: '$32t = ' + (32 * k) + '$.',
            explain: 'The projectile reaches its peak at $t = ' + k + '\\text{ s}$.',
            trap: 'Setting $s(t) = 0$ (hitting the ground) instead of $v(t) = 0$ (peak).',
            workLine: 'v(t) = 0 \\implies t = ' + k
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Compute the maximum height $s(' + k + ')$ (in ft).',
            answer: maxH,
            hint: '$' + h02 + ' + ' + (32 * k) + '(' + k + ') - 16(' + (k * k) + ')$.',
            explain: '$s(' + k + ') = ' + maxH + '\\text{ ft}$.',
            trap: 'Stopping at $t = ' + k + '$ without plugging back into $s(t)$.',
            workLine: 's(' + k + ') = ' + maxH + '\\text{ ft}'
          }
        ]
      };
    }

    // Level 3: Cubic motion — rest times and acceleration
    var r1 = rInt(rng, 1, 2);
    var r2 = r1 + 2;
    var mid = r1 + 1;
    var sExpr = polyStr([[1, 't^3'], [-3 * mid, 't^2'], [3 * r1 * r2, 't'], [5, '']]);
    var vExpr = polyStr([[3, 't^2'], [-6 * mid, 't'], [3 * r1 * r2, '']]);
    return {
      id: makeId('posvel', 3, rng),
      topic: 'posvel',
      section: '3.8',
      level: 3,
      source: 'gen',
      title: 'Particle Motion: Rest & Acceleration',
      prompt: 'A particle moves along a line with $s(t) = ' + sExpr + '$ ($t \\ge 0$). Find when it turns around and its acceleration at $t = ' + r2 + '$.',
      steps: [
        {
          kind: 'num', pace: 'compute',
          prompt: 'Factor $v(t) = ' + vExpr + ' = 3(t - ' + r1 + ')(t - ' + r2 + ')$. What is the LARGER rest time $t$?',
          answer: r2,
          hint: 'Solve $3(t - ' + r1 + ')(t - ' + r2 + ') = 0$.',
          explain: 'The particle is at rest at $t = ' + r1 + '$ and $t = ' + r2 + '$.',
          trap: 'Solving $a(t) = 0$ instead of $v(t) = 0$.',
          workLine: 'v(t) = 0 \\implies t = ' + r1 + ',\\;' + r2
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'Find the acceleration $a(' + r2 + ') = v\'(' + r2 + ')$.',
          answer: 6,
          hint: '$a(t) = 6t - ' + (6 * mid) + '$. Plug in $t = ' + r2 + '$.',
          explain: '$a(' + r2 + ') = 6(' + r2 + ') - ' + (6 * mid) + ' = 6$.',
          trap: 'Plugging into $s(t)$ instead of $a(t) = s\'\'(t)$.',
          workLine: 'a(' + r2 + ') = 6'
        }
      ]
    };
  }

  /* 11. IMPLICIT DIFFERENTIATION (3.5) */
  function genImplicit(level, rng) {
    if (level === 1) {
      var tr = pick(rng, [[3, 4, 5], [4, 3, 5], [5, 12, 13], [6, 8, 10]]);
      var x0 = tr[0], y0 = tr[1], R = tr[2];
      var mc = shuffleMC(rng, '$2x + 2y\\frac{dy}{dx} = 0$', ['$2x + 2y = 0$', '$2x + 2y\\frac{dy}{dx} = ' + (R * R) + '$', '$2x\\frac{dy}{dx} + 2y = 0$']);
      return {
        id: makeId('implicit', 1, rng),
        topic: 'implicit',
        section: '3.5',
        level: 1,
        source: 'gen',
        title: 'Implicit Slope on a Circle',
        prompt: 'Find $\\frac{dy}{dx}$ at $(' + x0 + ', ' + y0 + ')$ on the circle $x^2 + y^2 = ' + (R * R) + '$.',
        steps: [
          {
            kind: 'mc', pace: 'recall',
            prompt: 'Differentiate $x^2 + y^2 = ' + (R * R) + '$ implicitly w.r.t. $x$.',
            choices: mc.choices, answer: mc.answer,
            hint: 'Multiply the $y^2$ derivative by $\\frac{dy}{dx}$; the constant differentiates to $0$.',
            explain: '$2x + 2y\\frac{dy}{dx} = 0 \\implies \\frac{dy}{dx} = -\\frac{x}{y}$.',
            trap: 'Forgetting $\\frac{dy}{dx}$ on $y^2$ or forgetting $(' + (R * R) + ')\' = 0$.',
            workLine: '\\frac{dy}{dx} = -\\frac{x}{y}'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Evaluate $\\frac{dy}{dx}$ at $(' + x0 + ', ' + y0 + ')$ (exact fraction).',
            answer: frac(-x0, y0),
            hint: '$-x/y = -' + x0 + '/' + y0 + '$.',
            explain: 'Slope $= ' + frac(-x0, y0) + '$.',
            trap: 'Dropping the minus sign or flipping $y/x$.',
            workLine: '\\frac{dy}{dx}\\Big|_{(' + x0 + ',' + y0 + ')} = ' + frac(-x0, y0)
          }
        ]
      };
    }

    if (level === 2) {
      var a = rInt(rng, 2, 4), b = rInt(rng, 1, 3);
      var x02 = rInt(rng, 1, 3), y02 = rInt(rng, 1, 3);
      var c2 = a * x02 * x02 + b * y02 * y02;
      var ans2 = frac(-a * x02, b * y02);
      return {
        id: makeId('implicit', 2, rng),
        topic: 'implicit',
        section: '3.5',
        level: 2,
        source: 'gen',
        title: 'Implicit Slope on an Ellipse',
        prompt: 'Find $\\frac{dy}{dx}$ at $(' + x02 + ', ' + y02 + ')$ for $' + a + 'x^2 + ' + (b === 1 ? '' : b) + 'y^2 = ' + c2 + '$.',
        steps: [
          {
            kind: 'mc', pace: 'compute',
            prompt: 'Solve $' + (2 * a) + 'x + ' + (2 * b) + 'y\\frac{dy}{dx} = 0$ for $\\frac{dy}{dx}$.',
            choices: shuffleMC(rng, '$-\\frac{' + a + 'x}{' + (b === 1 ? '' : b) + 'y}$', ['$\\frac{' + a + 'x}{' + (b === 1 ? '' : b) + 'y}$', '$-\\frac{' + (b === 1 ? '' : b) + 'y}{' + a + 'x}$', '$-\\frac{' + a + '}{' + b + '}$']).choices,
            answer: 0, // overwritten below
            hint: 'Move $' + (2 * a) + 'x$ right and divide by $' + (2 * b) + 'y$.',
            explain: '$\\frac{dy}{dx} = -\\frac{' + a + 'x}{' + (b === 1 ? '' : b) + 'y}$.',
            trap: 'Forgetting the minus sign.',
            workLine: '\\frac{dy}{dx} = -\\frac{' + a + 'x}{' + (b === 1 ? '' : b) + 'y}'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Evaluate $\\frac{dy}{dx}$ at $(' + x02 + ', ' + y02 + ')$ (exact fraction).',
            answer: ans2,
            hint: '$-\\frac{' + a + '(' + x02 + ')}{' + b + '(' + y02 + ')}$.',
            explain: 'Slope $= ' + ans2 + '$.',
            trap: 'Swapping $x$ and $y$.',
            workLine: '= ' + ans2
          }
        ]
      };
    }

    // Level 3: x^2 + k*xy + y^2 = c (the xy Product Rule trap!)
    var k3 = rInt(rng, 1, 3);
    var x03 = rInt(rng, 1, 2), y03 = rInt(rng, 1, 3);
    var c3 = x03 * x03 + k3 * x03 * y03 + y03 * y03;
    var ans3 = frac(-(2 * x03 + k3 * y03), k3 * x03 + 2 * y03);
    var kStr = k3 === 1 ? '' : String(k3);
    var mcXY = shuffleMC(rng,
      '$' + kStr + 'y + ' + kStr + 'x\\frac{dy}{dx}$',
      ['$' + kStr + '\\frac{dy}{dx}$', '$' + kStr + 'x\\frac{dy}{dx}$', '$' + kStr + 'y\\frac{dy}{dx}$']
    );
    return {
      id: makeId('implicit', 3, rng),
      topic: 'implicit',
      section: '3.5',
      level: 3,
      source: 'gen',
      title: 'Implicit Diff: The xy Product Trap',
      prompt: 'Find $\\frac{dy}{dx}$ at $(' + x03 + ', ' + y03 + ')$ for $x^2 + ' + kStr + 'xy + y^2 = ' + c3 + '$.',
      steps: [
        {
          kind: 'mc', pace: 'recall',
          prompt: 'Differentiate the middle term $' + kStr + 'xy$ with respect to $x$.',
          choices: mcXY.choices, answer: mcXY.answer,
          hint: 'Use the Product Rule on $x \\cdot y$!',
          explain: '$\\frac{d}{dx}(' + kStr + 'xy) = ' + kStr + 'y + ' + kStr + 'x\\frac{dy}{dx}$.',
          trap: 'Dropping the Product Rule on $xy$ and losing the $' + kStr + 'y$ term!',
          workLine: '\\frac{d}{dx}(' + kStr + 'xy) = ' + kStr + 'y + ' + kStr + 'x\\frac{dy}{dx}'
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'Solve for $\\frac{dy}{dx} = -\\frac{2x + ' + kStr + 'y}{' + kStr + 'x + 2y}$ and evaluate at $(' + x03 + ', ' + y03 + ')$.',
          answer: ans3,
          hint: '$-\\frac{2(' + x03 + ') + ' + k3 + '(' + y03 + ')}{' + k3 + '(' + x03 + ') + 2(' + y03 + ')}$.',
          explain: 'Slope $= ' + ans3 + '$.',
          trap: 'Missing the minus sign when solving for $\\frac{dy}{dx}$.',
          workLine: '\\frac{dy}{dx} = ' + ans3
        }
      ]
    };
  }

  /* Fix level 2 implicit shuffled index cleanly */
  function genImplicitClean(level, rng) {
    var p = genImplicit(level, rng);
    if (level === 2) {
      // Rebuild step 0 with tracked shuffle
      var s0 = p.steps[0];
      var m = s0.workLine.replace('\\frac{dy}{dx} = ', '');
      var correct = '$' + m + '$';
      var idx = s0.choices.indexOf(correct);
      if (idx >= 0) s0.answer = idx;
    }
    return p;
  }

  /* 12. TRIG DERIVATIVES (3.3) */
  function genTrig(level, rng) {
    if (level === 1) {
      var bank = [
        { fn: '\\sin x', d: '\\cos x', wrong: ['-\\cos x', '\\sin x', '-\\sin x'], at0: 1 },
        { fn: '\\cos x', d: '-\\sin x', wrong: ['\\sin x', '-\\cos x', '\\cos x'], at0: 0 },
        { fn: '\\tan x', d: '\\sec^2 x', wrong: ['\\sec x \\tan x', '-\\csc^2 x', '\\cot x'], at0: 1 },
        { fn: '\\sec x', d: '\\sec x \\tan x', wrong: ['\\sec^2 x', '-\\sec x \\tan x', '\\tan x'], at0: 0 }
      ];
      var item = pick(rng, bank);
      var k = rInt(rng, 2, 6);
      var mc = shuffleMC(rng, '$' + k + item.d + '$', item.wrong.map(function (w) { return '$' + k + w + '$'; }));
      return {
        id: makeId('trig', 1, rng),
        topic: 'trig',
        section: '3.3',
        level: 1,
        source: 'gen',
        title: 'Trig Derivative Recall',
        prompt: 'Differentiate $f(x) = ' + k + item.fn + '$ and evaluate $f\'(0)$.',
        steps: [
          {
            kind: 'mc', pace: 'recall',
            prompt: 'Find $f\'(x)$.',
            choices: mc.choices, answer: mc.answer,
            hint: 'Watch the sign: co-functions ($\\cos, \\cot, \\csc$) get a minus sign.',
            explain: '$f\'(x) = ' + k + item.d + '$.',
            trap: 'Mixing up the sign on $(\\cos x)\' = -\\sin x$ vs $(\\sin x)\' = +\\cos x$.',
            workLine: 'f\'(x) = ' + k + item.d
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Evaluate $f\'(0)$.',
            answer: k * item.at0,
            hint: '$\\sin 0 = 0, \\cos 0 = 1, \\sec 0 = 1, \\tan 0 = 0$.',
            explain: '$f\'(0) = ' + (k * item.at0) + '$.',
            trap: 'Confusing $\\cos 0 = 1$ with $\\sin 0 = 0$.',
            workLine: 'f\'(0) = ' + (k * item.at0)
          }
        ]
      };
    }

    if (level === 2) {
      var k2 = rInt(rng, 1, 4);
      var a2 = 2 * k2;
      var slope = k2 * Math.sqrt(3);
      var mc2 = shuffleMC(rng, '$' + a2 + '\\cos x$', ['$-' + a2 + '\\cos x$', '$' + a2 + '\\sin x$', '$\\cos(' + a2 + 'x)$']);
      return {
        id: makeId('trig', 2, rng),
        topic: 'trig',
        section: '3.3',
        level: 2,
        source: 'gen',
        title: 'Trig Tangent Slope at π/6',
        prompt: 'Find the point and tangent slope for $f(x) = ' + a2 + '\\sin x$ at $x = \\frac{\\pi}{6}$.',
        steps: [
          {
            kind: 'num', pace: 'compute',
            prompt: 'Compute $y_0 = f(\\pi/6) = ' + a2 + '\\sin(\\pi/6)$.',
            answer: k2,
            hint: '$\\sin(\\pi/6) = 1/2$.',
            explain: '$f(\\pi/6) = ' + a2 + '(1/2) = ' + k2 + '$.',
            trap: 'Confusing $\\sin(\\pi/6) = 1/2$ with $\\cos(\\pi/6) = \\sqrt{3}/2$.',
            workLine: 'y_0 = ' + k2
          },
          {
            kind: 'mc', pace: 'recall',
            prompt: 'Find $f\'(x)$.',
            choices: mc2.choices, answer: mc2.answer,
            hint: '$(\\sin x)\' = \\cos x$.',
            explain: '$f\'(x) = ' + a2 + '\\cos x$.',
            trap: 'Adding a stray minus sign.',
            workLine: 'f\'(x) = ' + a2 + '\\cos x'
          },
          {
            kind: 'dec', pace: 'compute', allowPi: true,
            prompt: 'Compute the tangent slope $m = f\'(\\pi/6)$ (decimal or `' + k2 + '*sqrt(3)`).',
            answer: Math.round(slope * 10000) / 10000,
            tol: 0.03,
            hint: '$\\cos(\\pi/6) = \\sqrt{3}/2$, so $m = ' + k2 + '\\sqrt{3} \\approx ' + slope.toFixed(2) + '$.',
            explain: '$m = ' + k2 + '\\sqrt{3} \\approx ' + slope.toFixed(3) + '$.',
            trap: 'Leaving $f\'(x)$ unevaluated instead of computing the numeric slope!',
            workLine: 'm = ' + k2 + '\\sqrt{3} \\approx ' + slope.toFixed(2)
          }
        ]
      };
    }

    // Level 3: f(x) = k*x*cos(x) at x = pi/2 -> f'(pi/2) = -k*pi/2 (allowPi: true!)
    var k3 = rInt(rng, 1, 4);
    var kS = k3 === 1 ? '' : String(k3);
    var mc3 = shuffleMC(rng,
      '$' + kS + '(\\cos x - x\\sin x)$',
      ['$-' + kS + '\\sin x$', '$' + kS + '(\\cos x + x\\sin x)$', '$' + kS + 'x\\cos x$']
    );
    return {
      id: makeId('trig', 3, rng),
      topic: 'trig',
      section: '3.3',
      level: 3,
      source: 'gen',
      title: 'Product + Trig Slope at π/2',
      prompt: 'Differentiate $f(x) = ' + kS + 'x\\cos x$ and evaluate $f\'(\\pi/2)$.',
      steps: [
        {
          kind: 'mc', pace: 'compute',
          prompt: 'Apply the Product Rule to find $f\'(x)$.',
          choices: mc3.choices, answer: mc3.answer,
          hint: '$(x)\'\\cos x + x(\\cos x)\' = \\cos x - x\\sin x$.',
          explain: '$f\'(x) = ' + kS + '(\\cos x - x\\sin x)$.',
          trap: 'Forgetting the minus sign on $(\\cos x)\' = -\\sin x$.',
          workLine: 'f\'(x) = ' + kS + '(\\cos x - x\\sin x)'
        },
        {
          kind: 'dec', pace: 'compute', allowPi: true,
          prompt: 'Evaluate $f\'(\\pi/2)$ (enter `-' + kS + 'pi/2` or decimal).',
          answer: Math.round((-k3 * Math.PI / 2) * 10000) / 10000,
          tol: 0.03,
          hint: '$\\cos(\\pi/2) = 0$ and $\\sin(\\pi/2) = 1$, leaving $-' + kS + '\\pi/2$.',
          explain: '$f\'(\\pi/2) = -' + kS + '\\pi/2 \\approx ' + (-k3 * Math.PI / 2).toFixed(2) + '$.',
          trap: 'Dropping the minus sign or forgetting the factor of $x = \\pi/2$.',
          workLine: 'f\'(\\pi/2) = -' + kS + '\\pi/2'
        }
      ]
    };
  }

  /* 13. LOG & EXP DERIVATIVES (3.7) */
  function genLogder(level, rng) {
    if (level === 1) {
      var a = rInt(rng, 2, 7), b = rInt(rng, 2, 6), c = rInt(rng, 1, 5);
      var mc = shuffleMC(rng, '$\\frac{' + a + '}{x}$', ['$\\frac{' + (a * b) + '}{x}$', '$\\frac{' + a + '}{' + b + 'x}$', '$' + a + '\\ln(' + b + ')$']);
      return {
        id: makeId('logder', 1, rng),
        topic: 'logder',
        section: '3.7',
        level: 1,
        source: 'gen',
        title: 'Derivative of a ln(bx)',
        prompt: 'Differentiate $f(x) = ' + a + '\\ln(' + b + 'x)$ and evaluate $f\'(' + c + ')$.',
        steps: [
          {
            kind: 'mc', pace: 'compute',
            prompt: 'Find $f\'(x)$ and simplify.',
            choices: mc.choices, answer: mc.answer,
            hint: '$\\frac{d}{dx}\\ln(' + b + 'x) = \\frac{' + b + '}{' + b + 'x} = \\frac{1}{x}$.',
            explain: 'The $' + b + '$ cancels, leaving $f\'(x) = ' + a + '/x$.',
            trap: 'Leaving an extra factor of $' + b + '$ in the numerator or denominator.',
            workLine: 'f\'(x) = \\frac{' + a + '}{x}'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Evaluate $f\'(' + c + ')$ (exact fraction).',
            answer: frac(a, c),
            hint: 'Plug $x = ' + c + '$ into $' + a + '/x$.',
            explain: '$f\'(' + c + ') = ' + frac(a, c) + '$.',
            trap: 'Multiplying by $' + b + '$.',
            workLine: 'f\'(' + c + ') = ' + frac(a, c)
          }
        ]
      };
    }

    if (level === 2) {
      var k = rInt(rng, 1, 6);
      var mc2 = shuffleMC(rng, '$\\frac{2x}{x^2 + ' + k + '}$', ['$\\frac{1}{x^2 + ' + k + '}$', '$\\frac{2}{x^2 + ' + k + '}$', '$\\frac{x}{x^2 + ' + k + '}$']);
      return {
        id: makeId('logder', 2, rng),
        topic: 'logder',
        section: '3.7',
        level: 2,
        source: 'gen',
        title: 'Logarithm with Chain Rule',
        prompt: 'Differentiate $f(x) = \\ln(x^2 + ' + k + ')$ and find $f\'(1)$.',
        steps: [
          {
            kind: 'mc', pace: 'compute',
            prompt: 'Find $f\'(x)$.',
            choices: mc2.choices, answer: mc2.answer,
            hint: '$(\\ln u)\' = u\'/u$ with $u = x^2 + ' + k + '$ and $u\' = 2x$.',
            explain: '$f\'(x) = \\frac{2x}{x^2 + ' + k + '}$.',
            trap: 'Forgetting the chain factor $2x$ in the numerator!',
            workLine: 'f\'(x) = \\frac{2x}{x^2 + ' + k + '}'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Evaluate $f\'(1)$ (exact fraction).',
            answer: frac(2, 1 + k),
            hint: '$\\frac{2(1)}{1 + ' + k + '}$.',
            explain: '$f\'(1) = ' + frac(2, 1 + k) + '$.',
            trap: 'Forgetting to add $1^2 = 1$ in the denominator.',
            workLine: 'f\'(1) = ' + frac(2, 1 + k)
          }
        ]
      };
    }

    // Level 3: General exponential b^x
    var base = pick(rng, [2, 3, 5, 10]);
    var mc3 = shuffleMC(rng, '$' + base + '^x \\ln(' + base + ')$', ['$x \\cdot ' + base + '^{x-1}$', '$' + base + '^x$', '$\\frac{' + base + '^x}{\\ln(' + base + ')}$']);
    return {
      id: makeId('logder', 3, rng),
      topic: 'logder',
      section: '3.7',
      level: 3,
      source: 'gen',
      title: 'Exponential Base b^x Derivative',
      prompt: 'Differentiate $f(x) = ' + base + '^x$ and evaluate $f\'(1)$.',
      steps: [
        {
          kind: 'mc', pace: 'recall',
          prompt: 'Find $f\'(x)$.',
          choices: mc3.choices, answer: mc3.answer,
          hint: '$\\frac{d}{dx}(b^x) = b^x \\ln(b)$ — NEVER use Power Rule when $x$ is in the exponent!',
          explain: '$f\'(x) = ' + base + '^x \\ln(' + base + ')$.',
          trap: 'Using the Power Rule ($x\\cdot ' + base + '^{x-1}$) on an exponential function!',
          workLine: 'f\'(x) = ' + base + '^x \\ln(' + base + ')'
        },
        {
          kind: 'dec', pace: 'compute',
          prompt: 'Evaluate $f\'(1) = ' + base + '\\ln(' + base + ')$ (decimal to 2 places).',
          answer: Math.round(base * Math.log(base) * 10000) / 10000,
          tol: 0.03,
          hint: '$\\ln(' + base + ') \\approx ' + Math.log(base).toFixed(3) + '$.',
          explain: '$f\'(1) = ' + base + '\\ln(' + base + ') \\approx ' + (base * Math.log(base)).toFixed(2) + '$.',
          trap: 'Forgetting the $\\ln(' + base + ')$ factor.',
          workLine: 'f\'(1) \\approx ' + (base * Math.log(base)).toFixed(2)
        }
      ]
    };
  }

  /* 14. ANTIDERIVATIVES & IVP (4.8) */
  function genAntider(level, rng) {
    var a = rInt(rng, 1, 3), b = rInt(rng, -3, 3), c = rInt(rng, 1, 5);
    var fp = polyStr([[3 * a, 'x^2'], [2 * b, 'x'], [c, '']]);
    var Fstr = polyStr([[a, 'x^3'], [b, 'x^2'], [c, 'x']]);
    function F0(x) { return a * x * x * x + b * x * x + c * x; }

    var mc = shuffleMC(rng, '$' + Fstr + ' + C$', [
      '$' + polyStr([[6 * a, 'x'], [2 * b, '']]) + ' + C$',
      '$' + polyStr([[3 * a, 'x^3'], [2 * b, 'x^2'], [c, 'x']]) + ' + C$',
      '$' + Fstr + '$'
    ]);

    if (level === 1) {
      return {
        id: makeId('antider', 1, rng),
        topic: 'antider',
        section: '4.8',
        level: 1,
        source: 'gen',
        title: 'General Antiderivative',
        prompt: 'Find the general antiderivative $F(x)$ of $f(x) = ' + fp + '$, and compute $F(2)$ when $C = 0$.',
        steps: [
          {
            kind: 'mc', pace: 'compute',
            prompt: 'Find the most general antiderivative $F(x)$.',
            choices: mc.choices, answer: mc.answer,
            hint: 'Raise each power by $1$, divide by the new power, and add $+ C$.',
            explain: '$F(x) = ' + Fstr + ' + C$.',
            trap: 'Differentiating instead of antidifferentiating, or forgetting $+ C$.',
            workLine: 'F(x) = ' + Fstr + ' + C'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Evaluate $F(2)$ when $C = 0$.',
            answer: F0(2),
            hint: 'Plug $x = 2$ into $' + Fstr + '$.',
            explain: '$F(2) = ' + F0(2) + '$.',
            trap: 'Arithmetic slip on $2^3 = 8$.',
            workLine: 'F(2) = ' + F0(2)
          }
        ]
      };
    }

    if (level === 2) {
      var C = rInt(rng, -4, 6);
      var y1 = F0(1) + C;
      return {
        id: makeId('antider', 2, rng),
        topic: 'antider',
        section: '4.8',
        level: 2,
        source: 'gen',
        title: 'Initial Value Problem (IVP)',
        prompt: 'Solve the IVP: $f\'(x) = ' + fp + '$ with $f(1) = ' + y1 + '$. Find $f(2)$.',
        steps: [
          {
            kind: 'mc', pace: 'compute',
            prompt: 'Find the general antiderivative $f(x)$.',
            choices: mc.choices, answer: mc.answer,
            hint: 'Check by differentiating your answer back to $' + fp + '$.',
            explain: '$f(x) = ' + Fstr + ' + C$.',
            trap: 'Forgetting $+ C$.',
            workLine: 'f(x) = ' + Fstr + ' + C'
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Use $f(1) = ' + y1 + '$ to solve for $C$.',
            answer: C,
            hint: '$' + F0(1) + ' + C = ' + y1 + '$.',
            explain: '$C = ' + y1 + ' - (' + F0(1) + ') = ' + C + '$.',
            trap: 'Setting $C = ' + y1 + '$ (only true when the initial condition is at $x = 0$!).',
            workLine: 'C = ' + C
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Evaluate $f(2)$.',
            answer: F0(2) + C,
            hint: 'Plug $x = 2$ into $' + Fstr + ' + (' + C + ')$.',
            explain: '$f(2) = ' + F0(2) + ' + (' + C + ') = ' + (F0(2) + C) + '$.',
            trap: 'Forgetting to include $C = ' + C + '$.',
            workLine: 'f(2) = ' + (F0(2) + C)
          }
        ]
      };
    }

    // Level 3: Second-order IVP f''(x) = 6ax + 2b, f'(0) = v0, f(0) = y0
    var v0 = rInt(rng, -3, 4), y0 = rInt(rng, -2, 5);
    var fpp3 = polyStr([[6 * a, 'x'], [2 * b, '']]);
    var ans3 = a * 8 + b * 4 + v0 * 2 + y0;
    return {
      id: makeId('antider', 3, rng),
      topic: 'antider',
      section: '4.8',
      level: 3,
      source: 'gen',
      title: 'Second-Order IVP',
      prompt: 'Given $f\'\'(x) = ' + fpp3 + '$, $f\'(0) = ' + v0 + '$, and $f(0) = ' + y0 + '$, find $f(2)$.',
      steps: [
        {
          kind: 'num', pace: 'compute',
          prompt: 'Antidifferentiate once to get $f\'(x) = ' + polyStr([[3 * a, 'x^2'], [2 * b, 'x'], [v0, '']]) + '$. Evaluate $f\'(1)$.',
          answer: 3 * a + 2 * b + v0,
          hint: 'Use $f\'(0) = ' + v0 + '$ to fix the first constant, then plug in $x = 1$.',
          explain: '$f\'(1) = ' + (3 * a + 2 * b + v0) + '$.',
          trap: 'Forgetting the first integration constant $f\'(0) = ' + v0 + '$.',
          workLine: 'f\'(x) = ' + polyStr([[3 * a, 'x^2'], [2 * b, 'x'], [v0, '']])
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'Antidifferentiate again with $f(0) = ' + y0 + '$ and evaluate $f(2)$.',
          answer: ans3,
          hint: '$f(x) = ' + polyStr([[a, 'x^3'], [b, 'x^2'], [v0, 'x'], [y0, '']]) + '$. Plug in $x = 2$.',
          explain: '$f(2) = ' + ans3 + '$.',
          trap: 'Dropping the $' + v0 + 'x$ term when integrating the second time!',
          workLine: 'f(2) = ' + ans3
        }
      ]
    };
  }

  /* 15. AREAS & RIEMANN SUMS (5.1) */
  function genRiemann(level, rng) {
    if (level === 1) {
      var m = rInt(rng, 1, 3), b = rInt(rng, 1, 4);
      var isRight = rng() < 0.5;
      var xs = isRight ? [1, 2, 3, 4] : [0, 1, 2, 3];
      var lbl = isRight ? 'R_4' : 'L_4';
      var side = isRight ? 'right' : 'left';
      var sum = 0;
      var rows = xs.map(function (x, i) {
        var y = m * x + b;
        sum += y;
        return { label: '$x_' + (i + 1) + ' = ' + x + '$', cells: [{ kind: 'num', answer: y }] };
      });
      return {
        id: makeId('riemann', 1, rng),
        topic: 'riemann',
        section: '5.1',
        level: 1,
        source: 'gen',
        title: 'Riemann Sum Table (' + lbl + ')',
        prompt: 'Compute $' + lbl + '$ (' + side + ' endpoints, $n = 4$) for $f(x) = ' + polyStr([[m, 'x'], [b, '']]) + '$ on $[0, 4]$.',
        steps: [
          {
            kind: 'table', pace: 'compute',
            prompt: 'Here $\\Delta x = 1$. Fill in $f(x_i)$ for each ' + side + ' endpoint.',
            answer: 'table',
            table: { headers: ['$x_i$', '$f(x_i)$'], rows: rows },
            hint: 'Plug each $x_i$ into $' + polyStr([[m, 'x'], [b, '']]) + '$.',
            explain: 'Values: ' + xs.map(function (x) { return m * x + b; }).join(', ') + '.',
            trap: 'Using ' + (isRight ? 'left' : 'right') + ' endpoints instead of ' + side + ' endpoints.',
            workLine: '\\Delta x = 1,\\; f(x_i) = ' + xs.map(function (x) { return m * x + b; }).join(', ')
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Compute $' + lbl + ' = \\Delta x \\sum f(x_i)$.',
            answer: sum,
            hint: 'Add the four $f(x_i)$ values and multiply by $\\Delta x = 1$.',
            explain: '$' + lbl + ' = ' + sum + '$.',
            trap: 'Forgetting to multiply by $\\Delta x$.',
            workLine: lbl + ' = ' + sum
          }
        ]
      };
    }

    if (level === 2) {
      var c = rInt(rng, 0, 3);
      var xs2 = [1, 2, 3, 4];
      var sum2 = 0;
      var rows2 = xs2.map(function (x, i) {
        var y = x * x + c;
        sum2 += y;
        return { label: '$x_' + (i + 1) + ' = ' + x + '$', cells: [{ kind: 'num', answer: y }] };
      });
      var fStr = polyStr([[1, 'x^2'], [c, '']]);
      return {
        id: makeId('riemann', 2, rng),
        topic: 'riemann',
        section: '5.1',
        level: 2,
        source: 'gen',
        title: 'Right Riemann Sum R_4 for Quadratic',
        prompt: 'Approximate $\\int_0^4 (' + fStr + ')\\,dx$ using $R_4$ (right endpoints).',
        steps: [
          {
            kind: 'num', pace: 'compute',
            prompt: 'Find $\\Delta x = \\frac{b - a}{n}$.',
            answer: 1,
            hint: '$(4 - 0) / 4$.',
            explain: '$\\Delta x = 1$, right endpoints $1, 2, 3, 4$.',
            trap: 'Dividing by $n - 1$ instead of $n$.',
            workLine: '\\Delta x = 1'
          },
          {
            kind: 'table', pace: 'compute',
            prompt: 'Fill in $f(x_i) = ' + fStr + '$ at $x_i = 1, 2, 3, 4$.',
            answer: 'table',
            table: { headers: ['$x_i$', '$f(x_i)$'], rows: rows2 },
            hint: 'Square each $x_i$ and add $' + c + '$.',
            explain: 'Values: ' + xs2.map(function (x) { return x * x + c; }).join(', ') + '.',
            trap: 'Evaluating at $x = 0$ (that is $L_4$, not $R_4$).',
            workLine: 'f(x_i): ' + xs2.map(function (x) { return x * x + c; }).join(', ')
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Compute $R_4$.',
            answer: sum2,
            hint: 'Sum the four entries and multiply by $\\Delta x = 1$.',
            explain: '$R_4 = ' + sum2 + '$.',
            trap: 'Arithmetic slip in the sum.',
            workLine: 'R_4 = ' + sum2
          }
        ]
      };
    }

    // Level 3: Midpoint rule M_4 on [0, 8] (dx = 2, midpoints 1, 3, 5, 7 -> all clean integers!)
    var c3 = rInt(rng, 1, 4);
    var mids = [1, 3, 5, 7];
    var sum3 = 0;
    var rows3 = mids.map(function (x, i) {
      var y = x + c3;
      sum3 += y;
      return { label: '$m_' + (i + 1) + ' = ' + x + '$', cells: [{ kind: 'num', answer: y }, { kind: 'num', answer: 2 * y }] };
    });
    return {
      id: makeId('riemann', 3, rng),
      topic: 'riemann',
      section: '5.1',
      level: 3,
      source: 'gen',
      title: 'Midpoint Sum M_4 with Δx = 2',
      prompt: 'Compute the Midpoint Riemann sum $M_4$ for $f(x) = x + ' + c3 + '$ on $[0, 8]$.',
      steps: [
        {
          kind: 'num', pace: 'compute',
          prompt: 'Find $\\Delta x = \\frac{8 - 0}{4}$.',
          answer: 2,
          hint: '$8 / 4 = 2$.',
          explain: '$\\Delta x = 2$, so subintervals are $[0,2],[2,4],[4,6],[6,8]$ with midpoints $1,3,5,7$.',
          trap: 'Assuming $\\Delta x = 1$ without computing $(b-a)/n$!',
          workLine: '\\Delta x = 2'
        },
        {
          kind: 'table', pace: 'compute',
          prompt: 'Fill in $f(m_i)$ and rectangle area $\\Delta x \\cdot f(m_i)$ for each midpoint.',
          answer: 'table',
          table: { headers: ['Midpoint', '$f(m_i)$', '$\\Delta x\\cdot f(m_i)$'], rows: rows3 },
          hint: 'Here $\\Delta x = 2$, so double each $f(m_i)$ in the last column.',
          explain: 'Rectangle areas sum to $2(' + sum3 + ') = ' + (2 * sum3) + '$.',
          trap: 'Forgetting to multiply by $\\Delta x = 2$!',
          workLine: 'M_4 = 2(' + sum3 + ') = ' + (2 * sum3)
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'Sum the four rectangle areas to get $M_4$.',
          answer: 2 * sum3,
          hint: 'Add the last column.',
          explain: '$M_4 = ' + (2 * sum3) + '$.',
          trap: 'Adding $f(m_i)$ without multiplying by $\\Delta x = 2$.',
          workLine: 'M_4 = ' + (2 * sum3)
        }
      ]
    };
  }

  /* 16. DEFINITE INTEGRALS & FTC (5.2–5.4) */
  function genDefint(level, rng) {
    if (level === 1) {
      var m = pick(rng, [2, 4, 6]), c = rInt(rng, 1, 5), b = rInt(rng, 2, 5);
      var val = (m / 2) * b * b + c * b;
      var mc = shuffleMC(rng, '$' + polyStr([[m / 2, 'x^2'], [c, 'x']]) + '$', [
        '$' + m + '$',
        '$' + polyStr([[m, 'x^2'], [c, 'x']]) + '$',
        '$' + polyStr([[m / 2, 'x^2'], [c, '']]) + '$'
      ]);
      return {
        id: makeId('defint', 1, rng),
        topic: 'defint',
        section: '5.3',
        level: 1,
        source: 'gen',
        title: 'Definite Integral from 0 to b',
        prompt: 'Evaluate $\\int_0^' + b + ' (' + m + 'x + ' + c + ')\\,dx$.',
        steps: [
          {
            kind: 'mc', pace: 'compute',
            prompt: 'Find an antiderivative $F(x)$.',
            choices: mc.choices, answer: mc.answer,
            hint: 'Antiderivative of $' + m + 'x$ is $' + (m / 2) + 'x^2$; antiderivative of $' + c + '$ is $' + c + 'x$.',
            explain: '$F(x) = ' + polyStr([[m / 2, 'x^2'], [c, 'x']]) + '$.',
            trap: 'Forgetting the $x$ on the constant term $' + c + '$.',
            workLine: 'F(x) = ' + polyStr([[m / 2, 'x^2'], [c, 'x']])
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Compute $F(' + b + ') - F(0)$.',
            answer: val,
            hint: '$' + (m / 2) + '(' + (b * b) + ') + ' + c + '(' + b + ') - 0$.',
            explain: 'Integral $= ' + val + '$.',
            trap: 'Forgetting to divide $' + m + '$ by $2$.',
            workLine: 'F(' + b + ') - F(0) = ' + val
          }
        ]
      };
    }

    if (level === 2) {
      var p = rInt(rng, 1, 2), q = rInt(rng, -2, 2), r = rInt(rng, 1, 4);
      var a = rInt(rng, 1, 2), b2 = a + rInt(rng, 1, 2);
      var fStr = polyStr([[3 * p, 'x^2'], [2 * q, 'x'], [r, '']]);
      var Fstr = polyStr([[p, 'x^3'], [q, 'x^2'], [r, 'x']]);
      function F(x) { return p * x * x * x + q * x * x + r * x; }
      var mc2 = shuffleMC(rng, '$' + Fstr + '$', [
        '$' + polyStr([[6 * p, 'x'], [2 * q, '']]) + '$',
        '$' + polyStr([[3 * p, 'x^3'], [2 * q, 'x^2'], [r, 'x']]) + '$',
        '$' + polyStr([[p, 'x^3'], [q, 'x^2'], [r, '']]) + '$'
      ]);
      return {
        id: makeId('defint', 2, rng),
        topic: 'defint',
        section: '5.3',
        level: 2,
        source: 'gen',
        title: 'FTC Part 2: Nonzero Lower Bound',
        prompt: 'Evaluate $\\int_' + a + '^' + b2 + ' (' + fStr + ')\\,dx$.',
        steps: [
          {
            kind: 'mc', pace: 'compute',
            prompt: 'Find an antiderivative $F(x)$.',
            choices: mc2.choices, answer: mc2.answer,
            hint: 'Differentiate your choice to verify it equals $' + fStr + '$.',
            explain: '$F(x) = ' + Fstr + '$.',
            trap: 'Dropping $x$ from the constant term $' + r + '$.',
            workLine: 'F(x) = ' + Fstr
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Compute $F(' + b2 + ')$.',
            answer: F(b2),
            hint: 'Plug $x = ' + b2 + '$ into $' + Fstr + '$.',
            explain: '$F(' + b2 + ') = ' + F(b2) + '$.',
            trap: 'Arithmetic slip on cubes.',
            workLine: 'F(' + b2 + ') = ' + F(b2)
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Compute $F(' + b2 + ') - F(' + a + ')$.',
            answer: F(b2) - F(a),
            hint: '$F(' + a + ') = ' + F(a) + '$, so subtract $' + F(b2) + ' - (' + F(a) + ')$.',
            explain: '$\\int_' + a + '^' + b2 + ' = ' + (F(b2) - F(a)) + '$.',
            trap: 'Forgetting to subtract $F(' + a + ')$ when the lower bound is not $0$!',
            workLine: 'F(' + b2 + ') - F(' + a + ') = ' + (F(b2) - F(a))
          }
        ]
      };
    }

    // Level 3: FTC Part 1 with Chain Rule
    var k3 = pick(rng, [2, 3]);
    var c3 = rInt(rng, 1, 5);
    var a3 = rInt(rng, 1, 4);
    var ans3 = (1 + c3) * k3;
    var mc3 = shuffleMC(rng,
      '$' + k3 + 'x^' + (k3 - 1) + '(x^' + (2 * k3) + ' + ' + c3 + ')$',
      [
        '$x^' + (2 * k3) + ' + ' + c3 + '$',
        '$x^2 + ' + c3 + '$',
        '$' + k3 + 'x^' + (k3 - 1) + '(x^2 + ' + c3 + ')$'
      ]
    );
    return {
      id: makeId('defint', 3, rng),
      topic: 'defint',
      section: '5.3',
      level: 3,
      source: 'gen',
      title: 'FTC Part 1 + Chain Rule',
      prompt: 'If $g(x) = \\int_' + a3 + '^{x^' + k3 + '} (t^2 + ' + c3 + ')\\,dt$, find $g\'(1)$.',
      steps: [
        {
          kind: 'mc', pace: 'compute',
          prompt: 'Apply FTC Part 1 + Chain Rule to find $g\'(x)$.',
          choices: mc3.choices, answer: mc3.answer,
          hint: 'Substitute $t = x^' + k3 + '$ into $(t^2 + ' + c3 + ')$, then multiply by $(x^' + k3 + ')\' = ' + k3 + 'x^' + (k3 - 1) + '$.',
          explain: '$g\'(x) = ((x^' + k3 + ')^2 + ' + c3 + ')\\cdot ' + k3 + 'x^' + (k3 - 1) + '$.',
          trap: 'Forgetting the chain factor $(x^' + k3 + ')\' = ' + k3 + 'x^' + (k3 - 1) + '$!',
          workLine: 'g\'(x) = ' + k3 + 'x^' + (k3 - 1) + '(x^' + (2 * k3) + ' + ' + c3 + ')'
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'Evaluate $g\'(1)$.',
          answer: ans3,
          hint: '$' + k3 + '(1)(1 + ' + c3 + ')$.',
          explain: '$g\'(1) = ' + ans3 + '$.',
          trap: 'Plugging in the lower limit $a = ' + a3 + '$ (constants vanish when differentiated!).',
          workLine: 'g\'(1) = ' + ans3
        }
      ]
    };
  }

  /* 17. DERIVATIVES, TANGENTS & PARENT CURVES (2.6–3.1) */
  function genPower(level, rng) {
    if (level === 1) {
      // Parent-function sketch drill cycling through x^2, e^x, 1/x, ln x
      var parents = [
        {
          name: '$y = x^2$',
          xMin: -3, xMax: 3, yMin: -1, yMax: 5,
          curves: [{ pts: sampleCurve(function (x) { return x * x; }, -2.3, 2.3, 44), color: '#38bdf8' }],
          targets: [{ x: 0, y: 0, tol: 0.65, label: '(0, 0)' }, { x: 2, y: 4, tol: 0.65, label: '(2, 4)' }],
          plotPrompt: 'Plot the vertex $(0, 0)$ and point $(2, 4)$ on $y = x^2$.',
          mcPrompt: 'What is the range of $y = x^2$?',
          mcOk: '$[0, \\infty)$',
          mcBad: ['$(-\\infty, \\infty)$', '$(0, \\infty)$', '$[-1, \\infty)$'],
          trap: 'Including negative $y$-values in the range of $x^2$.'
        },
        {
          name: '$y = e^x$',
          xMin: -3, xMax: 3, yMin: -1, yMax: 5,
          curves: [{ pts: sampleCurve(function (x) { return Math.exp(x); }, -3, 1.6, 40), color: '#38bdf8' }],
          targets: [{ x: 0, y: 1, tol: 0.65, label: '(0, 1)' }, { x: 1, y: 2.72, tol: 0.65, label: '(1, e)' }],
          plotPrompt: 'Plot the $y$-intercept $(0, 1)$ and $(1, e) \\approx (1, 2.7)$ on $y = e^x$.',
          mcPrompt: 'What is the horizontal asymptote of $y = e^x$?',
          mcOk: '$y = 0$ as $x \\to -\\infty$',
          mcBad: ['$x = 0$', '$y = 1$', 'None'],
          trap: 'Plotting $(0, 0)$ instead of $(0, 1)$ since $e^0 = 1$.'
        },
        {
          name: '$y = 1/x$',
          xMin: -4, xMax: 4, yMin: -4, yMax: 4,
          curves: [
            { pts: sampleCurve(function (x) { return 1 / x; }, -4, -0.25, 28), color: '#38bdf8' },
            { pts: sampleCurve(function (x) { return 1 / x; }, 0.25, 4, 28), color: '#38bdf8' }
          ],
          targets: [{ x: 1, y: 1, tol: 0.65, label: '(1, 1)' }, { x: -1, y: -1, tol: 0.65, label: '(-1, -1)' }],
          plotPrompt: 'Plot the two symmetric landmarks $(1, 1)$ and $(-1, -1)$ on $y = 1/x$.',
          mcPrompt: 'Which lines are asymptotes of $y = 1/x$?',
          mcOk: 'Both $x = 0$ (VA) and $y = 0$ (HA)',
          mcBad: ['Only $x = 0$', 'Only $y = 0$', '$y = x$'],
          trap: 'Forgetting the third-quadrant branch $(-1, -1)$ of $1/x$.'
        },
        {
          name: '$y = \\ln x$',
          xMin: -1, xMax: 5, yMin: -3, yMax: 3,
          curves: [{ pts: sampleCurve(function (x) { return Math.log(x); }, 0.06, 5, 44), color: '#38bdf8' }],
          targets: [{ x: 1, y: 0, tol: 0.65, label: '(1, 0)' }, { x: 2.72, y: 1, tol: 0.65, label: '(e, 1)' }],
          plotPrompt: 'Plot the $x$-intercept $(1, 0)$ and $(e, 1) \\approx (2.7, 1)$ on $y = \\ln x$.',
          mcPrompt: 'What is the vertical asymptote of $y = \\ln x$?',
          mcOk: '$x = 0$ (as $x \\to 0^+$)',
          mcBad: ['$y = 0$', '$x = 1$', 'None'],
          trap: 'Confusing $\\ln 1 = 0$ with $\\ln 0 = 1$.'
        }
      ];
      var pf = pick(rng, parents);
      var mcP = shuffleMC(rng, pf.mcOk, pf.mcBad);
      return {
        id: makeId('power', 1, rng),
        topic: 'power',
        section: '2.6',
        level: 1,
        source: 'gen',
        title: 'Parent Curve Sketch: ' + pf.name,
        prompt: 'Plot key landmarks and identify properties of the parent curve ' + pf.name + '.',
        steps: [
          {
            kind: 'plot', pace: 'compute',
            prompt: pf.plotPrompt,
            answer: 'plot',
            plot: {
              mode: 'points',
              xMin: pf.xMin, xMax: pf.xMax, yMin: pf.yMin, yMax: pf.yMax,
              curves: pf.curves,
              targets: pf.targets
            },
            hint: 'Tap each landmark coordinate directly on the grid.',
            explain: 'Landmarks placed on ' + pf.name + '.',
            trap: pf.trap,
            workLine: pf.name + ' \\text{ landmarks}'
          },
          {
            kind: 'mc', pace: 'recall',
            prompt: pf.mcPrompt,
            choices: mcP.choices, answer: mcP.answer,
            hint: 'Check the graph behavior near the axes.',
            explain: 'Correct: ' + pf.mcOk + '.',
            trap: pf.trap,
            workLine: pf.mcOk
          }
        ]
      };
    }

    if (level === 2) {
      var a = rInt(rng, 1, 3), b = rInt(rng, -3, 3), c = rInt(rng, -2, 4);
      var x0 = pick(rng, [-1, 1, 2]);
      var fExpr = polyStr([[a, 'x^3'], [b, 'x^2'], [c, '']]);
      var fpExpr = polyStr([[3 * a, 'x^2'], [2 * b, 'x']]);
      var y0 = a * x0 * x0 * x0 + b * x0 * x0 + c;
      var m = 3 * a * x0 * x0 + 2 * b * x0;
      var yInt = y0 - m * x0;
      return {
        id: makeId('power', 2, rng),
        topic: 'power',
        section: '3.1',
        level: 2,
        source: 'gen',
        title: 'Power Rule & Tangent Line',
        prompt: 'Find the tangent line $y = mx + b$ to $f(x) = ' + fExpr + '$ at $x = ' + x0 + '$.',
        steps: [
          {
            kind: 'num', pace: 'compute',
            prompt: 'Find $y_0 = f(' + x0 + ')$.',
            answer: y0,
            hint: 'Plug $x = ' + x0 + '$ into $' + fExpr + '$.',
            explain: '$y_0 = ' + y0 + '$.',
            trap: 'Sign error on $(' + x0 + ')^3$.',
            workLine: 'f(' + x0 + ') = ' + y0
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Differentiate ($f\'(x) = ' + fpExpr + '$) and find slope $m = f\'(' + x0 + ')$.',
            answer: m,
            hint: 'Plug $x = ' + x0 + '$ into $' + fpExpr + '$.',
            explain: 'Slope $m = ' + m + '$.',
            trap: 'Writing $(x^3)\' = 2x^2$ instead of $3x^2$.',
            workLine: 'm = f\'(' + x0 + ') = ' + m
          },
          {
            kind: 'num', pace: 'compute',
            prompt: 'Find the $y$-intercept $b = y_0 - m x_0$ of the tangent line.',
            answer: yInt,
            hint: '$' + y0 + ' - (' + m + ')(' + x0 + ')$.',
            explain: 'Tangent line is $y = ' + polyStr([[m, 'x'], [yInt, '']]) + '$.',
            trap: 'Using $y_0$ directly as the $y$-intercept when $x_0 \\ne 0$.',
            workLine: 'y = ' + polyStr([[m, 'x'], [yInt, '']])
          }
        ]
      };
    }

    // Level 3: Negative & fractional exponents a/x^2 + b*sqrt(x) at x = 1
    var a3 = rInt(rng, 1, 5), b3 = pick(rng, [1, 3, 5, 7]);
    var ans3 = frac(-4 * a3 + b3, 2);
    var mc3 = shuffleMC(rng,
      '$-' + (2 * a3) + 'x^{-3} + \\frac{' + b3 + '}{2}x^{-1/2}$',
      [
        '$' + (2 * a3) + 'x^{-1} + \\frac{' + b3 + '}{2}x^{1/2}$',
        '$-' + a3 + 'x^{-3} + ' + b3 + 'x^{-1/2}$',
        '$-' + (2 * a3) + 'x^{-3} + ' + b3 + 'x^{-1/2}$'
      ]
    );
    return {
      id: makeId('power', 3, rng),
      topic: 'power',
      section: '3.1',
      level: 3,
      source: 'gen',
      title: 'Negative & Fractional Exponents',
      prompt: 'Differentiate $f(x) = \\frac{' + a3 + '}{x^2} + ' + b3 + '\\sqrt{x}$ and evaluate $f\'(1)$.',
      steps: [
        {
          kind: 'mc', pace: 'compute',
          prompt: 'Rewrite as $' + a3 + 'x^{-2} + ' + b3 + 'x^{1/2}$ and differentiate.',
          choices: mc3.choices, answer: mc3.answer,
          hint: 'Power rule: $(x^{-2})\' = -2x^{-3}$ and $(x^{1/2})\' = \\frac{1}{2}x^{-1/2}$.',
          explain: '$f\'(x) = -' + (2 * a3) + 'x^{-3} + \\frac{' + b3 + '}{2}x^{-1/2}$.',
          trap: 'Decreasing $-2$ to $-1$ instead of $-3$!',
          workLine: 'f\'(x) = -' + (2 * a3) + 'x^{-3} + \\frac{' + b3 + '}{2}x^{-1/2}'
        },
        {
          kind: 'num', pace: 'compute',
          prompt: 'Evaluate $f\'(1)$ (exact fraction).',
          answer: ans3,
          hint: '$-' + (2 * a3) + ' + \\frac{' + b3 + '}{2}$.',
          explain: '$f\'(1) = ' + ans3 + '$.',
          trap: 'Forgetting the minus sign on $-' + (2 * a3) + '$.',
          workLine: 'f\'(1) = ' + ans3
        }
      ]
    };
  }

  var GENERATORS = {
    chain: genChain,
    relrates: genRelrates,
    shapes: genShapes,
    maxmin: genMaxmin,
    optim: genOptim,
    lhop: genLhop,
    lim: genLim,
    liminf: genLiminf,
    prodquot: genProdquot,
    posvel: genPosvel,
    implicit: genImplicitClean,
    trig: genTrig,
    logder: genLogder,
    antider: genAntider,
    riemann: genRiemann,
    defint: genDefint,
    power: genPower
  };

  function fallbackRng() {
    var s = 1380138;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function buildSteps(topic, level, rng) {
    var gen = GENERATORS[topic];
    if (!gen) {
      throw new Error('M138Steps: unknown topic "' + topic + '"');
    }
    var lvl = (level === 1 || level === 2 || level === 3) ? level : 2;
    var r = typeof rng === 'function' ? rng : fallbackRng();
    return gen(lvl, r);
  }

  var api = {
    buildSteps: buildSteps,
    topics: function () { return Object.keys(GENERATORS); },
    GENERATORS: GENERATORS
  };

  if (typeof root !== 'undefined') root.M138Steps = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
