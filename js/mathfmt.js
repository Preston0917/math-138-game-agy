/* MATH 138 Offline Math Formatter (zero CDN, XSS-safe).
   Browser global: window.M138Fmt | Node: module.exports */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.M138Fmt = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  function esc(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function plainText(s) {
    return esc(s).replace(/(^|[\s(\[,=:+])-(?=[\d.(√πx])/g, '$1\u2212');
  }

  var SYM_HTML = {
    to: '\u2192', rightarrow: '\u2192', Rightarrow: '\u21D2',
    leftarrow: '\u2190', Leftarrow: '\u21D0', leftrightarrow: '\u2194', Leftrightarrow: '\u21D4',
    infty: '\u221E', pi: '\u03C0', cdot: '\u00B7', times: '\u00D7',
    pm: '\u00B1', mp: '\u2213', le: '\u2264', leq: '\u2264', ge: '\u2265', geq: '\u2265',
    ne: '\u2260', neq: '\u2260', approx: '\u2248', equiv: '\u2261', sim: '\u223C',
    Delta: '\u0394', delta: '\u03B4', theta: '\u03B8', alpha: '\u03B1', beta: '\u03B2',
    gamma: '\u03B3', lambda: '\u03BB', sigma: '\u03C3', omega: '\u03C9',
    sum: '\u2211', prod: '\u220F', partial: '\u2202', nabla: '\u2207',
    prime: '\u2032', quad: '\u2003', qquad: '\u2003\u2003',
    lt: '&lt;', gt: '&gt;', cup: '\u222A', cap: '\u2229',
    'in': '\u2208', notin: '\u2209', subset: '\u2282', emptyset: '\u2205',
    forall: '\u2200', exists: '\u2203', dots: '\u2026', ldots: '\u2026', cdots: '\u22EF',
    circ: '\u2218', degree: '\u00B0'
  };

  var SYM_PLAIN = {};
  Object.keys(SYM_HTML).forEach(function (k) { SYM_PLAIN[k] = SYM_HTML[k]; });
  SYM_PLAIN.lt = '<';
  SYM_PLAIN.gt = '>';
  SYM_PLAIN.quad = '  ';
  SYM_PLAIN.qquad = '    ';

  var FUN_LIST = [
    'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh',
    'sin', 'cos', 'tan', 'sec', 'csc', 'cot',
    'log', 'exp', 'max', 'min', 'lim', 'det', 'sgn', 'ln'
  ];
  var FUN = {};
  FUN_LIST.forEach(function (f) { FUN[f] = 1; });

  var SUP_MAP = {
    '0': '\u2070', '1': '\u00B9', '2': '\u00B2', '3': '\u00B3', '4': '\u2074',
    '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079',
    '+': '\u207A', '-': '\u207B', '\u2212': '\u207B', '(': '\u207D', ')': '\u207E', 'n': '\u207F'
  };

  function toUnicodeSup(str) {
    if (!str || str.length > 6) return null;
    var out = '';
    for (var i = 0; i < str.length; i++) {
      var ch = SUP_MAP[str[i]];
      if (!ch) return null;
      out += ch;
    }
    return out;
  }

  function Parser(src) {
    this.s = src;
    this.i = 0;
  }

  Parser.prototype.skipSpaces = function () {
    while (this.i < this.s.length && this.s[this.i] === ' ') this.i++;
  };

  Parser.prototype.readBalanced = function (openCh, closeCh) {
    var s = this.s;
    var depth = 0;
    var start = this.i + 1;
    var j = this.i;
    for (; j < s.length; j++) {
      if (s[j] === '\\' && j + 1 < s.length) { j++; continue; }
      if (s[j] === openCh) depth++;
      else if (s[j] === closeCh) {
        depth--;
        if (depth === 0) {
          this.i = j + 1;
          return s.slice(start, j);
        }
      }
    }
    this.i = s.length;
    return s.slice(start);
  };

  Parser.prototype.groupRaw = function (allowParen) {
    var s = this.s;
    this.skipSpaces();
    if (this.i >= s.length) return '';
    if (s[this.i] === '{') return this.readBalanced('{', '}');
    if (allowParen && s[this.i] === '(') return this.readBalanced('(', ')');
    if (s[this.i] === '\\') {
      var m = /^\\([a-zA-Z]+|.)/.exec(s.slice(this.i));
      if (m) {
        this.i += m[0].length;
        return m[0];
      }
    }
    return s[this.i++] || '';
  };

  function atomHtml(c) {
    if (/[a-zA-Z]/.test(c)) return '<i>' + c + '</i>';
    if (c === '-') return '\u2212';
    if (c === "'") return '\u2032';
    if (c === '*') return '\u00B7';
    return esc(c);
  }

  function mathHtml(src) {
    var p = new Parser(src);
    var out = '';
    while (p.i < src.length) {
      var c = src[p.i];
      if (c === '\\') {
        var m = /^\\([a-zA-Z]+|.)/.exec(src.slice(p.i));
        if (!m) { p.i++; continue; }
        p.i += m[0].length;
        var cmd = m[1];
        if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
          var a = mathHtml(p.groupRaw(false));
          var b = mathHtml(p.groupRaw(false));
          out += '<span class="mf"><span class="mfn">' + a + '</span><span class="mfd">' + b + '</span></span>';
        } else if (cmd === 'sqrt') {
          p.skipSpaces();
          var idx = '';
          if (src[p.i] === '[') idx = mathHtml(p.readBalanced('[', ']'));
          var body = mathHtml(p.groupRaw(false));
          out += '<span class="ms">' + (idx ? '<sup class="msi">' + idx + '</sup>' : '') +
            '<span class="msr">\u221A</span><span class="msb">' + body + '</span></span>';
        } else if (cmd === 'int') {
          var lo = '', hi = '';
          for (var t = 0; t < 2; t++) {
            p.skipSpaces();
            if (src[p.i] === '_') { p.i++; lo = mathHtml(p.groupRaw(true)); }
            else if (src[p.i] === '^') { p.i++; hi = mathHtml(p.groupRaw(true)); }
          }
          out += (lo || hi)
            ? '<span class="mi"><span class="mis">\u222B</span><span class="mil"><span>' + hi + '</span><span>' + lo + '</span></span></span>'
            : '<span class="mis">\u222B</span>';
        } else if (cmd === 'lim') {
          var under = '';
          p.skipSpaces();
          if (src[p.i] === '_') { p.i++; under = mathHtml(p.groupRaw(true)); }
          out += '<span class="ml"><span>lim</span><span class="mll">' + under + '</span></span>';
        } else if (cmd === 'left' || cmd === 'right') {
          p.skipSpaces();
          if (src[p.i] === '.') p.i++;
        } else if (cmd === ',' || cmd === ';') {
          out += '\u2009';
        } else if (cmd === ' ') {
          out += ' ';
        } else if (cmd === '\\') {
          out += '<br>';
        } else if (cmd === '{' || cmd === '}' || cmd === '%' || cmd === '$') {
          out += esc(cmd);
        } else if (cmd === '|') {
          out += '\u2016';
        } else if (cmd === 'text' || cmd === 'mathrm' || cmd === 'operatorname') {
          out += '<span class="mt">' + mathHtml(p.groupRaw(false)).replace(/<\/?i>/g, '') + '</span>';
        } else if (FUN[cmd]) {
          out += '<span class="mt">' + cmd + '</span>';
        } else if (SYM_HTML[cmd]) {
          out += SYM_HTML[cmd];
        } else {
          out += esc(cmd);
        }
      } else if (c === '^') {
        p.i++;
        out += '<sup>' + mathHtml(p.groupRaw(true)) + '</sup>';
      } else if (c === '_') {
        p.i++;
        out += '<sub>' + mathHtml(p.groupRaw(true)) + '</sub>';
      } else if (c === '{') {
        out += mathHtml(p.readBalanced('{', '}'));
      } else if (/[a-zA-Z]/.test(c)) {
        var run = /^[a-zA-Z]+/.exec(src.slice(p.i))[0];
        var matchedFn = null;
        for (var fi = 0; fi < FUN_LIST.length; fi++) {
          var fn = FUN_LIST[fi];
          if (run === fn || (run.indexOf(fn) === 0 && fn.length >= 2)) {
            matchedFn = fn;
            break;
          }
        }
        if (matchedFn) {
          out += '<span class="mt">' + matchedFn + '</span>';
          p.i += matchedFn.length;
        } else {
          out += '<i>' + c + '</i>';
          p.i++;
        }
      } else {
        out += atomHtml(c);
        p.i++;
      }
    }
    return out;
  }

  function mathPlain(src) {
    var p = new Parser(src);
    var out = '';
    while (p.i < src.length) {
      var c = src[p.i];
      if (c === '\\') {
        var m = /^\\([a-zA-Z]+|.)/.exec(src.slice(p.i));
        if (!m) { p.i++; continue; }
        p.i += m[0].length;
        var cmd = m[1];
        if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
          var a = mathPlain(p.groupRaw(false));
          var b = mathPlain(p.groupRaw(false));
          var aWrap = /^[a-zA-Z0-9\u03C0]+$/.test(a) ? a : '(' + a + ')';
          var bWrap = /^[a-zA-Z0-9\u03C0]+$/.test(b) ? b : '(' + b + ')';
          out += aWrap + '/' + bWrap;
        } else if (cmd === 'sqrt') {
          p.skipSpaces();
          var idx = '';
          if (src[p.i] === '[') idx = mathPlain(p.readBalanced('[', ']'));
          var body = mathPlain(p.groupRaw(false));
          var prefix = idx ? (toUnicodeSup(idx) || idx) : '';
          out += prefix + '\u221A' + (body.length === 1 ? body : '(' + body + ')');
        } else if (cmd === 'int') {
          var lo = '', hi = '';
          for (var t = 0; t < 2; t++) {
            p.skipSpaces();
            if (src[p.i] === '_') { p.i++; lo = mathPlain(p.groupRaw(true)); }
            else if (src[p.i] === '^') { p.i++; hi = mathPlain(p.groupRaw(true)); }
          }
          out += '\u222B' + (lo || hi ? '[' + lo + ' to ' + hi + '] ' : '');
        } else if (cmd === 'lim') {
          var under = '';
          p.skipSpaces();
          if (src[p.i] === '_') { p.i++; under = mathPlain(p.groupRaw(true)); }
          out += 'lim' + (under ? '(' + under + ') ' : '');
        } else if (cmd === 'left' || cmd === 'right') {
          p.skipSpaces();
          if (src[p.i] === '.') p.i++;
        } else if (cmd === ',' || cmd === ';' || cmd === ' ') {
          out += ' ';
        } else if (cmd === '\\') {
          out += '\n';
        } else if (cmd === '{' || cmd === '}' || cmd === '%' || cmd === '$') {
          out += cmd;
        } else if (cmd === '|') {
          out += '\u2016';
        } else if (cmd === 'text' || cmd === 'mathrm' || cmd === 'operatorname') {
          out += mathPlain(p.groupRaw(false));
        } else if (FUN[cmd]) {
          out += cmd;
        } else if (SYM_PLAIN[cmd]) {
          out += SYM_PLAIN[cmd];
        } else {
          out += cmd;
        }
      } else if (c === '^') {
        p.i++;
        var sup = mathPlain(p.groupRaw(true));
        var uni = toUnicodeSup(sup);
        out += uni || ('^(' + sup + ')');
      } else if (c === '_') {
        p.i++;
        var sub = mathPlain(p.groupRaw(true));
        out += '_' + (sub.length === 1 ? sub : '(' + sub + ')');
      } else if (c === '{') {
        out += mathPlain(p.readBalanced('{', '}'));
      } else if (c === '-') {
        out += '\u2212';
        p.i++;
      } else if (c === "'") {
        out += '\u2032';
        p.i++;
      } else if (c === '*') {
        out += '\u00B7';
        p.i++;
      } else {
        out += c;
        p.i++;
      }
    }
    return out;
  }

  function renderInline(text) {
    var s = String(text);
    var out = '';
    var i = 0;
    while (i < s.length) {
      var a = s.indexOf('$', i);
      if (a < 0) {
        out += plainText(s.slice(i));
        break;
      }
      var isDisplay = s[a + 1] === '$';
      var delimLen = isDisplay ? 2 : 1;
      var b = isDisplay ? s.indexOf('$$', a + 2) : s.indexOf('$', a + 1);
      if (b < 0) {
        out += plainText(s.slice(i));
        break;
      }
      out += plainText(s.slice(i, a)) +
        '<span class="m' + (isDisplay ? ' m-block' : '') + '">' +
        mathHtml(s.slice(a + delimLen, b)) +
        '</span>';
      i = b + delimLen;
    }
    return out;
  }

  function render(text) {
    var src = String(text === undefined || text === null ? '' : text);
    if (/(^|\n)\s*\|/.test(src)) {
      var lines = src.split('\n');
      var html = '';
      var rows = [];
      var flush = function () {
        if (!rows.length) return;
        html += '<table class="mdt">' + rows.map(function (r, rowIdx) {
          return '<tr>' + r.map(function (cell, colIdx) {
            var tag = (rowIdx === 0 || colIdx === 0) ? 'th' : 'td';
            return '<' + tag + '>' + renderInline(cell.trim()) + '</' + tag + '>';
          }).join('') + '</tr>';
        }).join('') + '</table>';
        rows = [];
      };
      lines.forEach(function (ln, idx) {
        if (/^\s*\|/.test(ln)) {
          if (!/^\s*\|[\s|:-]+\|\s*$/.test(ln)) {
            rows.push(ln.trim().replace(/^\||\|$/g, '').split('|'));
          }
        } else {
          flush();
          html += (idx && html ? ' ' : '') + renderInline(ln);
        }
      });
      flush();
      return html;
    }
    return renderInline(src);
  }

  function renderPlain(text) {
    var s = String(text === undefined || text === null ? '' : text);
    var out = '';
    var i = 0;
    while (i < s.length) {
      var a = s.indexOf('$', i);
      if (a < 0) {
        out += s.slice(i);
        break;
      }
      var isDisplay = s[a + 1] === '$';
      var delimLen = isDisplay ? 2 : 1;
      var b = isDisplay ? s.indexOf('$$', a + 2) : s.indexOf('$', a + 1);
      if (b < 0) {
        out += s.slice(i);
        break;
      }
      out += s.slice(i, a) + mathPlain(s.slice(a + delimLen, b));
      i = b + delimLen;
    }
    return out;
  }

  return {
    render: render,
    renderPlain: renderPlain,
    strip: renderPlain,
    esc: esc
  };
});
