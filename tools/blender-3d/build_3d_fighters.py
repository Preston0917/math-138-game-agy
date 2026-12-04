#!/usr/bin/env python3
"""
MATH 138 Game — Offline Procedural Low-Poly 3D Fighter Pipeline (Blender 5.x)

Generates all 9 original low-poly fighters with shared canonical armature,
6 gameplay animation clips (all <= 900 ms at 24 fps), chapter-tied silhouettes
and signature motions, verified glTF 2.0 binary (.glb) exports (< 100 KB, < 500 tris),
a 3x3 Workbench contact sheet PNG, and a verified manifest.json.

Usage:
  /opt/homebrew/bin/blender --background --python \
    /Volumes/Dev/code/agy-math-138-game/tools/blender-3d/build_3d_fighters.py
"""

import argparse
import json
import math
import os
import struct
import sys
import time
import bpy
from mathutils import Vector

FPS = 24
MAX_CLIP_SEC = 0.900
MAX_GLB_BYTES = 100 * 1024
MAX_TRIS = 500

DEFAULT_OUT_DIR = "/Volumes/Dev/tmp/agy-math138-3d"
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_MANIFEST = os.path.join(SCRIPT_DIR, "manifest.json")


def hex_to_rgba(hex_str):
    h = hex_str.lstrip("#")
    r = int(h[0:2], 16) / 255.0
    g = int(h[2:4], 16) / 255.0
    b = int(h[4:6], 16) / 255.0
    # sRGB -> linear approximation for PBR Base Color
    def to_lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return (to_lin(r), to_lin(g), to_lin(b), 1.0)


def hex_to_srgb(hex_str):
    h = hex_str.lstrip("#")
    return (
        int(h[0:2], 16) / 255.0,
        int(h[2:4], 16) / 255.0,
        int(h[4:6], 16) / 255.0,
        1.0,
    )


FIGHTERS = [
    {
        "id": "player",
        "name": "Player",
        "title": "All-Rounder",
        "primary": "#1e293b",
        "accent": "#84cc16",
        "skin": "#f1c27d",
        "shorts": "#0f172a",
        "prop_color": "#a3e635",
        "scale": (1.0, 1.0, 1.0),
        "has_tail": False,
    },
    {
        "id": "chain",
        "name": "Knuckles Chainz",
        "title": "Chain Rule Brawler",
        "primary": "#ef4444",
        "accent": "#fca5a5",
        "skin": "#d99b66",
        "shorts": "#7f1d1d",
        "prop_color": "#facc15",
        "scale": (1.12, 1.08, 1.02),
        "has_tail": False,
    },
    {
        "id": "relrates",
        "name": "Ladder Larry",
        "title": "Related Rates Striker",
        "primary": "#f59e0b",
        "accent": "#fde68a",
        "skin": "#e8b48a",
        "shorts": "#78350f",
        "prop_color": "#cbd5e1",
        "scale": (0.90, 0.90, 1.12),
        "has_tail": False,
    },
    {
        "id": "signchart",
        "name": "Sgt. Sign",
        "title": "Sign Chart Boss",
        "primary": "#8b5cf6",
        "accent": "#c4b5fd",
        "skin": "#c68642",
        "shorts": "#3b0764",
        "prop_color": "#f8fafc",
        "scale": (1.06, 1.02, 1.04),
        "has_tail": False,
    },
    {
        "id": "optim",
        "name": "Max Payne-ful",
        "title": "The Optimizer",
        "primary": "#10b981",
        "accent": "#6ee7b7",
        "skin": "#eab676",
        "shorts": "#064e3b",
        "prop_color": "#fbbf24",
        "scale": (1.14, 1.12, 1.00),
        "has_tail": False,
    },
    {
        "id": "lhop",
        "name": "Doc L'Hopital",
        "title": "0/0 Specialist",
        "primary": "#0ea5e9",
        "accent": "#7dd3fc",
        "skin": "#f5cba7",
        "shorts": "#0c4a6e",
        "prop_color": "#f1f5f9",
        "scale": (0.95, 0.95, 1.05),
        "has_tail": False,
    },
    {
        "id": "limits",
        "name": "The Squeeze",
        "title": "Limits Grappler",
        "primary": "#ec4899",
        "accent": "#f9a8d4",
        "skin": "#c88a5b",
        "shorts": "#831843",
        "prop_color": "#fdf2f8",
        "scale": (1.16, 1.15, 0.92),
        "has_tail": False,
    },
    {
        "id": "integrals",
        "name": "Riemann Rex",
        "title": "Integrals Heavyweight",
        "primary": "#14b8a6",
        "accent": "#5eead4",
        "skin": "#0f766e",
        "shorts": "#134e4a",
        "prop_color": "#fde047",
        "scale": (1.22, 1.20, 1.08),
        "has_tail": True,
    },
    {
        "id": "mock",
        "name": "The Survey",
        "title": "Mock Final Boss",
        "primary": "#64748b",
        "accent": "#cbd5e1",
        "skin": "#94a3b8",
        "shorts": "#1e293b",
        "prop_color": "#f59e0b",
        "scale": (1.10, 1.08, 1.10),
        "has_tail": False,
    },
]


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.render.fps_base = 1.0


def make_material(name, hex_color, roughness=0.85, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    rgba = hex_to_rgba(hex_color)
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    # Workbench viewport color uses mat.diffuse_color
    mat.diffuse_color = rgba
    return mat


def add_box_mesh(name, center, size, mat, bone_name, arm_obj, bevel=0.0):
    """Create a clean 12-triangle box mesh weighted 100% to a single armature bone."""
    sx, sy, sz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
    cx, cy, cz = center
    verts = [
        (cx - sx, cy - sy, cz - sz),
        (cx + sx, cy - sy, cz - sz),
        (cx + sx, cy + sy, cz - sz),
        (cx - sx, cy + sy, cz - sz),
        (cx - sx, cy - sy, cz + sz),
        (cx + sx, cy - sy, cz + sz),
        (cx + sx, cy + sy, cz + sz),
        (cx - sx, cy + sy, cz + sz),
    ]
    faces = [
        (0, 3, 2, 1),  # bottom
        (4, 5, 6, 7),  # top
        (0, 1, 5, 4),  # front (-Y)
        (2, 3, 7, 6),  # back (+Y)
        (0, 4, 7, 3),  # left (-X)
        (1, 2, 6, 5),  # right (+X)
    ]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)

    vg = obj.vertex_groups.new(name=bone_name)
    vg.add(list(range(len(verts))), 1.0, "REPLACE")
    return obj


def build_armature(spec):
    sx, sy, sz = spec["scale"]
    arm_data = bpy.data.armatures.new(f"{spec['id']}_armature")
    arm_obj = bpy.data.objects.new(f"{spec['id']}_rig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones

    def add_bone(name, head, tail, parent=None):
        b = eb.new(name)
        b.head = Vector((head[0] * sx, head[1] * sy, head[2] * sz))
        b.tail = Vector((tail[0] * sx, tail[1] * sy, tail[2] * sz))
        if parent:
            b.parent = eb[parent]
        return b

    # Facing -Y in Blender (+Z forward in glTF Y-up export), feet at Z = 0
    add_bone("hips", (0.0, 0.0, 0.88), (0.0, 0.0, 1.04))
    add_bone("spine", (0.0, 0.0, 1.04), (0.0, 0.0, 1.26), "hips")
    add_bone("chest", (0.0, 0.0, 1.26), (0.0, 0.0, 1.50), "spine")
    add_bone("head", (0.0, 0.0, 1.50), (0.0, 0.0, 1.82), "chest")

    # Arms (slightly bent in neutral stance, facing -Y)
    add_bone("upper_arm.L", (-0.28, 0.0, 1.44), (-0.42, -0.06, 1.16), "chest")
    add_bone("fore_arm.L", (-0.42, -0.06, 1.16), (-0.36, -0.34, 1.18), "upper_arm.L")

    add_bone("upper_arm.R", (0.28, 0.0, 1.44), (0.42, -0.06, 1.16), "chest")
    add_bone("fore_arm.R", (0.42, -0.06, 1.16), (0.36, -0.34, 1.18), "upper_arm.R")

    # Legs
    add_bone("thigh.L", (-0.14, 0.0, 0.86), (-0.16, -0.02, 0.44), "hips")
    add_bone("shin.L", (-0.16, -0.02, 0.44), (-0.16, 0.0, 0.02), "thigh.L")

    add_bone("thigh.R", (0.14, 0.0, 0.86), (0.16, -0.02, 0.44), "hips")
    add_bone("shin.R", (0.16, -0.02, 0.44), (0.16, 0.0, 0.02), "thigh.R")

    if spec["has_tail"]:
        add_bone("tail", (0.0, 0.14, 0.90), (0.0, 0.62, 0.72), "hips")

    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"
    return arm_obj


def build_fighter_mesh(spec, arm_obj):
    sx, sy, sz = spec["scale"]
    fid = spec["id"]

    m_primary = make_material(f"{fid}_primary", spec["primary"], roughness=0.82)
    m_accent = make_material(f"{fid}_accent", spec["accent"], roughness=0.65)
    m_skin = make_material(f"{fid}_skin", spec["skin"], roughness=0.90)
    m_shorts = make_material(f"{fid}_shorts", spec["shorts"], roughness=0.88)
    m_prop = make_material(f"{fid}_prop", spec["prop_color"], roughness=0.45, metallic=0.25)
    m_dark = make_material(f"{fid}_dark", "#0f172a", roughness=0.92)

    parts = []

    def part(name, center, size, mat, bone):
        c = (center[0] * sx, center[1] * sy, center[2] * sz)
        s = (size[0] * sx, size[1] * sy, size[2] * sz)
        parts.append(add_box_mesh(name, c, s, mat, bone, arm_obj))

    # Core stylized boxer body (each box = 12 tris)
    part("pelvis", (0.0, 0.0, 0.92), (0.40, 0.24, 0.20), m_shorts, "hips")
    part("belt", (0.0, 0.0, 1.03), (0.42, 0.26, 0.06), m_accent, "hips")
    part("torso_mid", (0.0, 0.0, 1.16), (0.38, 0.24, 0.22), m_primary, "spine")
    part("chest_blk", (0.0, 0.0, 1.38), (0.48, 0.28, 0.26), m_primary, "chest")
    part("head_blk", (0.0, -0.01, 1.66), (0.28, 0.28, 0.30), m_skin, "head")
    part("visor_eyes", (0.0, -0.145, 1.69), (0.22, 0.03, 0.06), m_dark, "head")

    # Arms + Gloves
    glove_scale = 1.45 if fid == "optim" else 1.0
    part("uarm_L", (-0.35, -0.03, 1.30), (0.14, 0.14, 0.30), m_skin, "upper_arm.L")
    part("farm_L", (-0.40, -0.18, 1.17), (0.12, 0.24, 0.12), m_skin, "fore_arm.L")
    part("glove_L", (-0.36, -0.35, 1.18), (0.18 * glove_scale, 0.22 * glove_scale, 0.18 * glove_scale), m_accent, "fore_arm.L")

    part("uarm_R", (0.35, -0.03, 1.30), (0.14, 0.14, 0.30), m_skin, "upper_arm.R")
    part("farm_R", (0.40, -0.18, 1.17), (0.12, 0.24, 0.12), m_skin, "fore_arm.R")
    part("glove_R", (0.36, -0.35, 1.18), (0.18 * glove_scale, 0.22 * glove_scale, 0.18 * glove_scale), m_accent, "fore_arm.R")

    # Legs + Boots
    part("thigh_L", (-0.15, -0.01, 0.65), (0.16, 0.18, 0.38), m_shorts, "thigh.L")
    part("shin_L", (-0.16, -0.01, 0.26), (0.13, 0.15, 0.36), m_skin, "shin.L")
    part("boot_L", (-0.16, -0.05, 0.06), (0.15, 0.26, 0.12), m_dark, "shin.L")

    part("thigh_R", (0.15, -0.01, 0.65), (0.16, 0.18, 0.38), m_shorts, "thigh.R")
    part("shin_R", (0.16, -0.01, 0.26), (0.13, 0.15, 0.36), m_skin, "shin.R")
    part("boot_R", (0.16, -0.05, 0.06), (0.15, 0.26, 0.12), m_dark, "shin.R")

    # Chapter-specific signature props & silhouettes!
    if fid == "player":
        # Lime headband + trailing knot
        part("headband", (0.0, -0.01, 1.76), (0.31, 0.31, 0.06), m_accent, "head")
        part("headband_tail", (0.08, 0.19, 1.72), (0.06, 0.16, 0.05), m_prop, "head")
    elif fid == "chain":
        # Chunky gold chain links + nested chain-rule pendant
        part("chain_L", (-0.14, -0.16, 1.44), (0.07, 0.06, 0.14), m_prop, "chest")
        part("chain_R", (0.14, -0.16, 1.44), (0.07, 0.06, 0.14), m_prop, "chest")
        part("chain_bot", (0.0, -0.17, 1.35), (0.28, 0.06, 0.07), m_prop, "chest")
        part("pendant_outer", (0.0, -0.19, 1.24), (0.16, 0.05, 0.16), m_prop, "chest")
        part("pendant_inner", (0.0, -0.21, 1.24), (0.08, 0.05, 0.08), m_primary, "chest")
    elif fid == "relrates":
        # Tilted ladder strapped to back (2 rails + 4 rungs)
        part("lad_rail_L", (-0.16, 0.22, 1.42), (0.05, 0.05, 0.92), m_prop, "chest")
        part("lad_rail_R", (0.16, 0.22, 1.42), (0.05, 0.05, 0.92), m_prop, "chest")
        for idx, rz in enumerate((1.06, 1.28, 1.50, 1.72)):
            part(f"lad_rung_{idx}", (0.0, 0.22, rz), (0.30, 0.04, 0.04), m_accent, "chest")
    elif fid == "signchart":
        # Peaked officer cap, epaulets, +/- chest sign badge
        part("cap_top", (0.0, 0.0, 1.84), (0.34, 0.34, 0.10), m_primary, "head")
        part("cap_brim", (0.0, -0.20, 1.80), (0.28, 0.14, 0.03), m_dark, "head")
        part("epaulet_L", (-0.28, 0.0, 1.52), (0.14, 0.18, 0.05), m_prop, "chest")
        part("epaulet_R", (0.28, 0.0, 1.52), (0.14, 0.18, 0.05), m_prop, "chest")
        part("plus_v", (-0.09, -0.16, 1.39), (0.03, 0.03, 0.12), m_prop, "chest")
        part("plus_h", (-0.09, -0.16, 1.39), (0.12, 0.03, 0.03), m_prop, "chest")
        part("minus_h", (0.10, -0.16, 1.39), (0.12, 0.03, 0.03), m_accent, "chest")
    elif fid == "optim":
        # Golden extremum crown + peak emblem
        part("crown_base", (0.0, -0.01, 1.83), (0.30, 0.30, 0.07), m_prop, "head")
        part("crown_pk_L", (-0.11, -0.01, 1.91), (0.06, 0.08, 0.10), m_prop, "head")
        part("crown_pk_C", (0.0, -0.01, 1.94), (0.08, 0.08, 0.15), m_prop, "head")
        part("crown_pk_R", (0.11, -0.01, 1.91), (0.06, 0.08, 0.10), m_prop, "head")
    elif fid == "lhop":
        # White lab coat tails + twin 0/0 glasses + tall hair crest
        part("coat_L", (-0.19, 0.03, 0.86), (0.12, 0.28, 0.38), m_prop, "hips")
        part("coat_R", (0.19, 0.03, 0.86), (0.12, 0.28, 0.38), m_prop, "hips")
        part("coat_back", (0.0, 0.15, 0.86), (0.42, 0.06, 0.40), m_prop, "hips")
        part("glass_L", (-0.07, -0.16, 1.69), (0.10, 0.04, 0.09), m_prop, "head")
        part("glass_R", (0.07, -0.16, 1.69), (0.10, 0.04, 0.09), m_prop, "head")
        part("hair_crest", (0.0, 0.02, 1.86), (0.26, 0.30, 0.12), m_prop, "head")
    elif fid == "limits":
        # Wrestling headgear + twin squeeze bracket shoulder pads
        part("headgear_L", (-0.16, -0.01, 1.68), (0.06, 0.24, 0.22), m_primary, "head")
        part("headgear_R", (0.16, -0.01, 1.68), (0.06, 0.24, 0.22), m_primary, "head")
        part("headgear_top", (0.0, -0.01, 1.83), (0.30, 0.26, 0.06), m_accent, "head")
        part("squeeze_L", (-0.34, 0.0, 1.48), (0.12, 0.26, 0.16), m_prop, "chest")
        part("squeeze_R", (0.34, 0.0, 1.48), (0.12, 0.26, 0.16), m_prop, "chest")
    elif fid == "integrals":
        # Heavyweight dorsal ridge of 4 stepped Riemann rectangles + articulated tail!
        heights = (0.14, 0.22, 0.30, 0.20)
        for idx, h in enumerate(heights):
            zpos = 1.18 + idx * 0.16
            part(f"riemann_rect_{idx}", (0.0, 0.17 + h * 0.5, zpos), (0.12, h, 0.13), m_prop, "chest")
        part("snout", (0.0, -0.20, 1.63), (0.20, 0.16, 0.14), m_primary, "head")
        part("tail_seg1", (0.0, 0.30, 0.84), (0.18, 0.26, 0.16), m_primary, "tail")
        part("tail_seg2", (0.0, 0.54, 0.75), (0.12, 0.26, 0.11), m_accent, "tail")
    elif fid == "mock":
        # Academic mortarboard cap + gold tassel + exam-paper stack on back + tie
        part("mortar_base", (0.0, 0.0, 1.82), (0.28, 0.28, 0.07), m_dark, "head")
        part("mortar_board", (0.0, 0.0, 1.88), (0.48, 0.48, 0.04), m_dark, "head")
        part("tassel", (0.22, -0.18, 1.78), (0.04, 0.04, 0.16), m_prop, "head")
        part("exam_stack", (0.0, 0.20, 1.36), (0.34, 0.12, 0.42), m_accent, "chest")
        part("tie", (0.0, -0.16, 1.34), (0.07, 0.03, 0.24), m_prop, "chest")

    # Join all parts into a single clean low-poly mesh object
    bpy.ops.object.select_all(action="DESELECT")
    for obj in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()

    body = bpy.context.active_object
    body.name = f"{fid}_mesh"
    body.data.name = f"{fid}_mesh_data"

    # Parent mesh to armature with Armature modifier
    body.parent = arm_obj
    mod = body.modifiers.new(name="Armature", type="ARMATURE")
    mod.object = arm_obj
    return body


def deg(a):
    return math.radians(a)


def set_pose_frame(arm_obj, frame, pose_dict):
    """Insert keyframes for specified bones at frame.
    pose_dict maps bone_name -> (rot_xyz_deg, optional loc_xyz, optional scale_xyz).
    """
    for bname, pb in arm_obj.pose.bones.items():
        if bname in pose_dict:
            entry = pose_dict[bname]
            rot = entry.get("r", (0.0, 0.0, 0.0))
            loc = entry.get("l", (0.0, 0.0, 0.0))
            scl = entry.get("s", (1.0, 1.0, 1.0))
        else:
            rot = (0.0, 0.0, 0.0)
            loc = (0.0, 0.0, 0.0)
            scl = (1.0, 1.0, 1.0)

        pb.rotation_euler = (deg(rot[0]), deg(rot[1]), deg(rot[2]))
        pb.location = loc
        pb.scale = scl
        pb.keyframe_insert(data_path="rotation_euler", frame=frame)
        if bname == "hips" or loc != (0.0, 0.0, 0.0):
            pb.keyframe_insert(data_path="location", frame=frame)
        if scl != (1.0, 1.0, 1.0) or bname in ("hips", "chest"):
            pb.keyframe_insert(data_path="scale", frame=frame)


def build_clips(spec, arm_obj):
    """Author 6 distinct clips (all <= 0.900s at 24fps) with chapter signature punches."""
    fid = spec["id"]
    has_tail = spec["has_tail"]

    # Guard stance baseline (Note: for vertical bones hips/spine/chest/head,
    # bone-local axes are: +X=right, +Y=up (along bone), +Z=forward (-Y world).
    # So rotation=(pitch_fwd, yaw_twist, roll_tilt) and location=(right, up, forward)!)
    guard = {
        "hips": {"r": (4, -12, 0), "l": (0, 0, 0)},
        "spine": {"r": (4, 6, 0)},
        "chest": {"r": (4, 12, 0)},
        "head": {"r": (-4, -8, 0)},
        "upper_arm.L": {"r": (-22, 0, 12)},
        "fore_arm.L": {"r": (-25, 0, -14)},
        "upper_arm.R": {"r": (-28, 0, -14)},
        "fore_arm.R": {"r": (-30, 0, 16)},
        "thigh.L": {"r": (-12, 0, 6)},
        "shin.L": {"r": (16, 0, 0)},
        "thigh.R": {"r": (10, 0, -6)},
        "shin.R": {"r": (12, 0, 0)},
    }
    if has_tail:
        guard["tail"] = {"r": (0, 12, 0)}

    def merge_pose(base, overrides):
        out = {k: dict(v) for k, v in base.items()}
        for k, v in overrides.items():
            cur = dict(out.get(k, {}))
            cur.update(v)
            out[k] = cur
        return out

    # 1. IDLE (20 frames = 0.833s loop) — bouncy guard + character tell
    idle_mid = {
        "hips": {"r": (8, -16, 0), "l": (0, -0.06, 0.03), "s": (1.04, 0.94, 1.04)},
        "chest": {"r": (8, 16, 0)},
        "upper_arm.L": {"r": (-30, 0, 16)},
        "upper_arm.R": {"r": (-36, 0, -18)},
        "thigh.L": {"r": (-18, 0, 8)},
        "shin.L": {"r": (26, 0, 0)},
        "thigh.R": {"r": (16, 0, -8)},
        "shin.R": {"r": (20, 0, 0)},
    }
    if fid == "lhop":
        idle_mid["head"] = {"r": (0, 0, 14)}
    elif fid == "signchart":
        idle_mid["chest"] = {"r": (4, 12, -12)}
    elif has_tail:
        idle_mid["tail"] = {"r": (6, -24, 0)}

    clip_defs = {
        "idle": [
            (0, guard),
            (10, merge_pose(guard, idle_mid)),
            (20, guard),
        ],
        # 2. WINDUP (12 frames = 0.500s) — dramatic anticipation coil-back
        "windup": [
            (0, guard),
            (5, merge_pose(guard, {
                "hips": {"r": (-6, -34, 0), "l": (0.04, -0.08, -0.14), "s": (1.06, 0.92, 1.06)},
                "spine": {"r": (-6, -16, 0)},
                "chest": {"r": (-6, -26, 0)},
                "head": {"r": (6, 30, 0)},
                "upper_arm.R": {"r": (38, 0, -35)},
                "fore_arm.R": {"r": (-60, 0, 18)},
                "upper_arm.L": {"r": (-42, 0, 28)},
                "thigh.L": {"r": (-22, 0, 10)},
                "shin.L": {"r": (32, 0, 0)},
            })),
            (12, merge_pose(guard, {
                "hips": {"r": (-8, -42, 0), "l": (0.06, -0.10, -0.20), "s": (1.08, 0.90, 1.08)},
                "chest": {"r": (-8, -32, 0)},
                "head": {"r": (8, 38, 0)},
                "upper_arm.R": {"r": (48, 0, -42)},
                "fore_arm.R": {"r": (-72, 0, 15)},
                "upper_arm.L": {"r": (-48, 0, 34)},
            })),
        ],
        # 4. DODGE (12 frames = 0.500s) — deep lateral slip off incoming line
        "dodge": [
            (0, guard),
            (4, merge_pose(guard, {
                "hips": {"r": (16, 16, -22), "l": (-0.34, -0.20, -0.08), "s": (1.08, 0.88, 1.08)},
                "spine": {"r": (16, 10, -16)},
                "chest": {"r": (14, 12, -14)},
                "head": {"r": (-14, -14, 18)},
                "upper_arm.L": {"r": (-52, 0, 26)},
                "upper_arm.R": {"r": (-56, 0, -26)},
                "thigh.L": {"r": (-34, 0, 16)},
                "shin.L": {"r": (48, 0, 0)},
                "thigh.R": {"r": (20, 0, -20)},
                "shin.R": {"r": (34, 0, 0)},
            })),
            (8, merge_pose(guard, {
                "hips": {"r": (12, 12, -18), "l": (-0.28, -0.16, -0.06), "s": (1.04, 0.92, 1.04)},
                "spine": {"r": (12, 8, -12)},
                "chest": {"r": (10, 8, -10)},
                "thigh.L": {"r": (-26, 0, 12)},
                "shin.L": {"r": (40, 0, 0)},
            })),
            (12, guard),
        ],
        # 5. HIT (12 frames = 0.500s) — sharp recoil & guard blown open
        "hit": [
            (0, guard),
            (3, merge_pose(guard, {
                "hips": {"r": (-22, -10, 8), "l": (0.04, -0.04, -0.28), "s": (0.94, 1.08, 0.94)},
                "spine": {"r": (-18, -8, 6)},
                "chest": {"r": (-22, -12, 8)},
                "head": {"r": (-34, -14, 12)},
                "upper_arm.L": {"r": (28, 0, 48)},
                "fore_arm.L": {"r": (14, 0, 18)},
                "upper_arm.R": {"r": (32, 0, -52)},
                "fore_arm.R": {"r": (18, 0, -18)},
                "thigh.L": {"r": (16, 0, 10)},
                "thigh.R": {"r": (-12, 0, -8)},
            })),
            (7, merge_pose(guard, {
                "hips": {"r": (-14, -6, 4), "l": (0.02, -0.02, -0.18)},
                "chest": {"r": (-14, -8, 4)},
                "head": {"r": (-20, -8, 6)},
            })),
            (12, guard),
        ],
        # 6. KO (20 frames = 0.833s) — stagger + full fall backward onto mat (held last 4 frames)
        "ko": [
            (0, guard),
            (5, merge_pose(guard, {
                "hips": {"r": (-24, -16, 10), "l": (0.04, -0.04, -0.24)},
                "chest": {"r": (-24, -14, 8)},
                "head": {"r": (-34, -16, 10)},
                "upper_arm.L": {"r": (40, 0, 56)},
                "upper_arm.R": {"r": (44, 0, -56)},
            })),
            (12, merge_pose(guard, {
                "hips": {"r": (-70, -10, 6), "l": (0.06, -0.54, -0.52)},
                "spine": {"r": (-12, 0, 0)},
                "chest": {"r": (-10, 0, 0)},
                "head": {"r": (-14, 0, 12)},
                "upper_arm.L": {"r": (58, 0, 42)},
                "upper_arm.R": {"r": (62, 0, -42)},
                "thigh.L": {"r": (22, 0, 12)},
                "thigh.R": {"r": (16, 0, -12)},
            })),
            (16, merge_pose(guard, {
                "hips": {"r": (-88, -6, 4), "l": (0.06, -0.72, -0.72)},
                "spine": {"r": (0, 0, 0)},
                "chest": {"r": (4, 0, 0)},
                "head": {"r": (8, 0, 18)},
                "upper_arm.L": {"r": (72, 0, 54)},
                "fore_arm.L": {"r": (10, 0, 10)},
                "upper_arm.R": {"r": (74, 0, -54)},
                "fore_arm.R": {"r": (10, 0, -10)},
                "thigh.L": {"r": (10, 0, 14)},
                "shin.L": {"r": (8, 0, 0)},
                "thigh.R": {"r": (6, 0, -14)},
                "shin.R": {"r": (6, 0, 0)},
                **({"tail": {"r": (0, 54, 0)}} if has_tail else {}),
            })),
            (20, merge_pose(guard, {
                "hips": {"r": (-88, -6, 4), "l": (0.06, -0.72, -0.72)},
                "spine": {"r": (0, 0, 0)},
                "chest": {"r": (4, 0, 0)},
                "head": {"r": (8, 0, 18)},
                "upper_arm.L": {"r": (72, 0, 54)},
                "fore_arm.L": {"r": (10, 0, 10)},
                "upper_arm.R": {"r": (74, 0, -54)},
                "fore_arm.R": {"r": (10, 0, -10)},
                "thigh.L": {"r": (10, 0, 14)},
                "shin.L": {"r": (8, 0, 0)},
                "thigh.R": {"r": (6, 0, -14)},
                "shin.R": {"r": (6, 0, 0)},
                **({"tail": {"r": (0, 54, 0)}} if has_tail else {}),
            })),
        ],
    }

    # 3. PUNCH (16 frames = 0.667s) — upright chapter-tied signature strikes with big forward translation!
    if fid == "chain":
        # Outer hook -> rising inner uppercut!
        punch_frames = [
            (0, guard),
            (4, merge_pose(guard, {
                "hips": {"r": (4, -36, 0), "l": (0.0, -0.10, -0.14), "s": (1.06, 0.92, 1.06)},
                "chest": {"r": (6, -30, 0)},
                "upper_arm.L": {"r": (-10, 0, 48)},
                "upper_arm.R": {"r": (36, 0, -34)},
            })),
            (8, merge_pose(guard, {
                "hips": {"r": (8, 28, 0), "l": (0.0, -0.04, 0.28), "s": (0.96, 1.06, 0.96)},
                "chest": {"r": (8, 36, 0)},
                "upper_arm.L": {"r": (-76, 0, -28)},
                "fore_arm.L": {"r": (-18, 0, -38)},
                "upper_arm.R": {"r": (42, 0, -24)},
            })),
            (11, merge_pose(guard, {
                "hips": {"r": (-6, -24, 0), "l": (0.0, 0.08, 0.36), "s": (0.94, 1.10, 0.94)},
                "chest": {"r": (-8, -28, 0)},
                "head": {"r": (-8, 16, 0)},
                "upper_arm.R": {"r": (-124, 0, -10)},
                "fore_arm.R": {"r": (-26, 0, 8)},
                "upper_arm.L": {"r": (22, 0, 28)},
            })),
            (16, guard),
        ]
    elif fid == "relrates":
        # Accelerating low-to-high sliding charge + sweeping kick
        punch_frames = [
            (0, guard),
            (4, merge_pose(guard, {
                "hips": {"r": (16, -22, 0), "l": (0.0, -0.16, -0.18), "s": (1.08, 0.88, 1.08)},
                "chest": {"r": (14, -16, 0)},
                "thigh.R": {"r": (-32, 0, -10)},
                "shin.R": {"r": (48, 0, 0)},
            })),
            (10, merge_pose(guard, {
                "hips": {"r": (-12, 32, 12), "l": (0.0, 0.06, 0.38), "s": (0.95, 1.08, 0.95)},
                "chest": {"r": (-8, 22, 10)},
                "thigh.R": {"r": (-88, 0, -14)},
                "shin.R": {"r": (6, 0, 0)},
                "upper_arm.L": {"r": (28, 0, 38)},
                "upper_arm.R": {"r": (-42, 0, -32)},
            })),
            (16, guard),
        ]
    elif fid == "signchart":
        # Polarity flip across the zero line (left lean -> snappy right hook flip)
        punch_frames = [
            (0, guard),
            (4, merge_pose(guard, {
                "hips": {"r": (4, -30, -18), "l": (-0.20, -0.06, -0.10)},
                "chest": {"r": (6, -26, -16)},
                "upper_arm.R": {"r": (-28, 0, -56)},
            })),
            (10, merge_pose(guard, {
                "hips": {"r": (8, 42, 16), "l": (0.20, 0.02, 0.34), "s": (0.96, 1.06, 0.96)},
                "chest": {"r": (8, 40, 14)},
                "head": {"r": (-6, -28, -10)},
                "upper_arm.R": {"r": (-84, 0, 34)},
                "fore_arm.R": {"r": (-16, 0, 42)},
                "upper_arm.L": {"r": (20, 0, 30)},
            })),
            (16, guard),
        ]
    elif fid == "optim":
        # Climb to global maximum peak, then smash downward haymaker!
        punch_frames = [
            (0, guard),
            (5, merge_pose(guard, {
                "hips": {"r": (-8, -20, 0), "l": (0.0, 0.16, -0.08), "s": (0.94, 1.12, 0.94)},
                "chest": {"r": (-12, -16, 0)},
                "upper_arm.L": {"r": (-128, 0, 16)},
                "upper_arm.R": {"r": (-138, 0, -16)},
            })),
            (10, merge_pose(guard, {
                "hips": {"r": (18, 28, 0), "l": (0.0, -0.10, 0.38), "s": (1.10, 0.90, 1.10)},
                "chest": {"r": (16, 32, 0)},
                "upper_arm.R": {"r": (-72, 0, 10)},
                "fore_arm.R": {"r": (8, 0, 0)},
                "upper_arm.L": {"r": (28, 0, 30)},
            })),
            (16, guard),
        ]
    elif fid == "lhop":
        # 0/0 freeze hold -> instantaneous differentiated double-tap snap!
        punch_frames = [
            (0, guard),
            (5, merge_pose(guard, {
                "hips": {"r": (0, 0, 0), "l": (0.0, -0.04, -0.06)},
                "chest": {"r": (0, 0, 0)},
                "head": {"r": (0, 0, 16)},
                "upper_arm.L": {"r": (-52, 0, 0)},
                "upper_arm.R": {"r": (-52, 0, 0)},
            })),
            (8, merge_pose(guard, {
                "hips": {"r": (8, -24, 0), "l": (0.0, 0.02, 0.26)},
                "chest": {"r": (8, -28, 0)},
                "upper_arm.L": {"r": (-88, 0, 4)},
                "fore_arm.L": {"r": (8, 0, 0)},
            })),
            (11, merge_pose(guard, {
                "hips": {"r": (10, 30, 0), "l": (0.0, 0.02, 0.36), "s": (0.96, 1.06, 0.96)},
                "chest": {"r": (10, 34, 0)},
                "upper_arm.R": {"r": (-90, 0, -4)},
                "fore_arm.R": {"r": (8, 0, 0)},
                "upper_arm.L": {"r": (18, 0, 26)},
            })),
            (16, guard),
        ]
    elif fid == "limits":
        # Approach closer and closer, then snap twin arms shut in a Squeeze Clinch!
        punch_frames = [
            (0, guard),
            (5, merge_pose(guard, {
                "hips": {"r": (10, 0, 0), "l": (0.0, -0.10, 0.16), "s": (1.06, 0.92, 1.06)},
                "chest": {"r": (12, 0, 0)},
                "upper_arm.L": {"r": (-66, 0, 52)},
                "upper_arm.R": {"r": (-66, 0, -52)},
            })),
            (10, merge_pose(guard, {
                "hips": {"r": (14, 0, 0), "l": (0.0, -0.04, 0.36), "s": (0.94, 1.08, 0.94)},
                "chest": {"r": (14, 0, 0)},
                "upper_arm.L": {"r": (-84, 0, -28)},
                "fore_arm.L": {"r": (-22, 0, -34)},
                "upper_arm.R": {"r": (-84, 0, 28)},
                "fore_arm.R": {"r": (-22, 0, 34)},
            })),
            (16, guard),
        ]
    elif fid == "integrals":
        # Heavyweight Area-Under Slam with dorsal ridge surge & tail whip
        punch_frames = [
            (0, guard),
            (5, merge_pose(guard, {
                "hips": {"r": (-10, -14, 0), "l": (0.0, 0.10, -0.14), "s": (0.95, 1.08, 0.95)},
                "chest": {"r": (-14, -12, 0)},
                "upper_arm.L": {"r": (-126, 0, 18)},
                "upper_arm.R": {"r": (-126, 0, -18)},
                "tail": {"r": (14, -38, 0)},
            })),
            (10, merge_pose(guard, {
                "hips": {"r": (18, 10, 0), "l": (0.0, -0.12, 0.38), "s": (1.10, 0.88, 1.10)},
                "chest": {"r": (18, 12, 0)},
                "upper_arm.L": {"r": (-62, 0, 10)},
                "upper_arm.R": {"r": (-62, 0, -10)},
                "tail": {"r": (-16, 42, 0)},
            })),
            (16, guard),
        ]
    else:
        # Player & Mock: crisp readable jab-cross with big upright forward lunge
        punch_frames = [
            (0, guard),
            (4, merge_pose(guard, {
                "hips": {"r": (2, -30, 0), "l": (0.0, -0.06, -0.12), "s": (1.05, 0.94, 1.05)},
                "chest": {"r": (4, -24, 0)},
                "upper_arm.R": {"r": (34, 0, -36)},
                "upper_arm.L": {"r": (-58, 0, 10)},
            })),
            (10, merge_pose(guard, {
                "hips": {"r": (10, 38, 0), "l": (0.0, 0.02, 0.38), "s": (0.95, 1.06, 0.95)},
                "spine": {"r": (6, 16, 0)},
                "chest": {"r": (8, 36, 0)},
                "head": {"r": (-6, -28, 0)},
                "upper_arm.R": {"r": (-92, 0, -6)},
                "fore_arm.R": {"r": (10, 0, 0)},
                "upper_arm.L": {"r": (22, 0, 28)},
                "thigh.L": {"r": (-24, 0, 8)},
                "shin.L": {"r": (28, 0, 0)},
                "thigh.R": {"r": (26, 0, -8)},
            })),
            (16, guard),
        ]

    clip_defs["punch"] = punch_frames

    arm_obj.animation_data_create()
    clip_meta = {}

    for clip_name, keyframes in clip_defs.items():
        act = bpy.data.actions.new(name=clip_name)
        arm_obj.animation_data.action = act
        max_frame = max(f for f, _ in keyframes)
        for frame, pdict in keyframes:
            set_pose_frame(arm_obj, frame, pdict)

        # Push action to NLA track so glTF exporter writes each clip by exact name
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = clip_name
        strip = track.strips.new(clip_name, 0, act)
        strip.action_frame_start = 0
        strip.action_frame_end = max_frame
        arm_obj.animation_data.action = None

        duration_ms = round((max_frame / FPS) * 1000.0, 1)
        clip_meta[clip_name] = {
            "frames": max_frame,
            "duration_ms": duration_ms,
        }

    return clip_meta


def export_glb(arm_obj, body_obj, out_path):
    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    body_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj

    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_nla_strips=True,
        export_optimize_animation_size=True,
        export_bake_animation=False,
        export_morph=False,
        export_lights=False,
        export_cameras=False,
    )


def verify_glb(glb_path, expected_clips):
    size_bytes = os.path.getsize(glb_path)
    with open(glb_path, "rb") as f:
        header = f.read(12)
        magic, version, total_len = struct.unpack("<4sII", header)
        chunk_len, chunk_type = struct.unpack("<I4s", f.read(8))
        json_bytes = f.read(chunk_len)

    if magic != b"glTF" or version != 2:
        raise RuntimeError(f"Invalid glTF 2.0 header in {glb_path}: {magic!r} v{version}")
    if chunk_type != b"JSON":
        raise RuntimeError(f"Missing JSON chunk in {glb_path}")

    gltf = json.loads(json_bytes.decode("utf-8"))

    # Compute exact exported triangle count from mesh primitive accessors
    accessors = gltf.get("accessors", [])
    tris = 0
    for mesh in gltf.get("meshes", []):
        for prim in mesh.get("primitives", []):
            if "indices" in prim:
                tris += accessors[prim["indices"]]["count"] // 3
            else:
                pos_acc = prim["attributes"]["POSITION"]
                tris += accessors[pos_acc]["count"] // 3

    skins = gltf.get("skins", [])
    bones = len(skins[0].get("joints", [])) if skins else 0
    materials = len(gltf.get("materials", []))

    anim_durations = {}
    for anim in gltf.get("animations", []):
        aname = anim.get("name", "")
        max_t = 0.0
        for sampler in anim.get("samplers", []):
            acc = accessors[sampler["input"]]
            if "max" in acc and acc["max"]:
                max_t = max(max_t, float(acc["max"][0]))
        anim_durations[aname] = round(max_t * 1000.0, 1)

    missing = [c for c in expected_clips if c not in anim_durations]
    if missing:
        raise RuntimeError(f"{glb_path} missing exported clips: {missing}")
    if size_bytes >= MAX_GLB_BYTES:
        raise RuntimeError(f"{glb_path} exceeds {MAX_GLB_BYTES} bytes: {size_bytes}")
    if tris >= MAX_TRIS:
        raise RuntimeError(f"{glb_path} exceeds {MAX_TRIS} tris: {tris}")
    for cname, dms in anim_durations.items():
        if dms > MAX_CLIP_SEC * 1000.0 + 1.0:
            raise RuntimeError(f"{glb_path} clip {cname} exceeds 900ms: {dms}ms")

    return {
        "glb_bytes": size_bytes,
        "glb_kb": round(size_bytes / 1024.0, 1),
        "gltf_magic_ok": True,
        "tris": tris,
        "bones": bones,
        "materials": materials,
        "exported_clips_ms": anim_durations,
    }


def render_fighter_tile(spec, arm_obj, tile_path):
    """Render a crisp Workbench 3D hero pose of the fighter (mid-punch silhouette!)."""
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "MATERIAL"
    scene.display.shading.show_cavity = True
    scene.display.shading.cavity_type = "BOTH"
    scene.display.shading.show_object_outline = True
    scene.display.shading.object_outline_color = (0.04, 0.06, 0.10)

    # Pose at the peak punch keyframe (frame 10) for unmistakable silhouette!
    punch_act = bpy.data.actions.get("punch")
    if punch_act:
        arm_obj.animation_data.action = punch_act
        scene.frame_set(10)

    # Dark studio floor disc
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.75, depth=0.04, location=(0, 0, -0.02))
    floor = bpy.context.active_object
    floor.data.materials.append(make_material("floor_disc", "#1e293b", roughness=0.95))

    # Camera framed at dramatic 3/4 action angle
    cam_data = bpy.data.cameras.new("TileCam")
    cam_data.lens = 42.0
    cam_obj = bpy.data.objects.new("TileCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    cam_pos = Vector((1.55, -2.85, 1.55))
    target = Vector((0.0, -0.18, 0.98))
    direction = target - cam_pos
    cam_obj.location = cam_pos
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    # Dark backdrop
    world = bpy.data.worlds.new("TileWorld")
    scene.world = world
    world.color = (0.04, 0.06, 0.10)

    scene.render.resolution_x = 400
    scene.render.resolution_y = 400
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = tile_path
    bpy.ops.render.render(write_still=True)


# Minimal 5x7 uppercase/digit bitmap font for zero-dependency crisp contact sheet labels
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
    "'": ["00100", "00100", "00000", "00000", "00000", "00000", "00000"],
    "|": ["00100", "00100", "00100", "00100", "00100", "00100", "00100"],
    " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
}


def compose_contact_sheet(records, tile_paths, out_path):
    """Compose a 3x3 contact sheet PNG using Blender's native Image buffer (zero external deps)."""
    cols = 3
    rows = max(1, (len(records) + cols - 1) // cols)
    tile_w, tile_h = 400, 400
    bar_h = 54
    pad = 12
    cell_w = tile_w
    cell_h = tile_h + bar_h
    sheet_w = cols * cell_w + (cols + 1) * pad
    sheet_h = rows * cell_h + (rows + 1) * pad

    # RGBA float buffer (bottom-up for Blender bpy.data.images)
    bg = (0.05, 0.07, 0.11, 1.0)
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

    for idx, (rec, tpath) in enumerate(zip(records, tile_paths)):
        col = idx % cols
        row = idx // cols
        # Top-down grid converted to bottom-up pixel coordinates
        x0 = pad + col * (cell_w + pad)
        y_cell_bottom = sheet_h - (pad + (row + 1) * cell_h + row * pad)

        # Load tile PNG pixels
        img = bpy.data.images.load(tpath)
        px = list(img.pixels)
        for ty in range(tile_h):
            dst_y = y_cell_bottom + bar_h + ty
            src_off = ty * tile_w * 4
            dst_off = (dst_y * sheet_w + x0) * 4
            buf[dst_off : dst_off + tile_w * 4] = px[src_off : src_off + tile_w * 4]
        bpy.data.images.remove(img)

        # Colored label bar under each tile
        bar_col = hex_to_srgb(rec["primary"])
        fill_rect(x0, y_cell_bottom, cell_w, bar_h, (bar_col[0] * 0.45, bar_col[1] * 0.45, bar_col[2] * 0.45, 1.0))
        fill_rect(x0, y_cell_bottom + bar_h - 4, cell_w, 4, bar_col)

        draw_text(x0 + 10, y_cell_bottom + bar_h - 10, rec["name"], scale=2)
        stats = f"{rec['tris']} TRIS | {rec['glb_kb']} KB | 6 CLIPS"
        draw_text(x0 + 10, y_cell_bottom + 20, stats, scale=1, color=(0.86, 0.90, 0.96, 1.0))

    sheet_img = bpy.data.images.new("ContactSheet", width=sheet_w, height=sheet_h, alpha=True)
    sheet_img.pixels.foreach_set(buf)
    sheet_img.filepath_raw = out_path
    sheet_img.file_format = "PNG"
    sheet_img.save()
    bpy.data.images.remove(sheet_img)


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1 :]
    else:
        argv = []
    parser = argparse.ArgumentParser(description="Build MATH 138 low-poly 3D fighters.")
    parser.add_argument("--out-dir", default=DEFAULT_OUT_DIR)
    parser.add_argument("--manifest", default=DEFAULT_MANIFEST)
    parser.add_argument("--fighters", default="all", help="Comma-separated fighter ids or 'all'")
    return parser.parse_args(argv)


def main():
    t0 = time.time()
    args = parse_args()
    os.makedirs(args.out_dir, exist_ok=True)
    os.makedirs(os.path.dirname(os.path.abspath(args.manifest)), exist_ok=True)

    if args.fighters == "all":
        selected = FIGHTERS
    else:
        wanted = {x.strip() for x in args.fighters.split(",") if x.strip()}
        selected = [f for f in FIGHTERS if f["id"] in wanted]

    records = []
    tile_paths = []
    expected_clips = ["idle", "windup", "punch", "dodge", "hit", "ko"]

    for spec in selected:
        clear_scene()
        arm_obj = build_armature(spec)
        body_obj = build_fighter_mesh(spec, arm_obj)
        clip_meta = build_clips(spec, arm_obj)

        glb_path = os.path.join(args.out_dir, f"{spec['id']}.glb")
        export_glb(arm_obj, body_obj, glb_path)
        verified = verify_glb(glb_path, expected_clips)

        tile_path = os.path.join(args.out_dir, f"_tile_{spec['id']}.png")
        render_fighter_tile(spec, arm_obj, tile_path)
        tile_paths.append(tile_path)

        records.append({
            "id": spec["id"],
            "name": spec["name"],
            "title": spec["title"],
            "primary": spec["primary"],
            "accent": spec["accent"],
            "glb_file": f"{spec['id']}.glb",
            "glb_bytes": verified["glb_bytes"],
            "glb_kb": verified["glb_kb"],
            "gltf_magic_ok": verified["gltf_magic_ok"],
            "tris": verified["tris"],
            "bones": verified["bones"],
            "materials": verified["materials"],
            "clips": {
                cname: {
                    "frames": clip_meta[cname]["frames"],
                    "duration_ms": verified["exported_clips_ms"][cname],
                }
                for cname in expected_clips
            },
        })
        print(
            f"[OK] {spec['id']:10s} | {verified['tris']:3d} tris | "
            f"{verified['bones']:2d} bones | {verified['glb_kb']:5.1f} KB | "
            f"max clip {max(verified['exported_clips_ms'].values()):.1f} ms"
        )

    contact_sheet_path = os.path.join(args.out_dir, "blender-3d-contact-sheet.png")
    clear_scene()
    compose_contact_sheet(records, tile_paths, contact_sheet_path)

    # Clean up temporary per-tile PNGs so output dir stays crisp
    for tp in tile_paths:
        if os.path.exists(tp):
            os.remove(tp)

    total_bytes = sum(r["glb_bytes"] for r in records)
    manifest = {
        "pipeline": "math138-procedural-blender-3d",
        "blender_version": bpy.app.version_string,
        "fps": FPS,
        "budget": {
            "max_tris": MAX_TRIS,
            "max_glb_kb": MAX_GLB_BYTES // 1024,
            "max_clip_ms": int(MAX_CLIP_SEC * 1000),
        },
        "out_dir": args.out_dir,
        "contact_sheet": contact_sheet_path,
        "fighter_count": len(records),
        "total_glb_bytes": total_bytes,
        "total_glb_kb": round(total_bytes / 1024.0, 1),
        "build_seconds": round(time.time() - t0, 2),
        "fighters": records,
    }

    with open(args.manifest, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")

    print(
        f"[DONE] {len(records)} fighters built in {manifest['build_seconds']}s | "
        f"total {manifest['total_glb_kb']} KB | contact sheet: {contact_sheet_path}"
    )


if __name__ == "__main__":
    main()
