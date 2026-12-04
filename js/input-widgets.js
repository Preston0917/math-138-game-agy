/* js/input-widgets.js — Interactive Math Input Widgets & Coordinate Graph Renderer
 * Exposes window.M138Widgets (+ CommonJS module.exports for Node tests).
 * Supports:
 *   - mc: large 50px+ touch targets with 1–4 keycaps & instant feedback
 *   - num / dec: live math preview + 4x4 on-screen .numpad (inputmode="none" in Fight mode)
 *                + prominent #pikey (π) button when step.allowPi || step.kind === 'dec'
 *                + full Mac physical keyboard typing
 *   - table: per-cell sign charts (−/0/+/DNE), option pickers, & Riemann numeric tables
 *            wired to shared numpad/keyboard with per-cell green/red status
 *   - plot: interactive SVG coordinate grid for 'points' (tap/snap-to-0.5) & 'regions' (↗/↘, ∪/∩)
 *   - renderPromptGraph(containerEl, graphSpec): crisp SVG coordinate graphs (holes, dots, asymptotes)
 */
(function (root) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  function fmtHtml(str) {
    if (root && root.M138Fmt && typeof root.M138Fmt.render === 'function') {
      return root.M138Fmt.render(str == null ? '' : String(str));
    }
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function svgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        el.setAttribute(k, String(attrs[k]));
      });
    }
    return el;
  }

  function checkSingleTableCell(cell, val) {
    if (val == null || String(val).trim() === '') return false;
    var s = String(val).trim().replace(/\u2212/g, '-');
    var ans = cell.answer != null ? String(cell.answer).trim().replace(/\u2212/g, '-') : '';
    if (cell.kind === 'sign' || cell.kind === 'pick') {
      return s.toLowerCase() === ans.toLowerCase();
    }
    if (cell.kind === 'num') {
      var core = root && root.M138Core;
      if (core && typeof core.parseMathValue === 'function') {
        var u = core.parseMathValue(s);
        var e = core.parseMathValue(ans);
        if (isFinite(u) && isFinite(e)) {
          var tol = cell.tol != null ? Number(cell.tol) : 0.02;
          return Math.abs(u - e) <= tol;
        }
      }
      return s.toLowerCase() === ans.toLowerCase();
    }
    return true;
  }

  function prettyPreview(expr) {
    if (!expr) return '';
    var s = String(expr).replace(/\*/g, '·');
    if (root && root.M138Fmt && typeof root.M138Fmt.render === 'function') {
      // Turn simple a/b into \frac{a}{b} for pretty preview
      var m = s.match(/^(-?[0-9a-zA-Zπ]+)\/([0-9a-zA-Zπ]+)$/);
      var tex = m ? ('\\frac{' + m[1].replace(/π/g, '\\pi') + '}{' + m[2].replace(/π/g, '\\pi') + '}')
                  : s.replace(/π/g, '\\pi');
      return root.M138Fmt.render('$' + tex + '$');
    }
    return s;
  }

  /* =========================================================================
   * Shared SVG Coordinate Plane Helper (used by renderPromptGraph & plot)
   * ========================================================================= */
  function buildCoordSvg(spec, opts) {
    opts = opts || {};
    var W = opts.width || 360;
    var H = opts.height || 210;
    var padL = 34, padR = 14, padT = 14, padB = 26;
    var xMin = spec.xMin != null ? Number(spec.xMin) : -5;
    var xMax = spec.xMax != null ? Number(spec.xMax) : 5;
    var yMin = spec.yMin != null ? Number(spec.yMin) : -5;
    var yMax = spec.yMax != null ? Number(spec.yMax) : 5;
    if (xMax <= xMin) xMax = xMin + 2;
    if (yMax <= yMin) yMax = yMin + 2;

    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    function toX(x) { return padL + ((x - xMin) / (xMax - xMin)) * plotW; }
    function toY(y) { return padT + ((yMax - y) / (yMax - yMin)) * plotH; }
    function fromX(px) { return xMin + ((px - padL) / plotW) * (xMax - xMin); }
    function fromY(py) { return yMax - ((py - padT) / plotH) * (yMax - yMin); }

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      class: opts.className || 'prompt-graph-svg',
      role: 'img',
      'aria-label': opts.ariaLabel || 'Coordinate graph'
    });

    // Background rect
    svg.appendChild(svgEl('rect', { x: padL, y: padT, width: plotW, height: plotH, fill: '#0b1324', rx: 4 }));

    // Choose clean integer tick step
    var xSpan = xMax - xMin;
    var ySpan = yMax - yMin;
    var xStep = xSpan > 14 ? 2 : 1;
    var yStep = ySpan > 14 ? 2 : 1;

    // Grid lines & tick labels
    var gridG = svgEl('g', { stroke: 'rgba(148,163,184,0.16)', 'stroke-width': 1 });
    var tickG = svgEl('g', { fill: '#94a3b8', 'font-size': 10, 'font-family': 'system-ui, sans-serif' });

    for (var gx = Math.ceil(xMin / xStep) * xStep; gx <= xMax + 1e-6; gx += xStep) {
      var px = toX(gx);
      gridG.appendChild(svgEl('line', { x1: px, y1: padT, x2: px, y2: padT + plotH }));
      if (Math.abs(gx) > 1e-6 || (yMin > 0 || yMax < 0)) {
        var tx = svgEl('text', { x: px, y: H - 8, 'text-anchor': 'middle' });
        tx.textContent = String(Math.round(gx * 100) / 100);
        tickG.appendChild(tx);
      }
    }
    for (var gy = Math.ceil(yMin / yStep) * yStep; gy <= yMax + 1e-6; gy += yStep) {
      var py = toY(gy);
      gridG.appendChild(svgEl('line', { x1: padL, y1: py, x2: padL + plotW, y2: py }));
      if (Math.abs(gy) > 1e-6 || (xMin > 0 || xMax < 0)) {
        var ty = svgEl('text', { x: padL - 6, y: py + 3.5, 'text-anchor': 'end' });
        ty.textContent = String(Math.round(gy * 100) / 100);
        tickG.appendChild(ty);
      }
    }
    svg.appendChild(gridG);
    svg.appendChild(tickG);

    // Axes (x=0, y=0 if in range)
    var axesG = svgEl('g', { stroke: '#cbd5e1', 'stroke-width': 1.6 });
    if (yMin <= 0 && yMax >= 0) {
      var y0 = toY(0);
      axesG.appendChild(svgEl('line', { x1: padL, y1: y0, x2: padL + plotW, y2: y0 }));
      var xl = svgEl('text', { x: padL + plotW - 4, y: y0 - 5, fill: '#cbd5e1', stroke: 'none', 'font-size': 11, 'font-weight': 700, 'text-anchor': 'end' });
      xl.textContent = 'x';
      axesG.appendChild(xl);
    }
    if (xMin <= 0 && xMax >= 0) {
      var x0 = toX(0);
      axesG.appendChild(svgEl('line', { x1: x0, y1: padT, x2: x0, y2: padT + plotH }));
      var yl = svgEl('text', { x: x0 + 6, y: padT + 11, fill: '#cbd5e1', stroke: 'none', 'font-size': 11, 'font-weight': 700 });
      yl.textContent = 'y';
      axesG.appendChild(yl);
    }
    svg.appendChild(axesG);

    // Clip path for curves inside plot box
    var clipId = 'm138clip_' + Math.random().toString(36).slice(2, 9);
    var defs = svgEl('defs');
    var cp = svgEl('clipPath', { id: clipId });
    cp.appendChild(svgEl('rect', { x: padL, y: padT, width: plotW, height: plotH }));
    defs.appendChild(cp);
    svg.appendChild(defs);

    var plotG = svgEl('g', { 'clip-path': 'url(#' + clipId + ')' });

    // Asymptotes
    if (Array.isArray(spec.asymptotes)) {
      spec.asymptotes.forEach(function (a) {
        if (a.type === 'v') {
          var ax = toX(a.val);
          plotG.appendChild(svgEl('line', {
            x1: ax, y1: padT, x2: ax, y2: padT + plotH,
            stroke: '#f59e0b', 'stroke-width': 1.6, 'stroke-dasharray': '5 4'
          }));
          if (a.label) {
            var lt = svgEl('text', { x: ax + 4, y: padT + 14, fill: '#fcd34d', 'font-size': 10, 'font-weight': 700 });
            lt.textContent = a.label;
            plotG.appendChild(lt);
          }
        } else if (a.type === 'h') {
          var ay = toY(a.val);
          plotG.appendChild(svgEl('line', {
            x1: padL, y1: ay, x2: padL + plotW, y2: ay,
            stroke: '#f59e0b', 'stroke-width': 1.6, 'stroke-dasharray': '5 4'
          }));
          if (a.label) {
            var ht = svgEl('text', { x: padL + 6, y: ay - 4, fill: '#fcd34d', 'font-size': 10, 'font-weight': 700 });
            ht.textContent = a.label;
            plotG.appendChild(ht);
          }
        }
      });
    }

    // Curves
    if (Array.isArray(spec.curves)) {
      var palette = ['#38bdf8', '#f472b6', '#34d399', '#fbbf24'];
      spec.curves.forEach(function (c, idx) {
        var pts = Array.isArray(c) ? c : (c && c.pts);
        if (!Array.isArray(pts) || pts.length < 2) return;
        var d = '';
        var penDown = false;
        for (var i = 0; i < pts.length; i++) {
          var pt = pts[i];
          if (!pt || pt[0] == null || pt[1] == null || !isFinite(pt[0]) || !isFinite(pt[1])) {
            penDown = false;
            continue;
          }
          var sx = toX(pt[0]).toFixed(1);
          var sy = toY(pt[1]).toFixed(1);
          d += (penDown ? ' L ' : ' M ') + sx + ' ' + sy;
          penDown = true;
        }
        if (d) {
          var attrs = {
            d: d.trim(),
            fill: 'none',
            stroke: (c && c.color) || palette[idx % palette.length],
            'stroke-width': 2.5,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round'
          };
          if (c && c.dashed) attrs['stroke-dasharray'] = '5 4';
          plotG.appendChild(svgEl('path', attrs));
        }
        if (c && c.label && pts.length) {
          var lastPt = pts[pts.length - 1];
          if (lastPt && isFinite(lastPt[0]) && isFinite(lastPt[1])) {
            var cl = svgEl('text', {
              x: Math.min(padL + plotW - 14, toX(lastPt[0]) + 4),
              y: Math.max(padT + 12, toY(lastPt[1]) - 5),
              fill: (c && c.color) || palette[idx % palette.length],
              'font-size': 11, 'font-weight': 700
            });
            cl.textContent = c.label;
            plotG.appendChild(cl);
          }
        }
      });
    }

    // Open holes
    if (Array.isArray(spec.holes)) {
      spec.holes.forEach(function (h) {
        if (!h || !isFinite(h[0]) || !isFinite(h[1])) return;
        plotG.appendChild(svgEl('circle', {
          cx: toX(h[0]), cy: toY(h[1]), r: 4.8,
          fill: '#0b1324', stroke: '#38bdf8', 'stroke-width': 2.4
        }));
      });
    }

    // Closed dots
    if (Array.isArray(spec.dots)) {
      spec.dots.forEach(function (d) {
        if (!d || !isFinite(d[0]) || !isFinite(d[1])) return;
        plotG.appendChild(svgEl('circle', {
          cx: toX(d[0]), cy: toY(d[1]), r: 4.5,
          fill: '#38bdf8', stroke: '#0f172a', 'stroke-width': 1.4
        }));
      });
    }

    svg.appendChild(plotG);

    return {
      svg: svg, plotG: plotG,
      W: W, H: H, padL: padL, padR: padR, padT: padT, padB: padB,
      plotW: plotW, plotH: plotH,
      xMin: xMin, xMax: xMax, yMin: yMin, yMax: yMax,
      toX: toX, toY: toY, fromX: fromX, fromY: fromY
    };
  }

  function renderPromptGraph(containerEl, graphSpec) {
    if (!containerEl || !graphSpec) return;
    containerEl.innerHTML = '';
    var g = buildCoordSvg(graphSpec, { width: 360, height: 196, className: 'prompt-graph-svg', ariaLabel: 'Function graph' });
    containerEl.appendChild(g.svg);
  }

  /* =========================================================================
   * Shared 4x4 On-Screen Numpad Builder
   * ========================================================================= */
  function buildNumpad(onKey) {
    var KEYS = [
      { k: '7', lbl: '7' }, { k: '8', lbl: '8' }, { k: '9', lbl: '9' }, { k: 'back', lbl: '⌫', cls: 'nk-op' },
      { k: '4', lbl: '4' }, { k: '5', lbl: '5' }, { k: '6', lbl: '6' }, { k: '/',    lbl: '/', cls: 'nk-op' },
      { k: '1', lbl: '1' }, { k: '2', lbl: '2' }, { k: '3', lbl: '3' }, { k: '-',    lbl: '−', cls: 'nk-op' },
      { k: '0', lbl: '0' }, { k: '.', lbl: '.' }, { k: 'clear', lbl: 'C', cls: 'nk-clear' }, { k: 'go', lbl: '✓', cls: 'nk-go' }
    ];
    var pad = document.createElement('div');
    pad.className = 'numpad';
    KEYS.forEach(function (item) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nk' + (item.cls ? ' ' + item.cls : '');
      btn.setAttribute('data-nk', item.k);
      btn.textContent = item.lbl;
      btn.addEventListener('click', function () { onKey(item.k); });
      pad.appendChild(btn);
    });
    return pad;
  }

  /* =========================================================================
   * Main Step Input Renderer
   * ========================================================================= */
  function renderStepInput(containerEl, step, opts) {
    opts = opts || {};
    var onSubmit = typeof opts.onSubmit === 'function' ? opts.onSubmit : function () {};
    var locked = false;
    containerEl.innerHTML = '';

    var kind = (step && step.kind) || 'mc';

    /* ------------------- 1. MULTIPLE CHOICE ('mc') ------------------- */
    if (kind === 'mc') {
      var list = document.createElement('div');
      list.className = 'mc-list';
      var choices = Array.isArray(step.choices) ? step.choices : [];
      var btns = [];

      choices.forEach(function (choice, idx) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'mc-btn';
        b.setAttribute('data-idx', String(idx));
        b.innerHTML =
          '<span class="mc-key">' + (idx + 1) + '</span>' +
          '<span class="mc-txt">' + fmtHtml(choice) + '</span>';
        b.addEventListener('click', function () {
          if (locked) return;
          onSubmit(idx, { display: choice });
        });
        btns.push(b);
        list.appendChild(b);
      });
      containerEl.appendChild(list);

      return {
        focus: function () { if (btns[0]) btns[0].focus(); },
        lock: function () { locked = true; btns.forEach(function (b) { b.disabled = true; }); },
        unlock: function () { locked = false; btns.forEach(function (b) { b.disabled = false; }); },
        setFeedback: function (info) {
          if (!info) return;
          btns.forEach(function (b, idx) {
            b.classList.remove('is-ok', 'is-bad');
            if (info.chosen === idx) {
              b.classList.add(info.ok ? 'is-ok' : 'is-bad');
            }
          });
        },
        reveal: function () {
          locked = true;
          var ansIdx = Number(step.answer);
          btns.forEach(function (b, idx) {
            b.disabled = true;
            if (idx === ansIdx) b.classList.add('is-ok');
          });
        },
        handleKey: function (e) {
          if (locked || !e) return false;
          var k = e.key;
          if (/^[1-9]$/.test(k)) {
            var idx = parseInt(k, 10) - 1;
            if (idx >= 0 && idx < btns.length) {
              e.preventDefault();
              btns[idx].click();
              return true;
            }
          }
          return false;
        },
        destroy: function () { containerEl.innerHTML = ''; }
      };
    }

    /* ------------------- 2. NUMERIC / DECIMAL ('num' | 'dec') ------------------- */
    if (kind === 'num' || kind === 'dec') {
      var val = '';
      var showPi = !!(step.allowPi || kind === 'dec');
      var ansStr = String(step.answer != null ? step.answer : '');
      var needDne = /dne/i.test(ansStr) || /does not exist/i.test(step.prompt || '');
      var needInf = /inf|∞/i.test(ansStr);
      var needSqrt = /sqrt/i.test(ansStr);

      var displayRow = document.createElement('div');
      displayRow.className = 'num-display-row';

      var disp = document.createElement('div');
      disp.className = 'num-display';
      disp.setAttribute('role', 'textbox');
      disp.setAttribute('aria-label', 'Math answer');
      disp.setAttribute('inputmode', 'none');
      disp.tabIndex = 0;

      var valSpan = document.createElement('span');
      valSpan.className = 'num-val';
      var prevSpan = document.createElement('span');
      prevSpan.className = 'num-preview';
      disp.appendChild(valSpan);
      disp.appendChild(prevSpan);
      displayRow.appendChild(disp);

      if (showPi) {
        var piBtn = document.createElement('button');
        piBtn.type = 'button';
        piBtn.id = 'pikey';
        piBtn.className = 'pi-key';
        piBtn.setAttribute('aria-label', 'Insert pi');
        piBtn.textContent = 'π';
        piBtn.addEventListener('click', function () {
          if (locked) return;
          pushToken('π');
        });
        displayRow.appendChild(piBtn);
      }
      containerEl.appendChild(displayRow);

      // Optional aux bar for DNE / ∞ / √ when relevant
      if (needDne || needInf || needSqrt) {
        var aux = document.createElement('div');
        aux.className = 'num-extra-bar';
        if (needSqrt) {
          var sb = document.createElement('button');
          sb.type = 'button'; sb.className = 'aux-key'; sb.textContent = '√( )';
          sb.addEventListener('click', function () { if (!locked) pushToken('sqrt('); });
          aux.appendChild(sb);
          var cb = document.createElement('button');
          cb.type = 'button'; cb.className = 'aux-key'; cb.textContent = ')';
          cb.addEventListener('click', function () { if (!locked) pushToken(')'); });
          aux.appendChild(cb);
        }
        if (needInf) {
          ['∞', '-∞'].forEach(function (sym) {
            var ib = document.createElement('button');
            ib.type = 'button'; ib.className = 'aux-key'; ib.textContent = sym;
            ib.addEventListener('click', function () {
              if (locked) return;
              val = sym === '∞' ? 'inf' : '-inf';
              renderVal();
            });
            aux.appendChild(ib);
          });
        }
        if (needDne) {
          var db = document.createElement('button');
          db.type = 'button'; db.className = 'aux-key'; db.textContent = 'DNE';
          db.addEventListener('click', function () {
            if (locked) return;
            val = 'DNE';
            renderVal();
          });
          aux.appendChild(db);
        }
        containerEl.appendChild(aux);
      }

      function renderVal() {
        disp.classList.remove('is-ok', 'is-bad');
        if (!val) {
          valSpan.innerHTML = '<span class="num-placeholder">Tap keypad or type answer…</span>';
          prevSpan.innerHTML = '';
        } else {
          valSpan.textContent = val;
          prevSpan.innerHTML = (/[\/π]/.test(val) || val.indexOf('sqrt') >= 0) ? prettyPreview(val) : '';
        }
      }

      function pushToken(tok) {
        if (val === 'DNE' || val === 'inf' || val === '-inf') val = '';
        if (tok === '-' && val === '') {
          val = '-';
        } else if (tok === '-') {
          // Toggle sign if leading, else append minus inside expression
          if (val[0] === '-') val = val.slice(1);
          else val = '-' + val;
        } else if (tok === '.' && val.split(/[\/]/).pop().indexOf('.') >= 0) {
          return;
        } else {
          if (val.length < 24) val += tok;
        }
        renderVal();
      }

      function handlePadKey(k) {
        if (locked) return;
        if (k === 'back') {
          val = val.slice(0, -1);
          renderVal();
        } else if (k === 'clear') {
          val = '';
          renderVal();
        } else if (k === 'go') {
          if (!val.trim()) return;
          onSubmit(val.trim(), { display: val.trim() });
        } else {
          pushToken(k);
        }
      }

      var pad = buildNumpad(handlePadKey);
      containerEl.appendChild(pad);
      renderVal();

      return {
        focus: function () { disp.focus(); },
        lock: function () {
          locked = true;
          containerEl.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
        },
        unlock: function () {
          locked = false;
          containerEl.querySelectorAll('button').forEach(function (b) { b.disabled = false; });
        },
        setFeedback: function (info) {
          if (!info) return;
          disp.classList.remove('is-ok', 'is-bad');
          disp.classList.add(info.ok ? 'is-ok' : 'is-bad');
        },
        reveal: function () {
          locked = true;
          val = String(step.answer != null ? step.answer : '');
          renderVal();
          disp.classList.add('is-ok');
          containerEl.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
        },
        handleKey: function (e) {
          if (locked || !e) return false;
          var k = e.key;
          if (/^[0-9]$/.test(k) || k === '.' || k === '/') {
            e.preventDefault(); pushToken(k); return true;
          }
          if (k === '-') {
            e.preventDefault(); pushToken('-'); return true;
          }
          if ((k === 'p' || k === 'P') && showPi) {
            e.preventDefault(); pushToken('π'); return true;
          }
          if (k === 'Backspace') {
            e.preventDefault(); handlePadKey('back'); return true;
          }
          if (k === 'Escape' || k === 'Delete') {
            e.preventDefault(); handlePadKey('clear'); return true;
          }
          if (k === 'Enter') {
            e.preventDefault(); handlePadKey('go'); return true;
          }
          return false;
        },
        destroy: function () { containerEl.innerHTML = ''; }
      };
    }

    /* ------------------- 3. INTERACTIVE TABLE ('table') ------------------- */
    if (kind === 'table') {
      var tblSpec = step.table || { headers: [], rows: [] };
      var editable = []; // { cell, btn, val, rIdx, cIdx }
      var activeIdx = 0;

      var wrap = document.createElement('div');
      wrap.className = 'table-wrap';
      var tableEl = document.createElement('table');
      tableEl.className = 'step-table';

      if (Array.isArray(tblSpec.headers) && tblSpec.headers.length) {
        var thead = document.createElement('thead');
        var hr = document.createElement('tr');
        tblSpec.headers.forEach(function (h) {
          var th = document.createElement('th');
          th.innerHTML = fmtHtml(h);
          hr.appendChild(th);
        });
        thead.appendChild(hr);
        tableEl.appendChild(thead);
      }

      var tbody = document.createElement('tbody');
      var hasNumCell = false;
      var hasSignCell = false;

      (tblSpec.rows || []).forEach(function (row, rIdx) {
        var tr = document.createElement('tr');
        if (row.label != null) {
          var ltd = document.createElement('td');
          ltd.className = 'row-lbl';
          ltd.innerHTML = fmtHtml(row.label);
          tr.appendChild(ltd);
        }
        (row.cells || []).forEach(function (cell, cIdx) {
          var td = document.createElement('td');
          if (!cell || cell.kind === 'text') {
            td.innerHTML = fmtHtml((cell && cell.text) || '');
          } else {
            if (cell.kind === 'num') hasNumCell = true;
            if (cell.kind === 'sign') hasSignCell = true;
            var eIdx = editable.length;
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'tcell-btn';
            btn.setAttribute('data-eidx', String(eIdx));
            btn.textContent = '—';
            var entry = { cell: cell, btn: btn, val: '', rIdx: rIdx, cIdx: cIdx };
            editable.push(entry);

            btn.addEventListener('click', function () {
              if (locked) return;
              if (activeIdx === eIdx && (cell.kind === 'sign' || cell.kind === 'pick')) {
                cycleCell(entry);
              } else {
                setActive(eIdx);
                if (cell.kind === 'sign' || cell.kind === 'pick') {
                  if (!entry.val) cycleCell(entry);
                }
              }
            });
            td.appendChild(btn);
          }
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
      tableEl.appendChild(tbody);
      wrap.appendChild(tableEl);
      containerEl.appendChild(wrap);

      // Quick Picker Bar for active sign/pick cell
      var pickerBar = document.createElement('div');
      pickerBar.className = 'sign-picker-bar';
      containerEl.appendChild(pickerBar);

      function renderCell(entry) {
        entry.btn.textContent = entry.val === '' ? '—' : entry.val;
        entry.btn.classList.remove('is-ok', 'is-bad');
      }

      function cycleCell(entry) {
        var optsList = entry.cell.kind === 'sign'
          ? ['+', '−', '0', 'DNE']
          : (Array.isArray(entry.cell.options) && entry.cell.options.length ? entry.cell.options : ['Inc', 'Dec']);
        var cur = optsList.indexOf(entry.val);
        entry.val = optsList[(cur + 1) % optsList.length];
        renderCell(entry);
      }

      function advanceCell() {
        for (var i = 1; i <= editable.length; i++) {
          var next = (activeIdx + i) % editable.length;
          if (!editable[next].val || editable[next].btn.classList.contains('is-bad')) {
            setActive(next);
            return;
          }
        }
        setActive((activeIdx + 1) % editable.length);
      }

      function renderPickerBar() {
        pickerBar.innerHTML = '';
        var entry = editable[activeIdx];
        if (!entry) return;
        if (entry.cell.kind === 'sign' || entry.cell.kind === 'pick') {
          pickerBar.style.display = 'flex';
          var choices = entry.cell.kind === 'sign'
            ? ['−', '0', '+', 'DNE']
            : (entry.cell.options || []);
          choices.forEach(function (ch) {
            var pb = document.createElement('button');
            pb.type = 'button';
            pb.className = 'sign-pick-btn';
            pb.textContent = ch;
            pb.addEventListener('click', function () {
              if (locked) return;
              entry.val = ch;
              renderCell(entry);
              advanceCell();
            });
            pickerBar.appendChild(pb);
          });
        } else {
          pickerBar.style.display = 'none';
        }
      }

      function setActive(idx) {
        if (!editable.length) return;
        activeIdx = Math.max(0, Math.min(editable.length - 1, idx));
        editable.forEach(function (en, i) {
          en.btn.classList.toggle('is-active', i === activeIdx);
        });
        renderPickerBar();
      }

      function submitTable() {
        if (locked) return;
        var flat = editable.map(function (en) { return en.val; });
        // Mark per-cell green/red immediately so user fixes ONLY wrong cells!
        var firstWrong = -1;
        editable.forEach(function (en, i) {
          var ok = checkSingleTableCell(en.cell, en.val);
          en.btn.classList.toggle('is-ok', ok);
          en.btn.classList.toggle('is-bad', !ok);
          if (!ok && firstWrong === -1) firstWrong = i;
        });
        if (firstWrong >= 0) setActive(firstWrong);
        onSubmit(flat, { display: flat.join(', ') });
      }

      if (hasNumCell) {
        var pad = buildNumpad(function (k) {
          if (locked) return;
          var en = editable[activeIdx];
          if (!en) return;
          if (k === 'go') {
            var anyEmpty = editable.some(function (x) { return !x.val; });
            if (anyEmpty && en.val) {
              advanceCell();
            } else {
              submitTable();
            }
            return;
          }
          if (en.cell.kind !== 'num') return;
          if (k === 'back') en.val = en.val.slice(0, -1);
          else if (k === 'clear') en.val = '';
          else if (k === '-') en.val = en.val.charAt(0) === '-' ? en.val.slice(1) : ('-' + en.val);
          else if (en.val.length < 14) en.val += k;
          renderCell(en);
        });
        containerEl.appendChild(pad);
      }

      var submitBtn = document.createElement('button');
      submitBtn.type = 'button';
      submitBtn.className = 'btn btn-good btn-block';
      submitBtn.style.marginTop = '8px';
      submitBtn.textContent = 'Check Table ✓';
      submitBtn.addEventListener('click', submitTable);
      containerEl.appendChild(submitBtn);

      if (editable.length) setActive(0);

      return {
        focus: function () { if (editable[activeIdx]) editable[activeIdx].btn.focus(); },
        lock: function () {
          locked = true;
          containerEl.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
        },
        unlock: function () {
          locked = false;
          containerEl.querySelectorAll('button').forEach(function (b) { b.disabled = false; });
        },
        setFeedback: function () {
          // Per-cell feedback already applied in submitTable
        },
        reveal: function () {
          locked = true;
          editable.forEach(function (en) {
            en.val = String(en.cell.answer != null ? en.cell.answer : '');
            en.btn.textContent = en.val;
            en.btn.classList.remove('is-bad', 'is-active');
            en.btn.classList.add('is-ok');
          });
          containerEl.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
        },
        handleKey: function (e) {
          if (locked || !e || !editable.length) return false;
          var en = editable[activeIdx];
          var k = e.key;
          if (k === 'ArrowRight' || k === 'Tab') {
            e.preventDefault(); setActive((activeIdx + 1) % editable.length); return true;
          }
          if (k === 'ArrowLeft') {
            e.preventDefault(); setActive((activeIdx - 1 + editable.length) % editable.length); return true;
          }
          if (k === 'Enter') {
            e.preventDefault(); submitTable(); return true;
          }
          if (en.cell.kind === 'sign') {
            if (k === '+' || k === '=') { e.preventDefault(); en.val = '+'; renderCell(en); advanceCell(); return true; }
            if (k === '-') { e.preventDefault(); en.val = '−'; renderCell(en); advanceCell(); return true; }
            if (k === '0') { e.preventDefault(); en.val = '0'; renderCell(en); advanceCell(); return true; }
            if (k === 'd' || k === 'D') { e.preventDefault(); en.val = 'DNE'; renderCell(en); advanceCell(); return true; }
          }
          if (en.cell.kind === 'num') {
            if (/^[0-9./]$/.test(k)) { e.preventDefault(); en.val += k; renderCell(en); return true; }
            if (k === '-') { e.preventDefault(); en.val = en.val.charAt(0) === '-' ? en.val.slice(1) : ('-' + en.val); renderCell(en); return true; }
            if (k === 'Backspace') { e.preventDefault(); en.val = en.val.slice(0, -1); renderCell(en); return true; }
          }
          return false;
        },
        destroy: function () { containerEl.innerHTML = ''; }
      };
    }

    /* ------------------- 4. INTERACTIVE PLOT ('plot') ------------------- */
    if (kind === 'plot') {
      var pSpec = step.plot || { mode: 'points', xMin: -5, xMax: 5, yMin: -5, yMax: 5 };
      var wrapPlot = document.createElement('div');
      wrapPlot.className = 'plot-wrap';

      var g = buildCoordSvg(pSpec, { width: 360, height: 224, className: 'plot-svg', ariaLabel: 'Interactive coordinate plot' });
      var dynamicG = svgEl('g');
      g.plotG.appendChild(dynamicG);
      wrapPlot.appendChild(g.svg);
      containerEl.appendChild(wrapPlot);

      /* ----- 4A. PLOT MODE: 'points' ----- */
      if (pSpec.mode !== 'regions') {
        var placed = []; // [{x, y}]
        var targetCount = Array.isArray(pSpec.targets) ? pSpec.targets.length : 1;

        var readout = document.createElement('div');
        readout.className = 'plot-readout';
        containerEl.appendChild(readout);

        function snapHalf(v) { return Math.round(v * 2) / 2; }

        function renderPoints() {
          while (dynamicG.firstChild) dynamicG.removeChild(dynamicG.firstChild);
          // Connecting preview polyline if >= 2 points sorted by x
          if (placed.length >= 2) {
            var sorted = placed.slice().sort(function (a, b) { return a.x - b.x; });
            var d = sorted.map(function (pt, i) {
              return (i === 0 ? 'M ' : 'L ') + g.toX(pt.x).toFixed(1) + ' ' + g.toY(pt.y).toFixed(1);
            }).join(' ');
            dynamicG.appendChild(svgEl('path', {
              d: d, fill: 'none', stroke: 'rgba(56,189,248,0.5)', 'stroke-width': 2, 'stroke-dasharray': '4 3'
            }));
          }
          placed.forEach(function (pt) {
            var cx = g.toX(pt.x), cy = g.toY(pt.y);
            dynamicG.appendChild(svgEl('circle', {
              cx: cx, cy: cy, r: 7, fill: '#38bdf8', stroke: '#ffffff', 'stroke-width': 2
            }));
            var lbl = svgEl('text', { x: cx + 9, y: cy - 6, fill: '#fef08a', 'font-size': 10.5, 'font-weight': 800 });
            lbl.textContent = '(' + pt.x + ', ' + pt.y + ')';
            dynamicG.appendChild(lbl);
          });

          readout.innerHTML = '';
          if (!placed.length) {
            readout.innerHTML = '<span class="tiny">Tap grid to place ' + targetCount + ' point' + (targetCount === 1 ? '' : 's') + ' (snaps to 0.5). Tap a point to remove.</span>';
          } else {
            placed.forEach(function (pt, idx) {
              var pill = document.createElement('button');
              pill.type = 'button';
              pill.className = 'pill pill-accent';
              pill.textContent = '(' + pt.x + ', ' + pt.y + ') ×';
              pill.addEventListener('click', function () {
                if (locked) return;
                placed.splice(idx, 1);
                renderPoints();
              });
              readout.appendChild(pill);
            });
          }
        }

        g.svg.addEventListener('pointerdown', function (ev) {
          if (locked) return;
          var rect = g.svg.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var sx = ((ev.clientX - rect.left) / rect.width) * g.W;
          var sy = ((ev.clientY - rect.top) / rect.height) * g.H;
          if (sx < g.padL - 8 || sx > g.padL + g.plotW + 8 || sy < g.padT - 8 || sy > g.padT + g.plotH + 8) return;

          var gx = Math.max(g.xMin, Math.min(g.xMax, snapHalf(g.fromX(sx))));
          var gy = Math.max(g.yMin, Math.min(g.yMax, snapHalf(g.fromY(sy))));

          // If tapping near existing point, remove it
          for (var i = 0; i < placed.length; i++) {
            if (Math.hypot(placed[i].x - gx, placed[i].y - gy) <= 0.45) {
              placed.splice(i, 1);
              renderPoints();
              return;
            }
          }
          if (placed.length >= Math.max(targetCount, 6)) placed.shift();
          placed.push({ x: gx, y: gy });
          renderPoints();
        });

        var actions = document.createElement('div');
        actions.className = 'step-actions';
        var clrBtn = document.createElement('button');
        clrBtn.type = 'button'; clrBtn.className = 'btn btn-sm'; clrBtn.textContent = 'Clear';
        clrBtn.addEventListener('click', function () { if (!locked) { placed = []; renderPoints(); } });
        var subBtn = document.createElement('button');
        subBtn.type = 'button'; subBtn.className = 'btn btn-good'; subBtn.style.flex = '1'; subBtn.textContent = 'Check Plot ✓';
        subBtn.addEventListener('click', function () {
          if (locked || !placed.length) return;
          onSubmit(placed.slice(), { display: placed.map(function (p) { return '(' + p.x + ',' + p.y + ')'; }).join(', ') });
        });
        actions.appendChild(clrBtn);
        actions.appendChild(subBtn);
        containerEl.appendChild(actions);

        renderPoints();

        return {
          focus: function () { subBtn.focus(); },
          lock: function () { locked = true; clrBtn.disabled = true; subBtn.disabled = true; },
          unlock: function () { locked = false; clrBtn.disabled = false; subBtn.disabled = false; },
          setFeedback: function () {},
          reveal: function () {
            locked = true;
            placed = (pSpec.targets || []).map(function (t) { return { x: t.x, y: t.y }; });
            renderPoints();
            clrBtn.disabled = true; subBtn.disabled = true;
          },
          handleKey: function (e) {
            if (locked || !e) return false;
            if (e.key === 'Enter' && placed.length) { e.preventDefault(); subBtn.click(); return true; }
            return false;
          },
          destroy: function () { containerEl.innerHTML = ''; }
        };
      }

      /* ----- 4B. PLOT MODE: 'regions' (↗/↘ Inc/Dec or ∪/∩ Concavity) ----- */
      var regions = Array.isArray(pSpec.regions) ? pSpec.regions : [];
      var regVals = regions.map(function () { return ''; });
      var regBtns = [];

      var regWrap = document.createElement('div');
      regWrap.className = 'region-btns';

      function toggleRegion(i) {
        if (locked) return;
        var r = regions[i];
        var optsPair = r.kind === 'concav' ? ['up', 'down'] : ['inc', 'dec'];
        regVals[i] = regVals[i] === optsPair[0] ? optsPair[1] : optsPair[0];
        renderRegions();
      }

      function labelFor(val) {
        if (val === 'inc') return '↗ Inc';
        if (val === 'dec') return '↘ Dec';
        if (val === 'up')  return '∪ Up';
        if (val === 'down') return '∩ Down';
        return 'Tap…';
      }

      function renderRegions() {
        while (dynamicG.firstChild) dynamicG.removeChild(dynamicG.firstChild);
        regions.forEach(function (r, i) {
          var x0 = g.toX(Math.max(g.xMin, r.x0));
          var x1 = g.toX(Math.min(g.xMax, r.x1));
          var v = regVals[i];
          var fill = (v === 'inc' || v === 'up') ? 'rgba(16,185,129,0.22)'
                   : (v === 'dec' || v === 'down') ? 'rgba(236,72,153,0.22)'
                   : 'rgba(148,163,184,0.08)';
          var rect = svgEl('rect', {
            x: Math.min(x0, x1), y: g.padT, width: Math.max(2, Math.abs(x1 - x0)), height: g.plotH,
            fill: fill, stroke: 'rgba(255,255,255,0.16)', 'stroke-dasharray': '3 3', style: 'cursor:pointer'
          });
          rect.addEventListener('click', function () { toggleRegion(i); });
          dynamicG.appendChild(rect);

          var midX = (x0 + x1) / 2;
          var txt = svgEl('text', {
            x: midX, y: g.padT + 22, 'text-anchor': 'middle',
            fill: '#f8fafc', 'font-size': 12, 'font-weight': 800, style: 'pointer-events:none'
          });
          txt.textContent = labelFor(v);
          dynamicG.appendChild(txt);

          if (regBtns[i]) {
            regBtns[i].className = 'region-btn' + (v ? (' is-' + v) : '');
            regBtns[i].querySelector('.reg-val').textContent = labelFor(v);
          }
        });
      }

      regions.forEach(function (r, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'region-btn';
        var ivl = r.label || ('(' + r.x0 + ', ' + r.x1 + ')');
        b.innerHTML = '<span class="tiny">' + fmtHtml(ivl) + '</span><span class="reg-val">Tap…</span>';
        b.addEventListener('click', function () { toggleRegion(i); });
        regBtns.push(b);
        regWrap.appendChild(b);
      });
      containerEl.appendChild(regWrap);

      var subRegBtn = document.createElement('button');
      subRegBtn.type = 'button';
      subRegBtn.className = 'btn btn-good btn-block';
      subRegBtn.style.marginTop = '8px';
      subRegBtn.textContent = 'Check Intervals ✓';
      subRegBtn.addEventListener('click', function () {
        if (locked) return;
        regions.forEach(function (r, i) {
          var ok = String(regVals[i]).toLowerCase() === String(r.answer || '').toLowerCase();
          regBtns[i].classList.toggle('is-ok', ok);
          regBtns[i].classList.toggle('is-bad', !ok);
        });
        onSubmit(regVals.slice(), { display: regVals.map(labelFor).join(' | ') });
      });
      containerEl.appendChild(subRegBtn);

      renderRegions();

      return {
        focus: function () { if (regBtns[0]) regBtns[0].focus(); },
        lock: function () { locked = true; regBtns.forEach(function (b) { b.disabled = true; }); subRegBtn.disabled = true; },
        unlock: function () { locked = false; regBtns.forEach(function (b) { b.disabled = false; }); subRegBtn.disabled = false; },
        setFeedback: function () {},
        reveal: function () {
          locked = true;
          regions.forEach(function (r, i) { regVals[i] = r.answer || ''; });
          renderRegions();
          regBtns.forEach(function (b) { b.classList.add('is-ok'); b.disabled = true; });
          subRegBtn.disabled = true;
        },
        handleKey: function (e) {
          if (locked || !e) return false;
          if (/^[1-9]$/.test(e.key)) {
            var idx = parseInt(e.key, 10) - 1;
            if (idx < regions.length) { e.preventDefault(); toggleRegion(idx); return true; }
          }
          if (e.key === 'Enter') { e.preventDefault(); subRegBtn.click(); return true; }
          return false;
        },
        destroy: function () { containerEl.innerHTML = ''; }
      };
    }

    return { focus: function () {}, lock: function () {}, unlock: function () {}, setFeedback: function () {}, reveal: function () {}, handleKey: function () { return false; }, destroy: function () {} };
  }

  var api = {
    renderStepInput: renderStepInput,
    renderPromptGraph: renderPromptGraph
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.M138Widgets = api;
})(typeof window !== 'undefined' ? window : globalThis);
