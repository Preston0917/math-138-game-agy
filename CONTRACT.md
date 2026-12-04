# MATH 138 Game — Shared Module Contract (`/Volumes/Dev/code/agy-math-138-game`)

All files are plain static HTML/CSS/JS with **zero build step**, working identically on GitHub Pages AND `file://` (classic IIFE scripts attaching `window.M138*` globals; also export via `if (typeof module !== 'undefined' && module.exports) module.exports = ...` for Node tests).

## Hard Constraints
1. **Deterministic only, zero runtime AI.** Strict CSP `connect-src 'none'`. Zero network calls.
2. **Never touch WebAssign, Canvas, or `/Volumes/Dev/code/Math-138-game-spec` (read-only reference only).**
3. **Zero PII.** Never include real student names, student IDs, signatures, or photos from `reference-photos/`.
4. **No dark patterns:** No lives, no XP loss on wrong answer, no lockouts, no forced fails, no fake leaderboards/classmates, no push spam, no ads/telemetry.
5. **Phone-first portrait (390x844)** with tap MC + on-screen 4x4 numpad (with `π`), plus full Mac keyboard support (`1-4`, digits, `Enter`, arrows).
6. **All gameplay animations `<= 900ms` (`ANIM_MAX_MS = 900`)** and NEVER block input.

## Script Load Order in `index.html`
1. `js/mathfmt.js` → `window.M138Fmt`
2. `js/items.js` → `window.M138Items`
3. `js/core.js` → `window.M138Core`
4. `js/fight.js` → `window.M138Fight`
5. `js/notebook.js` → `window.M138Notebook`
6. `js/engine.js` → `window.M138Engine`
7. `js/steps.js` → `window.M138Steps`
8. `js/textbook.js` → `window.M138Textbook`
9. `js/exam-patterns.js` → `window.M138ExamPatterns`
10. `js/arena-renderer.js` → `window.M138Arena`
11. `js/input-widgets.js` → `window.M138Widgets`
12. `js/worlds.js` → `window.M138Worlds`
13. `js/clip-lib.js` → `window.M138ClipLib`
14. `js/feed-clips.js` → `window.M138FeedClips`
15. `js/feed-core.js` → `window.M138FeedCore`
16. `js/feed-scenes.js` → `window.M138FeedScenes`
17. `js/feed-ui.js` → `window.M138Feed`
18. `js/app.js` → boots unified app

## 17 Exact Calculus Topic IDs (Stewart 5e, 2.2–5.4)
| ID | Name | Section | Opponent ID | Prior Weight |
|---|---|---|---|---|
| `chain` | Chain Rule | 3.4 | `chain` | 1.00 |
| `relrates` | Related Rates | 4.1 | `relrates` | 0.95 |
| `shapes` | Sign Charts & Curve Shapes | 4.3 | `signchart` | 0.92 |
| `maxmin` | Extrema & Critical Points | 4.2 | `signchart` | 0.90 |
| `optim` | Optimization | 4.6 | `optim` | 0.88 |
| `lhop` | L'Hôpital's Rule | 4.5 | `lhop` | 0.85 |
| `lim` | Limits & Limit Laws | 2.2–2.3 | `limits` | 0.82 |
| `liminf` | Limits at Infinity & Asymptotes | 2.5 | `limits` | 0.78 |
| `prodquot` | Product & Quotient Rules | 3.2 | `chain` | 0.75 |
| `posvel` | Position, Velocity & Rates | 3.8 | `relrates` | 0.72 |
| `implicit` | Implicit Differentiation | 3.5 | `chain` | 0.70 |
| `trig` | Trig Derivatives | 3.3 | `chain` | 0.68 |
| `logder` | Log & Exp Derivatives | 3.7 | `chain` | 0.68 |
| `antider` | Antiderivatives & IVP | 4.8 | `integrals` | 0.90 |
| `riemann` | Areas & Riemann Sums | 5.1 | `integrals` | 0.80 |
| `defint` | Definite Integrals & FTC | 5.2–5.4 | `integrals` | 0.85 |
| `power` | Derivatives, Tangents & Parent Curves | 2.6–3.1 | `chain` | 0.60 |

## Module APIs

### `window.M138Fmt` (`js/mathfmt.js`)
- `render(str)` → safe HTML string (escapes HTML first; converts `$...$` with `\frac`, `\sqrt`, `\int`, `\lim`, `\to`, `\infty`, `\pi`, `\pm`, `\le`, `\ge`, `\ne`, `\cdot`, `\times`, `\theta`, `\Delta`, `\approx`, `^`, `_`, trig/ln; converts markdown `|...|` tables to `<table class="mdt">`).
- `renderPlain(str)` → clean Unicode math text for export/ARIA.

### `window.M138Items` (`js/items.js`)
- `GEAR`: array of `{ id, name, slot: 'gloves'|'headband'|'trunks'|'belt'|'aura', rarity: 'common'|'rare'|'epic', color, accent, desc, source }`
  - Must include opponent 1st-win gear (`crimson_gloves`, `amber_headband`, `violet_trunks`, `emerald_gloves`, `sky_headband`, `rose_trunks`, `teal_gloves`) + milestones (`gold_gloves`, `champ_belt`, `royal_headband`) + rare loot cosmetics.
- `MOVES`: array of `{ id, name, opponentId, rarity, desc }`
- `MILESTONES`: array of `{ id, gearId, label, check(fightState) }` (`gold_gloves` @ 5 wins, `champ_belt` @ 1 completed Fight Card, `royal_headband` @ 12 wins)
- `getGear(id)`, `getMove(id)`
- `rollLoot(state, { combo, clean, rng })` → `null` or `{ type: 'move'|'gear'|'xp', item?, xp?, label }` (ONLY called on correct steps; chance `min(0.35, 0.10 + 0.02*min(combo,10) + (clean?0.03:0))`)
- `equip(state, gearId)` → updates `state.fight.equipped[gear.slot] = gearId`
- `getEquipped(state)` → `{ gloves, headband, trunks, belt, aura }` (resolved gear objects or null)

### `window.M138Core` (`js/core.js`)
- Constants: `STORAGE_KEY = 'm138game.v1'`, `DAILY_GOAL = 150`, `STREAK_MOVES = 6`, `MEND_MOVES = 12`, `HINT_COST = 2`, `LEITNER_DAYS = [1, 2, 4, 7]`, `FINAL_DATE = '2026-12-16'`, `SURVEY_SPLIT_START = '2026-12-12'`, `NIGHT_BEFORE_DATE = '2026-12-15'`.
- `TOPICS` (17 objects above), `TOPIC_MAP` (`{ [id]: topicObj }`).
- `defaultState()`, `load()`, `save(state)`, `resetState()`.
- `todayKey(date?)` (YYYY-MM-DD in local/ET calendar), `daysBetween(d1, d2)`, `daysUntilFinal(date?)`, `isSurveySplitDay(date?)`, `isNightBefore(date?)`.
- `shouldShowSleepNudge(state, date?)` (1:00–4:59 AM, once per night via `state.nudgeNight`), `dismissSleepNudge(state, date?)`.
- `recordStep(state, { topic, correct, clean, hintsUsed, revealed, source, isSurvey, now })`:
  - Increments daily/total steps ONLY when `correct || revealed` (solved steps!).
  - Updates `todaySurveySteps` when `isSurvey`.
  - Updates forgiving streak: 6 steps/day, 1 free weekly rest day, auto-applied Streak Freezes (1 earned per 5 streak days, cap 2), 24h Mend Run (12 steps when gap=2), longer break halves count `max(1, floor(before/2))`, preserves `best`, grants 2x XP Comeback for that day (`comebackDate`).
  - Updates Leitner box (`1/2/4/7d`): `recordProblemResult(state, { topic, clean, wrongCount, revealed, now })` advances box on clean, resets to 0 on revealed or `wrongCount >= 2`.
  - Computes XP: clean `6 + min(combo||0, 5)`, helped `max(2, 6 - 2*(hintsUsed||0))`, revealed `1`, multiplied by `2` if comeback2x active. Never subtracts XP on wrong answers!
  - Returns `{ xpEarned, streakEvent, dailyGoalReached, comeback2x }`.
- `spendHint(state)` → deducts `min(state.xp, HINT_COST)` (NEVER blocks if XP < 2!).
- `isDue(state, topic, date?)`, `dueTopics(state, date?)`, `weaknessRank(state)`.
- `getDailySplitProgress(state, date?)` → `{ total, goal: 150, isSplit, practiceSteps, practiceGoal, surveySteps, surveyGoal }`.
- `parseMathValue(str)` → finite Number or `NaN` (supports integers, fractions `-3/4`, decimals, `pi`/`π`, `2pi`, `pi/6`, `-pi/3`, `sqrt(2)`, `1/(2*sqrt(2))`, `e`, `ln(2)` — deterministic parser, NO `eval`!).
- `checkAnswer(step, userInput)` → `{ ok: boolean, normalized?: string }` supporting `mc`, `num`, `dec`, `table`, `plot`.

### `window.M138Fight` (`js/fight.js`)
- Constants: `ANIM_MAX_MS = 900`, `MOCK_LEN = 10`, `CARD_ROUNDS = 3`, `CARD_PER_ROUND = 3`.
- `OPPONENTS`: 8 objects (`chain`, `relrates`, `signchart`, `optim`, `lhop`, `limits`, `integrals`, `mock`) with `{ id, name, title, color, accent, topics, sigMove, sigMoveId, sigDesc, gearId, hp, tagline }`.
- `MOCK_BLUEPRINT`: 10 exam-order topic IDs `['lim','liminf','power','prodquot','chain','implicit','relrates','shapes','optim','defint']`.
- `getOpponent(id)`, `opponentForTopic(topicId)`, `ensureFightState(state)`.
- `stepPace(step)` → `'recall'` or `'compute'` (explicit `step.pace` wins; else MC not starting with `Differentiate` → `'recall'`, else `'compute'`).
- `windupMs(step)` → `Math.max(5000, Math.min(9000, 3500 + (step.prompt || '').length * 25))`.
- `buildFightCard(state, date?)` → `{ date, rounds: [[{ opponentId, topic, done }, ...], ...], completed: boolean }` (persisted daily in `state.fight.fightCard`, due-review opponents prioritized first).
- `recordFightStep(state, { opponentId, topic, pace, correct, clean, hintsUsed, revealed, timedOut, isSurvey, now, rng })` → updates combo/style (`0` on Hit, `+1` on correct), calls `M138Core.recordStep`, rolls `M138Items.rollLoot` ONLY on `correct`, returns `{ outcome: 'dodge'|'counter'|'hit'|'reveal', xpEarned, combo, style, loot, streakEvent }`.
- `recordFightWin(state, opponentId, { cardRound?, cardSlot?, now? })` → increments wins, unlocks 1st-win move + gear, checks milestones & Fight Card completion, returns `{ newlyUnlocked, cardCompleted }`.
- `scoreSurvey(results)` → `{ score, max: 10, pct, gradeLetter, weakTopics }` (`1` clean, `0.5` helped/wrong, `0` revealed).
- `recordSurveyFinish(state, summary, now?)` → updates `state.fight.bestSurvey` and survey history.

### `window.M138Notebook` (`js/notebook.js`)
- `ensureNotebook(state)` → ensures `state.notebook` array (cap 150 newest entries).
- `addMistake(state, { topic, problemId, title, prompt, stepPrompt, userAnswer, expected, trap, explain, workedSteps, now })`
- `listMistakes(state, { topic?, resolved? })`
- `markResolved(state, entryId)`
- `clearResolved(state)`
- `exportMarkdown(state)` → crisp Markdown study sheet of missed problems & worked steps (zero PII).

### Problem & Step Schema (`M138Engine`, `M138Steps`, `M138Textbook`, `M138ExamPatterns`)
```js
{
  id: string,
  topic: TopicId,
  section: string,
  level: 1 | 2 | 3,
  source: 'gen' | 'textbook' | 'exam-pattern',
  title: string,
  prompt: string,
  graph?: {
    xMin, xMax, yMin, yMax,
    curves?: [{ pts: [[x,y],...], color?, dashed?, label? }],
    holes?: [[x,y],...],
    dots?: [[x,y],...],
    asymptotes?: [{ type:'v'|'h', val: number, label? }]
  },
  steps: [
    {
      kind: 'mc' | 'num' | 'dec' | 'table' | 'plot',
      pace?: 'recall' | 'compute',
      prompt: string,
      choices?: string[],          // for mc
      answer: number | string,     // mc index | exact num/frac string | dec target
      tol?: number,                // for dec (default 0.02)
      allowPi?: boolean,           // show π button
      table?: {
        headers: string[],
        rows: [{ label: string, cells: [{ kind:'text'|'num'|'sign'|'pick', text?, answer?, options?, tol? }] }]
      },
      plot?: {
        mode: 'points' | 'regions',
        xMin, xMax, yMin, yMax,
        curves?: [{ pts: [[x,y],...], color? }],
        targets?: [{ x, y, tol?, label? }],
        regions?: [{ x0, x1, kind:'incdec'|'concav', answer:'inc'|'dec'|'up'|'down', label? }]
      },
      hint: string,
      explain: string,
      trap?: string,
      workLine?: string
    }
  ],
  verify?: object
}
```
- `window.M138Engine`: `generate(topic, level?, seed?)`, `generateForOpponent(opponentId, level?, seed?)`, `generateSurvey(seed?)`, `listTopics()`, `seedRng(seed)`.
- `window.M138Steps`: `buildSteps(topic, level, rng)` (internal step builder used by `M138Engine`, also testable directly).
- `window.M138Textbook`: `all()`, `byTopic(topic)`, `bySection(section)`, `get(id)`, `sections()`, `count()` (191 Stewart exercises, 2.2–5.4).
- `window.M138ExamPatterns`: `all()`, `byTopic(topic)`, `byWeakness()`, `get(id)`, `count()` (targeted drills for every Exam 1/2 & Quiz 2–9 mistake pattern, zero PII).

### `window.M138Arena` (`js/arena-renderer.js`)
- `mount(containerEl)` → creates responsive high-DPI 2D fight arena stage (SVG/Canvas), returns controller:
  - `setMatchup({ opponentId, equipped, playerHpPct, oppHpPct, combo, style })`
  - `setWindup(fraction0to1)` (telegraphs opponent punch charge during Recall timer)
  - `play(animType, { opponentId, onDone? })` where `animType` is `'idle'|'punch'|'dodge'|'counter'|'hit'|'ko'|'victory'` (strictly `<= 900ms`, immediately interruptible!)
  - `setLite(bool)` (disables heavy effects on low battery or reduced motion)
  - `destroy()`

### `window.M138Widgets` (`js/input-widgets.js`)
- `renderStepInput(containerEl, step, { onSubmit, onHint, fightMode, allowKeyboard })` → mounts the right interactive widget (`mc`, `num`/`dec` with 4x4 numpad + optional `π`, `table` with per-cell sign/pick/num checking, `plot` with tap-to-place grid points or tap regions `↗/↘` `∪/∩`) and returns `{ focus(), reveal(), lock(), destroy(), handleKey(e) }`.
- `renderPromptGraph(containerEl, graphSpec)` → renders crisp SVG coordinate graph for limit/curve questions (holes, closed dots, asymptotes, multi-curves).

### `window.M138Feed` (`js/feed-ui.js`)
- `mount(containerEl, { onProgressChange })` → mounts vertical Scroll Learning Feed inside `#feed-panel`, sharing `M138Core`/`M138Fight` state (`m138game.v1`) and Feed state (`m138feed.v1`).
- Returns `{ activate(), deactivate(), refresh(), handleKey(e), destroy() }`.
