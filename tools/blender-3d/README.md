# Offline Procedural 3D Fighter Pipeline (Blender 5.x)

Zero-bloat, 100% offline headless Blender script that procedurally builds, rigs, animates, verifies, and exports all 9 original MATH 138 fighters as compact glTF 2.0 `.glb` files plus a 3×3 Workbench contact sheet PNG.

> **Note:** Per ADR-0001, the shipping game uses the 2D-first Canvas renderer (`js/arena-renderer.js`) through the Dec 16 final. These 3D assets are generated into `/Volumes/Dev/tmp/agy-math138-3d/` (outside git) and are ready for a clean Dec 9 / post-final `window.M138Arena` swap.

## 1-Line Regenerate Commands

GLB models + 3×3 contact sheet:

```bash
/opt/homebrew/bin/blender --background --python /Volumes/Dev/code/agy-math-138-game/tools/blender-3d/build_3d_fighters.py
```

Transparent 256×256 3D fighter pose sprites (`assets/fight-3d/`, 54 PNGs = 9 fighters × 6 poses) + verification contact sheet:

```bash
/opt/homebrew/bin/blender --background --python /Volumes/Dev/code/agy-math-138-game/tools/blender-3d/render_fight_sprites.py
```

Optional flags (pass after `--`):

```bash
/opt/homebrew/bin/blender --background --python /Volumes/Dev/code/agy-math-138-game/tools/blender-3d/build_3d_fighters.py -- --out-dir /Volumes/Dev/tmp/agy-math138-3d --fighters player,chain,signchart,integrals
```

## Outputs

- **GLBs (`< 100 KB` each):** `/Volumes/Dev/tmp/agy-math138-3d/{player,chain,relrates,signchart,optim,lhop,limits,integrals,mock}.glb`
- **3×3 Contact Sheet:** `/Volumes/Dev/tmp/agy-math138-3d/blender-3d-contact-sheet.png`
- **Verified Manifest (in git):** `tools/blender-3d/manifest.json`
- **Transparent 3D Fight Pose Sprites (in git, `< 25 KB` each, `< 1 MB` total):** `assets/fight-3d/<fighterId>_<pose>.png` (54 RGBA PNGs: `player` facing right, 8 opponents facing left, 6 peak poses each) + `/Volumes/Dev/tmp/agy-math138-3d/fight-3d-sprites-sheet.png`

## Enforced Budgets & Rig Contract

- **Geometry:** `< 500 tris` per fighter (actual: 240–300 tris), untextured flat PBR materials, zero external/AI/licensed meshes.
- **File size:** `< 100 KB` per `.glb` (actual: 88.6–96.3 KB; 824.1 KB total for all 9 fighters).
- **Canonical skeleton:** 12 shared bones (`hips`, `spine`, `chest`, `head`, `upper_arm.L/R`, `fore_arm.L/R`, `thigh.L/R`, `shin.L/R`), plus `tail` on `integrals` (Riemann Rex, 13 bones). Facing `-Y` in Blender (`+Z` forward in glTF Y-up), feet grounded at `y = 0`.
- **Clips (24 fps, all `<= 900 ms`):** `idle` (833.3 ms), `windup` (500.0 ms), `punch` (666.7 ms, chapter-specific signature motion), `dodge` (500.0 ms), `hit` (500.0 ms), `ko` (833.3 ms).
- **Built-in verification:** Parses every exported `.glb` (`glTF` v2 magic + JSON chunk) and exits non-zero if any tri count, byte size, clip name, or clip duration gate fails.
