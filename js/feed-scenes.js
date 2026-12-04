/* MATH 138 Feed — Animated Per-World + Per-Chapter SVG Motion Scenes.
   Clean animated calculus visuals tied to each clip's chapter:
   nested chain rings, sliding ladder triangle, cone tank, sign-flip number line,
   parabola peak climb, 0/0 prism shatter, closing squeeze walls, Riemann bar stack,
   slope-field +C snap, tangent slope beam, and position-velocity drop.
   All payoff bursts <= 800ms; respects .lite and prefers-reduced-motion.
   Classic IIFE attaching window.M138FeedScenes (+ CommonJS export). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.M138FeedScenes = factory(root);
})(typeof self !== 'undefined' ? self : this, function (root) {
  'use strict';

  var VW = 390, VH = 300, GROUND = 248;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function el(tag, attrs, inner) {
    var s = '<' + tag;
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        s += ' ' + k + '="' + esc(attrs[k]) + '"';
      });
    }
    return inner === undefined ? s + '/>' : s + '>' + inner + '</' + tag + '>';
  }

  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return ((s >>> 0) % 10000) / 10000;
    };
  }

  function r1(v) { return Math.round(v * 10) / 10; }
  function S_(tx, ty, rot, sx, sy, op) {
    return [
      r1(tx || 0),
      r1(ty || 0),
      r1(rot || 0),
      r1((sx === undefined ? 1 : sx) * 100) / 100,
      r1((sy === undefined ? (sx === undefined ? 1 : sx) : sy) * 100) / 100,
      op === undefined ? 1 : op
    ];
  }
  function tf(s) {
    return 'translate(' + s[0] + 'px,' + s[1] + 'px) rotate(' + s[2] + 'deg) scale(' + s[3] + ',' + s[4] + ')';
  }
  function mk(cls, ks, inner, extra) {
    var at = { class: 'mk ' + cls, 'data-ks': JSON.stringify(ks), style: 'transform:' + tf(ks[0]) + ';opacity:' + ks[0][5] };
    Object.keys(extra || {}).forEach(function (k) { at[k] = extra[k]; });
    return el('g', at, inner);
  }
  function range(n, fn) {
    var out = [];
    for (var i = 0; i <= n; i++) out.push(fn(i));
    return out;
  }

  // ---------------- Character silhouettes ----------------
  function eyes(x, y, gap, col) {
    return el('circle', { cx: x - gap, cy: y, r: 2.5, fill: col || '#111' }) +
      el('circle', { cx: x + gap, cy: y, r: 2.5, fill: col || '#111' });
  }
  var SHAPES = {
    runner: function (c) {
      return el('path', { d: 'M-12 0 L-6 -30 L6 -30 L12 0', fill: c }) +
        el('rect', { x: -10, y: -52, width: 20, height: 24, rx: 6, fill: c }) +
        el('circle', { cx: 0, cy: -62, r: 11, fill: '#ffe0c7' }) + eyes(0, -63, 4) +
        el('path', { d: 'M-10 -50 q-18 4 -26 14', stroke: '#39f3ff', 'stroke-width': 4, fill: 'none' });
    },
    bot: function (c) {
      return el('rect', { x: -16, y: -40, width: 32, height: 28, rx: 6, fill: c }) +
        el('line', { x1: 0, y1: -40, x2: 0, y2: -50, stroke: c, 'stroke-width': 3 }) +
        el('circle', { cx: 0, cy: -52, r: 3, fill: '#fff' }) + eyes(0, -27, 6, '#12002b');
    },
    brute: function (c) {
      return el('rect', { x: -24, y: -56, width: 48, height: 48, rx: 10, fill: c }) +
        el('rect', { x: -10, y: -74, width: 20, height: 20, rx: 5, fill: c }) + eyes(0, -66, 4) +
        el('rect', { x: -18, y: -8, width: 13, height: 8, fill: c }) +
        el('rect', { x: 5, y: -8, width: 13, height: 8, fill: c });
    },
    ninja: function (c) {
      return el('path', { d: 'M-16 0 L0 -44 L16 0Z', fill: '#111' }) +
        el('circle', { cx: 0, cy: -52, r: 11, fill: '#111' }) +
        el('rect', { x: -11, y: -56, width: 22, height: 5, fill: c }) +
        el('path', { d: 'M11 -54 q12 2 18 10', stroke: c, 'stroke-width': 3, fill: 'none' }) + eyes(0, -50, 4, '#fff');
    },
    sage: function (c) {
      return el('path', { d: 'M-18 0 L-8 -40 L8 -40 L18 0Z', fill: c }) +
        el('circle', { cx: 0, cy: -48, r: 10, fill: '#f1d9b5' }) + eyes(0, -49, 3.5) +
        el('path', { d: 'M-6 -42 q6 14 12 0', fill: '#eee' });
    },
    beast: function (c) {
      return el('ellipse', { cx: 0, cy: -22, rx: 26, ry: 15, fill: c }) +
        el('circle', { cx: -24, cy: -38, r: 12, fill: c }) +
        el('path', { d: 'M-32 -48 l4 -12 l6 11 M-22 -49 l6 -11 l3 12', fill: c }) + eyes(-25, -40, 4, '#fff');
    },
    diver: function (c) {
      return el('rect', { x: -14, y: -40, width: 28, height: 38, rx: 8, fill: c }) +
        el('circle', { cx: 0, cy: -52, r: 14, fill: '#cfefff', stroke: '#8899aa', 'stroke-width': 3 }) + eyes(0, -52, 4);
    },
    octo: function (c) {
      return el('path', { d: 'M-18 -14 Q-18 -46 0 -46 Q18 -46 18 -14Z', fill: c }) +
        el('path', { d: 'M-12 -14 q-4 8 0 14 M0 -14 q0 8 4 14 M12 -14 q4 8 8 14', stroke: c, 'stroke-width': 4.5, fill: 'none', 'stroke-linecap': 'round' }) +
        eyes(0, -28, 6, '#02142b');
    },
    serpent: function (c) {
      return el('path', { d: 'M28 -4 C10 -4 10 -26 -6 -26 S-20 -48 -2 -52', stroke: c, 'stroke-width': 11, fill: 'none', 'stroke-linecap': 'round' }) +
        el('ellipse', { cx: 2, cy: -56, rx: 12, ry: 9, fill: c }) + eyes(2, -58, 5, '#ffeb3b');
    },
    knight: function (c) {
      return el('rect', { x: -14, y: -36, width: 28, height: 34, fill: '#b9b9c9' }) +
        el('rect', { x: -12, y: -60, width: 24, height: 24, fill: '#b9b9c9' }) +
        el('rect', { x: -8, y: -52, width: 16, height: 4, fill: '#222' }) +
        el('rect', { x: -2, y: -70, width: 4, height: 10, fill: c });
    },
    dragon: function (c) {
      return el('ellipse', { cx: 0, cy: -26, rx: 28, ry: 17, fill: c }) +
        el('polygon', { points: '-6,-40 -28,-70 10,-45', fill: '#3b8f2a' }) +
        el('circle', { cx: -28, cy: -45, r: 12, fill: c }) + eyes(-30, -47, 4, '#fff');
    },
    cowboy: function (c) {
      return el('rect', { x: -12, y: -40, width: 24, height: 38, rx: 5, fill: c }) +
        el('circle', { cx: 0, cy: -50, r: 10, fill: '#f1c79a' }) + eyes(0, -50, 3.5) +
        el('ellipse', { cx: 0, cy: -59, rx: 19, ry: 4, fill: '#6b3b1f' }) +
        el('rect', { x: -9, y: -71, width: 18, height: 12, rx: 3, fill: '#6b3b1f' });
    },
    blob: function (c) {
      return el('ellipse', { cx: 0, cy: -20, rx: 24, ry: 16, fill: c }) +
        el('ellipse', { cx: -22, cy: -35, rx: 10, ry: 11, fill: c }) + eyes(-23, -37, 3);
    },
    astronaut: function (c) {
      return el('rect', { x: -14, y: -40, width: 28, height: 38, rx: 9, fill: '#fff', stroke: c, 'stroke-width': 3 }) +
        el('circle', { cx: 0, cy: -54, r: 14, fill: '#fff', stroke: c, 'stroke-width': 3 }) +
        el('rect', { x: -9, y: -60, width: 18, height: 11, rx: 5, fill: c });
    },
    orb: function (c) {
      return el('circle', { cx: 0, cy: -40, r: 15, fill: c, opacity: 0.92 }) +
        el('ellipse', { cx: 0, cy: -40, rx: 24, ry: 6, fill: 'none', stroke: c, 'stroke-width': 2 }) +
        el('circle', { cx: 0, cy: -40, r: 4.5, fill: '#fff' });
    },
    rock: function (c) {
      return el('polygon', { points: '-28,-10 -22,-42 0,-56 24,-44 30,-14 10,0 -16,0', fill: c }) + eyes(-2, -38, 6, '#ff5050');
    },
    fruit: function (c) {
      return el('circle', { cx: 0, cy: -30, r: 22, fill: c }) +
        el('path', { d: 'M0 -52 q8 -11 16 -7 q-8 7 -16 7', fill: '#3faa3f' }) + eyes(0, -34, 6) +
        el('path', { d: 'M-6 -22 q6 6 12 0', stroke: '#111', 'stroke-width': 2, fill: 'none' });
    },
    spiky: function (c) {
      var p = [];
      for (var i = 0; i < 16; i++) {
        var ang = i * Math.PI / 8, rr = i % 2 ? 20 : 28;
        p.push((Math.cos(ang) * rr).toFixed(1) + ',' + (-30 + Math.sin(ang) * rr).toFixed(1));
      }
      return el('polygon', { points: p.join(' '), fill: c }) + eyes(0, -34, 6);
    }
  };

  function character(c, x, y, s, flip) {
    var body = (SHAPES[c.shape] || SHAPES.blob)(c.color);
    return el('g', { id: c.role, class: 'actor actor-' + c.role, transform: 'translate(' + x + ' ' + y + ') scale(' + (flip ? -s : s) + ' ' + s + ')' },
      el('g', { class: 'actor-in' }, el('g', { class: 'actor-body' }, body))) +
      el('text', { x: x, y: y + 16, 'text-anchor': 'middle', class: 'nametag' }, esc(c.name));
  }

  // ---------------- Chapter motion machines ----------------
  var META_OF = {
    chain: 'gears',
    logder: 'gears',
    trig: 'gears',
    prodquot: 'twin',
    maxmin: 'signs',
    shapes: 'signs',
    optim: 'climb',
    lhop: 'freeze',
    lim: 'squeeze',
    liminf: 'squeeze',
    riemann: 'rects',
    defint: 'rects',
    antider: 'slopes',
    implicit: 'beam',
    power: 'beam',
    posvel: 'drop',
    relrates: 'ladder'
  };

  var META_LABEL = {
    gears: 'Nested chain rings: outer turns inner',
    twin: 'Twin gears: u and v mesh in turn',
    ladder: 'Sliding ladder triangle: top drops faster',
    tank: 'Cone tank: constant flow, changing dh/dt',
    signs: 'Sign-flip number line: tokens flip above/below 0',
    climb: 'Parabola peak climb: land where A′ = 0',
    freeze: '0/0 prism shatter: cracks into f′/g′',
    squeeze: 'Closing squeeze walls: both sides lock onto L',
    rects: 'Riemann bar stack: rectangles refine to exact area',
    slopes: 'Slope-field snap: tangent ticks align into F(x) + C',
    beam: 'Tangent slope beam: laser locks onto exact dy/dx',
    drop: 'Motion arc: position s(t) with live v(t) arrow'
  };

  var PAL = {
    neon: { a: '#39f3ff', b: '#ff3df0', c: '#ffe14d', ink: '#ffffff', dark: '#1a0636' },
    ink: { a: '#c81e1e', b: '#222222', c: '#d49b1a', ink: '#141414', dark: '#f3ead8' },
    reef: { a: '#7cf7d4', b: '#ff6fa8', c: '#ffe66d', ink: '#e6fffb', dark: '#0b2a3d' },
    pixel: { a: '#ffd34d', b: '#e83b3b', c: '#3faa3f', ink: '#1d2b1d', dark: '#ffffff' },
    mesa: { a: '#fff2b0', b: '#5b2a6e', c: '#2f7a3a', ink: '#ffffff', dark: '#6b3b1f' },
    orbit: { a: '#2b6fff', b: '#ff5a5a', c: '#00b894', ink: '#0f1e3d', dark: '#ffffff' },
    fruit: { a: '#ffcf4a', b: '#9be15d', c: '#ff7a5c', ink: '#fff4d6', dark: '#3b1e12' }
  };

  function metaKind(clip) {
    if (clip.topic === 'relrates') {
      return /cone|tank|water|sphere|balloon|radius/i.test((clip.problem && clip.problem.prompt) || '') ? 'tank' : 'ladder';
    }
    return META_OF[clip.topic] || 'squeeze';
  }

  function gearPath(r, teeth, depth, inward) {
    var pts = [], N = teeth * 4;
    for (var i = 0; i < N; i++) {
      var t = (i / N) * Math.PI * 2;
      var up = (i % 4 === 1 || i % 4 === 2);
      var rr = inward ? (up ? r - depth : r) : (up ? r + depth : r);
      pts.push(r1(Math.cos(t) * rr) + ',' + r1(Math.sin(t) * rr));
    }
    return 'M' + pts.join(' L') + 'Z';
  }

  function critter(col, r, ink) {
    return el('circle', { r: r, fill: col, stroke: ink || '#111', 'stroke-width': 2.5 }) +
      el('circle', { cx: -r * 0.34, cy: -r * 0.14, r: r * 0.16, fill: '#111' }) +
      el('circle', { cx: r * 0.34, cy: -r * 0.14, r: r * 0.16, fill: '#111' }) +
      el('path', { d: 'M' + (-r * 0.28) + ' ' + (r * 0.28) + ' q ' + (r * 0.28) + ' ' + (r * 0.22) + ' ' + (r * 0.56) + ' 0', stroke: '#111', 'stroke-width': 2, fill: 'none' });
  }

  function label(x, y, t, col, size, cls) {
    return el('text', { x: x, y: y, 'text-anchor': 'middle', class: cls || 'mlabel', fill: col, 'font-size': size || 14 }, esc(t));
  }

  function burst(col, n, r) {
    var o = '';
    for (var i = 0; i < n; i++) {
      var t = i / n * Math.PI * 2;
      o += el('line', {
        x1: r1(Math.cos(t) * r * 0.45), y1: r1(Math.sin(t) * r * 0.45),
        x2: r1(Math.cos(t) * r), y2: r1(Math.sin(t) * r),
        stroke: col, 'stroke-width': 4, 'stroke-linecap': 'round'
      });
    }
    return el('g', { class: 'fx fx-burst' }, o);
  }

  var uid = 0;
  var META = {
    gears: function (clip, P, n) {
      var R = 56, r = 22, off = R - r - 8;
      var outerLbl = clip.topic === 'logder' ? 'ln(u)' : clip.topic === 'trig' ? 'sin(u)' : 'f(u)';
      var ring = el('path', { d: 'M' + (R + 11) + ' 0 A' + (R + 11) + ' ' + (R + 11) + ' 0 1 0 ' + (-R - 11) + ' 0 A' + (R + 11) + ' ' + (R + 11) + ' 0 1 0 ' + (R + 11) + ' 0 ' + gearPath(R, 14, 7, true), fill: P.a, 'fill-rule': 'evenodd', stroke: P.ink, 'stroke-width': 2.2 });
      var pin = el('path', { d: gearPath(r, 9, 5), fill: P.b, stroke: P.ink, 'stroke-width': 2.2 }) + el('circle', { r: 5, fill: P.c });
      var ringKs = range(n, function (k) { return S_(0, 0, -55 * k); });
      var pinKs = range(n, function (k) { return S_(0, 0, -55 * k * R / r); });
      var lock = el('g', { class: 'fx fx-lock' },
        el('path', { d: 'M-8 -4 v-7 a8 8 0 0 1 16 0 v7', stroke: P.ink, 'stroke-width': 3, fill: 'none' }) +
        el('rect', { x: -10, y: -4, width: 20, height: 15, rx: 3, fill: P.c, stroke: P.ink, 'stroke-width': 2 }));
      return mk('m-ring', ringKs, ring) +
        el('g', { transform: 'translate(' + off + ' 0)' },
          mk('m-pin', pinKs, pin) +
          mk('m-lock', range(n, function (k) { return k < n ? S_(0, 0, 0) : S_(28, -120, 48, 0.5, 0.5, 0); }), lock) +
          el('g', { 'data-on': n }, burst(P.c, 10, 44))) +
        label(-off - 8, -R - 16, outerLbl, P.ink, 14) +
        el('g', { 'data-on': n, class: 'm-show' }, label(0, R + 28, "outer′ · inner′", P.c, 15, 'mlabel big'));
    },
    twin: function (clip, P, n) {
      var r1_ = 34, r2_ = 28;
      var quot = /quotient|\/|\bover\b/i.test((clip.problem && clip.problem.prompt) || '');
      function g(rr, col, teeth) {
        return el('path', { d: gearPath(rr, teeth, 6), fill: col, stroke: P.ink, 'stroke-width': 2.2 }) + el('circle', { r: 6, fill: P.ink });
      }
      return el('g', { transform: 'translate(-34 0)' },
        mk('m-u', range(n, function (k) { return S_(0, 0, -68 * k); }), g(r1_, P.a, 10)) +
        label(0, r1_ + 22, 'u', P.ink, 15)) +
        el('g', { transform: 'translate(' + r1(-34 + r1_ + r2_ + 4) + ' 0)' },
          mk('m-v', range(n, function (k) { return S_(0, 0, 68 * k * r1_ / r2_ + 16); }), g(r2_, P.b, 8)) +
          label(0, r2_ + 26, 'v', P.ink, 15)) +
        el('g', { 'data-on': n, class: 'm-show' }, label(0, -52, quot ? "(u′v − uv′)/v²" : "u′v + uv′", P.c, 16, 'mlabel big')) +
        el('g', { 'data-on': n }, burst(P.c, 12, 66));
    },
    ladder: function (clip, P, n) {
      var L = 124, wall = -98, floor = 58, x0 = 32, x1 = 110;
      var ks = range(n, function (k) {
        var xb = x0 + (x1 - x0) * k / n;
        var yt = Math.sqrt(Math.max(100, L * L - xb * xb));
        return { xb: xb, yt: yt, phi: Math.asin(Math.min(0.95, xb / L)) * 180 / Math.PI };
      });
      var rungs = '';
      for (var i = 1; i < 6; i++) rungs += el('line', { x1: -8, y1: -i * 20, x2: 8, y2: -i * 20, stroke: P.a, 'stroke-width': 3.5 });
      var lad = el('line', { x1: -8, y1: 0, x2: -8, y2: -L, stroke: P.a, 'stroke-width': 4.5, 'stroke-linecap': 'round' }) +
        el('line', { x1: 8, y1: 0, x2: 8, y2: -L, stroke: P.a, 'stroke-width': 4.5, 'stroke-linecap': 'round' }) + rungs;
      return el('line', { x1: wall, y1: -84, x2: wall, y2: floor, stroke: P.ink, 'stroke-width': 5 }) +
        el('line', { x1: wall, y1: floor, x2: 132, y2: floor, stroke: P.ink, 'stroke-width': 5 }) +
        mk('m-ladder', ks.map(function (s) { return S_(wall + s.xb, floor, -s.phi); }), lad) +
        label(wall + 42, -82, 'dy/dt', P.b, 13) +
        label(42, floor + 20, 'dx/dt', P.c, 13) +
        el('g', { 'data-on': n }, el('g', { transform: 'translate(' + (wall + x1) + ' ' + floor + ')' }, burst(P.c, 8, 28)));
    },
    tank: function (clip, P, n) {
      var id = 'cone_' + (++uid), H = 132, top = -66;
      var hs = range(n, function (k) { return H * Math.max(0.12, Math.pow(k / n, 1 / 3)); });
      var cone = '-58,' + top + ' 58,' + top + ' 0,' + (top + H);
      var water = el('rect', { x: -66, y: 0, width: 132, height: H + 20, fill: P.a, opacity: 0.85 });
      return el('defs', {}, el('clipPath', { id: id }, el('polygon', { points: cone }))) +
        el('g', { 'clip-path': 'url(#' + id + ')' }, mk('m-water', hs.map(function (v) { return S_(0, top + H - v); }), water)) +
        el('polygon', { points: cone, fill: 'none', stroke: P.ink, 'stroke-width': 4, 'stroke-linejoin': 'round' }) +
        label(86, 6, 'dV/dt', P.b, 14) +
        el('g', { 'data-on': n }, burst(P.c, 10, 44));
    },
    signs: function (clip, P, n) {
      var signs = ['+', '−', '+'];
      var T = signs.length, o = '', pts = [];
      o += el('line', { x1: -146, y1: 0, x2: 146, y2: 0, stroke: P.ink, 'stroke-width': 3, 'stroke-dasharray': '9 6' }) + label(-160, 5, '0', P.ink, 13);
      signs.forEach(function (sg, i) {
        var x = -104 + 208 * (i + 0.5) / T;
        var at = Math.max(1, Math.min(n, Math.ceil((i + 1) * n / T)));
        var up = sg === '+';
        pts.push([x, up ? -46 : 46]);
        var ks = range(n, function (k) { return k < at ? S_(x, 0, 0, 1, 1) : S_(x, up ? -46 : 46, 0, 1.12, 1.12); });
        o += mk('m-tok', ks, critter(up ? P.c : P.b, 16, P.ink) + label(0, up ? -22 : 30, sg, P.ink, 18, 'mlabel big'));
      });
      var d = 'M-140 -16 Q-70 -56 0 0 T140 -18';
      return o + el('g', { 'data-on': n }, el('path', { class: 'fx fx-draw', d: d, stroke: P.a, 'stroke-width': 4.5, fill: 'none', pathLength: 100 }));
    },
    climb: function (clip, P, n) {
      var valley = /minimi|closest|least|smallest|cheapest/i.test((clip.problem && clip.problem.prompt) || '');
      function y(x) { var u = 1 - (x / 132) * (x / 132); return valley ? -38 + 102 * u : 56 - 116 * u; }
      var d = 'M-140 ' + r1(y(-140));
      for (var x = -130; x <= 140; x += 10) d += ' L' + x + ' ' + r1(y(x));
      var ks = range(n, function (k) { var xx = -118 + 118 * k / n; return S_(xx, y(xx), 0); });
      return el('path', { d: d, stroke: P.ink, 'stroke-width': 4.5, fill: 'none', 'stroke-linecap': 'round' }) +
        el('g', { 'data-on': n }, el('g', { transform: 'translate(0 ' + r1(y(0)) + ')' },
          el('line', { x1: -56, y1: 0, x2: 56, y2: 0, stroke: P.c, 'stroke-width': 3.5, 'stroke-dasharray': '7 5' }) +
          label(0, valley ? 24 : -36, "f′ = 0", P.c, 15, 'mlabel big'))) +
        mk('m-climber', ks, el('g', { transform: 'translate(0 -16)' }, critter(P.a, 15, P.ink)));
    },
    freeze: function (clip, P, n) {
      function blk(t1, t2, col) {
        return el('rect', { x: -40, y: -20, width: 80, height: 40, rx: 8, fill: col, stroke: P.ink, 'stroke-width': 2.5 }) +
          el('g', { 'data-off': 1 }, label(0, 8, t1, P.ink, 24, 'mlabel big')) +
          el('g', { 'data-on': 1, class: 'm-show' }, label(0, 8, t2, P.ink, 22, 'mlabel big'));
      }
      var shards = '';
      for (var i = 0; i < 6; i++) {
        var ang = i / 6 * Math.PI * 2, cx = Math.cos(ang) * 44, cy = Math.sin(ang) * 44;
        shards += mk('m-shard', range(n, function (k) { return k < n ? S_(cx, cy, 0, 1, 1, 0.75) : S_(cx * 3.2, cy * 3.2 - 20, 130 + i * 35, 0.4, 0.4, 0); }),
          el('polygon', { points: '-14,-10 16,-5 5,14 -10,9', fill: '#dff6ff', stroke: '#ffffff', 'stroke-width': 1.5 }));
      }
      return el('rect', { x: -66, y: -70, width: 132, height: 140, rx: 12, fill: '#bfeaff', opacity: 0.3, 'data-off': n }) +
        shards +
        mk('m-top', range(n, function (k) { return k < n ? S_(0, -34) : S_(-56, -42, -12, 0.9); }), blk('0', "f′", P.a)) +
        mk('m-bar', range(n, function (k) { return k < n ? S_(0, 0) : S_(0, 0, 0, 0.01, 1, 0); }), el('line', { x1: -50, y1: 0, x2: 50, y2: 0, stroke: P.ink, 'stroke-width': 4.5 })) +
        mk('m-bot', range(n, function (k) { return k < n ? S_(0, 34) : S_(-56, 32, 12, 0.9); }), blk('0', "g′", P.b)) +
        el('g', { 'data-on': n, class: 'm-show' }, label(62, 8, '→ L!', P.c, 26, 'mlabel big')) +
        el('g', { 'data-on': n }, burst(P.c, 10, 52));
    },
    squeeze: function (clip, P, n) {
      // Closing squeeze walls converging onto the limit point
      var leftKs = range(n, function (k) { return S_(-128 + 104 * (k / n), 0); });
      var rightKs = range(n, function (k) { return S_(128 - 104 * (k / n), 0); });
      return el('line', { x1: -152, y1: 42, x2: 152, y2: 42, stroke: P.ink, 'stroke-width': 4 }) +
        el('circle', { cx: 0, cy: 20, r: 15, fill: 'none', stroke: P.b, 'stroke-width': 4, 'stroke-dasharray': '5 4' }) +
        mk('m-wall-l', leftKs, el('rect', { x: -16, y: -46, width: 16, height: 88, rx: 4, fill: P.a, stroke: P.ink, 'stroke-width': 2 })) +
        mk('m-wall-r', rightKs, el('rect', { x: 0, y: -46, width: 16, height: 88, rx: 4, fill: P.a, stroke: P.ink, 'stroke-width': 2 })) +
        label(0, 68, clip.topic === 'liminf' ? 'x → ∞' : 'x → a', P.ink, 13) +
        el('g', { 'data-on': n }, burst(P.c, 10, 42)) +
        el('g', { 'data-on': n, class: 'm-show' }, label(0, -54, 'LOCKED: L', P.c, 20, 'mlabel big'));
    },
    rects: function (clip, P, n) {
      var base = 58, W = 240, x0 = -120;
      function hgt(x) { var u = (x - x0) / W; return 42 + 56 * Math.sin(Math.PI * u) + 20 * u; }
      var layers = Math.min(n, 3) + 1, counts = [2, 4, 8, 16], o = '';
      for (var j = 0; j < layers; j++) {
        var cnt = counts[j], w = W / cnt, bars = '';
        for (var i = 0; i < cnt; i++) {
          var xl = x0 + i * w, hh = hgt(xl);
          bars += el('rect', { x: r1(xl), y: r1(base - hh), width: r1(w - 1), height: r1(hh), fill: i % 2 ? P.a : P.c, stroke: P.ink, 'stroke-width': cnt > 8 ? 0.6 : 1.4 });
        }
        var at = { class: j === 0 ? 'lay on0' : 'lay' };
        if (j > 0) at['data-on'] = j;
        if (j < layers - 1) at['data-off'] = j + 1;
        o += el('g', at, bars);
      }
      var d = 'M' + x0 + ' ' + r1(base - hgt(x0));
      for (var x = x0; x <= x0 + W; x += 8) d += ' L' + r1(x) + ' ' + r1(base - hgt(x));
      return el('g', { 'data-on': n }, el('path', { d: d + ' L' + (x0 + W) + ' ' + base + ' L' + x0 + ' ' + base + 'Z', fill: P.b, opacity: 0.72 })) +
        o + el('line', { x1: x0 - 10, y1: base, x2: x0 + W + 10, y2: base, stroke: P.ink, 'stroke-width': 4 }) +
        el('path', { d: d, stroke: P.ink, 'stroke-width': 4, fill: 'none' }) +
        el('g', { 'data-on': n, class: 'm-show' }, label(0, -64, '∫ AREA', P.c, 20, 'mlabel big'));
    },
    slopes: function (clip, P, n) {
      var r = rng((clip.id || 'x').length * 977 + 3), o = '';
      function F(x) { return 28 * Math.sin(x / 46) - x * 0.22; }
      function dF(x) { return (F(x + 1) - F(x - 1)) / 2; }
      for (var i = 0; i < 9; i++) {
        var x = -120 + i * 30;
        var at = Math.max(1, Math.min(n, Math.ceil((i % 3 + 1) * n / 3)));
        var rand = (r() - 0.5) * 260, ang = Math.atan(dF(x)) * 180 / Math.PI;
        o += el('g', { transform: 'translate(' + x + ' ' + r1(F(x)) + ')' },
          mk('m-tick', range(n, function (k) { return k < at ? S_(0, 0, rand, 1.2) : S_(0, 0, ang, 1); }),
            el('line', { x1: -13, y1: 0, x2: 13, y2: 0, stroke: P.a, 'stroke-width': 5.5, 'stroke-linecap': 'round' })));
      }
      var d = 'M-140 ' + r1(F(-140));
      for (var xx = -130; xx <= 140; xx += 10) d += ' L' + xx + ' ' + r1(F(xx));
      return o + el('g', { 'data-on': n }, el('path', { class: 'fx fx-draw', d: d, stroke: P.c, 'stroke-width': 4.5, fill: 'none', pathLength: 100 })) +
        el('g', { 'data-on': n, class: 'm-show' }, label(98, -54, '+ C', P.c, 24, 'mlabel big'));
    },
    beam: function (clip, P, n) {
      var R = 56, ax = -45 * Math.PI / 180, px = r1(Math.cos(ax) * R), py = r1(Math.sin(ax) * R), tan = 45;
      var ks = range(n, function (k) {
        return k === n ? S_(0, 0, tan, 1) : S_(0, 0, tan + 70 * Math.pow(0.5, k) * (k % 2 ? -1 : 1), 0.85);
      });
      return el('circle', { r: R, fill: 'none', stroke: P.ink, 'stroke-width': 3.5 }) +
        el('g', { transform: 'translate(' + px + ' ' + py + ')' },
          mk('m-beam', ks, el('line', { x1: -155, y1: 0, x2: 155, y2: 0, stroke: P.b, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.92 })) +
          el('circle', { r: 8, fill: P.c, stroke: P.ink, 'stroke-width': 2 })) +
        el('g', { 'data-on': n }, burst(P.c, 8, 38)) +
        el('g', { 'data-on': n, class: 'm-show' }, label(0, 86, 'TANGENT LOCKED', P.c, 15, 'mlabel big'));
    },
    drop: function (clip, P, n) {
      var ks = range(n, function (k) { var t = k / n; return S_(-100 + 190 * t, -76 - 90 * t + 220 * t * t); });
      var vs = range(n, function (k) {
        var t = k / n, vx = 190, vy = -90 + 440 * t;
        return S_(ks[k][0], ks[k][1], Math.atan2(vy, vx) * 180 / Math.PI, 0.75, 1);
      });
      var d = 'M' + ks[0][0] + ' ' + ks[0][1];
      for (var i = 1; i <= 18; i++) {
        var t = i / 18;
        d += ' L' + r1(-100 + 190 * t) + ' ' + r1(-76 - 90 * t + 220 * t * t);
      }
      return el('line', { x1: -148, y1: 58, x2: 148, y2: 58, stroke: P.ink, 'stroke-width': 4.5 }) +
        el('path', { d: d, stroke: P.ink, 'stroke-width': 2, 'stroke-dasharray': '4 5', fill: 'none', opacity: 0.65 }) +
        mk('m-vel', vs, el('path', { d: 'M0 0 h36 m-9 -8 l9 8 l-9 8', stroke: P.b, 'stroke-width': 4.5, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) +
        mk('m-ball', ks, critter(P.a, 14, P.ink)) +
        label(-56, -86, 'v(t) = s′(t)', P.b, 13) +
        el('g', { 'data-on': n }, el('g', { transform: 'translate(' + ks[n][0] + ' ' + (ks[n][1] + 6) + ')' }, burst(P.c, 9, 32)));
    }
  };

  function metaSVG(clip) {
    var kind = metaKind(clip);
    var P = PAL[clip.world] || PAL.orbit;
    var n = Math.max(1, (clip.problem && clip.problem.steps && clip.problem.steps.length) || 1);
    return el('g', { id: 'prop', class: 'prop meta m-' + kind, 'data-kind': kind, 'data-n': n, 'data-phase': 'setup', transform: 'translate(195 136)' },
      el('g', { class: 'prop-body' }, META[kind](clip, P, n)));
  }

  var ASSET_3D_BASE = 'assets/feed-3d/';
  var VALID_WORLDS = { neon: 1, ink: 1, reef: 1, pixel: 1, mesa: 1, orbit: 1, fruit: 1 };
  var PROP_PAYOFF_TAG = {
    gears: 'outer′ · inner′',
    twin: 'u′v ± uv′',
    ladder: 'dx/dt · dy/dt',
    tank: 'dV/dt → dh/dt',
    signs: 'f′ sign flip!',
    climb: 'f′ = 0 peak!',
    freeze: '0/0 → f′/g′!',
    squeeze: 'LOCKED: L',
    rects: '∫ AREA',
    slopes: 'F(x) + C',
    beam: 'TANGENT LOCKED',
    drop: 'v(t) = s′(t)'
  };

  function safeWorldId(worldId) {
    return VALID_WORLDS[worldId] ? worldId : 'orbit';
  }

  function safePropKind(kind) {
    return META[kind] ? kind : 'squeeze';
  }

  function world3DSrc(worldId) {
    return ASSET_3D_BASE + 'world_' + safeWorldId(worldId) + '.png';
  }

  function char3DSrc(worldId, role, pose) {
    var r = (role === 'ally' || role === 'rival') ? role : 'hero';
    var p = pose === 'react' ? 'react' : 'idle';
    return ASSET_3D_BASE + 'char_' + safeWorldId(worldId) + '_' + r + '_' + p + '.png';
  }

  function prop3DSrc(kind) {
    return ASSET_3D_BASE + 'prop_' + safePropKind(kind) + '.png';
  }

  function getWorldsMod() {
    return (root && root.M138Worlds) || (typeof require === 'function' ? (function () { try { return require('./worlds.js'); } catch (e) { return null; } })() : null);
  }

  function resolveCast(clip) {
    var wId = safeWorldId(clip && clip.world);
    var cast = (clip && Array.isArray(clip.cast) && clip.cast.length) ? clip.cast : [];
    if (!cast.length) {
      var W = getWorldsMod();
      var wObj = W && W.worldById ? W.worldById(wId) : null;
      if (wObj && Array.isArray(wObj.cast)) cast = wObj.cast;
    }
    var hero = cast.filter(function (c) { return c.role === 'hero'; })[0] || cast[0] || { name: 'Hero', role: 'hero' };
    var ally = cast.filter(function (c) { return c.role === 'ally'; })[0] || cast[1] || { name: 'Ally', role: 'ally' };
    var rival = cast.filter(function (c) { return c.role === 'rival'; })[0] || cast[cast.length - 1] || { name: 'Rival', role: 'rival' };
    return { hero: hero, ally: ally, rival: rival };
  }

  function actor3DHTML(wId, role, member) {
    var idleSrc = char3DSrc(wId, role, 'idle');
    var reactSrc = char3DSrc(wId, role, 'react');
    var name = (member && member.name) || role;
    return '<div class="scene-3d-actor scene-3d-actor-' + esc(role) + '"' +
      ' data-role="' + esc(role) + '"' +
      ' data-world="' + esc(wId) + '"' +
      ' data-pose="idle"' +
      ' data-src-idle="' + esc(idleSrc) + '"' +
      ' data-src-react="' + esc(reactSrc) + '">' +
      '<div class="scene-3d-actor-shadow" aria-hidden="true"></div>' +
      '<div class="scene-3d-actor-body">' +
      '<img class="scene-3d-actor-img" src="' + esc(idleSrc) + '" alt="' + esc(name) + '" decoding="async"/>' +
      '</div>' +
      '<span class="scene-3d-nametag">' + esc(name) + '</span>' +
      '</div>';
  }

  function scene3DHTML(clip) {
    var wId = safeWorldId(clip && clip.world);
    var kind = safePropKind(metaKind(clip || {}));
    var P = PAL[wId] || PAL.orbit;
    var n = Math.max(1, (clip && clip.problem && clip.problem.steps && clip.problem.steps.length) || 1);
    var roles = resolveCast(clip);
    var tag = PROP_PAYOFF_TAG[kind] || 'SOLVED!';
    if (kind === 'twin' && clip && clip.problem && /quotient|\/|\bover\b/i.test(clip.problem.prompt || '')) {
      tag = "(u′v − uv′)/v²";
    } else if (kind === 'twin') {
      tag = "u′v + uv′";
    }
    var worldTitle = (clip && clip.worldName) || wId;
    var propAlt = META_LABEL[kind] || kind;

    return '<div class="scene-3d meta-3d w-' + esc(wId) + ' m3d-' + esc(kind) + ' phase-setup"' +
      ' data-world="' + esc(wId) + '"' +
      ' data-kind="' + esc(kind) + '"' +
      ' data-n="' + n + '"' +
      ' data-k="0"' +
      ' data-phase="setup"' +
      ' style="--s3d-a:' + esc(P.a) + ';--s3d-b:' + esc(P.b) + ';--s3d-c:' + esc(P.c) + ';--s3d-ink:' + esc(P.ink) + ';--s3d-dark:' + esc(P.dark) + ';--step-progress:0"' +
      ' role="img" aria-label="' + esc(worldTitle) + ' 3D scene">' +
      '<div class="scene-3d-backdrop">' +
        '<img class="scene-3d-bg" src="' + esc(world3DSrc(wId)) + '" alt="" decoding="async"/>' +
        '<div class="scene-3d-vignette" aria-hidden="true"></div>' +
        '<div class="scene-3d-burst" aria-hidden="true"></div>' +
      '</div>' +
      '<div class="scene-3d-prop-wrap m3d-prop-' + esc(kind) + '" data-kind="' + esc(kind) + '">' +
        '<div class="scene-3d-prop-aura" aria-hidden="true"></div>' +
        '<div id="prop-3d" class="scene-3d-prop-body">' +
          '<img class="scene-3d-prop" src="' + esc(prop3DSrc(kind)) + '" alt="' + esc(propAlt) + '" decoding="async"/>' +
        '</div>' +
        '<div class="scene-3d-prop-shadow" aria-hidden="true"></div>' +
        '<div class="scene-3d-prop-tag" aria-hidden="true">' + esc(tag) + '</div>' +
      '</div>' +
      '<div class="scene-3d-cast">' +
        actor3DHTML(wId, 'ally', roles.ally) +
        actor3DHTML(wId, 'hero', roles.hero) +
        actor3DHTML(wId, 'rival', roles.rival) +
      '</div>' +
      '</div>';
  }

  function sceneHTML(clip, opts) {
    if (opts && opts.mode === '2d') return sceneSVG(clip);
    return scene3DHTML(clip);
  }

  function preloadUrlsForClip(clip, includeReact) {
    if (!clip) return [];
    var wId = safeWorldId(clip.world);
    var kind = safePropKind(metaKind(clip));
    var urls = [
      world3DSrc(wId),
      prop3DSrc(kind),
      char3DSrc(wId, 'hero', 'idle'),
      char3DSrc(wId, 'ally', 'idle'),
      char3DSrc(wId, 'rival', 'idle')
    ];
    if (includeReact) {
      urls.push(
        char3DSrc(wId, 'hero', 'react'),
        char3DSrc(wId, 'ally', 'react'),
        char3DSrc(wId, 'rival', 'react')
      );
    }
    return urls;
  }

  function setActorPose(actorEl, pose) {
    if (!actorEl) return;
    var p = pose === 'react' ? 'react' : 'idle';
    actorEl.setAttribute('data-pose', p);
    var img = actorEl.querySelector('.scene-3d-actor-img');
    if (!img) return;
    var want = actorEl.getAttribute(p === 'react' ? 'data-src-react' : 'data-src-idle');
    if (want && img.getAttribute('src') !== want) {
      img.setAttribute('src', want);
    }
  }

  function bind3DFallbacks(sceneEl, clip) {
    if (!sceneEl || !clip) return;
    var s3 = sceneEl.querySelector('.scene-3d');
    if (!s3) return;
    var fallenBack = false;
    function fallbackToSVG() {
      if (fallenBack || !s3.parentNode) return;
      fallenBack = true;
      var k = +s3.getAttribute('data-k') || 0;
      var phase = s3.getAttribute('data-phase') || 'setup';
      if (s3._poseTimer) {
        clearTimeout(s3._poseTimer);
        s3._poseTimer = null;
      }
      var wrap = document.createElement('div');
      wrap.innerHTML = sceneSVG(clip);
      var svg = wrap.firstElementChild;
      if (svg) {
        s3.parentNode.replaceChild(svg, s3);
        applyMotion(sceneEl, k, phase === 'miss' ? 'build' : phase, null);
      }
    }

    var imgs = s3.querySelectorAll('img');
    for (var i = 0; i < imgs.length; i++) {
      (function (img) {
        img.addEventListener('error', function () {
          var actor = img.closest && img.closest('.scene-3d-actor');
          if (actor && actor.getAttribute('data-pose') === 'react') {
            var idleSrc = actor.getAttribute('data-src-idle');
            if (idleSrc && img.getAttribute('src') !== idleSrc) {
              actor.setAttribute('data-pose', 'idle');
              img.setAttribute('src', idleSrc);
              return;
            }
          }
          fallbackToSVG();
        });
      })(imgs[i]);
    }
  }

  function applyMotion3D(s3, k, phase, beat) {
    var n = Math.max(1, +s3.getAttribute('data-n') || 1);
    k = Math.max(0, Math.min(n, k || 0));
    var ph = phase || (k === 0 ? 'setup' : k >= n ? 'payoff' : 'build');

    if (s3._poseTimer) {
      clearTimeout(s3._poseTimer);
      s3._poseTimer = null;
    }

    s3.setAttribute('data-phase', ph);
    s3.setAttribute('data-k', k);
    s3.style.setProperty('--step-progress', (k / n).toFixed(3));
    s3.classList.remove('phase-setup', 'phase-build', 'phase-payoff', 'phase-miss');
    s3.classList.add('phase-' + ph);

    var hero = s3.querySelector('.scene-3d-actor[data-role="hero"]');
    var ally = s3.querySelector('.scene-3d-actor[data-role="ally"]');
    var rival = s3.querySelector('.scene-3d-actor[data-role="rival"]');
    var propWrap = s3.querySelector('.scene-3d-prop-wrap');
    var burstEl = s3.querySelector('.scene-3d-burst');
    var heroBody = hero && hero.querySelector('.scene-3d-actor-body');

    [hero, ally, rival].forEach(function (a) {
      if (a) a.classList.remove('is-celebrate', 'is-recoil', 'is-taunt');
    });
    if (heroBody) heroBody.classList.remove('a-shake');
    if (propWrap) propWrap.classList.remove('is-prop-beat', 'is-prop-payoff', 'is-prop-miss');
    if (burstEl) burstEl.classList.remove('is-burst');

    if (beat || ph === 'payoff' || ph === 'miss') {
      void s3.offsetWidth;
    }

    if (ph === 'miss') {
      setActorPose(hero, 'idle');
      setActorPose(ally, 'idle');
      setActorPose(rival, 'react');
      if (rival) rival.classList.add('is-taunt');
      if (hero) hero.classList.add('is-recoil');
      if (heroBody) heroBody.classList.add('a-shake');
      if (propWrap) propWrap.classList.add('is-prop-miss');
      s3._poseTimer = setTimeout(function () {
        s3._poseTimer = null;
        if (!s3.isConnected) return;
        setActorPose(rival, 'idle');
        if (rival) rival.classList.remove('is-taunt');
        if (hero) hero.classList.remove('is-recoil');
        if (heroBody) heroBody.classList.remove('a-shake');
        if (propWrap) propWrap.classList.remove('is-prop-miss');
        var settle = k === 0 ? 'setup' : 'build';
        s3.classList.remove('phase-miss');
        s3.classList.add('phase-' + settle);
        s3.setAttribute('data-phase', settle);
      }, 920);
    } else if (ph === 'payoff') {
      setActorPose(hero, 'react');
      setActorPose(ally, 'react');
      setActorPose(rival, 'idle');
      if (hero) hero.classList.add('is-celebrate');
      if (ally) ally.classList.add('is-celebrate');
      if (rival) rival.classList.add('is-recoil');
      if (burstEl) burstEl.classList.add('is-burst');
      if (propWrap) propWrap.classList.add('is-prop-payoff');
    } else if (ph === 'build' && beat) {
      // Correct step mid-clip: lively celebratory react flash <= 780ms, then settle to ready build stance
      setActorPose(hero, 'react');
      setActorPose(ally, 'react');
      setActorPose(rival, 'idle');
      if (hero) hero.classList.add('is-celebrate');
      if (ally) ally.classList.add('is-celebrate');
      if (rival) rival.classList.add('is-recoil');
      if (burstEl) burstEl.classList.add('is-burst');
      if (propWrap) propWrap.classList.add('is-prop-beat');
      s3._poseTimer = setTimeout(function () {
        s3._poseTimer = null;
        if (!s3.isConnected) return;
        setActorPose(hero, 'idle');
        setActorPose(ally, 'idle');
        if (hero) hero.classList.remove('is-celebrate');
        if (ally) ally.classList.remove('is-celebrate');
        if (rival) rival.classList.remove('is-recoil');
        if (burstEl) burstEl.classList.remove('is-burst');
        if (propWrap) propWrap.classList.remove('is-prop-beat');
      }, 780);
    } else {
      setActorPose(hero, 'idle');
      setActorPose(ally, 'idle');
      setActorPose(rival, 'idle');
    }

    return { kind: s3.getAttribute('data-kind'), k: k, n: n, phase: ph };
  }

  function applyMotion(rootEl, k, phase, beat) {
    if (!rootEl) return null;
    var s3 = rootEl.querySelector('.scene-3d');
    if (s3) return applyMotion3D(s3, k, phase, beat);
    var m = rootEl.querySelector('.meta');
    if (!m) return null;
    var n = +m.getAttribute('data-n');
    k = Math.max(0, Math.min(n, k));
    var svgPhase = phase === 'miss' ? (k === 0 ? 'setup' : 'build') : (phase || (k === 0 ? 'setup' : k >= n ? 'payoff' : 'build'));
    m.setAttribute('data-phase', svgPhase);
    m.setAttribute('data-k', k);
    m.querySelectorAll('[data-ks]').forEach(function (g) {
      var ks = JSON.parse(g.getAttribute('data-ks'));
      var s = ks[Math.min(k, ks.length - 1)];
      g.style.transform = tf(s);
      g.style.opacity = s[5];
    });
    m.querySelectorAll('[data-on]').forEach(function (g) {
      g.classList.toggle('on', k >= +g.getAttribute('data-on'));
    });
    m.querySelectorAll('[data-off]').forEach(function (g) {
      g.classList.toggle('off', k >= +g.getAttribute('data-off'));
    });
    if (beat) {
      m.classList.remove(beat);
      void m.getBoundingClientRect();
      m.classList.add(beat);
    }
    return { kind: m.getAttribute('data-kind'), k: k, n: n, phase: m.getAttribute('data-phase') };
  }

  function getBackdrop(worldId, seed) {
    var W = getWorldsMod();
    if (W && typeof W.backdropSVG === 'function') return W.backdropSVG(worldId, seed);
    return el('rect', { width: VW, height: VH, fill: '#111827' });
  }

  function sceneSVG(clip) {
    var seed = (clip.seed || 17) ^ ((clip.id || '').length * 2654435761);
    var bg = getBackdrop(clip.world, seed);
    var cast = clip.cast || [];
    var hero = cast.filter(function (c) { return c.role === 'hero'; })[0] || cast[0];
    var ally = cast.filter(function (c) { return c.role === 'ally'; })[0];
    var rival = cast.filter(function (c) { return c.role === 'rival'; })[0] || cast[cast.length - 1];

    return '<svg class="scene-svg w-' + esc(clip.world) + '" viewBox="0 0 ' + VW + ' ' + VH + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="' + esc(clip.worldName || clip.world) + '"' + (clip.world === 'pixel' ? ' shape-rendering="crispEdges"' : '') + '>' +
      bg +
      metaSVG(clip) +
      (ally ? character(ally, 195, GROUND - 2, 0.58, false) : '') +
      (hero ? character(hero, 66, GROUND, 0.96, false) : '') +
      (rival && rival !== hero ? character(rival, 324, GROUND, 0.96, true) : '') +
      '</svg>';
  }

  return {
    sceneSVG: sceneSVG,
    scene3DHTML: scene3DHTML,
    sceneHTML: sceneHTML,
    bind3DFallbacks: bind3DFallbacks,
    preloadUrlsForClip: preloadUrlsForClip,
    world3DSrc: world3DSrc,
    char3DSrc: char3DSrc,
    prop3DSrc: prop3DSrc,
    metaSVG: metaSVG,
    metaKind: metaKind,
    applyMotion: applyMotion,
    META_LABEL: META_LABEL,
    META_KINDS: Object.keys(META)
  };
});
