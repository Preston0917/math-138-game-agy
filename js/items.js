/* MATH 138 Items, Gear, Signature Moves, Milestones & Loot Rolls.
   Browser global: window.M138Items | Node: module.exports */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.M138Items = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  var SLOTS = ['gloves', 'headband', 'trunks', 'belt', 'aura'];

  var GEAR = [
    // 7 opponent 1st-win gear drops
    { id: 'crimson_gloves', name: 'Crimson Gloves', slot: 'gloves', rarity: 'rare',
      color: '#dc2626', accent: '#fca5a5', desc: 'Won from Knuckles Chainz. Peel every layer clean.', source: 'chain' },
    { id: 'amber_headband', name: 'Amber Headband', slot: 'headband', rarity: 'rare',
      color: '#f59e0b', accent: '#fde68a', desc: 'Won from Ladder Larry. Differentiate in t before plugging in.', source: 'relrates' },
    { id: 'violet_trunks', name: 'Violet Trunks', slot: 'trunks', rarity: 'rare',
      color: '#7c3aed', accent: '#c4b5fd', desc: 'Won from Sgt. Sign. Plus, minus, plus across every interval.', source: 'signchart' },
    { id: 'emerald_gloves', name: 'Emerald Gloves', slot: 'gloves', rarity: 'rare',
      color: '#059669', accent: '#6ee7b7', desc: 'Won from Max Payne-ful. Built for peak critical points.', source: 'optim' },
    { id: 'sky_headband', name: 'Sky Headband', slot: 'headband', rarity: 'rare',
      color: '#0284c7', accent: '#7dd3fc', desc: 'Won from Doc L\'H\u00F4pital. Clear 0/0 fog on sight.', source: 'lhop' },
    { id: 'rose_trunks', name: 'Rose Trunks', slot: 'trunks', rarity: 'rare',
      color: '#db2777', accent: '#f9a8d4', desc: 'Won from The Squeeze. Tight bounds on both sides.', source: 'limits' },
    { id: 'teal_gloves', name: 'Teal Gloves', slot: 'gloves', rarity: 'rare',
      color: '#0d9488', accent: '#5eead4', desc: 'Won from Riemann Rex. Heavyweight area control.', source: 'integrals' },

    // 3 deterministic milestone cosmetics
    { id: 'gold_gloves', name: 'Gold Gloves', slot: 'gloves', rarity: 'epic',
      color: '#eab308', accent: '#fef08a', desc: 'Milestone: 5 fight wins.', source: 'milestone' },
    { id: 'champ_belt', name: 'Champion Belt', slot: 'belt', rarity: 'epic',
      color: '#facc15', accent: '#fef9c3', desc: 'Milestone: Complete 1 full Fight Card.', source: 'milestone' },
    { id: 'royal_headband', name: 'Royal Headband', slot: 'headband', rarity: 'epic',
      color: '#4f46e5', accent: '#a5b4fc', desc: 'Milestone: 12 fight wins.', source: 'milestone' },

    // Rare & epic loot cosmetics across all 5 slots
    { id: 'neon_gloves', name: 'Neon Gloves', slot: 'gloves', rarity: 'rare',
      color: '#84cc16', accent: '#d9f99d', desc: 'High-vis gym wraps that glow on clean counters.', source: 'loot' },
    { id: 'chrome_gloves', name: 'Chrome Gloves', slot: 'gloves', rarity: 'rare',
      color: '#cbd5e1', accent: '#f8fafc', desc: 'Mirror-finish gloves forged from algebra reps.', source: 'loot' },
    { id: 'ink_headband', name: 'Ink Headband', slot: 'headband', rarity: 'rare',
      color: '#1e293b', accent: '#94a3b8', desc: 'Midnight-ink headband for late-night focus.', source: 'loot' },
    { id: 'flame_trunks', name: 'Flame Trunks', slot: 'trunks', rarity: 'rare',
      color: '#f97316', accent: '#fed7aa', desc: 'Scorching trunks for long combo streaks.', source: 'loot' },
    { id: 'ice_trunks', name: 'Ice Trunks', slot: 'trunks', rarity: 'rare',
      color: '#06b6d4', accent: '#cffafe', desc: 'Cool-headed trunks under timed wind-up pressure.', source: 'loot' },
    { id: 'obsidian_belt', name: 'Obsidian Belt', slot: 'belt', rarity: 'rare',
      color: '#334155', accent: '#94a3b8', desc: 'Heavy matte-black ring belt.', source: 'loot' },
    { id: 'ember_aura', name: 'Ember Aura', slot: 'aura', rarity: 'rare',
      color: '#f97316', accent: '#fde047', desc: 'Warm spark halo around your fighter.', source: 'loot' },
    { id: 'frost_aura', name: 'Frost Aura', slot: 'aura', rarity: 'rare',
      color: '#38bdf8', accent: '#e0f2fe', desc: 'Crisp cyan aura for calm precision.', source: 'loot' },
    { id: 'prism_aura', name: 'Prism Aura', slot: 'aura', rarity: 'epic',
      color: '#a855f7', accent: '#f0abfc', desc: 'Iridescent calculus mastery aura.', source: 'loot' }
  ];

  var MOVES = [
    // Base starter move
    { id: 'jab_cross', name: 'Jab-Cross', opponentId: null, rarity: 'common', anim: 'jab',
      desc: 'Crisp fundamentals. Fast two-piece counter.' },

    // 7 opponent signature moves
    { id: 'chain_uppercut', name: 'Chain Uppercut', opponentId: 'chain', rarity: 'rare', anim: 'upper',
      desc: 'Outer derivative hook followed by an inner derivative uppercut.' },
    { id: 'ladder_kick', name: 'Ladder Kick', opponentId: 'relrates', rarity: 'rare', anim: 'kick',
      desc: 'Sweeping related-rates kick timed to the exact instant.' },
    { id: 'sign_flip_hook', name: 'Sign-Flip Hook', opponentId: 'signchart', rarity: 'rare', anim: 'hook',
      desc: 'Reverses direction right at the critical number.' },
    { id: 'max_haymaker', name: 'Max-Power Haymaker', opponentId: 'optim', rarity: 'rare', anim: 'upper',
      desc: 'Optimized for maximum impact on the closed interval.' },
    { id: 'lhop_double_tap', name: 'L\'H\u00F4pital Double Tap', opponentId: 'lhop', rarity: 'rare', anim: 'hook',
      desc: 'Top prime, bottom prime, clean knockout.' },
    { id: 'squeeze_clinch', name: 'Squeeze Clinch', opponentId: 'limits', rarity: 'rare', anim: 'kick',
      desc: 'Traps the opponent between upper and lower bounds.' },
    { id: 'area_slam', name: 'Area-Under Slam', opponentId: 'integrals', rarity: 'rare', anim: 'upper',
      desc: 'Stacks Riemann power into a full FTC slam.' },

    // Epic loot moves
    { id: 'spinning_backfist', name: 'Spinning Backfist', opponentId: null, rarity: 'epic', anim: 'hook',
      desc: 'Rare loot technique. Whip-fast counter off a recall dodge.' },
    { id: 'superman_punch', name: 'Superman Punch', opponentId: null, rarity: 'epic', anim: 'upper',
      desc: 'Rare loot technique. Leaping strike on clean combos.' },
    { id: 'tangent_elbow', name: 'Tangent-Line Elbow', opponentId: null, rarity: 'epic', anim: 'jab',
      desc: 'Rare loot technique. Grazes the curve at a single point.' },
    { id: 'asymptote_sweep', name: 'Asymptote Sweep', opponentId: null, rarity: 'epic', anim: 'kick',
      desc: 'Rare loot technique. Approaches infinity without missing.' }
  ];

  var MILESTONES = [
    {
      id: 'wins_5',
      gearId: 'gold_gloves',
      label: 'Win 5 fights',
      check: function (fs) { return !!(fs && (fs.totalWins || 0) >= 5); }
    },
    {
      id: 'card_1',
      gearId: 'champ_belt',
      label: 'Complete 1 Fight Card',
      check: function (fs) { return !!(fs && (fs.cardsCompleted || fs.cards || 0) >= 1); }
    },
    {
      id: 'wins_12',
      gearId: 'royal_headband',
      label: 'Win 12 fights',
      check: function (fs) { return !!(fs && (fs.totalWins || 0) >= 12); }
    }
  ];

  var GEAR_MAP = {};
  GEAR.forEach(function (g) { GEAR_MAP[g.id] = g; });

  var MOVE_MAP = {};
  MOVES.forEach(function (m) { MOVE_MAP[m.id] = m; });

  function getGear(id) {
    return (id && GEAR_MAP[id]) || null;
  }

  function getMove(id) {
    return (id && MOVE_MAP[id]) || null;
  }

  function ensureFightArrays(state) {
    if (!state.fight || typeof state.fight !== 'object') state.fight = {};
    if (!Array.isArray(state.fight.unlockedMoves)) state.fight.unlockedMoves = ['jab_cross'];
    if (!Array.isArray(state.fight.unlockedGear)) state.fight.unlockedGear = [];
    if (!state.fight.equipped || typeof state.fight.equipped !== 'object') {
      state.fight.equipped = { gloves: null, headband: null, trunks: null, belt: null, aura: null };
    }
    return state.fight;
  }

  function lootChance(combo, clean) {
    return Math.min(0.35, 0.10 + 0.02 * Math.min(combo || 0, 10) + (clean ? 0.03 : 0));
  }

  function rollLoot(state, opts) {
    opts = opts || {};
    if (opts.correct === false) return null;
    var rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    var chance = lootChance(opts.combo || 0, !!opts.clean);
    if (rng() >= chance) return null;

    var fs = ensureFightArrays(state);
    var availMoves = MOVES.filter(function (m) {
      return m.rarity === 'epic' && !m.opponentId && fs.unlockedMoves.indexOf(m.id) < 0;
    });
    var availGear = GEAR.filter(function (g) {
      return g.source === 'loot' && fs.unlockedGear.indexOf(g.id) < 0;
    });

    var tier = rng();
    var drop;
    if (tier < 0.08 && availMoves.length) {
      var m = availMoves[Math.floor(rng() * availMoves.length)];
      fs.unlockedMoves.push(m.id);
      drop = { type: 'move', item: m, label: m.name + ' (Epic Move)' };
    } else if (tier < 0.35 && availGear.length) {
      var g = availGear[Math.floor(rng() * availGear.length)];
      fs.unlockedGear.push(g.id);
      drop = { type: 'gear', item: g, label: g.name };
    } else {
      var xp = 5 + Math.floor(rng() * 11);
      state.xp = (state.xp || 0) + xp;
      drop = { type: 'xp', xp: xp, label: '+' + xp + ' XP Crate' };
    }

    fs.lootDrops = (fs.lootDrops || 0) + 1;
    fs.lastLoot = drop;
    return drop;
  }

  function equip(state, gearId) {
    var gear = getGear(gearId);
    if (!gear || !state) return null;
    var fs = ensureFightArrays(state);
    fs.equipped[gear.slot] = gear.id;
    return gear;
  }

  function getEquipped(state) {
    var eq = (state && state.fight && state.fight.equipped) || {};
    var out = {};
    SLOTS.forEach(function (slot) {
      out[slot] = eq[slot] ? getGear(eq[slot]) : null;
    });
    return out;
  }

  return {
    SLOTS: SLOTS,
    GEAR: GEAR,
    MOVES: MOVES,
    MILESTONES: MILESTONES,
    getGear: getGear,
    getMove: getMove,
    lootChance: lootChance,
    rollLoot: rollLoot,
    equip: equip,
    getEquipped: getEquipped
  };
});
