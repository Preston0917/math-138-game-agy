# MATH 138 Fight Club — Calculus I Arena & Scroll Learning Feed

100% deterministic, zero-network, static HTML/CSS/JS practice app for **MATH 138 (Calculus I, Stewart 5e §§2.2–5.4)** built for the **Wed Dec 16, 2026 (3:15–5:45 PM ET, KUPF 104)** comprehensive final exam.

Works directly on **GitHub Pages** and **`file://`** with zero build step and strict `connect-src 'none'` CSP.

## Core Modes & Features

1. **🥊 Fight Arena (`#app`)**
   - **2D Articulated Fight Stage (`js/arena-renderer.js`):** 9 completely distinct fighter silhouettes & props (Player with live visibly-rendered equipped gear + 7 chapter bosses + The Survey), chapter-tied signature moves with anticipation, ring translation, squash/stretch, impact sparks, brief hitstop, and a hard `<= 900ms` animation cap (`ANIM_MAX_MS = 900`).
   - **Recall Wind-up vs Charge-up:** Fast Recall steps run a 5–9s telegraph wind-up; computation steps are untimed. Missing or timing out triggers a Hit (resets Combo/Style, reveals exact misconception/trap, logs to Mistake Notebook, switches step to untimed — **zero lives lost, zero XP lost**).
   - **Teacher-Style Worked Worksheet:** Live lined solution sheet builds as you solve each step (`shown` tag for revealed steps).
   - **Zero-Friction Phone & Mac Inputs (`js/input-widgets.js`):** Large 50px+ MC targets (`1–4`), custom 4×4 `.numpad` with `π` (`#pikey`) and `inputmode="none"`, interactive per-cell Sign Chart & Riemann Tables, interactive SVG Coordinate Plots (`points` & `regions`), and crisp SVG prompt graphs.
   - **Retention & Study Hooks:** 150-step Daily Goal (automatically splitting into `75 Practice + 75 Survey` from Dec 12–16), Forgiving Streak (6 steps/day, weekly rest day, auto Streak Freezes, 24h 12-step Mend Run, halve-not-zero + 2× XP Comeback), Leitner `1/2/4/7d` spaced review, Daily Fight Card (3×3), Variable Loot Drops on correct steps, Gear Locker with live preview, Mistake Notebook with offline `.md` export, Dec 15 Night-Before Checklist, and 1 AM ET tap-through Sleep Nudge.

2. **👑 Survey (Mock Final)**
   - 10-question untimed comprehensive exam in syllabus order (`2.2–5.4`) with final score, letter grade, Best Score tracker, and 1-tap weak-topic rematches.

3. **📚 Textbook (191) & Exam Patterns**
   - All **191 Stewart 5e exercises (`2.2–5.4`)** filterable by section/topic plus **Exam & Quiz Mistake-Pattern Drills** ranked by weakness.

4. **📱 Scroll Learning Feed (`#feed-panel`)**
   - 7 original Worlds (zero licensed IP), 72+ code-verified micro-story calculus clips across all 17 topics, animated chapter scenes, Weak Spot weighting, free Skip + swipe-back, adaptive Easy Mode, and shared `m138game.v1` progress.

## Running Locally

Open `index.html` directly via `file://`, or serve locally:

```bash
python3 -m http.server 8080
# Open http://localhost:8080 (or http://localhost:8080/#feed)
```

## Verification & Tests

```bash
# Syntax check all JS modules
for f in js/*.js; do node --check "$f"; done

# Run full verification suite (if test/ scripts present)
node test/run-all.js
```
