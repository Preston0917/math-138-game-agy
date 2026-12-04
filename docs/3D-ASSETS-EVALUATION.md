# 3D Assets Evaluation — Grok Research vs. Offline Procedural Blender Pipeline

**Decision:** Keep the **2D-first articulated Canvas engine** (`window.M138Arena`) as the shipping renderer for the Dec 16, 2026 MATH 138 final (per ADR-0001). Reject all AI SaaS 3D generators. Use our **verified offline procedural Blender 5.3 pipeline** (`tools/blender-3d/build_3d_fighters.py`) as the zero-bloat, zero-IP-risk 3D upgrade path if Preston is playing daily by Dec 9 or post-final.

---

## 1. Skeptical Evaluation of Grok's AI 3D Research (Rejected for Dec 16)

Vendor benchmarks and X/Twitter hype threads pitch one-click text/image-to-3D workflows. Every external AI 3D tool fails at least two hard constraints of this project (strict mobile budgets, offline CSP `connect-src 'none'`, zero IP/license traps, and zero distraction from practice reps):

| Tool / Stack | Reality Check (Dec 2026) | Why Rejected for Dec 16 |
| --- | --- | --- |
| **Meshy** (6 / 7.1 / Smart Topology) | Free tier (100 cr/mo) is **CC BY 4.0** (public, requires attribution); API & private ownership require paid Pro ($20/mo). `lowpoly` model retired Oct 30, 2026; `meshy-7` retires Dec 31, 2026. | Raw meshes routinely land at 10k–50k+ tris unless paid Smart Topology is tuned; account/credit churn; non-deterministic re-runs. |
| **Tripo** (H3.1 / P2 / Rig v3.0) | Free tier (200 cr/mo) is **public + non-commercial**. Commercial rights & API ($0.25 rig + $0.10/anim) require paid plans. | License trap on free tier; paid API friction; auto-rigged meshes still need manual cleanup for `< 5k` mobile budgets. |
| **Rodin / Hyper3D** (Gen-2 / 2.5) | Targets high-detail meshes (up to **10M polys**); API gated behind Business/Enterprise tiers; free-tier commercial rights unclear. | Massive triangle bloat (2,000×–20,000× over our 500-tri procedural budget); no usable headless free API. |
| **Hunyuan3D** (2.1 / 3.1 / 3.6) | 3.x is hosted-only (no weights, Tencent Cloud terms). 2.1 open weights require 10–29 GB VRAM and carry a **region-restricted license (invalid in EU/UK/South Korea)**. | Cannot run offline on CPU; regional license exclusions; heavy raw topology. |
| **TRELLIS.2** (Microsoft 4B) | ~24 GB VRAM local GPU required (~5 min/model on high-end Mac); default GLB export pulls NVIDIA `nvdiffrast` (**non-commercial**) + RMBG-2.0 (**CC BY-NC**). | Legally gray commercial/redistribution chain out of the box; high triangle counts (30k–60k+ before manual decimation). |
| **Kimodo** (NVIDIA) | Free text-to-BVH motion (Apache-2.0 / NVIDIA Open Model License), outputs 77-joint SOMA skeleton requiring GPU + Blender retargeting. | Overkill 77-joint mocap rig for stylized `< 900 ms` combat clips; requires GPU + retarget pipeline. |
| **Higgsfield** | Resells Meshy/Tripo/Hunyuan/SAM 3D + 678-action rig library for paid credits; platform output license terms unverified. | Paid credit spend explicitly gated on Preston's OK; opaque resale licensing; mostly video-first. |
| **X Promo Stacks** ("7-repo agent 3D", "$3.40", etc.) | High-engagement promo posts with unverified cost claims, licensed-IP demos (e.g., Tekken rigs), and `blender-mcp` arbitrary-code security risks. | Unverified marketing claims; strict **zero licensed IP** rule prohibits any third-party/ripped rigs or models. |

**Bottom line on AI 3D:** Every cloud generator violates our zero-cost, offline-reproducible, `< 5k` tri (ideally `< 500` tri) mobile budget and injects license, IP, or network (`connect-src 'none'`) risk—without adding a single MATH 138 practice rep.

---

## 2. Why ADR-0001's 2D-First Articulated Canvas Engine Ships Now

Shipping the 2D fight skin over our deterministic step engine (`js/arena-renderer.js`) wins every metric that matters before Dec 16:

1. **Instant mobile load & zero binary bloat:** Plain static HTML/CSS/JS with zero build step and zero runtime `.glb` / WebGL bundle downloads (no Three.js 600 KB+ parser overhead).
2. **Locked 60 fps on phone portrait (`390×844`):** Articulated 2D Canvas renders smoothly on mobile Safari/Chrome with a built-in `setLite(bool)` toggle for low battery and `prefers-reduced-motion`.
3. **All 9 distinct chapter silhouettes ready today:** Player + 7 topic bosses + Mock Final boss with readable chapter props and exaggerated poses that never obscure the math prompt or 4×4 numpad.
4. **Strict `<= 900 ms` non-blocking clip budget (`ANIM_MAX_MS = 900`):** Every animation is immediately interruptible so fast reps are never gated by cinema.
5. **Cleanly decoupled renderer API ready for a Dec 9 / post-final 3D swap:** `window.M138Arena` exposes:
   - `mount(containerEl)`
   - `setMatchup({ opponentId, equipped, playerHpPct, oppHpPct, combo, style })`
   - `setWindup(fraction0to1)`
   - `play(animType, { opponentId, onDone? })` for `idle`, `punch`, `dodge`, `counter`, `hit`, `ko`, `victory`
   - `setLite(bool)` / `destroy()`

A future Three.js `GLTFLoader` + `AnimationMixer` adapter can implement this exact interface and drop in behind a feature flag without touching `core.js`, `fight.js`, `engine.js`, or any step widget.

---

## 3. Verified Offline Procedural Blender 5.3 Pipeline (Dec 9 / Post-Final Ready)

Instead of cloud SaaS or licensed meshes, `tools/blender-3d/build_3d_fighters.py` builds all 9 original low-poly fighters **100% offline in headless Blender 5.3.0** (CPU-only, zero external Python deps, **1.28 s total build time** for all 9 GLBs + 3×3 Workbench contact sheet).

- **Zero IP / zero license risk:** 100% procedural primitive geometry + hand-keyed poses + flat untextured PBR materials authored in one Python script. Blender outputs are unencumbered.
- **Zero git bloat:** Generated `.glb` binaries and contact sheet PNG write to `/Volumes/Dev/tmp/agy-math138-3d/` by default; only the script, README, and verified `tools/blender-3d/manifest.json` live in git.
- **Hard automated gates:** The script parses every exported `.glb` binary (`glTF` v2 magic + embedded JSON chunk) and fails non-zero if any asset hits `>= 500 tris`, `>= 100 KB`, misses any of the 6 clips (`idle`, `windup`, `punch`, `dodge`, `hit`, `ko`), or exceeds `900 ms`.

### Verified Build Output (`tools/blender-3d/manifest.json`, Blender 5.3.0, 24 fps)

| ID | Fighter | Tris (< 500) | Bones | GLB Size (< 100 KB) | Clips (6) | Max Clip (<= 900 ms) |
| --- | --- | ---: | ---: | ---: | --- | ---: |
| `player` | Player | 240 | 12 | 88.6 KB | `idle`, `windup`, `punch`, `dodge`, `hit`, `ko` | 833.3 ms |
| `chain` | Knuckles Chainz | 276 | 12 | 90.8 KB | `idle`, `windup`, `punch`, `dodge`, `hit`, `ko` | 833.3 ms |
| `relrates` | Ladder Larry | 288 | 12 | 91.0 KB | `idle`, `windup`, `punch`, `dodge`, `hit`, `ko` | 833.3 ms |
| `signchart` | Sgt. Sign | 300 | 12 | 92.2 KB | `idle`, `windup`, `punch`, `dodge`, `hit`, `ko` | 833.3 ms |
| `optim` | Max Payne-ful | 264 | 12 | 89.4 KB | `idle`, `windup`, `punch`, `dodge`, `hit`, `ko` | 833.3 ms |
| `lhop` | Doc L'Hôpital | 288 | 12 | 92.7 KB | `idle`, `windup`, `punch`, `dodge`, `hit`, `ko` | 833.3 ms |
| `limits` | The Squeeze | 276 | 12 | 90.8 KB | `idle`, `windup`, `punch`, `dodge`, `hit`, `ko` | 833.3 ms |
| `integrals` | Riemann Rex | 300 | 13 | 96.3 KB | `idle`, `windup`, `punch`, `dodge`, `hit`, `ko` | 833.3 ms |
| `mock` | The Survey | 276 | 12 | 92.3 KB | `idle`, `windup`, `punch`, `dodge`, `hit`, `ko` | 833.3 ms |

- **Total 9-fighter payload:** **824.1 KB** (all 9 fighters combined, valid glTF 2.0 binary).
- **Clip durations (24 fps):** `idle` 833.3 ms (20f loop), `windup` 500.0 ms (12f), `punch` 666.7 ms (16f, chapter-specific signature move), `dodge` 500.0 ms (12f), `hit` 500.0 ms (12f), `ko` 833.3 ms (20f, hold last frames).
- **Visual proof:** `/Volumes/Dev/tmp/agy-math138-3d/blender-3d-contact-sheet.png` (3×3 Workbench studio render, mid-punch silhouettes, color-coded bars).
