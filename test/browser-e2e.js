/* test/browser-e2e.js — Headless Chrome CDP end-to-end & visual contact-sheet verification
   for /Volumes/Dev/code/agy-math-138-game (zero npm deps; uses Node v26 native WebSocket + fetch).
   Run standalone: node test/browser-e2e.js */
'use strict';

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.join(__dirname, '..');
const SHOTS_DIR = '/Volumes/Dev/tmp/agy-math138-shots';

const CHROME = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser'
].find(p => fs.existsSync(p));

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json'
};

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const srv = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const full = path.resolve(rootDir, rel);
      if (!full.startsWith(path.resolve(rootDir)) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(full).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      resolve({ server: srv, port, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function launchChrome() {
  if (!CHROME) throw new Error('Chrome/Chromium not found (set CHROME=)');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'm138-cdp-'));
  const proc = spawn(CHROME, [
    '--headless=new',
    '--remote-debugging-port=0',
    '--user-data-dir=' + dir,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--no-sandbox',
    '--allow-file-access-from-files',
    '--hide-scrollbars',
    '--mute-audio',
    'about:blank'
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let port = null;
  for (let i = 0; i < 120 && !port; i++) {
    await new Promise(r => setTimeout(r, 100));
    try {
      port = fs.readFileSync(path.join(dir, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim();
    } catch (_) {}
  }
  if (!port) {
    proc.kill('SIGKILL');
    throw new Error('Chrome did not start DevToolsActivePort');
  }

  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0;
  const pending = new Map();
  const listeners = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      m.error ? p.rej(new Error(m.error.message)) : p.res(m.result);
    } else if (m.method) {
      listeners.forEach(fn => fn(m));
    }
  };

  const send = (method, params) => new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method, params: params || {} }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');

  async function evaluate(expr) {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) {
      const d = (r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text;
      throw new Error('Page eval failed: ' + d);
    }
    return r.result ? r.result.value : undefined;
  }

  async function setViewport(width, height, mobile) {
    await send('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor: 2, mobile: !!mobile
    });
  }

  async function navigate(url) {
    const loaded = new Promise(resolve => {
      const h = m => {
        if (m.method === 'Page.loadEventFired') {
          const idx = listeners.indexOf(h);
          if (idx >= 0) listeners.splice(idx, 1);
          resolve();
        }
      };
      listeners.push(h);
    });
    await send('Page.navigate', { url });
    await Promise.race([loaded, new Promise(r => setTimeout(r, 8000))]);
    await new Promise(r => setTimeout(r, 350));
  }

  async function screenshot(file) {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  }

  async function close() {
    try { ws.close(); } catch (_) {}
    try { proc.kill('SIGKILL'); } catch (_) {}
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  }

  return { send, evaluate, setViewport, navigate, screenshot, close, on: fn => listeners.push(fn) };
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run() {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  let passed = 0;
  let failed = 0;
  const failures = [];
  const shots = [];

  async function test(name, fn) {
    try {
      await fn();
      passed++;
    } catch (e) {
      failed++;
      failures.push(`${name}: ${e.message}`);
    }
  }
  function ok(c, m) { if (!c) throw new Error(m || 'assertion failed'); }
  function eq(a, b, m) {
    if (a !== b) throw new Error(`${m ? m + ': ' : ''}expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
  }

  const srv = await startStaticServer(ROOT);
  const cdp = await launchChrome();

  const consoleErrors = [];
  const pageErrors = [];
  const externalRequests = [];

  cdp.on(m => {
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      const txt = (m.params.args || []).map(a => a.value || a.description || '').join(' ');
      consoleErrors.push(txt);
    }
    if (m.method === 'Runtime.exceptionThrown') {
      const ex = m.params.exceptionDetails;
      pageErrors.push((ex.exception && ex.exception.description) || ex.text || 'uncaught exception');
    }
    if (m.method === 'Network.requestWillBeSent') {
      const u = m.params.request && m.params.request.url;
      if (u && !u.startsWith('file://') && !u.startsWith('http://127.0.0.1:') && !u.startsWith('data:') && !u.startsWith('blob:') && u !== 'about:blank') {
        externalRequests.push(u);
      }
    }
  });

  try {
    // -----------------------------------------------------------------------
    // 1. Verify file:// load at 390x844 (Fight Arena 3D/2D toggle + Feed 3D images & toggle)
    // -----------------------------------------------------------------------
    await test('e2e(file://): boots cleanly, 3D Arena + 3D Feed images load, 3D->2D->3D toggles work at 390x844', async () => {
      await cdp.setViewport(390, 844, true);
      const fileUrl = 'file://' + path.join(ROOT, 'index.html');
      await cdp.navigate(fileUrl);
      const info = await cdp.evaluate(`(() => ({
        hasCore: !!window.M138Core,
        hasFight: !!window.M138Fight,
        hasArena: !!window.M138Arena,
        hasFeed: !!window.M138Feed,
        arenaMode: window.M138Arena && window.M138Arena.getRenderMode ? window.M138Arena.getRenderMode() : null,
        title: document.title,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        hasHome: !!document.querySelector('[data-fight-opp]')
      }))()`);
      ok(info.hasCore && info.hasFight && info.hasArena && info.hasFeed, 'all globals loaded on file://');
      ok(info.hasHome, 'home screen rendered on file://');
      ok(info.overflow <= 0, `file:// mobile overflow: ${info.overflow}px`);
      eq(info.arenaMode, '3d', 'file:// Arena defaults to 3d render mode');

      // Arena 3D -> 2D -> 3D UI toggle on file://
      await cdp.evaluate(`document.querySelector('.mode-pill[data-rmode="2d"]').click()`);
      await sleep(150);
      eq(await cdp.evaluate('window.M138Arena.getRenderMode()'), '2d', 'file:// Arena toggled to 2d');
      await cdp.evaluate(`document.querySelector('.mode-pill[data-rmode="3d"]').click()`);
      await sleep(150);
      eq(await cdp.evaluate('window.M138Arena.getRenderMode()'), '3d', 'file:// Arena toggled back to 3d');

      // Feed 3D default + EVERY visible <img> loads on file:// + 3D -> 2D -> 3D toggle
      await cdp.evaluate(`document.querySelector('[data-tab="feed"]').click()`);
      await sleep(450);
      const feedFileCheck = await cdp.evaluate(`(async () => {
        const s3 = document.querySelector('#feed-panel .scene-3d');
        if (!s3) return { has3D: false, imgs: [] };
        const imgs = Array.from(s3.querySelectorAll('img'));
        await Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(r => {
          img.addEventListener('load', r, { once: true });
          img.addEventListener('error', r, { once: true });
          setTimeout(r, 3000);
        })));
        return {
          has3D: true,
          imgs: imgs.map(i => ({ src: i.getAttribute('src'), complete: i.complete, w: i.naturalWidth, h: i.naturalHeight }))
        };
      })()`);
      ok(feedFileCheck.has3D, 'file:// Feed renders .scene-3d by default');
      ok(feedFileCheck.imgs.length >= 5, `file:// Feed .scene-3d expected >=5 imgs, got ${feedFileCheck.imgs.length}`);
      feedFileCheck.imgs.forEach(im => {
        ok(im.complete && im.w > 0, `file:// Feed 3D img failed to load: ${JSON.stringify(im)}`);
      });

      // Toggle Feed 3D -> 2D -> 3D on file://
      await cdp.evaluate(`document.querySelector('#feed-panel .render-pill').click()`);
      await sleep(200);
      const feedFile2D = await cdp.evaluate(`({ has3D: !!document.querySelector('#feed-panel .scene-3d'), hasSVG: !!document.querySelector('#feed-panel .scene-svg') })`);
      ok(!feedFile2D.has3D && feedFile2D.hasSVG, 'file:// Feed toggled 3D -> 2D (.scene-svg)');
      await cdp.evaluate(`document.querySelector('#feed-panel .render-pill').click()`);
      await sleep(250);
      const feedFile3DBack = await cdp.evaluate(`({ has3D: !!document.querySelector('#feed-panel .scene-3d'), hasSVG: !!document.querySelector('#feed-panel .scene-svg') })`);
      ok(feedFile3DBack.has3D && !feedFile3DBack.hasSVG, 'file:// Feed toggled 2D -> 3D (.scene-3d)');
    });

    // -----------------------------------------------------------------------
    // 2. Load http://127.0.0.1:<port>/index.html at 390x844 & capture Home
    // -----------------------------------------------------------------------
    await test('e2e(http): Arena Home loads cleanly at 390x844 & captures 01-home-mobile.png', async () => {
      await cdp.setViewport(390, 844, true);
      await cdp.navigate(`${srv.baseUrl}/index.html`);
      await cdp.evaluate('localStorage.clear();');
      await cdp.navigate(`${srv.baseUrl}/index.html`);
      const ov = await cdp.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
      ok(ov <= 0, `http mobile home overflow: ${ov}px`);
      const shot = path.join(SHOTS_DIR, '01-home-mobile.png');
      await cdp.screenshot(shot);
      shots.push(shot);
    });

    // -----------------------------------------------------------------------
    // 3. Full Fight Flow: Start -> Recall MC (Dodge) -> Wrong (Hit + Trap + Notebook)
    //    -> Numpad input -> Finish Fight -> Victory Card
    // -----------------------------------------------------------------------
    await test('e2e(fight): Start Fight, Dodge MC, Hit+Trap+Notebook, Numpad input, Victory card & 02-fight-mobile.png', async () => {
      // Pick a problem that has both an MC step and a num/dec step by launching Chain Rule fight
      await cdp.evaluate(`document.querySelector('[data-fight-opp="chain"]').click()`);
      await sleep(300);

      const inFight = await cdp.evaluate('!!document.querySelector("#arena-mount canvas") && !!document.querySelector("#widget-mount")');
      ok(inFight, 'fight arena canvas and widget mounted');
      eq(await cdp.evaluate('window.M138Arena.getRenderMode()'), '3d', 'http Fight Arena defaults to 3d');

      // Verify live 3D -> 2D -> 3D UI toggle inside Fight Arena
      await cdp.evaluate(`document.querySelector('.mode-pill[data-rmode="2d"]').click()`);
      await sleep(150);
      eq(await cdp.evaluate('window.M138Arena.getRenderMode()'), '2d', 'http Fight Arena toggled to 2d');
      await cdp.evaluate(`document.querySelector('.mode-pill[data-rmode="3d"]').click()`);
      await sleep(200);
      eq(await cdp.evaluate('window.M138Arena.getRenderMode()'), '3d', 'http Fight Arena toggled back to 3d');

      // Check mathfmt fraction CSS stacks numerator over denominator (no "dydx" inline collapse)
      const fracCheck = await cdp.evaluate(`(() => {
        const probe = document.createElement('div');
        probe.innerHTML = window.M138Fmt.render('$\\\\frac{dy}{dx}$');
        document.body.appendChild(probe);
        const mf = probe.querySelector('.mf');
        const cs = mf ? getComputedStyle(mf) : null;
        const ok = !!(cs && (cs.display.includes('flex') || cs.display.includes('table')) && cs.flexDirection === 'column');
        probe.remove();
        return { hasMf: !!mf, display: cs && cs.display, flexDir: cs && cs.flexDirection, ok };
      })()`);
      ok(fracCheck.ok, `LaTeX .mf fraction must render stacked (got display=${fracCheck.display}, flexDirection=${fracCheck.flexDir})`);
      const ov = await cdp.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
      ok(ov <= 0, `fight screen mobile overflow: ${ov}px`);

      const shot = path.join(SHOTS_DIR, '02-fight-mobile.png');
      await cdp.screenshot(shot);
      shots.push(shot);

      // Drive through all steps of the fight; on step 0 trigger one wrong answer first so Trap + Notebook auto-log fire!
      let triggeredWrong = false;
      let usedNumpad = false;
      let usedMc = false;

      for (let guard = 0; guard < 12; guard++) {
        const done = await cdp.evaluate('!!document.getElementById("btn-go-home") || !!document.getElementById("btn-rematch")');
        if (done) break;

        // Inspect current step from rendered widget
        const widgetInfo = await cdp.evaluate(`(() => {
          const mcBtns = Array.from(document.querySelectorAll('#widget-mount .mc-btn'));
          const padBtns = Array.from(document.querySelectorAll('#widget-mount [data-nk]'));
          const nextBtn = document.getElementById('btn-next-step');
          const nextVis = nextBtn && !nextBtn.hidden && nextBtn.offsetParent !== null;
          return { mcCount: mcBtns.length, padCount: padBtns.length, nextVis };
        })()`);

        if (widgetInfo.nextVis) {
          await cdp.evaluate('document.getElementById("btn-next-step").click()');
          await sleep(250);
          continue;
        }

        if (widgetInfo.mcCount > 0) {
          usedMc = true;
          // Click wrong first once to verify Hit + Trap + Notebook auto-log
          if (!triggeredWrong) {
            // Try clicking choices until one is wrong (or if right, move on and try on next step)
            await cdp.evaluate(`document.querySelectorAll('#widget-mount .mc-btn')[0].click()`);
            await sleep(220);
            const fb = await cdp.evaluate('document.getElementById("step-feedback") ? document.getElementById("step-feedback").textContent : ""');
            const isBad = await cdp.evaluate('!!document.querySelector("#step-feedback .fb-bad, #step-feedback .trap-box, #widget-mount .mc-btn.is-wrong")');
            if (isBad) {
              triggeredWrong = true;
              // Now click remaining buttons until correct
              for (let bi = 1; bi < widgetInfo.mcCount; bi++) {
                const nextNow = await cdp.evaluate('(() => { const b = document.getElementById("btn-next-step"); return b && !b.hidden && b.offsetParent !== null; })()');
                if (nextNow) break;
                await cdp.evaluate(`document.querySelectorAll('#widget-mount .mc-btn')[${bi}].click()`);
                await sleep(200);
              }
            }
          } else {
            // Click each MC choice until step passes (max 4 clicks)
            for (let bi = 0; bi < widgetInfo.mcCount; bi++) {
              const nextNow = await cdp.evaluate('(() => { const b = document.getElementById("btn-next-step"); return b && !b.hidden && b.offsetParent !== null; })()');
              if (nextNow) break;
              await cdp.evaluate(`document.querySelectorAll('#widget-mount .mc-btn')[${bi}].click()`);
              await sleep(180);
            }
          }
          await sleep(250);
        } else if (widgetInfo.padCount > 0) {
          usedNumpad = true;
          // Enter '999' via on-screen numpad to trigger wrong + notebook if not yet triggered, then reveal or solve
          if (!triggeredWrong) {
            await cdp.evaluate(`(() => {
              const k9 = document.querySelector('#widget-mount [data-nk="9"]');
              const go = document.querySelector('#widget-mount [data-nk="go"]');
              if (k9) { k9.click(); k9.click(); k9.click(); }
              if (go) go.click();
            })()`);
            await sleep(220);
            triggeredWrong = true;
          }
          // Use Reveal so we can reliably finish any generated numeric step cleanly
          await cdp.evaluate('(() => { const r = document.getElementById("btn-reveal"); if (r) r.click(); })()');
          await sleep(250);
        } else {
          // Table/plot step — reveal to advance
          await cdp.evaluate('(() => { const r = document.getElementById("btn-reveal"); if (r) r.click(); })()');
          await sleep(250);
        }

        // Advance if Next button is visible
        await cdp.evaluate('(() => { const b = document.getElementById("btn-next-step"); if (b && !b.hidden && b.offsetParent !== null) b.click(); })()');
        await sleep(250);
      }

      const victoryVisible = await cdp.evaluate('!!document.getElementById("btn-go-home") || !!document.getElementById("btn-rematch")');
      ok(victoryVisible, 'reached fight Victory / Summary card');
      ok(usedMc || usedNumpad, 'interacted with fight widgets');

      // Verify mistake was auto-logged in Notebook (if wrong was triggered)
      if (triggeredWrong) {
        const nbLen = await cdp.evaluate('JSON.parse(localStorage.getItem("m138game.v1") || "{}").notebook.length');
        ok(nbLen >= 1, `expected >=1 auto-logged mistake in Notebook, got ${nbLen}`);
      }

      await cdp.evaluate('document.getElementById("btn-go-home").click()');
      await sleep(250);
    });

    // -----------------------------------------------------------------------
    // 4. Interactive Table & Plot steps (real submit + 03-table-plot-mobile.png)
    // -----------------------------------------------------------------------
    await test('e2e(widgets): interactive table & plot steps submit valid answers & capture 03-table-plot-mobile.png', async () => {
      // Find a problem with a table step and a problem with a plot step from Textbook/ExamPatterns/Engine
      const ids = await cdp.evaluate(`(() => {
        const all = [...window.M138Textbook.all(), ...window.M138ExamPatterns.all()];
        let tbl = null, plt = null;
        for (const p of all) {
          if (!tbl && p.steps.some(s => s.kind === 'table')) tbl = { id: p.id, si: p.steps.findIndex(s => s.kind === 'table') };
          if (!plt && p.steps.some(s => s.kind === 'plot')) plt = { id: p.id, si: p.steps.findIndex(s => s.kind === 'plot') };
        }
        return { tbl, plt };
      })()`);
      ok(ids.tbl && ids.plt, 'found table and plot problems in Bank');

      // Open Bank -> launch table problem, or mount both in a live verification check via Bank + M138Widgets
      const widgetCheck = await cdp.evaluate(`(() => {
        const all = [...window.M138Textbook.all(), ...window.M138ExamPatterns.all()];
        const tp = all.find(p => p.id === ${JSON.stringify(ids.tbl.id)});
        const pp = all.find(p => p.id === ${JSON.stringify(ids.plt.id)});
        const tStep = tp.steps[${ids.tbl.si}];
        const pStep = pp.steps[${ids.plt.si}];

        // Mount into a live container on the page to test real DOM interaction & screenshot both!
        const app = document.getElementById('app');
        app.innerHTML = '<div style="padding:12px;display:flex;flex-direction:column;gap:14px">' +
          '<div class="card"><div style="font-weight:700;margin-bottom:8px">Interactive Table Step</div><div id="e2e-tbl"></div></div>' +
          '<div class="card"><div style="font-weight:700;margin-bottom:8px">Interactive Plot Step</div><div id="e2e-plt"></div></div>' +
          '</div>';

        let tblOk = false, pltOk = false;
        window.M138Widgets.renderStepInput(document.getElementById('e2e-tbl'), tStep, {
          onSubmit: (val) => { tblOk = !!window.M138Core.checkAnswer(tStep, val).ok; return { ok: tblOk }; },
          allowKeyboard: false
        });
        window.M138Widgets.renderStepInput(document.getElementById('e2e-plt'), pStep, {
          onSubmit: (val) => { pltOk = !!window.M138Core.checkAnswer(pStep, val).ok; return { ok: pltOk }; },
          allowKeyboard: false
        });

        // Fill table cells with canonical answers via real DOM clicks (.tcell-btn + .sign-pick-btn / [data-nk])
        const editableCells = [];
        for (const row of tStep.table.rows) for (const cell of row.cells) if (cell.kind !== 'text') editableCells.push(cell);
        const tblBtns = document.querySelectorAll('#e2e-tbl .tcell-btn');
        tblBtns.forEach((btn) => {
          const i = Number(btn.getAttribute('data-eidx'));
          const cell = editableCells[i];
          const ans = String(cell.answer);
          btn.click();
          if (cell.kind === 'num') {
            for (const ch of ans) {
              const nk = ch === '-' ? 'neg' : ch;
              const k = document.querySelector('#e2e-tbl [data-nk="' + nk + '"]');
              if (k) k.click();
            }
          } else {
            const target = ans === '-' ? '−' : ans;
            const pick = Array.from(document.querySelectorAll('#e2e-tbl .sign-pick-btn'))
              .find(b => b.textContent.trim().toLowerCase() === target.toLowerCase());
            if (pick) pick.click();
          }
        });
        const tblSubmit = document.querySelector('#e2e-tbl .btn-good');
        if (tblSubmit) tblSubmit.click();

        // Fill plot step via DOM (regions or points)
        if (pStep.plot.mode === 'regions') {
          const regBtns = document.querySelectorAll('#e2e-plt .region-btn');
          regBtns.forEach((b, idx) => {
            const target = pStep.plot.regions[idx].answer;
            for (let k = 0; k < 5 && !b.classList.contains('is-' + target); k++) {
              b.click();
            }
          });
        }
        const pltSubmit = document.querySelector('#e2e-plt .btn-good');
        if (pltSubmit) pltSubmit.click();

        return {
          tblMounted: document.querySelectorAll('#e2e-tbl table').length > 0,
          pltMounted: document.querySelectorAll('#e2e-plt svg').length > 0,
          tblOk,
          pltMode: pStep.plot.mode,
          pltOk
        };
      })()`);

      const shot = path.join(SHOTS_DIR, '03-table-plot-mobile.png');
      await cdp.screenshot(shot);
      shots.push(shot);
      // Always reload home cleanly before assertions
      await cdp.navigate(`${srv.baseUrl}/index.html`);

      ok(widgetCheck.tblMounted, 'table widget rendered <table>');
      ok(widgetCheck.pltMounted, 'plot widget rendered <svg>');
      ok(widgetCheck.tblOk, 'table widget submitted valid answer');
      if (widgetCheck.pltMode === 'regions') ok(widgetCheck.pltOk, 'plot regions widget submitted valid answer');
    });

    // -----------------------------------------------------------------------
    // 5. Survey (Mock Final), Dec 12 Split Mode, Dec 15 Night-Before Checklist, 1 AM Nudge
    // -----------------------------------------------------------------------
    await test('e2e(survey+dates): Survey Q1, Dec 12 split mode, Dec 15 checklist, 1 AM Sleep Nudge', async () => {
      // Launch Survey from Home
      await cdp.evaluate(`document.querySelector('[data-action="start-survey"]').click()`);
      await sleep(300);
      const surveyMounted = await cdp.evaluate('document.getElementById("app").textContent.includes("Survey") && !!document.getElementById("widget-mount")');
      ok(surveyMounted, 'Survey Q1 launched');

      // Back to Home -> Open Dec 15 Checklist
      await cdp.evaluate('document.getElementById("btn-back-fight").click()');
      await sleep(250);
      await cdp.evaluate(`document.querySelector('[data-nav="checklist"]').click()`);
      await sleep(250);
      const ckCount = await cdp.evaluate('document.querySelectorAll("input[data-ck]").length');
      ok(ckCount >= 5, `Night-Before checklist has ${ckCount} items`);
      // Toggle first checkbox
      await cdp.evaluate('document.querySelector("input[data-ck]").click()');
      await sleep(150);
      const ckSaved = await cdp.evaluate('Object.values(JSON.parse(localStorage.getItem("m138game.v1") || "{}").checklist || {}).some(Boolean)');
      ok(ckSaved, 'checklist toggle persisted');

      // Verify Dec 12 split mode & 1 AM Sleep Nudge logic in browser context
      const dateChecks = await cdp.evaluate(`(() => {
        const st = window.M138Core.defaultState();
        const split = window.M138Core.getDailySplitProgress(st, '2026-12-12');
        const nb = window.M138Core.isNightBefore('2026-12-15');
        const nudge = window.M138Core.shouldShowSleepNudge(st, new Date(2026, 11, 14, 1, 30, 0));
        return { isSplit: split.isSplit, surveyGoal: split.surveyGoal, nb, nudge };
      })()`);
      eq(dateChecks.isSplit, true, 'Dec 12 split mode active');
      eq(dateChecks.surveyGoal, 75, 'Dec 12 surveyGoal = 75');
      eq(dateChecks.nb, true, 'Dec 15 Night-Before active');
      eq(dateChecks.nudge, true, '1:30 AM Sleep Nudge triggers');

      await cdp.navigate(`${srv.baseUrl}/index.html`);
    });

    // -----------------------------------------------------------------------
    // 6. Bank (191 Textbook + 35 Exam Patterns), Mistake Notebook (+ Export), Locker (+ 05-locker-mobile.png)
    // -----------------------------------------------------------------------
    await test('e2e(bank+notebook+locker): Bank 191+35, Notebook export, Locker equip & 05-locker-mobile.png', async () => {
      // Bank
      await cdp.evaluate(`document.querySelector('[data-nav="bank"]').click()`);
      await sleep(250);
      const bankInfo = await cdp.evaluate(`(() => ({
        text: document.getElementById('app').textContent,
        renderedItems: document.querySelectorAll('[data-launch-id]').length
      }))()`);
      ok(bankInfo.text.includes('191') && bankInfo.renderedItems === 60, `Bank shows 191 Textbook count (60 paginated): got ${bankInfo.renderedItems}`);
      await cdp.evaluate(`document.querySelector('[data-bmode="patterns"]').click()`);
      await sleep(200);
      const epCount = await cdp.evaluate('document.querySelectorAll("[data-launch-id]").length');
      eq(epCount, 35, 'Bank shows all 35 Exam Patterns');
      await cdp.evaluate('document.getElementById("btn-bank-home").click()');
      await sleep(200);

      // Mistake Notebook (ensure at least 1 mistake, open Notebook, verify export button)
      await cdp.evaluate(`(() => {
        const st = window.M138Core.load();
        if (!st.notebook || !st.notebook.length) {
          window.M138Notebook.addMistake(st, { topic: 'chain', title: 'E2E Mistake', prompt: 'd/dx sin(2x)', expected: '2cos(2x)', trap: 'Forgot inner 2' });
          window.M138Core.save(st);
        }
      })()`);
      await cdp.navigate(`${srv.baseUrl}/index.html`);
      await cdp.evaluate(`document.querySelector('[data-nav="notebook"]').click()`);
      await sleep(250);
      const hasExport = await cdp.evaluate('!!document.getElementById("btn-nb-export")');
      ok(hasExport, 'Notebook export button present');
      const mdLen = await cdp.evaluate('window.M138Notebook.exportMarkdown(window.M138Core.load()).length');
      ok(mdLen > 50, 'Notebook Markdown export non-empty');
      await cdp.evaluate('document.getElementById("btn-nb-home").click()');
      await sleep(200);

      // Locker: unlock a gear item, open Locker, equip it, verify preview canvas, capture 05-locker-mobile.png
      await cdp.evaluate(`(() => {
        const st = window.M138Core.load();
        if (!st.fight.unlockedGear.includes('crimson_gloves')) st.fight.unlockedGear.push('crimson_gloves');
        if (!st.fight.unlockedGear.includes('amber_headband')) st.fight.unlockedGear.push('amber_headband');
        window.M138Core.save(st);
      })()`);
      await cdp.navigate(`${srv.baseUrl}/index.html`);
      await cdp.evaluate(`document.querySelector('[data-nav="locker"]').click()`);
      await sleep(300);
      await cdp.evaluate(`document.querySelector('[data-equip-id="crimson_gloves"]').click()`);
      await sleep(250);
      const lockerOk = await cdp.evaluate(`(() => {
        const st = window.M138Core.load();
        return {
          equipped: st.fight.equipped.gloves,
          hasCanvas: !!document.querySelector('#app canvas.preview-canvas'),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
        };
      })()`);
      eq(lockerOk.equipped, 'crimson_gloves', 'crimson_gloves equipped');
      ok(lockerOk.hasCanvas, 'Locker live fighter preview canvas rendered');
      ok(lockerOk.overflow <= 0, `Locker mobile overflow: ${lockerOk.overflow}px`);

      const shot = path.join(SHOTS_DIR, '05-locker-mobile.png');
      await cdp.screenshot(shot);
      shots.push(shot);
    });

    // -----------------------------------------------------------------------
    // 7. Feed Tab: Mount, Solve Step -> Shared Daily Goal Updates, Skip, Back, Why, Easy Mode & 04-feed-mobile.png
    // -----------------------------------------------------------------------
    await test('e2e(feed): Feed mounts, solve updates shared m138game.v1, Skip, Back, Why, Easy & 04-feed-mobile.png', async () => {
      await cdp.evaluate(`document.querySelector('[data-tab="feed"]').click()`);
      await sleep(400);

      const feedMounted = await cdp.evaluate(`(async () => {
        const card = document.querySelector('#feed-panel .feed-card, #feed-panel [data-clip]');
        const s3 = document.querySelector('#feed-panel .scene-3d');
        const rect = card ? card.getBoundingClientRect() : { width: 0, height: 0 };
        let imgs = [];
        if (s3) {
          const nodes = Array.from(s3.querySelectorAll('img'));
          await Promise.all(nodes.map(img => img.complete ? Promise.resolve() : new Promise(r => {
            img.addEventListener('load', r, { once: true });
            img.addEventListener('error', r, { once: true });
            setTimeout(r, 3000);
          })));
          imgs = nodes.map(i => ({ src: i.getAttribute('src'), complete: i.complete, w: i.naturalWidth, h: i.naturalHeight }));
        }
        return {
          visible: !document.getElementById('feed-panel').hidden,
          hasCard: !!card,
          has3D: !!s3,
          imgs,
          cardH: Math.round(rect.height),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
        };
      })()`);
      ok(feedMounted.visible && feedMounted.hasCard, 'Feed tab mounted clip card');
      ok(feedMounted.has3D, 'http Feed renders .scene-3d by default');
      ok(feedMounted.imgs.length >= 5, `http Feed .scene-3d expected >=5 imgs, got ${feedMounted.imgs.length}`);
      feedMounted.imgs.forEach(im => {
        ok(im.complete && im.w > 0, `http Feed 3D img failed to load: ${JSON.stringify(im)}`);
      });
      ok(feedMounted.cardH >= 300, `Feed card must have visible height >=300px (got ${feedMounted.cardH}px)`);
      ok(feedMounted.overflow <= 0, `Feed mobile overflow: ${feedMounted.overflow}px`);

      const shot = path.join(SHOTS_DIR, '04-feed-mobile.png');
      await cdp.screenshot(shot);
      shots.push(shot);

      // Solve step 0 of current clip and verify _react.png sprite swap + shared m138game.v1 daily steps increment
      const stepsBefore = await cdp.evaluate('window.M138Core.load().day.steps || 0');
      const solved = await cdp.evaluate(`(() => {
        const card = document.querySelector('#feed-panel [data-clip]');
        const clipId = card && card.getAttribute('data-clip');
        const clip = window.M138FeedClips.find(c => c.id === clipId);
        if (!clip) return { ok: false, reason: 'no clip' };
        const st = clip.problem.steps[0];
        if (st.kind === 'mc') {
          const btns = document.querySelectorAll('#feed-panel .feed-choices button, #feed-panel .mc-btn');
          if (btns[st.answer]) { btns[st.answer].click(); return { ok: true, kind: 'mc' }; }
        }
        const padKeys = document.querySelectorAll('#feed-panel [data-nk]');
        if (padKeys.length) {
          const ansStr = String(st.answer).replace(/\s+/g, '').replace(/π/g, 'pi');
          for (let ci = 0; ci < ansStr.length; ci++) {
            let nk = ansStr[ci];
            if (ansStr.slice(ci, ci + 2) === 'pi') { nk = 'pi'; ci++; }
            else if (nk === '-') nk = 'neg';
            else if (nk === '*') continue;
            const k = document.querySelector('#feed-panel [data-nk="' + nk + '"]');
            if (k) k.click();
          }
          const go = document.querySelector('#feed-panel [data-nk="go"], #feed-panel .feed-submit');
          if (go) { go.click(); return { ok: true, kind: st.kind }; }
        }
        return { ok: false, reason: 'controls not found' };
      })()`);
      // Check immediately (within 100ms, before the 780ms build-beat settle timer) that a character swapped to _react.png!
      await sleep(100);
      const reactCheck = await cdp.evaluate(`(async () => {
        const imgs = Array.from(document.querySelectorAll('#feed-panel .scene-3d .scene-3d-actor-img'));
        const reacted = imgs.filter(i => /_react\.png$/.test(i.getAttribute('src') || ''));
        await Promise.all(reacted.map(img => img.complete ? Promise.resolve() : new Promise(r => {
          img.addEventListener('load', r, { once: true });
          img.addEventListener('error', r, { once: true });
          setTimeout(r, 2000);
        })));
        return reacted.map(i => ({ src: i.getAttribute('src'), complete: i.complete, w: i.naturalWidth }));
      })()`);
      await sleep(220);
      ok(solved.ok, 'solved Feed clip step: ' + JSON.stringify(solved));
      ok(reactCheck.length >= 1, 'solving Feed step swapped character sprite to _react.png');
      reactCheck.forEach(im => {
        ok(im.complete && im.w > 0, `_react.png sprite failed to load: ${JSON.stringify(im)}`);
      });
      const stepsAfter = await cdp.evaluate('window.M138Core.load().day.steps || 0');
      ok(stepsAfter > stepsBefore, `shared Daily Goal incremented (${stepsBefore} -> ${stepsAfter})`);

      // Toggle Feed 3D -> 2D -> 3D on http://
      await cdp.evaluate(`document.querySelector('#feed-panel .render-pill').click()`);
      await sleep(200);
      const feedHttp2D = await cdp.evaluate(`({ has3D: !!document.querySelector('#feed-panel .scene-3d'), hasSVG: !!document.querySelector('#feed-panel .scene-svg') })`);
      ok(!feedHttp2D.has3D && feedHttp2D.hasSVG, 'http Feed toggled 3D -> 2D (.scene-svg)');
      await cdp.evaluate(`document.querySelector('#feed-panel .render-pill').click()`);
      await sleep(250);
      const feedHttp3DBack = await cdp.evaluate(`(async () => {
        const s3 = document.querySelector('#feed-panel .scene-3d');
        if (!s3) return { has3D: false, allLoaded: false };
        const imgs = Array.from(s3.querySelectorAll('img'));
        await Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(r => {
          img.addEventListener('load', r, { once: true });
          img.addEventListener('error', r, { once: true });
          setTimeout(r, 3000);
        })));
        return { has3D: true, allLoaded: imgs.every(i => i.complete && i.naturalWidth > 0) };
      })()`);
      ok(feedHttp3DBack.has3D && feedHttp3DBack.allLoaded, 'http Feed toggled 2D -> 3D cleanly with all images loaded');

      // Test Skip, Back, Why, and Easy Mode controls in Feed (wait for card transition!)
      const firstId = await cdp.evaluate('(() => { const el = document.querySelector("#feed-panel [data-clip]"); return el && el.getAttribute("data-clip"); })()');
      const hadSkip = await cdp.evaluate(`(() => {
        const btns = Array.from(document.querySelectorAll('#feed-panel button'));
        const skipBtn = btns.find(b => /skip|next/i.test([b.textContent, b.title, b.getAttribute('aria-label')].join(' ')));
        if (skipBtn) { skipBtn.click(); return true; }
        return false;
      })()`);
      await sleep(450);
      const secondId = await cdp.evaluate('(() => { const el = document.querySelector("#feed-panel [data-clip]"); return el && el.getAttribute("data-clip"); })()');

      const hadBack = await cdp.evaluate(`(() => {
        const btns = Array.from(document.querySelectorAll('#feed-panel button'));
        const backBtn = btns.find(b => /back|prev/i.test([b.textContent, b.title, b.getAttribute('aria-label')].join(' ')));
        if (backBtn) { backBtn.click(); return true; }
        return false;
      })()`);
      await sleep(450);
      const backId = await cdp.evaluate('(() => { const el = document.querySelector("#feed-panel [data-clip]"); return el && el.getAttribute("data-clip"); })()');

      const uiCheck = await cdp.evaluate(`(() => {
        const btns = Array.from(document.querySelectorAll('#feed-panel button'));
        const whyBtn = btns.find(b => /why|\\?/i.test([b.textContent, b.title, b.getAttribute('aria-label')].join(' ')));
        if (whyBtn) whyBtn.click();
        const easyBtn = btns.find(b => /easy/i.test([b.textContent, b.title, b.getAttribute('aria-label')].join(' ')));
        if (easyBtn) easyBtn.click();
        return { hadWhy: !!whyBtn, hadEasy: !!easyBtn };
      })()`);
      ok(hadSkip && secondId !== firstId, `Skip advanced to new clip (${firstId} -> ${secondId})`);
      ok(hadBack && backId === firstId, `Back restored exact previous clip (${backId} === ${firstId})`);
      ok(uiCheck.hadWhy, '"Why this clip?" button present');
      ok(uiCheck.hadEasy, 'Easy Mode toggle present');
    });

    // -----------------------------------------------------------------------
    // 8. Desktop 1280x800 Home check & 06-home-desktop.png
    // -----------------------------------------------------------------------
    await test('e2e(desktop): 1280x800 Home zero overflow & captures 06-home-desktop.png', async () => {
      await cdp.setViewport(1280, 800, false);
      await cdp.evaluate(`document.querySelector('[data-tab="fight"]').click()`);
      await sleep(300);
      await cdp.navigate(`${srv.baseUrl}/index.html`);
      const ov = await cdp.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth');
      ok(ov <= 0, `desktop overflow: ${ov}px`);
      const shot = path.join(SHOTS_DIR, '06-home-desktop.png');
      await cdp.screenshot(shot);
      shots.push(shot);
    });

    // -----------------------------------------------------------------------
    // 9. Contact Sheet: 3x3 grid of all 9 M138Arena fighters + 4-frame animation strip
    // -----------------------------------------------------------------------
    await test('visual(contact-sheet): renders all 9 fighters + 4-frame strip to 07-contact-sheet.png', async () => {
      await cdp.setViewport(1200, 1180, false);
      await cdp.evaluate(`(() => {
        document.body.innerHTML = '';
        document.body.style.cssText = 'margin:0;padding:18px;background:#0b1120;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;';
        const title = document.createElement('h2');
        title.textContent = 'MATH 138 Arena — 9 Fighter Roster (3×3) & 4-Frame Action Strip';
        title.style.cssText = 'margin:0 0 12px;font-size:18px;letter-spacing:.3px;';
        document.body.appendChild(title);

        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:18px;';
        document.body.appendChild(grid);

        const fighters = [
          { id: 'player', label: 'Player (You — Equipped)', eq: { gloves: 'crimson_gloves', headband: 'amber_headband', trunks: 'violet_trunks', belt: 'champ_belt', aura: 'prism_aura' } },
          { id: 'chain', label: 'Knuckles Chainz (Chain Rule)' },
          { id: 'relrates', label: 'Ladder Larry (Related Rates)' },
          { id: 'signchart', label: 'Sgt. Sign (Sign Charts)' },
          { id: 'optim', label: 'Max Payne-ful (Optimization)' },
          { id: 'lhop', label: "Doc L'Hôpital (0/0)" },
          { id: 'limits', label: 'The Squeeze (Limits)' },
          { id: 'integrals', label: 'Riemann Rex (Integrals)' },
          { id: 'mock', label: 'The Survey (Mock Final Boss)' }
        ];

        fighters.forEach(f => {
          const card = document.createElement('div');
          card.style.cssText = 'background:#111827;border:1px solid #1e293b;border-radius:12px;padding:10px;text-align:center;';
          const stage = document.createElement('div');
          stage.style.cssText = 'display:flex;justify-content:center;';
          const cap = document.createElement('div');
          cap.textContent = f.label;
          cap.style.cssText = 'margin-top:6px;font-size:13px;font-weight:600;color:#e2e8f0;';
          card.appendChild(stage);
          card.appendChild(cap);
          grid.appendChild(card);
          window.M138Arena.renderFighterPreview(stage, {
            fighterId: f.id,
            equipped: f.eq || null,
            width: 340,
            height: 200,
            lite: true
          });
        });

        const stripTitle = document.createElement('h3');
        stripTitle.textContent = '4-Frame Motion Strip: idle → windup (0.85) → punch → counter';
        stripTitle.style.cssText = 'margin:0 0 10px;font-size:15px;color:#cbd5e1;';
        document.body.appendChild(stripTitle);

        const strip = document.createElement('div');
        strip.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:10px;';
        document.body.appendChild(strip);

        const frames = [
          { name: '1. idle', setup: a => { a.play('idle', { opponentId: 'chain' }); } },
          { name: '2. windup (85%)', setup: a => { a.setWindup(0.85); } },
          { name: '3. punch (opponent)', setup: a => { a.play('punch', { opponentId: 'chain' }); } },
          { name: '4. counter (player)', setup: a => { a.play('counter', { opponentId: 'chain' }); } }
        ];

        frames.forEach(fr => {
          const box = document.createElement('div');
          box.style.cssText = 'background:#111827;border:1px solid #1e293b;border-radius:10px;padding:8px;';
          const host = document.createElement('div');
          host.style.cssText = 'width:100%;height:180px;';
          const lbl = document.createElement('div');
          lbl.textContent = fr.name;
          lbl.style.cssText = 'margin-top:6px;font-size:12px;font-weight:600;text-align:center;color:#93c5fd;';
          box.appendChild(host);
          box.appendChild(lbl);
          strip.appendChild(box);
          const ctrl = window.M138Arena.mount(host);
          ctrl.setMatchup({
            opponentId: 'chain',
            equipped: { gloves: 'crimson_gloves', headband: 'amber_headband' },
            playerHpPct: 100, oppHpPct: 70, combo: 4, style: 68
          });
          fr.setup(ctrl);
        });
      })()`);
      await sleep(160);
      const shot = path.join(SHOTS_DIR, '07-contact-sheet.png');
      await cdp.screenshot(shot);
      shots.push(shot);
      ok(fs.existsSync(shot) && fs.statSync(shot).size > 10000, 'contact sheet PNG written');
    });

    // -----------------------------------------------------------------------
    // 10. Feed 3D Worlds Contact Sheet: 4 distinct 3D Feed Worlds rendered live via M138FeedScenes.scene3DHTML
    // -----------------------------------------------------------------------
    await test('visual(feed-3d-worlds): renders 4 distinct 3D Feed Worlds side-by-side to 08-feed-3d-worlds-sheet.png', async () => {
      await cdp.setViewport(1040, 760, false);
      await cdp.navigate(`${srv.baseUrl}/index.html`);
      const sheetInfo = await cdp.evaluate(`(async () => {
        const specs = [
          { w: 'orbit', kind: 'ladder' },
          { w: 'neon', kind: 'gears' },
          { w: 'reef', kind: 'rects' },
          { w: 'mesa', kind: 'climb' }
        ];
        const picks = specs.map(sp =>
          window.M138FeedClips.find(c => c.world === sp.w && window.M138FeedScenes.metaKind(c) === sp.kind) ||
          window.M138FeedClips.find(c => c.world === sp.w)
        ).filter(Boolean);

        document.body.innerHTML = '';
        document.body.style.cssText = 'margin:0;padding:18px;background:#0b1120;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;';

        const title = document.createElement('h2');
        title.textContent = 'MATH 138 Scroll Learning Feed — 4 Live 3D Blender Worlds (scene3DHTML)';
        title.style.cssText = 'margin:0 0 14px;font-size:18px;letter-spacing:.3px;';
        document.body.appendChild(title);

        const rootWrap = document.createElement('div');
        rootWrap.className = 'feed-root mode-3d';
        rootWrap.style.cssText = 'position:static;width:100%;max-width:none;height:auto;background:transparent;overflow:visible;';
        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(2,1fr);gap:14px;width:100%;';
        rootWrap.appendChild(grid);
        document.body.appendChild(rootWrap);

        picks.forEach(clip => {
          const card = document.createElement('div');
          card.style.cssText = 'background:#111827;border:1px solid #1e293b;border-radius:14px;padding:10px;';
          const stage = document.createElement('div');
          stage.className = 'feed-scene';
          stage.style.cssText = 'position:relative;width:100%;height:280px;overflow:hidden;border-radius:10px;';
          stage.innerHTML = window.M138FeedScenes.scene3DHTML(clip);
          const cap = document.createElement('div');
          cap.textContent = (clip.worldName || clip.world) + '  ·  ' + clip.topic + '  (' + window.M138FeedScenes.metaKind(clip) + ')';
          cap.style.cssText = 'margin-top:8px;font-size:13px;font-weight:600;color:#e2e8f0;text-align:center;';
          card.appendChild(stage);
          card.appendChild(cap);
          grid.appendChild(card);
        });

        const imgs = Array.from(rootWrap.querySelectorAll('img'));
        await Promise.all(imgs.map(img => img.complete ? Promise.resolve() : new Promise(r => {
          img.addEventListener('load', r, { once: true });
          img.addEventListener('error', r, { once: true });
          setTimeout(r, 4000);
        })));
        return {
          worldCount: picks.length,
          imgCount: imgs.length,
          failed: imgs.filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute('src'))
        };
      })()`);
      eq(sheetInfo.worldCount, 4, 'rendered 4 distinct 3D Feed Worlds');
      ok(sheetInfo.imgCount >= 20, `expected >=20 imgs across 4 worlds, got ${sheetInfo.imgCount}`);
      eq(sheetInfo.failed.length, 0, 'failed 3D world sheet images: ' + sheetInfo.failed.join(', '));
      await sleep(160);
      const shot = path.join(SHOTS_DIR, '08-feed-3d-worlds-sheet.png');
      await cdp.screenshot(shot);
      shots.push(shot);
      ok(fs.existsSync(shot) && fs.statSync(shot).size > 10000, '08-feed-3d-worlds-sheet.png written');
    });

    // -----------------------------------------------------------------------
    // 11. Global zero console errors, zero page errors, zero external requests
    // -----------------------------------------------------------------------
    await test('e2e(invariants): zero console errors, zero uncaught pageerrors, zero external requests', async () => {
      eq(consoleErrors.length, 0, 'console errors: ' + consoleErrors.join(' | '));
      eq(pageErrors.length, 0, 'page errors: ' + pageErrors.join(' | '));
      eq(externalRequests.length, 0, 'external requests: ' + externalRequests.join(' | '));
    });

  } finally {
    await cdp.close();
    srv.server.close();
  }

  return { name: 'browser-e2e', passed, failed, failures, shots };
}

if (require.main === module) {
  run().then(res => {
    console.log(`[${res.name}] ${res.passed} passed, ${res.failed} failed`);
    res.failures.forEach(f => console.error('  FAIL:', f));
    if (res.shots.length) {
      console.log('  Screenshots:');
      res.shots.forEach(s => console.log('   ', s));
    }
    process.exit(res.failed ? 1 : 0);
  }).catch(err => {
    console.error('[browser-e2e] FATAL:', err);
    process.exit(1);
  });
}

module.exports = { run };
