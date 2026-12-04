/* MATH 138 — High-Impact Exam & Quiz Pattern Drills (Zero PII)
 * Classic IIFE attaching window.M138ExamPatterns + Node module.exports.
 */
(function (root) {
  'use strict';

  function sampleCurve(fn, x0, x1, n) {
    var pts = [];
    var steps = n || 40;
    for (var i = 0; i <= steps; i++) {
      var x = x0 + (x1 - x0) * (i / steps);
      var y = fn(x);
      if (Number.isFinite(y)) {
        pts.push([Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]);
      }
    }
    return pts;
  }

  var PATTERNS = [
    {
      id: 'ep-chain-ln-pow',
      topic: 'chain',
      section: '3.4',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'Chain Rule: Power of ln',
      prompt: 'Differentiate $f(x) = (\\ln x)^5$ and evaluate $f\'(e)$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Identify the outer function and inner function $u$.',
          choices: [
            'Outer $u^5$, inner $u = \\ln x$',
            'Outer $\\ln(u)$, inner $u = x^5$',
            'Product of $5$ and $\\ln x$',
            'Outer $e^u$, inner $u = 5x$'
          ],
          answer: 0,
          hint: 'The exponent 5 wraps the entire $(\\ln x)$, so $u = \\ln x$ is inside $u^5$.',
          explain: 'Rewrite $(\\ln x)^5$ as $u^5$ with $u = \\ln x$.',
          trap: 'Confusing $(\\ln x)^5$ with $\\ln(x^5) = 5\\ln x$.',
          workLine: 'u = \\ln x,\\; f(u) = u^5'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Apply the chain rule to find $f\'(x)$.',
          choices: [
            '$\\frac{5(\\ln x)^4}{x}$',
            '$5(\\ln x)^4$',
            '$\\frac{5}{x}$',
            '$5x(\\ln x)^4$'
          ],
          answer: 0,
          hint: 'Multiply outer derivative $5u^4$ by inner derivative $u\' = 1/x$.',
          explain: '$f\'(x) = 5(\\ln x)^4 \\cdot \\frac{1}{x} = \\frac{5(\\ln x)^4}{x}$.',
          trap: 'Forgetting to multiply by the inner derivative $(\\ln x)\' = 1/x$.',
          workLine: 'f\'(x) = 5(\\ln x)^4 \\cdot \\frac{1}{x}'
        },
        {
          kind: 'dec',
          pace: 'compute',
          prompt: 'Evaluate $f\'(e)$ (decimal to 2 places, or use $e$).',
          answer: 5 / Math.E,
          tol: 0.03,
          hint: 'Recall $\\ln(e) = 1$, so $f\'(e) = 5(1)^4 / e = 5/e \\approx 1.84$.',
          explain: '$\\ln(e) = 1$, giving $f\'(e) = 5/e \\approx 1.839$.',
          trap: 'Writing $\\ln(e) = 0$ instead of $1$.',
          workLine: 'f\'(e) = \\frac{5(1)^4}{e} \\approx 1.84'
        }
      ]
    },
    {
      id: 'ep-chain-sec-tan',
      topic: 'chain',
      section: '3.4',
      level: 3,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'Chain Rule: Nested Trig',
      prompt: 'Differentiate $y = \\sec(\\tan x)$ and compute $y\'(0)$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'What is $\\frac{d}{dx}[\\sec(u)]$?',
          choices: [
            '$\\sec(u)\\tan(u) \\cdot u\'$',
            '$\\sec^2(u) \\cdot u\'$',
            '$-\\sec(u)\\tan(u) \\cdot u\'$',
            '$\\sec(u\')\\tan(u\')$'
          ],
          answer: 0,
          hint: '$(\\sec u)\' = \\sec u \\tan u \\cdot u\'$, keeping $u$ unchanged inside.',
          explain: 'The derivative of $\\sec(u)$ is $\\sec(u)\\tan(u)\\cdot u\'$.',
          trap: 'Putting $u\'$ inside $\\sec(\\cdot)$ instead of multiplying outside.',
          workLine: '\\frac{d}{dx}[\\sec(u)] = \\sec(u)\\tan(u)\\cdot u\''
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Substitute $u = \\tan x$ and $u\' = \\sec^2 x$. What is $y\'$?',
          choices: [
            '$\\sec(\\tan x)\\tan(\\tan x)\\sec^2 x$',
            '$\\sec(\\sec^2 x)\\tan(\\sec^2 x)$',
            '$\\sec(\\tan x)\\sec^2 x$',
            '$\\sec^2(\\tan x)\\tan x$'
          ],
          answer: 0,
          hint: 'Keep $\\tan x$ inside both $\\sec$ and $\\tan$, then multiply by $(\\tan x)\' = \\sec^2 x$.',
          explain: '$y\' = \\sec(\\tan x)\\tan(\\tan x)\\cdot \\sec^2 x$.',
          trap: 'Differentiating inside $\\sec(\\cdot)$ instead of keeping $u = \\tan x$.',
          workLine: 'y\' = \\sec(\\tan x)\\tan(\\tan x)\\sec^2 x'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Evaluate $y\'(0)$.',
          answer: 0,
          hint: 'At $x = 0$, $\\tan 0 = 0$ and $\\sec 0 = 1$.',
          explain: '$y\'(0) = \\sec(0)\\tan(0)\\sec^2(0) = 1 \\cdot 0 \\cdot 1 = 0$.',
          trap: 'Forgetting $\\tan(0) = 0$ makes the whole product $0$.',
          workLine: 'y\'(0) = 1 \\cdot 0 \\cdot 1 = 0'
        }
      ]
    },
    {
      id: 'ep-prod-ex-sin',
      topic: 'prodquot',
      section: '3.2',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'Product Rule: e^x sin x',
      prompt: 'Differentiate $f(x) = e^x \\sin x$ and find $f\'(0)$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Which rule applies to $e^x \\sin x$?',
          choices: [
            'Product rule: $(fg)\' = f\'g + fg\'$',
            'Multiply derivatives: $f\' \\cdot g\'$',
            'Chain rule: $f\'(g(x))g\'(x)$',
            'Power rule'
          ],
          answer: 0,
          hint: 'Two functions of $x$ multiplied together require the Product Rule.',
          explain: '$(e^x \\sin x)\' = (e^x)\'\\sin x + e^x(\\sin x)\'$.',
          trap: 'Multiplying the two derivatives directly ($e^x \\cos x$) instead of adding the two product terms.',
          workLine: '(fg)\' = f\'g + fg\''
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Find $f\'(x)$.',
          choices: [
            '$e^x(\\sin x + \\cos x)$',
            '$e^x \\cos x$',
            '$e^x(\\sin x - \\cos x)$',
            '$e^x \\sin x + \\cos x$'
          ],
          answer: 0,
          hint: '$(e^x)\' = e^x$ and $(\\sin x)\' = \\cos x$. Factor out $e^x$.',
          explain: '$f\'(x) = e^x\\sin x + e^x\\cos x = e^x(\\sin x + \\cos x)$.',
          trap: 'Dropping $e^x$ from the second term.',
          workLine: 'f\'(x) = e^x(\\sin x + \\cos x)'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Evaluate $f\'(0)$.',
          answer: 1,
          hint: '$e^0 = 1$, $\\sin 0 = 0$, $\\cos 0 = 1$.',
          explain: '$f\'(0) = e^0(0 + 1) = 1$.',
          trap: 'Treating $e^0$ as $0$ instead of $1$.',
          workLine: 'f\'(0) = 1(0 + 1) = 1'
        }
      ]
    },
    {
      id: 'ep-tan-ex-cos',
      topic: 'prodquot',
      section: '3.2',
      level: 3,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'Tangent Line: e^x cos x',
      prompt: 'Find the equation of the tangent line to $y = e^x \\cos x$ at $x = 0$.',
      steps: [
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Find the point value $y(0)$.',
          answer: 1,
          hint: '$y(0) = e^0 \\cos 0 = 1 \\cdot 1$.',
          explain: 'The curve passes through $(0, 1)$.',
          trap: 'Forgetting $\\cos 0 = 1$ and $e^0 = 1$.',
          workLine: 'y(0) = e^0 \\cos 0 = 1'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Differentiate $y = e^x \\cos x$.',
          choices: [
            '$e^x(\\cos x - \\sin x)$',
            '$e^x(\\cos x + \\sin x)$',
            '$-e^x \\sin x$',
            '$e^x \\cos x - \\sin x$'
          ],
          answer: 0,
          hint: 'Product rule with $(\\cos x)\' = -\\sin x$.',
          explain: '$y\' = e^x\\cos x + e^x(-\\sin x) = e^x(\\cos x - \\sin x)$.',
          trap: 'Missing the minus sign on $(\\cos x)\' = -\\sin x$.',
          workLine: 'y\' = e^x(\\cos x - \\sin x)'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Find the tangent slope $m = y\'(0)$.',
          answer: 1,
          hint: 'Plug $x = 0$ into $e^x(\\cos x - \\sin x)$.',
          explain: '$m = 1(1 - 0) = 1$.',
          trap: 'Leaving $x$ inside the slope expression instead of plugging in $x = 0$.',
          workLine: 'm = y\'(0) = 1(1 - 0) = 1'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Write the tangent line through $(0, 1)$ with slope $m = 1$.',
          choices: [
            '$y = x + 1$',
            '$y = x - 1$',
            '$y = e^x + 1$',
            '$y = 1$'
          ],
          answer: 0,
          hint: 'Use $y - y_0 = m(x - x_0)$ with $(0, 1)$ and $m = 1$.',
          explain: '$y - 1 = 1(x - 0) \\implies y = x + 1$.',
          trap: 'Using $y\'(x)$ as the slope instead of the number $y\'(0)$.',
          workLine: 'y = x + 1'
        }
      ]
    },
    {
      id: 'ep-log-quot-chain',
      topic: 'logder',
      section: '3.7',
      level: 3,
      source: 'exam-pattern',
      weaknessRank: 3,
      title: 'Log + Chain + Quotient',
      prompt: 'Differentiate $f(x) = \\frac{\\ln(x^2 + 1)}{x^2 + 1}$ and evaluate $f\'(1)$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'First, differentiate the numerator $\\ln(x^2 + 1)$.',
          choices: [
            '$\\frac{2x}{x^2 + 1}$',
            '$\\frac{1}{x^2 + 1}$',
            '$\\frac{1}{2x}$',
            '$2x\\ln(x^2+1)$'
          ],
          answer: 0,
          hint: '$(\\ln u)\' = u\'/u$ with $u = x^2 + 1$ and $u\' = 2x$.',
          explain: '$\\frac{d}{dx}\\ln(x^2+1) = \\frac{2x}{x^2+1}$.',
          trap: 'Forgetting the chain factor $u\' = 2x$ in the numerator.',
          workLine: '(\\ln(x^2+1))\' = \\frac{2x}{x^2+1}'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Apply the quotient rule and simplify $f\'(x)$.',
          choices: [
            '$\\frac{2x(1 - \\ln(x^2 + 1))}{(x^2 + 1)^2}$',
            '$\\frac{2x(1 + \\ln(x^2 + 1))}{(x^2 + 1)^2}$',
            '$\\frac{1 - 2x\\ln(x^2 + 1)}{(x^2 + 1)^2}$',
            '$\\frac{2x}{(x^2 + 1)^2}$'
          ],
          answer: 0,
          hint: 'Low d-high minus high d-low: $(x^2+1)\\cdot\\frac{2x}{x^2+1} - \\ln(x^2+1)\\cdot 2x$.',
          explain: 'The $(x^2+1)$ cancels in the first term, leaving $\\frac{2x - 2x\\ln(x^2+1)}{(x^2+1)^2}$.',
          trap: 'Sign error in quotient rule or expanding the denominator unnecessarily.',
          workLine: 'f\'(x) = \\frac{2x(1 - \\ln(x^2+1))}{(x^2+1)^2}'
        },
        {
          kind: 'dec',
          pace: 'compute',
          prompt: 'Evaluate $f\'(1)$ to 2 decimal places.',
          answer: (1 - Math.log(2)) / 2,
          tol: 0.02,
          hint: '$f\'(1) = \\frac{2(1 - \\ln 2)}{2^2} = \\frac{1 - \\ln 2}{2} \\approx 0.15$.',
          explain: '$\\ln 2 \\approx 0.693$, so $(1 - 0.693)/2 \\approx 0.153$.',
          trap: 'Forgetting to square the denominator $(1^2 + 1)^2 = 4$.',
          workLine: 'f\'(1) = \\frac{1 - \\ln 2}{2} \\approx 0.15'
        }
      ]
    },
    {
      id: 'ep-relrates-ladder',
      topic: 'relrates',
      section: '4.1',
      level: 3,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'Related Rates: 10-ft Ladder',
      prompt: 'A $10\\text{-ft}$ ladder leans against a vertical wall. Its bottom slides away at $\\frac{dx}{dt} = 3\\text{ ft/s}$. How fast is the top sliding when $x = 6\\text{ ft}$?',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Write the equation relating $x$ and $y$ BEFORE plugging in $x = 6$.',
          choices: [
            '$x^2 + y^2 = 100$',
            '$6^2 + y^2 = 100$',
            '$x + y = 10$',
            '$x^2 + y^2 = 10$'
          ],
          answer: 0,
          hint: 'Use the Pythagorean theorem with fixed hypotenuse $L = 10$, keeping $x$ and $y$ as variables.',
          explain: '$x^2 + y^2 = 10^2 = 100$ holds for all time $t$.',
          trap: 'Plugging $x = 6$ in BEFORE differentiating destroys $dx/dt$!',
          workLine: 'x^2 + y^2 = 100'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Differentiate $x^2 + y^2 = 100$ implicitly with respect to $t$.',
          choices: [
            '$2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0$',
            '$2x + 2y = 0$',
            '$2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 100$',
            '$x\\frac{dx}{dt} + y\\frac{dy}{dt} = 10$'
          ],
          answer: 0,
          hint: 'Both $x$ and $y$ depend on $t$; the constant $100$ differentiates to $0$.',
          explain: 'Implicit differentiation w.r.t. $t$ gives $2x\\,dx/dt + 2y\\,dy/dt = 0$.',
          trap: 'Forgetting chain factors $dx/dt$, $dy/dt$ or forgetting $(100)\' = 0$.',
          workLine: '2x\\frac{dx}{dt} + 2y\\frac{dy}{dt} = 0'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Now plug in $x = 6$ to find the current height $y$ (in ft).',
          answer: 8,
          hint: '$6^2 + y^2 = 100 \\implies y^2 = 64$.',
          explain: '$y = \\sqrt{100 - 36} = 8\\text{ ft}$.',
          trap: 'Using $L = 10$ instead of computing $y = 8$.',
          workLine: 'y = \\sqrt{100 - 36} = 8'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Solve for $\\frac{dy}{dt}$ (exact fraction or decimal, include the sign!).',
          answer: '-9/4',
          hint: '$\\frac{dy}{dt} = -\\frac{x}{y}\\frac{dx}{dt} = -\\frac{6}{8}(3)$.',
          explain: '$\\frac{dy}{dt} = -\\frac{18}{8} = -\\frac{9}{4} = -2.25\\text{ ft/s}$ (negative = sliding down).',
          trap: 'Dropping the minus sign! The top slides DOWN so $dy/dt < 0$.',
          workLine: '\\frac{dy}{dt} = -\\frac{6}{8}(3) = -\\frac{9}{4}\\text{ ft/s}'
        }
      ]
    },
    {
      id: 'ep-relrates-square',
      topic: 'relrates',
      section: '4.1',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'Related Rates: Expanding Square',
      prompt: 'Each side of a square increases at $\\frac{ds}{dt} = 4\\text{ cm/s}$. Find $\\frac{dA}{dt}$ when the area is $A = 25\\text{ cm}^2$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Differentiate $A = s^2$ with respect to $t$.',
          choices: [
            '$\\frac{dA}{dt} = 2s\\frac{ds}{dt}$',
            '$\\frac{dA}{dt} = s^2\\frac{ds}{dt}$',
            '$\\frac{dA}{dt} = 2\\frac{ds}{dt}$',
            '$\\frac{dA}{dt} = 2s$'
          ],
          answer: 0,
          hint: 'Chain rule on $s^2$ w.r.t. $t$: $2s \\cdot ds/dt$.',
          explain: '$\\frac{dA}{dt} = 2s\\frac{ds}{dt}$.',
          trap: 'Forgetting to multiply by $ds/dt$.',
          workLine: '\\frac{dA}{dt} = 2s\\frac{ds}{dt}'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Find the side length $s$ when $A = 25\\text{ cm}^2$.',
          answer: 5,
          hint: '$s^2 = 25$ and $s > 0$.',
          explain: '$s = \\sqrt{25} = 5\\text{ cm}$.',
          trap: 'Plugging $A = 25$ directly in for $s$.',
          workLine: 's = \\sqrt{25} = 5'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Compute $\\frac{dA}{dt}$ (in $\\text{cm}^2/\\text{s}$).',
          answer: 40,
          hint: '$2(5)(4)$.',
          explain: '$\\frac{dA}{dt} = 2(5)(4) = 40\\text{ cm}^2/\\text{s}$.',
          trap: 'Computing $4^2 = 16$ instead of using $2s(ds/dt)$.',
          workLine: '\\frac{dA}{dt} = 2(5)(4) = 40'
        }
      ]
    },
    {
      id: 'ep-relrates-circle',
      topic: 'relrates',
      section: '4.1',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'Related Rates: Expanding Circle',
      prompt: 'A circular oil slick expands with $\\frac{dr}{dt} = 2\\text{ m/s}$. Find $\\frac{dA}{dt}$ when $r = 5\\text{ m}$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Differentiate $A = \\pi r^2$ with respect to $t$.',
          choices: [
            '$\\frac{dA}{dt} = 2\\pi r \\frac{dr}{dt}$',
            '$\\frac{dA}{dt} = \\pi r^2 \\frac{dr}{dt}$',
            '$\\frac{dA}{dt} = 2r \\frac{dr}{dt}$',
            '$\\frac{dA}{dt} = 2\\pi \\frac{dr}{dt}$'
          ],
          answer: 0,
          hint: '$\\pi$ is a constant; differentiate $r^2$ to $2r\\,dr/dt$.',
          explain: '$\\frac{dA}{dt} = 2\\pi r\\frac{dr}{dt}$.',
          trap: 'Dropping the factor of $\\pi$ or $r$.',
          workLine: '\\frac{dA}{dt} = 2\\pi r\\frac{dr}{dt}'
        },
        {
          kind: 'dec',
          pace: 'compute',
          allowPi: true,
          prompt: 'Compute $\\frac{dA}{dt}$ (enter $20\\pi$ or decimal).',
          answer: 20 * Math.PI,
          tol: 0.1,
          hint: '$2\\pi(5)(2) = 20\\pi \\approx 62.83$.',
          explain: '$\\frac{dA}{dt} = 2\\pi(5)(2) = 20\\pi \\approx 62.83\\text{ m}^2/\\text{s}$.',
          trap: 'Squaring $r = 5$ instead of using $2\\pi r$.',
          workLine: '\\frac{dA}{dt} = 20\\pi \\approx 62.83'
        }
      ]
    },
    {
      id: 'ep-shapes-signchart',
      topic: 'shapes',
      section: '4.3',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'Sign Chart & Local Extrema',
      prompt: 'Analyze increasing/decreasing intervals and local extrema of $f(x) = x^3 - 6x^2 + 9x + 1$.',
      steps: [
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Factor $f\'(x) = 3x^2 - 12x + 9$ to find the critical numbers.',
          choices: [
            '$3(x - 1)(x - 3) \\implies x = 1, 3$',
            '$3(x + 1)(x + 3) \\implies x = -1, -3$',
            '$3(x - 1)(x + 3) \\implies x = 1, -3$',
            '$3(x - 2)^2 \\implies x = 2$'
          ],
          answer: 0,
          hint: 'Factor out $3$: $3(x^2 - 4x + 3) = 3(x-1)(x-3)$.',
          explain: 'Critical numbers are $x = 1$ and $x = 3$.',
          trap: 'Sign flip when factoring $x^2 - 4x + 3$.',
          workLine: 'f\'(x) = 3(x-1)(x-3) = 0 \\implies x = 1, 3'
        },
        {
          kind: 'table',
          pace: 'compute',
          prompt: 'Test one point in each interval to complete the sign chart of $f\'(x) = 3(x-1)(x-3)$.',
          answer: 'table',
          table: {
            headers: ['Interval', 'Sign of $f\'$', 'Behavior'],
            rows: [
              { label: '$(-\\infty, 1)$', cells: [{ kind: 'sign', answer: '+' }, { kind: 'pick', options: ['↗', '↘'], answer: '↗' }] },
              { label: '$(1, 3)$', cells: [{ kind: 'sign', answer: '-' }, { kind: 'pick', options: ['↗', '↘'], answer: '↘' }] },
              { label: '$(3, \\infty)$', cells: [{ kind: 'sign', answer: '+' }, { kind: 'pick', options: ['↗', '↘'], answer: '↗' }] }
            ]
          },
          hint: 'Test $x = 0$ ($+$), $x = 2$ ($-$), and $x = 4$ ($+$) in $3(x-1)(x-3)$.',
          explain: '$f\'(0) = 9 > 0$, $f\'(2) = -3 < 0$, $f\'(4) = 9 > 0$.',
          trap: 'Guessing signs without testing a number in $(1, 3)$!',
          workLine: 'f\'(0)>0,\\; f\'(2)<0,\\; f\'(4)>0'
        },
        {
          kind: 'plot',
          pace: 'compute',
          prompt: 'Tap each region on the number line to mark increasing (↗) or decreasing (↘).',
          answer: 'plot',
          plot: {
            mode: 'regions',
            xMin: -1,
            xMax: 5,
            yMin: -2,
            yMax: 8,
            curves: [{ pts: sampleCurve(function (x) { return x * x * x - 6 * x * x + 9 * x + 1; }, -0.4, 4.4, 48), color: '#38bdf8' }],
            regions: [
              { x0: -1, x1: 1, kind: 'incdec', answer: 'inc', label: '(-∞, 1)' },
              { x0: 1, x1: 3, kind: 'incdec', answer: 'dec', label: '(1, 3)' },
              { x0: 3, x1: 5, kind: 'incdec', answer: 'inc', label: '(3, ∞)' }
            ]
          },
          hint: 'Match your sign chart: $+ \\to \\text{inc}$, $- \\to \\text{dec}$, $+ \\to \\text{inc}$.',
          explain: '$f$ rises to $x=1$, falls on $(1,3)$, and rises after $x=3$.',
          trap: 'Gluing intervals together across a sign change.',
          workLine: '\\text{Inc: }(-\\infty,1)\\cup(3,\\infty),\\; \\text{Dec: }(1,3)'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Find the local maximum VALUE $f(1)$.',
          answer: 5,
          hint: 'Plug $x = 1$ into the ORIGINAL $f(x) = x^3 - 6x^2 + 9x + 1$.',
          explain: '$f(1) = 1 - 6 + 9 + 1 = 5$.',
          trap: 'Reporting $x = 1$ or $f\'(1) = 0$ instead of the value $f(1)$.',
          workLine: 'f(1) = 1 - 6 + 9 + 1 = 5'
        }
      ]
    },
    {
      id: 'ep-shapes-inflection-y',
      topic: 'shapes',
      section: '4.3',
      level: 3,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'Concavity & Inflection y-Value',
      prompt: 'Find the concavity intervals and inflection point of $f(x) = x^3 - 12x - 5$.',
      steps: [
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Find $f\'\'(x) = 6x$ and solve $f\'\'(x) = 0$ for $x$.',
          answer: 0,
          hint: '$f\'(x) = 3x^2 - 12$, so $f\'\'(x) = 6x = 0$.',
          explain: '$6x = 0 \\implies x = 0$.',
          trap: 'Solving $f\'(x) = 0$ instead of $f\'\'(x) = 0$ for inflection.',
          workLine: 'f\'\'(x) = 6x = 0 \\implies x = 0'
        },
        {
          kind: 'table',
          pace: 'compute',
          prompt: 'Complete the concavity sign chart for $f\'\'(x) = 6x$.',
          answer: 'table',
          table: {
            headers: ['Interval', 'Sign of $f\'\'$', 'Concavity'],
            rows: [
              { label: '$(-\\infty, 0)$', cells: [{ kind: 'sign', answer: '-' }, { kind: 'pick', options: ['∪', '∩'], answer: '∩' }] },
              { label: '$(0, \\infty)$', cells: [{ kind: 'sign', answer: '+' }, { kind: 'pick', options: ['∪', '∩'], answer: '∪' }] }
            ]
          },
          hint: '$f\'\'(-1) = -6 < 0$ (concave down ∩); $f\'\'(1) = 6 > 0$ (concave up ∪).',
          explain: 'Negative $f\'\'$ means concave down (∩); positive $f\'\'$ means concave up (∪).',
          trap: 'Reversing concave up (∪, $f\'\' > 0$) and concave down (∩, $f\'\' < 0$).',
          workLine: '\\text{CD on }(-\\infty,0),\\; \\text{CU on }(0,\\infty)'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'What is the $y$-coordinate of the inflection point?',
          answer: -5,
          hint: 'Plug $x = 0$ into the ORIGINAL function $f(x) = x^3 - 12x - 5$!',
          explain: '$f(0) = 0 - 0 - 5 = -5$, so the inflection point is $(0, -5)$.',
          trap: 'Plugging $x = 0$ into $f\'\'(x)$ (which always gives $0$) instead of $f(x)$!',
          workLine: 'f(0) = -5 \\implies \\text{IP } (0, -5)'
        }
      ]
    },
    {
      id: 'ep-shapes-cubic-full',
      topic: 'shapes',
      section: '4.3',
      level: 3,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'Full Cubic Analysis',
      prompt: 'Analyze $f(x) = 2x^3 - 3x^2 - 12x + 1$: critical points, sign chart, local min, and inflection $x$.',
      steps: [
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Factor $f\'(x) = 6x^2 - 6x - 12$ to find critical numbers.',
          choices: [
            '$6(x + 1)(x - 2) \\implies x = -1, 2$',
            '$6(x - 1)(x + 2) \\implies x = 1, -2$',
            '$6(x - 1)(x - 2) \\implies x = 1, 2$',
            '$6(x + 1)(x + 2) \\implies x = -1, -2$'
          ],
          answer: 0,
          hint: '$6(x^2 - x - 2) = 6(x - 2)(x + 1)$.',
          explain: 'Critical numbers are $x = -1$ and $x = 2$.',
          trap: 'Factoring $x^2 - x - 2$ with reversed signs.',
          workLine: 'f\'(x) = 6(x+1)(x-2) = 0 \\implies x = -1, 2'
        },
        {
          kind: 'table',
          pace: 'compute',
          prompt: 'Fill in the sign of $f\'(x) = 6(x+1)(x-2)$ on each interval.',
          answer: 'table',
          table: {
            headers: ['Interval', 'Sign of $f\'$'],
            rows: [
              { label: '$(-\\infty, -1)$', cells: [{ kind: 'sign', answer: '+' }] },
              { label: '$(-1, 2)$', cells: [{ kind: 'sign', answer: '-' }] },
              { label: '$(2, \\infty)$', cells: [{ kind: 'sign', answer: '+' }] }
            ]
          },
          hint: 'Test $x = -2$ ($+$), $x = 0$ ($-$), $x = 3$ ($+$).',
          explain: '$f\'(-2) = 24 > 0$, $f\'(0) = -12 < 0$, $f\'(3) = 24 > 0$.',
          trap: 'Leaving the sign chart unfinished before finding local extrema.',
          workLine: 'f\'\\text{ signs: } +, -, +'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Compute the local minimum value $f(2)$.',
          answer: -19,
          hint: '$f(2) = 2(8) - 3(4) - 12(2) + 1$.',
          explain: '$f(2) = 16 - 12 - 24 + 1 = -19$.',
          trap: 'Arithmetic sign error in $-3(4) - 12(2)$.',
          workLine: 'f(2) = 16 - 12 - 24 + 1 = -19'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Find the inflection $x$-value from $f\'\'(x) = 12x - 6 = 0$ (exact fraction).',
          answer: '1/2',
          hint: '$12x - 6 = 0 \\implies x = 6/12$.',
          explain: '$x = 1/2$ is where $f\'\'$ changes from negative to positive.',
          trap: 'Stopping after $f\'$ and skipping $f\'\'$.',
          workLine: 'f\'\'(x) = 12x - 6 = 0 \\implies x = 1/2'
        }
      ]
    },
    {
      id: 'ep-maxmin-closed-interval',
      topic: 'maxmin',
      section: '4.2',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'Closed-Interval Absolute Extrema',
      prompt: 'Find the absolute extrema of $f(x) = -2x^3 - 15x^2 - 24x + 5$ on $[-3, 0]$.',
      steps: [
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Find $f\'(x) = -6x^2 - 30x - 24 = -6(x+1)(x+4)$. Which critical number is INSIDE $[-3, 0]$?',
          choices: [
            'Only $x = -1$',
            'Both $x = -1$ and $x = -4$',
            'Only $x = -4$',
            'Neither'
          ],
          answer: 0,
          hint: 'Check whether $-4$ lies inside $[-3, 0]$. It does not!',
          explain: 'Discard $x = -4$ because $-4 < -3$; keep only $x = -1$.',
          trap: 'Evaluating a critical number that lies OUTSIDE the closed interval!',
          workLine: 'f\'(x) = -6(x+1)(x+4),\\; \\text{keep } x = -1'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Evaluate $f(-1)$.',
          answer: 16,
          hint: '$-2(-1)^3 - 15(-1)^2 - 24(-1) + 5 = 2 - 15 + 24 + 5$.',
          explain: '$f(-1) = 16$.',
          trap: 'Sign error on $(-1)^3 = -1$ vs $(-1)^2 = +1$.',
          workLine: 'f(-1) = 2 - 15 + 24 + 5 = 16'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Evaluate the left endpoint $f(-3)$.',
          answer: -4,
          hint: '$-2(-27) - 15(9) - 24(-3) + 5 = 54 - 135 + 72 + 5$.',
          explain: '$f(-3) = -4$ (and $f(0) = 5$).',
          trap: 'Forgetting to test the interval endpoints $x = -3$ and $x = 0$.',
          workLine: 'f(-3) = -4,\\; f(0) = 5'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Compare $f(-3) = -4$, $f(-1) = 16$, $f(0) = 5$. What is the absolute MAXIMUM value?',
          answer: 16,
          hint: 'Pick the largest $y$-value among endpoints and interior critical points.',
          explain: 'Absolute max is $16$ (at $x = -1$); absolute min is $-4$ (at $x = -3$).',
          trap: 'Answering with the $x$-coordinate instead of the function value $f(x)$.',
          workLine: '\\text{Abs max } = 16,\\; \\text{Abs min } = -4'
        }
      ]
    },
    {
      id: 'ep-maxmin-power-trap',
      topic: 'maxmin',
      section: '4.2',
      level: 1,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'Extrema on [0, 2]: Power Rule Check',
      prompt: 'Find the absolute min and max of $f(x) = x^3 - 3x + 2$ on $[0, 2]$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Differentiate $f(x) = x^3 - 3x + 2$.',
          choices: [
            '$3x^2 - 3$',
            '$2x^2 - 3$',
            '$3x^2 - 3x$',
            '$x^2 - 3$'
          ],
          answer: 0,
          hint: 'Power rule: $(x^3)\' = 3x^2$, NOT $2x^2$.',
          explain: '$f\'(x) = 3x^2 - 3 = 3(x-1)(x+1)$.',
          trap: 'Slipping and writing $(x^3)\' = 2x^2$ instead of $3x^2$!',
          workLine: 'f\'(x) = 3x^2 - 3'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Which critical number lies inside $[0, 2]$?',
          answer: 1,
          hint: '$3(x-1)(x+1) = 0$ gives $x = 1$ and $x = -1$; keep the one in $[0, 2]$.',
          explain: 'Only $x = 1$ lies in $[0, 2]$.',
          trap: 'Including $x = -1$ outside $[0, 2]$.',
          workLine: 'x = 1 \\in [0, 2]'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Evaluate $f(0)=2$, $f(1)=0$, $f(2)=4$. What is the absolute MINIMUM value?',
          answer: 0,
          hint: 'Smallest of $\\{2, 0, 4\\}$.',
          explain: 'Absolute minimum is $0$ at $x = 1$.',
          trap: 'Skipping endpoint evaluation.',
          workLine: '\\text{Abs min } = f(1) = 0'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'What is the absolute MAXIMUM value on $[0, 2]$?',
          answer: 4,
          hint: 'Largest of $\\{2, 0, 4\\}$.',
          explain: 'Absolute maximum is $4$ at the endpoint $x = 2$.',
          trap: 'Forgetting that an endpoint can hold the absolute max.',
          workLine: '\\text{Abs max } = f(2) = 4'
        }
      ]
    },
    {
      id: 'ep-optim-closest-sqrt',
      topic: 'optim',
      section: '4.6',
      level: 3,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'Optimization: Closest Point on √x',
      prompt: 'Find the point $(x, y)$ on $y = \\sqrt{x}$ closest to $(4, 0)$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Minimize squared distance $S(x) = (x - 4)^2 + (y - 0)^2$ with $y = \\sqrt{x}$. What is $S(x)$?',
          choices: [
            '$x^2 - 7x + 16$',
            '$x^2 - 8x + 16$',
            '$x^2 - 9x + 16$',
            '$(x - 4)^2 + \\sqrt{x}$'
          ],
          answer: 0,
          hint: '$(x-4)^2 + (\\sqrt{x})^2 = x^2 - 8x + 16 + x$.',
          explain: '$S(x) = x^2 - 7x + 16$. Minimizing $D^2$ gives the same $x$ as minimizing $D$!',
          trap: 'Differentiating $\\sqrt{(x-4)^2 + x}$ instead of minimizing squared distance $S = D^2$.',
          workLine: 'S(x) = (x-4)^2 + x = x^2 - 7x + 16'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Find $S\'(x)$.',
          choices: [
            '$2x - 7$',
            '$2x - 8$',
            '$2x + 7$',
            '$x - 7$'
          ],
          answer: 0,
          hint: 'Differentiate $x^2 - 7x + 16$.',
          explain: '$S\'(x) = 2x - 7$ and $S\'\'(x) = 2 > 0$ (guaranteed minimum).',
          trap: 'Forgetting to combine $-8x + x = -7x$ first.',
          workLine: 'S\'(x) = 2x - 7 = 0'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Solve $S\'(x) = 0$ for $x$ (exact fraction or decimal).',
          answer: '7/2',
          hint: '$2x - 7 = 0 \\implies x = 7/2$.',
          explain: '$x = 7/2 = 3.5$.',
          trap: 'Leaving the problem blank — once $D^2$ is expanded, it is a 1-line linear equation!',
          workLine: 'x = \\frac{7}{2}'
        },
        {
          kind: 'dec',
          pace: 'compute',
          prompt: 'Find the corresponding $y = \\sqrt{7/2}$ (to 2 decimal places).',
          answer: Math.sqrt(3.5),
          tol: 0.03,
          hint: '$\\sqrt{3.5} \\approx 1.87$.',
          explain: 'The closest point is $(3.5, \\sqrt{3.5}) \\approx (3.5, 1.87)$.',
          trap: 'Forgetting to compute $y = \\sqrt{x}$ after finding $x$.',
          workLine: 'y = \\sqrt{7/2} \\approx 1.87'
        }
      ]
    },
    {
      id: 'ep-optim-river-fence',
      topic: 'optim',
      section: '4.6',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'Optimization: 800m River Fence',
      prompt: 'A farmer has $800\\text{ m}$ of fencing to enclose a rectangular pasture along a straight river (no fence on the river side). Maximize the area.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Let $x$ be each side perpendicular to the river and $y$ the side parallel to it. Express $y$ in terms of $x$.',
          choices: [
            '$y = 800 - 2x$',
            '$y = 400 - x$',
            '$y = 800 - x$',
            '$y = 800 / (2x)$'
          ],
          answer: 0,
          hint: 'Only 3 sides are fenced: $2x + y = 800$.',
          explain: '$2x + y = 800 \\implies y = 800 - 2x$.',
          trap: 'Writing $2x + 2y = 800$ (forgetting the river replaces one side!).',
          workLine: '2x + y = 800 \\implies y = 800 - 2x'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Write $A(x) = xy$ and find $A\'(x)$.',
          choices: [
            '$A(x) = 800x - 2x^2,\\; A\'(x) = 800 - 4x$',
            '$A(x) = 800x - x^2,\\; A\'(x) = 800 - 2x$',
            '$A(x) = 400x - x^2,\\; A\'(x) = 400 - 2x$',
            '$A(x) = 800 - 2x^2,\\; A\'(x) = -4x$'
          ],
          answer: 0,
          hint: '$A(x) = x(800 - 2x) = 800x - 2x^2$.',
          explain: '$A\'(x) = 800 - 4x$, and $A\'\'(x) = -4 < 0$ (maximum).',
          trap: 'Differentiating the constraint instead of the area function.',
          workLine: 'A\'(x) = 800 - 4x = 0'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Solve $A\'(x) = 0$ for the optimal side $x$ (in meters).',
          answer: 200,
          hint: '$800 - 4x = 0 \\implies x = 200$.',
          explain: '$x = 200\\text{ m}$ and $y = 800 - 400 = 400\\text{ m}$.',
          trap: 'Setting $x = y$ (square) — with 3 sides, the parallel side is TWICE the perpendicular side.',
          workLine: 'x = 200\\text{ m},\\; y = 400\\text{ m}'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Compute the maximum area $A = xy$ (in $\\text{m}^2$).',
          answer: 80000,
          hint: '$200 \\times 400$.',
          explain: '$A_{\\max} = 200 \\cdot 400 = 80{,}000\\text{ m}^2$.',
          trap: 'Stopping at $x = 200$ without computing the area asked for.',
          workLine: 'A_{\\max} = 200 \\cdot 400 = 80000\\text{ m}^2'
        }
      ]
    },
    {
      id: 'ep-lhop-zero-zero',
      topic: 'lhop',
      section: '4.5',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'L\'Hôpital: Anti-Quotient-Rule Trap',
      prompt: 'Evaluate $\\lim_{x \\to 0} \\frac{e^{3x} - 1}{x}$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Check the form at $x = 0$ before applying L\'Hôpital\'s Rule.',
          choices: [
            '$0/0$ (indeterminate — L\'Hôpital applies)',
            '$1/0$ (infinite — L\'Hôpital does NOT apply)',
            '$\\infty/\\infty$',
            '$0/1 = 0$'
          ],
          answer: 0,
          hint: 'Numerator: $e^0 - 1 = 0$. Denominator: $0$.',
          explain: 'Direct substitution gives $0/0$, so L\'Hôpital\'s Rule applies.',
          trap: 'Applying L\'Hôpital without verifying $0/0$ or $\\infty/\\infty$ first.',
          workLine: '\\text{Form at } x=0: \\frac{1-1}{0} = \\frac{0}{0}'
        },
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Apply L\'Hôpital\'s Rule (differentiate top and bottom SEPARATELY).',
          choices: [
            '$\\lim_{x \\to 0} \\frac{3e^{3x}}{1}$',
            '$\\lim_{x \\to 0} \\frac{e^{3x}}{1}$',
            '$\\lim_{x \\to 0} \\frac{3xe^{3x} - (e^{3x} - 1)}{x^2}$',
            '$\\lim_{x \\to 0} \\frac{3e^{3x} - 1}{1}$'
          ],
          answer: 0,
          hint: '$(e^{3x} - 1)\' = 3e^{3x}$ and $(x)\' = 1$. Do NOT use the Quotient Rule!',
          explain: 'L\'Hôpital takes $f\'(x)/g\'(x) = 3e^{3x}/1$.',
          trap: 'Misusing the Quotient Rule instead of differentiating top & bottom separately, or dropping the chain factor $3$!',
          workLine: '\\lim_{x\\to 0} \\frac{3e^{3x}}{1}'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Evaluate the limit.',
          answer: 3,
          hint: 'Plug in $x = 0$: $3e^0 / 1$.',
          explain: '$3e^0 = 3$.',
          trap: 'Writing $e^0 = 0$.',
          workLine: '= 3e^0 = 3'
        }
      ]
    },
    {
      id: 'ep-lhop-chain-trig',
      topic: 'lhop',
      section: '4.5',
      level: 3,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'L\'Hôpital with Chain Rule Factors',
      prompt: 'Evaluate $\\lim_{x \\to 0} \\frac{\\sin(5x)}{\\tan(2x)}$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'What is the indeterminate form at $x = 0$?',
          choices: [
            '$0/0$',
            '$\\infty/\\infty$',
            '$1/1$',
            '$0 \\cdot \\infty$'
          ],
          answer: 0,
          hint: '$\\sin 0 = 0$ and $\\tan 0 = 0$.',
          explain: 'Form is $0/0$, so apply L\'Hôpital\'s Rule.',
          trap: 'Skipping the form check.',
          workLine: '\\frac{\\sin 0}{\\tan 0} = \\frac{0}{0}'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Differentiate numerator and denominator separately.',
          choices: [
            '$\\frac{5\\cos(5x)}{2\\sec^2(2x)}$',
            '$\\frac{\\cos(5x)}{\\sec^2(2x)}$',
            '$\\frac{-5\\cos(5x)}{2\\sec^2(2x)}$',
            '$\\frac{5\\cos(5x)}{2\\cot(2x)}$'
          ],
          answer: 0,
          hint: 'Don\'t drop the chain factors $5$ and $2$!',
          explain: '$(\\sin 5x)\' = 5\\cos(5x)$ and $(\\tan 2x)\' = 2\\sec^2(2x)$.',
          trap: 'Forgetting the chain factors $5$ and $2$ inside L\'Hôpital!',
          workLine: '\\lim_{x\\to 0}\\frac{5\\cos(5x)}{2\\sec^2(2x)}'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Evaluate the limit (exact fraction).',
          answer: '5/2',
          hint: '$\\cos 0 = 1$ and $\\sec 0 = 1$.',
          explain: '$\\frac{5(1)}{2(1)^2} = \\frac{5}{2}$.',
          trap: 'Thinking $\\sec(0) = 0$ instead of $1/\\cos(0) = 1$.',
          workLine: '= \\frac{5}{2}'
        }
      ]
    },
    {
      id: 'ep-lhop-inf-inf',
      topic: 'lhop',
      section: '4.5',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'L\'Hôpital: ∞/∞ Log vs Linear',
      prompt: 'Evaluate $\\lim_{x \\to \\infty} \\frac{\\ln(4x)}{x}$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Identify the indeterminate form as $x \\to \\infty$.',
          choices: [
            '$\\infty/\\infty$',
            '$0/0$',
            '$1^\\infty$',
            '$\\infty - \\infty$'
          ],
          answer: 0,
          hint: 'Both $\\ln(4x)$ and $x$ grow without bound.',
          explain: 'Form is $\\infty/\\infty$, so L\'Hôpital applies.',
          trap: 'Assuming $\\ln(4x)$ approaches a finite constant.',
          workLine: '\\text{Form: } \\infty/\\infty'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Apply L\'Hôpital\'s Rule and simplify.',
          choices: [
            '$\\lim_{x \\to \\infty} \\frac{1/x}{1}$',
            '$\\lim_{x \\to \\infty} \\frac{4/x}{1}$',
            '$\\lim_{x \\to \\infty} \\frac{1}{4x}$',
            '$\\lim_{x \\to \\infty} \\frac{x \\cdot (1/x) - \\ln(4x)}{x^2}$'
          ],
          answer: 0,
          hint: '$(\\ln(4x))\' = \\frac{4}{4x} = \\frac{1}{x}$.',
          explain: 'The $4$ cancels: $\\frac{4/(4x)}{1} = \\frac{1}{x}$.',
          trap: 'Forgetting to cancel $4$ or misusing the Quotient Rule.',
          workLine: '\\lim_{x\\to\\infty} \\frac{1/x}{1}'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Evaluate the limit.',
          answer: 0,
          hint: 'As $x \\to \\infty$, $1/x \\to 0$.',
          explain: '$\\lim_{x\\to\\infty} 1/x = 0$.',
          trap: 'Writing $\\infty$ instead of $0$.',
          workLine: '= 0'
        }
      ]
    },
    {
      id: 'ep-lim-hole-graph',
      topic: 'lim',
      section: '2.2',
      level: 1,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'Graph Limit at a Removable Hole',
      prompt: 'Use the graph of $f(x)$ (with a hole at $(2, 3)$ and a solid dot at $(2, 1)$) to find $\\lim_{x \\to 2} f(x)$ and $f(2)$.',
      graph: {
        xMin: -2,
        xMax: 5,
        yMin: -1,
        yMax: 6,
        curves: [
          { pts: [[-2, -1], [1.95, 2.95]], color: '#38bdf8' },
          { pts: [[2.05, 3.05], [5, 6]], color: '#38bdf8' }
        ],
        holes: [[2, 3]],
        dots: [[2, 1]]
      },
      steps: [
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Read $\\lim_{x \\to 2} f(x)$ from the graph.',
          answer: 3,
          hint: 'Follow the curve from BOTH left and right as $x$ approaches $2$ — ignore the isolated dot!',
          explain: 'Both sides approach height $y = 3$, so $\\lim_{x\\to 2} f(x) = 3$. A hole does NOT make the limit DNE!',
          trap: 'Answering DNE because of a hole, or answering $1$ (the closed dot value)!',
          workLine: '\\lim_{x\\to 2} f(x) = 3'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Now read the actual function value $f(2)$.',
          answer: 1,
          hint: 'Look for the SOLID dot at $x = 2$.',
          explain: 'The solid dot is at $(2, 1)$, so $f(2) = 1$.',
          trap: 'Confusing the limit (where the curve heads) with $f(2)$ (the solid dot).',
          workLine: 'f(2) = 1'
        },
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Is $f$ continuous at $x = 2$?',
          choices: [
            'No, because $\\lim_{x\\to 2} f(x) \\ne f(2)$',
            'Yes, because the limit exists',
            'Yes, because $f(2)$ is defined',
            'No, because the limit does not exist'
          ],
          answer: 0,
          hint: 'Continuity requires limit = function value.',
          explain: 'Here $3 \\ne 1$, so $f$ has a removable discontinuity at $x = 2$.',
          trap: 'Thinking a defined dot alone makes a function continuous.',
          workLine: '3 \\ne 1 \\implies \\text{discontinuous at } x = 2'
        }
      ]
    },
    {
      id: 'ep-lim-two-graph-laws',
      topic: 'lim',
      section: '2.3',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'Limit Laws from Two Graphs',
      prompt: 'Suppose $\\lim_{x \\to 3} f(x) = 4$ and $\\lim_{x \\to 3} g(x) = -2$. Apply limit laws.',
      steps: [
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Compute $\\lim_{x \\to 3} [2f(x) - 3g(x)]$.',
          answer: 14,
          hint: 'Substitute the two limits: $2(4) - 3(-2)$.',
          explain: '$2(4) - 3(-2) = 8 + 6 = 14$.',
          trap: 'Sign error: writing $8 - 6 = 2$ instead of $8 - (-6) = 14$.',
          workLine: '2(4) - 3(-2) = 14'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Compute $\\lim_{x \\to 3} \\frac{f(x)}{g(x) + 6}$.',
          answer: 1,
          hint: 'Denominator limit is $-2 + 6 = 4 \\ne 0$, so quotient law applies.',
          explain: '$\\frac{4}{-2 + 6} = \\frac{4}{4} = 1$.',
          trap: 'Forgetting to verify the denominator limit is nonzero before dividing.',
          workLine: '\\frac{4}{-2 + 6} = 1'
        }
      ]
    },
    {
      id: 'ep-lim-factor-cancel',
      topic: 'lim',
      section: '2.3',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'Algebraic Limit: Factor & Cancel',
      prompt: 'Evaluate $\\lim_{x \\to 3} \\frac{x^2 - 9}{x^2 - 5x + 6}$.',
      steps: [
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Factor both numerator and denominator.',
          choices: [
            '$\\frac{(x - 3)(x + 3)}{(x - 3)(x - 2)}$',
            '$\\frac{(x - 3)(x + 3)}{(x - 6)(x + 1)}$',
            '$\\frac{(x - 3)^2}{(x - 3)(x - 2)}$',
            '$\\frac{(x - 3)(x + 3)}{(x + 3)(x - 2)}$'
          ],
          answer: 0,
          hint: 'Find two numbers that multiply to $+6$ and add to $-5$: $-3$ and $-2$.',
          explain: '$x^2 - 5x + 6 = (x-3)(x-2)$, and $x^2 - 9 = (x-3)(x+3)$.',
          trap: 'Factoring $x^2 - 5x + 6$ as $(x-6)(x+1)$ (product is $-6$, not $+6$!).',
          workLine: '\\frac{(x-3)(x+3)}{(x-3)(x-2)}'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Cancel the common factor $(x - 3)$. What remains?',
          choices: [
            '$\\frac{x + 3}{x - 2}$',
            '$\\frac{x - 3}{x - 2}$',
            '$\\frac{x + 3}{x + 2}$',
            '$x + 3$'
          ],
          answer: 0,
          hint: 'Cancel $(x-3)$ from top and bottom.',
          explain: 'For $x \\ne 3$, the expression simplifies to $\\frac{x+3}{x-2}$.',
          trap: 'Cancelling $x^2$ terms directly without factoring first!',
          workLine: '= \\lim_{x\\to 3}\\frac{x+3}{x-2}'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Substitute $x = 3$ to find the limit.',
          answer: 6,
          hint: '$\\frac{3 + 3}{3 - 2}$.',
          explain: '$\\frac{6}{1} = 6$.',
          trap: 'Plugging $x = 3$ into the unsimplified form and giving up at $0/0$.',
          workLine: '= \\frac{3+3}{3-2} = 6'
        }
      ]
    },
    {
      id: 'ep-lim-rationalize',
      topic: 'lim',
      section: '2.3',
      level: 3,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'Algebraic Limit: Conjugate Rationalize',
      prompt: 'Evaluate $\\lim_{x \\to 0} \\frac{\\sqrt{x + 2} - \\sqrt{2}}{x}$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Direct substitution gives $0/0$. What algebra clears the radical?',
          choices: [
            'Multiply top and bottom by the conjugate $\\sqrt{x + 2} + \\sqrt{2}$',
            'Square the entire fraction',
            'Divide top and bottom by $x$',
            'Conclude the limit is $-\\infty$'
          ],
          answer: 0,
          hint: 'Use $(a - b)(a + b) = a^2 - b^2$ to eliminate the square roots in the numerator.',
          explain: 'Multiply by $\\frac{\\sqrt{x+2} + \\sqrt{2}}{\\sqrt{x+2} + \\sqrt{2}}$.',
          trap: 'Jumping to $-\\infty$ or DNE when seeing $0/0$ with a square root.',
          workLine: '\\cdot\\frac{\\sqrt{x+2}+\\sqrt{2}}{\\sqrt{x+2}+\\sqrt{2}}'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Simplify the numerator $(x + 2) - 2$ and cancel $x$. What remains?',
          choices: [
            '$\\frac{1}{\\sqrt{x + 2} + \\sqrt{2}}$',
            '$\\frac{1}{\\sqrt{x + 2} - \\sqrt{2}}$',
            '$\\frac{x}{\\sqrt{x + 2} + \\sqrt{2}}$',
            '$\\frac{2}{\\sqrt{x + 2} + \\sqrt{2}}$'
          ],
          answer: 0,
          hint: '$(x + 2) - 2 = x$, which cancels with $x$ in the denominator.',
          explain: '$\\frac{x}{x(\\sqrt{x+2}+\\sqrt{2})} = \\frac{1}{\\sqrt{x+2}+\\sqrt{2}}$.',
          trap: 'Forgetting to keep $\\sqrt{x+2}+\\sqrt{2}$ in the denominator.',
          workLine: '= \\lim_{x\\to 0}\\frac{1}{\\sqrt{x+2}+\\sqrt{2}}'
        },
        {
          kind: 'dec',
          pace: 'compute',
          prompt: 'Plug in $x = 0$ to evaluate $\\frac{1}{2\\sqrt{2}}$ (decimal to 2 places or exact `1/(2*sqrt(2))`).',
          answer: 1 / (2 * Math.sqrt(2)),
          tol: 0.02,
          hint: '$\\frac{1}{\\sqrt{2} + \\sqrt{2}} = \\frac{1}{2\\sqrt{2}} \\approx 0.35$.',
          explain: '$\\frac{1}{2\\sqrt{2}} \\approx 0.3536$.',
          trap: 'Writing $\\sqrt{2} + \\sqrt{2} = 2$ instead of $2\\sqrt{2}$.',
          workLine: '= \\frac{1}{2\\sqrt{2}} \\approx 0.35'
        }
      ]
    },
    {
      id: 'ep-prod-cubic-expand',
      topic: 'prodquot',
      section: '3.2',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'Expand Cubic Product for y\' and y\'\'',
      prompt: 'Find $y\'$ and $y\'\'(1)$ for $y = (x - 2)(x + 1)(x + 3)$ by expanding first.',
      steps: [
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'First expand $(x + 1)(x + 3) = x^2 + 4x + 3$, then multiply by $(x - 2)$.',
          choices: [
            '$x^3 + 2x^2 - 5x - 6$',
            '$x^3 + 6x^2 - 5x - 6$',
            '$x^3 + 2x^2 + 11x - 6$',
            '$x^3 - 2x^2 - 5x - 6$'
          ],
          answer: 0,
          hint: '$x(x^2+4x+3) - 2(x^2+4x+3) = x^3 + 4x^2 + 3x - 2x^2 - 8x - 6$.',
          explain: 'Combine like terms: $4x^2 - 2x^2 = 2x^2$ and $3x - 8x = -5x$.',
          trap: 'Sign or cross-term slip when distributing $-2$ across $x^2 + 4x + 3$.',
          workLine: 'y = x^3 + 2x^2 - 5x - 6'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Differentiate term by term to find $y\'$.',
          choices: [
            '$3x^2 + 4x - 5$',
            '$3x^2 + 2x - 5$',
            '$3x^2 + 4x - 6$',
            '$x^2 + 4x - 5$'
          ],
          answer: 0,
          hint: 'Power rule on each term of $x^3 + 2x^2 - 5x - 6$.',
          explain: '$y\' = 3x^2 + 4x - 5$.',
          trap: 'Dropping the factor of $2$ in $(2x^2)\' = 4x$.',
          workLine: 'y\' = 3x^2 + 4x - 5'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Differentiate again to get $y\'\'(x) = 6x + 4$, and evaluate $y\'\'(1)$.',
          answer: 10,
          hint: '$y\'\'(1) = 6(1) + 4$.',
          explain: '$y\'\'(1) = 10$.',
          trap: 'Evaluating $y\'(1)$ instead of $y\'\'(1)$.',
          workLine: 'y\'\'(x) = 6x + 4,\\; y\'\'(1) = 10'
        }
      ]
    },
    {
      id: 'ep-posvel-given-st',
      topic: 'posvel',
      section: '3.8',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'Velocity from Given s(t)',
      prompt: 'A ball thrown downward has height $s(t) = 120 - 8t - 16t^2$ (feet, $t$ in seconds). Find $v(2)$ and $a(2)$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'How do you find the velocity function $v(t)$?',
          choices: [
            'Differentiate the given $s(t)$: $v(t) = -8 - 32t$',
            'Use $v(t) = -9.8t$',
            'Divide $s(t)$ by $t$',
            'Set $s(t) = 0$'
          ],
          answer: 0,
          hint: 'Always differentiate the GIVEN position formula $s(t)$ — never invent $g = 9.8$!',
          explain: '$v(t) = s\'(t) = -8 - 32t$ (in feet/sec, $g$ is already baked into $-16t^2$).',
          trap: 'Plugging in $g = 9.8\\text{ m/s}^2$ instead of differentiating the given $s(t)$!',
          workLine: 'v(t) = s\'(t) = -8 - 32t'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Evaluate $v(2)$ (in ft/s, include sign).',
          answer: -72,
          hint: '$v(2) = -8 - 32(2)$.',
          explain: '$v(2) = -8 - 64 = -72\\text{ ft/s}$.',
          trap: 'Dropping the minus sign or forgetting the initial velocity $-8$.',
          workLine: 'v(2) = -8 - 64 = -72\\text{ ft/s}'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Find the acceleration $a(2) = v\'(2)$ (in $\\text{ft/s}^2$).',
          answer: -32,
          hint: 'Differentiate $v(t) = -8 - 32t$.',
          explain: '$a(t) = -32\\text{ ft/s}^2$ (constant).',
          trap: 'Answering $-9.8$ when the problem is in feet!',
          workLine: 'a(t) = v\'(t) = -32\\text{ ft/s}^2'
        }
      ]
    },
    {
      id: 'ep-implicit-xy-trap',
      topic: 'implicit',
      section: '3.5',
      level: 3,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'Implicit Diff: The xy Product Trap',
      prompt: 'Find $\\frac{dy}{dx}$ at $(1, 2)$ for $x^2 + xy + y^2 = 7$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'What is $\\frac{d}{dx}(xy)$?',
          choices: [
            '$y + x\\frac{dy}{dx}$',
            '$\\frac{dy}{dx}$',
            '$x\\frac{dy}{dx}$',
            '$y\\frac{dy}{dx}$'
          ],
          answer: 0,
          hint: '$x$ and $y$ are multiplied, so use the Product Rule: $(x)\'y + x(y)\'$.',
          explain: '$\\frac{d}{dx}(xy) = 1\\cdot y + x\\frac{dy}{dx}$.',
          trap: 'Dropping the Product Rule on $xy$ and losing the $+y$ term!',
          workLine: '\\frac{d}{dx}(xy) = y + x\\frac{dy}{dx}'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'From $2x + y + x\\frac{dy}{dx} + 2y\\frac{dy}{dx} = 0$, solve for $\\frac{dy}{dx}$.',
          choices: [
            '$-\\frac{2x + y}{x + 2y}$',
            '$\\frac{2x + y}{x + 2y}$',
            '$-\\frac{2x}{x + 2y}$',
            '$-\\frac{x + 2y}{2x + y}$'
          ],
          answer: 0,
          hint: 'Group $\\frac{dy}{dx}(x + 2y) = -(2x + y)$ and divide.',
          explain: '$\\frac{dy}{dx} = -\\frac{2x + y}{x + 2y}$.',
          trap: 'Forgetting the minus sign when moving $2x + y$ to the right side.',
          workLine: '\\frac{dy}{dx} = -\\frac{2x + y}{x + 2y}'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Evaluate $\\frac{dy}{dx}$ at $(1, 2)$ (exact fraction).',
          answer: '-4/5',
          hint: '$-\\frac{2(1) + 2}{1 + 2(2)}$.',
          explain: '$\\frac{dy}{dx}\\big|_{(1,2)} = -\\frac{4}{5}$.',
          trap: 'Swapping $x = 1$ and $y = 2$.',
          workLine: '\\frac{dy}{dx}\\Big|_{(1,2)} = -\\frac{4}{5}'
        }
      ]
    },
    {
      id: 'ep-trig-tan-2sinx',
      topic: 'trig',
      section: '3.3',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'Trig Tangent Line at π/6',
      prompt: 'Find the tangent line to $f(x) = 2\\sin x$ at $x = \\frac{\\pi}{6}$.',
      steps: [
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Find the $y$-coordinate $f(\\pi/6) = 2\\sin(\\pi/6)$.',
          answer: 1,
          hint: '$\\sin(\\pi/6) = 1/2$.',
          explain: '$f(\\pi/6) = 2(1/2) = 1$, so the point is $(\\pi/6, 1)$.',
          trap: 'Confusing $\\sin(\\pi/6) = 1/2$ with $\\cos(\\pi/6) = \\sqrt{3}/2$.',
          workLine: 'f(\\pi/6) = 2(1/2) = 1'
        },
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Find $f\'(x)$.',
          choices: [
            '$2\\cos x$',
            '$-2\\cos x$',
            '$2\\sin x$',
            '$\\cos(2x)$'
          ],
          answer: 0,
          hint: '$(\\sin x)\' = \\cos x$.',
          explain: '$f\'(x) = 2\\cos x$.',
          trap: 'Adding a minus sign (that belongs to $(\\cos x)\' = -\\sin x$).',
          workLine: 'f\'(x) = 2\\cos x'
        },
        {
          kind: 'dec',
          pace: 'compute',
          prompt: 'Evaluate the slope $m = f\'(\\pi/6) = 2\\cos(\\pi/6)$ (decimal or `sqrt(3)`).',
          answer: Math.sqrt(3),
          tol: 0.02,
          hint: '$\\cos(\\pi/6) = \\sqrt{3}/2$, so $2\\cos(\\pi/6) = \\sqrt{3} \\approx 1.73$.',
          explain: 'Slope $m = \\sqrt{3} \\approx 1.732$.',
          trap: 'Stopping at $2\\cos x$ without evaluating the numeric slope at $x = \\pi/6$!',
          workLine: 'm = 2\\cos(\\pi/6) = \\sqrt{3}'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Write the tangent line equation.',
          choices: [
            '$y = \\sqrt{3}(x - \\frac{\\pi}{6}) + 1$',
            '$y = 2\\cos(x)(x - \\frac{\\pi}{6}) + 1$',
            '$y = (x - \\frac{\\pi}{6}) + \\sqrt{3}$',
            '$y = \\frac{1}{2}(x - \\frac{\\pi}{6}) + 1$'
          ],
          answer: 0,
          hint: 'Point-slope: $y = m(x - x_0) + y_0$.',
          explain: '$y = \\sqrt{3}(x - \\pi/6) + 1$.',
          trap: 'Writing $2\\cos(x)$ as the slope instead of the constant $\\sqrt{3}$.',
          workLine: 'y = \\sqrt{3}(x - \\pi/6) + 1'
        }
      ]
    },
    {
      id: 'ep-power-parent-curves',
      topic: 'power',
      section: '2.6',
      level: 1,
      source: 'exam-pattern',
      weaknessRank: 3,
      title: 'Parent Function Landmarks: e^x & ln x',
      prompt: 'Identify key landmarks of the parent curves $y = e^x$ and $y = \\ln x$.',
      steps: [
        {
          kind: 'plot',
          pace: 'compute',
          prompt: 'Tap the $y$-intercept $(0, 1)$ and the point $(1, 3)$ (nearest grid to $(1, e)$) on $y = e^x$.',
          answer: 'plot',
          plot: {
            mode: 'points',
            xMin: -3,
            xMax: 3,
            yMin: -1,
            yMax: 5,
            curves: [{ pts: sampleCurve(function (x) { return Math.exp(x); }, -3, 1.6, 40), color: '#38bdf8' }],
            targets: [
              { x: 0, y: 1, tol: 0.65, label: '(0, 1)' },
              { x: 1, y: 2.72, tol: 0.65, label: '(1, e)' }
            ]
          },
          hint: '$e^0 = 1$ and $e^1 \\approx 2.72$.',
          explain: '$y = e^x$ passes through $(0, 1)$ and $(1, e) \\approx (1, 2.72)$.',
          trap: 'Plotting $e^0 = 0$ instead of $1$.',
          workLine: 'e^0 = 1,\\; e^1 \\approx 2.72'
        },
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'What is the horizontal asymptote of $y = e^x$?',
          choices: [
            '$y = 0$ as $x \\to -\\infty$',
            '$x = 0$ as $y \\to -\\infty$',
            '$y = 1$ as $x \\to -\\infty$',
            'No asymptote'
          ],
          answer: 0,
          hint: 'As $x \\to -\\infty$, $e^x$ gets positive and tiny, approaching $0$.',
          explain: '$y = 0$ is the horizontal asymptote of $e^x$ as $x \\to -\\infty$.',
          trap: 'Confusing $e^x$ (HA $y=0$) with $\\ln x$ (VA $x=0$).',
          workLine: '\\lim_{x\\to -\\infty} e^x = 0'
        },
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'What are the domain and $x$-intercept of $y = \\ln x$?',
          choices: [
            'Domain $(0, \\infty)$, $x$-intercept $(1, 0)$',
            'Domain $(-\\infty, \\infty)$, $y$-intercept $(0, 1)$',
            'Domain $[0, \\infty)$, $x$-intercept $(0, 0)$',
            'Domain $(0, \\infty)$, $x$-intercept $(e, 0)$'
          ],
          answer: 0,
          hint: '$\\ln x$ is the reflection of $e^x$ across $y = x$.',
          explain: 'Domain is $x > 0$ (vertical asymptote $x = 0$) and $\\ln 1 = 0$.',
          trap: 'Thinking $\\ln 0$ is defined or $\\ln 1 = 1$.',
          workLine: '\\ln x: x > 0,\\; \\ln(1) = 0'
        }
      ]
    },
    {
      id: 'ep-antider-ivp',
      topic: 'antider',
      section: '4.8',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'Antiderivative Initial Value Problem',
      prompt: 'Find $f(2)$ given $f\'(x) = 6x^2 - 4x + 3$ and $f(1) = 5$.',
      steps: [
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Find the general antiderivative $f(x)$.',
          choices: [
            '$2x^3 - 2x^2 + 3x + C$',
            '$12x - 4 + C$',
            '$2x^3 - 2x^2 + 3x$',
            '$6x^3 - 4x^2 + 3x + C$'
          ],
          answer: 0,
          hint: 'Add 1 to each exponent, divide by the new exponent, and include $+C$.',
          explain: '$\\int (6x^2 - 4x + 3)\\,dx = 2x^3 - 2x^2 + 3x + C$.',
          trap: 'Differentiating instead of antidifferentiating, or forgetting $+ C$!',
          workLine: 'f(x) = 2x^3 - 2x^2 + 3x + C'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Use $f(1) = 5$ to solve for $C$.',
          answer: 2,
          hint: '$2(1) - 2(1) + 3(1) + C = 5 \\implies 3 + C = 5$.',
          explain: '$C = 5 - 3 = 2$.',
          trap: 'Assuming $C = f(1) = 5$ (only true at $x = 0$!).',
          workLine: '3 + C = 5 \\implies C = 2'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Evaluate $f(2)$.',
          answer: 16,
          hint: '$2(8) - 2(4) + 3(2) + 2$.',
          explain: '$f(2) = 16 - 8 + 6 + 2 = 16$.',
          trap: 'Forgetting to add $C = 2$ when evaluating $f(2)$.',
          workLine: 'f(2) = 16 - 8 + 6 + 2 = 16'
        }
      ]
    },
    {
      id: 'ep-defint-ftc',
      topic: 'defint',
      section: '5.3',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'Definite Integral via FTC Part 2',
      prompt: 'Evaluate $\\int_1^3 (3x^2 - 2x + 1)\\,dx$.',
      steps: [
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Find an antiderivative $F(x)$ of $3x^2 - 2x + 1$.',
          choices: [
            '$x^3 - x^2 + x$',
            '$6x - 2$',
            '$x^3 - 2x^2 + x$',
            '$3x^3 - x^2 + x$'
          ],
          answer: 0,
          hint: 'Check by differentiating: $(x^3 - x^2 + x)\' = 3x^2 - 2x + 1$.',
          explain: '$F(x) = x^3 - x^2 + x$.',
          trap: 'Forgetting that the antiderivative of $1$ is $x$ (not $0$).',
          workLine: 'F(x) = x^3 - x^2 + x'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Compute $F(3)$.',
          answer: 21,
          hint: '$3^3 - 3^2 + 3 = 27 - 9 + 3$.',
          explain: '$F(3) = 21$.',
          trap: 'Arithmetic slip on $27 - 9 + 3$.',
          workLine: 'F(3) = 27 - 9 + 3 = 21'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Compute $F(3) - F(1)$.',
          answer: 20,
          hint: '$F(1) = 1 - 1 + 1 = 1$, so $F(3) - F(1) = 21 - 1$.',
          explain: '$\\int_1^3 (3x^2 - 2x + 1)\\,dx = 21 - 1 = 20$.',
          trap: 'Forgetting to subtract $F(1)$ when the lower bound is not $0$!',
          workLine: 'F(3) - F(1) = 21 - 1 = 20'
        }
      ]
    },
    {
      id: 'ep-liminf-exp-onesided',
      topic: 'liminf',
      section: '2.5',
      level: 3,
      source: 'exam-pattern',
      weaknessRank: 3,
      title: 'One-Sided Limits of e^(1/x)',
      prompt: 'Compare the one-sided limits of $f(x) = e^{1/x}$ as $x \\to 0^+$ and $x \\to 0^-$.',
      steps: [
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Find $\\lim_{x \\to 0^+} e^{1/x}$.',
          choices: [
            '$+\\infty$',
            '$0$',
            '$1$',
            '$e$'
          ],
          answer: 0,
          hint: 'For tiny positive $x$, $1/x$ is huge and positive, so $e^{\\text{huge}+} \\to +\\infty$.',
          explain: 'As $x \\to 0^+$, $1/x \\to +\\infty$, so $e^{1/x} \\to +\\infty$.',
          trap: 'Confusing $x \\to 0^+$ with $x \\to 0^-$.',
          workLine: 'x\\to 0^+ \\implies 1/x \\to +\\infty \\implies e^{1/x}\\to +\\infty'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Find $\\lim_{x \\to 0^-} e^{1/x}$.',
          answer: 0,
          hint: 'For tiny negative $x$, $1/x \\to -\\infty$, and $e^{-\\infty} \\to 0$.',
          explain: 'As $x \\to 0^-$, $1/x \\to -\\infty$, so $e^{1/x} \\to 0$.',
          trap: 'Assuming both one-sided limits blow up to $\\infty$!',
          workLine: 'x\\to 0^- \\implies 1/x \\to -\\infty \\implies e^{1/x}\\to 0'
        }
      ]
    },
    {
      id: 'ep-riemann-table-mid',
      topic: 'riemann',
      section: '5.1',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 3,
      title: 'Riemann Sum Table: Right Endpoints',
      prompt: 'Approximate $\\int_0^4 x^2\\,dx$ using $R_4$ (right endpoints, $n = 4$).',
      steps: [
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Compute the subinterval width $\\Delta x = \\frac{b - a}{n}$.',
          answer: 1,
          hint: '$(4 - 0)/4$.',
          explain: '$\\Delta x = 1$, with right endpoints $x_i = 1, 2, 3, 4$.',
          trap: 'Using left endpoints $0, 1, 2, 3$ when $R_4$ asks for right endpoints.',
          workLine: '\\Delta x = \\frac{4-0}{4} = 1'
        },
        {
          kind: 'table',
          pace: 'compute',
          prompt: 'Fill in $f(x_i) = x_i^2$ for each right endpoint $x_i$.',
          answer: 'table',
          table: {
            headers: ['$x_i$', '$f(x_i) = x_i^2$'],
            rows: [
              { label: '$x_1 = 1$', cells: [{ kind: 'num', answer: 1 }] },
              { label: '$x_2 = 2$', cells: [{ kind: 'num', answer: 4 }] },
              { label: '$x_3 = 3$', cells: [{ kind: 'num', answer: 9 }] },
              { label: '$x_4 = 4$', cells: [{ kind: 'num', answer: 16 }] }
            ]
          },
          hint: 'Square each $x_i$: $1^2, 2^2, 3^2, 4^2$.',
          explain: 'Values are $1, 4, 9, 16$.',
          trap: 'Multiplying by $2$ instead of squaring.',
          workLine: 'f(1)=1,\\; f(2)=4,\\; f(3)=9,\\; f(4)=16'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Compute $R_4 = \\Delta x \\sum f(x_i)$.',
          answer: 30,
          hint: '$1 \\cdot (1 + 4 + 9 + 16)$.',
          explain: '$R_4 = 1(30) = 30$.',
          trap: 'Forgetting to multiply the sum by $\\Delta x$ (here $\\Delta x = 1$, always check!).',
          workLine: 'R_4 = 1(1 + 4 + 9 + 16) = 30'
        }
      ]
    },
    {
      id: 'ep-chain-x5-tan',
      topic: 'chain',
      section: '3.4',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 1,
      title: 'Product + Trig: x^5 tan x',
      prompt: 'Differentiate $f(x) = x^5 \\tan x$ and evaluate $f\'(0)$.',
      steps: [
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Apply the Product Rule to $x^5 \\tan x$.',
          choices: [
            '$5x^4 \\tan x + x^5 \\sec^2 x$',
            '$5x^4 \\sec^2 x$',
            '$5x^4 \\tan x + x^5 \\sec x \\tan x$',
            '$x^5 \\sec^2 x$'
          ],
          answer: 0,
          hint: '$(x^5)\' = 5x^4$ and $(\\tan x)\' = \\sec^2 x$.',
          explain: '$f\'(x) = 5x^4\\tan x + x^5\\sec^2 x$.',
          trap: 'Multiplying derivatives ($5x^4\\sec^2 x$) instead of using Product Rule.',
          workLine: 'f\'(x) = 5x^4\\tan x + x^5\\sec^2 x'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Evaluate $f\'(0)$.',
          answer: 0,
          hint: 'Every term has a power of $x$ at $x = 0$.',
          explain: '$f\'(0) = 0 + 0 = 0$.',
          trap: 'Forgetting $0^4 = 0$ and $0^5 = 0$.',
          workLine: 'f\'(0) = 0'
        }
      ]
    },
    {
      id: 'ep-liminf-rational-ha',
      topic: 'liminf',
      section: '2.5',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 3,
      title: 'Horizontal Asymptote by Leading Terms',
      prompt: 'Find $\\lim_{x \\to \\infty} \\frac{6x^2 - 5x + 1}{2x^2 + 3x - 7}$.',
      steps: [
        {
          kind: 'mc',
          pace: 'recall',
          prompt: 'Compare the degrees of numerator and denominator.',
          choices: [
            'Same degree (2): divide leading coefficients $6/2$',
            'Top degree smaller: limit is $0$',
            'Top degree larger: limit is $\\infty$',
            'Plug in $x = 0$ to get $-1/7$'
          ],
          answer: 0,
          hint: 'Divide top and bottom by $x^2$.',
          explain: 'Both are degree $2$, so the limit is the ratio of leading coefficients.',
          trap: 'Dividing the constant terms $1/(-7)$ instead of the leading coefficients!',
          workLine: '\\frac{6 - 5/x + 1/x^2}{2 + 3/x - 7/x^2}'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Compute the limit.',
          answer: 3,
          hint: '$6 / 2$.',
          explain: '$\\lim_{x\\to\\infty} = 6/2 = 3$, so $y = 3$ is a horizontal asymptote.',
          trap: 'Forgetting to simplify $6/2$.',
          workLine: '= \\frac{6}{2} = 3'
        }
      ]
    },
    {
      id: 'ep-defint-ftc1-chain',
      topic: 'defint',
      section: '5.3',
      level: 3,
      source: 'exam-pattern',
      weaknessRank: 2,
      title: 'FTC Part 1 with Chain Rule',
      prompt: 'If $g(x) = \\int_2^{x^2} \\sqrt{t^3 + 1}\\,dt$, find $g\'(x)$ and $g\'(1)$.',
      steps: [
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Use FTC Part 1 + Chain Rule to find $g\'(x)$.',
          choices: [
            '$2x\\sqrt{x^6 + 1}$',
            '$\\sqrt{x^6 + 1}$',
            '$\\sqrt{x^3 + 1}$',
            '$2x\\sqrt{x^3 + 1}$'
          ],
          answer: 0,
          hint: 'Substitute $t = x^2$ into $\\sqrt{t^3 + 1}$, then multiply by $(x^2)\' = 2x$.',
          explain: '$g\'(x) = \\sqrt{(x^2)^3 + 1} \\cdot 2x = 2x\\sqrt{x^6 + 1}$.',
          trap: 'Forgetting the chain factor $(x^2)\' = 2x$ or writing $(x^2)^3 = x^5$ instead of $x^6$!',
          workLine: 'g\'(x) = \\sqrt{(x^2)^3 + 1}\\cdot 2x'
        },
        {
          kind: 'dec',
          pace: 'compute',
          prompt: 'Evaluate $g\'(1)$ (decimal to 2 places or `2*sqrt(2)`).',
          answer: 2 * Math.sqrt(2),
          tol: 0.03,
          hint: '$2(1)\\sqrt{1 + 1} = 2\\sqrt{2} \\approx 2.83$.',
          explain: '$g\'(1) = 2\\sqrt{2} \\approx 2.828$.',
          trap: 'Evaluating at the lower bound $t = 2$ (the constant lower bound disappears on differentiation).',
          workLine: 'g\'(1) = 2\\sqrt{2} \\approx 2.83'
        }
      ]
    },
    {
      id: 'ep-power-def-slope',
      topic: 'power',
      section: '2.7',
      level: 2,
      source: 'exam-pattern',
      weaknessRank: 3,
      title: 'Derivative by Limit Definition',
      prompt: 'Use $f\'(a) = \\lim_{h \\to 0} \\frac{f(a+h) - f(a)}{h}$ for $f(x) = x^2 + 3x$ at $a = 2$.',
      steps: [
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'First compute $f(2)$.',
          answer: 10,
          hint: '$2^2 + 3(2) = 4 + 6$.',
          explain: '$f(2) = 10$.',
          trap: 'Arithmetic slip before setting up the difference quotient.',
          workLine: 'f(2) = 4 + 6 = 10'
        },
        {
          kind: 'mc',
          pace: 'compute',
          prompt: 'Expand $f(2+h) - f(2) = (2+h)^2 + 3(2+h) - 10$.',
          choices: [
            '$7h + h^2$',
            '$4h + h^2$',
            '$3h + h^2$',
            '$7h + h^2 + 10$'
          ],
          answer: 0,
          hint: '$(4 + 4h + h^2) + (6 + 3h) - 10$.',
          explain: 'The constants $4 + 6 - 10 = 0$ cancel, leaving $7h + h^2$.',
          trap: 'Expanding $(2+h)^2$ as $4 + h^2$ (dropping the middle $4h$ term!).',
          workLine: 'f(2+h)-f(2) = 7h + h^2'
        },
        {
          kind: 'num',
          pace: 'compute',
          prompt: 'Divide by $h$ and let $h \\to 0$. What is $f\'(2)$?',
          answer: 7,
          hint: '$\\lim_{h\\to 0} (7 + h)$.',
          explain: '$f\'(2) = 7$ (matches power rule $2(2) + 3 = 7$).',
          trap: 'Forgetting to cancel $h$ from EVERY term in the numerator.',
          workLine: '\\lim_{h\\to 0}(7 + h) = 7'
        }
      ]
    }
  ];

  function clone(p) {
    return JSON.parse(JSON.stringify(p));
  }

  var api = {
    all: function () {
      return PATTERNS.map(clone);
    },
    byTopic: function (topic) {
      return PATTERNS.filter(function (p) { return p.topic === topic; }).map(clone);
    },
    byWeakness: function () {
      return PATTERNS.slice().sort(function (a, b) {
        return (a.weaknessRank || 99) - (b.weaknessRank || 99);
      }).map(clone);
    },
    get: function (id) {
      for (var i = 0; i < PATTERNS.length; i++) {
        if (PATTERNS[i].id === id) return clone(PATTERNS[i]);
      }
      return null;
    },
    count: function () {
      return PATTERNS.length;
    }
  };

  if (typeof root !== 'undefined') root.M138ExamPatterns = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
