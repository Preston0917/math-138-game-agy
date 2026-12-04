#!/usr/bin/env python3
"""
MATH 138 Game — Offline Procedural 3D Feed Asset Pipeline (Blender 5.3)

Generates:
  1. 7 3D World Diorama Backdrops (480x300 opaque RGB PNG, < 60 KB each)
  2. 21 Unique 3D Cast Characters x 2 poses (idle & react) (200x200 RGBA PNG, < 25 KB each)
  3. 12 3D Chapter Calculus Props (220x220 RGBA PNG, < 30 KB each)
  4. 7 Verified Low-Poly .glb exports (< 100 KB, < 600 tris, valid glTF 2.0)
  5. Contact sheet PNG + verified tools/blender-3d/feed-manifest.json

Usage:
  /opt/homebrew/bin/blender --background --python \
    /Volumes/Dev/code/agy-math-138-game/tools/blender-3d/build_3d_feed.py
"""

import argparse
import json
import math
import os
import struct
import sys
import time
import zlib
import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
DEFAULT_ASSETS_DIR = os.path.join(REPO_ROOT, "assets", "feed-3d")
DEFAULT_TMP_DIR = "/Volumes/Dev/tmp/agy-math138-3d"
DEFAULT_GLB_DIR = os.path.join(DEFAULT_TMP_DIR, "feed-glb")
DEFAULT_CONTACT_SHEET = os.path.join(DEFAULT_TMP_DIR, "feed-3d-contact-sheet.png")
DEFAULT_MANIFEST = os.path.join(SCRIPT_DIR, "feed-manifest.json")

MAX_WORLD_BYTES = 60 * 1024
MAX_CHAR_BYTES = 25 * 1024
MAX_PROP_BYTES = 30 * 1024
MAX_GLB_BYTES = 100 * 1024
MAX_GLB_TRIS = 600


# ---------------------------------------------------------------------------
# Color & Scene Utilities
# ---------------------------------------------------------------------------

def hex_to_linear(hex_str, alpha=1.0):
    h = hex_str.lstrip("#")
    r = int(h[0:2], 16) / 255.0
    g = int(h[2:4], 16) / 255.0
    b = int(h[4:6], 16) / 255.0

    def to_lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (to_lin(r), to_lin(g), to_lin(b), alpha)


def hex_to_srgb(hex_str, alpha=1.0):
    h = hex_str.lstrip("#")
    return (
        int(h[0:2], 16) / 255.0,
        int(h[2:4], 16) / 255.0,
        int(h[4:6], 16) / 255.0,
        alpha,
    )


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "MATERIAL"
    scene.display.shading.show_cavity = True
    scene.display.shading.cavity_type = "BOTH"
    scene.display.shading.cavity_ridge_factor = 1.15
    scene.display.shading.cavity_valley_factor = 0.75
    scene.display.shading.show_shadows = True
    scene.display.shading.shadow_intensity = 0.32
    scene.display.shading.show_object_outline = True
    scene.display.shading.object_outline_color = (0.04, 0.05, 0.09)
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.18
    scene.view_settings.gamma = 1.0
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.compression = 100
    scene.render.resolution_percentage = 100
    return scene


_MAT_CACHE = {}


def reset_materials():
    _MAT_CACHE.clear()


def mat(hex_color, name=None, roughness=0.72, metallic=0.0):
    key = (hex_color.lower(), round(roughness, 2), round(metallic, 2))
    if key in _MAT_CACHE and _MAT_CACHE[key].name in bpy.data.materials:
        return _MAT_CACHE[key]
    m = bpy.data.materials.new(name=name or f"m_{hex_color.lstrip('#')}")
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    rgba = hex_to_linear(hex_color)
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    m.diffuse_color = rgba
    _MAT_CACHE[key] = m
    return m


# ---------------------------------------------------------------------------
# Fast Low-Poly Pure-Python Mesh Builders
# ---------------------------------------------------------------------------

def _link_mesh(name, verts, faces, material, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    obj.location = loc
    obj.rotation_euler = (math.radians(rot[0]), math.radians(rot[1]), math.radians(rot[2]))
    obj.scale = scale
    return obj


def add_box(name, center, size, material, rot=(0, 0, 0)):
    sx, sy, sz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
    verts = [
        (-sx, -sy, -sz), (sx, -sy, -sz), (sx, sy, -sz), (-sx, sy, -sz),
        (-sx, -sy, sz), (sx, -sy, sz), (sx, sy, sz), (-sx, sy, sz),
    ]
    faces = [
        (0, 3, 2, 1), (4, 5, 6, 7),
        (0, 1, 5, 4), (2, 3, 7, 6),
        (0, 4, 7, 3), (1, 2, 6, 5),
    ]
    return _link_mesh(name, verts, faces, material, loc=center, rot=rot)


def add_cyl(name, center, radius, height, material, segs=10, rot=(0, 0, 0), top_radius=None):
    r_bot = radius
    r_top = radius if top_radius is None else top_radius
    hz = height * 0.5
    verts = []
    for i in range(segs):
        a = (2.0 * math.pi * i) / segs
        verts.append((math.cos(a) * r_bot, math.sin(a) * r_bot, -hz))
    for i in range(segs):
        a = (2.0 * math.pi * i) / segs
        verts.append((math.cos(a) * r_top, math.sin(a) * r_top, hz))
    faces = []
    for i in range(segs):
        ni = (i + 1) % segs
        faces.append((i, ni, segs + ni, segs + i))
    if r_bot > 1e-5:
        faces.append(tuple(range(segs - 1, -1, -1)))
    if r_top > 1e-5:
        faces.append(tuple(range(segs, 2 * segs)))
    return _link_mesh(name, verts, faces, material, loc=center, rot=rot)


def add_cone(name, center, radius, height, material, segs=8, rot=(0, 0, 0)):
    hz = height * 0.5
    verts = []
    for i in range(segs):
        a = (2.0 * math.pi * i) / segs
        verts.append((math.cos(a) * radius, math.sin(a) * radius, -hz))
    verts.append((0.0, 0.0, hz))
    apex = segs
    faces = []
    for i in range(segs):
        ni = (i + 1) % segs
        faces.append((i, ni, apex))
    faces.append(tuple(range(segs - 1, -1, -1)))
    return _link_mesh(name, verts, faces, material, loc=center, rot=rot)


def add_sphere(name, center, radius, material, segs=10, rings=6, scale=(1, 1, 1), rot=(0, 0, 0)):
    verts = [(0.0, 0.0, radius)]
    for r in range(1, rings):
        phi = math.pi * r / rings
        sp = math.sin(phi)
        cp = math.cos(phi)
        for s in range(segs):
            th = 2.0 * math.pi * s / segs
            verts.append((radius * sp * math.cos(th), radius * sp * math.sin(th), radius * cp))
    verts.append((0.0, 0.0, -radius))
    bot_idx = len(verts) - 1
    faces = []
    for s in range(segs):
        ns = (s + 1) % segs
        faces.append((0, 1 + s, 1 + ns))
    for r in range(rings - 2):
        row0 = 1 + r * segs
        row1 = 1 + (r + 1) * segs
        for s in range(segs):
            ns = (s + 1) % segs
            faces.append((row0 + s, row1 + s, row1 + ns, row0 + ns))
    last_row = 1 + (rings - 2) * segs
    for s in range(segs):
        ns = (s + 1) % segs
        faces.append((last_row + s, bot_idx, last_row + ns))
    return _link_mesh(name, verts, faces, material, loc=center, rot=rot, scale=scale)


def add_torus(name, center, major_r, minor_r, material, major_segs=16, minor_segs=6, rot=(0, 0, 0)):
    verts = []
    for i in range(major_segs):
        u = 2.0 * math.pi * i / major_segs
        cu, su = math.cos(u), math.sin(u)
        for j in range(minor_segs):
            v = 2.0 * math.pi * j / minor_segs
            cv, sv = math.cos(v), math.sin(v)
            rr = major_r + minor_r * cv
            verts.append((rr * cu, rr * su, minor_r * sv))
    faces = []
    for i in range(major_segs):
        ni = (i + 1) % major_segs
        for j in range(minor_segs):
            nj = (j + 1) % minor_segs
            a = i * minor_segs + j
            b = ni * minor_segs + j
            c = ni * minor_segs + nj
            d = i * minor_segs + nj
            faces.append((a, b, c, d))
    return _link_mesh(name, verts, faces, material, loc=center, rot=rot)


def add_gear(name, center, outer_r, inner_r, teeth, thickness, material, rot=(90, 0, 0), tooth_depth=0.14):
    """3D extruded toothed gear (ring if inner_r > 0, else solid disc)."""
    n_pts = teeth * 4
    hz = thickness * 0.5
    verts = []
    # Outer ring front & back
    for z in (-hz, hz):
        for i in range(n_pts):
            a = (2.0 * math.pi * i) / n_pts
            is_tooth = (i % 4 in (1, 2))
            r = outer_r + (tooth_depth if is_tooth else 0.0)
            verts.append((math.cos(a) * r, math.sin(a) * r, z))

    faces = []
    # Outer perimeter
    for i in range(n_pts):
        ni = (i + 1) % n_pts
        faces.append((i, ni, n_pts + ni, n_pts + i))

    if inner_r > 0.01:
        base_in = 2 * n_pts
        for z in (-hz, hz):
            for i in range(n_pts):
                a = (2.0 * math.pi * i) / n_pts
                verts.append((math.cos(a) * inner_r, math.sin(a) * inner_r, z))
        for i in range(n_pts):
            ni = (i + 1) % n_pts
            # Inner wall
            faces.append((base_in + ni, base_in + i, base_in + n_pts + i, base_in + n_pts + ni))
            # Back face (-hz)
            faces.append((ni, i, base_in + i, base_in + ni))
            # Front face (+hz)
            faces.append((n_pts + i, n_pts + ni, base_in + n_pts + ni, base_in + n_pts + i))
    else:
        c_back = len(verts)
        verts.append((0.0, 0.0, -hz))
        c_front = len(verts)
        verts.append((0.0, 0.0, hz))
        for i in range(n_pts):
            ni = (i + 1) % n_pts
            faces.append((c_back, ni, i))
            faces.append((c_front, n_pts + i, n_pts + ni))

    return _link_mesh(name, verts, faces, material, loc=center, rot=rot)


def add_prism_extrude(name, pts_2d, depth, material, center=(0, 0, 0), rot=(0, 0, 0)):
    """Extrude a 2D polygon in XZ along Y (thickness = depth)."""
    n = len(pts_2d)
    hy = depth * 0.5
    verts = [(x, -hy, z) for (x, z) in pts_2d] + [(x, hy, z) for (x, z) in pts_2d]
    faces = []
    faces.append(tuple(range(n)))
    faces.append(tuple(range(2 * n - 1, n - 1, -1)))
    for i in range(n):
        ni = (i + 1) % n
        faces.append((i, ni, n + ni, n + i))
    return _link_mesh(name, verts, faces, material, loc=center, rot=rot)


def add_tube_segment(name, p0, p1, radius, material, segs=6):
    v0 = Vector(p0)
    v1 = Vector(p1)
    diff = v1 - v0
    length = diff.length
    if length < 1e-5:
        return None
    mid = (v0 + v1) * 0.5
    quat = Vector((0, 0, 1)).rotation_difference(diff.normalized())
    eul = quat.to_euler()
    rot_deg = (math.degrees(eul.x), math.degrees(eul.y), math.degrees(eul.z))
    return add_cyl(name, tuple(mid), radius, length, material, segs=segs, rot=rot_deg)


def add_diamond(name, center, radius, material):
    r = radius
    verts = [
        (0, 0, r * 1.3), (r, 0, 0), (0, r, 0), (-r, 0, 0), (0, -r, 0), (0, 0, -r * 1.3),
    ]
    faces = [
        (0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1),
        (5, 2, 1), (5, 3, 2), (5, 4, 3), (5, 1, 4),
    ]
    return _link_mesh(name, verts, faces, material, loc=center)


def join_objects(objs, name):
    valid = [o for o in objs if o is not None]
    bpy.ops.object.select_all(action="DESELECT")
    for o in valid:
        o.select_set(True)
    bpy.context.view_layer.objects.active = valid[0]
    if len(valid) > 1:
        bpy.ops.object.join()
    joined = bpy.context.active_object
    joined.name = name
    joined.data.name = f"{name}_mesh"
    return joined


def get_world_bbox(objs):
    bpy.context.view_layer.update()
    xs, ys, zs = [], [], []
    for o in objs:
        if o is None or o.type != "MESH":
            continue
        for corner in o.bound_box:
            wc = o.matrix_world @ Vector(corner)
            xs.append(wc.x)
            ys.append(wc.y)
            zs.append(wc.z)
    if not xs:
        return Vector((0, 0, 0)), Vector((1, 1, 1))
    mn = Vector((min(xs), min(ys), min(zs)))
    mx = Vector((max(xs), max(ys), max(zs)))
    return (mn + mx) * 0.5, (mx - mn)


def frame_camera_auto(scene, objs, res_x, res_y, azimuth_deg=18.0, elev_deg=14.0, lens=42.0, fill=0.80):
    """Auto-frame objects cleanly inside the render viewport with zero clipping."""
    center, size = get_world_bbox(objs)
    cam_data = bpy.data.cameras.new("RenderCam")
    cam_data.lens = lens
    cam_data.sensor_width = 36.0
    cam_obj = bpy.data.objects.new("RenderCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    az = math.radians(azimuth_deg)
    el = math.radians(elev_deg)
    # Direction from target to camera (front is -Y)
    dir_vec = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))).normalized()

    # Project bounding sphere/box extents onto camera right/up
    radius = max(size.x, size.y, size.z) * 0.56
    fov_h = 2.0 * math.atan(18.0 / lens)
    aspect = res_x / float(res_y)
    fov_v = 2.0 * math.atan(math.tan(fov_h * 0.5) / aspect)
    fov_min = min(fov_h, fov_v)

    dist = (radius / math.tan(fov_min * 0.5)) / fill
    # Refine distance using exact projected corners
    cam_pos = center + dir_vec * dist
    cam_obj.location = cam_pos
    cam_obj.rotation_euler = (center - cam_pos).to_track_quat("-Z", "Y").to_euler()
    bpy.context.view_layer.update()

    inv = cam_obj.matrix_world.inverted()
    max_nx, max_ny = 0.0, 0.0
    tan_h = math.tan(fov_h * 0.5)
    tan_v = math.tan(fov_v * 0.5)
    for o in objs:
        if o is None or o.type != "MESH":
            continue
        for corner in o.bound_box:
            wc = o.matrix_world @ Vector(corner)
            cc = inv @ wc
            dz = max(0.2, -cc.z)
            max_nx = max(max_nx, abs(cc.x) / (dz * tan_h))
            max_ny = max(max_ny, abs(cc.y) / (dz * tan_v))

    peak = max(max_nx, max_ny)
    if peak > 1e-4:
        dist = dist * (peak / fill)
        cam_pos = center + dir_vec * dist
        cam_obj.location = cam_pos
        cam_obj.rotation_euler = (center - cam_pos).to_track_quat("-Z", "Y").to_euler()
    return cam_obj


def _png_chunk(chunk_type, data):
    return (
        struct.pack(">I", len(data))
        + chunk_type
        + data
        + struct.pack(">I", zlib.crc32(chunk_type + data) & 0xFFFFFFFF)
    )


def optimize_png_indexed(png_path, has_alpha=True, max_colors=256):
    """Quantize a rendered PNG to crisp adaptive 8-bit indexed PNG (+tRNS for RGBA) using numpy."""
    img = bpy.data.images.load(png_path)
    w, h = img.size[0], img.size[1]
    raw = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(raw)
    bpy.data.images.remove(img)

    # Blender pixels are bottom-up float sRGB/display; flip vertically for top-down PNG
    rgba = np.clip(raw.reshape((h, w, 4))[::-1] * 255.0 + 0.5, 0, 255).astype(np.uint8)
    flat = rgba.reshape((-1, 4))
    indices = np.zeros(flat.shape[0], dtype=np.uint8)

    if has_alpha:
        opaque_mask = flat[:, 3] >= 10
        active_idx = np.nonzero(opaque_mask)[0]
        # Index 0 is reserved for full transparency (0, 0, 0, 0)
        palette = [(0, 0, 0, 0)]
        n_target = max_colors - 1
    else:
        active_idx = np.arange(flat.shape[0], dtype=np.int64)
        palette = []
        n_target = max_colors

    if active_idx.size > 0:
        # Median-cut over RGBA (or RGB for opaque)
        ch_count = 4 if has_alpha else 3
        boxes = [active_idx]
        while len(boxes) < n_target:
            # Pick box with largest channel range * log(count)
            best_i = -1
            best_score = -1.0
            best_ch = 0
            for bi, b_idx in enumerate(boxes):
                if b_idx.size < 2:
                    continue
                pts = flat[b_idx, :ch_count]
                ranges = pts.max(axis=0).astype(np.int32) - pts.min(axis=0).astype(np.int32)
                ch = int(np.argmax(ranges))
                rng = int(ranges[ch])
                if rng <= 1:
                    continue
                score = rng * (1.0 + math.log2(b_idx.size))
                if score > best_score:
                    best_score = score
                    best_i = bi
                    best_ch = ch
            if best_i < 0:
                break
            b_idx = boxes.pop(best_i)
            order = np.argsort(flat[b_idx, best_ch], kind="mergesort")
            sorted_idx = b_idx[order]
            mid = sorted_idx.size // 2
            boxes.append(sorted_idx[:mid])
            boxes.append(sorted_idx[mid:])

        offset = 1 if has_alpha else 0
        for bi, b_idx in enumerate(boxes):
            pts = flat[b_idx]
            mean_c = np.round(pts.mean(axis=0)).astype(np.uint8)
            palette.append((int(mean_c[0]), int(mean_c[1]), int(mean_c[2]), int(mean_c[3]) if has_alpha else 255))
            indices[b_idx] = offset + bi

    # Build PNG chunks (Color type 3 = indexed)
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 3, 0, 0, 0)
    plte = b"".join(struct.pack("BBB", r, g, b) for (r, g, b, _a) in palette)
    trns = bytes(a for (_r, _g, _b, a) in palette) if has_alpha else None

    idx_2d = indices.reshape((h, w))
    # Prepend filter byte 0 (None) to each scanline
    scanlines = np.empty((h, w + 1), dtype=np.uint8)
    scanlines[:, 0] = 0
    scanlines[:, 1:] = idx_2d
    idat = zlib.compress(scanlines.tobytes(), level=9)

    out = bytearray(b"\x89PNG\r\n\x1a\n")
    out += _png_chunk(b"IHDR", ihdr)
    out += _png_chunk(b"PLTE", plte)
    if trns is not None:
        out += _png_chunk(b"tRNS", trns)
    out += _png_chunk(b"IDAT", idat)
    out += _png_chunk(b"IEND", b"")

    with open(png_path, "wb") as f:
        f.write(out)


def render_png(scene, out_path, width, height, transparent=True, world_hex="#121826", max_colors=256):
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.film_transparent = transparent
    scene.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    if not transparent:
        w = bpy.data.worlds.new("BgWorld")
        scene.world = w
        w.color = hex_to_linear(world_hex)[:3]
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    optimize_png_indexed(out_path, has_alpha=transparent, max_colors=max_colors)


# ---------------------------------------------------------------------------
# 1. SEVEN 3D WORLD DIORAMA BACKDROPS (480x300 opaque RGB PNG)
# ---------------------------------------------------------------------------

WORLD_SPECS = [
    {"id": "neon", "name": "Neon Rooftops", "sky": "#1b053b"},
    {"id": "ink", "name": "Ink Dojo", "sky": "#f3ead8"},
    {"id": "reef", "name": "Glow Reef Station", "sky": "#062c4a"},
    {"id": "pixel", "name": "Quill Kingdom", "sky": "#79c8ff"},
    {"id": "mesa", "name": "Dust Mesa", "sky": "#ff7a5c"},
    {"id": "orbit", "name": "Orbit 9", "sky": "#10214a"},
    {"id": "fruit", "name": "Fruit Court", "sky": "#6b3822"},
]


def setup_world_camera(scene):
    cam_data = bpy.data.cameras.new("WorldCam")
    cam_data.lens = 34.0
    cam_obj = bpy.data.objects.new("WorldCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj
    cam_pos = Vector((0.0, -8.8, 2.35))
    target = Vector((0.0, 1.0, 1.55))
    cam_obj.location = cam_pos
    cam_obj.rotation_euler = (target - cam_pos).to_track_quat("-Z", "Y").to_euler()
    return cam_obj


def add_sky_bands(colors, y_pos=9.5):
    """Horizontal gradient sky backdrop slabs behind the diorama."""
    z_start = -0.2
    total_h = 8.4
    band_h = total_h / len(colors)
    for i, col in enumerate(colors):
        zc = z_start + (i + 0.5) * band_h
        add_box(f"sky_{i}", (0, y_pos, zc), (24.0, 0.15, band_h + 0.05), mat(col))


def build_world_neon():
    # Vibrant synthwave twilight sky
    add_sky_bands(["#59117a", "#3a0a5e", "#220545", "#12002b"])
    # Glowing synthwave sun with horizontal slice bars
    add_cyl("sun", (2.6, 8.6, 3.6), 1.65, 0.18, mat("#ff8de0"), segs=20, rot=(90, 0, 0))
    for i in range(4):
        add_box(f"sun_cut_{i}", (2.6, 8.45, 2.55 + i * 0.34), (3.6, 0.12, 0.11 + i * 0.02), mat("#3a0a5e"))

    # Rooftop stage floor (lower 25% readable stage)
    add_box("stage_floor", (0, -0.5, -0.15), (13.0, 7.5, 0.30), mat("#1b0738"))
    add_box("stage_trim", (0, -3.9, 0.03), (13.0, 0.14, 0.08), mat("#39f3ff"))
    # Glowing synthwave floor grid lines
    for gx in range(-5, 6):
        add_box(f"grid_x_{gx}", (gx * 1.15, -0.5, 0.015), (0.045, 7.2, 0.03), mat("#ff3df0"))
    for gy in range(4):
        add_box(f"grid_y_{gy}", (0, -3.2 + gy * 1.45, 0.015), (12.6, 0.045, 0.03), mat("#39f3ff"))

    # Skyline towers with glowing cyan & magenta windows
    towers = [
        (-5.2, 5.2, 1.5, 5.2, "#19083a", "#39f3ff"),
        (-3.5, 4.4, 1.4, 4.3, "#210b4a", "#ff3df0"),
        (-1.7, 5.8, 1.6, 5.8, "#160733", "#39f3ff"),
        (0.2, 6.2, 1.5, 4.9, "#240c4f", "#ffe14d"),
        (2.1, 5.0, 1.5, 4.1, "#1b093d", "#ff3df0"),
        (4.0, 4.5, 1.6, 5.4, "#19083a", "#39f3ff"),
        (5.6, 5.5, 1.4, 4.6, "#220a4c", "#ff3df0"),
    ]
    for idx, (tx, ty, tw, th, bcol, wcol) in enumerate(towers):
        add_box(f"tower_{idx}", (tx, ty, th * 0.5), (tw, 1.2, th), mat(bcol))
        add_box(f"tower_top_{idx}", (tx, ty, th + 0.08), (tw + 0.08, 1.28, 0.14), mat(wcol))
        # Window strips
        rows = int(th // 0.65)
        for r in range(1, rows):
            add_box(f"win_{idx}_{r}", (tx, ty - 0.62, r * 0.62), (tw * 0.72, 0.06, 0.14), mat(wcol))

    # Glowing sky-bridges connecting mid-ground towers
    add_box("bridge_1", (-2.6, 4.5, 2.55), (2.6, 0.35, 0.22), mat("#39f3ff"))
    add_box("bridge_2", (1.2, 5.0, 3.05), (3.1, 0.35, 0.22), mat("#ff3df0"))
    # Rooftop side pylons
    for sx in (-4.4, 4.4):
        add_box(f"pylon_{sx}", (sx, 2.6, 0.85), (0.32, 0.32, 1.7), mat("#2b1259"))
        add_box(f"pylon_glow_{sx}", (sx, 2.42, 1.45), (0.20, 0.08, 0.45), mat("#ffe14d"))


def build_world_ink():
    # Rice-paper cream sky
    add_sky_bands(["#e8dcc4", "#efe5d1", "#f5ede0", "#f7f1e3"])
    # Crimson sun disc
    add_cyl("red_sun", (3.1, 8.6, 3.85), 1.35, 0.15, mat("#c81e1e"), segs=20, rot=(90, 0, 0))
    # Distant ink-wash mountain peaks
    mtn_specs = [
        (-4.5, 7.6, 3.6, 2.6, "#8c8273"),
        (-1.2, 8.0, 4.2, 3.1, "#a69c8b"),
        (2.4, 7.8, 3.8, 2.4, "#8c8273"),
        (5.2, 7.5, 3.4, 2.8, "#6e6559"),
    ]
    for i, (mx, my, mw, mh, mcol) in enumerate(mtn_specs):
        add_cone(f"mtn_{i}", (mx, my, mh * 0.5), mw * 0.55, mh, mat(mcol), segs=4, rot=(0, 0, 45))

    # Warm stone courtyard floor
    add_box("court_floor", (0, -0.5, -0.15), (13.5, 7.5, 0.30), mat("#d8ccb4"))
    for i in range(-4, 5):
        add_box(f"tile_seam_{i}", (i * 1.4, -0.8, 0.01), (0.06, 6.8, 0.02), mat("#a89b84"))
    add_box("court_border", (0, 2.5, 0.08), (12.5, 0.35, 0.16), mat("#5c5246"))

    # Iconic Red Torii Gate Arch in center midground
    for sx in (-1.65, 1.65):
        add_cyl(f"torii_col_{sx}", (sx, 3.6, 1.75), 0.20, 3.5, mat("#c81e1e"), segs=10)
        add_cyl(f"torii_base_{sx}", (sx, 3.6, 0.22), 0.28, 0.44, mat("#262626"), segs=10)
    add_box("torii_tie", (0, 3.6, 2.85), (4.2, 0.24, 0.22), mat("#c81e1e"))
    add_box("torii_top", (0, 3.6, 3.48), (5.0, 0.36, 0.26), mat("#c81e1e"))
    add_box("torii_cap", (0, 3.6, 3.66), (5.3, 0.42, 0.14), mat("#1c1c1c"))
    add_box("torii_plaque", (0, 3.45, 3.16), (0.48, 0.10, 0.52), mat("#d49b1a"))

    # Wooden temple eaves + shoji screens flanking left & right
    for side in (-1, 1):
        bx = side * 4.55
        add_box(f"dojo_wall_{side}", (bx, 3.4, 1.45), (2.4, 1.2, 2.9), mat("#3b281c"))
        add_box(f"shoji_{side}", (bx, 2.78, 1.40), (1.75, 0.08, 2.0), mat("#faf4e6"))
        for gx in (-0.5, 0.0, 0.5):
            add_box(f"shoji_v_{side}_{gx}", (bx + gx, 2.72, 1.40), (0.06, 0.06, 2.0), mat("#3b281c"))
        for gz in (0.9, 1.4, 1.9):
            add_box(f"shoji_h_{side}_{gz}", (bx, 2.72, gz), (1.75, 0.06, 0.06), mat("#3b281c"))
        # Sweeping pagoda roof eaves
        add_box(f"eave_{side}", (bx - side * 0.25, 3.2, 2.95), (3.1, 1.9, 0.24), mat("#242424"), rot=(0, side * 10, 0))
        add_box(f"eave_trim_{side}", (bx - side * 0.25, 2.25, 2.88), (3.1, 0.12, 0.12), mat("#d49b1a"), rot=(0, side * 10, 0))


def build_world_reef():
    # Deep-sea bioluminescent gradient
    add_sky_bands(["#02142b", "#052a4c", "#0a4f7a", "#14729e"])
    # Underwater seabed station floor
    add_box("reef_floor", (0, -0.5, -0.15), (13.5, 7.5, 0.30), mat("#0e3852"))
    add_box("reef_deck", (0, -1.2, 0.03), (9.8, 3.8, 0.08), mat("#164e6b"))
    add_box("reef_trim_f", (0, -3.1, 0.07), (9.8, 0.12, 0.10), mat("#7cf7d4"))
    add_box("reef_trim_b", (0, 0.7, 0.07), (9.8, 0.12, 0.10), mat("#7cf7d4"))

    # Underwater glass dome structural ribs arching over midground
    for rx in (-3.6, -1.2, 1.2, 3.6):
        add_torus(f"dome_rib_{rx}", (0, 3.8, 0.4), 4.6, 0.12, mat("#5cd6c8"), major_segs=20, minor_segs=6, rot=(90, 0, rx * 7))
    add_torus("dome_ring_base", (0, 3.8, 0.35), 4.6, 0.16, mat("#1e5b7a"), major_segs=24, minor_segs=6, rot=(0, 0, 0))

    # Glowing coral pillars (pink, teal, gold)
    corals = [
        (-4.5, 3.2, 0.42, 2.4, "#ff6fa8"),
        (-3.6, 2.6, 0.30, 1.5, "#7cf7d4"),
        (-2.4, 4.4, 0.38, 2.1, "#ffe66d"),
        (2.4, 4.4, 0.36, 1.9, "#ff6fa8"),
        (3.7, 2.7, 0.34, 1.7, "#7cf7d4"),
        (4.6, 3.3, 0.44, 2.6, "#ff6fa8"),
    ]
    for i, (cx, cy, cr, ch, ccol) in enumerate(corals):
        add_cyl(f"coral_{i}", (cx, cy, ch * 0.5), cr, ch, mat(ccol), segs=8, top_radius=cr * 0.65)
        add_sphere(f"coral_cap_{i}", (cx, cy, ch), cr * 0.85, mat(ccol), segs=8, rings=5)
        add_cyl(f"coral_br_{i}", (cx + cr * 0.9, cy, ch * 0.55), cr * 0.55, ch * 0.5, mat(ccol), segs=7, rot=(0, 26, 0))

    # Floating luminous bubbles
    bubbles = [(-3.2, 4.8, 3.2, 0.24), (-1.4, 5.2, 2.6, 0.18), (0.6, 5.5, 3.5, 0.28),
               (2.0, 4.9, 2.9, 0.20), (3.5, 5.0, 3.8, 0.22), (-0.4, 4.6, 1.9, 0.15)]
    for i, (bx, by, bz, br) in enumerate(bubbles):
        add_sphere(f"bubble_{i}", (bx, by, bz), br, mat("#b8fff4"), segs=10, rings=6)


def build_world_pixel():
    # Crisp bright sky-blue backdrop
    add_sky_bands(["#a6dcff", "#8cd1ff", "#79c8ff", "#5fb8ff"])
    # Chunky blocky white clouds
    for i, (cx, cz) in enumerate([(-3.8, 4.3), (0.2, 4.6), (3.8, 4.1)]):
        add_box(f"cloud_b_{i}", (cx, 7.6, cz), (2.2, 0.5, 0.45), mat("#ffffff"))
        add_box(f"cloud_t_{i}", (cx, 7.6, cz + 0.38), (1.3, 0.5, 0.42), mat("#ffffff"))

    # Emerald voxel hills
    add_box("hill_l", (-4.2, 6.2, 1.0), (4.6, 1.8, 2.0), mat("#3faa3f"))
    add_box("hill_l2", (-4.6, 6.2, 2.2), (2.8, 1.6, 0.8), mat("#52c452"))
    add_box("hill_c", (0.0, 6.8, 0.8), (5.0, 1.6, 1.6), mat("#369636"))

    # Voxel stone & grass courtyard stage
    add_box("grass_floor", (0, -0.5, -0.15), (13.5, 7.5, 0.30), mat("#3faa3f"))
    add_box("stone_stage", (0, -1.1, 0.03), (9.4, 3.6, 0.08), mat("#c2c6d4"))
    for i in range(-4, 5):
        add_box(f"cobble_{i}", (i * 1.05, -2.85, 0.06), (0.85, 0.35, 0.08), mat("#a0a5b8"))

    # Castle battlements on right
    add_box("castle_wall", (3.2, 3.8, 1.6), (4.2, 1.4, 3.2), mat("#9ca3b8"))
    add_box("castle_gate", (3.2, 3.08, 0.95), (1.1, 0.15, 1.9), mat("#5c3a21"))
    for t in range(5):
        add_box(f"merlon_{t}", (1.4 + t * 0.9, 3.8, 3.45), (0.52, 1.45, 0.52), mat("#858ca3"))
    # Red & gold castle banner
    add_box("banner_pole", (4.8, 3.1, 3.9), (0.10, 0.10, 1.6), mat("#f2c14e"))
    add_box("banner_flag", (5.25, 3.1, 4.35), (0.85, 0.08, 0.55), mat("#e83b3b"))

    # Giant Quill Tower on left
    add_box("q_tower", (-3.4, 3.9, 1.5), (1.9, 1.6, 3.0), mat("#8d94ab"))
    add_box("q_roof", (-3.4, 3.9, 3.18), (2.2, 1.8, 0.38), mat("#3b6fd4"))
    # Giant golden feather quill rising from tower
    add_cone("quill_nib", (-3.4, 3.8, 3.7), 0.24, 0.65, mat("#f2c14e"), segs=6, rot=(180, -14, 0))
    add_box("quill_plume", (-3.75, 3.8, 4.65), (0.55, 0.14, 1.45), mat("#fff8d6"), rot=(0, -18, 0))
    add_box("quill_shaft", (-3.6, 3.8, 4.45), (0.12, 0.16, 1.65), mat("#f2c14e"), rot=(0, -18, 0))


def build_world_mesa():
    # Layered desert western sunset bands
    add_sky_bands(["#ffcf6b", "#ffa45c", "#ff7a5c", "#d9577a", "#7a3f8a"])
    # Glowing pale-yellow desert sun
    add_cyl("mesa_sun", (-2.6, 8.6, 3.5), 1.25, 0.15, mat("#fff2b0"), segs=20, rot=(90, 0, 0))

    # Stepped red-rock / purple canyon mesas
    add_box("mesa_l1", (-4.4, 5.4, 1.15), (3.8, 1.8, 2.3), mat("#7a336b"))
    add_box("mesa_l2", (-4.6, 5.4, 2.65), (2.7, 1.5, 0.9), mat("#b84b44"))
    add_box("mesa_r1", (4.1, 5.0, 1.05), (4.2, 1.8, 2.1), mat("#5b2a6e"))
    add_box("mesa_r2", (4.3, 5.0, 2.45), (3.0, 1.5, 0.85), mat("#c95a3c"))
    add_box("mesa_mid", (0.4, 6.8, 0.85), (3.2, 1.4, 1.7), mat("#6a2f6e"))

    # Warm desert canyon floor
    add_box("mesa_floor", (0, -0.5, -0.15), (13.5, 7.5, 0.30), mat("#e0a060"))
    add_box("mesa_sand_band", (0, 2.0, 0.02), (13.0, 2.2, 0.06), mat("#cf8a4a"))

    # Wooden railroad ties & iron tracks across lower stage
    add_box("rail_f", (0, -1.55, 0.08), (12.8, 0.12, 0.09), mat("#636b78"))
    add_box("rail_b", (0, -0.65, 0.08), (12.8, 0.12, 0.09), mat("#636b78"))
    for i in range(-6, 7):
        add_box(f"tie_{i}", (i * 0.95, -1.1, 0.03), (0.24, 1.35, 0.07), mat("#6b3b1f"))

    # Iconic 3D Saguaro Cactus
    add_cyl("cac_trunk", (-0.6, 3.2, 1.25), 0.22, 2.5, mat("#2f7a3a"), segs=8)
    add_sphere("cac_top", (-0.6, 3.2, 2.5), 0.22, mat("#2f7a3a"), segs=8, rings=5)
    add_box("cac_arm_l1", (-1.02, 3.2, 1.4), (0.65, 0.28, 0.28), mat("#2f7a3a"))
    add_cyl("cac_arm_l2", (-1.28, 3.2, 1.85), 0.16, 0.85, mat("#2f7a3a"), segs=8)
    add_box("cac_arm_r1", (-0.18, 3.2, 1.65), (0.62, 0.28, 0.28), mat("#2f7a3a"))
    add_cyl("cac_arm_r2", (0.06, 3.2, 2.05), 0.15, 0.78, mat("#2f7a3a"), segs=8)


def build_world_orbit():
    # Deep space viewport sky
    add_sky_bands(["#1c3266", "#142552", "#0d1a3d", "#081029"])
    # Bright stars
    stars = [(-4.2, 4.6), (-2.8, 3.9), (-1.5, 4.8), (0.2, 4.3), (1.4, 4.9),
             (-3.5, 2.8), (-0.8, 3.2), (4.4, 4.4), (4.8, 2.9)]
    for i, (sx, sz) in enumerate(stars):
        add_diamond(f"star_{i}", (sx, 8.6, sz), 0.08 + (i % 3) * 0.03, mat("#eef4ff"))

    # Glowing ringed planet arc outside viewport
    add_sphere("planet", (2.6, 7.6, 3.3), 1.35, mat("#2b6fff"), segs=16, rings=10)
    add_torus("planet_ring", (2.6, 7.5, 3.3), 2.15, 0.11, mat("#00d1b2"), major_segs=24, minor_segs=6, rot=(70, -18, 0))

    # Clean white metallic station deck (stage)
    add_box("deck_floor", (0, -0.5, -0.15), (13.5, 7.5, 0.30), mat("#e6eeff"))
    for i in range(-4, 5):
        add_box(f"deck_seam_{i}", (i * 1.45, -1.0, 0.015), (0.06, 5.5, 0.03), mat("#b0c4eb"))
    add_box("deck_glow_f", (0, -3.1, 0.04), (12.0, 0.12, 0.06), mat("#00d1b2"))
    add_box("deck_glow_b", (0, 1.8, 0.06), (12.0, 0.16, 0.08), mat("#2b6fff"))

    # Sci-fi viewport ring bulkhead framing left & right
    add_torus("viewport_ring", (0, 3.8, 2.2), 4.1, 0.28, mat("#ffffff"), major_segs=24, minor_segs=8, rot=(90, 0, 0))
    add_torus("viewport_accent", (0, 3.55, 2.2), 3.85, 0.09, mat("#2b6fff"), major_segs=24, minor_segs=6, rot=(90, 0, 0))
    for side in (-1, 1):
        add_box(f"bulkhead_{side}", (side * 5.2, 3.2, 2.2), (2.2, 1.1, 4.6), mat("#dce6fa"))
        add_box(f"bulk_stripe_{side}", (side * 4.3, 2.62, 2.2), (0.16, 0.08, 3.6), mat("#00d1b2"))


def build_world_fruit():
    # Grand courtroom warm mahogany & golden light backdrop
    add_sky_bands(["#472415", "#5a2e1c", "#6e3a24", "#7d452c"])
    # Back wood paneling & marble pillars
    add_box("court_wall", (0, 6.2, 2.4), (14.0, 0.3, 5.2), mat("#5e311d"))
    for px in (-4.8, -2.6, 2.6, 4.8):
        add_cyl(f"pillar_{px}", (px, 5.3, 2.4), 0.34, 4.8, mat("#f5ebd6"), segs=10)
        add_box(f"pillar_cap_{px}", (px, 5.3, 4.65), (0.85, 0.85, 0.25), mat("#ffcf4a"))
        add_box(f"pillar_base_{px}", (px, 5.3, 0.2), (0.85, 0.85, 0.4), mat("#ffcf4a"))

    # Bright citrus banners hanging left & right
    for side, col in ((-1, "#9be22d"), (1, "#ffcf4a")):
        bx = side * 3.7
        add_box(f"banner_{side}", (bx, 5.4, 3.0), (1.1, 0.10, 2.3), mat(col))
        add_box(f"banner_trim_{side}", (bx, 5.33, 4.1), (1.25, 0.14, 0.16), mat("#ffcf4a" if side == -1 else "#9be22d"))

    # Giant Judge's Pedestal Bench in center midground
    add_box("pedestal_main", (0, 3.6, 1.05), (3.4, 1.4, 2.1), mat("#422012"))
    add_box("pedestal_top", (0, 3.6, 2.15), (3.7, 1.6, 0.22), mat("#ffcf4a"))
    add_box("pedestal_inlay", (0, 2.86, 1.15), (2.4, 0.08, 1.25), mat("#ffcf4a"))
    add_box("pedestal_inner", (0, 2.81, 1.15), (2.1, 0.08, 0.98), mat("#5a2e1c"))
    # Golden Scales of Justice emblem on pedestal
    add_box("scale_post", (0, 2.74, 1.15), (0.10, 0.08, 0.72), mat("#ffcf4a"))
    add_box("scale_bar", (0, 2.74, 1.42), (0.82, 0.08, 0.09), mat("#ffcf4a"))
    add_cyl("scale_l", (-0.36, 2.74, 1.12), 0.18, 0.08, mat("#9be22d"), segs=8)
    add_cyl("scale_r", (0.36, 2.74, 1.12), 0.18, 0.08, mat("#9be22d"), segs=8)

    # Grand marble courtroom floor stage
    add_box("marble_floor", (0, -0.5, -0.15), (13.5, 7.5, 0.30), mat("#f2e6cf"))
    for ix in range(-5, 6):
        for iy in range(-3, 2):
            if (ix + iy) % 2 == 0:
                add_box(f"chk_{ix}_{iy}", (ix * 1.15, iy * 1.15, 0.012), (1.1, 1.1, 0.024), mat("#d9c5a3"))
    # Side courtroom benches
    for side in (-1, 1):
        add_box(f"bench_{side}", (side * 4.4, 1.6, 0.52), (2.4, 0.8, 1.04), mat("#4d2616"))
        add_box(f"bench_rail_{side}", (side * 4.4, 1.2, 1.08), (2.45, 0.14, 0.12), mat("#ffcf4a"))


WORLD_BUILDERS = {
    "neon": build_world_neon,
    "ink": build_world_ink,
    "reef": build_world_reef,
    "pixel": build_world_pixel,
    "mesa": build_world_mesa,
    "orbit": build_world_orbit,
    "fruit": build_world_fruit,
}


# ---------------------------------------------------------------------------
# 2. TWENTY-ONE 3D CAST CHARACTERS x 2 POSES (idle & react, 200x200 RGBA)
# ---------------------------------------------------------------------------

CAST_SPECS = [
    # Neon Rooftops
    {"world": "neon", "role": "hero", "id": "juno", "name": "Juno Vale", "color": "#ff3df0", "accent": "#39f3ff", "skin": "#ffe0c7"},
    {"world": "neon", "role": "ally", "id": "byte", "name": "Byte", "color": "#39f3ff", "accent": "#12002b", "skin": "#39f3ff"},
    {"world": "neon", "role": "rival", "id": "rex", "name": "Static Rex", "color": "#ffe14d", "accent": "#ff3df0", "skin": "#ffe14d"},
    # Ink Dojo
    {"world": "ink", "role": "hero", "id": "kaito", "name": "Kaito", "color": "#c81e1e", "accent": "#1e1e24", "skin": "#f5d7b8"},
    {"world": "ink", "role": "ally", "id": "moku", "name": "Sensei Moku", "color": "#2b2b2b", "accent": "#d49b1a", "skin": "#f1d9b5"},
    {"world": "ink", "role": "rival", "id": "wolf", "name": "Paper Wolf", "color": "#9a9a9e", "accent": "#c81e1e", "skin": "#dcdce0"},
    # Glow Reef Station
    {"world": "reef", "role": "hero", "id": "marisol", "name": "Capt Marisol", "color": "#ffb347", "accent": "#7cf7d4", "skin": "#f2c6a0"},
    {"world": "reef", "role": "ally", "id": "pip", "name": "Pip Octobot", "color": "#7cf7d4", "accent": "#02142b", "skin": "#7cf7d4"},
    {"world": "reef", "role": "rival", "id": "undertow", "name": "The Undertow", "color": "#9b5cff", "accent": "#ff6fa8", "skin": "#9b5cff"},
    # Quill Kingdom
    {"world": "pixel", "role": "hero", "id": "bramble", "name": "Sir Bramble", "color": "#f2c14e", "accent": "#6aa9ff", "skin": "#cbd5e1"},
    {"world": "pixel", "role": "ally", "id": "wren", "name": "Wren Archivist", "color": "#6aa9ff", "accent": "#f2c14e", "skin": "#f1d9b5"},
    {"world": "pixel", "role": "rival", "id": "moss", "name": "Moss Dragon", "color": "#5fbf3f", "accent": "#e83b3b", "skin": "#5fbf3f"},
    # Dust Mesa
    {"world": "mesa", "role": "hero", "id": "cass", "name": "Ranger Cass", "color": "#ff7a3d", "accent": "#ffd34d", "skin": "#f1c79a"},
    {"world": "mesa", "role": "ally", "id": "tumble", "name": "Tumble Mule", "color": "#c99b6b", "accent": "#5b2a6e", "skin": "#e3c196"},
    {"world": "mesa", "role": "rival", "id": "rattler", "name": "The Rattler", "color": "#8c4a27", "accent": "#ffcf6b", "skin": "#8c4a27"},
    # Orbit 9
    {"world": "orbit", "role": "hero", "id": "nia", "name": "Pilot Nia", "color": "#2b6fff", "accent": "#00d1b2", "skin": "#ffffff"},
    {"world": "orbit", "role": "ally", "id": "lumen", "name": "LUMEN", "color": "#00d1b2", "accent": "#2b6fff", "skin": "#ffffff"},
    {"world": "orbit", "role": "rival", "id": "drift", "name": "The Drift", "color": "#8a8f98", "accent": "#ff5050", "skin": "#6e737d"},
    # Fruit Court
    {"world": "fruit", "role": "hero", "id": "lemmy", "name": "Lemmy Lime", "color": "#9be22d", "accent": "#3faa3f", "skin": "#9be22d"},
    {"world": "fruit", "role": "ally", "id": "plumm", "name": "Judge Plumm", "color": "#7b3fa0", "accent": "#ffcf4a", "skin": "#7b3fa0"},
    {"world": "fruit", "role": "rival", "id": "durian", "name": "Count Durian", "color": "#c4b454", "accent": "#7b3fa0", "skin": "#c4b454"},
]


def _add_eyes(parts, z_eye, y_eye, gap=0.10, col="#111827", radius=0.045, white_ring=False):
    for sx in (-gap, gap):
        if white_ring:
            parts.append(add_sphere(f"eyew_{sx}", (sx, y_eye + 0.01, z_eye), radius * 1.35, mat("#ffffff"), segs=8, rings=4))
        parts.append(add_sphere(f"eye_{sx}", (sx, y_eye, z_eye), radius, mat(col), segs=8, rings=4))


def _add_react_sparks(parts, col, top_z=1.75):
    """Crisp floating 3D energy diamonds around react pose for unmistakable energy."""
    for i, (dx, dy, dz, r) in enumerate([
        (-0.58, -0.08, top_z, 0.09),
        (0.58, -0.05, top_z - 0.12, 0.08),
        (0.0, 0.05, top_z + 0.22, 0.07),
    ]):
        parts.append(add_diamond(f"spark_{i}", (dx, dy, dz), r, mat(col)))


def _add_humanoid_base(parts, m_body, m_acc, m_skin, m_dark, react=False, bulky=1.0):
    """Reusable stylized low-poly humanoid core with distinct idle vs react limbs."""
    dz = 0.20 if react else 0.0
    tilt = -8 if react else 0
    # Legs
    if react:
        parts.append(add_box("leg_l", (-0.16 * bulky, -0.04, 0.36 + dz), (0.16 * bulky, 0.16, 0.44), m_dark, rot=(28, 0, 12)))
        parts.append(add_box("leg_r", (0.16 * bulky, 0.06, 0.32 + dz), (0.16 * bulky, 0.16, 0.44), m_dark, rot=(-26, 0, -12)))
        parts.append(add_box("boot_l", (-0.19 * bulky, -0.18, 0.16 + dz), (0.18 * bulky, 0.24, 0.12), m_acc, rot=(28, 0, 12)))
        parts.append(add_box("boot_r", (0.19 * bulky, 0.18, 0.14 + dz), (0.18 * bulky, 0.24, 0.12), m_acc, rot=(-26, 0, -12)))
    else:
        parts.append(add_box("leg_l", (-0.14 * bulky, 0.0, 0.28), (0.16 * bulky, 0.16, 0.46), m_dark))
        parts.append(add_box("leg_r", (0.14 * bulky, 0.0, 0.28), (0.16 * bulky, 0.16, 0.46), m_dark))
        parts.append(add_box("boot_l", (-0.14 * bulky, -0.04, 0.06), (0.18 * bulky, 0.24, 0.12), m_acc))
        parts.append(add_box("boot_r", (0.14 * bulky, -0.04, 0.06), (0.18 * bulky, 0.24, 0.12), m_acc))
    # Torso & belt
    parts.append(add_box("torso", (0, 0, 0.78 + dz), (0.46 * bulky, 0.28 * bulky, 0.54), m_body, rot=(tilt, 0, 0)))
    parts.append(add_box("belt", (0, 0, 0.55 + dz), (0.49 * bulky, 0.30 * bulky, 0.09), m_acc, rot=(tilt, 0, 0)))
    # Arms
    if react:
        parts.append(add_box("arm_l", (-0.38 * bulky, -0.06, 1.12 + dz), (0.15 * bulky, 0.15 * bulky, 0.46), m_body, rot=(20, -32, 0)))
        parts.append(add_box("arm_r", (0.38 * bulky, -0.06, 1.12 + dz), (0.15 * bulky, 0.15 * bulky, 0.46), m_body, rot=(20, 32, 0)))
        parts.append(add_box("hand_l", (-0.50 * bulky, -0.14, 1.34 + dz), (0.16 * bulky, 0.16 * bulky, 0.16 * bulky), m_acc))
        parts.append(add_box("hand_r", (0.50 * bulky, -0.14, 1.34 + dz), (0.16 * bulky, 0.16 * bulky, 0.16 * bulky), m_acc))
    else:
        parts.append(add_box("arm_l", (-0.33 * bulky, -0.03, 0.78), (0.14 * bulky, 0.14 * bulky, 0.44), m_body, rot=(12, 10, 0)))
        parts.append(add_box("arm_r", (0.33 * bulky, -0.03, 0.78), (0.14 * bulky, 0.14 * bulky, 0.44), m_body, rot=(-12, -10, 0)))
        parts.append(add_box("hand_l", (-0.36 * bulky, -0.08, 0.56), (0.14 * bulky, 0.14 * bulky, 0.14 * bulky), m_acc))
        parts.append(add_box("hand_r", (0.36 * bulky, 0.02, 0.56), (0.14 * bulky, 0.14 * bulky, 0.14 * bulky), m_acc))
    # Head
    parts.append(add_box("head", (0, -0.01, 1.26 + dz), (0.38, 0.36, 0.38), m_skin, rot=(tilt * 0.5, 0, 0)))
    return dz


def build_character(spec, pose="idle"):
    cid = spec["id"]
    react = (pose == "react")
    m_pri = mat(spec["color"])
    m_acc = mat(spec["accent"])
    m_skin = mat(spec["skin"])
    m_dark = mat("#1c2438")
    m_white = mat("#f8fafc")
    parts = []

    if cid == "juno":
        dz = _add_humanoid_base(parts, m_pri, m_acc, m_skin, mat("#26104a"), react=react)
        # Sleek neon visor + magenta spiky hair + flowing cyan scarf
        parts.append(add_box("visor", (0, -0.19, 1.28 + dz), (0.34, 0.06, 0.10), m_acc))
        parts.append(add_box("hair_top", (0, 0.03, 1.48 + dz), (0.42, 0.40, 0.14), m_pri))
        parts.append(add_cone("hair_sp1", (-0.12, 0.16, 1.56 + dz), 0.11, 0.26, m_pri, segs=5, rot=(25, -18, 0)))
        parts.append(add_cone("hair_sp2", (0.12, 0.16, 1.54 + dz), 0.10, 0.24, m_pri, segs=5, rot=(25, 18, 0)))
        parts.append(add_box("scarf", (-0.28, 0.14, 1.04 + dz), (0.55, 0.10, 0.12), m_acc, rot=(0, -24 if react else -8, 18)))
        if react:
            _add_react_sparks(parts, "#39f3ff", 1.65 + dz)

    elif cid == "byte":
        dz = 0.22 if react else 0.0
        tilt = 14 if react else 0
        # Floating cyber bot body + thruster + antenna + glowing screen eyes
        parts.append(add_box("bot_body", (0, 0, 0.85 + dz), (0.64, 0.46, 0.52), m_pri, rot=(-tilt, 0, 0)))
        parts.append(add_box("bot_screen", (0, -0.24, 0.86 + dz), (0.50, 0.05, 0.34), m_acc, rot=(-tilt, 0, 0)))
        _add_eyes(parts, 0.87 + dz, -0.27, gap=0.12, col="#ffe14d", radius=0.055)
        parts.append(add_cyl("ant_stem", (0, 0, 1.26 + dz), 0.04, 0.32, m_pri, segs=6))
        parts.append(add_sphere("ant_orb", (0, 0, 1.45 + dz), 0.10, mat("#ff3df0"), segs=8, rings=5))
        # Floating mini hands & hover thruster
        arm_z = 1.05 + dz if react else 0.78 + dz
        parts.append(add_sphere("bot_hl", (-0.46, -0.05, arm_z), 0.10, mat("#ffe14d"), segs=8, rings=5))
        parts.append(add_sphere("bot_hr", (0.46, -0.05, arm_z), 0.10, mat("#ffe14d"), segs=8, rings=5))
        parts.append(add_cone("thruster", (0, 0, 0.42 + dz), 0.18, 0.28, mat("#ff3df0"), segs=8, rot=(180, 0, 0)))
        if react:
            _add_react_sparks(parts, "#ffe14d", 1.55 + dz)

    elif cid == "rex":
        dz = _add_humanoid_base(parts, m_pri, m_acc, m_pri, mat("#2e124d"), react=react, bulky=1.22)
        # Spiky visor + massive shoulder pauldrons
        parts.append(add_box("rex_visor", (0, -0.20, 1.28 + dz), (0.36, 0.08, 0.10), m_acc))
        for sx in (-0.14, 0.0, 0.14):
            parts.append(add_cone(f"rex_sp_{sx}", (sx, 0.0, 1.56 + dz), 0.09, 0.26, m_acc, segs=5))
        parts.append(add_box("pauld_l", (-0.42, 0.0, 1.04 + dz), (0.28, 0.34, 0.20), m_acc))
        parts.append(add_box("pauld_r", (0.42, 0.0, 1.04 + dz), (0.28, 0.34, 0.20), m_acc))
        if react:
            _add_react_sparks(parts, "#ff3df0", 1.72 + dz)

    elif cid == "kaito":
        dz = _add_humanoid_base(parts, m_acc, m_pri, m_acc, mat("#141414"), react=react)
        # Ninja eye-slit + crimson headband + trailing headband ribbon + katana hilt
        parts.append(add_box("face_slit", (0, -0.185, 1.27 + dz), (0.28, 0.03, 0.11), m_skin))
        _add_eyes(parts, 1.27 + dz, -0.205, gap=0.075, col="#141414", radius=0.032)
        parts.append(add_box("hband", (0, -0.01, 1.38 + dz), (0.41, 0.39, 0.09), m_pri))
        parts.append(add_box("hband_t", (0.28, 0.16, 1.32 + dz), (0.36, 0.07, 0.08), m_pri, rot=(0, 22 if react else 10, -25)))
        parts.append(add_cyl("katana", (0.22, 0.20, 1.02 + dz), 0.04, 0.95, mat("#d49b1a"), segs=6, rot=(0, -35, 0)))
        if react:
            _add_react_sparks(parts, "#c81e1e", 1.60 + dz)

    elif cid == "moku":
        dz = _add_humanoid_base(parts, m_pri, m_acc, m_skin, mat("#1e1e1e"), react=react)
        _add_eyes(parts, 1.25 + dz, -0.195, gap=0.08, col="#141414", radius=0.032)
        # Wide golden straw kasa hat + white beard + bamboo staff
        parts.append(add_cone("kasa_hat", (0, 0, 1.56 + dz), 0.56, 0.30, m_acc, segs=12))
        parts.append(add_cone("beard", (0, -0.18, 1.04 + dz), 0.14, 0.28, m_white, segs=6, rot=(180, 0, 0)))
        staff_z = 1.15 + dz if react else 0.78
        parts.append(add_cyl("staff", (0.48, -0.08, staff_z), 0.045, 1.45, mat("#a87632"), segs=6, rot=(0, 12 if react else 4, 0)))
        if react:
            _add_react_sparks(parts, "#d49b1a", 1.78 + dz)

    elif cid == "wolf":
        dz = 0.18 if react else 0.0
        # Angular origami Paper Wolf beast
        parts.append(add_box("w_body", (0, 0.08, 0.62 + dz), (0.48, 0.72, 0.44), m_pri, rot=(-18 if react else 0, 0, 0)))
        parts.append(add_box("w_head", (0, -0.26, 1.04 + dz), (0.42, 0.42, 0.38), m_skin))
        parts.append(add_cone("w_snout", (0, -0.54, 0.98 + dz), 0.14, 0.32, m_pri, segs=4, rot=(90, 0, 45)))
        # Tall folded origami ears
        parts.append(add_cone("ear_l", (-0.15, -0.22, 1.38 + dz), 0.11, 0.34, m_pri, segs=4, rot=(0, -14, 0)))
        parts.append(add_cone("ear_r", (0.15, -0.22, 1.38 + dz), 0.11, 0.34, m_pri, segs=4, rot=(0, 14, 0)))
        _add_eyes(parts, 1.09 + dz, -0.46, gap=0.10, col="#c81e1e", radius=0.045)
        # Origami legs + tail
        for lx, ly in ((-0.18, -0.18), (0.18, -0.18), (-0.18, 0.30), (0.18, 0.30)):
            parts.append(add_box(f"wleg_{lx}_{ly}", (lx, ly, 0.24 + dz), (0.13, 0.15, 0.44), mat("#55555c"), rot=(22 if react else 0, 0, 0)))
        parts.append(add_cone("w_tail", (0, 0.58, 0.88 + dz), 0.14, 0.52, m_acc, segs=4, rot=(55, 0, 0)))
        if react:
            _add_react_sparks(parts, "#c81e1e", 1.56 + dz)

    elif cid == "marisol":
        dz = _add_humanoid_base(parts, m_pri, m_acc, m_skin, mat("#164e6b"), react=react)
        # Chunky round brass/glass diving helmet + oxygen tank
        parts.append(add_sphere("helmet_shell", (0, 0, 1.28 + dz), 0.29, m_pri, segs=12, rings=8))
        parts.append(add_cyl("helmet_glass", (0, -0.23, 1.28 + dz), 0.19, 0.10, mat("#bff7ff"), segs=12, rot=(90, 0, 0)))
        _add_eyes(parts, 1.28 + dz, -0.29, gap=0.07, col="#0b2a3d", radius=0.036)
        parts.append(add_cyl("o2_tank", (0, 0.24, 0.84 + dz), 0.14, 0.48, m_acc, segs=8))
        if react:
            _add_react_sparks(parts, "#7cf7d4", 1.64 + dz)

    elif cid == "pip":
        dz = 0.20 if react else 0.0
        # Cute glowing teal octobot dome + 6 curled mechanical tentacles
        parts.append(add_sphere("octo_dome", (0, 0, 0.96 + dz), 0.38, m_pri, segs=12, rings=8))
        parts.append(add_cyl("octo_rim", (0, 0, 0.72 + dz), 0.39, 0.10, mat("#ff6fa8"), segs=12))
        parts.append(add_box("octo_visor", (0, -0.34, 0.96 + dz), (0.36, 0.08, 0.16), m_acc))
        _add_eyes(parts, 0.96 + dz, -0.39, gap=0.09, col="#ffe66d", radius=0.044)
        for i in range(6):
            ang = math.radians(i * 60 + 30)
            tx, ty = math.cos(ang) * 0.32, math.sin(ang) * 0.32
            lift = 28 if react else 8
            parts.append(add_cyl(f"tent_{i}", (tx * 1.15, ty * 1.15, 0.44 + dz), 0.08, 0.52, m_pri, segs=6, rot=(math.sin(ang) * lift, -math.cos(ang) * lift, 0)))
            parts.append(add_sphere(f"tent_tip_{i}", (tx * 1.35, ty * 1.35, 0.20 + dz + (0.14 if react else 0)), 0.08, mat("#ffe66d"), segs=6, rings=4))
        if react:
            _add_react_sparks(parts, "#ffe66d", 1.48 + dz)

    elif cid == "undertow":
        dz = 0.16 if react else 0.0
        # Coiled violet bioluminescent sea serpent with pink fins
        segs_pts = [
            (0.32, 0.18, 0.18 + dz), (0.0, 0.28, 0.32 + dz), (-0.30, 0.12, 0.52 + dz),
            (-0.18, -0.10, 0.78 + dz), (0.16, -0.06, 1.02 + dz), (0.0, -0.14, 1.28 + dz),
        ]
        for i in range(len(segs_pts) - 1):
            parts.append(add_tube_segment(f"serp_{i}", segs_pts[i], segs_pts[i + 1], 0.15 - i * 0.01, m_pri, segs=8))
            parts.append(add_cone(f"fin_{i}", (segs_pts[i][0], segs_pts[i][1] + 0.14, segs_pts[i][2] + 0.08), 0.09, 0.24, m_acc, segs=4, rot=(45, 0, 0)))
        parts.append(add_sphere("serp_head", (0, -0.22, 1.38 + dz), 0.24, m_pri, segs=10, rings=6, scale=(1.1, 1.25, 0.88)))
        _add_eyes(parts, 1.43 + dz, -0.45, gap=0.10, col="#ffe66d", radius=0.048)
        parts.append(add_cone("crest_f", (0, -0.10, 1.62 + dz), 0.12, 0.30, m_acc, segs=5))
        if react:
            _add_react_sparks(parts, "#ff6fa8", 1.74 + dz)

    elif cid == "bramble":
        dz = _add_humanoid_base(parts, mat("#b9c2d4"), m_pri, mat("#cbd5e1"), mat("#475569"), react=react)
        # Knight visor slit + golden helmet plume + blue cape + kite shield
        parts.append(add_box("k_visor", (0, -0.19, 1.27 + dz), (0.30, 0.05, 0.08), mat("#1e293b")))
        parts.append(add_box("k_plume", (0, 0.0, 1.54 + dz), (0.12, 0.34, 0.22), m_pri))
        parts.append(add_box("k_cape", (0, 0.20, 0.72 + dz), (0.48, 0.08, 0.68), m_acc, rot=(14 if react else 6, 0, 0)))
        sh_z = 1.04 + dz if react else 0.72
        parts.append(add_box("k_shield", (-0.42, -0.22, sh_z), (0.10, 0.36, 0.44), m_pri, rot=(0, 0, 22)))
        if react:
            _add_react_sparks(parts, "#f2c14e", 1.72 + dz)

    elif cid == "wren":
        dz = _add_humanoid_base(parts, m_pri, m_acc, m_skin, mat("#1e3a8a"), react=react)
        _add_eyes(parts, 1.26 + dz, -0.195, gap=0.08, col="#141414", radius=0.032)
        # Pointed wizard/archivist hat + white beard + giant golden quill
        parts.append(add_cyl("w_brim", (0, 0, 1.46 + dz), 0.36, 0.06, m_pri, segs=10))
        parts.append(add_cone("w_hat", (0, 0.02, 1.76 + dz), 0.24, 0.56, m_pri, segs=8, rot=(-10, 0, 0)))
        parts.append(add_cone("w_beard", (0, -0.18, 1.05 + dz), 0.13, 0.24, m_white, segs=6, rot=(180, 0, 0)))
        parts.append(add_box("w_quill", (0.48, -0.12, 1.18 + dz if react else 0.88), (0.14, 0.06, 0.68), m_acc, rot=(0, 20, 0)))
        if react:
            _add_react_sparks(parts, "#f2c14e", 1.98 + dz)

    elif cid == "moss":
        dz = 0.18 if react else 0.0
        # Chunky emerald voxel dragon with red horns & wings!
        parts.append(add_box("d_body", (0, 0.08, 0.66 + dz), (0.56, 0.72, 0.52), m_pri))
        parts.append(add_box("d_belly", (0, -0.22, 0.64 + dz), (0.36, 0.18, 0.38), mat("#a3e635")))
        parts.append(add_box("d_head", (0, -0.32, 1.14 + dz), (0.44, 0.44, 0.40), m_pri))
        parts.append(add_box("d_snout", (0, -0.56, 1.08 + dz), (0.30, 0.24, 0.24), mat("#4ea332")))
        _add_eyes(parts, 1.20 + dz, -0.54, gap=0.11, col="#ffffff", radius=0.05)
        parts.append(add_cone("d_horn_l", (-0.15, -0.26, 1.48 + dz), 0.08, 0.28, m_acc, segs=5, rot=(0, -18, 0)))
        parts.append(add_cone("d_horn_r", (0.15, -0.26, 1.48 + dz), 0.08, 0.28, m_acc, segs=5, rot=(0, 18, 0)))
        wing_rot = 48 if react else 22
        parts.append(add_box("d_wing_l", (-0.52, 0.18, 1.02 + dz), (0.56, 0.08, 0.38), mat("#3b8f2a"), rot=(0, -wing_rot, 15)))
        parts.append(add_box("d_wing_r", (0.52, 0.18, 1.02 + dz), (0.56, 0.08, 0.38), mat("#3b8f2a"), rot=(0, wing_rot, -15)))
        for lx, ly in ((-0.20, -0.14), (0.20, -0.14), (-0.20, 0.28), (0.20, 0.28)):
            parts.append(add_box(f"d_leg_{lx}_{ly}", (lx, ly, 0.22 + dz), (0.16, 0.16, 0.38), mat("#3b8f2a")))
        parts.append(add_cone("d_tail", (0, 0.64, 0.56 + dz), 0.16, 0.56, m_pri, segs=5, rot=(80, 0, 0)))
        if react:
            _add_react_sparks(parts, "#e83b3b", 1.62 + dz)

    elif cid == "cass":
        dz = _add_humanoid_base(parts, m_pri, m_acc, m_skin, mat("#5c3317"), react=react)
        _add_eyes(parts, 1.25 + dz, -0.195, gap=0.08, col="#141414", radius=0.035)
        # Wide-brim cowboy hat + sheriff star badge + bandana
        parts.append(add_cyl("hat_brim", (0, 0, 1.46 + dz), 0.44, 0.07, mat("#6b3b1f"), segs=12))
        parts.append(add_box("hat_crown", (0, 0, 1.62 + dz), (0.34, 0.36, 0.26), mat("#6b3b1f")))
        parts.append(add_box("hat_band", (0, 0, 1.52 + dz), (0.36, 0.38, 0.06), m_acc))
        parts.append(add_diamond("star_badge", (-0.12, -0.16, 0.88 + dz), 0.07, m_acc))
        if react:
            _add_react_sparks(parts, "#ffd34d", 1.82 + dz)

    elif cid == "tumble":
        dz = 0.20 if react else 0.0
        # Sturdy desert mule with tall floppy ears & purple saddlebag
        parts.append(add_box("m_body", (0, 0.08, 0.62 + dz), (0.48, 0.74, 0.44), m_pri))
        parts.append(add_box("m_saddle", (0, 0.10, 0.76 + dz), (0.54, 0.34, 0.26), m_acc))
        parts.append(add_box("m_head", (0, -0.34, 0.98 + dz), (0.34, 0.44, 0.34), m_pri))
        parts.append(add_box("m_muzzle", (0, -0.56, 0.92 + dz), (0.28, 0.16, 0.22), m_skin))
        _add_eyes(parts, 1.04 + dz, -0.54, gap=0.09, col="#141414", radius=0.038)
        # Tall iconic mule ears!
        ear_tilt = 32 if react else 14
        parts.append(add_box("m_ear_l", (-0.14, -0.26, 1.32 + dz), (0.10, 0.08, 0.38), m_pri, rot=(0, -ear_tilt, 0)))
        parts.append(add_box("m_ear_r", (0.14, -0.26, 1.32 + dz), (0.10, 0.08, 0.38), m_pri, rot=(0, ear_tilt, 0)))
        for lx, ly in ((-0.16, -0.18), (0.16, -0.18), (-0.16, 0.32), (0.16, 0.32)):
            parts.append(add_box(f"m_leg_{lx}_{ly}", (lx, ly, 0.24 + dz), (0.12, 0.13, 0.44), mat("#7a5534"), rot=(22 if react else 0, 0, 0)))
        if react:
            _add_react_sparks(parts, "#ffd34d", 1.56 + dz)

    elif cid == "rattler":
        dz = 0.16 if react else 0.0
        # Coiled desert rattlesnake with golden rattle tail & bandit bandana
        pts = [
            (0.36, 0.16, 0.14 + dz), (0.0, 0.30, 0.24 + dz), (-0.34, 0.14, 0.40 + dz),
            (-0.20, -0.12, 0.64 + dz), (0.18, -0.06, 0.90 + dz), (0.0, -0.14, 1.18 + dz),
        ]
        for i in range(len(pts) - 1):
            parts.append(add_tube_segment(f"rat_{i}", pts[i], pts[i + 1], 0.14, m_pri if i % 2 == 0 else mat("#5c2e14"), segs=8))
        # Golden rattle segments sticking up on right!
        for r_i in range(3):
            parts.append(add_sphere(f"rattle_{r_i}", (0.44, 0.14, 0.32 + r_i * 0.14 + dz), 0.09 - r_i * 0.015, m_acc, segs=8, rings=4))
        parts.append(add_sphere("rat_head", (0, -0.22, 1.30 + dz), 0.22, m_pri, segs=10, rings=6, scale=(1.15, 1.3, 0.85)))
        parts.append(add_box("rat_bandana", (0, -0.16, 1.08 + dz), (0.34, 0.30, 0.10), mat("#c81e1e")))
        _add_eyes(parts, 1.35 + dz, -0.45, gap=0.10, col="#ffe14d", radius=0.045)
        if react:
            _add_react_sparks(parts, "#ffcf6b", 1.62 + dz)

    elif cid == "nia":
        dz = _add_humanoid_base(parts, m_white, m_acc, m_white, m_pri, react=react)
        # Glossy cobalt astronaut helmet + jetpack
        parts.append(add_sphere("astro_helm", (0, 0, 1.28 + dz), 0.28, m_white, segs=12, rings=8))
        parts.append(add_box("astro_vis", (0, -0.22, 1.29 + dz), (0.32, 0.12, 0.20), m_pri))
        parts.append(add_box("astro_pack", (0, 0.24, 0.86 + dz), (0.36, 0.18, 0.44), m_pri))
        parts.append(add_cyl("jet_l", (-0.10, 0.26, 0.58 + dz), 0.06, 0.16, m_acc, segs=8))
        parts.append(add_cyl("jet_r", (0.10, 0.26, 0.58 + dz), 0.06, 0.16, m_acc, segs=8))
        if react:
            _add_react_sparks(parts, "#00d1b2", 1.64 + dz)

    elif cid == "lumen":
        dz = 0.22 if react else 0.0
        # Glowing teal floating orb bot with tilted cobalt orbital ring & bright core eye
        parts.append(add_sphere("lum_orb", (0, 0, 0.92 + dz), 0.38, m_pri, segs=12, rings=8))
        parts.append(add_torus("lum_ring", (0, 0, 0.92 + dz), 0.58, 0.065, m_acc, major_segs=18, minor_segs=6, rot=(68 if react else 76, 20, 0)))
        parts.append(add_sphere("lum_eye", (0, -0.36, 0.94 + dz), 0.13, m_white, segs=10, rings=6))
        parts.append(add_sphere("lum_pupil", (0, -0.46, 0.94 + dz), 0.06, m_acc, segs=8, rings=4))
        parts.append(add_diamond("lum_sat", (0.52, -0.10, 1.18 + dz), 0.09, mat("#f59e0b")))
        if react:
            _add_react_sparks(parts, "#f59e0b", 1.48 + dz)

    elif cid == "drift":
        dz = 0.18 if react else 0.0
        # Faceted asteroid golem with glowing red eyes & orbiting rock shards
        parts.append(add_sphere("dr_core", (0, 0, 0.88 + dz), 0.48, m_pri, segs=7, rings=5, scale=(1.08, 0.92, 1.12)))
        parts.append(add_box("dr_sh_l", (-0.52, 0, 1.02 + dz), (0.28, 0.28, 0.30), m_skin, rot=(18, 22, 10)))
        parts.append(add_box("dr_sh_r", (0.52, 0, 1.02 + dz), (0.28, 0.28, 0.30), m_skin, rot=(-15, -20, 12)))
        parts.append(add_box("dr_leg_l", (-0.22, 0, 0.26 + dz), (0.20, 0.22, 0.40), m_skin, rot=(18 if react else 0, 0, 0)))
        parts.append(add_box("dr_leg_r", (0.22, 0, 0.26 + dz), (0.20, 0.22, 0.40), m_skin, rot=(-18 if react else 0, 0, 0)))
        _add_eyes(parts, 0.98 + dz, -0.42, gap=0.14, col="#ff5050", radius=0.06)
        if react:
            _add_react_sparks(parts, "#ff5050", 1.52 + dz)

    elif cid == "lemmy":
        dz = 0.22 if react else 0.0
        # Glossy bright lime citrus hero with citrus-wedge hat, leaf & lawyer tie!
        parts.append(add_sphere("lem_body", (0, 0, 0.78 + dz), 0.44, m_pri, segs=12, rings=8, scale=(1.0, 0.95, 1.12)))
        _add_eyes(parts, 0.88 + dz, -0.41, gap=0.12, col="#141414", radius=0.048, white_ring=True)
        # Citrus wedge hat + green leaf
        parts.append(add_cyl("lem_hat", (0, 0, 1.30 + dz), 0.32, 0.14, mat("#ffe14d"), segs=10, rot=(0, 12, 0)))
        parts.append(add_box("lem_leaf", (0.22, 0, 1.40 + dz), (0.30, 0.12, 0.08), m_acc, rot=(0, -25, 18)))
        # Cute limbs + red lawyer tie
        parts.append(add_box("lem_tie", (0, -0.42, 0.56 + dz), (0.10, 0.05, 0.28), mat("#e83b3b")))
        arm_z = 0.98 + dz if react else 0.68
        parts.append(add_box("lem_al", (-0.50, -0.04, arm_z), (0.14, 0.14, 0.34), m_acc, rot=(0, -35 if react else 15, 0)))
        parts.append(add_box("lem_ar", (0.50, -0.04, arm_z), (0.14, 0.14, 0.34), m_acc, rot=(0, 35 if react else -15, 0)))
        parts.append(add_box("lem_ll", (-0.16, 0, 0.20 + dz), (0.14, 0.16, 0.34), mat("#2d5a27"), rot=(24 if react else 0, 0, 0)))
        parts.append(add_box("lem_lr", (0.16, 0, 0.20 + dz), (0.14, 0.16, 0.34), mat("#2d5a27"), rot=(-24 if react else 0, 0, 0)))
        if react:
            _add_react_sparks(parts, "#ffe14d", 1.56 + dz)

    elif cid == "plumm":
        dz = 0.18 if react else 0.0
        # Glossy purple Judge Plumm with powdered white courtroom wig, black robe & golden gavel!
        parts.append(add_cyl("pl_robe", (0, 0, 0.42 + dz), 0.42, 0.72, mat("#1e1b2e"), segs=10, top_radius=0.30))
        parts.append(add_sphere("pl_head", (0, 0, 1.02 + dz), 0.36, m_pri, segs=12, rings=8))
        _add_eyes(parts, 1.04 + dz, -0.34, gap=0.11, col="#141414", radius=0.045, white_ring=True)
        # Powdered white judge wig (top + curled side rolls)
        parts.append(add_box("wig_top", (0, 0.04, 1.38 + dz), (0.56, 0.44, 0.18), m_white))
        parts.append(add_cyl("wig_l", (-0.34, 0.04, 1.08 + dz), 0.12, 0.48, m_white, segs=8))
        parts.append(add_cyl("wig_r", (0.34, 0.04, 1.08 + dz), 0.12, 0.48, m_white, segs=8))
        # Golden gavel raised high in react!
        gz = 1.24 + dz if react else 0.76
        parts.append(add_cyl("gav_h", (0.48, -0.14, gz), 0.04, 0.48, m_acc, segs=6, rot=(0, 28 if react else 12, 0)))
        parts.append(add_cyl("gav_top", (0.56, -0.14, gz + 0.22), 0.11, 0.28, mat("#9e5a28"), segs=8, rot=(0, 90, 0)))
        if react:
            _add_react_sparks(parts, "#ffcf4a", 1.62 + dz)

    elif cid == "durian":
        dz = 0.20 if react else 0.0
        # Spiky golden-olive Count Durian with purple royal cape & spiky crown!
        parts.append(add_sphere("dur_body", (0, 0, 0.82 + dz), 0.46, m_pri, segs=10, rings=7))
        # Prominent 3D durian spikes around body
        for i in range(8):
            a = math.radians(i * 45)
            sx, sy = math.cos(a) * 0.48, math.sin(a) * 0.48
            parts.append(add_cone(f"dspk_{i}", (sx, sy, 0.84 + dz), 0.10, 0.26, mat("#a89638"), segs=4, rot=(math.sin(a) * 85, -math.cos(a) * 85, 0)))
        _add_eyes(parts, 0.90 + dz, -0.45, gap=0.12, col="#141414", radius=0.048, white_ring=True)
        # Purple royal cape & golden spiky crown
        parts.append(add_box("dur_cape", (0, 0.38, 0.62 + dz), (0.72, 0.10, 0.78), m_acc, rot=(18 if react else 8, 0, 0)))
        parts.append(add_cyl("dur_crown", (0, 0, 1.34 + dz), 0.26, 0.12, mat("#ffcf4a"), segs=8))
        for cx in (-0.16, 0.0, 0.16):
            parts.append(add_cone(f"dc_sp_{cx}", (cx, -0.05, 1.48 + dz), 0.07, 0.22, mat("#ffcf4a"), segs=4))
        parts.append(add_box("dur_ll", (-0.18, 0, 0.22 + dz), (0.16, 0.18, 0.36), m_acc, rot=(24 if react else 0, 0, 0)))
        parts.append(add_box("dur_lr", (0.18, 0, 0.22 + dz), (0.16, 0.18, 0.36), m_acc, rot=(-24 if react else 0, 0, 0)))
        if react:
            _add_react_sparks(parts, "#ffcf4a", 1.66 + dz)

    return parts


# ---------------------------------------------------------------------------
# 3. TWELVE 3D CHAPTER CALCULUS PROPS (220x220 RGBA PNG)
# ---------------------------------------------------------------------------

PROP_KINDS = [
    "gears", "twin", "ladder", "tank", "signs", "climb",
    "freeze", "squeeze", "rects", "slopes", "beam", "drop",
]


def build_prop(kind):
    parts = []
    if kind == "gears":
        # Nested chain rings: large cyan toothed ring + meshing magenta inner pinion + golden lock
        parts.append(add_gear("outer_gear", (0, 0, 0.90), 0.78, 0.54, 9, 0.22, mat("#39f3ff"), rot=(90, 0, 0), tooth_depth=0.13))
        parts.append(add_gear("inner_gear", (0.24, -0.04, 0.90), 0.34, 0.0, 6, 0.26, mat("#ff3df0"), rot=(90, 0, 18), tooth_depth=0.10))
        parts.append(add_box("lock_body", (0.24, -0.22, 0.86), (0.26, 0.12, 0.22), mat("#ffe14d")))
        parts.append(add_torus("lock_shackle", (0.24, -0.22, 1.00), 0.09, 0.03, mat("#ffffff"), major_segs=8, minor_segs=4, rot=(90, 0, 0)))

    elif kind == "twin":
        # Two meshing gears u (cyan) and v (coral/magenta) on a base stand
        parts.append(add_gear("gear_u", (-0.42, 0, 0.94), 0.48, 0.14, 10, 0.24, mat("#39f3ff"), rot=(90, 0, 0), tooth_depth=0.11))
        parts.append(add_gear("gear_v", (0.48, 0, 0.94), 0.38, 0.12, 8, 0.24, mat("#ff5e99"), rot=(90, 0, 22), tooth_depth=0.11))
        parts.append(add_cyl("hub_u", (-0.42, 0, 0.94), 0.14, 0.32, mat("#ffe14d"), segs=8, rot=(90, 0, 0)))
        parts.append(add_cyl("hub_v", (0.48, 0, 0.94), 0.12, 0.32, mat("#ffe14d"), segs=8, rot=(90, 0, 0)))
        parts.append(add_box("base_bar", (0.04, 0.05, 0.30), (1.35, 0.36, 0.14), mat("#334155")))

    elif kind == "ladder":
        # Architectural L-shaped wall & floor + golden leaning 3D ladder + rate arrows
        parts.append(add_box("wall", (-0.68, 0, 0.95), (0.16, 0.56, 1.50), mat("#334155")))
        parts.append(add_box("floor", (0.08, 0, 0.18), (1.68, 0.56, 0.16), mat("#475569")))
        # Leaning ladder rails & rungs
        for ry in (-0.16, 0.16):
            parts.append(add_tube_segment(f"l_rail_{ry}", (-0.54, ry, 1.56), (0.58, ry, 0.26), 0.045, mat("#fbbf24"), segs=6))
        for i in range(1, 6):
            t = i / 6.0
            rx = -0.54 + (0.58 - (-0.54)) * t
            rz = 1.56 + (0.26 - 1.56) * t
            parts.append(add_tube_segment(f"l_rung_{i}", (rx, -0.16, rz), (rx, 0.16, rz), 0.035, mat("#fde68a"), segs=6))
        # Downward dy/dt arrow (coral) & rightward dx/dt arrow (cyan)
        parts.append(add_cyl("arr_y", (-0.44, -0.26, 1.15), 0.04, 0.44, mat("#ff5e7e"), segs=6))
        parts.append(add_cone("arr_yh", (-0.44, -0.26, 0.88), 0.11, 0.20, mat("#ff5e7e"), segs=6, rot=(180, 0, 0)))
        parts.append(add_cyl("arr_x", (0.52, -0.26, 0.42), 0.04, 0.42, mat("#39f3ff"), segs=6, rot=(0, 90, 0)))
        parts.append(add_cone("arr_xh", (0.78, -0.26, 0.42), 0.11, 0.20, mat("#39f3ff"), segs=6, rot=(0, 90, 0)))

    elif kind == "tank":
        # Inverted conical tank with glowing cyan water + metallic rim struts
        parts.append(add_cone("water_cone", (0, 0, 0.72), 0.52, 0.96, mat("#39f3ff"), segs=12, rot=(180, 0, 0)))
        parts.append(add_cyl("water_top", (0, 0, 1.20), 0.52, 0.06, mat("#7cf7d4"), segs=12))
        parts.append(add_torus("tank_rim", (0, 0, 1.56), 0.70, 0.055, mat("#cbd5e1"), major_segs=16, minor_segs=6))
        for i in range(4):
            a = math.radians(i * 90 + 45)
            parts.append(add_tube_segment(f"strut_{i}", (0, 0, 0.22), (math.cos(a) * 0.70, math.sin(a) * 0.70, 1.56), 0.038, mat("#94a3b8"), segs=6))
        # Pouring water stream
        parts.append(add_cyl("pour_pipe", (0.28, 0, 1.76), 0.07, 0.44, mat("#fbbf24"), segs=8, rot=(0, 90, 0)))
        parts.append(add_cyl("pour_stream", (0.04, 0, 1.48), 0.06, 0.54, mat("#39f3ff"), segs=8))

    elif kind == "signs":
        # 3D horizontal number line + three vibrant + / - / + sign blocks!
        parts.append(add_box("num_line", (0, 0, 0.88), (1.75, 0.10, 0.09), mat("#cbd5e1")))
        parts.append(add_cyl("zero_dot", (0, -0.06, 0.88), 0.11, 0.12, mat("#f8fafc"), segs=10, rot=(90, 0, 0)))
        # Left '+' block (emerald, high)
        parts.append(add_box("blk_p1", (-0.58, 0, 1.32), (0.42, 0.30, 0.42), mat("#22c55e")))
        parts.append(add_box("p1_h", (-0.58, -0.17, 1.32), (0.24, 0.06, 0.07), mat("#ffffff")))
        parts.append(add_box("p1_v", (-0.58, -0.17, 1.32), (0.07, 0.06, 0.24), mat("#ffffff")))
        # Middle '-' block (coral-red, low)
        parts.append(add_box("blk_m", (0.0, 0, 0.44), (0.42, 0.30, 0.42), mat("#ef4444")))
        parts.append(add_box("m_h", (0.0, -0.17, 0.44), (0.26, 0.06, 0.08), mat("#ffffff")))
        # Right '+' block (cyan, high)
        parts.append(add_box("blk_p2", (0.58, 0, 1.32), (0.42, 0.30, 0.42), mat("#39f3ff")))
        parts.append(add_box("p2_h", (0.58, -0.17, 1.32), (0.24, 0.06, 0.07), mat("#0f172a")))
        parts.append(add_box("p2_v", (0.58, -0.17, 1.32), (0.07, 0.06, 0.24), mat("#0f172a")))

    elif kind == "climb":
        # 3D parabolic mountain peak with golden summit flag & horizontal f'=0 tangent bar
        parts.append(add_cone("peak_base", (0, 0, 0.68), 0.84, 1.15, mat("#10b981"), segs=6))
        parts.append(add_cone("peak_snow", (0, 0, 1.12), 0.36, 0.48, mat("#f8fafc"), segs=6))
        # Horizontal golden tangent bar at apex (f' = 0)
        parts.append(add_box("tan_bar", (0, -0.06, 1.38), (1.10, 0.09, 0.09), mat("#fbbf24")))
        # Golden flag
        parts.append(add_cyl("flag_pole", (0, 0, 1.62), 0.035, 0.56, mat("#e2e8f0"), segs=6))
        parts.append(add_box("flag_cloth", (0.20, 0, 1.78), (0.38, 0.06, 0.24), mat("#ff3df0")))

    elif kind == "freeze":
        # 3D glowing cyan ice crystal prism + shattering ice shards + golden core
        parts.append(add_cyl("ice_prism", (0, 0, 0.90), 0.46, 1.12, mat("#7dd3fc"), segs=6))
        parts.append(add_cone("ice_top", (0, 0, 1.62), 0.46, 0.34, mat("#bae6fd"), segs=6))
        parts.append(add_cone("ice_bot", (0, 0, 0.18), 0.46, 0.34, mat("#38bdf8"), segs=6, rot=(180, 0, 0)))
        parts.append(add_box("core_bar", (0, -0.44, 0.90), (0.56, 0.10, 0.10), mat("#ffe14d")))
        for i in range(6):
            a = math.radians(i * 60 + 15)
            parts.append(add_diamond(f"shard_{i}", (math.cos(a) * 0.72, math.sin(a) * 0.22, 0.90 + math.sin(a) * 0.52), 0.14, mat("#e0f2fe")))

    elif kind == "squeeze":
        # 3D closing hydraulic jaws/walls squeezing around glowing golden limit orb L
        parts.append(add_box("sq_base", (0, 0, 0.22), (1.70, 0.48, 0.14), mat("#334155")))
        parts.append(add_box("jaw_l", (-0.54, 0, 0.92), (0.34, 0.46, 1.16), mat("#39f3ff")))
        parts.append(add_box("jaw_r", (0.54, 0, 0.92), (0.34, 0.46, 1.16), mat("#39f3ff")))
        # Warning chevron stripes on jaws
        parts.append(add_box("chev_l", (-0.36, 0, 0.92), (0.06, 0.48, 0.96), mat("#fbbf24")))
        parts.append(add_box("chev_r", (0.36, 0, 0.92), (0.06, 0.48, 0.96), mat("#fbbf24")))
        # Glowing limit target orb in center
        parts.append(add_sphere("limit_orb", (0, 0, 0.92), 0.24, mat("#ff3df0"), segs=12, rings=8))
        parts.append(add_torus("limit_ring", (0, 0, 0.92), 0.32, 0.04, mat("#ffe14d"), major_segs=14, minor_segs=5, rot=(90, 0, 0)))

    elif kind == "rects":
        # 3D stepped Riemann bar tower under a smooth glowing curve arch
        parts.append(add_box("r_base", (0, 0, 0.18), (1.68, 0.48, 0.14), mat("#1e293b")))
        heights = [0.45, 0.78, 1.08, 1.24, 1.02, 0.68]
        cols = ["#39f3ff", "#fbbf24", "#ff3df0", "#39f3ff", "#fbbf24", "#ff3df0"]
        for i, (h, c) in enumerate(zip(heights, cols)):
            bx = -0.625 + i * 0.25
            parts.append(add_box(f"rbar_{i}", (bx, 0, 0.25 + h * 0.5), (0.22, 0.34, h), mat(c)))
        # Smooth arch curve riding over top of bars
        arch_pts = [(-0.75 + i * 0.25, -0.18, 0.48 + 0.98 * math.sin(math.pi * i / 6.0)) for i in range(7)]
        for i in range(len(arch_pts) - 1):
            parts.append(add_tube_segment(f"arch_{i}", arch_pts[i], arch_pts[i + 1], 0.045, mat("#ffffff"), segs=6))

    elif kind == "slopes":
        # 3D curved wave ribbon with aligned cyan tangent slope ticks + golden +C prism
        pts = [(-0.72 + i * 0.24, 0, 0.84 + 0.36 * math.sin(i * 0.95 - 1.2)) for i in range(7)]
        for i in range(len(pts) - 1):
            parts.append(add_tube_segment(f"wave_{i}", pts[i], pts[i + 1], 0.075, mat("#fbbf24"), segs=8))
        # Aligned tangent tick bars
        for i in range(len(pts) - 1):
            p0, p1 = Vector(pts[i]), Vector(pts[i + 1])
            mid = (p0 + p1) * 0.5
            d = (p1 - p0).normalized() * 0.14
            parts.append(add_tube_segment(f"tick_u_{i}", tuple(mid + Vector((0, 0, 0.30)) - d), tuple(mid + Vector((0, 0, 0.30)) + d), 0.04, mat("#39f3ff"), segs=6))
            parts.append(add_tube_segment(f"tick_d_{i}", tuple(mid + Vector((0, 0, -0.30)) - d), tuple(mid + Vector((0, 0, -0.30)) + d), 0.04, mat("#ff3df0"), segs=6))
        # Golden '+' symbol floating upper right
        parts.append(add_box("plus_h", (0.58, -0.12, 1.48), (0.28, 0.08, 0.08), mat("#fbbf24")))
        parts.append(add_box("plus_v", (0.58, -0.12, 1.48), (0.08, 0.08, 0.28), mat("#fbbf24")))

    elif kind == "beam":
        # 3D sci-fi circle ring with golden tangent contact node & magenta laser beam bar
        parts.append(add_torus("curve_ring", (-0.12, 0, 0.84), 0.56, 0.075, mat("#2b6fff"), major_segs=20, minor_segs=6, rot=(90, 0, 0)))
        cx, cz = -0.12 + 0.56 * math.cos(math.radians(45)), 0.84 + 0.56 * math.sin(math.radians(45))
        parts.append(add_sphere("tan_node", (cx, 0, cz), 0.14, mat("#fbbf24"), segs=10, rings=6))
        # Tangent laser beam shooting across at -45 deg
        parts.append(add_cyl("laser_beam", (cx, -0.02, cz), 0.055, 1.72, mat("#ff3df0"), segs=8, rot=(0, 135, 0)))
        parts.append(add_diamond("beam_sp1", (cx - 0.52, -0.05, cz + 0.52), 0.10, mat("#39f3ff")))
        parts.append(add_diamond("beam_sp2", (cx + 0.52, -0.05, cz - 0.52), 0.10, mat("#39f3ff")))

    elif kind == "drop":
        # 3D falling golden beacon sphere along parabolic dotted arc + red velocity arrow + landing pad
        parts.append(add_cyl("land_pad", (0.45, 0, 0.22), 0.42, 0.10, mat("#334155"), segs=12))
        parts.append(add_torus("pad_ring", (0.45, 0, 0.28), 0.34, 0.04, mat("#39f3ff"), major_segs=14, minor_segs=5))
        for i in range(6):
            t = i / 5.0
            px = -0.64 + 1.08 * t
            pz = 1.45 + 0.22 * t - 1.30 * t * t
            parts.append(add_sphere(f"arc_dot_{i}", (px, 0, pz), 0.065, mat("#7cf7d4"), segs=8, rings=5))
        # Main falling golden beacon at t=0.65
        bx, bz = 0.08, 1.06
        parts.append(add_sphere("beacon", (bx, 0, bz), 0.24, mat("#fbbf24"), segs=12, rings=8))
        # Bold coral-red velocity vector arrow pointing down-right
        parts.append(add_tube_segment("vel_shaft", (bx, -0.14, bz), (bx + 0.34, -0.14, bz - 0.48), 0.055, mat("#ef4444"), segs=6))
        parts.append(add_cone("vel_head", (bx + 0.40, -0.14, bz - 0.56), 0.13, 0.24, mat("#ef4444"), segs=6, rot=(0, 145, 0)))

    return parts


# ---------------------------------------------------------------------------
# 4. LOW-POLY .GLB EXPORT & VERIFICATION (7 Hero/Prop GLBs, < 100 KB, < 600 tris)
# ---------------------------------------------------------------------------

def export_and_verify_glb(objs, name, out_path):
    joined = join_objects(objs, name)
    bpy.ops.object.select_all(action="DESELECT")
    joined.select_set(True)
    bpy.context.view_layer.objects.active = joined

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_animations=False,
        export_morph=False,
        export_lights=False,
        export_cameras=False,
    )

    size_bytes = os.path.getsize(out_path)
    with open(out_path, "rb") as f:
        header = f.read(12)
        magic, version, total_len = struct.unpack("<4sII", header)
        chunk_len, chunk_type = struct.unpack("<I4s", f.read(8))
        json_bytes = f.read(chunk_len)

    if magic != b"glTF" or version != 2 or chunk_type != b"JSON":
        raise RuntimeError(f"Invalid glTF 2.0 header in {out_path}")

    gltf = json.loads(json_bytes.decode("utf-8"))
    accessors = gltf.get("accessors", [])
    tris = 0
    for mesh in gltf.get("meshes", []):
        for prim in mesh.get("primitives", []):
            if "indices" in prim:
                tris += accessors[prim["indices"]]["count"] // 3
            else:
                tris += accessors[prim["attributes"]["POSITION"]]["count"] // 3

    if size_bytes >= MAX_GLB_BYTES:
        raise RuntimeError(f"{out_path} exceeds {MAX_GLB_BYTES} bytes: {size_bytes}")
    if tris >= MAX_GLB_TRIS:
        raise RuntimeError(f"{out_path} exceeds {MAX_GLB_TRIS} tris: {tris}")

    return {
        "file": os.path.basename(out_path),
        "bytes": size_bytes,
        "kb": round(size_bytes / 1024.0, 1),
        "tris": tris,
        "gltf_magic_ok": True,
    }


# ---------------------------------------------------------------------------
# 5. CONTACT SHEET COMPOSITOR (Zero External Deps — Blender Image Buffer)
# ---------------------------------------------------------------------------

FONT_5X7 = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
    "D": ["11100", "10010", "10001", "10001", "10001", "10010", "11100"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
    "J": ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "01010", "01010", "00100"],
    "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
    "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
    "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
    ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
    "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
    "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
    ":": ["00000", "00100", "00100", "00000", "00100", "00100", "00000"],
    "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
    " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
}


def compose_contact_sheet(assets_dir, out_path):
    """Compose a unified visual inspection sheet: 7 Worlds + 21 Cast (incl. React sample) + 12 Props."""
    sheet_w = 1360
    sheet_h = 1580
    bg = (0.06, 0.08, 0.13, 1.0)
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

    def draw_text(x0, y_top, text, scale=2, color=(0.98, 0.99, 1.0, 1.0)):
        cx = x0
        for ch in text.upper():
            glyph = FONT_5X7.get(ch, FONT_5X7[" "])
            for gy, row_str in enumerate(glyph):
                for gx, bit in enumerate(row_str):
                    if bit == "1":
                        py = y_top - (gy + 1) * scale
                        fill_rect(cx + gx * scale, py, scale, scale, color)
            cx += 6 * scale

    def blit_image(img_path, x0, y_bottom, dst_w, dst_h, card_bg=None):
        if card_bg is not None:
            fill_rect(x0, y_bottom, dst_w, dst_h, card_bg)
        img = bpy.data.images.load(img_path)
        src_w, src_h = img.size[0], img.size[1]
        px = list(img.pixels)
        bpy.data.images.remove(img)
        for ty in range(dst_h):
            sy = min(src_h - 1, int(ty * src_h / dst_h))
            dst_y = y_bottom + ty
            if dst_y < 0 or dst_y >= sheet_h:
                continue
            for tx in range(dst_w):
                sx = min(src_w - 1, int(tx * src_w / dst_w))
                s_idx = (sy * src_w + sx) * 4
                d_idx = (dst_y * sheet_w + (x0 + tx)) * 4
                sr, sg, sb, sa = px[s_idx], px[s_idx + 1], px[s_idx + 2], px[s_idx + 3]
                if sa >= 0.999:
                    buf[d_idx] = sr
                    buf[d_idx + 1] = sg
                    buf[d_idx + 2] = sb
                    buf[d_idx + 3] = 1.0
                elif sa > 0.001:
                    inv = 1.0 - sa
                    buf[d_idx] = sr * sa + buf[d_idx] * inv
                    buf[d_idx + 1] = sg * sa + buf[d_idx + 1] * inv
                    buf[d_idx + 2] = sb * sa + buf[d_idx + 2] * inv
                    buf[d_idx + 3] = 1.0

    # Title banner
    y_cursor = sheet_h - 16
    draw_text(20, y_cursor, "MATH 138 FEED 3D ASSETS - 7 WORLDS / 21 CAST / 12 PROPS", scale=2, color=(0.55, 0.96, 1.0, 1.0))
    y_cursor -= 30

    # Section 1: 7 World Dioramas (4 + 3)
    w_tile_w, w_tile_h, bar_h, pad = 316, 198, 24, 16
    for idx, w in enumerate(WORLD_SPECS):
        row = idx // 4
        col = idx % 4
        x0 = 20 + col * (w_tile_w + pad)
        y_bot = y_cursor - (row + 1) * (w_tile_h + bar_h + 10)
        p = os.path.join(assets_dir, f"world_{w['id']}.png")
        blit_image(p, x0, y_bot + bar_h, w_tile_w, w_tile_h)
        fill_rect(x0, y_bot, w_tile_w, bar_h, (0.12, 0.16, 0.24, 1.0))
        draw_text(x0 + 8, y_bot + bar_h - 6, f"WORLD: {w['id']} - {w['name']}", scale=1)

    y_cursor -= 2 * (w_tile_h + bar_h + 10) + 18
    draw_text(20, y_cursor, "21 CAST CHARACTERS (ALL IDLE + 7 HERO REACT POSES)", scale=2, color=(1.0, 0.85, 0.35, 1.0))
    y_cursor -= 26

    # Section 2: 28 tiles (21 idle + 7 hero react) in 4 rows of 7
    c_tiles = [(c["world"], c["role"], "idle", c["name"]) for c in CAST_SPECS]
    c_tiles += [(c["world"], c["role"], "react", f"{c['id']} REACT") for c in CAST_SPECS if c["role"] == "hero"]
    cw, ch, cbar = 178, 128, 20
    for idx, (wid, role, pose, lbl) in enumerate(c_tiles):
        row = idx // 7
        col = idx % 7
        x0 = 20 + col * (cw + 12)
        y_bot = y_cursor - (row + 1) * (ch + cbar + 8)
        p = os.path.join(assets_dir, f"char_{wid}_{role}_{pose}.png")
        card = (0.14, 0.18, 0.26, 1.0) if pose == "idle" else (0.24, 0.14, 0.28, 1.0)
        blit_image(p, x0 + (cw - ch) // 2, y_bot + cbar, ch, ch, card_bg=card)
        fill_rect(x0, y_bot, cw, cbar, (0.11, 0.14, 0.21, 1.0))
        draw_text(x0 + 6, y_bot + cbar - 5, lbl[:22], scale=1)

    y_cursor -= 4 * (ch + cbar + 8) + 18
    draw_text(20, y_cursor, "12 CHAPTER CALCULUS PROPS (220X220 RGBA)", scale=2, color=(0.55, 1.0, 0.72, 1.0))
    y_cursor -= 26

    # Section 3: 12 Props in 2 rows of 6
    pw, ph, pbar = 208, 146, 20
    for idx, kind in enumerate(PROP_KINDS):
        row = idx // 6
        col = idx % 6
        x0 = 20 + col * (pw + 14)
        y_bot = y_cursor - (row + 1) * (ph + pbar + 8)
        p = os.path.join(assets_dir, f"prop_{kind}.png")
        blit_image(p, x0 + (pw - ph) // 2, y_bot + pbar, ph, ph, card_bg=(0.13, 0.17, 0.25, 1.0))
        fill_rect(x0, y_bot, pw, pbar, (0.11, 0.14, 0.21, 1.0))
        draw_text(x0 + 8, y_bot + pbar - 5, f"PROP: {kind}", scale=1)

    sheet_img = bpy.data.images.new("FeedContactSheet", width=sheet_w, height=sheet_h, alpha=True)
    sheet_img.pixels.foreach_set(buf)
    sheet_img.filepath_raw = out_path
    sheet_img.file_format = "PNG"
    sheet_img.save()
    bpy.data.images.remove(sheet_img)


# ---------------------------------------------------------------------------
# Main Driver
# ---------------------------------------------------------------------------

def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser(description="Build MATH 138 3D Feed Assets.")
    parser.add_argument("--assets-dir", default=DEFAULT_ASSETS_DIR)
    parser.add_argument("--glb-dir", default=DEFAULT_GLB_DIR)
    parser.add_argument("--contact-sheet", default=DEFAULT_CONTACT_SHEET)
    parser.add_argument("--manifest", default=DEFAULT_MANIFEST)
    return parser.parse_args(argv)


def main():
    t0 = time.time()
    args = parse_args()
    os.makedirs(args.assets_dir, exist_ok=True)
    os.makedirs(args.glb_dir, exist_ok=True)
    os.makedirs(os.path.dirname(os.path.abspath(args.contact_sheet)), exist_ok=True)
    os.makedirs(os.path.dirname(os.path.abspath(args.manifest)), exist_ok=True)

    world_records = []
    char_records = []
    prop_records = []
    glb_records = []

    # 1. Build & render 7 World Dioramas
    for w in WORLD_SPECS:
        scene = clear_scene()
        reset_materials()
        WORLD_BUILDERS[w["id"]]()
        setup_world_camera(scene)
        out_path = os.path.join(args.assets_dir, f"world_{w['id']}.png")
        render_png(scene, out_path, 480, 300, transparent=False, world_hex=w["sky"])
        sz = os.path.getsize(out_path)
        if sz >= MAX_WORLD_BYTES:
            print(f"[WARN] world_{w['id']}.png is {sz} bytes (>= {MAX_WORLD_BYTES})")
        world_records.append({
            "id": w["id"],
            "name": w["name"],
            "file": f"world_{w['id']}.png",
            "width": 480,
            "height": 300,
            "bytes": sz,
            "kb": round(sz / 1024.0, 1),
        })
        print(f"[WORLD] {w['id']:8s} -> {round(sz / 1024.0, 1):5.1f} KB")

    # 2. Build & render 21 Cast Characters x 2 poses (+ 4 hero GLBs)
    glb_hero_ids = {"juno", "kaito", "marisol", "bramble"}
    for c in CAST_SPECS:
        for pose in ("idle", "react"):
            scene = clear_scene()
            reset_materials()
            parts = build_character(c, pose=pose)
            az = 20.0 if c["role"] != "rival" else -20.0
            if pose == "react":
                az *= 1.15
            frame_camera_auto(scene, parts, 200, 200, azimuth_deg=az, elev_deg=12.0, lens=42.0, fill=0.80)
            fname = f"char_{c['world']}_{c['role']}_{pose}.png"
            out_path = os.path.join(args.assets_dir, fname)
            render_png(scene, out_path, 200, 200, transparent=True)
            sz = os.path.getsize(out_path)
            if sz >= MAX_CHAR_BYTES:
                print(f"[WARN] {fname} is {sz} bytes (>= {MAX_CHAR_BYTES})")
            char_records.append({
                "world": c["world"],
                "role": c["role"],
                "id": c["id"],
                "name": c["name"],
                "pose": pose,
                "file": fname,
                "width": 200,
                "height": 200,
                "bytes": sz,
                "kb": round(sz / 1024.0, 1),
            })
            if pose == "idle" and c["id"] in glb_hero_ids:
                glb_path = os.path.join(args.glb_dir, f"hero_{c['world']}_{c['id']}.glb")
                glb_info = export_and_verify_glb(parts, f"hero_{c['id']}", glb_path)
                glb_records.append(glb_info)
                print(f"[GLB]   {glb_info['file']:24s} -> {glb_info['tris']:3d} tris | {glb_info['kb']:5.1f} KB")

    print(f"[CAST]  Rendered {len(char_records)} character sprites (21 x 2 poses)")

    # 3. Build & render 12 Chapter Calculus Props (+ 3 prop GLBs)
    glb_prop_kinds = {"gears", "climb", "rects"}
    for kind in PROP_KINDS:
        scene = clear_scene()
        reset_materials()
        parts = build_prop(kind)
        frame_camera_auto(scene, parts, 220, 220, azimuth_deg=18.0, elev_deg=16.0, lens=42.0, fill=0.82)
        fname = f"prop_{kind}.png"
        out_path = os.path.join(args.assets_dir, fname)
        render_png(scene, out_path, 220, 220, transparent=True)
        sz = os.path.getsize(out_path)
        if sz >= MAX_PROP_BYTES:
            print(f"[WARN] {fname} is {sz} bytes (>= {MAX_PROP_BYTES})")
        prop_records.append({
            "kind": kind,
            "file": fname,
            "width": 220,
            "height": 220,
            "bytes": sz,
            "kb": round(sz / 1024.0, 1),
        })
        if kind in glb_prop_kinds:
            glb_path = os.path.join(args.glb_dir, f"prop_{kind}.glb")
            glb_info = export_and_verify_glb(parts, f"prop_{kind}", glb_path)
            glb_records.append(glb_info)
            print(f"[GLB]   {glb_info['file']:24s} -> {glb_info['tris']:3d} tris | {glb_info['kb']:5.1f} KB")

    print(f"[PROPS] Rendered {len(prop_records)} chapter calculus props")

    # 4. Compose Contact Sheet
    clear_scene()
    compose_contact_sheet(args.assets_dir, args.contact_sheet)
    print(f"[SHEET] Saved contact sheet -> {args.contact_sheet}")

    # 5. Write Manifest
    total_png_bytes = (
        sum(r["bytes"] for r in world_records)
        + sum(r["bytes"] for r in char_records)
        + sum(r["bytes"] for r in prop_records)
    )
    total_glb_bytes = sum(r["bytes"] for r in glb_records)

    manifest = {
        "pipeline": "math138-feed-3d-blender",
        "blender_version": bpy.app.version_string,
        "assets_dir": args.assets_dir,
        "glb_dir": args.glb_dir,
        "contact_sheet": args.contact_sheet,
        "counts": {
            "worlds": len(world_records),
            "characters_sprites": len(char_records),
            "characters_unique": len(CAST_SPECS),
            "props": len(prop_records),
            "total_pngs": len(world_records) + len(char_records) + len(prop_records),
            "glbs": len(glb_records),
        },
        "totals": {
            "png_bytes": total_png_bytes,
            "png_kb": round(total_png_bytes / 1024.0, 1),
            "glb_bytes": total_glb_bytes,
            "glb_kb": round(total_glb_bytes / 1024.0, 1),
        },
        "budgets": {
            "max_world_kb": MAX_WORLD_BYTES // 1024,
            "max_char_kb": MAX_CHAR_BYTES // 1024,
            "max_prop_kb": MAX_PROP_BYTES // 1024,
            "max_glb_kb": MAX_GLB_BYTES // 1024,
            "max_glb_tris": MAX_GLB_TRIS,
            "max_total_png_mb": 2.0,
        },
        "build_seconds": round(time.time() - t0, 2),
        "worlds": world_records,
        "characters": char_records,
        "props": prop_records,
        "glbs": glb_records,
    }

    with open(args.manifest, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")

    print(
        f"[DONE] {manifest['counts']['total_pngs']} PNGs ({manifest['totals']['png_kb']} KB) + "
        f"{len(glb_records)} GLBs ({manifest['totals']['glb_kb']} KB) in {manifest['build_seconds']}s"
    )


if __name__ == "__main__":
    main()
