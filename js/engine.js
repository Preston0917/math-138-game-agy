/* MATH 138 — Deterministic Problem Engine
 * Classic IIFE attaching window.M138Engine + Node module.exports.
 * Note: Loads before steps.js / exam-patterns.js in index.html, so resolves them lazily.
 */
(function (root) {
  'use strict';

  var TOPIC_IDS = [
    'chain', 'relrates', 'shapes', 'maxmin', 'optim', 'lhop',
    'lim', 'liminf', 'prodquot', 'posvel', 'implicit', 'trig',
    'logder', 'antider', 'riemann', 'defint', 'power'
  ];

  var MOCK_BLUEPRINT = [
    'lim', 'liminf', 'power', 'prodquot', 'chain',
    'implicit', 'relrates', 'shapes', 'optim', 'defint'
  ];

  var SURVEY_LEVELS = [1, 2, 2, 2, 2, 3, 3, 2, 3, 2];

  var OPPONENT_TOPICS_FALLBACK = {
    chain: ['chain', 'prodquot', 'implicit', 'trig', 'logder', 'power'],
    relrates: ['relrates', 'posvel'],
    signchart: ['shapes', 'maxmin'],
    optim: ['optim'],
    lhop: ['lhop'],
    limits: ['lim', 'liminf'],
    integrals: ['antider', 'riemann', 'defint'],
    mock: MOCK_BLUEPRINT
  };

  function hashSeed(seed) {
    if (typeof seed === 'number' && Number.isFinite(seed)) {
      return (seed >>> 0) || 1380138;
    }
    var s = String(seed == null ? (Date.now() ^ Math.floor(Math.random() * 1e9)) : seed);
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h || 1380138;
  }

  /* Mulberry32 deterministic PRNG */
  function seedRng(seed) {
    var a = hashSeed(seed);
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getStepsMod() {
    if (root && root.M138Steps) return root.M138Steps;
    if (typeof require === 'function') {
      try { return require('./steps.js'); } catch (e) { /* ignore */ }
    }
    return null;
  }

  function getExamMod() {
    if (root && root.M138ExamPatterns) return root.M138ExamPatterns;
    if (typeof require === 'function') {
      try { return require('./exam-patterns.js'); } catch (e) { /* ignore */ }
    }
    return null;
  }

  function getFightMod() {
    if (root && root.M138Fight) return root.M138Fight;
    if (typeof require === 'function') {
      try { return require('./fight.js'); } catch (e) { /* ignore */ }
    }
    return null;
  }

  function isValidTopic(topic) {
    return TOPIC_IDS.indexOf(topic) !== -1;
  }

  function generate(topic, level, seed) {
    var t = isValidTopic(topic) ? topic : 'chain';
    var lvl = (level === 1 || level === 2 || level === 3) ? level : 2;
    var rng = seedRng(seed);

    // 25% chance to surface a targeted exam-pattern drill for this topic
    var examMod = getExamMod();
    if (examMod && typeof examMod.byTopic === 'function' && rng() < 0.25) {
      var patterns = examMod.byTopic(t);
      if (patterns && patterns.length) {
        var matching = patterns.filter(function (p) { return p.level === lvl; });
        var pool = matching.length ? matching : patterns;
        return pool[Math.floor(rng() * pool.length)];
      }
    }

    var stepsMod = getStepsMod();
    if (!stepsMod || typeof stepsMod.buildSteps !== 'function') {
      throw new Error('M138Engine: M138Steps is not loaded');
    }
    return stepsMod.buildSteps(t, lvl, rng);
  }

  function generateForOpponent(opponentId, level, seed) {
    var rng = seedRng(seed);
    var fightMod = getFightMod();
    var topics = null;

    if (fightMod && typeof fightMod.getOpponent === 'function') {
      var opp = fightMod.getOpponent(opponentId);
      if (opp && Array.isArray(opp.topics) && opp.topics.length) {
        topics = opp.topics;
      }
    }
    if (!topics) {
      topics = OPPONENT_TOPICS_FALLBACK[opponentId] || TOPIC_IDS;
    }

    var chosenTopic = topics[Math.floor(rng() * topics.length)];
    var subSeed = Math.floor(rng() * 1e9) + 1;
    var lvl = (level === 1 || level === 2 || level === 3) ? level : (1 + Math.floor(rng() * 3));
    return generate(chosenTopic, lvl, subSeed);
  }

  function generateSurvey(seed) {
    var fightMod = getFightMod();
    var blueprint = (fightMod && Array.isArray(fightMod.MOCK_BLUEPRINT) && fightMod.MOCK_BLUEPRINT.length === 10)
      ? fightMod.MOCK_BLUEPRINT
      : MOCK_BLUEPRINT;
    var baseRng = seedRng(seed == null ? 20261216 : seed);
    var problems = [];
    for (var i = 0; i < blueprint.length; i++) {
      var subSeed = Math.floor(baseRng() * 1e9) + i + 1;
      problems.push(generate(blueprint[i], SURVEY_LEVELS[i] || 2, subSeed));
    }
    return problems;
  }

  function listTopics() {
    return TOPIC_IDS.slice();
  }

  var api = {
    seedRng: seedRng,
    generate: generate,
    generateForOpponent: generateForOpponent,
    generateSurvey: generateSurvey,
    listTopics: listTopics
  };

  if (typeof root !== 'undefined') root.M138Engine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
