/* MATH 138 Cartographer's Mistake Notebook (Zero-PII study log & Markdown export).
   Browser global: window.M138Notebook | Node: module.exports */
(function (root, factory) {
  'use strict';
  var core = (root && root.M138Core) || (typeof require === 'function' ? require('./core.js') : null);
  var fmt = (root && root.M138Fmt) || (typeof require === 'function' ? require('./mathfmt.js') : null);
  var api = factory(core, fmt);
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.M138Notebook = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (Core, Fmt) {
  'use strict';

  var MAX_ENTRIES = 150;
  var seq = 0;

  function ensureNotebook(state) {
    if (!state || typeof state !== 'object') return [];
    if (!Array.isArray(state.notebook)) state.notebook = [];
    if (state.notebook.length > MAX_ENTRIES) {
      state.notebook = state.notebook.slice(0, MAX_ENTRIES);
    }
    return state.notebook;
  }

  function addMistake(state, opts) {
    opts = opts || {};
    var nb = ensureNotebook(state);
    var date = Core ? Core.todayKey(opts.now) : new Date().toISOString().slice(0, 10);
    var entry = {
      id: 'nb_' + Date.now().toString(36) + '_' + (++seq),
      date: date,
      topic: opts.topic || 'general',
      problemId: opts.problemId || null,
      title: opts.title || '',
      prompt: opts.prompt || '',
      stepPrompt: opts.stepPrompt || '',
      userAnswer: opts.userAnswer !== undefined && opts.userAnswer !== null ? String(opts.userAnswer) : '',
      expected: opts.expected !== undefined && opts.expected !== null ? String(opts.expected) : '',
      trap: opts.trap || '',
      explain: opts.explain || '',
      workedSteps: Array.isArray(opts.workedSteps) ? opts.workedSteps.slice() : [],
      resolved: false
    };
    nb.unshift(entry);
    if (nb.length > MAX_ENTRIES) {
      nb.length = MAX_ENTRIES;
    }
    return entry;
  }

  function listMistakes(state, filter) {
    filter = filter || {};
    var nb = ensureNotebook(state);
    return nb.filter(function (e) {
      if (filter.topic && e.topic !== filter.topic) return false;
      if (typeof filter.resolved === 'boolean' && !!e.resolved !== filter.resolved) return false;
      return true;
    });
  }

  function markResolved(state, entryId) {
    var nb = ensureNotebook(state);
    for (var i = 0; i < nb.length; i++) {
      if (nb[i].id === entryId) {
        nb[i].resolved = true;
        return true;
      }
    }
    return false;
  }

  function clearResolved(state) {
    var nb = ensureNotebook(state);
    var before = nb.length;
    state.notebook = nb.filter(function (e) { return !e.resolved; });
    return before - state.notebook.length;
  }

  function cleanText(str) {
    if (!str) return '';
    return Fmt && typeof Fmt.renderPlain === 'function' ? Fmt.renderPlain(str) : String(str);
  }

  function topicLabel(topicId) {
    if (Core && Core.TOPIC_MAP && Core.TOPIC_MAP[topicId]) {
      var t = Core.TOPIC_MAP[topicId];
      return t.name + ' (Section ' + t.section + ')';
    }
    return topicId;
  }

  function exportMarkdown(state) {
    var nb = ensureNotebook(state);
    var lines = ['# MATH 138 Mistake Notebook — Study Sheet', ''];

    if (!nb.length) {
      lines.push('No logged mistakes yet. Missed steps will appear here with traps and worked solutions.');
      return lines.join('\n');
    }

    var open = nb.filter(function (e) { return !e.resolved; });
    var resolved = nb.filter(function (e) { return !!e.resolved; });
    lines.push('Summary: ' + open.length + ' open, ' + resolved.length + ' resolved (' + nb.length + ' total).', '');

    // Group entries by topic (open entries first within each topic)
    var byTopic = {};
    var order = [];
    nb.forEach(function (e) {
      if (!byTopic[e.topic]) {
        byTopic[e.topic] = [];
        order.push(e.topic);
      }
      byTopic[e.topic].push(e);
    });

    order.forEach(function (topicId) {
      lines.push('## ' + topicLabel(topicId), '');
      var items = byTopic[topicId].slice().sort(function (a, b) {
        return Number(!!a.resolved) - Number(!!b.resolved);
      });
      items.forEach(function (e, idx) {
        var status = e.resolved ? '[Resolved] ' : '';
        var heading = e.title ? cleanText(e.title) : ('Mistake ' + (idx + 1));
        lines.push('### ' + status + heading + (e.date ? ' (' + e.date + ')' : ''));
        if (e.prompt) lines.push('- **Problem:** ' + cleanText(e.prompt));
        if (e.stepPrompt) lines.push('- **Step:** ' + cleanText(e.stepPrompt));
        if (e.userAnswer !== '') lines.push('- **Your answer:** `' + cleanText(e.userAnswer) + '`');
        if (e.expected !== '') lines.push('- **Expected:** `' + cleanText(e.expected) + '`');
        if (e.trap) lines.push('- **Watch out (trap):** ' + cleanText(e.trap));
        if (e.explain) lines.push('- **Why:** ' + cleanText(e.explain));
        if (e.workedSteps && e.workedSteps.length) {
          lines.push('- **Worked steps:**');
          e.workedSteps.forEach(function (ws, wi) {
            lines.push('  ' + (wi + 1) + '. ' + cleanText(ws));
          });
        }
        lines.push('');
      });
    });

    return lines.join('\n').trim() + '\n';
  }

  return {
    MAX_ENTRIES: MAX_ENTRIES,
    ensureNotebook: ensureNotebook,
    addMistake: addMistake,
    listMistakes: listMistakes,
    markResolved: markResolved,
    clearResolved: clearResolved,
    exportMarkdown: exportMarkdown
  };
});
