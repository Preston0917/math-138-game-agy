# 3D Assets Evaluation & Shipping Offline Blender 5.3 Pipeline

**Decision:** Reject all AI SaaS 3D generators. Ship **115 real Blender 5.3 studio-lit 3D PNG assets live by default** across **BOTH** the **Fight Arena** (54 fighter pose sprites, **872.7 KB**) and the **Scroll Learning Feed** (61 World dioramas, cast poses, and calculus props, **625.0 KB**), with a **1-tap `3D / 2D` toggle**, automatic **`.lite` low-battery / reduced-motion 2D fallback**, zero-build **`file://` + GitHub Pages** compatibility, and strict **`connect-src 'none'`** CSP. Raw `.glb` binaries stay out of git via reproducible offline Blender 5.3 scripts (`tools/blender-3d/build_3d_fighters.py`, `render_fight_sprites.py`, `build_3d_feed.py`).

---

## 1. Skeptical Evaluation of Grok's AI 3D Research (Rejected)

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

## 2. Why Studio-Lit 3D Sprites + 2D Fallback Beat Runtime WebGL/Three.js

Pre-rendering our procedural Blender 5.3 models into crisp transparent PNG sprites (`assets/fight-3d/` + `assets/feed-3d/`) and compositing them over our existing Canvas & DOM/CSS motion engines (`js/arena-renderer.js`, `js/feed-scenes.js`) delivers true 3D depth with zero runtime WebGL cost:

1. **Instant mobile load & zero WebGL/Three.js bloat:** Plain static HTML/CSS/JS with zero build step and zero runtime `.glb` or Three.js (600 KB+ parser) downloads. Total shipping 3D payload across all 115 PNGs is **1,497.7 KB (< 1.5 MB)**, with every individual sprite `< 50 KB`.
2. **Works identically on `file://` and GitHub Pages under `connect-src 'none'`:** Standard `<img>` / `Image()` loads require no `fetch()` or CORS server, so offline double-click `file://` and GitHub Pages behave identically.
3. **1-tap `3D / 2D` toggle + automatic `.lite` fallback:** Both Fight Arena (`M138Arena.setRenderMode`) and Scroll Learning Feed (`.render-pill`) default to **3D**, toggle cleanly between **3D** and **2D** (articulated 2D Canvas / animated 2D SVG) in one tap, and automatically fall back to lightweight 2D whenever `.lite` (low-battery <= 20% unplugged) or `prefers-reduced-motion` is active.
4. **Strict `<= 900 ms` non-blocking clip budget (`ANIM_MAX_MS = 900`):** Every combat pose swap and Feed `_react.png` payoff burst is immediately interruptible so fast calculus reps are never gated by cinema.

---

## 3. Shipping Offline Procedural Blender 5.3 Pipeline (115 Live PNG Assets)

All 115 shipping 3D assets are generated **100% offline in headless Blender 5.3.0** (CPU-only, zero external Python deps, zero licensed IP, zero cloud credits). Raw `.glb` files write to `/Volumes/Dev/tmp/` and stay **out of git**; only the reproducible Python scripts, JSON manifests, and compact shipping PNGs live in git.

| Surface | Reproducible Scripts | Output Dir | Assets | Total Size | Max File |
| --- | --- | --- | --- | ---: | ---: |
| **Fight Arena** | `tools/blender-3d/build_3d_fighters.py` + `render_fight_sprites.py` | `assets/fight-3d/` | **54 PNGs** (9 fighters × 6 poses: `idle`, `windup`, `punch`, `dodge`, `hit`, `ko`) | **872.7 KB** | 21.0 KB |
| **Scroll Learning Feed** | `tools/blender-3d/build_3d_feed.py` | `assets/feed-3d/` | **61 PNGs** (7 World dioramas + 21 cast characters × 2 poses `idle`/`react` + 12 chapter calculus props) | **625.0 KB** | 49.3 KB |
| **Combined Shipping 3D** | 3 offline Blender 5.3 scripts | `assets/*-3d/` | **115 PNGs** (all verified PNG magic bytes, `< 65 KB` each, `< 2 MB` total) | **1,497.7 KB** | 49.3 KB |

### Verified Fight Arena Fighter Models (`tools/blender-3d/manifest.json`, Blender 5.3.0, 24 fps)

| ID | Fighter | Tris (< 500) | Bones | GLB Size (< 100 KB) | Poses / Clips (6) | Max Clip (<= 900 ms) |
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

### Verified Scroll Learning Feed 3D Kit (`tools/blender-3d/feed-manifest.json`, Blender 5.3.0)

- **7 World Diorama Backdrops (`world_<id>.png`):** `orbit`, `neon`, `reef`, `mesa`, `ink`, `fruit`, `pixel`.
- **21 Cast Characters × 2 Poses (`char_<world>_<role>_<pose>.png`, 42 PNGs):** `hero`, `ally`, and `rival` per World, each in `idle` and `react` (swapped live on step payoff / miss).
- **12 Chapter Calculus Props (`prop_<kind>.png`):** `beam`, `climb`, `drop`, `freeze`, `gears`, `ladder`, `rects`, `signs`, `slopes`, `squeeze`, `tank`, `twin`.
- **Automated Verification (`test/feed-test.js` + `test/browser-e2e.js`):** Every run verifies all 115 PNGs on disk (magic bytes, `< 65 KB` per file, `< 2 MB` total, full `M138FeedScenes.preloadUrlsForClip` coverage across all 76 clips) plus live headless Chrome rendering across both `file://` and `http://` (`img.complete && img.naturalWidth > 0`, `_react.png` pose swap on solve, `3D -> 2D -> 3D` toggles in Fight & Feed, and visual contact sheets `07-contact-sheet.png` + `08-feed-3d-worlds-sheet.png`).
