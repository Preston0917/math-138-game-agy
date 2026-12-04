/* MATH 138 Feed — 7 Original Worlds, Recurring Casts, Story Templates,
   SVG World Backdrops, and Stylized SVG Character Avatar Portraits.
   Zero licensed IP. Classic IIFE attaching window.M138Worlds (+ CommonJS export). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.M138Worlds = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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

  var WORLDS = [
    {
      id: 'neon',
      name: 'Neon Rooftops',
      style: 'Synthwave city at night: glowing magenta/cyan outlines, rain streaks',
      board: 'glass',
      place: 'the rooftop',
      threat: 'the Static Swarm',
      loud: 'WAIT—',
      palette: {
        bg: '#12002b', bg2: '#3a0a5e', accent: '#39f3ff', accent2: '#ff3df0',
        gold: '#ffe14d', ink: '#ffffff', boardBg: '#190933', boardInk: '#f5e9ff',
        boardSub: '#c7a9ff', line: 'rgba(255,61,240,0.34)'
      },
      cast: [
        { id: 'juno', name: 'Juno Vale', role: 'hero', shape: 'runner', color: '#ff3df0', accent: '#39f3ff' },
        { id: 'byte', name: 'Byte', role: 'ally', shape: 'bot', color: '#39f3ff', accent: '#12002b' },
        { id: 'rex', name: 'Static Rex', role: 'rival', shape: 'brute', color: '#ffe14d', accent: '#ff3df0' }
      ]
    },
    {
      id: 'ink',
      name: 'Ink Dojo',
      style: 'Ink-wash brush art: rice paper, black strokes, one red sun',
      board: 'paper',
      place: 'the cliff dojo',
      threat: 'the Paper Wolf',
      loud: 'HOLD—',
      palette: {
        bg: '#f3ead8', bg2: '#e4d5b7', accent: '#c81e1e', accent2: '#2b2b2b',
        gold: '#d49b1a', ink: '#141414', boardBg: '#f6efdf', boardInk: '#1a1a1a',
        boardSub: '#6b5d4a', line: 'rgba(200,30,30,0.22)'
      },
      cast: [
        { id: 'kaito', name: 'Kaito', role: 'hero', shape: 'ninja', color: '#c81e1e', accent: '#141414' },
        { id: 'moku', name: 'Sensei Moku', role: 'ally', shape: 'sage', color: '#2b2b2b', accent: '#d49b1a' },
        { id: 'wolf', name: 'The Paper Wolf', role: 'rival', shape: 'beast', color: '#6b6b6b', accent: '#c81e1e' }
      ]
    },
    {
      id: 'reef',
      name: 'Glow Reef Station',
      style: 'Deep-sea bioluminescence: navy water, teal glow, rising bubbles',
      board: 'slate',
      place: 'the reef station',
      threat: 'the Undertow',
      loud: 'MAYDAY—',
      palette: {
        bg: '#02142b', bg2: '#0a4f7a', accent: '#7cf7d4', accent2: '#ff6fa8',
        gold: '#ffe66d', ink: '#e6fffb', boardBg: '#0b2a3d', boardInk: '#e6fffb',
        boardSub: '#8fd9cf', line: 'rgba(124,247,212,0.34)'
      },
      cast: [
        { id: 'marisol', name: 'Captain Marisol', role: 'hero', shape: 'diver', color: '#ffb347', accent: '#7cf7d4' },
        { id: 'pip', name: 'Pip the Octobot', role: 'ally', shape: 'octo', color: '#7cf7d4', accent: '#02142b' },
        { id: 'undertow', name: 'The Undertow', role: 'rival', shape: 'serpent', color: '#9b5cff', accent: '#ff6fa8' }
      ]
    },
    {
      id: 'pixel',
      name: 'Quill Kingdom',
      style: '8-bit pixel art: chunky blocks, grass green and gold, crisp edges',
      board: 'grid',
      place: 'the castle wall',
      threat: 'Moss the Dragon',
      loud: 'ALERT!',
      palette: {
        bg: '#79c8ff', bg2: '#3faa3f', accent: '#ffd34d', accent2: '#e83b3b',
        gold: '#f2c14e', ink: '#1d2b1d', boardBg: '#fffdf2', boardInk: '#1d2b1d',
        boardSub: '#4d6b3a', line: 'rgba(63,170,63,0.28)'
      },
      cast: [
        { id: 'bramble', name: 'Sir Bramble', role: 'hero', shape: 'knight', color: '#f2c14e', accent: '#6aa9ff' },
        { id: 'wren', name: 'Wren the Archivist', role: 'ally', shape: 'sage', color: '#6aa9ff', accent: '#f2c14e' },
        { id: 'moss', name: 'Moss the Dragon', role: 'rival', shape: 'dragon', color: '#5fbf3f', accent: '#e83b3b' }
      ]
    },
    {
      id: 'mesa',
      name: 'Dust Mesa',
      style: 'Flat-shaded desert western: orange sunset bands, purple mesas, a lone cactus',
      board: 'chalk',
      place: 'the canyon rail line',
      threat: 'the Rattler Gang',
      loud: 'WHOA—',
      palette: {
        bg: '#ff7a5c', bg2: '#5b2a6e', accent: '#fff2b0', accent2: '#ff7a3d',
        gold: '#ffd34d', ink: '#ffffff', boardBg: '#21412f', boardInk: '#f4f1e8',
        boardSub: '#c9dcc8', line: 'rgba(255,255,255,0.22)'
      },
      cast: [
        { id: 'cass', name: 'Ranger Cass', role: 'hero', shape: 'cowboy', color: '#ff7a3d', accent: '#ffd34d' },
        { id: 'tumble', name: 'Tumble the Mule', role: 'ally', shape: 'blob', color: '#c99b6b', accent: '#5b2a6e' },
        { id: 'rattler', name: 'The Rattler', role: 'rival', shape: 'serpent', color: '#7a3f22', accent: '#ffcf6b' }
      ]
    },
    {
      id: 'orbit',
      name: 'Orbit 9',
      style: 'Clean line-art space station: white panels, cobalt accents, a ringed planet',
      board: 'white',
      place: 'docking ring 9',
      threat: 'the Drift',
      loud: 'ALARM—',
      palette: {
        bg: '#eef3ff', bg2: '#c9d6f5', accent: '#2b6fff', accent2: '#00d1b2',
        gold: '#f59e0b', ink: '#0f1e3d', boardBg: '#ffffff', boardInk: '#0f1e3d',
        boardSub: '#5a6b8c', line: 'rgba(43,111,255,0.18)'
      },
      cast: [
        { id: 'nia', name: 'Pilot Nia', role: 'hero', shape: 'astronaut', color: '#2b6fff', accent: '#00d1b2' },
        { id: 'lumen', name: 'LUMEN', role: 'ally', shape: 'orb', color: '#00d1b2', accent: '#2b6fff' },
        { id: 'drift', name: 'The Drift', role: 'rival', shape: 'rock', color: '#8a8f98', accent: '#ff5050' }
      ]
    },
    {
      id: 'fruit',
      name: 'Fruit Court',
      style: 'Absurd produce courtroom drama: glossy fruit characters, soap-opera lighting',
      board: 'legal',
      place: 'Fruit Court',
      threat: 'Count Durian',
      loud: 'OBJECTION—',
      palette: {
        bg: '#5a2e1c', bg2: '#3b1e12', accent: '#ffcf4a', accent2: '#9be22d',
        gold: '#ffcf4a', ink: '#fff4d6', boardBg: '#fff7b8', boardInk: '#2a1a0a',
        boardSub: '#7a5a2a', line: 'rgba(211,58,58,0.28)'
      },
      cast: [
        { id: 'plumm', name: 'Judge Plumm', role: 'ally', shape: 'fruit', color: '#7b3fa0', accent: '#ffcf4a' },
        { id: 'lemmy', name: 'Lemmy Lime', role: 'hero', shape: 'fruit', color: '#9be22d', accent: '#3faa3f' },
        { id: 'durian', name: 'Count Durian', role: 'rival', shape: 'spiky', color: '#c4b454', accent: '#7b3fa0' }
      ]
    }
  ];

  var WORLD_IDS = WORLDS.map(function (w) { return w.id; });
  var WORLD_MAP = {};
  var CAST_MAP = {};
  WORLDS.forEach(function (w) {
    WORLD_MAP[w.id] = w;
    w.cast.forEach(function (c) {
      CAST_MAP[c.id] = Object.assign({ worldId: w.id }, c);
    });
  });

  // Story templates covering ALL 17 MATH 138 topics
  var STORIES = {
    chain: {
      prop: 'vault',
      hook: '{L} {R} locked {A} inside a double vault on {P}!',
      stakes: 'Two locks, one inside the other. Crack the outer, multiply by the inner.',
      payoffs: [
        ['Inner lock spotted — {H} grabs the right dial!', 'glow'],
        ['Outer lock turns — power drops by 1!', 'spin'],
        ['Inner dial spins — u′ unlocked!', 'spin'],
        ['Outer × inner — BOTH locks blow open!', 'zap']
      ],
      finale: ['{A} is free. {R} staggers back, stunned.', 'zap'],
      cliff: ['…but the vault had a THIRD lock waiting below ↓', 'Next lock hides a trig function inside a power ↓']
    },
    relrates: {
      prop: 'ladder',
      hook: '{L} {H}’s ladder is SLIDING on {P}!',
      stakes: 'Everything moves in time. Relate the sides, differentiate with d/dt.',
      payoffs: [
        ['Equation locked — {A} steadies the base!', 'build'],
        ['d/dt of both sides — the slide slows!', 'shake'],
        ['Missing side found — {H} braces a foot!', 'build'],
        ['Rate solved — {H} rides it down safe!', 'jump']
      ],
      finale: ['{H} lands on two feet. {R} scowls.', 'jump'],
      cliff: ['…meanwhile, the tank overhead is filling FAST ↓', '{R} pulls the pin on an expanding ring ↓']
    },
    shapes: {
      prop: 'mountain',
      hook: '{L} {T} is flying a curved attack path straight at {P}!',
      stakes: 'Rise, fall, bend: f′ tells direction, f″ tells concavity.',
      payoffs: [
        ['f′ found — {H} reads the climb!', 'glow'],
        ['Sign flip spotted — {A} calls the turn!', 'rise'],
        ['f″ computed — the bend is predicted!', 'spin'],
        ['Inflection point nailed — {H} strikes!', 'zap']
      ],
      finale: ['The attack curve is fully mapped. {T} breaks off.', 'zap'],
      cliff: ['A steeper cubic curve dives in next ↓', '{R}: "Now find where the bend flips." ↓']
    },
    maxmin: {
      prop: 'mountain',
      hook: '{L} {R} is charging down the ridge at {H}!',
      stakes: 'Set f′ = 0, check endpoints, and claim the high ground.',
      payoffs: [
        ['f′ = 0 solved — critical point marked!', 'glow'],
        ['Sign change checked — peak confirmed!', 'rise'],
        ['Endpoints compared — highest point locked!', 'dodge']
      ],
      finale: ['{R} charges past the peak and tumbles. {H} holds the ridge.', 'dodge'],
      cliff: ['…the ridge drops off at a sharp corner: check the endpoints ↓']
    },
    optim: {
      prop: 'fence',
      hook: '{L} {T} is coming and {H} has only so much wall to build!',
      stakes: 'Write the constraint, build one variable, set derivative to zero.',
      payoffs: [
        ['Constraint wired — posts go in!', 'build'],
        ['Area function built — {A} measures it!', 'build'],
        ['A′ = 0 — best dimension found!', 'glow'],
        ['Maximum locked — strongest wall possible!', 'rise']
      ],
      finale: ['{T} slams into the wall. It holds solid.', 'shake'],
      cliff: ['…now build a box that holds MORE with less metal ↓']
    },
    lhop: {
      prop: 'scale',
      hook: '{L} a 0/0 standoff on {P}: {H} and {R} frozen in mid-air!',
      stakes: 'Verify indeterminate form first, then differentiate top and bottom separately.',
      payoffs: [
        ['Form confirmed — it really is indeterminate!', 'glow'],
        ['Top′ and bottom′ taken — the ice cracks!', 'shake'],
        ['Limit unlocked — {H} breaks the tie!', 'zap']
      ],
      finale: ['The freeze shatters. {R} drops the act.', 'push'],
      cliff: ['{R}: "Rematch. ∞/∞ this time." ↓']
    },
    lim: {
      prop: 'bridge',
      hook: '{L} the bridge on {P} has a HOLE in it and {T} is closing in!',
      stakes: 'A hole is not a wall: factor or cancel to see where the path heads.',
      payoffs: [
        ['0/0 hole spotted — not a dead end!', 'glow'],
        ['Common factor cancelled — {A} patches the gap!', 'build'],
        ['Limit landed — {H} sprints across!', 'jump']
      ],
      finale: ['{H} clears the gap. {T} skids to a stop.', 'jump'],
      cliff: ['…the next bridge hides a square root in the numerator ↓']
    },
    liminf: {
      prop: 'bridge',
      hook: '{L} {H} is racing {R} toward infinity on {P}!',
      stakes: 'Compare the leading powers top and bottom.',
      payoffs: [
        ['Leading terms isolated — {H} pulls ahead!', 'rise'],
        ['Horizontal asymptote locked — finish crossed!', 'jump']
      ],
      finale: ['{R} is left behind at the asymptote.', 'push'],
      cliff: ['{R} demands a rematch — with x → −∞ ↓']
    },
    prodquot: {
      prop: 'forge',
      hook: '{L} {R} jammed the twin gears on {P}!',
      stakes: 'Two factors, two turns: u′v + uv′, or (u′v − uv′)/v².',
      payoffs: [
        ['Right rule picked — gears align!', 'glow'],
        ['Derivatives computed — gears spin free!', 'spin'],
        ['Combined cleanly — the machine roars!', 'zap']
      ],
      finale: ['{H} breaks free as {R} retreats.', 'push'],
      cliff: ['…next gear is a fraction: low d-high minus high d-low ↓']
    },
    posvel: {
      prop: 'ball',
      hook: '{L} a beacon is falling off {P} — straight toward {A}!',
      stakes: 'v(t) = s′(t) and a(t) = v′(t). Read the motion from s(t).',
      payoffs: [
        ['v(t) = s′(t) — {H} tracks the drop!', 'glow'],
        ['Instantaneous velocity nailed — {H} sprints!', 'push'],
        ['Exact timing locked — clean catch!', 'jump']
      ],
      finale: ['Caught one-handed. {A} cheers.', 'jump'],
      cliff: ['{R} launches a second beacon straight UP ↓']
    },
    implicit: {
      prop: 'laser',
      hook: '{L} {R} is sweeping a laser along the curve at {H}!',
      stakes: 'Differentiate both sides with respect to x; every y term picks up dy/dx.',
      payoffs: [
        ['Implicit d/dx applied — {H} reads the beam!', 'glow'],
        ['dy/dx isolated — slope locked!', 'dodge'],
        ['Tangent nailed — beam misses by an inch!', 'dodge']
      ],
      finale: ['The beam scorches the wall behind {H}. Not a scratch.', 'dodge'],
      cliff: ['{R} recharges: "Try an xy product term next." ↓']
    },
    trig: {
      prop: 'vault',
      hook: '{L} the rotating trig gate is snapping shut on {H}!',
      stakes: 'Watch the minus signs on cos, csc, and cot.',
      payoffs: [
        ['Trig rule nailed — the gate stutters!', 'glow'],
        ['Value evaluated — {H} slides through!', 'dodge']
      ],
      finale: ['{H} clears the gate with a split second to spare.', 'dodge'],
      cliff: ['Another trig lock spins up — this one uses sec²x ↓']
    },
    logder: {
      prop: 'vault',
      hook: '{L} {R} sealed {P} with an exponential log-lock!',
      stakes: 'd/dx ln(u) = u′/u, and d/dx e^u = e^u · u′.',
      payoffs: [
        ['Rule spotted — key slides in!', 'glow'],
        ['Derivative evaluated — log-lock shatters!', 'zap']
      ],
      finale: ['{H} bursts through. {R} can’t believe it.', 'push'],
      cliff: ['A second lock glows: base 2 instead of base e ↓']
    },
    antider: {
      prop: 'tank',
      hook: '{L} {R} wiped the map — {H} only has the rate of change!',
      stakes: 'Raise the power, divide by the new power, then pin down +C.',
      payoffs: [
        ['General antiderivative found — map outlines appear!', 'glow'],
        ['Initial value pins down C — route restored!', 'build'],
        ['Target value read — {H} moves out!', 'push']
      ],
      finale: ['{H} is back on course. {R} hisses.', 'push'],
      cliff: ['Next: recover position from acceleration with TWO constants ↓']
    },
    riemann: {
      prop: 'tank',
      hook: '{L} {H} has to estimate {R}’s trail using only radar strips!',
      stakes: 'Width Δx = (b − a)/n times the sum of heights.',
      payoffs: [
        ['Δx locked — radar grid snaps on!', 'build'],
        ['Heights summed — {A} lights up every strip!', 'fill'],
        ['Riemann estimate nailed — {R} spotted!', 'zap']
      ],
      finale: ['{H} pinpoints {R}’s exact hiding spot.', 'glow'],
      cliff: ['…now double the rectangles for a sharper lock ↓']
    },
    defint: {
      prop: 'tank',
      hook: '{L} the power cell on {P} is draining — measure the exact total!',
      stakes: 'Find F(x), then compute F(b) − F(a).',
      payoffs: [
        ['Antiderivative F(x) ready — gauge lights up!', 'glow'],
        ['F(b) − F(a) computed — exact charge known!', 'fill']
      ],
      finale: ['Exact power restored. The lights blaze back on.', 'glow'],
      cliff: ['{R} flips the integral bounds upside down ↓']
    },
    power: {
      prop: 'laser',
      hook: '{L} the power rail on {P} is tilting — find the exact slope!',
      stakes: 'Rewrite roots and 1/xⁿ as powers first, then bring down n.',
      payoffs: [
        ['Power rule applied — rail stabilizes!', 'glow'],
        ['Tangent slope locked — {H} rides the line!', 'push']
      ],
      finale: ['{H} glides down the tangent straight past {R}.', 'push'],
      cliff: ['Next rail bends like √x — watch the fractional exponent ↓']
    }
  };

  var MISS = [
    ['{R} feints — {H} stumbles, but stays in the fight.', 'shake'],
    ['Close! {A} calls out the clue and the run keeps going.', 'shake'],
    ['{H} slips a beat and springs right back up.', 'shake']
  ];

  function worldById(id) {
    return WORLD_MAP[id] || null;
  }

  function castById(id) {
    return CAST_MAP[id] || null;
  }

  function fill(tpl, w) {
    if (!tpl || !w) return String(tpl || '');
    var hero = w.cast.filter(function (c) { return c.role === 'hero'; })[0] || w.cast[0];
    var ally = w.cast.filter(function (c) { return c.role === 'ally'; })[0] || w.cast[1] || hero;
    var rival = w.cast.filter(function (c) { return c.role === 'rival'; })[0] || w.cast[2] || hero;
    return String(tpl)
      .replace(/\{H\}/g, hero.name)
      .replace(/\{A\}/g, ally.name)
      .replace(/\{R\}/g, rival.name)
      .replace(/\{P\}/g, w.place)
      .replace(/\{T\}/g, w.threat)
      .replace(/\{L\}/g, w.loud);
  }

  // ---------------- SVG world backdrop generator (390 x 300) ----------------
  function el(tag, attrs, inner) {
    var s = '<' + tag;
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        s += ' ' + k + '="' + esc(attrs[k]) + '"';
      });
    }
    return inner === undefined ? s + '/>' : s + '>' + inner + '</' + tag + '>';
  }

  function backdropSVG(worldId, seed) {
    var VW = 390, VH = 300, GROUND = 248;
    var r = rng(seed || 17);
    var gid = 'g_' + worldId + '_' + ((seed || 17) & 255);
    var out = '';
    if (worldId === 'neon') {
      out += el('defs', {},
        el('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 },
          el('stop', { offset: 0, 'stop-color': '#12002b' }) +
          el('stop', { offset: 0.7, 'stop-color': '#3a0a5e' }) +
          el('stop', { offset: 1, 'stop-color': '#ff3df0' }))
      );
      out += el('rect', { width: VW, height: VH, fill: 'url(#' + gid + ')' });
      out += el('circle', { cx: 300, cy: 112, r: 44, fill: '#ff9de6', opacity: 0.85 });
      for (var i = 0; i < 5; i++) out += el('rect', { x: 252, y: 100 + i * 11, width: 96, height: 3 + i, fill: '#3a0a5e' });
      for (var b = 0; b < 9; b++) {
        var bw = 30 + r() * 28, bh = 52 + r() * 105, bx = b * 44 - 8;
        out += el('rect', { x: bx.toFixed(1), y: (GROUND - bh).toFixed(1), width: bw.toFixed(1), height: bh.toFixed(1), fill: '#1a0636', stroke: '#39f3ff', 'stroke-width': 1.2 });
      }
      out += el('rect', { x: 0, y: GROUND, width: VW, height: VH - GROUND, fill: '#14002a' });
      for (var g = 0; g < 9; g++) out += el('line', { x1: 195, y1: GROUND, x2: -180 + g * 95, y2: VH, stroke: '#ff3df0', 'stroke-width': 1, opacity: 0.65 });
      for (var k = 0; k < 4; k++) out += el('line', { x1: 0, y1: GROUND + 7 + k * k * 4, x2: VW, y2: GROUND + 7 + k * k * 4, stroke: '#ff3df0', opacity: 0.55 });
      for (var q = 0; q < 22; q++) {
        var rx = (r() * VW).toFixed(1), ry = (r() * GROUND).toFixed(1);
        out += el('line', { x1: rx, y1: ry, x2: (+rx - 4).toFixed(1), y2: (+ry + 14).toFixed(1), stroke: '#9fe8ff', opacity: 0.35, class: 'rain' });
      }
      return out;
    }
    if (worldId === 'ink') {
      out += el('rect', { width: VW, height: VH, fill: '#f3ead8' });
      out += el('circle', { cx: 295, cy: 76, r: 34, fill: '#c81e1e', opacity: 0.9 });
      out += el('path', { d: 'M0 200 Q60 110 120 170 T240 150 T390 180 L390 300 L0 300Z', fill: '#2b2b2b', opacity: 0.16 });
      out += el('path', { d: 'M0 228 Q80 158 160 212 T320 198 T390 212 L390 300 L0 300Z', fill: '#2b2b2b', opacity: 0.32 });
      out += el('path', { d: 'M-10 ' + GROUND + ' C80 ' + (GROUND - 8) + ' 300 ' + (GROUND + 6) + ' 400 ' + (GROUND - 4), stroke: '#111', 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round', opacity: 0.85 });
      for (var bi = 0; bi < 5; bi++) out += el('path', { d: 'M' + (24 + r() * 320).toFixed(0) + ' ' + (28 + r() * 55).toFixed(0) + ' q 16 -6 32 0', stroke: '#111', 'stroke-width': 2, fill: 'none', opacity: 0.38 });
      return out;
    }
    if (worldId === 'reef') {
      out += el('defs', {},
        el('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 },
          el('stop', { offset: 0, 'stop-color': '#0a4f7a' }) +
          el('stop', { offset: 1, 'stop-color': '#02142b' }))
      );
      out += el('rect', { width: VW, height: VH, fill: 'url(#' + gid + ')' });
      for (var ri = 0; ri < 4; ri++) out += el('polygon', { points: (40 + ri * 90) + ',0 ' + (80 + ri * 90) + ',0 ' + (20 + ri * 110) + ',' + GROUND + ' ' + (-20 + ri * 110) + ',' + GROUND, fill: '#7cf7d4', opacity: 0.07 });
      out += el('rect', { x: 0, y: GROUND, width: VW, height: VH - GROUND, fill: '#0b2a3d' });
      for (var c = 0; c < 7; c++) {
        var cx = 16 + c * 56;
        out += el('path', { d: 'M' + cx + ' ' + GROUND + ' q -8 -28 4 -44 q 10 16 6 44 M' + (cx + 10) + ' ' + GROUND + ' q 6 -20 18 -28', stroke: c % 2 ? '#ff6fa8' : '#7cf7d4', 'stroke-width': 4, fill: 'none', opacity: 0.78, 'stroke-linecap': 'round' });
      }
      for (var rb = 0; rb < 14; rb++) {
        out += el('circle', { cx: (r() * VW).toFixed(1), cy: (30 + r() * 205).toFixed(1), r: (2 + r() * 4.5).toFixed(1), fill: 'none', stroke: '#bff', opacity: 0.5, class: 'bubble', style: 'animation-delay:' + (r() * 3).toFixed(2) + 's' });
      }
      return out;
    }
    if (worldId === 'pixel') {
      out += el('rect', { width: VW, height: VH, fill: '#79c8ff' });
      for (var pc = 0; pc < 3; pc++) {
        var pcx = 28 + pc * 130, pcy = 32 + (pc % 2) * 26;
        out += el('rect', { x: pcx, y: pcy, width: 60, height: 14, fill: '#fff' }) + el('rect', { x: pcx + 14, y: pcy - 14, width: 32, height: 14, fill: '#fff' });
      }
      out += el('rect', { x: 238, y: 94, width: 152, height: 154, fill: '#9c9cb0' });
      for (var t = 0; t < 5; t++) out += el('rect', { x: 238 + t * 34, y: 76, width: 18, height: 18, fill: '#8a8aa0' });
      for (var pg = 0; pg < 14; pg++) {
        out += el('rect', { x: pg * 28, y: GROUND, width: 28, height: 10, fill: '#3faa3f' }) +
          el('rect', { x: pg * 28, y: GROUND + 10, width: 28, height: 42, fill: pg % 2 ? '#a0642a' : '#8a5422' });
      }
      return out;
    }
    if (worldId === 'mesa') {
      var cols = ['#ffcf6b', '#ffa45c', '#ff7a5c', '#d9577a', '#7a3f8a'];
      cols.forEach(function (col, idx) { out += el('rect', { y: idx * 38, width: VW, height: 42, fill: col }); });
      out += el('circle', { cx: 88, cy: 138, r: 28, fill: '#fff2b0', opacity: 0.9 });
      out += el('polygon', { points: '0,' + GROUND + ' 30,150 120,150 150,' + GROUND, fill: '#5b2a6e' });
      out += el('polygon', { points: '210,' + GROUND + ' 240,170 360,170 390,' + GROUND, fill: '#4a2259' });
      out += el('rect', { x: 0, y: GROUND, width: VW, height: VH - GROUND, fill: '#e0a060' });
      out += el('line', { x1: 0, y1: GROUND + 20, x2: VW, y2: GROUND + 20, stroke: '#6b3b1f', 'stroke-width': 3 });
      for (var ms = 0; ms < 14; ms++) out += el('rect', { x: ms * 30, y: GROUND + 16, width: 6, height: 10, fill: '#6b3b1f' });
      out += el('path', { d: 'M180 ' + GROUND + ' v-46 M180 222 h-12 v-14 M180 214 h12 v-16', stroke: '#2f7a3a', 'stroke-width': 8, fill: 'none', 'stroke-linecap': 'round' });
      return out;
    }
    if (worldId === 'fruit') {
      out += el('defs', {},
        el('radialGradient', { id: gid, cx: 0.5, cy: 0.2, r: 0.7 },
          el('stop', { offset: 0, 'stop-color': '#fff4d6', 'stop-opacity': 0.85 }) +
          el('stop', { offset: 1, 'stop-color': '#fff4d6', 'stop-opacity': 0 }))
      );
      out += el('rect', { width: VW, height: VH, fill: '#5a2e1c' });
      for (var fi = 0; fi < 8; fi++) out += el('rect', { x: fi * 50, y: 0, width: 46, height: GROUND, fill: '#6e3a24', stroke: '#4a2416' });
      out += el('rect', { x: 118, y: 116, width: 154, height: 68, fill: '#3b1e12', stroke: '#c79a4a', 'stroke-width': 3 });
      out += el('text', { x: 195, y: 158, 'text-anchor': 'middle', 'font-size': 17, fill: '#c79a4a', 'font-family': 'Georgia, serif' }, '⚖ FRUIT COURT');
      out += el('rect', { width: VW, height: VH, fill: 'url(#' + gid + ')' });
      out += el('rect', { x: 0, y: GROUND, width: VW, height: VH - GROUND, fill: '#3b1e12' });
      return out;
    }
    // default: orbit
    out += el('rect', { width: VW, height: VH, fill: '#eef3ff' });
    for (var oi = 0; oi < 28; oi++) out += el('circle', { cx: (r() * VW).toFixed(1), cy: (r() * 195).toFixed(1), r: (1 + r()).toFixed(1), fill: '#9db3e6' });
    out += el('circle', { cx: 300, cy: 80, r: 34, fill: 'none', stroke: '#2b6fff', 'stroke-width': 2 });
    out += el('ellipse', { cx: 300, cy: 80, rx: 58, ry: 13, fill: 'none', stroke: '#2b6fff', 'stroke-width': 2, transform: 'rotate(-18 300 80)' });
    out += el('rect', { x: 0, y: GROUND, width: VW, height: VH - GROUND, fill: '#ffffff', stroke: '#c9d6f5' });
    for (var op = 0; op < 8; op++) out += el('rect', { x: op * 50 + 2, y: GROUND + 6, width: 46, height: 38, fill: 'none', stroke: '#c9d6f5' });
    return out;
  }

  // ---------------- Stylized SVG Character Avatar Portraits ----------------
  function avatarSVG(charOrId, size) {
    var c = typeof charOrId === 'string' ? castById(charOrId) : charOrId;
    if (!c) c = WORLDS[0].cast[0];
    var sz = size || 40;
    var bg = c.accent || '#1e293b';
    var fg = c.color || '#39f3ff';
    var face = '';
    switch (c.shape) {
      case 'runner':
        face = el('circle', { cx: 24, cy: 24, r: 12, fill: '#ffe0c7' }) +
          el('path', { d: 'M12 22 q12 -14 24 0 l-2 -7 q-10 -6 -20 0z', fill: fg }) +
          el('rect', { x: 15, y: 21, width: 18, height: 5, rx: 2.5, fill: '#39f3ff' });
        break;
      case 'bot':
        face = el('rect', { x: 11, y: 15, width: 26, height: 20, rx: 6, fill: fg }) +
          el('line', { x1: 24, y1: 15, x2: 24, y2: 8, stroke: fg, 'stroke-width': 3 }) +
          el('circle', { cx: 24, cy: 7, r: 3, fill: '#fff' }) +
          el('circle', { cx: 19, cy: 25, r: 2.6, fill: '#12002b' }) +
          el('circle', { cx: 29, cy: 25, r: 2.6, fill: '#12002b' });
        break;
      case 'brute':
        face = el('rect', { x: 10, y: 12, width: 28, height: 26, rx: 6, fill: fg }) +
          el('path', { d: 'M15 20 l6 3 M33 20 l-6 3', stroke: '#111', 'stroke-width': 2.5 }) +
          el('circle', { cx: 18, cy: 25, r: 2.4, fill: '#111' }) +
          el('circle', { cx: 30, cy: 25, r: 2.4, fill: '#111' });
        break;
      case 'ninja':
        face = el('circle', { cx: 24, cy: 25, r: 13, fill: '#141414' }) +
          el('rect', { x: 11, y: 19, width: 26, height: 5, fill: fg }) +
          el('circle', { cx: 20, cy: 26, r: 2.2, fill: '#fff' }) +
          el('circle', { cx: 28, cy: 26, r: 2.2, fill: '#fff' });
        break;
      case 'sage':
        face = el('circle', { cx: 24, cy: 23, r: 12, fill: '#f1d9b5' }) +
          el('path', { d: 'M14 28 q10 14 20 0z', fill: '#f3f4f6' }) +
          el('circle', { cx: 20, cy: 22, r: 2, fill: '#111' }) +
          el('circle', { cx: 28, cy: 22, r: 2, fill: '#111' });
        break;
      case 'beast':
        face = el('polygon', { points: '13,20 16,8 22,17', fill: fg }) +
          el('polygon', { points: '35,20 32,8 26,17', fill: fg }) +
          el('circle', { cx: 24, cy: 26, r: 12, fill: fg }) +
          el('circle', { cx: 20, cy: 25, r: 2.3, fill: '#fff' }) +
          el('circle', { cx: 28, cy: 25, r: 2.3, fill: '#fff' });
        break;
      case 'diver':
        face = el('circle', { cx: 24, cy: 24, r: 14, fill: '#cfefff', stroke: fg, 'stroke-width': 3.5 }) +
          el('circle', { cx: 20, cy: 24, r: 2.2, fill: '#111' }) +
          el('circle', { cx: 28, cy: 24, r: 2.2, fill: '#111' });
        break;
      case 'octo':
        face = el('circle', { cx: 24, cy: 22, r: 13, fill: fg }) +
          el('circle', { cx: 19, cy: 22, r: 2.5, fill: '#02142b' }) +
          el('circle', { cx: 29, cy: 22, r: 2.5, fill: '#02142b' }) +
          el('path', { d: 'M15 33 q3 6 6 2 M24 34 q0 6 3 2 M30 33 q3 6 5 1', stroke: fg, 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' });
        break;
      case 'serpent':
        face = el('ellipse', { cx: 24, cy: 24, rx: 14, ry: 11, fill: fg }) +
          el('circle', { cx: 19, cy: 22, r: 2.5, fill: '#ffeb3b' }) +
          el('circle', { cx: 29, cy: 22, r: 2.5, fill: '#ffeb3b' }) +
          el('path', { d: 'M24 35 v5 l-3 2 M24 40 l3 2', stroke: '#ef4444', 'stroke-width': 2, fill: 'none' });
        break;
      case 'knight':
        face = el('rect', { x: 13, y: 14, width: 22, height: 22, fill: '#cbd5e1' }) +
          el('rect', { x: 16, y: 21, width: 16, height: 4, fill: '#1e293b' }) +
          el('rect', { x: 22, y: 7, width: 4, height: 7, fill: fg });
        break;
      case 'dragon':
        face = el('polygon', { points: '14,18 10,8 20,14', fill: '#3b8f2a' }) +
          el('polygon', { points: '34,18 38,8 28,14', fill: '#3b8f2a' }) +
          el('circle', { cx: 24, cy: 26, r: 12, fill: fg }) +
          el('circle', { cx: 20, cy: 24, r: 2.4, fill: '#fff' }) +
          el('circle', { cx: 28, cy: 24, r: 2.4, fill: '#fff' });
        break;
      case 'cowboy':
        face = el('circle', { cx: 24, cy: 28, r: 10, fill: '#f1c79a' }) +
          el('ellipse', { cx: 24, cy: 19, rx: 17, ry: 4, fill: '#6b3b1f' }) +
          el('rect', { x: 16, y: 9, width: 16, height: 10, rx: 3, fill: '#6b3b1f' }) +
          el('circle', { cx: 21, cy: 28, r: 2, fill: '#111' }) +
          el('circle', { cx: 27, cy: 28, r: 2, fill: '#111' });
        break;
      case 'astronaut':
        face = el('circle', { cx: 24, cy: 24, r: 14, fill: '#fff', stroke: fg, 'stroke-width': 3 }) +
          el('rect', { x: 15, y: 18, width: 18, height: 11, rx: 5, fill: fg }) +
          el('circle', { cx: 20, cy: 22, r: 2, fill: '#fff' });
        break;
      case 'orb':
        face = el('circle', { cx: 24, cy: 24, r: 12, fill: fg }) +
          el('ellipse', { cx: 24, cy: 24, rx: 18, ry: 5, fill: 'none', stroke: '#fff', 'stroke-width': 2 }) +
          el('circle', { cx: 24, cy: 24, r: 4, fill: '#fff' });
        break;
      case 'rock':
        face = el('polygon', { points: '12,32 14,14 24,9 35,15 37,31 25,38', fill: fg }) +
          el('circle', { cx: 20, cy: 23, r: 2.4, fill: '#ff5050' }) +
          el('circle', { cx: 28, cy: 23, r: 2.4, fill: '#ff5050' });
        break;
      case 'fruit':
        face = el('circle', { cx: 24, cy: 26, r: 13, fill: fg }) +
          el('path', { d: 'M24 13 q5 -7 11 -4 q-5 5 -11 4', fill: '#3faa3f' }) +
          el('circle', { cx: 20, cy: 25, r: 2.3, fill: '#111' }) +
          el('circle', { cx: 28, cy: 25, r: 2.3, fill: '#111' }) +
          el('path', { d: 'M20 31 q4 4 8 0', stroke: '#111', 'stroke-width': 2, fill: 'none' });
        break;
      case 'spiky':
        var pts = [];
        for (var sp = 0; sp < 16; sp++) {
          var ang = sp * Math.PI / 8, rr = sp % 2 ? 12 : 17;
          pts.push((24 + Math.cos(ang) * rr).toFixed(1) + ',' + (25 + Math.sin(ang) * rr).toFixed(1));
        }
        face = el('polygon', { points: pts.join(' '), fill: fg }) +
          el('circle', { cx: 20, cy: 24, r: 2.3, fill: '#111' }) +
          el('circle', { cx: 28, cy: 24, r: 2.3, fill: '#111' });
        break;
      default:
        face = el('circle', { cx: 24, cy: 26, r: 13, fill: fg }) +
          el('circle', { cx: 20, cy: 24, r: 2.2, fill: '#111' }) +
          el('circle', { cx: 28, cy: 24, r: 2.2, fill: '#111' });
    }
    return '<svg class="feed-avatar" width="' + sz + '" height="' + sz + '" viewBox="0 0 48 48" role="img" aria-label="' + esc(c.name) + '">' +
      el('circle', { cx: 24, cy: 24, r: 22, fill: bg, opacity: 0.24 }) +
      el('circle', { cx: 24, cy: 24, r: 22, fill: 'none', stroke: fg, 'stroke-width': 2.5 }) +
      face + '</svg>';
  }

  // ---------------- 3D Blender Asset Paths & Character Avatar Badge ----------------
  var ASSET_3D_BASE = 'assets/feed-3d/';

  function world3DSrc(worldId) {
    var w = WORLD_MAP[worldId] ? worldId : 'orbit';
    return ASSET_3D_BASE + 'world_' + w + '.png';
  }

  function char3DSrc(worldId, role, pose) {
    var w = WORLD_MAP[worldId] ? worldId : 'orbit';
    var r = (role === 'ally' || role === 'rival') ? role : 'hero';
    var p = pose === 'react' ? 'react' : 'idle';
    return ASSET_3D_BASE + 'char_' + w + '_' + r + '_' + p + '.png';
  }

  function avatar3D(worldId, role, size) {
    var w, r, sz, c;
    if (worldId && typeof worldId === 'object') {
      c = worldId;
      w = WORLD_MAP[c.worldId] || WORLDS[0];
      r = (c.role === 'ally' || c.role === 'rival') ? c.role : 'hero';
      sz = typeof role === 'number' ? role : (size || 40);
    } else if (typeof worldId === 'string' && !WORLD_MAP[worldId] && CAST_MAP[worldId]) {
      c = CAST_MAP[worldId];
      w = WORLD_MAP[c.worldId] || WORLDS[0];
      r = (c.role === 'ally' || c.role === 'rival') ? c.role : 'hero';
      sz = typeof role === 'number' ? role : (size || 40);
    } else {
      w = WORLD_MAP[worldId] || WORLDS[0];
      r = (role === 'ally' || role === 'rival') ? role : 'hero';
      sz = size || 40;
      c = w.cast.filter(function (m) { return m.role === r; })[0] || w.cast[0];
    }
    var src = char3DSrc(w.id, r, 'idle');
    var ring = (c && c.color) || (w.palette && w.palette.accent) || '#39f3ff';
    var bg = (w.palette && w.palette.bg) || '#1e293b';
    var bg2 = (w.palette && w.palette.bg2) || '#0f172a';
    var name = (c && c.name) || w.name;
    return '<span class="feed-avatar feed-avatar-3d" data-world="' + esc(w.id) + '" data-role="' + esc(r) + '"' +
      ' style="width:' + sz + 'px;height:' + sz + 'px;--av-ring:' + esc(ring) + ';--av-bg:' + esc(bg) + ';--av-bg2:' + esc(bg2) + '"' +
      ' role="img" aria-label="' + esc(name) + '">' +
      '<img class="feed-avatar-3d-img" src="' + esc(src) + '" alt="' + esc(name) + '" width="' + sz + '" height="' + sz + '" decoding="async"/>' +
      '<span class="feed-avatar-3d-fb" aria-hidden="true">' + avatarSVG(c, sz) + '</span>' +
      '</span>';
  }

  return {
    WORLDS: WORLDS,
    WORLD_IDS: WORLD_IDS,
    WORLD_MAP: WORLD_MAP,
    CAST_MAP: CAST_MAP,
    STORIES: STORIES,
    MISS: MISS,
    worldById: worldById,
    castById: castById,
    fill: fill,
    backdropSVG: backdropSVG,
    avatarSVG: avatarSVG,
    world3DSrc: world3DSrc,
    char3DSrc: char3DSrc,
    avatar3D: avatar3D
  };
});
