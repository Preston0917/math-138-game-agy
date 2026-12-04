#!/usr/bin/env python3
"""
MATH 138 Game — Transparent 3D Fighter Pose Sprite Renderer (Blender 5.x)

Reuses the procedural low-poly fighter rigs & animation clips from
`build_3d_fighters.py` to render 54 transparent 256x256 RGBA PNG sprites
(9 fighters x 6 peak poses) into `assets/fight-3d/`, plus a visual
verification contact sheet over a dark navy arena backdrop.

Usage:
  /opt/homebrew/bin/blender --background --python \
    /Volumes/Dev/code/agy-math-138-game/tools/blender-3d/render_fight_sprites.py
"""

import argparse
import math
import os
import sys
sys.dont_write_bytecode = True
import time
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import build_3d_fighters as b3d

REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
DEFAULT_SPRITE_DIR = os.path.join(REPO_ROOT, "assets", "fight-3d")
DEFAULT_SHEET_PATH = "/Volumes/Dev/tmp/agy-math138-3d/fight-3d-sprites-sheet.png"

POSES = ("idle", "windup", "punch", "dodge", "hit", "ko")
SPRITE_SIZE = 256
MAX_SPRITE_BYTES = 25 * 1024
MAX_TOTAL_BYTES = 1024 * 1024

# Peak expressive keyframes for each clip in build_3d_fighters.py
DEFAULT_PEAK_FRAMES = {
    "idle": 0,
    "windup": 12,
    "punch": 10,
    "dodge": 4,
    "hit": 3,
    "ko": 18,
}

FIGHTER_PEAK_OVERRIDES = {
    # chain peaks on rising inner uppercut (frame 11)
    "chain": {"punch": 11},
    # lhop peaks on full second differentiated snap (frame 11)
    "lhop": {"punch": 11},
}

SHEET_FIGHTERS = ("player", "chain", "relrates", "integrals")


def get_peak_frame(fighter_id, pose):
    overrides = FIGHTER_PEAK_OVERRIDES.get(fighter_id, {})
    return overrides.get(pose, DEFAULT_PEAK_FRAMES[pose])


def setup_workbench_render(scene, size=SPRITE_SIZE):
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.film_transparent = True
    scene.render.resolution_x = size
    scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.image_settings.compression = 15
    # Disable dithering so transparent alpha=0 background stays pure (0,0,0,0) and compresses cleanly
    scene.render.dither_intensity = 0.0

    # Standard view transform keeps flat fighter colors vivid on dark navy
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.25

    shading = scene.display.shading
    shading.light = "STUDIO"
    shading.color_type = "MATERIAL"
    shading.show_specular_highlight = True
    shading.show_cavity = True
    shading.cavity_type = "SCREEN"
    shading.cavity_ridge_factor = 1.25
    shading.cavity_valley_factor = 1.25
    shading.show_object_outline = True
    shading.object_outline_color = (0.03, 0.05, 0.09)


def tune_workbench_materials(body_obj):
    """Give Workbench materials subtle specular pop so edges read clearly on dark navy."""
    for mat in body_obj.data.materials:
        if mat is None:
            continue
        name = mat.name
        if name.endswith("_prop") or name.endswith("_accent"):
            mat.roughness = 0.35
            mat.metallic = 0.15
        elif name.endswith("_primary"):
            mat.roughness = 0.55
            mat.metallic = 0.05
        elif name.endswith("_dark"):
            mat.roughness = 0.50
            mat.metallic = 0.05
        else:
            mat.roughness = 0.72
            mat.metallic = 0.0


def create_camera(scene, facing_right):
    """Create a 3/4 ring-combat camera.
    Fighters face -Y in Blender.
    - facing_right=True  (player):    camera in -X, -Y -> fighter faces RIGHT
    - facing_right=False (opponents): camera in +X, -Y -> fighter faces LEFT
    """
    cam_data = bpy.data.cameras.new("SpriteCam")
    cam_data.lens = 50.0
    cam_data.sensor_width = 36.0
    cam_obj = bpy.data.objects.new("SpriteCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj
    return cam_obj


def aim_camera(cam_obj, facing_right, target, dist=3.85, azim_deg=42.0, elev_deg=5.0):
    az = math.radians(azim_deg)
    el = math.radians(elev_deg)
    sign_x = -1.0 if facing_right else 1.0

    horiz = dist * math.cos(el)
    cx = sign_x * horiz * math.sin(az)
    cy = -horiz * math.cos(az)
    cz = dist * math.sin(el)

    cam_pos = Vector((target.x + cx, target.y + cy, target.z + cz))
    cam_obj.location = cam_pos
    direction = target - cam_pos
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def measure_projected_bounds(scene, cam_obj, body_obj):
    """Evaluate deformed mesh vertices and return min/max camera NDC (x, y) in [0, 1]."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = body_obj.evaluated_get(depsgraph)
    mesh = eval_obj.to_mesh()
    mat_w = eval_obj.matrix_world

    xs = []
    ys = []
    for v in mesh.vertices:
        co_ndc = world_to_camera_view(scene, cam_obj, mat_w @ v.co)
        xs.append(co_ndc.x)
        ys.append(co_ndc.y)

    eval_obj.to_mesh_clear()
    return min(xs), max(xs), min(ys), max(ys)


def frame_pose_camera(scene, cam_obj, body_obj, facing_right, pose):
    """Position camera with consistent foot baseline (y ~ 88% from top => NDC y ~ 0.12)
    and zero edge clipping.
    """
    # At dist=3.85, lens=50mm, elev=5 deg, target.z=1.02 puts z=0 right near NDC y=0.12 (y=88% from top)
    if pose == "ko":
        # KO falls backward (+Y in Blender world space); shift target along +Y to keep body centered
        target = Vector((0.0, 0.56, 0.88))
        dist = 4.10
    elif pose == "punch":
        target = Vector((0.0, -0.14, 1.02))
        dist = 3.95
    elif pose == "dodge":
        target = Vector((0.0, 0.02, 1.02))
        dist = 3.95
    elif pose == "hit":
        target = Vector((0.0, 0.14, 1.02))
        dist = 3.95
    elif pose == "windup":
        target = Vector((0.0, 0.08, 1.02))
        dist = 3.95
    else:
        target = Vector((0.0, 0.02, 1.02))
        dist = 3.85

    aim_camera(cam_obj, facing_right, target, dist=dist)
    bpy.context.view_layer.update()

    # Verify zero clipping; gently pull back only if a bulky prop/tail/kick approaches edge
    for _ in range(8):
        min_x, max_x, min_y, max_y = measure_projected_bounds(scene, cam_obj, body_obj)
        margin = 0.04
        clipped = (
            min_x < margin
            or max_x > 1.0 - margin
            or min_y < 0.04
            or max_y > 1.0 - margin
        )
        if not clipped:
            break
        if min_x < margin or max_x > 1.0 - margin:
            center_err = (min_x + max_x) * 0.5 - 0.5
            right_vec = cam_obj.matrix_world.to_3x3() @ Vector((1.0, 0.0, 0.0))
            target = target + right_vec * (center_err * 1.8)
        dist += 0.25
        aim_camera(cam_obj, facing_right, target, dist=dist)
        bpy.context.view_layer.update()

    return measure_projected_bounds(scene, cam_obj, body_obj)


def render_all_sprites(selected_fighters, sprite_dir):
    os.makedirs(sprite_dir, exist_ok=True)
    results = []

    for spec in selected_fighters:
        fid = spec["id"]
        facing_right = fid == "player"

        b3d.clear_scene()
        scene = bpy.context.scene
        arm_obj = b3d.build_armature(spec)
        body_obj = b3d.build_fighter_mesh(spec, arm_obj)
        b3d.build_clips(spec, arm_obj)

        # Mute NLA tracks so direct action assignment evaluates cleanly per pose
        for trk in arm_obj.animation_data.nla_tracks:
            trk.mute = True

        tune_workbench_materials(body_obj)
        setup_workbench_render(scene, SPRITE_SIZE)
        cam_obj = create_camera(scene, facing_right)

        for pose in POSES:
            act = bpy.data.actions.get(pose)
            if act is None:
                raise RuntimeError(f"Missing action '{pose}' on fighter '{fid}'")
            arm_obj.animation_data.action = act
            peak_frame = get_peak_frame(fid, pose)
            scene.frame_set(peak_frame)
            bpy.context.view_layer.update()

            min_x, max_x, min_y, max_y = frame_pose_camera(
                scene, cam_obj, body_obj, facing_right, pose
            )

            out_path = os.path.join(sprite_dir, f"{fid}_{pose}.png")
            scene.render.filepath = out_path
            bpy.ops.render.render(write_still=True)

            size_bytes = os.path.getsize(out_path)
            baseline_pct = round((1.0 - min_y) * 100.0, 1)
            results.append({
                "fighter": fid,
                "pose": pose,
                "frame": peak_frame,
                "path": out_path,
                "bytes": size_bytes,
                "kb": round(size_bytes / 1024.0, 1),
                "bounds": (round(min_x, 3), round(max_x, 3), round(min_y, 3), round(max_y, 3)),
                "baseline_pct": baseline_pct,
            })

        f_kb = sum(r["bytes"] for r in results if r["fighter"] == fid) / 1024.0
        dir_str = "RIGHT" if facing_right else "LEFT "
        print(f"[OK] {fid:10s} | face={dir_str} | 6 poses | {f_kb:5.1f} KB")

    return results


def compose_verification_sheet(sprite_dir, sheet_path, fighter_ids=SHEET_FIGHTERS):
    """Compose a 4x6 verification contact sheet over a dark navy arena canvas
    with a subtle floor baseline guide at y=88% to inspect alpha, facing, and framing.
    """
    os.makedirs(os.path.dirname(os.path.abspath(sheet_path)), exist_ok=True)
    b3d.clear_scene()

    rows = len(fighter_ids)
    cols = len(POSES)
    tile = SPRITE_SIZE
    header_h = 34
    label_w = 132
    pad = 8

    sheet_w = label_w + cols * tile + (cols + 1) * pad
    sheet_h = header_h + rows * tile + (rows + 1) * pad

    # Dark navy arena background (#0b1120)
    bg = (0.043, 0.067, 0.125, 1.0)
    buf = list(bg) * (sheet_w * sheet_h)

    def fill_rect(x0, y0, w, h, color):
        r, g, b, a = color
        for yy in range(max(0, y0), min(sheet_h, y0 + h)):
            row_off = yy * sheet_w * 4
            for xx in range(max(0, x0), min(sheet_w, x0 + w)):
                idx = row_off + xx * 4
                buf[idx] = r
                buf[idx + 1] = g
                buf[idx + 2] = b
                buf[idx + 3] = a

    def draw_text(x0, y_top, text, scale=2, color=(0.95, 0.97, 1.0, 1.0)):
        cx = x0
        for ch in text.upper():
            glyph = b3d.FONT_5X7.get(ch, b3d.FONT_5X7[" "])
            for gy, row_str in enumerate(glyph):
                for gx, bit in enumerate(row_str):
                    if bit == "1":
                        py = y_top - (gy + 1) * scale
                        fill_rect(cx + gx * scale, py, scale, scale, color)
            cx += 6 * scale

    # Column headers (pose names)
    for c, pose in enumerate(POSES):
        x0 = label_w + pad + c * (tile + pad)
        draw_text(x0 + 78, sheet_h - 10, pose, scale=2, color=(0.58, 0.78, 0.98, 1.0))

    fighter_lookup = {f["id"]: f for f in b3d.FIGHTERS}

    for r, fid in enumerate(fighter_ids):
        spec = fighter_lookup[fid]
        y_cell_bottom = sheet_h - header_h - (r + 1) * (tile + pad)

        # Row label panel
        pcol = b3d.hex_to_srgb(spec["primary"])
        fill_rect(pad, y_cell_bottom, label_w - pad, tile, (pcol[0] * 0.3, pcol[1] * 0.3, pcol[2] * 0.3, 1.0))
        fill_rect(pad, y_cell_bottom + tile - 4, label_w - pad, 4, pcol)
        draw_text(pad + 8, y_cell_bottom + tile - 20, fid, scale=2)
        face_lbl = "RIGHT" if fid == "player" else "LEFT"
        draw_text(pad + 8, y_cell_bottom + tile - 48, face_lbl, scale=1, color=(0.82, 0.88, 0.96, 1.0))

        for c, pose in enumerate(POSES):
            x0 = label_w + pad + c * (tile + pad)
            # Subtle arena cell background + 88% baseline guide line
            fill_rect(x0, y_cell_bottom, tile, tile, (0.06, 0.09, 0.16, 1.0))
            baseline_y = y_cell_bottom + int(tile * 0.12)
            fill_rect(x0, baseline_y, tile, 2, (0.20, 0.28, 0.42, 1.0))

            sp_path = os.path.join(sprite_dir, f"{fid}_{pose}.png")
            img = bpy.data.images.load(sp_path)
            px = list(img.pixels)
            for ty in range(tile):
                dst_y = y_cell_bottom + ty
                src_row = ty * tile * 4
                dst_row = (dst_y * sheet_w + x0) * 4
                for tx in range(tile):
                    si = src_row + tx * 4
                    sa = px[si + 3]
                    if sa <= 0.001:
                        continue
                    di = dst_row + tx * 4
                    inv_a = 1.0 - sa
                    buf[di] = px[si] * sa + buf[di] * inv_a
                    buf[di + 1] = px[si + 1] * sa + buf[di + 1] * inv_a
                    buf[di + 2] = px[si + 2] * sa + buf[di + 2] * inv_a
                    buf[di + 3] = 1.0
            bpy.data.images.remove(img)

    sheet_img = bpy.data.images.new("FightSpritesSheet", width=sheet_w, height=sheet_h, alpha=True)
    sheet_img.pixels.foreach_set(buf)
    sheet_img.filepath_raw = sheet_path
    sheet_img.file_format = "PNG"
    sheet_img.save()
    bpy.data.images.remove(sheet_img)


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser(description="Render transparent 3D fighter pose sprites.")
    parser.add_argument("--out-dir", default=DEFAULT_SPRITE_DIR)
    parser.add_argument("--sheet", default=DEFAULT_SHEET_PATH)
    parser.add_argument("--fighters", default="all", help="Comma-separated fighter ids or 'all'")
    return parser.parse_args(argv)


def main():
    t0 = time.time()
    args = parse_args()

    if args.fighters == "all":
        selected = b3d.FIGHTERS
    else:
        wanted = {x.strip() for x in args.fighters.split(",") if x.strip()}
        selected = [f for f in b3d.FIGHTERS if f["id"] in wanted]

    results = render_all_sprites(selected, args.out_dir)

    total_bytes = sum(r["bytes"] for r in results)
    max_item = max(results, key=lambda r: r["bytes"])
    clipped = [
        r for r in results
        if r["bounds"][0] < 0.01 or r["bounds"][1] > 0.99 or r["bounds"][2] < 0.01 or r["bounds"][3] > 0.99
    ]

    # Render contact sheet if all sheet fighters exist in output dir
    if all(os.path.exists(os.path.join(args.out_dir, f"{fid}_idle.png")) for fid in SHEET_FIGHTERS):
        compose_verification_sheet(args.out_dir, args.sheet, SHEET_FIGHTERS)

    elapsed = round(time.time() - t0, 2)
    print(
        f"[DONE] {len(results)} sprites in {elapsed}s | "
        f"total {total_bytes / 1024.0:.1f} KB | "
        f"max {max_item['fighter']}_{max_item['pose']}.png ({max_item['kb']} KB) | "
        f"clipped={len(clipped)} | sheet={args.sheet}"
    )

    if max_item["bytes"] >= MAX_SPRITE_BYTES:
        raise RuntimeError(f"Sprite {max_item['path']} exceeds {MAX_SPRITE_BYTES} bytes: {max_item['bytes']}")
    if total_bytes >= MAX_TOTAL_BYTES:
        raise RuntimeError(f"Total sprite bytes {total_bytes} exceeds {MAX_TOTAL_BYTES}")
    if clipped:
        raise RuntimeError(f"Clipped sprites detected: {[(c['fighter'], c['pose'], c['bounds']) for c in clipped]}")


if __name__ == "__main__":
    main()
