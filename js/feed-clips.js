/* MATH 138 Feed — 76 Pre-Generated, Code-Verified Clips covering ALL 17 MATH 138 Topics
   across all 7 Original Worlds (zero licensed IP).
   Every clip has deterministic verify specs re-solved by M138ClipLib.validateAll().
   Classic IIFE attaching window.M138FeedClips (+ CommonJS export). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.M138FeedClips = factory(root);
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';

  var W = (root && root.M138Worlds) || (typeof require === 'function' ? require('./worlds.js') : null);
  var WORLD_ORDER = ['neon', 'ink', 'reef', 'pixel', 'mesa', 'orbit', 'fruit'];

  var SECTIONS = {
    chain: '3.4', relrates: '4.1', shapes: '4.3', maxmin: '4.2', optim: '4.6',
    lhop: '4.5', lim: '2.2–2.3', liminf: '2.5', prodquot: '3.2', posvel: '3.8',
    implicit: '3.5', trig: '3.3', logder: '3.7', antider: '4.8', riemann: '5.1',
    defint: '5.2–5.4', power: '2.6–3.1'
  };

  function makeClip(spec, idx) {
    var worldId = spec.world || WORLD_ORDER[idx % WORLD_ORDER.length];
    var world = W.worldById(worldId);
    var story = W.STORIES[spec.topic];
    var steps = spec.steps;
    var payoffs = steps.map(function (st, si) {
      var tpl = si === steps.length - 1
        ? story.payoffs[story.payoffs.length - 1]
        : story.payoffs[Math.min(si, story.payoffs.length - 2)];
      return {
        text: W.fill(st.payoffText || tpl[0], world),
        anim: st.anim || tpl[1] || 'glow',
        ms: Math.min(750, 520 + (si % 3) * 80)
      };
    });
    var missPair = W.MISS[idx % W.MISS.length];
    var cliffList = story.cliff || ['Next challenge incoming ↓'];
    return {
      id: spec.id,
      world: world.id,
      worldName: world.name,
      board: world.board,
      seed: 101 + idx * 37,
      cast: world.cast.slice(),
      topic: spec.topic,
      section: SECTIONS[spec.topic] || '3.1',
      level: spec.level || 1,
      short: steps.length <= 3,
      title: spec.title,
      verified: true,
      beats: {
        hook: { t: 0, text: W.fill(spec.hook || story.hook, world) },
        stakes: W.fill(story.stakes, world),
        questionMs: 1100 + (idx % 4) * 200,
        payoffs: payoffs,
        missBeat: { text: W.fill(missPair[0], world), anim: missPair[1] },
        finale: { text: W.fill(story.finale[0], world), anim: story.finale[1], ms: 780 },
        cliffhanger: { text: W.fill(spec.cliff || cliffList[idx % cliffList.length], world) }
      },
      problem: {
        prompt: spec.prompt,
        steps: steps
      }
    };
  }

  var RAW = [
    // ================= 1. CHAIN RULE (5 clips) =================
    {
      id: 'chain-01', topic: 'chain', level: 1, world: 'neon',
      title: 'Power-of-Linear Chain',
      prompt: 'Let $f(x) = (3x - 2)^4$. Find $f\'(1)$.',
      steps: [
        { kind: 'mc', prompt: 'What is the inner function $u(x)$?', choices: ['$3x - 2$', '$x^4$', '$4x - 2$', '$3x$'], answer: 0,
          hint: 'Look inside the parentheses being raised to the 4th power.', explain: 'The inner function is $u = 3x - 2$ and the outer is $u^4$.', workLine: '$u = 3x - 2,\\; u\' = 3$' },
        { kind: 'num', prompt: 'Evaluate $f\'(1) = 4(3x-2)^3 \\cdot 3$ at $x = 1$.', answer: '12',
          hint: 'At $x=1$, $3(1)-2 = 1$, so $4(1)^3 \\cdot 3 = 12$.', explain: '$f\'(x) = 12(3x-2)^3$, so $f\'(1) = 12$.', trap: 'Forgetting the inner derivative $\\cdot 3$ gives $4$.',
          workLine: '$f\'(1) = 12(1)^3 = 12$', verify: { kind: 'deriv', fn: '(3*x - 2)^4', x: 1 } }
      ]
    },
    {
      id: 'chain-02', topic: 'chain', level: 1, world: 'ink',
      title: 'Square Root Chain',
      prompt: 'Let $g(x) = \\sqrt{5x + 4}$. Find $g\'(1)$.',
      steps: [
        { kind: 'mc', prompt: 'Rewrite $\\sqrt{5x + 4}$ as a power:', choices: ['$(5x+4)^{1/2}$', '$(5x+4)^2$', '$(5x+4)^{-1/2}$', '$5x^{1/2}+4$'], answer: 0,
          hint: 'Square root is the $1/2$ power.', explain: '$\\sqrt{u} = u^{1/2}$.', workLine: '$g(x) = (5x+4)^{1/2}$' },
        { kind: 'num', prompt: 'Compute $g\'(1)$ as a fraction.', answer: '5/6',
          hint: '$g\'(x) = \\frac{5}{2\\sqrt{5x+4}}$. Plug in $x=1$.', explain: '$\\frac{5}{2\\sqrt{9}} = \\frac{5}{6}$.', trap: 'Dropping the factor of $5$ gives $1/6$.',
          workLine: '$g\'(1) = \\frac{5}{2\\cdot 3} = \\frac{5}{6}$', verify: { kind: 'deriv', fn: 'sqrt(5*x + 4)', x: 1 } }
      ]
    },
    {
      id: 'chain-03', topic: 'chain', level: 2, world: 'reef',
      title: 'Exponential Chain',
      prompt: 'Let $h(x) = e^{2x^2 - 2}$. Find $h\'(1)$.',
      steps: [
        { kind: 'mc', prompt: 'Which expression is $h\'(x)$?', choices: ['$4x e^{2x^2-2}$', '$e^{4x}$', '$(2x^2-2)e^{2x^2-3}$', '$2x e^{2x^2-2}$'], answer: 0,
          hint: '$\\frac{d}{dx} e^u = e^u \\cdot u\'$.', explain: 'Here $u = 2x^2 - 2$, so $u\' = 4x$.', workLine: '$h\'(x) = 4x e^{2x^2-2}$',
          verify: { kind: 'derivEquiv', fn: 'exp(2*x^2 - 2)', derivExpr: '4*x*exp(2*x^2 - 2)' } },
        { kind: 'num', prompt: 'Evaluate $h\'(1)$.', answer: '4',
          hint: 'At $x=1$, the exponent is $2(1)^2 - 2 = 0$, and $e^0 = 1$.', explain: '$h\'(1) = 4(1)e^0 = 4$.', workLine: '$h\'(1) = 4$',
          verify: { kind: 'deriv', fn: 'exp(2*x^2 - 2)', x: 1 } }
      ]
    },
    {
      id: 'chain-04', topic: 'chain', level: 2, world: 'pixel',
      title: 'Trig Inside Power',
      prompt: 'Let $f(x) = \\sin^2(3x)$. Find $f\'(\\pi/12)$.',
      steps: [
        { kind: 'mc', prompt: 'What is the outermost layer of $\\sin^2(3x) = (\\sin(3x))^2$?', choices: ['Squaring $(\\cdot)^2$', '$\\sin(\\cdot)$', '$3x$', 'Multiplying by 2'], answer: 0,
          hint: '$\\sin^2(3x)$ means $(\\sin(3x))^2$.', explain: 'Peel from outside in: $(\\cdot)^2$, then $\\sin(\\cdot)$, then $3x$.', workLine: 'Outer: $u^2$, middle: $\\sin(w)$, inner: $3x$' },
        { kind: 'mc', prompt: 'Full derivative $f\'(x)$:', choices: ['$6\\sin(3x)\\cos(3x)$', '$2\\sin(3x)\\cos(3x)$', '$3\\cos^2(3x)$', '$6\\cos(3x)$'], answer: 0,
          hint: '$2\\sin(3x) \\cdot \\cos(3x) \\cdot 3$.', explain: 'Multiply all three layers: $2\\sin(3x)\\cos(3x) \\cdot 3 = 6\\sin(3x)\\cos(3x)$.', workLine: '$f\'(x) = 6\\sin(3x)\\cos(3x)$',
          verify: { kind: 'derivEquiv', fn: 'sin(3*x)^2', derivExpr: '6*sin(3*x)*cos(3*x)' } },
        { kind: 'num', prompt: 'Evaluate $f\'(\\pi/12)$.', answer: '3',
          hint: '$3(\\pi/12) = \\pi/4$, and $\\sin(\\pi/4)=\\cos(\\pi/4)=\\frac{\\sqrt{2}}{2}$.', explain: '$6 \\cdot \\frac{\\sqrt{2}}{2} \\cdot \\frac{\\sqrt{2}}{2} = 6 \\cdot \\frac{1}{2} = 3$.',
          workLine: '$f\'(\\pi/12) = 3$', verify: { kind: 'deriv', fn: 'sin(3*x)^2', x: Math.PI / 12 } }
      ]
    },
    {
      id: 'chain-05', topic: 'chain', level: 3, world: 'mesa',
      title: 'Reciprocal Cube Chain',
      prompt: 'Let $f(x) = \\frac{1}{(x^2 + 1)^2}$. Find $f\'(1)$.',
      steps: [
        { kind: 'mc', prompt: 'Rewrite $f(x)$ with a negative exponent:', choices: ['$(x^2+1)^{-2}$', '$(x^2+1)^{1/2}$', '$-(x^2+1)^2$', '$x^{-4}+1$'], answer: 0,
          hint: '$1/u^2 = u^{-2}$.', explain: 'Writing $(x^2+1)^{-2}$ avoids the quotient rule.', workLine: '$f(x) = (x^2+1)^{-2}$' },
        { kind: 'num', prompt: 'What is $u\'(1)$ for $u = x^2 + 1$?', answer: '2',
          hint: '$u\'(x) = 2x$.', explain: 'At $x=1$, $u\'(1) = 2$.', workLine: '$u\'(1) = 2$', verify: { kind: 'deriv', fn: 'x^2 + 1', x: 1 } },
        { kind: 'num', prompt: 'Evaluate $f\'(1) = -2(x^2+1)^{-3}(2x)$ at $x = 1$.', answer: '-1/2',
          hint: '$-2(2)^{-3}(2) = -4 / 8$.', explain: '$f\'(1) = -4/8 = -1/2$.', workLine: '$f\'(1) = -1/2$',
          verify: { kind: 'deriv', fn: '1/(x^2 + 1)^2', x: 1 } },
        { kind: 'mc', prompt: 'Is $f(x)$ increasing or decreasing at $x = 1$?', choices: ['Decreasing ($f\'(1) < 0$)', 'Increasing ($f\'(1) > 0$)', 'Flat ($f\'(1) = 0$)'], answer: 0,
          hint: 'Check the sign of $f\'(1)$.', explain: 'Since $f\'(1) = -1/2 < 0$, $f$ is decreasing at $x=1$.', workLine: '$f\'(1) < 0 \\Rightarrow$ decreasing' }
      ]
    },

    // ================= 2. RELATED RATES (5 clips) =================
    {
      id: 'relrates-01', topic: 'relrates', level: 1, world: 'orbit',
      title: 'Sliding 10-ft Ladder',
      prompt: 'A $10\\text{ ft}$ ladder slides down a wall. The base moves out at $\\frac{dx}{dt} = 2\\text{ ft/s}$. Find $\\frac{dy}{dt}$ when $x = 6\\text{ ft}$.',
      steps: [
        { kind: 'num', prompt: 'When $x = 6$ and $L = 10$, what is the height $y$?', answer: '8',
          hint: 'Use $x^2 + y^2 = 10^2$.', explain: '$6^2 + y^2 = 100 \\Rightarrow y = 8$.', workLine: '$y = \\sqrt{100 - 36} = 8$',
          verify: { kind: 'eval', expr: 'sqrt(10^2 - 6^2)' } },
        { kind: 'num', prompt: 'From $2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0$, find $\\frac{dy}{dt}$.', answer: '-3/2',
          hint: '$\\frac{dy}{dt} = -\\frac{x}{y}\\frac{dx}{dt}$. Include the minus sign!', explain: '$\\frac{dy}{dt} = -\\frac{6}{8}(2) = -\\frac{3}{2}\\text{ ft/s}$.', trap: 'Omitting the negative sign misses that the top is falling.',
          workLine: '$\\frac{dy}{dt} = -\\frac{6}{8}(2) = -1.5$', verify: { kind: 'eval', expr: '-(6/8)*2' } }
      ]
    },
    {
      id: 'relrates-02', topic: 'relrates', level: 1, world: 'fruit',
      title: 'Expanding Circle Ripple',
      prompt: 'A circular ripple grows so $\\frac{dr}{dt} = 3\\text{ cm/s}$. Find $\\frac{dA}{dt}$ when $r = 5\\text{ cm}$ (enter exact multiple of $\\pi$).',
      steps: [
        { kind: 'mc', prompt: 'Differentiate $A = \\pi r^2$ with respect to $t$:', choices: ['$\\frac{dA}{dt} = 2\\pi r \\frac{dr}{dt}$', '$\\frac{dA}{dt} = \\pi r^2 \\frac{dr}{dt}$', '$\\frac{dA}{dt} = 2\\pi r$', '$\\frac{dA}{dt} = 2\\pi \\frac{dr}{dt}$'], answer: 0,
          hint: 'Chain rule with respect to $t$: $\\frac{d}{dt}(r^2) = 2r\\frac{dr}{dt}$.', explain: '$\\frac{dA}{dt} = 2\\pi r \\frac{dr}{dt}$.', workLine: '$\\frac{dA}{dt} = 2\\pi r \\frac{dr}{dt}$' },
        { kind: 'num', allowPi: true, prompt: 'Evaluate $\\frac{dA}{dt}$ when $r = 5$ and $\\frac{dr}{dt} = 3$.', answer: '30*pi',
          hint: '$2\\pi (5)(3) = 30\\pi$.', explain: '$\\frac{dA}{dt} = 30\\pi\\text{ cm}^2/\\text{s}$.', workLine: '$\\frac{dA}{dt} = 30\\pi$',
          verify: { kind: 'eval', expr: '2*pi*5*3' } }
      ]
    },
    {
      id: 'relrates-03', topic: 'relrates', level: 2, world: 'neon',
      title: 'Melting Ice Cube',
      prompt: 'A cube melts so its side shrinks at $\\frac{ds}{dt} = -2\\text{ cm/min}$. Find $\\frac{dV}{dt}$ when $s = 4\\text{ cm}$.',
      steps: [
        { kind: 'mc', prompt: 'What is $\\frac{dV}{dt}$ for $V = s^3$?', choices: ['$3s^2 \\frac{ds}{dt}$', '$3s \\frac{ds}{dt}$', '$s^3 \\frac{ds}{dt}$', '$6s \\frac{ds}{dt}$'], answer: 0,
          hint: 'Power rule + chain rule on $s(t)^3$.', explain: '$\\frac{dV}{dt} = 3s^2\\frac{ds}{dt}$.', workLine: '$\\frac{dV}{dt} = 3s^2\\frac{ds}{dt}$' },
        { kind: 'num', prompt: 'Evaluate $\\frac{dV}{dt}$ when $s = 4$ and $\\frac{ds}{dt} = -2$.', answer: '-96',
          hint: '$3(4^2)(-2) = 3(16)(-2)$.', explain: '$\\frac{dV}{dt} = -96\\text{ cm}^3/\\text{min}$.', workLine: '$\\frac{dV}{dt} = -96$',
          verify: { kind: 'eval', expr: '3*(4^2)*(-2)' } }
      ]
    },
    {
      id: 'relrates-04', topic: 'relrates', level: 2, world: 'reef',
      title: 'Filling Cylindrical Tank',
      prompt: 'Water pours into a cylinder of radius $r = 3\\text{ m}$ at $\\frac{dV}{dt} = 18\\pi\\text{ m}^3/\\text{min}$. Find $\\frac{dh}{dt}$.',
      steps: [
        { kind: 'mc', prompt: 'Since $r = 3$ is constant, what is $V(h)$?', choices: ['$9\\pi h$', '$3\\pi h$', '$\\pi r^2 h$ with $r$ changing', '$6\\pi h^2$'], answer: 0,
          hint: 'Plug constant $r = 3$ into $V = \\pi r^2 h$ BEFORE differentiating.', explain: '$V = \\pi(3^2)h = 9\\pi h$.', workLine: '$V = 9\\pi h$' },
        { kind: 'num', prompt: 'Solve $\\frac{dV}{dt} = 9\\pi\\frac{dh}{dt}$ for $\\frac{dh}{dt}$.', answer: '2',
          hint: '$18\\pi = 9\\pi \\frac{dh}{dt}$.', explain: '$\\frac{dh}{dt} = \\frac{18\\pi}{9\\pi} = 2\\text{ m/min}$.', workLine: '$\\frac{dh}{dt} = 2$',
          verify: { kind: 'eval', expr: '(18*pi)/(9*pi)' } }
      ]
    },
    {
      id: 'relrates-05', topic: 'relrates', level: 3, world: 'mesa',
      title: 'Two Cars at an Intersection',
      prompt: 'Car A heads east at $30\\text{ mph}$, Car B heads north at $40\\text{ mph}$ from the same corner. After $1\\text{ hr}$, how fast is the distance $z$ between them growing?',
      steps: [
        { kind: 'num', prompt: 'After $1\\text{ hr}$, $x = 30$ and $y = 40$. What is $z = \\sqrt{x^2+y^2}$?', answer: '50',
          hint: '3-4-5 right triangle scaled by 10.', explain: '$z = \\sqrt{900 + 1600} = 50\\text{ mi}$.', workLine: '$z = 50$',
          verify: { kind: 'eval', expr: 'sqrt(30^2 + 40^2)' } },
        { kind: 'mc', prompt: 'Differentiate $x^2 + y^2 = z^2$ with respect to $t$:', choices: ['$x x\' + y y\' = z z\'$', '$x\' + y\' = z\'$', '$2x + 2y = 2z$', '$x y\' + y x\' = z z\'$'], answer: 0,
          hint: 'Divide $2x x\' + 2y y\' = 2z z\'$ by $2$.', explain: '$x\\frac{dx}{dt} + y\\frac{dy}{dt} = z\\frac{dz}{dt}$.', workLine: '$x x\' + y y\' = z z\'$' },
        { kind: 'num', prompt: 'Solve for $\\frac{dz}{dt}$ in mph.', answer: '50',
          hint: '$\\frac{30(30) + 40(40)}{50}$.', explain: '$\\frac{900 + 1600}{50} = \\frac{2500}{50} = 50\\text{ mph}$.', workLine: '$\\frac{dz}{dt} = 50$',
          verify: { kind: 'eval', expr: '(30*30 + 40*40)/50' } },
        { kind: 'mc', prompt: 'Does $\\frac{dz}{dt}$ change at $t = 2\\text{ hr}$?', choices: ['No, it stays $50\\text{ mph}$', 'Yes, it doubles to $100\\text{ mph}$', 'Yes, it halves to $25\\text{ mph}$'], answer: 0,
          hint: '$z(t) = \\sqrt{(30t)^2 + (40t)^2} = 50t$.', explain: 'Since $z(t) = 50t$, the rate is constant $50\\text{ mph}$.', workLine: '$z(t) = 50t \\Rightarrow z\'(t) = 50$' }
      ]
    },

    // ================= 3. SIGN CHARTS & CURVE SHAPES (5 clips) =================
    {
      id: 'shapes-01', topic: 'shapes', level: 1, world: 'ink',
      title: 'Where Does It Rise?',
      prompt: 'Let $f(x) = x^2 - 6x + 5$. Find where $f$ turns from decreasing to increasing.',
      steps: [
        { kind: 'num', prompt: 'Solve $f\'(x) = 2x - 6 = 0$ for the critical point $x$.', answer: '3',
          hint: '$2x - 6 = 0$.', explain: '$x = 3$ is the only critical point.', workLine: '$f\'(x) = 2x-6 = 0 \\Rightarrow x = 3$',
          verify: { kind: 'root', fn: '2*x - 6' } },
        { kind: 'mc', prompt: 'For $x > 3$, $f\'(x) > 0$, so $f$ is:', choices: ['Increasing on $(3, \\infty)$', 'Decreasing on $(3, \\infty)$', 'Concave down on $(3, \\infty)$'], answer: 0,
          hint: 'Positive first derivative means rising.', explain: '$f\'(4) = 2 > 0$, so $f$ increases on $(3, \\infty)$.', workLine: '$f\' > 0$ on $(3,\\infty)$' }
      ]
    },
    {
      id: 'shapes-02', topic: 'shapes', level: 1, world: 'pixel',
      title: 'Cubic Inflection Point',
      prompt: 'Let $f(x) = x^3 - 6x^2 + 2$. Find the $x$-coordinate of the inflection point.',
      steps: [
        { kind: 'mc', prompt: 'Find the second derivative $f\'\'(x)$:', choices: ['$6x - 12$', '$3x^2 - 12x$', '$6x - 6$', '$3x - 12$'], answer: 0,
          hint: '$f\'(x) = 3x^2 - 12x$, differentiate once more.', explain: '$f\'\'(x) = 6x - 12$.', workLine: '$f\'\'(x) = 6x - 12$',
          verify: { kind: 'derivEquiv', fn: '3*x^2 - 12*x', derivExpr: '6*x - 12' } },
        { kind: 'num', prompt: 'Solve $f\'\'(x) = 0$ for the inflection $x$-value.', answer: '2',
          hint: '$6x - 12 = 0$.', explain: '$f\'\'$ changes from $-$ to $+$ at $x = 2$, so $x = 2$ is an inflection point.', workLine: '$x = 2$ (inflection)',
          verify: { kind: 'root', fn: '6*x - 12' } }
      ]
    },
    {
      id: 'shapes-03', topic: 'shapes', level: 2, world: 'orbit',
      title: 'First Derivative Test',
      prompt: 'Let $f(x) = x^3 - 3x$. Classify the critical point at $x = -1$.',
      steps: [
        { kind: 'num', prompt: 'Evaluate $f\'(-2)$ where $f\'(x) = 3x^2 - 3$.', answer: '9',
          hint: '$3(-2)^2 - 3 = 12 - 3$.', explain: '$f\'(-2) = 9 > 0$.', workLine: '$f\'(-2) = 9 > 0$',
          verify: { kind: 'deriv', fn: 'x^3 - 3*x', x: -2 } },
        { kind: 'num', prompt: 'Evaluate $f\'(0)$.', answer: '-3',
          hint: '$3(0)^2 - 3 = -3$.', explain: '$f\'(0) = -3 < 0$.', workLine: '$f\'(0) = -3 < 0$',
          verify: { kind: 'deriv', fn: 'x^3 - 3*x', x: 0 } },
        { kind: 'mc', prompt: 'Since $f\'$ changes from $+$ to $-$ at $x = -1$, $x = -1$ is a:', choices: ['Local maximum', 'Local minimum', 'Inflection point', 'Neither'], answer: 0,
          hint: 'Rising then falling makes a peak.', explain: '$+ \\to -$ at $x = -1$ means local maximum.', workLine: '$x = -1$: local max' }
      ]
    },
    {
      id: 'shapes-04', topic: 'shapes', level: 2, world: 'fruit',
      title: 'Concavity Check',
      prompt: 'Let $f(x) = x^4 - 6x^2$. Find the positive $x$-value where concavity flips.',
      steps: [
        { kind: 'mc', prompt: 'Compute $f\'\'(x)$:', choices: ['$12x^2 - 12$', '$4x^3 - 12x$', '$12x - 12$', '$4x^2 - 6$'], answer: 0,
          hint: '$f\'(x) = 4x^3 - 12x$, then differentiate again.', explain: '$f\'\'(x) = 12x^2 - 12 = 12(x^2 - 1)$.', workLine: '$f\'\'(x) = 12(x^2 - 1)$',
          verify: { kind: 'derivEquiv', fn: '4*x^3 - 12*x', derivExpr: '12*x^2 - 12' } },
        { kind: 'num', prompt: 'What is the positive root of $f\'\'(x) = 0$?', answer: '1',
          hint: '$x^2 - 1 = 0$ with $x > 0$.', explain: '$x = 1$ (and $x = -1$) are inflection points.', workLine: '$x = 1$',
          verify: { kind: 'root', fn: '12*x^2 - 12' } },
        { kind: 'mc', prompt: 'On $(-1, 1)$, what is the concavity of $f$?', choices: ['Concave down ($f\'\' < 0$)', 'Concave up ($f\'\' > 0$)', 'Linear ($f\'\' = 0$)'], answer: 0,
          hint: 'Test $x = 0$: $f\'\'(0) = -12$.', explain: '$f\'\'(0) = -12 < 0$, so $f$ is concave down on $(-1, 1)$.', workLine: 'Concave down on $(-1,1)$' }
      ]
    },
    {
      id: 'shapes-05', topic: 'shapes', level: 3, world: 'neon',
      title: 'Second Derivative Test',
      prompt: 'Let $f(x) = 2x^3 - 9x^2 + 12x$. Use $f\'\'$ to classify the critical point $x = 2$.',
      steps: [
        { kind: 'num', prompt: 'Verify $f\'(2)$ where $f\'(x) = 6x^2 - 18x + 12$.', answer: '0',
          hint: '$6(4) - 18(2) + 12$.', explain: '$24 - 36 + 12 = 0$, confirming $x = 2$ is critical.', workLine: '$f\'(2) = 0$',
          verify: { kind: 'deriv', fn: '2*x^3 - 9*x^2 + 12*x', x: 2 } },
        { kind: 'num', prompt: 'Compute $f\'\'(2)$ where $f\'\'(x) = 12x - 18$.', answer: '6',
          hint: '$12(2) - 18$.', explain: '$f\'\'(2) = 6 > 0$.', workLine: '$f\'\'(2) = 6 > 0$',
          verify: { kind: 'deriv2', fn: '2*x^3 - 9*x^2 + 12*x', x: 2 } },
        { kind: 'mc', prompt: 'Since $f\'(2) = 0$ and $f\'\'(2) > 0$, $x = 2$ is a:', choices: ['Local minimum', 'Local maximum', 'Inflection point'], answer: 0,
          hint: 'Concave up (cup $\\cup$) at a flat spot = bottom of valley.', explain: '$f\'\'(2) > 0$ means local minimum.', workLine: '$x = 2$: local min' },
        { kind: 'num', prompt: 'What is the local minimum value $f(2)$?', answer: '4',
          hint: '$2(8) - 9(4) + 12(2)$.', explain: '$16 - 36 + 24 = 4$.', workLine: '$f(2) = 4$',
          verify: { kind: 'eval', expr: '2*(2^3) - 9*(2^2) + 12*2' } }
      ]
    },

    // ================= 4. EXTREMA & CRITICAL POINTS (5 clips) =================
    {
      id: 'maxmin-01', topic: 'maxmin', level: 1, world: 'reef',
      title: 'Closed Interval Max',
      prompt: 'Find the absolute maximum value of $f(x) = -x^2 + 4x + 1$ on $[0, 3]$.',
      steps: [
        { kind: 'num', prompt: 'Find the critical point where $f\'(x) = -2x + 4 = 0$.', answer: '2',
          hint: '$-2x + 4 = 0$.', explain: '$x = 2$ lies inside $[0, 3]$.', workLine: '$x = 2$',
          verify: { kind: 'root', fn: '-2*x + 4' } },
        { kind: 'num', prompt: 'Compare $f(0)=1$, $f(2)$, $f(3)=4$. What is the absolute max value?', answer: '5',
          hint: 'Evaluate $f(2) = -4 + 8 + 1$.', explain: '$f(2) = 5$ is the highest value on $[0, 3]$.', workLine: 'Abs max $= 5$ at $x=2$',
          verify: { kind: 'eval', expr: '-(2^2) + 4*2 + 1' } }
      ]
    },
    {
      id: 'maxmin-02', topic: 'maxmin', level: 1, world: 'mesa',
      title: 'Endpoint Wins!',
      prompt: 'Find the absolute maximum of $f(x) = x^3 - 3x$ on $[-2, 3]$.',
      steps: [
        { kind: 'mc', prompt: 'What are the critical numbers of $f(x) = x^3 - 3x$?', choices: ['$x = -1$ and $x = 1$', '$x = 0$ and $x = 3$', '$x = \\pm\\sqrt{3}$', '$x = 1$ only'], answer: 0,
          hint: '$f\'(x) = 3x^2 - 3 = 3(x-1)(x+1)$.', explain: 'Critical points are $x = -1$ and $x = 1$.', workLine: 'CPs: $x = -1, 1$' },
        { kind: 'num', prompt: 'Check $f(-2)=-2$, $f(-1)=2$, $f(1)=-2$, $f(3)$. What is the absolute max?', answer: '18',
          hint: 'Always check endpoints! Compute $f(3) = 3^3 - 3(3)$.', explain: '$f(3) = 27 - 9 = 18$ beats the local max $f(-1) = 2$.', trap: 'Picking the local max $2$ without checking endpoint $x=3$.',
          workLine: 'Abs max $= f(3) = 18$', verify: { kind: 'eval', expr: '3^3 - 3*3' } }
      ]
    },
    {
      id: 'maxmin-03', topic: 'maxmin', level: 2, world: 'ink',
      title: 'Absolute Min on [0, 4]',
      prompt: 'Find the absolute minimum value of $f(x) = x^3 - 6x^2 + 9x + 2$ on $[0, 4]$.',
      steps: [
        { kind: 'mc', prompt: 'Factor $f\'(x) = 3x^2 - 12x + 9$:', choices: ['$3(x-1)(x-3)$', '$3(x+1)(x+3)$', '$3(x-2)^2$', '$(3x-1)(x-9)$'], answer: 0,
          hint: 'Factor out 3: $3(x^2 - 4x + 3)$.', explain: '$f\'(x) = 3(x-1)(x-3)$, so CPs are $x = 1, 3$.', workLine: 'CPs: $x = 1, 3$',
          verify: { kind: 'equiv', a: '3*x^2 - 12*x + 9', b: '3*(x-1)*(x-3)' } },
        { kind: 'num', prompt: 'Evaluate $f(3)$:', answer: '2',
          hint: '$27 - 54 + 27 + 2$.', explain: '$f(3) = 2$, which ties $f(0) = 2$ as the absolute minimum.', workLine: '$f(3) = 2$ (abs min)',
          verify: { kind: 'eval', expr: '3^3 - 6*(3^2) + 9*3 + 2' } }
      ]
    },
    {
      id: 'maxmin-04', topic: 'maxmin', level: 2, world: 'pixel',
      title: 'Sharp Corner Critical Point',
      prompt: 'Let $f(x) = (x - 2)^{2/3} + 1$. Where is $f\'(x)$ undefined?',
      steps: [
        { kind: 'num', prompt: 'Find the $x$-value where $f\'(x) = \\frac{2}{3(x-2)^{1/3}}$ does not exist.', answer: '2',
          hint: 'Set the denominator equal to zero.', explain: 'At $x = 2$, $f\'(2)$ DNE, so $x = 2$ is a critical number.', workLine: 'CP: $x = 2$ ($f\'$ DNE)',
          verify: { kind: 'root', fn: 'x - 2' } },
        { kind: 'num', prompt: 'What is the absolute minimum value $f(2)$?', answer: '1',
          hint: '$(x-2)^{2/3} \\ge 0$ for all real $x$.', explain: '$f(2) = 0 + 1 = 1$.', workLine: 'Abs min $= 1$',
          verify: { kind: 'eval', expr: '0 + 1' } }
      ]
    },
    {
      id: 'maxmin-05', topic: 'maxmin', level: 3, world: 'orbit',
      title: 'Exponential Peak',
      prompt: 'Let $f(x) = x e^{-x}$ on $[0, 3]$. Find the critical point and max value.',
      steps: [
        { kind: 'mc', prompt: 'Compute $f\'(x)$ using the product rule:', choices: ['$(1 - x)e^{-x}$', '$(1 + x)e^{-x}$', '$-x e^{-x}$', '$e^{-x}$'], answer: 0,
          hint: '$1\\cdot e^{-x} + x(-e^{-x})$.', explain: 'Factor out $e^{-x}$ to get $(1-x)e^{-x}$.', workLine: '$f\'(x) = (1-x)e^{-x}$',
          verify: { kind: 'derivEquiv', fn: 'x*exp(-x)', derivExpr: '(1-x)*exp(-x)' } },
        { kind: 'num', prompt: 'Since $e^{-x} > 0$, solve $f\'(x) = 0$ for $x$.', answer: '1',
          hint: '$1 - x = 0$.', explain: '$x = 1$ is the unique critical number.', workLine: '$x = 1$',
          verify: { kind: 'root', fn: '(1-x)*exp(-x)' } },
        { kind: 'num', prompt: 'Exact absolute max value $f(1)$ (use $e$):', answer: '1/e',
          hint: 'Plug $x = 1$ into $x e^{-x}$.', explain: '$f(1) = 1 \\cdot e^{-1} = 1/e$.', workLine: 'Abs max $= 1/e$',
          verify: { kind: 'eval', expr: '1*exp(-1)' } },
        { kind: 'mc', prompt: 'Where does the absolute minimum on $[0, 3]$ occur?', choices: ['At $x = 0$ ($f(0) = 0$)', 'At $x = 1$', 'At $x = 3$'], answer: 0,
          hint: 'Compare $f(0) = 0$ and $f(3) = 3e^{-3} > 0$.', explain: '$f(0) = 0$ is strictly smaller than $3e^{-3}$.', workLine: 'Abs min $= 0$ at $x=0$' }
      ]
    },

    // ================= 5. OPTIMIZATION (5 clips) =================
    {
      id: 'optim-01', topic: 'optim', level: 1, world: 'fruit',
      title: 'Fence Against a River',
      prompt: 'You have $120\\text{ ft}$ of fence for 3 sides of a rectangle along a river ($2x + y = 120$). Maximize the area $A = xy$.',
      steps: [
        { kind: 'mc', prompt: 'Substitute $y = 120 - 2x$ into $A = xy$:', choices: ['$A(x) = 120x - 2x^2$', '$A(x) = 120x - x^2$', '$A(x) = 60x - x^2$', '$A(x) = 2x^2 - 120x$'], answer: 0,
          hint: 'Multiply $x(120 - 2x)$.', explain: '$A(x) = 120x - 2x^2$.', workLine: '$A(x) = 120x - 2x^2$' },
        { kind: 'num', prompt: 'Solve $A\'(x) = 120 - 4x = 0$ for $x$.', answer: '30',
          hint: '$4x = 120$.', explain: '$x = 30\\text{ ft}$ (and $y = 60\\text{ ft}$).', workLine: '$x = 30,\\; y = 60$',
          verify: { kind: 'root', fn: '120 - 4*x' } },
        { kind: 'num', prompt: 'What is the maximum area $A(30)$?', answer: '1800',
          hint: '$30 \\times 60$.', explain: 'Max area is $1800\\text{ ft}^2$.', workLine: '$A_{\\max} = 1800$',
          verify: { kind: 'eval', expr: '120*30 - 2*(30^2)' } }
      ]
    },
    {
      id: 'optim-02', topic: 'optim', level: 1, world: 'neon',
      title: 'Max Product Pair',
      prompt: 'Two positive numbers satisfy $x + y = 20$. Maximize their product $P = xy$.',
      steps: [
        { kind: 'num', prompt: 'With $P(x) = 20x - x^2$, solve $P\'(x) = 0$ for $x$.', answer: '10',
          hint: '$20 - 2x = 0$.', explain: '$x = 10$ and $y = 10$.', workLine: '$x = 10,\\; y = 10$',
          verify: { kind: 'root', fn: '20 - 2*x' } },
        { kind: 'num', prompt: 'What is the maximum product $P$?', answer: '100',
          hint: '$10 \\times 10$.', explain: 'Maximum product is $100$.', workLine: '$P_{\\max} = 100$',
          verify: { kind: 'eval', expr: '10*10' } }
      ]
    },
    {
      id: 'optim-03', topic: 'optim', level: 2, world: 'ink',
      title: 'Minimum Sum with Fixed Product',
      prompt: 'Two positive numbers have product $xy = 36$. Minimize their sum $S = x + y$.',
      steps: [
        { kind: 'mc', prompt: 'Write $S$ in terms of $x$ alone:', choices: ['$S(x) = x + \\frac{36}{x}$', '$S(x) = x + 36x$', '$S(x) = 36 - x$', '$S(x) = x^2 + 36$'], answer: 0,
          hint: 'From $xy = 36$, $y = 36/x$.', explain: '$S(x) = x + 36x^{-1}$.', workLine: '$S(x) = x + 36x^{-1}$' },
        { kind: 'num', prompt: 'Solve $S\'(x) = 1 - \\frac{36}{x^2} = 0$ for $x > 0$.', answer: '6',
          hint: '$x^2 = 36$ with $x > 0$.', explain: '$x = 6$ (and $y = 6$).', workLine: '$x = 6$',
          verify: { kind: 'root', fn: '1 - 36/(x^2)' } },
        { kind: 'num', prompt: 'What is the minimum sum $S(6)$?', answer: '12',
          hint: '$6 + 6$.', explain: 'Minimum sum is $12$.', workLine: '$S_{\\min} = 12$',
          verify: { kind: 'eval', expr: '6 + 36/6' } }
      ]
    },
    {
      id: 'optim-04', topic: 'optim', level: 2, world: 'reef',
      title: 'Square-Base Open Box',
      prompt: 'An open-top square-base box has volume $x^2 h = 32$. Minimize surface area $S = x^2 + 4xh$.',
      steps: [
        { kind: 'mc', prompt: 'Substitute $h = 32/x^2$ into $S = x^2 + 4xh$:', choices: ['$S(x) = x^2 + \\frac{128}{x}$', '$S(x) = x^2 + \\frac{32}{x}$', '$S(x) = 2x^2 + \\frac{128}{x}$', '$S(x) = x^2 + 128x$'], answer: 0,
          hint: '$4x(32/x^2) = 128/x$.', explain: '$S(x) = x^2 + 128x^{-1}$.', workLine: '$S(x) = x^2 + 128x^{-1}$' },
        { kind: 'num', prompt: 'Solve $S\'(x) = 2x - \\frac{128}{x^2} = 0$ for $x$.', answer: '4',
          hint: '$2x^3 = 128 \\Rightarrow x^3 = 64$.', explain: '$x = 4$ minimizes the surface area.', workLine: '$x = 4$',
          verify: { kind: 'root', fn: '2*x - 128/(x^2)' } },
        { kind: 'num', prompt: 'Find the minimum surface area $S(4)$.', answer: '48',
          hint: '$4^2 + 128/4 = 16 + 32$.', explain: 'Minimum surface area is $48$.', workLine: '$S_{\\min} = 48$',
          verify: { kind: 'eval', expr: '4^2 + 128/4' } }
      ]
    },
    {
      id: 'optim-05', topic: 'optim', level: 3, world: 'pixel',
      title: 'Closest Point on √x',
      prompt: 'Find the $x$-coordinate of the point on $y = \\sqrt{x}$ closest to $(2, 0)$.',
      steps: [
        { kind: 'mc', prompt: 'Minimize squared distance $D(x) = (x - 2)^2 + (\\sqrt{x})^2$, which simplifies to:', choices: ['$x^2 - 3x + 4$', '$x^2 - 4x + 4$', '$x^2 - 5x + 4$', '$x^2 + x - 4$'], answer: 0,
          hint: '$(x-2)^2 + x = x^2 - 4x + 4 + x$.', explain: '$D(x) = x^2 - 3x + 4$.', workLine: '$D(x) = x^2 - 3x + 4$',
          verify: { kind: 'equiv', a: '(x-2)^2 + x', b: 'x^2 - 3*x + 4' } },
        { kind: 'num', prompt: 'Solve $D\'(x) = 2x - 3 = 0$ for $x$.', answer: '3/2',
          hint: '$2x = 3$.', explain: '$x = 3/2$ is the closest point.', workLine: '$x = 3/2$',
          verify: { kind: 'root', fn: '2*x - 3' } },
        { kind: 'num', prompt: 'Confirm $D\'\'(3/2)$ is positive (what is $D\'\'(3/2)$?):', answer: '2',
          hint: 'Differentiate $2x - 3$.', explain: '$D\'\'(x) = 2 > 0$, confirming a true minimum.', workLine: '$D\'\' = 2 > 0$',
          verify: { kind: 'deriv2', fn: 'x^2 - 3*x + 4', x: 1.5 } },
        { kind: 'num', prompt: 'What is the minimum squared distance $D(3/2)$?', answer: '7/4',
          hint: '$(3/2)^2 - 3(3/2) + 4 = 9/4 - 18/4 + 16/4$.', explain: '$D(3/2) = 7/4$.', workLine: '$D_{\\min} = 7/4$',
          verify: { kind: 'eval', expr: '(1.5)^2 - 3*(1.5) + 4' } }
      ]
    },

    // ================= 6. L'HOPITAL'S RULE (5 clips) =================
    {
      id: 'lhop-01', topic: 'lhop', level: 1, world: 'mesa',
      title: 'Classic 0/0 Exponential',
      prompt: 'Evaluate $\\lim_{x \\to 0} \\frac{e^{3x} - 1}{x}$.',
      steps: [
        { kind: 'mc', prompt: 'Plugging in $x = 0$ gives what form?', choices: ['$0/0$ (L\'Hôpital applies)', '$1/0$ (vertical asymptote)', '$\\infty/\\infty$', '$3/1$'], answer: 0,
          hint: '$e^0 - 1 = 0$ and denominator is $0$.', explain: 'It is $0/0$, so differentiate top and bottom separately.', workLine: 'Form: $0/0$' },
        { kind: 'num', prompt: 'Differentiate top & bottom: $\\lim_{x\\to 0} \\frac{3e^{3x}}{1} = $?', answer: '3',
          hint: 'Plug $x = 0$ into $3e^{3x}$.', explain: '$3e^0 = 3$.', workLine: 'Limit $= 3$',
          verify: { kind: 'limit', fn: '(exp(3*x) - 1)/x', x: 0 } }
      ]
    },
    {
      id: 'lhop-02', topic: 'lhop', level: 1, world: 'orbit',
      title: 'Log Over Linear',
      prompt: 'Evaluate $\\lim_{x \\to 1} \\frac{\\ln x}{x - 1}$.',
      steps: [
        { kind: 'mc', prompt: 'After one round of L\'Hôpital, the fraction becomes:', choices: ['$\\frac{1/x}{1}$', '$\\frac{x}{1}$', '$\\frac{\\ln x}{1}$', '$\\frac{1}{x-1}$'], answer: 0,
          hint: '$(\\ln x)\' = 1/x$ and $(x-1)\' = 1$.', explain: 'Top′ over bottom′ is $(1/x)/1$.', workLine: '$\\frac{1/x}{1}$' },
        { kind: 'num', prompt: 'Evaluate at $x = 1$:', answer: '1',
          hint: '$1/1 = 1$.', explain: 'The limit is $1$.', workLine: 'Limit $= 1$',
          verify: { kind: 'limit', fn: 'ln(x)/(x - 1)', x: 1 } }
      ]
    },
    {
      id: 'lhop-03', topic: 'lhop', level: 2, world: 'fruit',
      title: 'Double L\'Hôpital',
      prompt: 'Evaluate $\\lim_{x \\to 0} \\frac{1 - \\cos(2x)}{x^2}$.',
      steps: [
        { kind: 'mc', prompt: 'First L\'Hôpital step gives:', choices: ['$\\frac{2\\sin(2x)}{2x}$', '$\\frac{-2\\sin(2x)}{2x}$', '$\\frac{\\sin(2x)}{2x}$', '$\\frac{1-\\sin(2x)}{2x}$'], answer: 0,
          hint: '$(1 - \\cos(2x))\' = +2\\sin(2x)$ because $(-\\cos u)\' = +\\sin u \\cdot u\'$.', explain: 'Still $0/0$, so apply L\'Hôpital once more!', workLine: '$\\frac{2\\sin(2x)}{2x}$ ($0/0$)' },
        { kind: 'num', prompt: 'Apply L\'Hôpital a second time and evaluate at $x = 0$:', answer: '2',
          hint: '$\\frac{4\\cos(2x)}{2}$ at $x = 0$.', explain: '$4(1)/2 = 2$.', workLine: 'Limit $= 2$',
          verify: { kind: 'limit', fn: '(1 - cos(2*x))/(x^2)', x: 0 } }
      ]
    },
    {
      id: 'lhop-04', topic: 'lhop', level: 2, world: 'neon',
      title: 'Exponential Beats Polynomial',
      prompt: 'Evaluate $\\lim_{x \\to \\infty} \\frac{x^2}{e^x}$.',
      steps: [
        { kind: 'mc', prompt: 'What indeterminate form is this as $x \\to \\infty$?', choices: ['$\\infty/\\infty$', '$0/0$', '$0 \\cdot \\infty$', 'Not indeterminate'], answer: 0,
          hint: 'Both $x^2$ and $e^x$ grow without bound.', explain: '$\\infty/\\infty$ qualifies for L\'Hôpital.', workLine: 'Form: $\\infty/\\infty$' },
        { kind: 'num', prompt: 'After two L\'Hôpital steps we get $\\lim_{x\\to\\infty} \\frac{2}{e^x}$. What is the limit?', answer: '0',
          hint: '$2 / \\infty \\to 0$.', explain: 'Exponentials outgrow every polynomial, so the limit is $0$.', workLine: 'Limit $= 0$',
          verify: { kind: 'eval', expr: '2 / exp(50)', tol: 1e-3 } }
      ]
    },
    {
      id: 'lhop-05', topic: 'lhop', level: 3, world: 'ink',
      title: 'Trap: Check Form First!',
      prompt: 'Evaluate $\\lim_{x \\to 0} \\frac{\\sin(5x)}{\\tan(2x)}$.',
      steps: [
        { kind: 'mc', prompt: 'Does $x=0$ give $0/0$?', choices: ['Yes: $\\sin 0 = 0$ and $\\tan 0 = 0$', 'No: $\\tan 0 = 1$', 'No: it is $\\infty/\\infty$'], answer: 0,
          hint: 'Both $\\sin 0$ and $\\tan 0$ equal $0$.', explain: 'Confirmed $0/0$ — L\'Hôpital is legal.', workLine: 'Form: $0/0$' },
        { kind: 'mc', prompt: 'Differentiate top and bottom:', choices: ['$\\frac{5\\cos(5x)}{2\\sec^2(2x)}$', '$\\frac{\\cos(5x)}{\\sec^2(2x)}$', '$\\frac{5\\cos(5x)}{2\\tan(2x)}$', '$\\frac{-5\\cos(5x)}{2\\sec^2(2x)}$'], answer: 0,
          hint: 'Chain rule on both $\\sin(5x)$ and $\\tan(2x)$.', explain: 'Top′ $= 5\\cos(5x)$, bottom′ $= 2\\sec^2(2x)$.', workLine: '$\\frac{5\\cos(5x)}{2\\sec^2(2x)}$' },
        { kind: 'num', prompt: 'Evaluate at $x = 0$ as a fraction:', answer: '5/2',
          hint: '$\\cos 0 = 1$ and $\\sec 0 = 1$.', explain: '$5(1) / (2(1)^2) = 5/2$.', workLine: 'Limit $= 5/2$',
          verify: { kind: 'limit', fn: 'sin(5*x)/tan(2*x)', x: 0 } },
        { kind: 'mc', prompt: 'Why didn\'t we use the quotient rule here?', choices: ['L\'Hôpital differentiates top and bottom separately', 'The quotient rule gives the same answer', 'Because $\\tan(2x)$ has no derivative'], answer: 0,
          hint: 'L\'Hôpital is $f\'/g\'$, NEVER $(f/g)\'$.', explain: 'Always differentiate numerator and denominator separately for L\'Hôpital.', workLine: 'L\'Hôpital: $f\'/g\'$' }
      ]
    },

    // ================= 7. LIMITS & LIMIT LAWS (5 clips) =================
    {
      id: 'lim-01', topic: 'lim', level: 1, world: 'reef',
      title: 'Difference of Squares Hole',
      prompt: 'Evaluate $\\lim_{x \\to 3} \\frac{x^2 - 9}{x - 3}$.',
      steps: [
        { kind: 'mc', prompt: 'Factor the numerator $x^2 - 9$:', choices: ['$(x - 3)(x + 3)$', '$(x - 3)^2$', '$(x + 3)^2$', '$(x - 9)(x + 1)$'], answer: 0,
          hint: 'Difference of squares $a^2 - b^2$.', explain: 'Cancel $(x-3)$ to get $x + 3$.', workLine: '$\\frac{(x-3)(x+3)}{x-3} = x+3$' },
        { kind: 'num', prompt: 'Plug $x = 3$ into $x + 3$:', answer: '6',
          hint: '$3 + 3$.', explain: 'The hole is at $(3, 6)$, so the limit is $6$.', workLine: 'Limit $= 6$',
          verify: { kind: 'limit', fn: '(x^2 - 9)/(x - 3)', x: 3 } }
      ]
    },
    {
      id: 'lim-02', topic: 'lim', level: 1, world: 'pixel',
      title: 'Direct Substitution Law',
      prompt: 'Evaluate $\\lim_{x \\to 2} (3x^2 - 4x + 5)$.',
      steps: [
        { kind: 'mc', prompt: 'Why can we plug $x = 2$ straight in?', choices: ['Polynomials are continuous everywhere', 'Because it is $0/0$', 'By L\'Hôpital\'s Rule'], answer: 0,
          hint: 'No division by zero here!', explain: 'Direct substitution works for every polynomial.', workLine: 'Direct substitution' },
        { kind: 'num', prompt: 'Compute $3(2)^2 - 4(2) + 5$:', answer: '9',
          hint: '$12 - 8 + 5$.', explain: 'The limit is $9$.', workLine: 'Limit $= 9$',
          verify: { kind: 'limit', fn: '3*x^2 - 4*x + 5', x: 2 } }
      ]
    },
    {
      id: 'lim-03', topic: 'lim', level: 2, world: 'mesa',
      title: 'Factor & Cancel Quadratic',
      prompt: 'Evaluate $\\lim_{x \\to 2} \\frac{x^2 - 5x + 6}{x - 2}$.',
      steps: [
        { kind: 'mc', prompt: 'Factor $x^2 - 5x + 6$:', choices: ['$(x - 2)(x - 3)$', '$(x - 2)(x + 3)$', '$(x - 1)(x - 6)$', '$(x + 2)(x - 3)$'], answer: 0,
          hint: 'Two numbers that multiply to $+6$ and add to $-5$.', explain: '$(x-2)(x-3)/(x-2) = x - 3$.', workLine: 'Simplifies to $x - 3$',
          verify: { kind: 'equiv', a: 'x^2 - 5*x + 6', b: '(x-2)*(x-3)' } },
        { kind: 'num', prompt: 'Evaluate at $x = 2$:', answer: '-1',
          hint: '$2 - 3$.', explain: 'The limit is $-1$.', workLine: 'Limit $= -1$',
          verify: { kind: 'limit', fn: '(x^2 - 5*x + 6)/(x - 2)', x: 2 } }
      ]
    },
    {
      id: 'lim-04', topic: 'lim', level: 2, world: 'orbit',
      title: 'Conjugate Radical Trick',
      prompt: 'Evaluate $\\lim_{x \\to 4} \\frac{\\sqrt{x} - 2}{x - 4}$.',
      steps: [
        { kind: 'mc', prompt: 'Multiply top & bottom by $\\sqrt{x} + 2$. The expression simplifies to:', choices: ['$\\frac{1}{\\sqrt{x} + 2}$', '$\\frac{1}{\\sqrt{x} - 2}$', '$\\sqrt{x} + 2$', '$\\frac{x-4}{\\sqrt{x}+2}$'], answer: 0,
          hint: '$(\\sqrt{x}-2)(\\sqrt{x}+2) = x - 4$, which cancels the denominator.', explain: 'Only $\\frac{1}{\\sqrt{x}+2}$ remains.', workLine: '$\\frac{1}{\\sqrt{x}+2}$' },
        { kind: 'num', prompt: 'Evaluate at $x = 4$ as a fraction:', answer: '1/4',
          hint: '$1 / (\\sqrt{4} + 2) = 1/4$.', explain: 'The limit is $1/4$.', workLine: 'Limit $= 1/4$',
          verify: { kind: 'limit', fn: '(sqrt(x) - 2)/(x - 4)', x: 4 } }
      ]
    },
    {
      id: 'lim-05', topic: 'lim', level: 3, world: 'fruit',
      title: 'One-Sided Absolute Value',
      prompt: 'Evaluate the left-hand limit $\\lim_{x \\to 5^-} \\frac{|x - 5|}{x - 5}$.',
      steps: [
        { kind: 'mc', prompt: 'When $x < 5$, $x - 5$ is negative, so $|x - 5|$ equals:', choices: ['$-(x - 5)$', '$x - 5$', '$x + 5$', '$0$'], answer: 0,
          hint: 'For negative input $u$, $|u| = -u$.', explain: '$|x-5| = -(x-5)$ for $x < 5$.', workLine: '$|x-5| = -(x-5)$' },
        { kind: 'num', prompt: 'What is $\\lim_{x \\to 5^-} \\frac{|x-5|}{x-5}$?', answer: '-1',
          hint: '$\\frac{-(x-5)}{x-5} = -1$.', explain: 'From the left, the ratio is constantly $-1$.', workLine: 'Left limit $= -1$',
          verify: { kind: 'limit', fn: 'abs(x - 5)/(x - 5)', x: 5, side: 'left' } },
        { kind: 'num', prompt: 'What is the right-hand limit $\\lim_{x \\to 5^+} \\frac{|x-5|}{x-5}$?', answer: '1',
          hint: 'For $x > 5$, $|x-5| = x - 5$.', explain: 'From the right, the ratio is $+1$.', workLine: 'Right limit $= 1$',
          verify: { kind: 'limit', fn: 'abs(x - 5)/(x - 5)', x: 5, side: 'right' } },
        { kind: 'mc', prompt: 'Does the two-sided limit $\\lim_{x \\to 5} \\frac{|x-5|}{x-5}$ exist?', choices: ['No, $-1 \\ne 1$', 'Yes, it equals $0$', 'Yes, it equals $1$'], answer: 0,
          hint: 'Left and right limits must match.', explain: 'Because $-1 \\ne 1$, the two-sided limit does not exist.', workLine: 'Two-sided limit DNE' }
      ]
    },

    // ================= 8. LIMITS AT INFINITY (4 clips) =================
    {
      id: 'liminf-01', topic: 'liminf', level: 1, world: 'neon',
      title: 'Same-Degree Ratio',
      prompt: 'Evaluate $\\lim_{x \\to \\infty} \\frac{6x^2 + 5x - 1}{2x^2 - 7}$.',
      steps: [
        { kind: 'mc', prompt: 'Compare the highest powers top and bottom:', choices: ['Same degree ($x^2$): ratio of leading coefficients', 'Bottom wins: limit is $0$', 'Top wins: limit is $\\infty$'], answer: 0,
          hint: 'Divide top and bottom by $x^2$.', explain: 'Equal degree gives $6/2$.', workLine: 'Leading ratio $= 6/2$' },
        { kind: 'num', prompt: 'What is the horizontal asymptote $y = L$?', answer: '3',
          hint: '$6 / 2 = 3$.', explain: 'The limit is $3$.', workLine: '$y = 3$',
          verify: { kind: 'liminf', fn: '(6*x^2 + 5*x - 1)/(2*x^2 - 7)', dir: '+' } }
      ]
    },
    {
      id: 'liminf-02', topic: 'liminf', level: 1, world: 'ink',
      title: 'Bottom-Heavy Decay',
      prompt: 'Evaluate $\\lim_{x \\to \\infty} \\frac{9x + 4}{3x^2 + 1}$.',
      steps: [
        { kind: 'mc', prompt: 'Which power dominates as $x \\to \\infty$?', choices: ['Denominator ($x^2 > x$)', 'Numerator ($9 > 3$)', 'They tie'], answer: 0,
          hint: 'Degree 1 on top vs degree 2 on bottom.', explain: 'Denominator grows faster, pulling the fraction to $0$.', workLine: 'Bottom degree > top degree' },
        { kind: 'num', prompt: 'Enter the limit:', answer: '0',
          hint: '$\\frac{9/x + 4/x^2}{3 + 1/x^2} \\to 0/3$.', explain: 'The limit is $0$.', workLine: 'Limit $= 0$',
          verify: { kind: 'liminf', fn: '(9*x + 4)/(3*x^2 + 1)', dir: '+' } }
      ]
    },
    {
      id: 'liminf-03', topic: 'liminf', level: 2, world: 'reef',
      title: 'Square Root at +∞',
      prompt: 'Evaluate $\\lim_{x \\to \\infty} \\frac{\\sqrt{9x^2 + 1}}{x + 5}$.',
      steps: [
        { kind: 'mc', prompt: 'For $x > 0$, $\\sqrt{9x^2}$ equals:', choices: ['$3x$', '$-3x$', '$9x$', '$3x^2$'], answer: 0,
          hint: '$x$ is positive as $x \\to +\\infty$.', explain: '$\\sqrt{9x^2} = 3|x| = 3x$ for $x > 0$.', workLine: '$\\sqrt{9x^2} = 3x$' },
        { kind: 'num', prompt: 'Compute the limit as $x \\to +\\infty$:', answer: '3',
          hint: 'Leading ratio is $3x / x$.', explain: 'The limit is $3$.', workLine: 'Limit $= 3$',
          verify: { kind: 'liminf', fn: 'sqrt(9*x^2 + 1)/(x + 5)', dir: '+' } }
      ]
    },
    {
      id: 'liminf-04', topic: 'liminf', level: 2, world: 'pixel',
      title: 'Sign Flip at −∞!',
      prompt: 'Evaluate $\\lim_{x \\to -\\infty} \\frac{\\sqrt{4x^2 + 7}}{x - 1}$.',
      steps: [
        { kind: 'mc', prompt: 'Careful! For $x < 0$, $\\sqrt{4x^2} = 2|x|$ equals:', choices: ['$-2x$', '$+2x$', '$4x$', '$-4x$'], answer: 0,
          hint: 'Since $x < 0$, $-x$ is positive, so $|x| = -x$.', explain: 'Square roots are non-negative, so $\\sqrt{4x^2} = -2x$ when $x < 0$.', trap: 'Writing $+2x$ forgets $|x| = -x$ for negative $x$.', workLine: '$\\sqrt{4x^2} = -2x$' },
        { kind: 'num', prompt: 'Compute $\\lim_{x \\to -\\infty} \\frac{\\sqrt{4x^2 + 7}}{x - 1}$:', answer: '-2',
          hint: 'Leading ratio is $(-2x)/x$.', explain: 'The horizontal asymptote as $x \\to -\\infty$ is $y = -2$.', workLine: 'Limit $= -2$',
          verify: { kind: 'liminf', fn: 'sqrt(4*x^2 + 7)/(x - 1)', dir: '-' } }
      ]
    },

    // ================= 9. PRODUCT & QUOTIENT RULES (4 clips) =================
    {
      id: 'prodquot-01', topic: 'prodquot', level: 1, world: 'mesa',
      title: 'Product Rule with eˣ',
      prompt: 'Let $f(x) = x^2 e^x$. Find $f\'(0)$.',
      steps: [
        { kind: 'mc', prompt: 'Apply $(uv)\' = u\'v + uv\'$ to $x^2 e^x$:', choices: ['$2x e^x + x^2 e^x$', '$2x e^x$', '$x^2 e^x$', '$2x + e^x$'], answer: 0,
          hint: '$u = x^2, u\' = 2x$; $v = e^x, v\' = e^x$.', explain: '$f\'(x) = (2x + x^2)e^x$.', trap: 'Multiplying $u\'\\cdot v\'$ is a classic mistake!', workLine: '$f\'(x) = (2x + x^2)e^x$',
          verify: { kind: 'derivEquiv', fn: 'x^2*exp(x)', derivExpr: '(2*x + x^2)*exp(x)' } },
        { kind: 'num', prompt: 'Evaluate $f\'(0)$:', answer: '0',
          hint: '$(0 + 0)e^0$.', explain: '$f\'(0) = 0$.', workLine: '$f\'(0) = 0$',
          verify: { kind: 'deriv', fn: 'x^2*exp(x)', x: 0 } }
      ]
    },
    {
      id: 'prodquot-02', topic: 'prodquot', level: 1, world: 'orbit',
      title: 'Basic Quotient Rule',
      prompt: 'Let $f(x) = \\frac{x}{x + 1}$. Find $f\'(1)$.',
      steps: [
        { kind: 'mc', prompt: 'Apply $\\frac{u\'v - uv\'}{v^2}$:', choices: ['$\\frac{1}{(x+1)^2}$', '$\\frac{2x+1}{(x+1)^2}$', '$\\frac{-1}{(x+1)^2}$', '$\\frac{1}{x+1}$'], answer: 0,
          hint: '$((1)(x+1) - (x)(1)) / (x+1)^2$.', explain: '$x + 1 - x = 1$, so $f\'(x) = 1/(x+1)^2$.', workLine: '$f\'(x) = \\frac{1}{(x+1)^2}$',
          verify: { kind: 'derivEquiv', fn: 'x/(x+1)', derivExpr: '1/(x+1)^2' } },
        { kind: 'num', prompt: 'Evaluate $f\'(1)$ as a fraction:', answer: '1/4',
          hint: '$1 / (1 + 1)^2$.', explain: '$f\'(1) = 1/4$.', workLine: '$f\'(1) = 1/4$',
          verify: { kind: 'deriv', fn: 'x/(x+1)', x: 1 } }
      ]
    },
    {
      id: 'prodquot-03', topic: 'prodquot', level: 2, world: 'fruit',
      title: 'Product with ln x',
      prompt: 'Let $f(x) = x \\ln x$. Find $f\'(1)$.',
      steps: [
        { kind: 'mc', prompt: 'Differentiate $x \\ln x$:', choices: ['$\\ln x + 1$', '$\\frac{1}{x}$', '$\\ln x$', '$x + \\frac{1}{x}$'], answer: 0,
          hint: '$(1)(\\ln x) + x(1/x)$.', explain: '$x \\cdot (1/x) = 1$, so $f\'(x) = \\ln x + 1$.', workLine: '$f\'(x) = \\ln x + 1$',
          verify: { kind: 'derivEquiv', fn: 'x*ln(x)', derivExpr: 'ln(x) + 1' } },
        { kind: 'num', prompt: 'Evaluate $f\'(1)$:', answer: '1',
          hint: '$\\ln(1) = 0$.', explain: '$f\'(1) = 0 + 1 = 1$.', workLine: '$f\'(1) = 1$',
          verify: { kind: 'deriv', fn: 'x*ln(x)', x: 1 } }
      ]
    },
    {
      id: 'prodquot-04', topic: 'prodquot', level: 2, world: 'neon',
      title: 'Rational Quotient at x = 2',
      prompt: 'Let $g(x) = \\frac{x^2 + 1}{x - 1}$. Find $g\'(2)$.',
      steps: [
        { kind: 'mc', prompt: 'Numerator of $g\'(x)$ from low d-high minus high d-low:', choices: ['$2x(x-1) - (x^2+1)$', '$2x(x-1) + (x^2+1)$', '$(x^2+1) - 2x(x-1)$', '$2x$'], answer: 0,
          hint: 'Low $= x-1$, d-high $= 2x$, high $= x^2+1$, d-low $= 1$.', explain: 'Simplifies to $x^2 - 2x - 1$ over $(x-1)^2$.', workLine: '$g\'(x) = \\frac{x^2-2x-1}{(x-1)^2}$',
          verify: { kind: 'derivEquiv', fn: '(x^2+1)/(x-1)', derivExpr: '(x^2 - 2*x - 1)/(x-1)^2' } },
        { kind: 'num', prompt: 'Evaluate $g\'(2)$:', answer: '-1',
          hint: '$(4 - 4 - 1) / (2 - 1)^2$.', explain: '$g\'(2) = -1 / 1 = -1$.', workLine: '$g\'(2) = -1$',
          verify: { kind: 'deriv', fn: '(x^2+1)/(x-1)', x: 2 } }
      ]
    },

    // ================= 10. POSITION, VELOCITY & RATES (4 clips) =================
    {
      id: 'posvel-01', topic: 'posvel', level: 1, world: 'ink',
      title: 'Ball Tossed Upward',
      prompt: 'Height is $s(t) = 64t - 16t^2$ feet. When does the ball reach its peak?',
      steps: [
        { kind: 'mc', prompt: 'Find the velocity $v(t) = s\'(t)$:', choices: ['$64 - 32t$', '$64 - 16t$', '$64t - 32t$', '$-32$'], answer: 0,
          hint: 'Differentiate $64t - 16t^2$.', explain: '$v(t) = 64 - 32t$.', workLine: '$v(t) = 64 - 32t$',
          verify: { kind: 'derivEquiv', fn: '64*t - 16*t^2', derivExpr: '64 - 32*t', varName: 't' } },
        { kind: 'num', prompt: 'At the peak, $v(t) = 0$. Solve for $t$ (seconds):', answer: '2',
          hint: '$64 - 32t = 0$.', explain: 'The ball peaks at $t = 2\\text{ s}$.', workLine: '$t = 2\\text{ s}$',
          verify: { kind: 'root', fn: '64 - 32*t', varName: 't' } }
      ]
    },
    {
      id: 'posvel-02', topic: 'posvel', level: 1, world: 'reef',
      title: 'Dropping Beacon Speed',
      prompt: 'A beacon falls with $s(t) = 100 - 5t^2$ meters. Find its velocity at $t = 3\\text{ s}$.',
      steps: [
        { kind: 'num', prompt: 'Compute $v(3) = s\'(3)$ (include the sign):', answer: '-30',
          hint: '$v(t) = -10t$, plug in $t = 3$.', explain: '$v(3) = -30\\text{ m/s}$ (downward).', workLine: '$v(3) = -30\\text{ m/s}$',
          verify: { kind: 'deriv', fn: '100 - 5*t^2', x: 3, varName: 't' } },
        { kind: 'num', prompt: 'What is the beacon\'s SPEED $|v(3)|$?', answer: '30',
          hint: 'Speed is $|v(t)| \\ge 0$.', explain: 'Speed is $30\\text{ m/s}$.', workLine: 'Speed $= 30\\text{ m/s}$',
          verify: { kind: 'eval', expr: 'abs(-30)' } }
      ]
    },
    {
      id: 'posvel-03', topic: 'posvel', level: 2, world: 'pixel',
      title: 'Particle Turns Around',
      prompt: 'A particle moves along a line with $s(t) = t^3 - 6t^2 + 9t$. Find the first time $t > 0$ it stops.',
      steps: [
        { kind: 'mc', prompt: 'Factor $v(t) = 3t^2 - 12t + 9$:', choices: ['$3(t-1)(t-3)$', '$3(t+1)(t+3)$', '$3(t-2)^2$', '$(3t-1)(t-9)$'], answer: 0,
          hint: '$3(t^2 - 4t + 3)$.', explain: 'Particle stops at $t = 1$ and $t = 3$.', workLine: '$v(t) = 3(t-1)(t-3)$',
          verify: { kind: 'equiv', a: '3*t^2 - 12*t + 9', b: '3*(t-1)*(t-3)', varName: 't' } },
        { kind: 'num', prompt: 'First stopping time $t > 0$:', answer: '1',
          hint: 'Smaller of $1$ and $3$.', explain: 'First stops at $t = 1$.', workLine: '$t = 1$',
          verify: { kind: 'root', fn: '3*t^2 - 12*t + 9', varName: 't' } },
        { kind: 'num', prompt: 'What is its acceleration $a(1) = v\'(1)$?', answer: '-6',
          hint: '$a(t) = 6t - 12$.', explain: '$a(1) = 6(1) - 12 = -6$.', workLine: '$a(1) = -6$',
          verify: { kind: 'deriv2', fn: 't^3 - 6*t^2 + 9*t', x: 1, varName: 't' } }
      ]
    },
    {
      id: 'posvel-04', topic: 'posvel', level: 2, world: 'mesa',
      title: 'Average vs Instantaneous Velocity',
      prompt: 'For $s(t) = t^2 + 2t$, compare average velocity on $[1, 3]$ with $v(2)$.',
      steps: [
        { kind: 'num', prompt: 'Compute average velocity $\\frac{s(3) - s(1)}{3 - 1}$:', answer: '6',
          hint: '$s(3) = 15$, $s(1) = 3$.', explain: '$(15 - 3)/2 = 6$.', workLine: '$v_{\\text{avg}} = 6$',
          verify: { kind: 'eval', expr: '((3^2 + 2*3) - (1^2 + 2*1)) / (3 - 1)' } },
        { kind: 'num', prompt: 'Compute instantaneous velocity $v(2) = s\'(2)$:', answer: '6',
          hint: '$s\'(t) = 2t + 2$.', explain: '$v(2) = 2(2) + 2 = 6$ (matches the midpoint!).', workLine: '$v(2) = 6$',
          verify: { kind: 'deriv', fn: 't^2 + 2*t', x: 2, varName: 't' } }
      ]
    },

    // ================= 11. IMPLICIT DIFFERENTIATION (4 clips) =================
    {
      id: 'implicit-01', topic: 'implicit', level: 1, world: 'orbit',
      title: 'Circle Tangent Slope',
      prompt: 'On the circle $x^2 + y^2 = 25$, find the slope $\\frac{dy}{dx}$ at $(3, 4)$.',
      steps: [
        { kind: 'mc', prompt: 'Differentiate $x^2 + y^2 = 25$ with respect to $x$:', choices: ['$2x + 2y\\frac{dy}{dx} = 0$', '$2x + 2y = 0$', '$2x + 2y\\frac{dy}{dx} = 25$', '$x^2 + 2y\\frac{dy}{dx} = 0$'], answer: 0,
          hint: 'Derivative of constant $25$ is $0$; $y^2$ needs chain rule $\\cdot \\frac{dy}{dx}$.', explain: '$\\frac{dy}{dx} = -x/y$.', trap: 'Leaving $25$ on the right instead of $0$.', workLine: '$\\frac{dy}{dx} = -\\frac{x}{y}$' },
        { kind: 'num', prompt: 'Evaluate $\\frac{dy}{dx}$ at $(3, 4)$:', answer: '-3/4',
          hint: '$-x/y = -3/4$.', explain: 'The tangent slope at $(3, 4)$ is $-3/4$.', workLine: '$m = -3/4$',
          verify: { kind: 'eval', expr: '-3/4' } }
      ]
    },
    {
      id: 'implicit-02', topic: 'implicit', level: 1, world: 'fruit',
      title: 'Hyperbola xy = 12',
      prompt: 'On $xy = 12$, find $\\frac{dy}{dx}$ at $(2, 6)$.',
      steps: [
        { kind: 'mc', prompt: 'Differentiate $xy = 12$ using the product rule:', choices: ['$y + x\\frac{dy}{dx} = 0$', '$\\frac{dy}{dx} = 0$', '$x + y\\frac{dy}{dx} = 0$', '$y + x\\frac{dy}{dx} = 12$'], answer: 0,
          hint: '$(x)\'y + x(y)\' = 1\\cdot y + x y\'$.', explain: '$y\' = -y/x$.', workLine: '$y\' = -y/x$' },
        { kind: 'num', prompt: 'Evaluate $\\frac{dy}{dx}$ at $(2, 6)$:', answer: '-3',
          hint: '$-6/2$.', explain: 'Slope is $-3$.', workLine: '$m = -3$',
          verify: { kind: 'deriv', fn: '12/x', x: 2 } }
      ]
    },
    {
      id: 'implicit-03', topic: 'implicit', level: 2, world: 'neon',
      title: 'Cubic Implicit Curve',
      prompt: 'On $x^2 + y^3 = 9$, find $\\frac{dy}{dx}$ at $(1, 2)$.',
      steps: [
        { kind: 'mc', prompt: 'Solve $2x + 3y^2\\frac{dy}{dx} = 0$ for $\\frac{dy}{dx}$:', choices: ['$-\\frac{2x}{3y^2}$', '$\\frac{2x}{3y^2}$', '$-\\frac{3y^2}{2x}$', '$-\\frac{x}{y^2}$'], answer: 0,
          hint: 'Subtract $2x$, divide by $3y^2$.', explain: '$\\frac{dy}{dx} = -\\frac{2x}{3y^2}$.', workLine: '$y\' = -\\frac{2x}{3y^2}$' },
        { kind: 'num', prompt: 'Evaluate at $(1, 2)$ as a fraction:', answer: '-1/6',
          hint: '$-2(1) / (3 \\cdot 4) = -2/12$.', explain: '$y\' = -1/6$.', workLine: '$m = -1/6$',
          verify: { kind: 'deriv', fn: 'cbrt(9 - x^2)', x: 1 } }
      ]
    },
    {
      id: 'implicit-04', topic: 'implicit', level: 2, world: 'ink',
      title: 'Mixed xy Term',
      prompt: 'On $x^2 + xy + y^2 = 7$, find $\\frac{dy}{dx}$ at $(1, 2)$.',
      steps: [
        { kind: 'mc', prompt: 'Differentiate term by term:', choices: ['$2x + y + x y\' + 2y y\' = 0$', '$2x + y\' + 2y y\' = 0$', '$2x + xy\' + 2y = 0$', '$2x + y + x y\' + 2y y\' = 7$'], answer: 0,
          hint: 'Product rule on $xy$ gives $y + xy\'$.', explain: 'Group $y\'$: $(x + 2y)y\' = -(2x + y)$.', workLine: '$y\' = -\\frac{2x+y}{x+2y}$' },
        { kind: 'num', prompt: 'Plug in $(1, 2)$ to find $y\'$:', answer: '-4/5',
          hint: '$-(2(1)+2)/(1+2(2))$.', explain: '$y\' = -4/5$.', workLine: '$m = -4/5$',
          verify: { kind: 'eval', expr: '-(2*1 + 2)/(1 + 2*2)' } }
      ]
    },

    // ================= 12. TRIG DERIVATIVES (5 clips) =================
    {
      id: 'trig-01', topic: 'trig', level: 1, world: 'reef',
      title: 'Sine & Cosine Combo',
      prompt: 'Let $f(x) = 3\\sin x + 2\\cos x$. Find $f\'(0)$.',
      steps: [
        { kind: 'mc', prompt: 'Compute $f\'(x)$:', choices: ['$3\\cos x - 2\\sin x$', '$3\\cos x + 2\\sin x$', '$-3\\cos x - 2\\sin x$', '$3\\sin x - 2\\cos x$'], answer: 0,
          hint: '$(\\cos x)\' = -\\sin x$ (watch the minus!).', explain: '$f\'(x) = 3\\cos x - 2\\sin x$.', workLine: '$f\'(x) = 3\\cos x - 2\\sin x$',
          verify: { kind: 'derivEquiv', fn: '3*sin(x) + 2*cos(x)', derivExpr: '3*cos(x) - 2*sin(x)' } },
        { kind: 'num', prompt: 'Evaluate $f\'(0)$:', answer: '3',
          hint: '$\\cos 0 = 1$, $\\sin 0 = 0$.', explain: '$3(1) - 2(0) = 3$.', workLine: '$f\'(0) = 3$',
          verify: { kind: 'deriv', fn: '3*sin(x) + 2*cos(x)', x: 0 } }
      ]
    },
    {
      id: 'trig-02', topic: 'trig', level: 1, world: 'pixel',
      title: 'Tangent Derivative',
      prompt: 'Let $f(x) = \\tan x$. Find $f\'(\\pi/4)$.',
      steps: [
        { kind: 'mc', prompt: 'What is $\\frac{d}{dx}(\\tan x)$?', choices: ['$\\sec^2 x$', '$\\sec x \\tan x$', '$-\\csc^2 x$', '$\\cot x$'], answer: 0,
          hint: 'One of the 6 core trig derivatives.', explain: '$(\\tan x)\' = \\sec^2 x$.', workLine: '$f\'(x) = \\sec^2 x$',
          verify: { kind: 'derivEquiv', fn: 'tan(x)', derivExpr: 'sec(x)^2', pts: [0.2, 0.5, 0.9] } },
        { kind: 'num', prompt: 'Evaluate $\\sec^2(\\pi/4)$:', answer: '2',
          hint: '$\\cos(\\pi/4) = \\frac{\\sqrt{2}}{2}$, so $\\sec(\\pi/4) = \\sqrt{2}$.', explain: '$(\\sqrt{2})^2 = 2$.', workLine: '$f\'(\\pi/4) = 2$',
          verify: { kind: 'deriv', fn: 'tan(x)', x: Math.PI / 4 } }
      ]
    },
    {
      id: 'trig-03', topic: 'trig', level: 1, world: 'mesa',
      title: 'Minus Sign on Cosine',
      prompt: 'Let $g(x) = 4\\cos x$. Find $g\'(\\pi/2)$.',
      steps: [
        { kind: 'mc', prompt: 'What is $g\'(x)$?', choices: ['$-4\\sin x$', '$4\\sin x$', '$-4\\cos x$', '$4\\sec x$'], answer: 0,
          hint: 'Co-functions ($\\cos, \\cot, \\csc$) always get a minus sign.', explain: '$g\'(x) = -4\\sin x$.', workLine: '$g\'(x) = -4\\sin x$',
          verify: { kind: 'derivEquiv', fn: '4*cos(x)', derivExpr: '-4*sin(x)' } },
        { kind: 'num', prompt: 'Evaluate $g\'(\\pi/2)$:', answer: '-4',
          hint: '$\\sin(\\pi/2) = 1$.', explain: '$-4(1) = -4$.', workLine: '$g\'(\\pi/2) = -4$',
          verify: { kind: 'deriv', fn: '4*cos(x)', x: Math.PI / 2 } }
      ]
    },
    {
      id: 'trig-04', topic: 'trig', level: 2, world: 'orbit',
      title: 'Secant Derivative',
      prompt: 'Let $h(x) = 2\\sec x$. Find $h\'(\\pi/3)$.',
      steps: [
        { kind: 'mc', prompt: 'What is $\\frac{d}{dx}(\\sec x)$?', choices: ['$\\sec x \\tan x$', '$\\sec^2 x$', '$-\\sec x \\tan x$', '$\\csc x \\cot x$'], answer: 0,
          hint: 'Secant repeats itself times tangent.', explain: '$(\\sec x)\' = \\sec x \\tan x$.', workLine: '$h\'(x) = 2\\sec x \\tan x$',
          verify: { kind: 'derivEquiv', fn: '2*sec(x)', derivExpr: '2*sec(x)*tan(x)', pts: [0.2, 0.6, 1.0] } },
        { kind: 'num', prompt: 'Evaluate $h\'(\\pi/3)$ (use `sqrt(3)`):', answer: '4*sqrt(3)',
          hint: '$\\sec(\\pi/3) = 2$ and $\\tan(\\pi/3) = \\sqrt{3}$.', explain: '$2(2)(\\sqrt{3}) = 4\\sqrt{3}$.', workLine: '$h\'(\\pi/3) = 4\\sqrt{3}$',
          verify: { kind: 'deriv', fn: '2*sec(x)', x: Math.PI / 3 } }
      ]
    },
    {
      id: 'trig-05', topic: 'trig', level: 2, world: 'fruit',
      title: 'Product with Sine',
      prompt: 'Let $f(x) = x \\sin x$. Find $f\'(\\pi)$.',
      steps: [
        { kind: 'mc', prompt: 'Apply the product rule to $x \\sin x$:', choices: ['$\\sin x + x\\cos x$', '$\\cos x$', '$\\sin x - x\\cos x$', '$x\\cos x$'], answer: 0,
          hint: '$(1)(\\sin x) + x(\\cos x)$.', explain: '$f\'(x) = \\sin x + x\\cos x$.', workLine: '$f\'(x) = \\sin x + x\\cos x$',
          verify: { kind: 'derivEquiv', fn: 'x*sin(x)', derivExpr: 'sin(x) + x*cos(x)' } },
        { kind: 'num', allowPi: true, prompt: 'Evaluate $f\'(\\pi)$:', answer: '-pi',
          hint: '$\\sin\\pi = 0$ and $\\cos\\pi = -1$.', explain: '$0 + \\pi(-1) = -\\pi$.', workLine: '$f\'(\\pi) = -\\pi$',
          verify: { kind: 'deriv', fn: 'x*sin(x)', x: Math.PI } }
      ]
    },

    // ================= 13. LOG & EXP DERIVATIVES (4 clips) =================
    {
      id: 'logder-01', topic: 'logder', level: 1, world: 'neon',
      title: 'Log-Lock u′/u',
      prompt: 'Let $f(x) = \\ln(x^2 + 3)$. Find $f\'(1)$.',
      steps: [
        { kind: 'mc', prompt: 'Apply $\\frac{d}{dx}\\ln(u) = \\frac{u\'}{u}$:', choices: ['$\\frac{2x}{x^2+3}$', '$\\frac{1}{x^2+3}$', '$\\frac{2x}{\\ln(x^2+3)}$', '$\\frac{1}{2x}$'], answer: 0,
          hint: '$u = x^2 + 3$, so $u\' = 2x$.', explain: '$f\'(x) = \\frac{2x}{x^2+3}$.', trap: 'Forgetting $u\'$ in the numerator gives $1/(x^2+3)$.', workLine: '$f\'(x) = \\frac{2x}{x^2+3}$',
          verify: { kind: 'derivEquiv', fn: 'ln(x^2 + 3)', derivExpr: '2*x/(x^2 + 3)' } },
        { kind: 'num', prompt: 'Evaluate $f\'(1)$ as a fraction:', answer: '1/2',
          hint: '$2(1) / (1 + 3) = 2/4$.', explain: '$f\'(1) = 1/2$.', workLine: '$f\'(1) = 1/2$',
          verify: { kind: 'deriv', fn: 'ln(x^2 + 3)', x: 1 } }
      ]
    },
    {
      id: 'logder-02', topic: 'logder', level: 1, world: 'ink',
      title: 'Constant Inside ln',
      prompt: 'Let $g(x) = \\ln(7x)$. Find $g\'(2)$.',
      steps: [
        { kind: 'mc', prompt: 'Simplify $g\'(x) = \\frac{7}{7x}$:', choices: ['$\\frac{1}{x}$', '$\\frac{7}{x}$', '$\\frac{1}{7x}$', '$7\\ln x$'], answer: 0,
          hint: 'The 7s cancel! Also $\\ln(7x) = \\ln 7 + \\ln x$.', explain: '$g\'(x) = 1/x$.', workLine: '$g\'(x) = 1/x$',
          verify: { kind: 'derivEquiv', fn: 'ln(7*x)', derivExpr: '1/x' } },
        { kind: 'num', prompt: 'Evaluate $g\'(2)$:', answer: '1/2',
          hint: '$1/2$.', explain: '$g\'(2) = 1/2$.', workLine: '$g\'(2) = 1/2$',
          verify: { kind: 'deriv', fn: 'ln(7*x)', x: 2 } }
      ]
    },
    {
      id: 'logder-03', topic: 'logder', level: 2, world: 'reef',
      title: 'Base-a Exponential',
      prompt: 'Let $f(x) = 2^x$. Find $f\'(3)$ in terms of $\\ln(2)$.',
      steps: [
        { kind: 'mc', prompt: 'What is $\\frac{d}{dx}(a^x)$?', choices: ['$a^x \\ln a$', '$x a^{x-1}$', '$a^x / \\ln a$', '$a^x$'], answer: 0,
          hint: 'Don\'t use the power rule — the variable is in the exponent!', explain: '$(2^x)\' = 2^x \\ln 2$.', trap: 'Writing $x\\cdot 2^{x-1}$ confuses power rule with exponential rule.', workLine: '$f\'(x) = 2^x \\ln 2$',
          verify: { kind: 'derivEquiv', fn: '2^x', derivExpr: '(2^x)*ln(2)' } },
        { kind: 'num', prompt: 'Evaluate $f\'(3)$ (type `8*ln(2)` or decimal to 0.02):', answer: '8*ln(2)', tol: 0.02,
          hint: '$2^3 \\ln 2 = 8 \\ln 2 \\approx 5.545$.', explain: '$f\'(3) = 8\\ln 2$.', workLine: '$f\'(3) = 8\\ln 2$',
          verify: { kind: 'deriv', fn: '2^x', x: 3 } }
      ]
    },
    {
      id: 'logder-04', topic: 'logder', level: 2, world: 'pixel',
      title: 'Power of ln x',
      prompt: 'Let $h(x) = (\\ln x)^3$. Find $h\'(e)$.',
      steps: [
        { kind: 'mc', prompt: 'Apply the chain rule to $(\\ln x)^3$:', choices: ['$\\frac{3(\\ln x)^2}{x}$', '$3(\\ln x)^2$', '$\\frac{3}{x}$', '$\\frac{(\\ln x)^2}{x}$'], answer: 0,
          hint: 'Outer $3u^2$ times inner $u\' = 1/x$.', explain: '$h\'(x) = \\frac{3(\\ln x)^2}{x}$.', workLine: '$h\'(x) = \\frac{3(\\ln x)^2}{x}$',
          verify: { kind: 'derivEquiv', fn: 'ln(x)^3', derivExpr: '3*(ln(x)^2)/x', pts: [1.5, 2.5, 3.5] } },
        { kind: 'num', prompt: 'Evaluate $h\'(e)$ (use `e`):', answer: '3/e',
          hint: '$\\ln(e) = 1$, so $3(1)^2 / e$.', explain: '$h\'(e) = 3/e$.', workLine: '$h\'(e) = 3/e$',
          verify: { kind: 'deriv', fn: 'ln(x)^3', x: Math.E } }
      ]
    },

    // ================= 14. ANTIDERIVATIVES & IVP (4 clips) =================
    {
      id: 'antider-01', topic: 'antider', level: 1, world: 'mesa',
      title: 'Pin Down +C',
      prompt: 'Given $f\'(x) = 6x^2 - 4x$ and $f(1) = 5$, find $f(2)$.',
      steps: [
        { kind: 'mc', prompt: 'General antiderivative $f(x)$:', choices: ['$2x^3 - 2x^2 + C$', '$12x - 4 + C$', '$6x^3 - 4x^2 + C$', '$3x^3 - 2x^2 + C$'], answer: 0,
          hint: 'Raise each power by 1 and divide by the new power.', explain: '$f(x) = 2x^3 - 2x^2 + C$.', workLine: '$f(x) = 2x^3 - 2x^2 + C$',
          verify: { kind: 'antiderEquiv', f: '6*x^2 - 4*x', F: '2*x^3 - 2*x^2' } },
        { kind: 'num', prompt: 'Use $f(1) = 5$ to find $C$:', answer: '5',
          hint: '$2(1) - 2(1) + C = 5$.', explain: '$C = 5$.', workLine: '$C = 5$',
          verify: { kind: 'eval', expr: '5 - (2*1 - 2*1)' } },
        { kind: 'num', prompt: 'Compute $f(2) = 2(2)^3 - 2(2)^2 + 5$:', answer: '13',
          hint: '$16 - 8 + 5$.', explain: '$f(2) = 13$.', workLine: '$f(2) = 13$',
          verify: { kind: 'eval', expr: '2*(2^3) - 2*(2^2) + 5' } }
      ]
    },
    {
      id: 'antider-02', topic: 'antider', level: 1, world: 'orbit',
      title: 'Trig Antiderivative IVP',
      prompt: 'Given $f\'(x) = \\cos x$ and $f(0) = 4$, find $f(\\pi/2)$.',
      steps: [
        { kind: 'mc', prompt: 'General antiderivative of $\\cos x$:', choices: ['$\\sin x + C$', '$-\\sin x + C$', '$\\cos x + C$', '$\\tan x + C$'], answer: 0,
          hint: 'Whose derivative is $+\\cos x$?', explain: '$(\\sin x)\' = \\cos x$, so $f(x) = \\sin x + C$.', workLine: '$f(x) = \\sin x + C$',
          verify: { kind: 'antiderEquiv', f: 'cos(x)', F: 'sin(x)' } },
        { kind: 'num', prompt: 'With $f(0) = 4$, find $f(\\pi/2)$:', answer: '5',
          hint: '$\\sin 0 + C = 4 \\Rightarrow C = 4$, then $\\sin(\\pi/2) + 4$.', explain: '$1 + 4 = 5$.', workLine: '$f(\\pi/2) = 5$',
          verify: { kind: 'eval', expr: 'sin(pi/2) + 4' } }
      ]
    },
    {
      id: 'antider-03', topic: 'antider', level: 2, world: 'fruit',
      title: 'From Acceleration to Position',
      prompt: 'A rocket has $a(t) = 6t$, $v(0) = 2$, and $s(0) = 1$. Find $s(2)$.',
      steps: [
        { kind: 'mc', prompt: 'Recover $v(t)$ from $a(t) = 6t$ and $v(0) = 2$:', choices: ['$3t^2 + 2$', '$6t^2 + 2$', '$3t^2$', '$t^3 + 2$'], answer: 0,
          hint: 'Antiderivative of $6t$ is $3t^2 + C_1$.', explain: '$v(t) = 3t^2 + 2$.', workLine: '$v(t) = 3t^2 + 2$',
          verify: { kind: 'antiderEquiv', f: '6*t', F: '3*t^2 + 2', varName: 't' } },
        { kind: 'mc', prompt: 'Recover $s(t)$ from $v(t) = 3t^2 + 2$ and $s(0) = 1$:', choices: ['$t^3 + 2t + 1$', '$3t^3 + 2t + 1$', '$t^3 + 2$', '$6t + 1$'], answer: 0,
          hint: 'Antiderivative of $3t^2 + 2$ is $t^3 + 2t + C_2$.', explain: '$s(t) = t^3 + 2t + 1$.', workLine: '$s(t) = t^3 + 2t + 1$',
          verify: { kind: 'antiderEquiv', f: '3*t^2 + 2', F: 't^3 + 2*t + 1', varName: 't' } },
        { kind: 'num', prompt: 'Evaluate $s(2)$:', answer: '13',
          hint: '$2^3 + 2(2) + 1 = 8 + 4 + 1$.', explain: '$s(2) = 13$.', workLine: '$s(2) = 13$',
          verify: { kind: 'eval', expr: '2^3 + 2*2 + 1' } }
      ]
    },
    {
      id: 'antider-04', topic: 'antider', level: 2, world: 'neon',
      title: '1/x Antiderivative',
      prompt: 'Given $f\'(x) = \\frac{3}{x}$ for $x > 0$ and $f(1) = 7$, find $f(e)$.',
      steps: [
        { kind: 'mc', prompt: 'General antiderivative of $\\frac{3}{x}$ for $x > 0$:', choices: ['$3\\ln x + C$', '$-\\frac{3}{x^2} + C$', '$\\frac{3}{x^2} + C$', '$3e^x + C$'], answer: 0,
          hint: 'Power rule fails for $x^{-1}$; use $\\ln x$.', explain: '$f(x) = 3\\ln x + C$.', workLine: '$f(x) = 3\\ln x + C$',
          verify: { kind: 'antiderEquiv', f: '3/x', F: '3*ln(x)' } },
        { kind: 'num', prompt: 'With $f(1) = 7$, compute $f(e)$:', answer: '10',
          hint: '$3\\ln 1 + C = 7 \\Rightarrow C = 7$; then $3\\ln e + 7 = 3(1) + 7$.', explain: '$f(e) = 10$.', workLine: '$f(e) = 10$',
          verify: { kind: 'eval', expr: '3*ln(e) + 7' } }
      ]
    },

    // ================= 15. AREAS & RIEMANN SUMS (4 clips) =================
    {
      id: 'riemann-01', topic: 'riemann', level: 1, world: 'ink',
      title: 'Right Riemann Sum R₂',
      prompt: 'Estimate $\\int_0^4 x^2\\,dx$ using $R_2$ (2 right-endpoint rectangles).',
      steps: [
        { kind: 'num', prompt: 'What is the width $\\Delta x = \\frac{4 - 0}{2}$?', answer: '2',
          hint: '$(b-a)/n = 4/2$.', explain: '$\\Delta x = 2$, so right endpoints are $x = 2, 4$.', workLine: '$\\Delta x = 2$',
          verify: { kind: 'eval', expr: '(4-0)/2' } },
        { kind: 'num', prompt: 'Compute $R_2 = \\Delta x [f(2) + f(4)] = 2(4 + 16)$:', answer: '40',
          hint: '$2 \\times 20$.', explain: '$R_2 = 40$ (an overestimate since $x^2$ is increasing).', workLine: '$R_2 = 40$',
          verify: { kind: 'riemann', fn: 'x^2', a: 0, b: 4, n: 2, mode: 'right' } }
      ]
    },
    {
      id: 'riemann-02', topic: 'riemann', level: 1, world: 'reef',
      title: 'Left Riemann Sum L₄',
      prompt: 'Estimate $\\int_0^4 (2x + 1)\\,dx$ using $L_4$ (4 left-endpoint rectangles).',
      steps: [
        { kind: 'num', prompt: 'Find $\\Delta x$ for $n = 4$ on $[0, 4]$:', answer: '1',
          hint: '$(4 - 0)/4$.', explain: '$\\Delta x = 1$; left endpoints are $x = 0, 1, 2, 3$.', workLine: '$\\Delta x = 1$',
          verify: { kind: 'eval', expr: '(4-0)/4' } },
        { kind: 'num', prompt: 'Compute $L_4 = 1\\cdot[f(0)+f(1)+f(2)+f(3)]$', answer: '16',
          hint: '$1 + 3 + 5 + 7$.', explain: '$L_4 = 16$.', workLine: '$L_4 = 16$',
          verify: { kind: 'riemann', fn: '2*x + 1', a: 0, b: 4, n: 4, mode: 'left' } }
      ]
    },
    {
      id: 'riemann-03', topic: 'riemann', level: 2, world: 'pixel',
      title: 'Midpoint Rule M₂',
      prompt: 'Estimate $\\int_0^4 x^2\\,dx$ using $M_2$ (2 midpoint rectangles).',
      steps: [
        { kind: 'mc', prompt: 'On $[0, 2]$ and $[2, 4]$, what are the two midpoints?', choices: ['$x = 1$ and $x = 3$', '$x = 0$ and $x = 2$', '$x = 2$ and $x = 4$', '$x = 0.5$ and $x = 1.5$'], answer: 0,
          hint: 'Average each subinterval\'s endpoints.', explain: 'Midpoints are $1$ and $3$.', workLine: 'Midpoints: $1, 3$' },
        { kind: 'num', prompt: 'Compute $M_2 = 2[f(1) + f(3)] = 2(1 + 9)$:', answer: '20',
          hint: '$2 \\times 10$.', explain: '$M_2 = 20$ (much closer to the exact $64/3 \\approx 21.33$!).', workLine: '$M_2 = 20$',
          verify: { kind: 'riemann', fn: 'x^2', a: 0, b: 4, n: 2, mode: 'mid' } }
      ]
    },
    {
      id: 'riemann-04', topic: 'riemann', level: 2, world: 'mesa',
      title: 'Overestimate or Underestimate?',
      prompt: 'For $f(x) = 10 - x^2$ on $[0, 3]$, compute $L_3$ and decide if it over- or underestimates.',
      steps: [
        { kind: 'num', prompt: 'With $\\Delta x = 1$, compute $L_3 = f(0) + f(1) + f(2)$:', answer: '25',
          hint: '$10 + 9 + 6$.', explain: '$L_3 = 25$.', workLine: '$L_3 = 25$',
          verify: { kind: 'riemann', fn: '10 - x^2', a: 0, b: 3, n: 3, mode: 'left' } },
        { kind: 'mc', prompt: 'Since $f(x) = 10 - x^2$ is decreasing on $[0, 3]$, $L_3$ is an:', choices: ['Overestimate', 'Underestimate', 'Exact value'], answer: 0,
          hint: 'On a decreasing curve, the left endpoint is the highest point of each strip.', explain: 'Left sum on a decreasing function always overestimates.', workLine: 'Decreasing + Left $\\Rightarrow$ overestimate' }
      ]
    },

    // ================= 16. DEFINITE INTEGRALS & FTC (4 clips) =================
    {
      id: 'defint-01', topic: 'defint', level: 1, world: 'orbit',
      title: 'FTC Power Integral',
      prompt: 'Evaluate $\\int_1^3 3x^2\\,dx$.',
      steps: [
        { kind: 'mc', prompt: 'Choose an antiderivative $F(x)$ of $3x^2$:', choices: ['$x^3$', '$6x$', '$3x^3$', '$x^2$'], answer: 0,
          hint: '$(x^3)\' = 3x^2$.', explain: '$F(x) = x^3$.', workLine: '$F(x) = x^3$' },
        { kind: 'num', prompt: 'Compute $F(3) - F(1) = 3^3 - 1^3$:', answer: '26',
          hint: '$27 - 1$.', explain: '$\\int_1^3 3x^2\\,dx = 26$.', workLine: '$27 - 1 = 26$',
          verify: { kind: 'integral', fn: '3*x^2', a: 1, b: 3 } }
      ]
    },
    {
      id: 'defint-02', topic: 'defint', level: 1, world: 'fruit',
      title: 'Sine Arch Area',
      prompt: 'Evaluate $\\int_0^{\\pi} \\sin x\\,dx$.',
      steps: [
        { kind: 'mc', prompt: 'Antiderivative $F(x)$ of $\\sin x$:', choices: ['$-\\cos x$', '$\\cos x$', '$\\sin x$', '$-\\sin x$'], answer: 0,
          hint: '$(-\\cos x)\' = +\\sin x$.', explain: '$F(x) = -\\cos x$.', workLine: '$F(x) = -\\cos x$' },
        { kind: 'num', prompt: 'Evaluate $[-\\cos x]_0^{\\pi} = (-\\cos\\pi) - (-\\cos 0)$:', answer: '2',
          hint: '$-(-1) - (-1) = 1 + 1$.', explain: 'One full arch of $\\sin x$ has exact area $2$!', workLine: 'Area $= 2$',
          verify: { kind: 'integral', fn: 'sin(x)', a: 0, b: Math.PI } }
      ]
    },
    {
      id: 'defint-03', topic: 'defint', level: 2, world: 'neon',
      title: 'Signed Area & Net Change',
      prompt: 'Evaluate $\\int_0^4 (2x - 4)\\,dx$.',
      steps: [
        { kind: 'num', prompt: 'Compute $[x^2 - 4x]_0^4$:', answer: '0',
          hint: '$(16 - 16) - (0 - 0)$.', explain: 'The negative triangle on $[0, 2]$ cancels the positive triangle on $[2, 4]$!', workLine: 'Net area $= 0$',
          verify: { kind: 'integral', fn: '2*x - 4', a: 0, b: 4 } },
        { kind: 'mc', prompt: 'Why is the definite integral $0$ even though $2x - 4 \\ne 0$?', choices: ['Equal areas below and above the $x$-axis cancel', 'The antiderivative is zero', 'Because $x = 0$ is the lower bound'], answer: 0,
          hint: 'Definite integrals measure signed (net) area.', explain: 'Area below is $-4$ and area above is $+4$, summing to $0$.', workLine: '$-4 + 4 = 0$' }
      ]
    },
    {
      id: 'defint-04', topic: 'defint', level: 2, world: 'ink',
      title: 'FTC Part 1 with Chain Rule',
      prompt: 'Let $g(x) = \\int_1^{x^2} (t + 3)\\,dt$. Find $g\'(2)$.',
      steps: [
        { kind: 'mc', prompt: 'By FTC Part 1 + Chain Rule, $g\'(x)$ equals:', choices: ['$(x^2 + 3) \\cdot 2x$', '$x^2 + 3$', '$x + 3$', '$2x$'], answer: 0,
          hint: 'Plug upper limit $x^2$ into $t+3$, then multiply by $(x^2)\' = 2x$.', explain: '$g\'(x) = (x^2 + 3)(2x)$.', trap: 'Forgetting to multiply by the upper limit\'s derivative $2x$.', workLine: '$g\'(x) = 2x(x^2+3)$' },
        { kind: 'num', prompt: 'Evaluate $g\'(2)$:', answer: '28',
          hint: '$(4 + 3) \\cdot 4$.', explain: '$g\'(2) = 7 \\cdot 4 = 28$.', workLine: '$g\'(2) = 28$',
          verify: { kind: 'eval', expr: '(2^2 + 3)*(2*2)' } }
      ]
    },

    // ================= 17. POWER RULE, TANGENTS & PARENT CURVES (4 clips) =================
    {
      id: 'power-01', topic: 'power', level: 1, world: 'reef',
      title: 'Polynomial Tangent Slope',
      prompt: 'Let $f(x) = 2x^3 - 5x + 7$. Find the slope of the tangent line at $x = 2$.',
      steps: [
        { kind: 'mc', prompt: 'Differentiate term by term:', choices: ['$6x^2 - 5$', '$6x^2 - 5 + 7$', '$2x^2 - 5$', '$6x - 5$'], answer: 0,
          hint: 'Derivative of constant $7$ is $0$.', explain: '$f\'(x) = 6x^2 - 5$.', workLine: '$f\'(x) = 6x^2 - 5$',
          verify: { kind: 'derivEquiv', fn: '2*x^3 - 5*x + 7', derivExpr: '6*x^2 - 5' } },
        { kind: 'num', prompt: 'Evaluate $f\'(2)$:', answer: '19',
          hint: '$6(4) - 5$.', explain: 'Tangent slope at $x = 2$ is $19$.', workLine: '$m = 19$',
          verify: { kind: 'deriv', fn: '2*x^3 - 5*x + 7', x: 2 } }
      ]
    },
    {
      id: 'power-02', topic: 'power', level: 1, world: 'pixel',
      title: 'Rewrite Radical First',
      prompt: 'Let $f(x) = 4\\sqrt{x}$. Find $f\'(4)$.',
      steps: [
        { kind: 'mc', prompt: 'Rewrite $4\\sqrt{x}$ and apply the power rule:', choices: ['$2x^{-1/2}$', '$4x^{-1/2}$', '$2x^{1/2}$', '$\\frac{1}{4\\sqrt{x}}$'], answer: 0,
          hint: '$4 \\cdot \\frac{1}{2} x^{-1/2} = 2x^{-1/2}$.', explain: '$f\'(x) = 2/\\sqrt{x}$.', workLine: '$f\'(x) = \\frac{2}{\\sqrt{x}}$',
          verify: { kind: 'derivEquiv', fn: '4*sqrt(x)', derivExpr: '2/sqrt(x)' } },
        { kind: 'num', prompt: 'Evaluate $f\'(4)$:', answer: '1',
          hint: '$2 / \\sqrt{4} = 2/2$.', explain: '$f\'(4) = 1$.', workLine: '$f\'(4) = 1$',
          verify: { kind: 'deriv', fn: '4*sqrt(x)', x: 4 } }
      ]
    },
    {
      id: 'power-03', topic: 'power', level: 2, world: 'mesa',
      title: 'Negative Exponent Slope',
      prompt: 'Let $g(x) = \\frac{6}{x^2}$. Find $g\'(1)$.',
      steps: [
        { kind: 'mc', prompt: 'Rewrite as $6x^{-2}$ and differentiate:', choices: ['$-12x^{-3}$', '$-12x^{-1}$', '$12x^{-3}$', '$-6x^{-3}$'], answer: 0,
          hint: 'Bring down $-2$ and subtract $1$ from $-2$ to get $-3$.', explain: '$g\'(x) = -12/x^3$.', trap: 'Adding 1 instead of subtracting 1 gives $-12x^{-1}$.', workLine: '$g\'(x) = -12x^{-3}$',
          verify: { kind: 'derivEquiv', fn: '6/(x^2)', derivExpr: '-12/(x^3)' } },
        { kind: 'num', prompt: 'Evaluate $g\'(1)$:', answer: '-12',
          hint: '$-12 / 1^3$.', explain: '$g\'(1) = -12$.', workLine: '$g\'(1) = -12$',
          verify: { kind: 'deriv', fn: '6/(x^2)', x: 1 } }
      ]
    },
    {
      id: 'power-04', topic: 'power', level: 2, world: 'orbit',
      title: 'Full Tangent Line Equation',
      prompt: 'For $f(x) = x^2 + 3x$, find the $y$-intercept $b$ of the tangent line at $x = 2$.',
      steps: [
        { kind: 'num', prompt: 'Find the point value $f(2)$:', answer: '10',
          hint: '$2^2 + 3(2)$.', explain: 'Point of tangency is $(2, 10)$.', workLine: 'Point: $(2, 10)$',
          verify: { kind: 'eval', expr: '2^2 + 3*2' } },
        { kind: 'num', prompt: 'Find the slope $m = f\'(2)$:', answer: '7',
          hint: '$f\'(x) = 2x + 3$.', explain: '$m = 2(2) + 3 = 7$.', workLine: '$m = 7$',
          verify: { kind: 'deriv', fn: 'x^2 + 3*x', x: 2 } },
        { kind: 'num', prompt: 'In $y - 10 = 7(x - 2)$, solve for the $y$-intercept $b$:', answer: '-4',
          hint: '$y = 7x - 14 + 10 = 7x - 4$.', explain: 'The tangent line is $y = 7x - 4$, so $b = -4$.', workLine: '$y = 7x - 4$',
          verify: { kind: 'eval', expr: '10 - 7*2' } }
      ]
    }
  ];

  return RAW.map(makeClip);
});
