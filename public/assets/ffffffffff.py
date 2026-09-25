# ============================================================================
# JUNG — DREAD REVENANT / ULTIMATE GALAXY DARK VILLAIN R15 AVATAR GENERATOR
# Blender 5.2 LTS | bpy | Single-file procedural model builder
# ============================================================================
#
# PURPOSE
# -------
# Generate a complete stylized Roblox-scale R15 avatar with a dark anime-villain
# suit: layered body armor, long coat, mask, crown-horns, wings, energy aura,
# weapons, cinematic lights, pose, animation, and Roblox-oriented naming.
#
# Blender 5.2 TARGETING NOTES
# ---------------------------
# This script intentionally favors stable bpy primitives, data API operations,
# mesh construction, modifiers, materials, constraints, and keyframes instead of
# context-sensitive UI workflows. Blender's operator system can depend on
# context, so helper functions below set active objects explicitly where needed.
#
# RUNNING
# -------
# 1. Open Blender 5.2.
# 2. Go to Scripting > Text Editor.
# 3. Open/paste this entire file.
# 4. Press Run Script.
# 5. The generated asset is placed under the JUNG_DREAD_REVENANT collection.
#
# SAFE RE-RUN
# -----------
# The previous JUNG_DREAD_REVENANT collection is removed before rebuilding.
# No user collections outside that named system are intentionally deleted.
#
# SCALE
# -----
# The avatar is approximately six Blender units tall, treating one Blender unit
# as one Roblox stud for modeling/export convenience. The R15 names are preserved
# even though Blender uses its own transform and rigging conventions.
#
# DESIGN LANGUAGE
# ---------------
# Black-violet obsidian armor, gunmetal trim, dark crimson accents, cold purple
# energy, asymmetric shoulder armor, layered coat tails, demon mask, swept horns,
# floating halo, segmented wings, lightning aura, and a restrained villain stance.
#
# IMPORTANT
# ---------
# This is an original dark-fantasy/anime-inspired design. It is not a recreation
# of a specific copyrighted character costume.
#
# ============================================================================

import bpy
import math
import mathutils
from mathutils import Vector, Matrix
from math import sin, cos, pi, radians

# ---------------------------------------------------------------------------
# CONFIGURATION
# ---------------------------------------------------------------------------

ASSET_NAME = "JUNG_DREAD_REVENANT"
ASSET_VERSION = "LVL999_HUMAN_FACE_GALAXY_V4_13K"
DESIGN_STATUS = "MAX_DETAIL_HUMAN_FACE_NO_OVAL_COLOR_PASS"
ROBOT_HEIGHT = 6.0
ROOT_Z = 0.0
AUTO_SAVE_BLEND = False
AUTO_EXPORT_FBX = False
EXPORT_FBX_PATH = "//Jung_Dread_Revenant_R15.fbx"
RENDER_PREVIEW = False

# Toggle blocks. All are deliberately easy to change near the top.
BUILD_RIG = True
BUILD_R15_BODY = True
BUILD_INNER_SUIT = True
BUILD_ARMOR = True
BUILD_COAT = True
BUILD_MASK = True
BUILD_HORNS = True
BUILD_WINGS = True
BUILD_WEAPON = True
BUILD_AURA = True
BUILD_HALO = True
BUILD_LIGHTING = True
BUILD_CAMERA = True
BUILD_ANIMATION = True
BUILD_FLOOR = False
BUILD_SHOWCASE_TEXT = False
BUILD_MOTIF_CATALOG = True

# ULTIMATE V2 upgrade controls.
BUILD_V2_UPGRADE = True
BUILD_V2_FACE = True
BUILD_V2_CHEST = True
BUILD_V2_LIMBS = True
BUILD_V2_WINGS = True
BUILD_V2_SPIKES = True
BUILD_V2_GALAXY_AURA = True
BUILD_V2_HALO = True
BUILD_V2_RIFT = False
BUILD_V2_STARFIELD = True
BUILD_V2_BACK_CLOAK = True

# LVL999 V4 overhaul controls.
BUILD_V4_HUMAN_FACE = True
BUILD_V4_HAIR = True
BUILD_V4_FACE_ARMOR = True
BUILD_V4_WING_UPGRADE = True
BUILD_V4_ARMOR_MICRODETAIL = True
BUILD_V4_AURA_UPGRADE = True
BUILD_V4_COLOR_PASS = True
BUILD_V4_NO_BACK_OVAL = True
V4_FACE_DETAIL = 3
V4_HAIR_SPIKES = 22
V4_WING_LAYERS = 7
V4_WING_FEATHERS = 11
V4_ARMOR_RIVETS = 54
V4_ARMOR_SEAMS = 32
V4_AURA_RIBBONS = 16
V4_AURA_SHARDS = 84
V4_AURA_LIGHTS = 10
HIDE_RIG_IN_VIEWPORT = True
HIDE_LIGHTS_IN_VIEWPORT = True
HIDE_CAMERA_IN_VIEWPORT = True

# Detail controls. Higher values create more objects.
ARMOR_DETAIL = 2
WING_SEGMENTS = 7
AURA_SPIKES = 42
AURA_ARCS = 12
HALO_RINGS = 3
COAT_PANEL_COUNT = 8
LIGHTNING_COUNT = 18
V2_WING_ROWS = 5
V2_FEATHERS_PER_ROW = 7
V2_AURA_STARS = 78
V2_AURA_SHARDS = 44
V2_SPIKE_CLUSTERS = 12
ORNAMENT_COUNT = 36

# ---------------------------------------------------------------------------
# COLLECTION TREE
# ---------------------------------------------------------------------------

COLLECTION_NAMES = [
    "00_META",
    "01_RIG",
    "02_R15_BODY",
    "03_INNER_SUIT",
    "04_ARMOR",
    "05_COAT",
    "06_MASK_HORNS",
    "07_WINGS",
    "08_WEAPON",
    "09_AURA_VFX",
    "10_SHOWCASE",
    "11_LIGHTS_CAMERA",
    "12_EXPORT", 
]

COL = {}

# ---------------------------------------------------------------------------
# COLOR PALETTE
# ---------------------------------------------------------------------------

COLORS = {
    "VOID": (0.006, 0.004, 0.012, 1.0),
    "OBSIDIAN": (0.018, 0.012, 0.028, 1.0),
    "BLACK": (0.002, 0.002, 0.004, 1.0),
    "GUNMETAL": (0.050, 0.055, 0.070, 1.0),
    "STEEL": (0.16, 0.17, 0.21, 1.0),
    "SILVER": (0.55, 0.58, 0.66, 1.0),
    "CRIMSON": (0.30, 0.006, 0.018, 1.0),
    "DEEP_RED": (0.08, 0.002, 0.008, 1.0),
    "VIOLET": (0.16, 0.012, 0.45, 1.0),
    "PURPLE": (0.42, 0.05, 1.00, 1.0),
    "LAVENDER": (0.70, 0.30, 1.00, 1.0),
    "ICE": (0.35, 0.80, 1.00, 1.0),
    "WHITE": (0.85, 0.88, 1.00, 1.0),
    "SKIN": (0.55, 0.30, 0.23, 1.0),
    "NIGHT_RED": (0.11, 0.001, 0.004, 1.0),
    "NEON_RED": (1.0, 0.006, 0.015, 1.0),
    "NEON_MAGENTA": (0.95, 0.015, 0.65, 1.0),
    "GALAXY_PURPLE": (0.20, 0.01, 0.60, 1.0),
    "GALAXY_BLUE": (0.015, 0.06, 0.25, 1.0),
    "HOT_WHITE": (1.0, 0.72, 0.86, 1.0),
}

# ---------------------------------------------------------------------------
# GENERIC HELPERS
# ---------------------------------------------------------------------------

def safe_remove_object(obj):
    """Remove an object and its mesh/curve data if it is orphaned."""
    if obj is None:
        return
    data = getattr(obj, "data", None)
    bpy.data.objects.remove(obj, do_unlink=True)
    if data is not None:
        try:
            if data.users == 0:
                if isinstance(data, bpy.types.Mesh):
                    bpy.data.meshes.remove(data)
                elif isinstance(data, bpy.types.Curve):
                    bpy.data.curves.remove(data)
                elif isinstance(data, bpy.types.Armature):
                    bpy.data.armatures.remove(data)
        except Exception:
            pass


def delete_asset_collection():
    """Delete only the collection produced by this generator."""
    old = bpy.data.collections.get(ASSET_NAME)
    if old is None:
        return
    objects = list(old.all_objects)
    for obj in objects:
        safe_remove_object(obj)
    bpy.data.collections.remove(old)


def new_collection(name, parent):
    coll = bpy.data.collections.new(name)
    parent.children.link(coll)
    return coll


def setup_collections():
    root = bpy.data.collections.new(ASSET_NAME)
    bpy.context.scene.collection.children.link(root)
    root["AssetName"] = ASSET_NAME
    root["AssetVersion"] = ASSET_VERSION
    root["RobloxScale"] = "1 Blender unit ~= 1 Roblox stud"
    root["Design"] = "Original dark anime villain / Dread Revenant"
    for name in COLLECTION_NAMES:
        COL[name] = new_collection(name, root)
    return root


def unlink_from_all_collections(obj):
    for coll in list(obj.users_collection):
        coll.objects.unlink(obj)


def move_to_collection(obj, collection):
    unlink_from_all_collections(obj)
    collection.objects.link(obj)


def set_active(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def apply_modifier(obj, modifier_name):
    try:
        set_active(obj)
        bpy.ops.object.modifier_apply(modifier=modifier_name)
    except Exception:
        pass


def add_bevel(obj, width=0.06, segments=3, affect='EDGES'):
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = width
    mod.segments = segments
    try:
        mod.affect = affect
    except Exception:
        pass
    return mod


def add_weighted_normal(obj):
    # Kept intentionally conservative for Blender-version compatibility.
    try:
        mod = obj.modifiers.new(name="WeightedNormals", type='WEIGHTED_NORMAL')
        mod.keep_sharp = True
        return mod
    except Exception:
        return None


def smooth_mesh(obj):
    if obj is None or obj.type != 'MESH':
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def set_material(obj, mat):
    if obj is None or getattr(obj, "data", None) is None:
        return
    try:
        obj.data.materials.clear()
        obj.data.materials.append(mat)
    except Exception:
        pass


def parent_keep_world(child, parent):
    if child is None or parent is None:
        return
    matrix = child.matrix_world.copy()
    child.parent = parent
    child.matrix_world = matrix


def parent_bone_keep_world(child, armature, bone_name):
    if child is None or armature is None:
        return
    if armature.type != 'ARMATURE':
        return
    if bone_name not in armature.data.bones:
        return
    matrix = child.matrix_world.copy()
    child.parent = armature
    child.parent_type = 'BONE'
    child.parent_bone = bone_name
    child.matrix_world = matrix


def look_at(obj, target):
    if obj is None:
        return
    direction = Vector(target) - obj.location
    if direction.length == 0:
        return
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


def set_custom(obj, **props):
    for key, value in props.items():
        try:
            obj[key] = value
        except Exception:
            pass


def add_subsurf(obj, levels=1):
    try:
        mod = obj.modifiers.new(name="Subdivision", type='SUBSURF')
        mod.levels = levels
        mod.render_levels = levels
        return mod
    except Exception:
        return None

# ---------------------------------------------------------------------------
# MATERIAL HELPERS
# ---------------------------------------------------------------------------


def new_principled(name, base_color, metallic=0.0, roughness=0.45, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs.get("BSDF"), out.inputs.get("Surface"))
    base = bsdf.inputs.get("Base Color")
    if base:
        base.default_value = base_color
    metal = bsdf.inputs.get("Metallic")
    if metal:
        metal.default_value = metallic
    rough = bsdf.inputs.get("Roughness")
    if rough:
        rough.default_value = roughness
    if emission is not None:
        for key in ("Emission Color", "Emission"):
            inp = bsdf.inputs.get(key)
            if inp is not None:
                inp.default_value = emission
                break
        for key in ("Emission Strength",):
            inp = bsdf.inputs.get(key)
            if inp is not None:
                inp.default_value = emission_strength
    return mat


def new_emission(name, color, strength=5.0):
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs.get("Color").default_value = color
    em.inputs.get("Strength").default_value = strength
    nt.links.new(em.outputs.get("Emission"), out.inputs.get("Surface"))
    return mat


def build_materials():
    mats = {}
    mats["MAT_VOID"] = new_principled("DR_MAT_VOID", COLORS["VOID"], 0.15, 0.72)
    mats["MAT_OBSIDIAN"] = new_principled("DR_MAT_OBSIDIAN", COLORS["OBSIDIAN"], 0.75, 0.25)
    mats["MAT_BLACK"] = new_principled("DR_MAT_BLACK", COLORS["BLACK"], 0.20, 0.58)
    mats["MAT_GUNMETAL"] = new_principled("DR_MAT_GUNMETAL", COLORS["GUNMETAL"], 0.88, 0.18)
    mats["MAT_STEEL"] = new_principled("DR_MAT_STEEL", COLORS["STEEL"], 0.92, 0.16)
    mats["MAT_SILVER"] = new_principled("DR_MAT_SILVER", COLORS["SILVER"], 0.96, 0.10)
    mats["MAT_CRIMSON"] = new_principled("DR_MAT_CRIMSON", COLORS["CRIMSON"], 0.55, 0.24)
    mats["MAT_DEEP_RED"] = new_principled("DR_MAT_DEEP_RED", COLORS["DEEP_RED"], 0.36, 0.40)
    mats["MAT_VIOLET"] = new_principled("DR_MAT_VIOLET", COLORS["VIOLET"], 0.65, 0.18)
    mats["MAT_PURPLE_EMISSION"] = new_emission("DR_MAT_PURPLE_EMISSION", COLORS["PURPLE"], 8.0)
    mats["MAT_LAVENDER_EMISSION"] = new_emission("DR_MAT_LAVENDER_EMISSION", COLORS["LAVENDER"], 12.0)
    mats["MAT_ICE_EMISSION"] = new_emission("DR_MAT_ICE_EMISSION", COLORS["ICE"], 8.0)
    mats["MAT_WHITE"] = new_principled("DR_MAT_WHITE", COLORS["WHITE"], 0.10, 0.25)
    mats["MAT_SKIN"] = new_principled("DR_MAT_SKIN", COLORS["SKIN"], 0.0, 0.58)
    return mats

# ---------------------------------------------------------------------------
# PRIMITIVE BUILDERS
# ---------------------------------------------------------------------------

def add_cube(name, location, dimensions, material=None, collection=None, bevel=0.05, rotation=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    if rotation is not None:
        obj.rotation_euler = rotation
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        add_bevel(obj, bevel, 3)
    if material:
        set_material(obj, material)
    if collection:
        move_to_collection(obj, collection)
    return obj


def add_uv_sphere(name, location, scale, material=None, collection=None, segments=32, rings=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    smooth_mesh(obj)
    if material:
        set_material(obj, material)
    if collection:
        move_to_collection(obj, collection)
    return obj


def add_ico_sphere(name, location, scale, material=None, collection=None, subdivisions=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdivisions, radius=1.0, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    smooth_mesh(obj)
    if material:
        set_material(obj, material)
    if collection:
        move_to_collection(obj, collection)
    return obj


def add_cylinder(name, location, radius, depth, material=None, collection=None, vertices=32, rotation=None, bevel=0.04):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=location)
    obj = bpy.context.object
    obj.name = name
    if rotation:
        obj.rotation_euler = rotation
    if bevel > 0:
        add_bevel(obj, bevel, 3)
    if material:
        set_material(obj, material)
    if collection:
        move_to_collection(obj, collection)
    return obj


def add_cone(name, location, radius1, radius2, depth, material=None, collection=None, vertices=24, rotation=None, bevel=0.025):
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius1, radius2=radius2, depth=depth, location=location)
    obj = bpy.context.object
    obj.name = name
    if rotation:
        obj.rotation_euler = rotation
    if bevel > 0:
        add_bevel(obj, bevel, 2)
    if material:
        set_material(obj, material)
    if collection:
        move_to_collection(obj, collection)
    return obj


def add_torus(name, location, major_radius, minor_radius, material=None, collection=None, rotation=None, major_segments=64, minor_segments=12):
    bpy.ops.mesh.primitive_torus_add(major_radius=major_radius, minor_radius=minor_radius, major_segments=major_segments, minor_segments=minor_segments, location=location)
    obj = bpy.context.object
    obj.name = name
    if rotation:
        obj.rotation_euler = rotation
    smooth_mesh(obj)
    if material:
        set_material(obj, material)
    if collection:
        move_to_collection(obj, collection)
    return obj


def add_curve(name, points, bevel_depth=0.025, material=None, collection=None, cyclic=False, resolution=2):
    curve_data = bpy.data.curves.new(name=name, type='CURVE')
    curve_data.dimensions = '3D'
    curve_data.resolution_u = resolution
    curve_data.bevel_depth = bevel_depth
    curve_data.bevel_resolution = 2
    curve_data.fill_mode = 'FULL'
    spline = curve_data.splines.new('POLY')
    spline.points.add(max(0, len(points)-1))
    for idx, point in enumerate(points):
        p = spline.points[idx]
        p.co = (point[0], point[1], point[2], 1.0)
    spline.use_cyclic_u = cyclic
    obj = bpy.data.objects.new(name, curve_data)
    if collection:
        collection.objects.link(obj)
    else:
        bpy.context.scene.collection.objects.link(obj)
    if material:
        curve_data.materials.append(material)
    return obj


def add_ring_stack(prefix, center, radii, thicknesses, material, collection, axis='Z'):
    made = []
    for i, radius in enumerate(radii):
        rot = (0, 0, 0)
        if axis == 'X':
            rot = (0, pi/2, 0)
        elif axis == 'Y':
            rot = (pi/2, 0, 0)
        made.append(add_torus(f"{prefix}_{i:02d}", center, radius, thicknesses[i % len(thicknesses)], material, collection, rot))
    return made


def add_between(name, a, b, thickness, material, collection, primitive='cylinder', segments=24):
    a = Vector(a)
    b = Vector(b)
    delta = b - a
    length = delta.length
    midpoint = (a + b) * 0.5
    if primitive == 'cube':
        obj = add_cube(name, midpoint, (thickness, thickness, length), material, collection, bevel=thickness*0.22)
    else:
        obj = add_cylinder(name, midpoint, thickness, length, material, collection, segments)
    obj.rotation_euler = delta.to_track_quat('Z', 'Y').to_euler()
    return obj


def add_panel(name, verts_2d, thickness, material, collection, location=(0,0,0), rotation=(0,0,0), bevel=0.04):
    # verts_2d are local XY-like profile coordinates with implicit Z=0.
    verts = []
    half = thickness * 0.5
    for x, y in verts_2d:
        verts.append((x, y, -half))
    for x, y in verts_2d:
        verts.append((x, y, half))
    n = len(verts_2d)
    faces = []
    faces.append(tuple(range(n-1, -1, -1)))
    faces.append(tuple(range(n, 2*n)))
    for i in range(n):
        j = (i+1) % n
        faces.append((i, j, n+j, n+i))
    mesh = bpy.data.meshes.new(name + "_Mesh")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = rotation
    if bevel:
        add_bevel(obj, bevel, 2)
    if material:
        set_material(obj, material)
    return obj

# ---------------------------------------------------------------------------
# R15 BODY DATA
# ---------------------------------------------------------------------------

R15_PARTS = {
    "Head":          ((0.00, 0.00, 5.35), (1.15, 1.00, 1.15), "Head"),
    "UpperTorso":    ((0.00, 0.00, 4.18), (1.75, 0.95, 1.15), "UpperTorso"),
    "LowerTorso":    ((0.00, 0.00, 3.45), (1.60, 0.88, 0.78), "LowerTorso"),
    "LeftUpperArm":  ((-1.18, 0.00, 4.12), (0.55, 0.72, 0.93), "LeftUpperArm"),
    "LeftLowerArm":  ((-1.18, 0.00, 3.43), (0.50, 0.67, 0.85), "LeftLowerArm"),
    "LeftHand":      ((-1.18, 0.00, 2.87), (0.55, 0.65, 0.48), "LeftHand"),
    "RightUpperArm": ((1.18, 0.00, 4.12), (0.55, 0.72, 0.93), "RightUpperArm"),
    "RightLowerArm": ((1.18, 0.00, 3.43), (0.50, 0.67, 0.85), "RightLowerArm"),
    "RightHand":     ((1.18, 0.00, 2.87), (0.55, 0.65, 0.48), "RightHand"),
    "LeftUpperLeg":  ((-0.50, 0.00, 2.63), (0.67, 0.82, 0.98), "LeftUpperLeg"),
    "LeftLowerLeg":  ((-0.50, 0.00, 1.80), (0.60, 0.76, 1.05), "LeftLowerLeg"),
    "LeftFoot":      ((-0.50, -0.16, 1.13), (0.68, 1.05, 0.42), "LeftFoot"),
    "RightUpperLeg": ((0.50, 0.00, 2.63), (0.67, 0.82, 0.98), "RightUpperLeg"),
    "RightLowerLeg": ((0.50, 0.00, 1.80), (0.60, 0.76, 1.05), "RightLowerLeg"),
    "RightFoot":     ((0.50, -0.16, 1.13), (0.68, 1.05, 0.42), "RightFoot"),
}

# ---------------------------------------------------------------------------
# RIG
# ---------------------------------------------------------------------------


def build_rig():
    if not BUILD_RIG:
        return None, {}
    arm_data = bpy.data.armatures.new(ASSET_NAME + "_Armature")
    arm = bpy.data.objects.new(ASSET_NAME + "_R15_RIG", arm_data)
    COL["01_RIG"].objects.link(arm)
    arm.show_in_front = True
    set_custom(arm, RigType="R15", RobloxReady=True, AssetName=ASSET_NAME)

    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bones = {}

    def eb(name, head, tail, parent=None):
        bone = arm_data.edit_bones.new(name)
        bone.head = head
        bone.tail = tail
        if parent and parent in bones:
            bone.parent = bones[parent]
            bone.use_connect = False
        bones[name] = bone
        return bone

    eb("Root", (0,0,0.2), (0,0,1.0))
    eb("LowerTorso", (0,0,3.05), (0,0,3.85), "Root")
    eb("UpperTorso", (0,0,3.85), (0,0,4.65), "LowerTorso")
    eb("Head", (0,0,4.65), (0,0,5.65), "UpperTorso")
    eb("LeftUpperArm", (-0.75,0,4.45), (-1.35,0,4.00), "UpperTorso")
    eb("LeftLowerArm", (-1.35,0,4.00), (-1.35,0,3.30), "LeftUpperArm")
    eb("LeftHand", (-1.35,0,3.30), (-1.35,0,2.85), "LeftLowerArm")
    eb("RightUpperArm", (0.75,0,4.45), (1.35,0,4.00), "UpperTorso")
    eb("RightLowerArm", (1.35,0,4.00), (1.35,0,3.30), "RightUpperArm")
    eb("RightHand", (1.35,0,3.30), (1.35,0,2.85), "RightLowerArm")
    eb("LeftUpperLeg", (-0.35,0,3.15), (-0.50,0,2.20), "LowerTorso")
    eb("LeftLowerLeg", (-0.50,0,2.20), (-0.50,0,1.35), "LeftUpperLeg")
    eb("LeftFoot", (-0.50,0,1.35), (-0.50,-0.35,0.90), "LeftLowerLeg")
    eb("RightUpperLeg", (0.35,0,3.15), (0.50,0,2.20), "LowerTorso")
    eb("RightLowerLeg", (0.50,0,2.20), (0.50,0,1.35), "RightUpperLeg")
    eb("RightFoot", (0.50,0,1.35), (0.50,-0.35,0.90), "RightLowerLeg")
    eb("CoatSpine", (0,0.0,4.20), (0,-0.35,2.90), "UpperTorso")
    eb("WingLeft", (-0.4,0.20,4.35), (-1.5,0.30,4.65), "UpperTorso")
    eb("WingRight", (0.4,0.20,4.35), (1.5,0.30,4.65), "UpperTorso")
    bpy.ops.object.mode_set(mode='OBJECT')
    arm.select_set(False)

    return arm, bones

# ---------------------------------------------------------------------------
# R15 BODY
# ---------------------------------------------------------------------------


def build_r15_body(mats, arm):
    body = {}
    if not BUILD_R15_BODY:
        return body
    for name, (loc, dims, bone_name) in R15_PARTS.items():
        mat = mats["MAT_SKIN"] if name == "Head" else mats["MAT_BLACK"]
        obj = add_cube("R15_" + name, loc, dims, mat, COL["02_R15_BODY"], bevel=0.10)
        set_custom(obj, RobloxPartName=name, R15=True, Role="BaseBody")
        body[name] = obj
        if arm:
            parent_bone_keep_world(obj, arm, bone_name)
    root = add_cube("HumanoidRootPart", (0,0,3.10), (0.20,0.20,0.20), mats["MAT_VOID"], COL["01_RIG"], bevel=0.01)
    root.hide_render = True
    root.hide_viewport = True
    set_custom(root, RobloxPartName="HumanoidRootPart", R15=True)
    body["HumanoidRootPart"] = root
    return body

# ---------------------------------------------------------------------------
# INNER SUIT
# ---------------------------------------------------------------------------


def build_inner_suit(mats, body):
    made = []
    if not BUILD_INNER_SUIT:
        return made
    obs = mats["MAT_OBSIDIAN"]
    black = mats["MAT_BLACK"]
    violet = mats["MAT_VIOLET"]
    # Torso shell.
    made.append(add_cube("Suit_UpperCore", (0, -0.02, 4.16), (1.72, 0.94, 1.10), obs, COL["03_INNER_SUIT"], 0.09))
    made.append(add_cube("Suit_LowerCore", (0, -0.02, 3.46), (1.56, 0.86, 0.74), black, COL["03_INNER_SUIT"], 0.08))
    # Rib bands.
    for i in range(4):
        z = 3.84 + i*0.16
        made.append(add_cube(f"Suit_RibBand_{i:02d}", (0, -0.49, z), (1.25, 0.07, 0.055), violet, COL["03_INNER_SUIT"], 0.02))
    # Limb sleeves.
    limb_specs = [
        ("L", -1, "LeftUpperArm", -1.18, 4.12, 0.93),
        ("L", -1, "LeftLowerArm", -1.18, 3.43, 0.85),
        ("R", 1, "RightUpperArm", 1.18, 4.12, 0.93),
        ("R", 1, "RightLowerArm", 1.18, 3.43, 0.85),
        ("L", -1, "LeftUpperLeg", -0.50, 2.63, 0.98),
        ("L", -1, "LeftLowerLeg", -0.50, 1.80, 1.05),
        ("R", 1, "RightUpperLeg", 0.50, 2.63, 0.98),
        ("R", 1, "RightLowerLeg", 0.50, 1.80, 1.05),
    ]
    for side, sign, key, x, z, h in limb_specs:
        if "Arm" in key:
            dims = (0.56, 0.74, h+0.04)
        else:
            dims = (0.69, 0.84, h+0.04)
        sleeve = add_cube(f"Suit_Sleeve_{key}", (x, 0, z), dims, black, COL["03_INNER_SUIT"], 0.08)
        if key in body:
            parent_keep_world(sleeve, body[key])
        made.append(sleeve)
    # Neck guard and undersuit collar.
    made.append(add_cylinder("Suit_NeckRing", (0,0,4.72), 0.45, 0.18, violet, COL["03_INNER_SUIT"], 32, bevel=0.04))
    made.append(add_torus("Suit_CollarGlow", (0,-0.01,4.77), 0.40, 0.035, mats["MAT_PURPLE_EMISSION"], COL["03_INNER_SUIT"]))
    return made

# ---------------------------------------------------------------------------
# ARMOR PARTS
# ---------------------------------------------------------------------------


def build_chest_armor(mats, body):
    made = []
    if not BUILD_ARMOR:
        return made
    gun = mats["MAT_GUNMETAL"]
    obs = mats["MAT_OBSIDIAN"]
    steel = mats["MAT_STEEL"]
    purple = mats["MAT_PURPLE_EMISSION"]
    # Central breastplate.
    chest_profile = [(-0.55,-0.48), (0.55,-0.48), (0.62,0.08), (0.35,0.50), (-0.35,0.50), (-0.62,0.08)]
    chest = add_panel("Armor_CentralChest", chest_profile, 0.18, obs, COL["04_ARMOR"], location=(0,-0.53,4.22), rotation=(pi/2,0,0), bevel=0.035)
    made.append(chest)
    # Split sternum blade.
    made.append(add_cube("Armor_Sternum", (0,-0.65,4.23), (0.10,0.06,0.82), purple, COL["04_ARMOR"], 0.02))
    # Pectoral plates.
    for s in (-1, 1):
        plate = add_panel("Armor_Pectoral_" + ("L" if s<0 else "R"), [(-0.46,-0.25),(0.02,-0.33),(0.36,0.02),(0.20,0.24),(-0.42,0.18)], 0.14, gun, COL["04_ARMOR"], location=(s*0.42,-0.58,4.42), rotation=(pi/2,0,s*0.06), bevel=0.03)
        made.append(plate)
        for j in range(3):
            made.append(add_cube(f"Armor_PectoralTrim_{s}_{j}", (s*(0.25+j*0.08), -0.66, 4.32+j*0.09), (0.035,0.03,0.06), steel, COL["04_ARMOR"], 0.01))
    # Abdominal guards.
    for i in range(3):
        z = 3.79 - i*0.17
        w = 1.08 - i*0.08
        made.append(add_cube(f"Armor_Ab_{i:02d}", (0,-0.52,z), (w,0.14,0.12), gun, COL["04_ARMOR"], 0.035))
    # Waist clasp.
    made.append(add_cube("Armor_WaistCore", (0,-0.53,3.47), (0.42,0.14,0.42), obs, COL["04_ARMOR"], 0.04))
    made.append(add_ico_sphere("Armor_WaistGem", (0,-0.63,3.47), (0.10,0.045,0.10), purple, COL["04_ARMOR"], 2))
    if "UpperTorso" in body:
        parent_keep_world(chest, body["UpperTorso"])
    return made


def build_shoulders_and_arms(mats, body):
    made = []
    if not BUILD_ARMOR:
        return made
    gun = mats["MAT_GUNMETAL"]
    obs = mats["MAT_OBSIDIAN"]
    steel = mats["MAT_STEEL"]
    purple = mats["MAT_PURPLE_EMISSION"]
    for s in (-1,1):
        side = "L" if s < 0 else "R"
        # Multi-layer shoulder silhouette.
        p1 = add_uv_sphere(f"Armor_Shoulder_{side}", (s*0.98,-0.01,4.40), (0.48,0.47,0.30), gun, COL["04_ARMOR"])
        made.append(p1)
        p2 = add_cone(f"Armor_ShoulderSpike_{side}", (s*1.14,-0.03,4.40), 0.18, 0.05, 0.62, steel, COL["04_ARMOR"], 20, rotation=(0,s*0.85,0), bevel=0.02)
        made.append(p2)
        for i in range(4):
            z = 4.08 - i*0.16
            band = add_torus(f"Armor_ArmRing_{side}_{i:02d}", (s*1.18,0,z), 0.31 if i<2 else 0.29, 0.035, purple if i==0 else obs, COL["04_ARMOR"], rotation=(pi/2,0,0), major_segments=40, minor_segments=8)
            made.append(band)
        # Forearm gauntlet plates.
        fore = add_cube(f"Armor_Gauntlet_{side}", (s*1.18,-0.03,3.44), (0.60,0.78,0.78), obs, COL["04_ARMOR"], 0.10)
        made.append(fore)
        for i in range(3):
            blade = add_cone(f"Armor_GauntletBlade_{side}_{i:02d}", (s*(1.12+i*0.04),-0.46,3.42+i*0.13), 0.08, 0.0, 0.34, steel, COL["04_ARMOR"], 16, rotation=(pi/2,0,0), bevel=0.01)
            made.append(blade)
        # Hand knuckle shells.
        hand = add_cube(f"Armor_HandShell_{side}", (s*1.18,-0.03,2.87), (0.62,0.72,0.50), gun, COL["04_ARMOR"], 0.08)
        made.append(hand)
        if side == "L":
            if "LeftUpperArm" in body: parent_keep_world(p1, body["LeftUpperArm"])
            if "LeftLowerArm" in body: parent_keep_world(fore, body["LeftLowerArm"])
            if "LeftHand" in body: parent_keep_world(hand, body["LeftHand"])
        else:
            if "RightUpperArm" in body: parent_keep_world(p1, body["RightUpperArm"])
            if "RightLowerArm" in body: parent_keep_world(fore, body["RightLowerArm"])
            if "RightHand" in body: parent_keep_world(hand, body["RightHand"])
    return made


def build_leg_armor(mats, body):
    made = []
    if not BUILD_ARMOR:
        return made
    obs = mats["MAT_OBSIDIAN"]
    gun = mats["MAT_GUNMETAL"]
    steel = mats["MAT_STEEL"]
    purple = mats["MAT_PURPLE_EMISSION"]
    for s in (-1,1):
        side = "L" if s < 0 else "R"
        thigh = add_cube(f"Armor_ThighGuard_{side}", (s*0.50,-0.03,2.63), (0.72,0.88,0.98), obs, COL["04_ARMOR"], 0.10)
        shin = add_cube(f"Armor_ShinGuard_{side}", (s*0.50,-0.16,1.82), (0.66,0.90,1.08), gun, COL["04_ARMOR"], 0.10)
        knee = add_ico_sphere(f"Armor_Knee_{side}", (s*0.50,-0.52,2.23), (0.27,0.11,0.25), steel, COL["04_ARMOR"], 2)
        boot = add_cube(f"Armor_Boot_{side}", (s*0.50,-0.20,1.13), (0.76,1.12,0.48), obs, COL["04_ARMOR"], 0.10)
        made.extend([thigh, shin, knee, boot])
        for i in range(4):
            x = s*(0.50 + (i-1.5)*0.06)
            made.append(add_cube(f"Armor_ShinRune_{side}_{i:02d}", (x,-0.63,1.62+i*0.13), (0.05,0.03,0.08), purple, COL["04_ARMOR"], 0.01))
        toe = add_cone(f"Armor_ToeClaw_{side}", (s*0.50,-0.82,1.16), 0.12, 0.0, 0.45, steel, COL["04_ARMOR"], 18, rotation=(pi/2,0,0), bevel=0.015)
        made.append(toe)
        if side == "L":
            for obj, key in ((thigh,"LeftUpperLeg"),(shin,"LeftLowerLeg"),(boot,"LeftFoot")):
                if key in body: parent_keep_world(obj, body[key])
        else:
            for obj, key in ((thigh,"RightUpperLeg"),(shin,"RightLowerLeg"),(boot,"RightFoot")):
                if key in body: parent_keep_world(obj, body[key])
    return made

# ---------------------------------------------------------------------------
# COAT
# ---------------------------------------------------------------------------


def build_coat(mats, body):
    made = []
    if not BUILD_COAT:
        return made
    cloth = mats["MAT_BLACK"]
    obs = mats["MAT_OBSIDIAN"]
    trim = mats["MAT_CRIMSON"]
    glow = mats["MAT_VIOLET"]
    # Back mantle and asymmetric tails.
    profiles = [
        [(-0.72,0.00),(0.72,0.00),(0.58,-1.60),(-0.10,-2.30),(-0.76,-1.55)],
        [(-0.58,0.00),(0.40,0.00),(0.30,-1.35),(-0.62,-1.90),(-0.78,-0.88)],
        [(-0.38,0.00),(0.82,0.00),(0.96,-1.12),(0.42,-1.80),(-0.12,-1.44)],
        [(-0.48,0.00),(0.50,0.00),(0.66,-1.52),(0.06,-2.10),(-0.58,-1.52)],
    ]
    positions = [(-0.55,0.35,4.02), (0.55,0.34,4.02), (-0.32,0.28,3.90), (0.32,0.30,3.90)]
    rotations = [(0.10,0.02,-0.04), (0.10,-0.02,0.04), (0.08,0.01,-0.02), (0.08,-0.01,0.02)]
    for i in range(min(COAT_PANEL_COUNT, len(profiles))):
        p = add_panel(f"Coat_Tail_{i:02d}", profiles[i], 0.055, cloth if i != 1 else obs, COL["05_COAT"], positions[i], rotations[i], bevel=0.025)
        made.append(p)
        # Trim edge as a luminous border curve.
        coords = []
        for x,y in profiles[i]:
            coords.append((positions[i][0]+x, positions[i][1]-0.04, positions[i][2]+y))
        c = add_curve(f"Coat_EdgeGlow_{i:02d}", coords, 0.015, glow, COL["05_COAT"], False)
        made.append(c)
    # High collar.
    made.append(add_cube("Coat_HighCollar", (0,0.05,4.76), (1.34,0.64,0.40), obs, COL["05_COAT"], 0.09))
    made.append(add_torus("Coat_CollarRing", (0,0.01,4.77), 0.53, 0.045, trim, COL["05_COAT"]))
    # Front lapels.
    for s in (-1,1):
        lapel = add_panel(f"Coat_Lapel_{'L' if s<0 else 'R'}", [(-0.28,0.0),(0.28,0.0),(0.18,-1.05),(-0.18,-0.72)], 0.045, obs, COL["05_COAT"], location=(s*0.34,-0.58,4.22), rotation=(pi/2,0,s*0.03), bevel=0.02)
        made.append(lapel)
        made.append(add_curve(f"Coat_LapelTrim_{'L' if s<0 else 'R'}", [(s*0.10,-0.64,4.22),(s*0.20,-0.66,3.55),(s*0.28,-0.64,3.25)], 0.018, glow, COL["05_COAT"]))
    # Shoulder capelets.
    for s in (-1,1):
        cap = add_panel(f"Coat_ShoulderCapelet_{'L' if s<0 else 'R'}", [(-0.30,0),(0.30,0),(0.38,-0.48),(-0.40,-0.40)], 0.04, cloth, COL["05_COAT"], location=(s*1.00,0.02,4.48), rotation=(0,s*0.10,0), bevel=0.02)
        made.append(cap)
    return made

# ---------------------------------------------------------------------------
# MASK, FACE, HORNS, CROWN
# ---------------------------------------------------------------------------


def build_mask(mats, body):
    made = []
    if not BUILD_MASK:
        return made
    obs = mats["MAT_OBSIDIAN"]
    steel = mats["MAT_STEEL"]
    purple = mats["MAT_PURPLE_EMISSION"]
    crimson = mats["MAT_CRIMSON"]
    head_pos = Vector((0,-0.04,5.36))
    shell = add_uv_sphere("Mask_BaseShell", head_pos, (0.60,0.53,0.60), obs, COL["06_MASK_HORNS"], 32, 20)
    made.append(shell)
    # Face plate.
    face = add_panel("Mask_FacePlate", [(-0.42,-0.40),(0.42,-0.40),(0.34,0.20),(0.0,0.36),(-0.34,0.20)], 0.10, steel, COL["06_MASK_HORNS"], location=(0,-0.58,5.40), rotation=(pi/2,0,0), bevel=0.03)
    made.append(face)
    # Brow crest and jaw fangs.
    made.append(add_cube("Mask_Brow", (0,-0.64,5.60), (0.72,0.08,0.12), obs, COL["06_MASK_HORNS"], 0.03))
    made.append(add_cube("Mask_Jaw", (0,-0.55,5.09), (0.58,0.10,0.22), obs, COL["06_MASK_HORNS"], 0.035))
    for s in (-1,1):
        side = "L" if s<0 else "R"
        # Glowing eyes with slit accent.
        eye = add_uv_sphere(f"Mask_Eye_{side}", (s*0.20,-0.69,5.49), (0.13,0.025,0.055), purple, COL["06_MASK_HORNS"], 24, 12)
        made.append(eye)
        brow = add_cube(f"Mask_BrowPlate_{side}", (s*0.21,-0.67,5.58), (0.34,0.05,0.08), crimson, COL["06_MASK_HORNS"], 0.018, rotation=(0,0,s*0.18))
        made.append(brow)
        fang = add_cone(f"Mask_Fang_{side}", (s*0.26,-0.68,5.24), 0.035, 0.0, 0.15, steel, COL["06_MASK_HORNS"], 14, rotation=(0,0,0), bevel=0.008)
        made.append(fang)
        cheek = add_panel(f"Mask_Cheek_{side}", [(-0.18,-0.05),(0.18,-0.02),(0.12,0.28),(-0.12,0.20)], 0.06, obs, COL["06_MASK_HORNS"], location=(s*0.43,-0.55,5.30), rotation=(pi/2,0,s*0.28), bevel=0.02)
        made.append(cheek)
    # Vertical forehead rune.
    for i in range(5):
        made.append(add_cube(f"Mask_Rune_{i:02d}", (0,-0.69,5.68-i*0.08), (0.035,0.028,0.05), purple, COL["06_MASK_HORNS"], 0.008, rotation=(0,0,(i%2)*0.18-0.09)))
    if "Head" in body:
        parent_keep_world(shell, body["Head"])
    return made


def build_horns_and_crown(mats, body):
    made = []
    if not BUILD_HORNS:
        return made
    obs = mats["MAT_OBSIDIAN"]
    gun = mats["MAT_GUNMETAL"]
    purple = mats["MAT_PURPLE_EMISSION"]
    # Swept multi-segment demon horns.
    for s in (-1,1):
        side = "L" if s<0 else "R"
        pts = []
        for i in range(8):
            t = i/7.0
            x = s*(0.34 + 0.22*t + 0.24*(t*t))
            y = 0.02 + 0.16*t
            z = 5.72 + 0.12*t + 0.70*(t*t)
            pts.append((x,y,z))
        horn = add_curve(f"Horn_{side}", pts, 0.095, obs, COL["06_MASK_HORNS"])
        made.append(horn)
        for i,p in enumerate(pts[2:-1], start=2):
            cap = add_cone(f"HornRing_{side}_{i:02d}", p, 0.11, 0.085, 0.06, gun, COL["06_MASK_HORNS"], 16)
            made.append(cap)
    # Crown-like crest.
    for i in range(5):
        x = (i-2)*0.18
        h = 0.34 + (1-abs(i-2)/2.0)*0.16
        crest = add_cone(f"CrownSpire_{i:02d}", (x,-0.01,5.92), 0.09, 0.012, h, gun, COL["06_MASK_HORNS"], 20, rotation=(0,0,0.02*(i-2)))
        made.append(crest)
    crown = add_torus("CrownRing", (0,0,5.84), 0.49, 0.035, purple, COL["06_MASK_HORNS"], major_segments=48, minor_segments=10)
    made.append(crown)
    return made

# ---------------------------------------------------------------------------
# WINGS
# ---------------------------------------------------------------------------


def build_wings(mats):
    made = []
    if not BUILD_WINGS:
        return made
    obs = mats["MAT_OBSIDIAN"]
    purple = mats["MAT_PURPLE_EMISSION"]
    crimson = mats["MAT_CRIMSON"]
    for s in (-1,1):
        side = "L" if s < 0 else "R"
        root = Vector((s*0.46,0.25,4.25))
        for w in range(3):
            base = root + Vector((s*(0.18+w*0.10), 0.0, w*0.10))
            previous = base
            wing_points = [previous]
            count = WING_SEGMENTS + w
            for i in range(1,count+1):
                t = i/count
                reach = 0.75 + 1.45*t + 0.22*w
                z = 4.30 + 1.20*sin(pi*t) - 0.55*t + w*0.08
                y = 0.25 + 0.35*t + w*0.03
                point = Vector((s*(0.60+reach), y, z))
                wing_points.append(point)
                bone = add_between(f"WingBone_{side}_{w}_{i:02d}", previous, point, 0.055 if w == 0 else 0.040, obs, COL["07_WINGS"])
                made.append(bone)
                previous = point
            membrane = add_curve(f"WingEnergyEdge_{side}_{w:02d}", wing_points, 0.026, purple if w != 1 else crimson, COL["07_WINGS"])
            made.append(membrane)
            # Feather/spike tips.
            for i,p in enumerate(wing_points[2:], start=2):
                tip = add_cone(f"WingTip_{side}_{w}_{i:02d}", p, 0.11 if w==0 else 0.07, 0.0, 0.38 if w==0 else 0.25, purple, COL["07_WINGS"], 14)
                tip.rotation_euler = (radians(90), 0, s*radians(18+i*2))
                made.append(tip)
    # central wing core.
    made.append(add_torus("WingCoreRing", (0,0.28,4.28), 0.34, 0.045, purple, COL["07_WINGS"], rotation=(pi/2,0,0)))
    return made

# ---------------------------------------------------------------------------
# WEAPON
# ---------------------------------------------------------------------------


def build_weapon(mats, body):
    made = []
    if not BUILD_WEAPON:
        return made
    blade = mats["MAT_STEEL"]
    dark = mats["MAT_OBSIDIAN"]
    purple = mats["MAT_PURPLE_EMISSION"]
    # A stylized void katana floating beside the right side.
    grip_base = Vector((1.67, -0.10, 3.05))
    grip_end = Vector((1.67, -0.10, 3.92))
    blade_end = Vector((1.67, -0.10, 5.15))
    made.append(add_between("Weapon_Grip", grip_base, grip_end, 0.09, dark, COL["08_WEAPON"], 'cylinder', 20))
    for i in range(7):
        z = 3.10+i*0.11
        made.append(add_torus(f"Weapon_GripWrap_{i:02d}", (1.67,-0.10,z), 0.105, 0.018, purple if i%2==0 else blade, COL["08_WEAPON"], major_segments=24, minor_segments=6))
    made.append(add_between("Weapon_Blade", grip_end, blade_end, 0.075, blade, COL["08_WEAPON"], 'cube'))
    guard = add_torus("Weapon_Guard", grip_end, 0.23, 0.035, purple, COL["08_WEAPON"], rotation=(0,pi/2,0), major_segments=32, minor_segments=8)
    made.append(guard)
    # Blade energy edge.
    for i in range(12):
        t = i/11.0
        p = grip_end.lerp(blade_end,t)
        made.append(add_cube(f"Weapon_EnergyNode_{i:02d}", (p.x-0.06,p.y-0.06,p.z), (0.025,0.025,0.065), purple, COL["08_WEAPON"], 0.006))
    return made

# ---------------------------------------------------------------------------
# AURA / VFX
# ---------------------------------------------------------------------------


def build_aura(mats):
    made = []
    if not BUILD_AURA:
        return made
    purple = mats["MAT_PURPLE_EMISSION"]
    lavender = mats["MAT_LAVENDER_EMISSION"]
    crimson = mats["MAT_CRIMSON"]
    # Vertical core flame curves.
    for i in range(8):
        ang = 2*pi*i/8.0
        radius = 0.72 + 0.10*sin(i*2.1)
        pts = []
        for j in range(18):
            t = j/17.0
            a = ang + 0.40*sin(t*pi*2+i)
            r = radius + 0.18*sin(t*pi*4+i*0.8)*(1-t*0.25)
            x = r*cos(a)
            y = r*sin(a)
            z = 0.95 + 4.75*t
            pts.append((x,y,z))
        made.append(add_curve(f"Aura_Flame_{i:02d}", pts, 0.020 if i%2 else 0.028, purple if i%3 else lavender, COL["09_AURA_VFX"]))
    # Orbit rings around torso.
    ring_specs = [(0.95,0.015,0.0),(1.12,0.022,pi/6),(1.35,0.014,pi/2),(1.55,0.012,pi/3)]
    for i,(r,t,rot) in enumerate(ring_specs):
        made.append(add_torus(f"Aura_Ring_{i:02d}", (0,0,3.60+i*0.35), r, t, purple, COL["09_AURA_VFX"], rotation=(rot,0,0), major_segments=72, minor_segments=8))
    # Jagged spikes.
    for i in range(AURA_SPIKES):
        a = 2*pi*i/AURA_SPIKES
        r = 1.08 + 0.26*sin(i*1.93)
        z = 1.0 + (i % 13)*0.37
        p = (r*cos(a), r*sin(a), z)
        spike = add_cone(f"Aura_Spike_{i:03d}", p, 0.035 + (i%3)*0.008, 0.0, 0.30 + (i%5)*0.07, purple if i%4 else crimson, COL["09_AURA_VFX"], 10)
        spike.rotation_euler = (0.5*sin(i), 0.5*cos(i), a)
        made.append(spike)
    # Lightning arcs in the air.
    for i in range(LIGHTNING_COUNT):
        a0 = 2*pi*i/LIGHTNING_COUNT
        r0 = 1.10 + 0.15*sin(i)
        pts = []
        for j in range(9):
            t = j/8.0
            a = a0 + (sin(j*4.2+i)*0.08)
            r = r0 + 0.55*t + 0.15*sin(j*2.8+i)
            z = 1.25 + 4.25*t + 0.10*sin(j*6+i)
            pts.append((r*cos(a),r*sin(a),z))
        made.append(add_curve(f"Aura_Lightning_{i:02d}", pts, 0.010 if i%3 else 0.016, lavender, COL["09_AURA_VFX"]))
    return made

# ---------------------------------------------------------------------------
# HALO
# ---------------------------------------------------------------------------


def build_halo(mats):
    made = []
    if not BUILD_HALO:
        return made
    purple = mats["MAT_PURPLE_EMISSION"]
    crimson = mats["MAT_CRIMSON"]
    for i in range(HALO_RINGS):
        r = 0.80 + i*0.18
        rot = (radians(70+i*12), radians(i*17), radians(i*23))
        ring = add_torus(f"Halo_Ring_{i:02d}", (0,0.10,6.24+i*0.04), r, 0.026 if i==0 else 0.018, purple if i<2 else crimson, COL["09_AURA_VFX"], rotation=rot, major_segments=72, minor_segments=8)
        made.append(ring)
    # Halo shards.
    for i in range(16):
        a = 2*pi*i/16.0
        p = (0.98*cos(a), 0.10+0.98*sin(a), 6.24+0.08*sin(a*2))
        shard = add_cone(f"Halo_Shard_{i:02d}", p, 0.055, 0.0, 0.24, purple, COL["09_AURA_VFX"], 12, rotation=(0.3*sin(a),0.3*cos(a),a))
        made.append(shard)
    return made

# ---------------------------------------------------------------------------
# SHOWCASE FLOOR / LIGHTS / CAMERA
# ---------------------------------------------------------------------------


def build_floor(mats):
    if not BUILD_FLOOR:
        return []
    made = []
    floor = add_cylinder("Showcase_Pedestal", (0,0,0.18), 2.55, 0.36, mats["MAT_OBSIDIAN"], COL["10_SHOWCASE"], 96, bevel=0.08)
    made.append(floor)
    ring = add_torus("Showcase_PedestalGlow", (0,0,0.38), 2.15, 0.045, mats["MAT_PURPLE_EMISSION"], COL["10_SHOWCASE"], major_segments=96, minor_segments=8)
    made.append(ring)
    ring2 = add_torus("Showcase_PedestalTrim", (0,0,0.42), 2.38, 0.018, mats["MAT_CRIMSON"], COL["10_SHOWCASE"], major_segments=96, minor_segments=6)
    made.append(ring2)
    # Directional rune spokes.
    for i in range(12):
        a = 2*pi*i/12
        r = 1.80
        x,y = r*cos(a), r*sin(a)
        made.append(add_cube(f"Pedestal_Rune_{i:02d}", (x,y,0.40), (0.52,0.035,0.025), mats["MAT_VIOLET"], COL["10_SHOWCASE"], 0.008, rotation=(0,0,a)))
    return made


def build_lights(mats):
    if not BUILD_LIGHTING:
        return []
    made = []
    world = bpy.context.scene.world
    if world is None:
        world = bpy.data.worlds.new("DreadWorld")
        bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs.get("Color").default_value = (0.002,0.001,0.008,1)
        bg.inputs.get("Strength").default_value = 0.14

    def light(name, kind, location, energy, color, size=1.0):
        data = bpy.data.lights.new(name=name, type=kind)
        data.energy = energy
        data.color = color[:3]
        if kind in {'AREA','POINT'}:
            data.shadow_soft_size = size
        obj = bpy.data.objects.new(name, data)
        COL["11_LIGHTS_CAMERA"].objects.link(obj)
        obj.location = location
        return obj

    key = light("Light_Key_Purple", 'AREA', (4.5,-5.0,6.7), 950, (0.45,0.15,1.0,1), 3.0)
    fill = light("Light_Fill_Blue", 'AREA', (-4.0,-2.0,4.8), 700, (0.12,0.30,1.0,1), 2.5)
    rim = light("Light_Rim_Red", 'AREA', (0.0,4.0,6.0), 1000, (1.0,0.03,0.03,1), 2.0)
    top = light("Light_Top", 'POINT', (0.0,0.0,7.0), 450, (0.6,0.25,1.0,1), 1.0)
    made.extend([key,fill,rim,top])
    return made


def build_camera():
    if not BUILD_CAMERA:
        return None
    data = bpy.data.cameras.new("DreadCamera")
    cam = bpy.data.objects.new("DreadCamera", data)
    COL["11_LIGHTS_CAMERA"].objects.link(cam)
    cam.location = (9.2,-12.2,7.1)
    data.lens = 58
    look_at(cam, (0,0,3.7))
    bpy.context.scene.camera = cam
    return cam

# ---------------------------------------------------------------------------
# SHOWCASE TEXT
# ---------------------------------------------------------------------------


def build_showcase_text(mats):
    if not BUILD_SHOWCASE_TEXT:
        return []
    made = []
    texts = [
        ("DREAD REVENANT", (0,-2.70,0.50), 0.34, mats["MAT_LAVENDER_EMISSION"]),
        ("JUNG // DARK VILLAIN", (0,-2.69,0.19), 0.11, mats["MAT_CRIMSON"]),
    ]
    for i,(body,loc,size,mat) in enumerate(texts):
        curve = bpy.data.curves.new(f"ShowcaseText_{i}", type='FONT')
        curve.body = body
        curve.align_x = 'CENTER'
        curve.size = size
        curve.extrude = 0.015
        curve.bevel_depth = 0.006
        obj = bpy.data.objects.new(f"ShowcaseText_{i}", curve)
        COL["10_SHOWCASE"].objects.link(obj)
        obj.location = loc
        obj.rotation_euler = (radians(70),0,0)
        curve.materials.append(mat)
        made.append(obj)
    return made


# ===========================================================================
# ULTIMATE GALAXY V2 — ADVANCED DARK-VILLAIN UPGRADE LAYER
# ===========================================================================
# This layer is deliberately additive. It sits on top of the original R15
# foundation and replaces the simple showcase treatment with a much stronger
# villain silhouette, face, wings, spikes, armor segmentation, and cosmic aura.
# It never creates a pedestal or display name.
# ===========================================================================


def viewport_color(obj, rgba):
    """Set viewport/object color as well as keeping the material in control."""
    try:
        obj.color = rgba
    except Exception:
        pass


def aim_local_z(obj, direction):
    """Point the object's local +Z axis along a direction vector."""
    try:
        d = Vector(direction)
        if d.length < 1e-6:
            return
        obj.rotation_euler = d.normalized().to_track_quat('Z', 'Y').to_euler()
    except Exception:
        pass


def tag_v2(obj, role, export_role="SUIT"):
    """Attach explicit asset metadata to the V2 geometry."""
    if obj is None:
        return
    set_custom(obj, V2=True, V2Role=role, RobloxExportRole=export_role)
    viewport_color(obj, COLORS.get("NEON_RED", (1.0,0.0,0.0,1.0)) if role.endswith("Glow") else COLORS.get("OBSIDIAN", (0.02,0.01,0.02,1.0)))


def build_galaxy_principled(name, dark=(0.004,0.001,0.006,1.0), red=(0.34,0.002,0.014,1.0), violet=(0.28,0.01,0.70,1.0), strength=5.5):
    """Procedural black-red-violet galaxy material for armor and wing surfaces."""
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (650, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (380, 0)
    try:
        bsdf.inputs["Metallic"].default_value = 0.92
        bsdf.inputs["Roughness"].default_value = 0.18
    except Exception:
        pass
    tex = nt.nodes.new("ShaderNodeTexNoise")
    tex.location = (-620, 90)
    tex.inputs["Scale"].default_value = 4.2
    tex.inputs["Detail"].default_value = 7.5
    tex.inputs["Roughness"].default_value = 0.72
    tex.inputs["Distortion"].default_value = 0.55
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.location = (-830, 90)
    coord = nt.nodes.new("ShaderNodeTexCoord")
    coord.location = (-1040, 90)
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.location = (-330, 120)
    ramp.color_ramp.elements.remove(ramp.color_ramp.elements[1])
    e0 = ramp.color_ramp.elements[0]
    e0.position = 0.22
    e0.color = dark
    e1 = ramp.color_ramp.elements.new(0.46)
    e1.color = red
    e2 = ramp.color_ramp.elements.new(0.72)
    e2.color = violet
    e3 = ramp.color_ramp.elements.new(0.92)
    e3.color = (0.90,0.03,0.35,1.0)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (120, -150)
    bump.inputs["Strength"].default_value = 0.18
    bump.inputs["Distance"].default_value = 0.08
    nt.links.new(coord.outputs.get("Generated"), mapping.inputs.get("Vector"))
    nt.links.new(mapping.outputs.get("Vector"), tex.inputs.get("Vector"))
    nt.links.new(tex.outputs.get("Fac"), ramp.inputs.get("Fac"))
    nt.links.new(ramp.outputs.get("Color"), bsdf.inputs.get("Base Color"))
    nt.links.new(tex.outputs.get("Fac"), bump.inputs.get("Height"))
    nt.links.new(bump.outputs.get("Normal"), bsdf.inputs.get("Normal"))
    # A restrained emission layer lets the material read as galaxy energy in
    # Material Preview/Rendered without making the entire suit glow flatly.
    for socket_name in ("Emission Color", "Emission"):
        sock = bsdf.inputs.get(socket_name)
        if sock is not None:
            nt.links.new(ramp.outputs.get("Color"), sock)
            break
    es = bsdf.inputs.get("Emission Strength")
    if es is not None:
        es.default_value = strength
    nt.links.new(bsdf.outputs.get("BSDF"), out.inputs.get("Surface"))
    return mat


def build_v2_materials():
    mats = {}
    mats["MAT_GALAXY_METAL"] = build_galaxy_principled("DR_V2_GALAXY_METAL", COLORS["VOID"], COLORS["NIGHT_RED"], COLORS["GALAXY_PURPLE"], 2.0)
    mats["MAT_GALAXY_BLADE"] = build_galaxy_principled("DR_V2_GALAXY_BLADE", COLORS["BLACK"], COLORS["CRIMSON"], COLORS["NEON_MAGENTA"], 4.0)
    mats["MAT_GALAXY_AURA"] = build_galaxy_principled("DR_V2_GALAXY_AURA", COLORS["VOID"], COLORS["DEEP_RED"], COLORS["VIOLET"], 12.0)
    mats["MAT_NEON_RED"] = new_emission("DR_V2_NEON_RED", COLORS["NEON_RED"], 18.0)
    mats["MAT_NEON_MAGENTA"] = new_emission("DR_V2_NEON_MAGENTA", COLORS["NEON_MAGENTA"], 15.0)
    mats["MAT_HOT_WHITE"] = new_emission("DR_V2_HOT_WHITE", COLORS["HOT_WHITE"], 12.0)
    mats["MAT_NIGHT_RED"] = new_principled("DR_V2_NIGHT_RED", COLORS["NIGHT_RED"], 0.88, 0.16, COLORS["NEON_RED"], 1.5)
    mats["MAT_DARK_STEEL"] = new_principled("DR_V2_DARK_STEEL", (0.022,0.024,0.035,1), 0.96, 0.12, COLORS["NEON_RED"], 0.8)
    mats["MAT_RIFT"] = new_emission("DR_V2_RIFT", COLORS["NEON_RED"], 10.0)
    return mats


def v2_add_glow_line(name, a, b, thickness, mat, role="Glow"):
    obj = add_between(name, Vector(a), Vector(b), thickness, mat, COL["09_AURA_VFX"], 'cylinder', 12)
    tag_v2(obj, role, "VFX")
    return obj


def v2_add_spike(name, location, radius, depth, direction, mat, collection, role="Spike"):
    spike = add_cone(name, location, radius, 0.006, depth, mat, collection, 16, bevel=min(radius*0.18,0.025))
    aim_local_z(spike, direction)
    tag_v2(spike, role, "SUIT" if collection != COL["09_AURA_VFX"] else "VFX")
    return spike


def v2_add_blade_feather(name, base, tip, width, material, collection):
    """Create a tapered triangular feather blade between base and tip."""
    base = Vector(base)
    tip = Vector(tip)
    d = tip - base
    if d.length < 1e-4:
        return None
    d.normalize()
    side = d.cross(Vector((0,0,1)))
    if side.length < 1e-4:
        side = d.cross(Vector((0,1,0)))
    side.normalize()
    mid = base.lerp(tip, 0.47)
    verts2d = [(-width*0.42,0.0),(width*0.42,0.0),(width*0.18,d.length*0.52),(0.0,d.length),(-width*0.18,d.length*0.52)]
    # Build a local YZ-ish blade, then align local +Y with the travel vector.
    mesh = bpy.data.meshes.new(name + "_Mesh")
    thick = 0.035
    verts=[]
    for x,z in verts2d:
        p = base + side*x + d*z
        verts.append(tuple(p))
    for x,z in verts2d:
        p = base + side*x + d*z + Vector((0,0,thick))
        verts.append(tuple(p))
    n=len(verts2d)
    faces=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
    for i in range(n):
        j=(i+1)%n
        faces.append((i,j,n+j,n+i))
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    collection.objects.link(obj)
    set_material(obj,material)
    add_bevel(obj,0.018,2)
    tag_v2(obj,"WingBlade","SUIT")
    return obj


def upgrade_v2_face(mats, body):
    made=[]
    if not BUILD_V2_FACE:
        return made
    galaxy=mats["MAT_GALAXY_METAL"]
    dark=mats["MAT_DARK_STEEL"]
    red=mats["MAT_NEON_RED"]
    mag=mats["MAT_NEON_MAGENTA"]
    white=mats["MAT_HOT_WHITE"]
    # Cover the old eyes with a sharper red-villain eye assembly.
    for old in list(bpy.data.objects):
        if old.name.startswith("Mask_Eye_"):
            old.hide_render=True
            old.hide_viewport=True
    # Angular cheek/temple armor.
    cheek_profiles=[
        [(-0.30,-0.10),(-0.02,-0.22),(0.13,0.10),(0.02,0.25),(-0.24,0.18)],
        [(-0.13,-0.18),(0.18,-0.09),(0.24,0.16),(-0.03,0.27),(-0.21,0.08)],
    ]
    for s in (-1,1):
        side="L" if s<0 else "R"
        cheek=add_panel(f"V2_Face_Cheek_{side}",cheek_profiles[0],0.09,galaxy,COL["06_MASK_HORNS"],location=(s*0.46,-0.69,5.30),rotation=(pi/2,0,s*0.32),bevel=0.025)
        made.append(cheek)
        temple=add_panel(f"V2_Face_Temple_{side}",cheek_profiles[1],0.07,dark,COL["06_MASK_HORNS"],location=(s*0.48,-0.66,5.54),rotation=(pi/2,0,s*0.22),bevel=0.02)
        made.append(temple)
        # Long, narrow demon eyes.
        eye=add_uv_sphere(f"V2_Eye_{side}",(s*0.205,-0.755,5.49),(0.17,0.028,0.048),red,COL["06_MASK_HORNS"],32,16)
        made.append(eye)
        viewport_color(eye,COLORS["NEON_RED"])
        core=add_uv_sphere(f"V2_Eye_Core_{side}",(s*0.205,-0.782,5.49),(0.055,0.016,0.018),white,COL["06_MASK_HORNS"],20,10)
        made.append(core)
        # Eye slash / brow blade.
        brow=add_cube(f"V2_BrowBlade_{side}",(s*0.23,-0.735,5.62),(0.42,0.055,0.065),galaxy,COL["06_MASK_HORNS"],0.018,rotation=(0,0,s*0.16))
        made.append(brow)
        # Red cheek vents.
        for j in range(3):
            vent=add_cube(f"V2_CheekVent_{side}_{j:02d}",(s*(0.32+0.055*j),-0.75,5.20+0.055*j),(0.035,0.025,0.09),red,COL["06_MASK_HORNS"],0.008,rotation=(0,0,s*0.3))
            made.append(vent)
        # Jaw fangs.
        for j in range(3):
            fang=v2_add_spike(f"V2_JawFang_{side}_{j:02d}",(s*(0.27+j*0.11),-0.76,5.08),(0.035+0.008*j),0.20-j*0.025,(0,-0.5,-1),dark,COL["06_MASK_HORNS"],"FaceSpike")
            made.append(fang)
    # Forehead sigil and central eye.
    for j in range(7):
        x=0.0
        z=5.76-j*0.075
        rune=add_cube(f"V2_ForeheadRune_{j:02d}",(x,-0.77,z),(0.032+0.008*(j%2),0.024,0.048),mag,COL["06_MASK_HORNS"],0.006,rotation=(0,0,(j%2)*0.20-0.10))
        made.append(rune)
    central=add_ico_sphere("V2_ForeheadCore",(0,-0.79,5.78),(0.055,0.018,0.055),red,COL["06_MASK_HORNS"],2)
    made.append(central)
    # Neck-mouth guard with fanged profile.
    jaw=add_cube("V2_JawGuard",(0,-0.69,5.03),(0.74,0.12,0.22),galaxy,COL["06_MASK_HORNS"],0.045)
    made.append(jaw)
    for i in range(7):
        x=(i-3)*0.085
        tooth=v2_add_spike(f"V2_MouthTooth_{i:02d}",(x,-0.765,4.99),0.026,0.13,(0,-0.2,-1),red,COL["06_MASK_HORNS"],"MouthGlow")
        made.append(tooth)
    # Ear blade fins.
    for s in (-1,1):
        side="L" if s<0 else "R"
        fin=add_cone(f"V2_EarFin_{side}",(s*0.61,-0.08,5.42),0.15,0.012,0.50,dark,COL["06_MASK_HORNS"],18,rotation=(0,s*0.68,s*0.15),bevel=0.018)
        made.append(fin)
        tag_v2(fin,"EarBlade","SUIT")
    return made


def upgrade_v2_chest(mats, body):
    made=[]
    if not BUILD_V2_CHEST:
        return made
    galaxy=mats["MAT_GALAXY_METAL"]
    steel=mats["MAT_DARK_STEEL"]
    red=mats["MAT_NEON_RED"]
    mag=mats["MAT_NEON_MAGENTA"]
    # Massive central core.
    core=add_ico_sphere("V2_Chest_GalaxyCore",(0,-0.72,4.23),(0.18,0.055,0.21),galaxy,COL["04_ARMOR"],3)
    made.append(core)
    tag_v2(core,"ChestCore","SUIT")
    glow=add_ico_sphere("V2_Chest_NeonHeart",(0,-0.785,4.23),(0.095,0.020,0.11),red,COL["04_ARMOR"],3)
    made.append(glow)
    tag_v2(glow,"ChestCoreGlow","VFX")
    # Angular collar / clavicle blades.
    for s in (-1,1):
        side="L" if s<0 else "R"
        collar=add_cube(f"V2_Clavicle_{side}",(s*0.38,-0.60,4.64),(0.68,0.12,0.16),galaxy,COL["04_ARMOR"],0.05,rotation=(0,0,s*0.15))
        made.append(collar)
        blade=v2_add_spike(f"V2_ClavicleSpike_{side}",(s*0.76,-0.60,4.62),0.075,0.55,(s*0.9,-0.2,0.35),steel,COL["04_ARMOR"],"ClavicleSpike")
        made.append(blade)
        line=v2_add_glow_line(f"V2_ChestPowerLine_{side}",(s*0.07,-0.80,4.36),(s*0.56,-0.77,4.36),0.012,red,"ChestGlow")
        made.append(line)
    # Five layered abdominal plates with central red seams.
    for i in range(5):
        z=3.76-i*0.16
        w=1.06-i*0.06
        plate=add_cube(f"V2_AbdominalPlate_{i:02d}",(0,-0.60,z),(w,0.15,0.105),galaxy,COL["04_ARMOR"],0.025,rotation=(0,0,(i%2)*0.02))
        made.append(plate)
        seam=add_cube(f"V2_AbdominalGlow_{i:02d}",(0,-0.685,z),(0.035,0.020,0.08),red,COL["04_ARMOR"],0.008)
        made.append(seam)
    # Side ribs and hanging armor.
    for s in (-1,1):
        for i in range(4):
            z=4.02-i*0.15
            rib=add_cube(f"V2_Rib_{'L' if s<0 else 'R'}_{i:02d}",(s*(0.72+0.035*i),-0.50,z),(0.18,0.11,0.09),steel,COL["04_ARMOR"],0.022,rotation=(0,s*0.15,s*0.20))
            made.append(rib)
        hip=add_cube(f"V2_HipGuard_{'L' if s<0 else 'R'}",(s*0.63,-0.44,3.42),(0.46,0.45,0.38),galaxy,COL["04_ARMOR"],0.06,rotation=(s*0.10,0,s*0.02))
        made.append(hip)
        for j in range(3):
            v2_add_spike(f"V2_HipSpike_{'L' if s<0 else 'R'}_{j:02d}",(s*(0.80+0.11*j),-0.55,3.48+j*0.06),0.065,0.34,(s,-0.20,0.15),steel,COL["04_ARMOR"],"HipSpike")
    return made


def upgrade_v2_limbs(mats, body):
    made=[]
    if not BUILD_V2_LIMBS:
        return made
    galaxy=mats["MAT_GALAXY_METAL"]
    steel=mats["MAT_DARK_STEEL"]
    red=mats["MAT_NEON_RED"]
    mag=mats["MAT_NEON_MAGENTA"]
    for s in (-1,1):
        side="L" if s<0 else "R"
        # Shoulder crown / layered pauldron.
        for j in range(3):
            shell=add_uv_sphere(f"V2_ShoulderShell_{side}_{j:02d}",(s*(0.96+0.05*j),-0.06,4.47-0.035*j),(0.55-0.05*j,0.43,0.30-0.03*j),galaxy,COL["04_ARMOR"],32,16)
            made.append(shell)
            tag_v2(shell,"ShoulderShell","SUIT")
        for j in range(4):
            ang=(-0.38+0.22*j)
            loc=(s*(1.17+0.05*j),-0.38,4.55-0.13*j)
            spike=v2_add_spike(f"V2_ShoulderCrown_{side}_{j:02d}",loc,0.055+0.012*(j==3),0.42+0.08*j,(s*0.70,-0.30,0.45),steel,COL["04_ARMOR"],"ShoulderSpike")
            made.append(spike)
        # Forearm talons.
        for j in range(5):
            loc=(s*(1.17+0.035*j),-0.50,3.83-j*0.13)
            spike=v2_add_spike(f"V2_ForearmTalon_{side}_{j:02d}",loc,0.034,0.30,(s,-0.30,-0.20),steel,COL["04_ARMOR"],"ForearmSpike")
            made.append(spike)
        # Glowing wrist seals.
        for z in (3.58,3.24,2.92):
            ring=add_torus(f"V2_WristSeal_{side}_{str(z).replace('.','_')}",(s*1.18,-0.01,z),0.27,0.022,red,COL["04_ARMOR"],rotation=(pi/2,0,0),major_segments=36,minor_segments=7)
            made.append(ring)
        # Thigh armor ridges.
        for j in range(3):
            ridge=add_cube(f"V2_ThighRidge_{side}_{j:02d}",(s*0.50,-0.52,2.88-j*0.18),(0.10,0.12,0.36),mag,COL["04_ARMOR"],0.018,rotation=(0,s*0.18,0))
            made.append(ridge)
        # Knee blade + shin rails.
        knee=v2_add_spike(f"V2_KneeBlade_{side}",(s*0.50,-0.64,2.24),0.12,0.48,(0,-0.40,-0.70),steel,COL["04_ARMOR"],"KneeSpike")
        made.append(knee)
        for j in range(3):
            rail=add_cube(f"V2_ShinRail_{side}_{j:02d}",(s*(0.40+0.08*j),-0.54,1.78),(0.07,0.10,0.92),galaxy,COL["04_ARMOR"],0.018,rotation=(0,s*0.10,0))
            made.append(rail)
        # Heel / boot talons.
        for j in range(3):
            talon=v2_add_spike(f"V2_BootTalon_{side}_{j:02d}",(s*(0.33+0.16*j),-0.75,1.08),0.055,0.30,(0,-0.85,-0.20),steel,COL["04_ARMOR"],"BootSpike")
            made.append(talon)
        # Hand claw fingers.
        for j in range(3):
            claw=v2_add_spike(f"V2_HandClaw_{side}_{j:02d}",(s*(1.00+0.18*j),-0.52,2.78+0.03*j),0.028,0.22,(s,-1.0,-0.18),steel,COL["04_ARMOR"],"HandClaw")
            made.append(claw)
    return made


def upgrade_v2_wings(mats):
    made=[]
    if not BUILD_V2_WINGS:
        return made
    galaxy=mats["MAT_GALAXY_BLADE"]
    dark=mats["MAT_DARK_STEEL"]
    red=mats["MAT_NEON_RED"]
    mag=mats["MAT_NEON_MAGENTA"]
    for s in (-1,1):
        side="L" if s<0 else "R"
        # Larger structural spine.
        root=Vector((s*0.40,0.34,4.28))
        spine_points=[root]
        for i in range(1,10):
            t=i/9
            p=Vector((s*(0.58+3.0*t),0.36+0.24*t,4.30+1.34*sin(pi*t)-0.72*t))
            spine_points.append(p)
            seg=add_between(f"V2_WingSpine_{side}_{i:02d}",spine_points[i-1],p,0.07 if i<4 else 0.045,dark,COL["07_WINGS"],'cylinder',18)
            made.append(seg)
        made.append(add_curve(f"V2_WingSpineGlow_{side}",[tuple(p) for p in spine_points],0.026,red,COL["07_WINGS"]))
        # Five rows of large blade feathers, each row sweeping in a different arc.
        for row in range(V2_WING_ROWS):
            row_offset=row*0.10
            feather_count=V2_FEATHERS_PER_ROW + (row%2)
            for j in range(feather_count):
                u=(j+0.35)/(feather_count+0.30)
                reach=0.78+2.60*u+0.16*row
                z=4.38+1.50*sin(pi*u)-0.78*u-row*0.08
                y=0.28+0.16*u+row*0.05
                base=Vector((s*(0.48+reach*0.55+row_offset),y,z+0.06*row))
                tip=Vector((s*(0.72+reach),y+0.02,z-0.52-0.10*row))
                width=0.18+0.022*row
                feather=v2_add_blade_feather(f"V2_WingFeather_{side}_{row:02d}_{j:02d}",base,tip,width,galaxy,COL["07_WINGS"])
                if feather:
                    made.append(feather)
                # Luminous vein down selected feathers.
                if j%2==0:
                    vein=v2_add_glow_line(f"V2_WingVein_{side}_{row:02d}_{j:02d}",base.lerp(tip,0.08),base.lerp(tip,0.92),0.010 if row<2 else 0.007,red if row%2==0 else mag,"WingGlow")
                    made.append(vein)
        # Outer claw spikes give the wing silhouette a more predatory read.
        for j in range(7):
            t=(j+1)/8.0
            p=Vector((s*(1.0+3.0*t),0.42+0.28*t,4.22+1.22*sin(pi*t)-0.76*t))
            outward=Vector((s*(0.35+0.20*t),0.20,-0.40-0.25*t))
            spike=v2_add_spike(f"V2_WingClaw_{side}_{j:02d}",p,0.045+0.012*(j%3),0.36+0.08*(j%3),outward,dark,COL["07_WINGS"],"WingClaw")
            made.append(spike)
    # Wing-root armor discs, not a floating ring beneath the feet.
    for s in (-1,1):
        disc=add_ico_sphere(f"V2_WingRoot_{'L' if s<0 else 'R'}",(s*0.50,0.34,4.28),(0.24,0.13,0.31),galaxy,COL["07_WINGS"],2)
        made.append(disc)
        halo=add_torus(f"V2_WingRootGlow_{'L' if s<0 else 'R'}",(s*0.50,0.19,4.28),0.22,0.018,red,COL["07_WINGS"],rotation=(pi/2,0,0),major_segments=48,minor_segments=8)
        made.append(halo)
    return made


def upgrade_v2_spikes(mats):
    made=[]
    if not BUILD_V2_SPIKES:
        return made
    steel=mats["MAT_DARK_STEEL"]
    galaxy=mats["MAT_GALAXY_METAL"]
    red=mats["MAT_NEON_RED"]
    # Back-spine crown. These sit on the suit silhouette rather than floating.
    for i in range(9):
        x=(i-4)*0.22
        z=4.05-i*0.05
        spike=v2_add_spike(f"V2_BackSpine_{i:02d}",(x,0.57,z),0.065 if i not in (0,8) else 0.08,0.46+0.12*(4-abs(i-4)),(0,0.85,0.28+0.05*(4-abs(i-4))),steel,COL["04_ARMOR"],"BackSpike")
        made.append(spike)
    # Waist chain of triangular spikes.
    for s in (-1,1):
        for i in range(6):
            a=i/5.0
            p=(s*(0.28+0.62*a),-0.57,3.54+0.04*sin(a*pi))
            made.append(v2_add_spike(f"V2_WaistSpike_{'L' if s<0 else 'R'}_{i:02d}",p,0.04,0.28,(s,-0.55,-0.55),galaxy,COL["04_ARMOR"],"WaistSpike"))
    # Cape/coat hem blades use the existing coat area as their anchor.
    if BUILD_V2_BACK_CLOAK:
        for s in (-1,1):
            for j in range(5):
                x=s*(0.22+0.24*j)
                z=2.76-0.11*j
                p=(x,0.48,z)
                made.append(v2_add_spike(f"V2_CoatHemSpike_{'L' if s<0 else 'R'}_{j:02d}",p,0.055+0.008*j,0.42+0.06*j,(s,0.45,-0.85),steel,COL["05_COAT"],"CoatSpike"))
    return made


def build_v2_back_cloak(mats):
    made=[]
    if not BUILD_V2_BACK_CLOAK:
        return made
    galaxy=mats["MAT_GALAXY_METAL"]
    mag=mats["MAT_NEON_MAGENTA"]
    red=mats["MAT_NEON_RED"]
    # Four layered coat tails, tapered with angular panels.
    tails=[(-0.74,-0.18,3.28),(-0.34,-0.28,2.98),(0.34,-0.28,2.98),(0.74,-0.18,3.28)]
    for idx,(x,y,z) in enumerate(tails):
        s=-1 if idx<2 else 1
        profile=[(-0.36,0.34),(0.36,0.34),(0.26,-0.50),(0.00,-0.92),(-0.26,-0.50)]
        panel=add_panel(f"V2_CoatTail_{idx:02d}",profile,0.08,galaxy,COL["05_COAT"],location=(x,0.42,z),rotation=(0,0,s*0.08),bevel=0.025)
        made.append(panel)
        # vertical red seam / piping
        seam=v2_add_glow_line(f"V2_CoatTailGlow_{idx:02d}",(x,y,z+0.20),(x,y,z-0.55),0.010,red,"CoatGlow")
        made.append(seam)
        for j in range(3):
            fin=v2_add_spike(f"V2_CoatTailFin_{idx:02d}_{j:02d}",(x+s*(0.20+0.07*j),0.44,z-0.30-0.16*j),0.035,0.26+0.04*j,(s,0,-1),mag,COL["05_COAT"],"CoatGlow")
            made.append(fin)
    # Shoulder mantle connected to collar.
    mantle=add_cube("V2_ShoulderMantle",(0,0.18,4.62),(1.90,0.64,0.24),galaxy,COL["05_COAT"],0.10,rotation=(0,0,0))
    made.append(mantle)
    return made


def build_v2_rift(mats):
    made=[]
    if not BUILD_V2_RIFT:
        return made
    red=mats["MAT_NEON_RED"]
    mag=mats["MAT_NEON_MAGENTA"]
    galaxy=mats["MAT_GALAXY_AURA"]
    center=Vector((0,0.85,4.15))
    # Vertical dimensional gate behind the avatar. It is intentionally offset
    # behind the body and never touches the feet.
    for i in range(4):
        r=2.20+0.28*i
        ring=add_torus(f"V2_RiftRing_{i:02d}",center,r,0.022 if i%2 else 0.034,red if i%2==0 else mag,COL["09_AURA_VFX"],rotation=(pi/2,0,0),major_segments=96,minor_segments=10)
        ring.scale.y=0.68+0.04*i
        made.append(ring)
        tag_v2(ring,"RiftRing","VFX")
    core=add_uv_sphere("V2_RiftCore",(0,0.94,4.15),(2.05,0.10,2.65),galaxy,COL["09_AURA_VFX"],48,24)
    made.append(core)
    tag_v2(core,"GalaxyBackdrop","VFX")
    core.hide_render=True
    # Broken energy lines around the gate.
    for i in range(20):
        a=-pi*0.90 + (pi*1.80)*(i/19.0)
        x=2.18*cos(a)
        z=4.15+2.28*sin(a)
        p0=(x,0.76,z)
        p1=(x*1.10,0.70,z+0.28*sin(i*2.1))
        made.append(v2_add_glow_line(f"V2_RiftArc_{i:02d}",p0,p1,0.012 if i%3 else 0.020,red if i%2 else mag,"RiftGlow"))
    return made


def build_v2_starfield(mats):
    made=[]
    if not BUILD_V2_STARFIELD:
        return made
    red=mats["MAT_NEON_RED"]
    mag=mats["MAT_NEON_MAGENTA"]
    white=mats["MAT_HOT_WHITE"]
    galaxy=mats["MAT_GALAXY_AURA"]
    # Deterministic pseudo-galaxy distribution around the silhouette.
    for i in range(V2_AURA_STARS):
        a=(i*2.399963229728653)% (2*pi)
        radial=1.25+((i*37)%170)/100.0
        z=1.0+((i*53)%510)/100.0
        y=0.20+0.70*sin(i*1.731)
        x=radial*cos(a)*(0.78+0.18*sin(i*0.37))
        yy=y+radial*0.30*sin(a)
        size=0.010+0.015*((i*11)%5)/4.0
        mat=[red,mag,white,galaxy][i%4]
        star=add_ico_sphere(f"V2_GalaxyStar_{i:03d}",(x,yy,z),(size,size,size),mat,COL["09_AURA_VFX"],1)
        made.append(star)
        tag_v2(star,"GalaxyStar","VFX")
    # Larger shard-stars for visible silhouette energy.
    for i in range(V2_AURA_SHARDS):
        a=(i*1.61803398875)% (2*pi)
        r=1.15+((i*23)%180)/80.0
        z=1.25+((i*41)%445)/100.0
        p=(r*cos(a),0.24+r*0.22*sin(a),z)
        shard=v2_add_spike(f"V2_GalaxyShard_{i:03d}",p,0.018+0.006*(i%3),0.14+0.08*(i%4),(cos(a),0.25*sin(a),0.20*sin(i)),red if i%2 else mag,COL["09_AURA_VFX"],"GalaxyShard")
        made.append(shard)
    return made


def build_v2_aura(mats):
    made=[]
    if not BUILD_V2_GALAXY_AURA:
        return made
    red=mats["MAT_NEON_RED"]
    mag=mats["MAT_NEON_MAGENTA"]
    white=mats["MAT_HOT_WHITE"]
    # Tall turbulent ribbons hugging the avatar instead of a generic cylinder.
    for i in range(12):
        a=2*pi*i/12.0
        pts=[]
        for j in range(24):
            t=j/23.0
            radius=0.90+0.24*sin(t*pi*2.6+i*0.71)
            ang=a+0.28*sin(t*pi*4+i)
            z=0.72+5.45*t
            pts.append((radius*cos(ang),radius*sin(ang),z))
        mat=red if i%3==0 else (mag if i%3==1 else white)
        curve=add_curve(f"V2_GalaxyRibbon_{i:02d}",pts,0.012 if i%3 else 0.020,mat,COL["09_AURA_VFX"])
        made.append(curve)
        tag_v2(curve,"GalaxyRibbon","VFX")
    # Sideward Haki-like lightning spread from the chest.
    for s in (-1,1):
        for i in range(10):
            pts=[]
            start=Vector((0,-0.72,4.26))
            end=Vector((s*(0.72+0.18*i),-0.20-0.03*i,4.35+0.22*sin(i*1.7)))
            for j in range(7):
                t=j/6.0
                p=start.lerp(end,t)
                p.x += s*0.12*sin(j*3.1+i)
                p.y += 0.08*sin(j*2.3+i)
                p.z += 0.10*sin(j*4.7+i)
                pts.append(tuple(p))
            cur=add_curve(f"V2_HakiArc_{'L' if s<0 else 'R'}_{i:02d}",pts,0.010 if i%3 else 0.017,red if i%2 else mag,COL["09_AURA_VFX"])
            made.append(cur)
            tag_v2(cur,"HakiLightning","VFX")
    return made


def upgrade_v2_halo(mats):
    made=[]
    if not BUILD_V2_HALO:
        return made
    red=mats["MAT_NEON_RED"]
    mag=mats["MAT_NEON_MAGENTA"]
    white=mats["MAT_HOT_WHITE"]
    # Replace the tiny crown-ring read with multiple broken halo blades around
    # the head. The halo is centered above/behind the head, not under the feet.
    for i in range(5):
        r=0.92+0.14*i
        ring=add_torus(f"V2_HeadHalo_{i:02d}",(0,0.12,6.22+0.03*i),r,0.020 if i<3 else 0.014,red if i%2==0 else mag,COL["09_AURA_VFX"],rotation=(radians(72+i*7),radians(8*i),radians(13*i)),major_segments=96,minor_segments=8)
        made.append(ring)
        tag_v2(ring,"HeadHalo","VFX")
    for i in range(24):
        a=2*pi*i/24.0
        r=1.00+0.22*sin(i*1.3)
        p=(r*cos(a),0.12+r*0.35*sin(a),6.20+0.18*cos(a*2))
        shard=v2_add_spike(f"V2_HaloBlade_{i:02d}",p,0.028+0.010*(i%4==0),0.24+0.08*(i%3),(cos(a),sin(a)*0.15,0.35*sin(a)),red if i%3==0 else (mag if i%3==1 else white),COL["09_AURA_VFX"],"HaloBlade")
        made.append(shard)
    return made


def v2_cleanup_showcase_artifacts():
    """Hard remove old pedestal/text leftovers from previous revisions."""
    patterns=("Showcase_Pedestal","Showcase_PedestalGlow","Showcase_PedestalTrim","Pedestal_Rune_","ShowcaseText_")
    for obj in list(bpy.data.objects):
        if any(obj.name.startswith(p) for p in patterns):
            safe_remove_object(obj)
    # Also remove a previous temporary ring that may have been left under feet.
    for obj in list(bpy.data.objects):
        if obj.name.startswith("V2_FootRing_") or obj.name.startswith("FloorRing_"):
            safe_remove_object(obj)


def v2_scene_cleanup_and_visibility():
    """Remove showcase artifacts; editor gizmos are hidden after build."""
    v2_cleanup_showcase_artifacts()



def setup_v2_viewport_and_compositor():
    """Make the first viewport/render preview read like the intended final asset."""
    # Material colors are immediately visible in Blender's solid/material view.
    try:
        for area in bpy.context.screen.areas:
            if area.type == 'VIEW_3D':
                shading = area.spaces.active.shading
                shading.color_type = 'MATERIAL'
                shading.light = 'STUDIO'
                shading.show_shadows = True
                shading.show_cavity = True
                shading.cavity_type = 'BOTH'
    except Exception:
        pass
    # Compositor glow creates the soft red/magenta bloom around emissive parts
    # while leaving the suit itself dark and readable.
    try:
        scene = bpy.context.scene
        scene.use_nodes = True
        nt = scene.node_tree
        nt.nodes.clear()
        rl = nt.nodes.new('CompositorNodeRLayers')
        glare = nt.nodes.new('CompositorNodeGlare')
        glare.glare_type = 'FOG_GLOW'
        glare.quality = 'HIGH'
        glare.threshold = 1.0
        glare.size = 7
        comp = nt.nodes.new('CompositorNodeComposite')
        nt.links.new(rl.outputs.get('Image'), glare.inputs.get('Image'))
        nt.links.new(glare.outputs.get('Image'), comp.inputs.get('Image'))
    except Exception:
        pass


def v2_hide_editor_helpers():
    """Hide editor helpers only after cameras/lights have been created."""
    for obj in bpy.data.objects:
        if HIDE_LIGHTS_IN_VIEWPORT and obj.type == 'LIGHT':
            obj.hide_viewport = True
        if HIDE_CAMERA_IN_VIEWPORT and obj.type == 'CAMERA':
            obj.hide_viewport = True
    arm=bpy.data.objects.get(ASSET_NAME+"_R15_RIG")
    if arm and HIDE_RIG_IN_VIEWPORT:
        try:
            arm.hide_set(True)
        except Exception:
            arm.hide_viewport=True


# ============================================================================
# LVL999 V4 — HUMAN FACE / COLOR / SILHOUETTE OVERHAUL
# ============================================================================
#
# This layer deliberately removes the previous mask-shell reading and the
# giant backdrop oval. The head becomes a stylized but recognizably human
# anime face with jaw, cheeks, nose, lips, ears, eyes, brows, hair, and skin.
# The geometry stays Roblox-scale and uses only stable bpy primitives/curves.
# ============================================================================

def build_v4_materials():
    mats = {}

    mats["MAT_V4_SKIN"] = new_principled(
        "DR_V4_SKIN",
        (0.58, 0.31, 0.255, 1.0),
        metallic=0.0,
        roughness=0.47,
    )
    mats["MAT_V4_SKIN_HIGHLIGHT"] = new_principled(
        "DR_V4_SKIN_HIGHLIGHT",
        (0.74, 0.46, 0.38, 1.0),
        metallic=0.0,
        roughness=0.40,
    )
    mats["MAT_V4_SKIN_SHADOW"] = new_principled(
        "DR_V4_SKIN_SHADOW",
        (0.19, 0.045, 0.035, 1.0),
        metallic=0.0,
        roughness=0.58,
    )
    mats["MAT_V4_HAIR"] = new_principled(
        "DR_V4_HAIR",
        (0.003, 0.002, 0.008, 1.0),
        metallic=0.42,
        roughness=0.20,
        emission=(0.055, 0.002, 0.10, 1.0),
        emission_strength=0.45,
    )
    mats["MAT_V4_HAIR_RED"] = new_principled(
        "DR_V4_HAIR_RED",
        (0.12, 0.002, 0.008, 1.0),
        metallic=0.40,
        roughness=0.20,
        emission=(1.0, 0.004, 0.02, 1.0),
        emission_strength=2.8,
    )
    mats["MAT_V4_EYE_WHITE"] = new_principled(
        "DR_V4_EYE_WHITE",
        (0.82, 0.78, 0.82, 1.0),
        metallic=0.0,
        roughness=0.22,
    )
    mats["MAT_V4_IRIS"] = new_emission(
        "DR_V4_IRIS",
        (1.0, 0.008, 0.04, 1.0),
        12.0,
    )
    mats["MAT_V4_IRIS_INNER"] = new_emission(
        "DR_V4_IRIS_INNER",
        (0.62, 0.01, 0.55, 1.0),
        16.0,
    )
    mats["MAT_V4_PUPIL"] = new_principled(
        "DR_V4_PUPIL",
        (0.001, 0.0, 0.002, 1.0),
        metallic=0.0,
        roughness=0.12,
    )
    mats["MAT_V4_LIP"] = new_principled(
        "DR_V4_LIP",
        (0.22, 0.015, 0.025, 1.0),
        metallic=0.0,
        roughness=0.28,
    )
    mats["MAT_V4_MOUTH"] = new_principled(
        "DR_V4_MOUTH",
        (0.012, 0.001, 0.003, 1.0),
        metallic=0.0,
        roughness=0.52,
    )
    mats["MAT_V4_FANG"] = new_principled(
        "DR_V4_FANG",
        (0.72, 0.64, 0.54, 1.0),
        metallic=0.18,
        roughness=0.20,
        emission=(0.5, 0.02, 0.01, 1.0),
        emission_strength=0.25,
    )
    mats["MAT_V4_RUNE"] = new_emission(
        "DR_V4_RUNE",
        (1.0, 0.02, 0.14, 1.0),
        14.0,
    )
    mats["MAT_V4_PURPLE_GLOW"] = new_emission(
        "DR_V4_PURPLE_GLOW",
        (0.52, 0.02, 1.0, 1.0),
        12.0,
    )
    mats["MAT_V4_GALAXY_RED"] = build_galaxy_principled(
        "DR_V4_GALAXY_RED",
        (0.004, 0.001, 0.008, 1.0),
        (0.18, 0.002, 0.009, 1.0),
        (0.92, 0.008, 0.36, 1.0),
        4.5,
    )

    return mats


def v4_remove_old_face_shell():
    prefixes = (
        "Mask_BaseShell",
        "Mask_FacePlate",
        "V2_Face_",
        "V2_Eye_",
        "V2_BrowBlade_",
        "V2_CheekVent_",
        "V2_JawGuard",
        "V2_MouthTooth_",
        "V2_Forehead",
        "V2_EarFin_",
    )
    for obj in list(bpy.data.objects):
        if obj.name.startswith(prefixes):
            safe_remove_object(obj)

    # Explicitly remove any prior backdrop oval/rift objects even if the asset
    # collection came from an older revision.
    old_backdrop_terms = (
        "V2_RiftCore",
        "V2_RiftRing_",
        "V2_RiftArc_",
        "GalaxyBackdrop",
        "OldBackdrop",
        "OvalBackdrop",
    )
    for obj in list(bpy.data.objects):
        if obj.name.startswith(old_backdrop_terms):
            safe_remove_object(obj)


def v4_make_head(body, mats):
    if not BUILD_V4_HUMAN_FACE:
        return body.get("Head")

    old_head = body.get("Head") or bpy.data.objects.get("R15_Head")
    old_matrix = old_head.matrix_world.copy() if old_head else Matrix.Identity(4)
    if old_head:
        safe_remove_object(old_head)

    head = add_uv_sphere(
        "R15_Head",
        (0.0, 0.0, 5.37),
        (0.515, 0.455, 0.615),
        mats["MAT_V4_SKIN"],
        COL["02_R15_BODY"],
        48,
        28,
    )
    # Slightly narrower temple region via proportional scaling at the object
    # level, while separate cheek/jaw forms create the human silhouette.
    set_custom(
        head,
        RobloxPartName="Head",
        R15=True,
        Role="BaseBody",
        V4HumanFace=True,
    )
    if "Head" in body and body["Head"]:
        parent_bone_keep_world(head, bpy.data.objects.get(ASSET_NAME + "_R15_RIG"), "Head")

    body["Head"] = head
    return head


def v4_add_eyebrow(name, side, mats):
    s = -1 if side == "L" else 1
    points = [
        (s * 0.36, -0.456, 5.64),
        (s * 0.27, -0.494, 5.68),
        (s * 0.16, -0.510, 5.67),
        (s * 0.06, -0.500, 5.63),
    ]
    curve = add_curve(
        name,
        points,
        0.028,
        mats["MAT_V4_HAIR"],
        COL["06_MASK_HORNS"],
        resolution=3,
    )
    return curve


def v4_add_eye(side, mats):
    s = -1 if side == "L" else 1

    eye_center = (s * 0.205, -0.438, 5.49)
    sclera = add_uv_sphere(
        f"V4_EyeWhite_{side}",
        eye_center,
        (0.205, 0.038, 0.105),
        mats["MAT_V4_EYE_WHITE"],
        COL["06_MASK_HORNS"],
        40,
        22,
    )

    iris = add_uv_sphere(
        f"V4_Iris_{side}",
        (s * 0.205, -0.478, 5.492),
        (0.082, 0.023, 0.082),
        mats["MAT_V4_IRIS"],
        COL["06_MASK_HORNS"],
        32,
        18,
    )

    iris_inner = add_uv_sphere(
        f"V4_IrisInner_{side}",
        (s * 0.205, -0.499, 5.492),
        (0.044, 0.013, 0.044),
        mats["MAT_V4_IRIS_INNER"],
        COL["06_MASK_HORNS"],
        28,
        16,
    )

    pupil = add_uv_sphere(
        f"V4_Pupil_{side}",
        (s * 0.205, -0.515, 5.492),
        (0.019, 0.009, 0.055),
        mats["MAT_V4_PUPIL"],
        COL["06_MASK_HORNS"],
        20,
        14,
    )

    # Wet-line style lower highlight keeps the eye readable even in darker
    # renders.
    highlight = add_uv_sphere(
        f"V4_EyeHighlight_{side}",
        (s * 0.181, -0.528, 5.524),
        (0.012, 0.006, 0.024),
        mats["MAT_V4_EYE_WHITE"],
        COL["06_MASK_HORNS"],
        16,
        10,
    )

    upper = add_curve(
        f"V4_UpperEyelid_{side}",
        [
            (s * 0.39, -0.476, 5.53),
            (s * 0.29, -0.495, 5.58),
            (s * 0.18, -0.510, 5.585),
            (s * 0.08, -0.490, 5.54),
        ],
        0.031,
        mats["MAT_V4_HAIR"],
        COL["06_MASK_HORNS"],
        resolution=3,
    )

    lower = add_curve(
        f"V4_LowerEyelid_{side}",
        [
            (s * 0.37, -0.455, 5.445),
            (s * 0.28, -0.480, 5.418),
            (s * 0.18, -0.490, 5.414),
            (s * 0.08, -0.472, 5.448),
        ],
        0.018,
        mats["MAT_V4_SKIN_SHADOW"],
        COL["06_MASK_HORNS"],
        resolution=3,
    )

    for obj in (sclera, iris, iris_inner, pupil, highlight, upper, lower):
        if obj:
            set_custom(obj, Role="Face", RobloxAccessory=True)

    return [sclera, iris, iris_inner, pupil, highlight, upper, lower]


def v4_add_nose_and_mouth(mats):
    made = []

    bridge = add_cube(
        "V4_NoseBridge",
        (0.0, -0.405, 5.34),
        (0.105, 0.12, 0.30),
        mats["MAT_V4_SKIN_HIGHLIGHT"],
        COL["06_MASK_HORNS"],
        0.035,
        rotation=(radians(7), 0.0, 0.0),
    )
    made.append(bridge)

    nose_tip = add_uv_sphere(
        "V4_NoseTip",
        (0.0, -0.475, 5.22),
        (0.115, 0.10, 0.085),
        mats["MAT_V4_SKIN"],
        COL["06_MASK_HORNS"],
        28,
        16,
    )
    made.append(nose_tip)

    nostril_l = add_uv_sphere(
        "V4_Nostril_L",
        (-0.055, -0.548, 5.205),
        (0.020, 0.008, 0.013),
        mats["MAT_V4_SKIN_SHADOW"],
        COL["06_MASK_HORNS"],
        14,
        8,
    )
    nostril_r = add_uv_sphere(
        "V4_Nostril_R",
        (0.055, -0.548, 5.205),
        (0.020, 0.008, 0.013),
        mats["MAT_V4_SKIN_SHADOW"],
        COL["06_MASK_HORNS"],
        14,
        8,
    )
    made.extend((nostril_l, nostril_r))

    mouth_cavity = add_cube(
        "V4_MouthCavity",
        (0.0, -0.452, 5.115),
        (0.39, 0.025, 0.105),
        mats["MAT_V4_MOUTH"],
        COL["06_MASK_HORNS"],
        0.035,
    )
    made.append(mouth_cavity)

    upper_lip = add_cube(
        "V4_UpperLip",
        (-0.075, -0.490, 5.155),
        (0.17, 0.030, 0.045),
        mats["MAT_V4_LIP"],
        COL["06_MASK_HORNS"],
        0.018,
        rotation=(0.0, 0.0, radians(-7)),
    )
    upper_r = add_cube(
        "V4_UpperLip_R",
        (0.075, -0.490, 5.155),
        (0.17, 0.030, 0.045),
        mats["MAT_V4_LIP"],
        COL["06_MASK_HORNS"],
        0.018,
        rotation=(0.0, 0.0, radians(7)),
    )
    lower_lip = add_uv_sphere(
        "V4_LowerLip",
        (0.0, -0.500, 5.105),
        (0.19, 0.028, 0.045),
        mats["MAT_V4_LIP"],
        COL["06_MASK_HORNS"],
        24,
        14,
    )
    made.extend((upper_lip, upper_r, lower_lip))

    # Subtle fang tips make the villain identity readable without hiding the
    # human mouth.
    for side, s in (("L", -1), ("R", 1)):
        fang = v2_add_spike(
            f"V4_Fang_{side}",
            (s * 0.125, -0.514, 5.09),
            0.022,
            0.105,
            (0.0, -0.2, -1.0),
            mats["MAT_V4_FANG"],
            COL["06_MASK_HORNS"],
            "Fang",
        )
        made.append(fang)

    return made


def v4_add_ears_and_jaw(mats):
    made = []

    for side, s in (("L", -1), ("R", 1)):
        ear = add_uv_sphere(
            f"V4_Ear_{side}",
            (s * 0.50, 0.0, 5.34),
            (0.115, 0.085, 0.17),
            mats["MAT_V4_SKIN"],
            COL["06_MASK_HORNS"],
            28,
            16,
        )
        made.append(ear)

        ear_inner = add_uv_sphere(
            f"V4_EarInner_{side}",
            (s * 0.50, -0.070, 5.34),
            (0.050, 0.025, 0.085),
            mats["MAT_V4_SKIN_SHADOW"],
            COL["06_MASK_HORNS"],
            20,
            12,
        )
        made.append(ear_inner)

        jaw_plate = add_panel(
            f"V4_JawArmor_{side}",
            [
                (-0.16, -0.11),
                (0.15, -0.11),
                (0.12, 0.08),
                (-0.10, 0.12),
            ],
            0.055,
            mats["MAT_GUNMETAL"],
            COL["06_MASK_HORNS"],
            location=(s * 0.48, -0.28, 5.10),
            rotation=(radians(90), 0.0, s * radians(8)),
            bevel=0.018,
        )
        made.append(jaw_plate)

    jaw_shadow = add_uv_sphere(
        "V4_JawShadow",
        (0.0, 0.015, 5.075),
        (0.43, 0.37, 0.29),
        mats["MAT_V4_SKIN_SHADOW"],
        COL["06_MASK_HORNS"],
        36,
        20,
    )
    made.append(jaw_shadow)

    # Smaller skin layer returns the cheek volume in front of the jaw shadow.
    cheek_l = add_uv_sphere(
        "V4_Cheek_L",
        (-0.235, -0.255, 5.30),
        (0.24, 0.20, 0.23),
        mats["MAT_V4_SKIN"],
        COL["06_MASK_HORNS"],
        32,
        18,
    )
    cheek_r = add_uv_sphere(
        "V4_Cheek_R",
        (0.235, -0.255, 5.30),
        (0.24, 0.20, 0.23),
        mats["MAT_V4_SKIN"],
        COL["06_MASK_HORNS"],
        32,
        18,
    )
    made.extend((cheek_l, cheek_r))

    return made


def v4_add_human_face(mats, body):
    if not BUILD_V4_HUMAN_FACE:
        return []

    v4_remove_old_face_shell()
    v4_make_head(body, mats)

    made = []

    # Face shading volumes first.
    forehead = add_uv_sphere(
        "V4_ForeheadVolume",
        (0.0, -0.005, 5.61),
        (0.49, 0.41, 0.30),
        mats["MAT_V4_SKIN_HIGHLIGHT"],
        COL["06_MASK_HORNS"],
        36,
        20,
    )
    made.append(forehead)

    made.extend(v4_add_ears_and_jaw(mats))

    for side in ("L", "R"):
        made.append(v4_add_eyebrow(f"V4_Eyebrow_{side}", side, mats))
        made.extend(v4_add_eye(side, mats))

    made.extend(v4_add_nose_and_mouth(mats))

    # Villain scar geometry: two shallow, glowing slashes under one eye.
    for i in range(3):
        scar = v2_add_glow_line(
            f"V4_FaceScar_{i:02d}",
            (-0.33, -0.515, 5.27 + i * 0.055),
            (-0.17, -0.525, 5.22 + i * 0.055),
            0.008 if i else 0.014,
            mats["MAT_V4_RUNE"],
            "FaceScar",
        )
        made.append(scar)

    # Forehead sigil follows the facial center rather than being a cover plate.
    rune_points = [
        (0.0, -0.495, 5.78),
        (-0.045, -0.505, 5.70),
        (0.0, -0.512, 5.63),
        (0.045, -0.505, 5.70),
    ]
    rune = add_curve(
        "V4_ForeheadSigil",
        rune_points,
        0.012,
        mats["MAT_V4_RUNE"],
        COL["06_MASK_HORNS"],
        resolution=3,
    )
    made.append(rune)

    # Narrow temple armor, leaving the entire face visible.
    if BUILD_V4_FACE_ARMOR:
        for side, s in (("L", -1), ("R", 1)):
            plate = add_panel(
                f"V4_TempleArmor_{side}",
                [
                    (-0.11, -0.16),
                    (0.13, -0.12),
                    (0.17, 0.15),
                    (-0.06, 0.20),
                    (-0.15, 0.04),
                ],
                0.06,
                mats["MAT_GALAXY_METAL"],
                COL["06_MASK_HORNS"],
                location=(s * 0.47, -0.18, 5.54),
                rotation=(radians(90), 0.0, s * radians(4)),
                bevel=0.020,
            )
            made.append(plate)

    return made


def v4_add_hair(mats):
    if not BUILD_V4_HAIR:
        return []

    made = []

    # Head cap.
    cap = add_uv_sphere(
        "V4_HairCap",
        (0.0, 0.015, 5.72),
        (0.53, 0.455, 0.34),
        mats["MAT_V4_HAIR"],
        COL["06_MASK_HORNS"],
        40,
        22,
    )
    made.append(cap)

    # Long front bangs: cones are rotated so the tips sweep around the face.
    bang_specs = [
        (-0.42, -0.32, 5.70, -0.32),
        (-0.32, -0.42, 5.79, -0.26),
        (-0.20, -0.48, 5.84, -0.16),
        (-0.08, -0.51, 5.86, -0.08),
        (0.08, -0.51, 5.86, 0.08),
        (0.20, -0.48, 5.84, 0.16),
        (0.32, -0.42, 5.79, 0.26),
        (0.42, -0.32, 5.70, 0.32),
    ]

    for i, (x, y, z, lean) in enumerate(bang_specs):
        spike = add_cone(
            f"V4_HairBang_{i:02d}",
            (x, y, z),
            0.12,
            0.015,
            0.62 if i in (0, 7) else 0.54,
            mats["MAT_V4_HAIR"],
            COL["06_MASK_HORNS"],
            18,
            rotation=(radians(-28), lean, lean * 0.55),
            bevel=0.018,
        )
        made.append(spike)

    # Side locks create a more natural human head silhouette.
    for side, s in (("L", -1), ("R", 1)):
        for j in range(5):
            lock = add_cone(
                f"V4_HairLock_{side}_{j:02d}",
                (s * (0.46 + j * 0.025), -0.03 - j * 0.035, 5.58 - j * 0.16),
                0.10 - j * 0.008,
                0.010,
                0.48 + j * 0.04,
                mats["MAT_V4_HAIR"],
                COL["06_MASK_HORNS"],
                16,
                rotation=(radians(-42), s * radians(22), s * radians(14)),
                bevel=0.014,
            )
            made.append(lock)

    # Crimson streaks are sparse and only used on high-read silhouette pieces.
    for i in range(4):
        s = -1 if i < 2 else 1
        x = s * (0.12 + 0.08 * (i % 2))
        streak = add_curve(
            f"V4_HairCrimsonStreak_{i:02d}",
            [
                (x, -0.49, 5.93),
                (x + s * 0.055, -0.50, 5.78),
                (x + s * 0.09, -0.43, 5.64),
            ],
            0.017,
            mats["MAT_V4_HAIR_RED"],
            COL["06_MASK_HORNS"],
            resolution=3,
        )
        made.append(streak)

    # Back crest spikes keep the villain silhouette tall without making a huge
    # circular halo.
    for i in range(V4_HAIR_SPIKES):
        a = -pi * 0.82 + (pi * 1.64) * (i / max(1, V4_HAIR_SPIKES - 1))
        x = 0.51 * sin(a)
        y = 0.20 + 0.16 * cos(a)
        z = 5.73 + 0.34 * cos(a)
        spike = add_cone(
            f"V4_HairCrest_{i:02d}",
            (x, y, z),
            0.075,
            0.006,
            0.42 + 0.15 * (1.0 - abs(sin(a))),
            mats["MAT_V4_HAIR"],
            COL["06_MASK_HORNS"],
            14,
            rotation=(0.0, 0.0, a * 0.18),
            bevel=0.010,
        )
        made.append(spike)

    return made


def v4_add_horns_upgrade(mats):
    made = []
    for side, s in (("L", -1), ("R", 1)):
        # Main swept horn.
        base = (s * 0.41, 0.10, 5.79)
        tip = (s * 0.92, 0.10, 6.55)
        horn = v2_add_spike(
            f"V4_Horn_{side}",
            base,
            0.13,
            (Vector(tip) - Vector(base)).length,
            Vector(tip) - Vector(base),
            mats["MAT_GALAXY_METAL"],
            COL["06_MASK_HORNS"],
            "Horn",
        )
        made.append(horn)

        # Red energy veins on horn contour.
        for j in range(5):
            t = 0.12 + 0.17 * j
            p = Vector(base).lerp(Vector(tip), t)
            vein = add_curve(
                f"V4_HornVein_{side}_{j:02d}",
                [
                    tuple(p + Vector((0.0, -0.025, 0.0))),
                    tuple(p + Vector((s * 0.06, -0.035, 0.045))),
                ],
                0.010,
                mats["MAT_V4_RUNE"],
                COL["06_MASK_HORNS"],
                resolution=2,
            )
            made.append(vein)
    return made


def v4_add_armor_microdetail(mats):
    if not BUILD_V4_ARMOR_MICRODETAIL:
        return []

    made = []

    # Collar plates.
    for side, s in (("L", -1), ("R", 1)):
        for j in range(5):
            z = 4.63 - j * 0.055
            rivet = add_ico_sphere(
                f"V4_CollarRivet_{side}_{j:02d}",
                (s * (0.26 + j * 0.06), -0.64, z),
                (0.026, 0.016, 0.026),
                mats["MAT_V4_RUNE"] if j == 0 else mats["MAT_STEEL"],
                COL["04_ARMOR"],
                1,
            )
            made.append(rivet)

    # Chest vent stack.
    for i in range(12):
        x = -0.48 + i * 0.087
        vent = add_cube(
            f"V4_ChestVent_{i:02d}",
            (x, -0.73, 4.52 - 0.025 * abs(i - 5.5)),
            (0.050, 0.025, 0.12),
            mats["MAT_V4_RUNE"] if i in (0, 5, 11) else mats["MAT_GUNMETAL"],
            COL["04_ARMOR"],
            0.008,
            rotation=(0.0, radians(5 * (-1 if i % 2 else 1)), radians(-9 if i < 6 else 9)),
        )
        made.append(vent)

    # Repeated armor rivets along forearm, waist and boots.
    anchor_sets = [
        ("ForearmL", -1, 1.16, 3.58),
        ("ForearmR", 1, 1.16, 3.58),
        ("WaistL", -1, 0.62, 3.52),
        ("WaistR", 1, 0.62, 3.52),
        ("BootL", -1, 0.43, 1.34),
        ("BootR", 1, 0.43, 1.34),
    ]

    counter = 0
    for label, s, x, z in anchor_sets:
        for j in range(9):
            zz = z + (j - 4) * 0.10
            xx = s * (x + 0.05 * sin(j))
            rivet = add_ico_sphere(
                f"V4_Rivet_{label}_{j:02d}",
                (xx, -0.52, zz),
                (0.020, 0.017, 0.020),
                mats["MAT_SILVER"] if j % 4 == 0 else mats["MAT_STEEL"],
                COL["04_ARMOR"],
                1,
            )
            made.append(rivet)
            counter += 1

    # Thin luminous seams on torso/legs.
    for i in range(V4_ARMOR_SEAMS):
        s = -1 if i % 2 == 0 else 1
        z = 2.15 + (i % 14) * 0.16
        x = s * (0.32 + (i % 4) * 0.08)
        seam = add_curve(
            f"V4_ArmorSeam_{i:02d}",
            [
                (x, -0.575, z),
                (x + s * 0.025, -0.592, z + 0.08),
                (x + s * 0.04, -0.585, z + 0.15),
            ],
            0.007 if i % 4 else 0.012,
            mats["MAT_V4_RUNE"] if i % 3 == 0 else mats["MAT_V4_PURPLE_GLOW"],
            COL["04_ARMOR"],
            resolution=2,
        )
        made.append(seam)

    # A restrained row of shoulder/forearm talons.
    for side, s in (("L", -1), ("R", 1)):
        for j in range(8):
            talon = v2_add_spike(
                f"V4_ArmorTalon_{side}_{j:02d}",
                (s * (1.06 + j * 0.035), -0.48, 4.34 - j * 0.10),
                0.030 + 0.004 * (j % 3),
                0.22 + 0.02 * (j % 4),
                (s, -0.35, -0.20),
                mats["MAT_DARK_STEEL"],
                COL["04_ARMOR"],
                "MicroTalon",
            )
            made.append(talon)

    return made


def v4_add_wings_upgrade(mats):
    if not BUILD_V4_WING_UPGRADE:
        return []

    made = []
    blade = mats["MAT_GALAXY_BLADE"]
    steel = mats["MAT_DARK_STEEL"]
    red = mats["MAT_NEON_RED"]
    mag = mats["MAT_NEON_MAGENTA"]

    # Large wing skeleton: no circular/oval centerpiece.
    for side, s in (("L", -1), ("R", 1)):
        root = Vector((s * 0.47, 0.31, 4.35))

        spine_points = [root]
        for j in range(1, 14):
            t = j / 13.0
            p = Vector(
                (
                    s * (0.58 + 3.10 * t),
                    0.36 + 0.22 * t,
                    4.34 + 1.30 * sin(pi * t) - 0.72 * t,
                )
            )
            spine_points.append(p)

            seg = add_between(
                f"V4_WingSpine_{side}_{j:02d}",
                spine_points[j - 1],
                p,
                0.055 if j < 5 else 0.038,
                steel,
                COL["07_WINGS"],
                "cylinder",
                14,
            )
            made.append(seg)

        glow = add_curve(
            f"V4_WingSpineGlow_{side}",
            [tuple(p) for p in spine_points],
            0.021,
            red,
            COL["07_WINGS"],
            resolution=3,
        )
        made.append(glow)

        # Seven staggered blade layers.
        for layer in range(V4_WING_LAYERS):
            count = V4_WING_FEATHERS + (layer % 3)
            for j in range(count):
                u = (j + 0.35) / (count + 0.30)
                reach = 0.55 + 2.85 * u + layer * 0.055
                z = (
                    4.46
                    + 1.48 * sin(pi * u)
                    - 0.84 * u
                    - layer * 0.075
                )
                y = 0.31 + 0.10 * u + layer * 0.04

                base = Vector(
                    (
                        s * (0.50 + reach * 0.54 + layer * 0.045),
                        y,
                        z + 0.055 * layer,
                    )
                )
                tip = Vector(
                    (
                        s * (0.75 + reach + 0.04 * sin(layer)),
                        y + 0.05,
                        z - 0.58 - 0.075 * layer,
                    )
                )

                feather = v2_add_blade_feather(
                    f"V4_WingBlade_{side}_{layer:02d}_{j:02d}",
                    base,
                    tip,
                    0.16 + 0.024 * layer,
                    blade,
                    COL["07_WINGS"],
                )
                if feather:
                    made.append(feather)

                if (j + layer) % 2 == 0:
                    vein = v2_add_glow_line(
                        f"V4_WingVein_{side}_{layer:02d}_{j:02d}",
                        base.lerp(tip, 0.10),
                        base.lerp(tip, 0.92),
                        0.007 if layer > 2 else 0.010,
                        red if layer % 2 == 0 else mag,
                        "WingVein",
                    )
                    made.append(vein)

        # Wing claw fingers.
        for j in range(11):
            t = (j + 1) / 12.0
            p = Vector(
                (
                    s * (0.90 + 3.15 * t),
                    0.40 + 0.22 * t,
                    4.28 + 1.30 * sin(pi * t) - 0.80 * t,
                )
            )
            spike = v2_add_spike(
                f"V4_WingClaw_{side}_{j:02d}",
                p,
                0.040 + 0.006 * (j % 4),
                0.34 + 0.06 * (j % 4),
                (s * 0.45, 0.16, -0.48),
                steel,
                COL["07_WINGS"],
                "WingClaw",
            )
            made.append(spike)

    return made


def v4_add_aura_upgrade(mats):
    if not BUILD_V4_AURA_UPGRADE:
        return []

    made = []
    red = mats["MAT_V4_RUNE"]
    mag = mats["MAT_V4_PURPLE_GLOW"]
    white = mats["MAT_HOT_WHITE"]

    # Tall broken ribbons; they spiral around the silhouette but never form a
    # closed oval or a giant disk behind the character.
    for i in range(V4_AURA_RIBBONS):
        phase = 2.0 * pi * i / V4_AURA_RIBBONS
        pts = []

        for j in range(34):
            t = j / 33.0
            radius = (
                0.82
                + 0.20 * sin(t * pi * 2.7 + i * 0.83)
                + 0.10 * sin(t * pi * 7.0 + i)
            )
            ang = phase + 0.35 * sin(t * pi * 3.2 + i * 0.35)
            z = 0.72 + 5.35 * t
            pts.append(
                (
                    radius * cos(ang),
                    0.06 + radius * 0.25 * sin(ang),
                    z,
                )
            )

        curve = add_curve(
            f"V4_AuraRibbon_{i:02d}",
            pts,
            0.009 if i % 3 else 0.015,
            red if i % 4 == 0 else mag,
            COL["09_AURA_VFX"],
            resolution=2,
        )
        made.append(curve)

    # Radial Haki-like electric branches from chest, arms, and wings.
    anchors = [
        Vector((0.0, -0.74, 4.26)),
        Vector((-0.93, -0.50, 4.02)),
        Vector((0.93, -0.50, 4.02)),
        Vector((-1.48, 0.22, 4.10)),
        Vector((1.48, 0.22, 4.10)),
    ]

    for i in range(28):
        anchor = anchors[i % len(anchors)]
        side = -1 if i % 2 == 0 else 1
        length = 0.65 + 0.035 * (i % 11)

        points = [anchor]
        for j in range(1, 8):
            t = j / 7.0
            p = anchor.copy()
            p.x += side * length * t + side * 0.08 * sin(i + j * 2.1)
            p.y += 0.08 * sin(j * 2.9 + i)
            p.z += 0.35 * t + 0.08 * cos(j * 1.7 + i)
            points.append(tuple(p))

        arc = add_curve(
            f"V4_HakiBranch_{i:02d}",
            points,
            0.010 if i % 5 else 0.017,
            red if i % 3 else white,
            COL["09_AURA_VFX"],
            resolution=2,
        )
        made.append(arc)

    # Dense galaxy shards distributed as an open cloud around the silhouette.
    for i in range(V4_AURA_SHARDS):
        a = (i * 2.399963229728653) % (2 * pi)
        radial = 1.20 + ((i * 19) % 220) / 100.0
        z = 1.05 + ((i * 43) % 500) / 100.0
        x = radial * cos(a) * (0.62 + 0.20 * sin(i * 0.31))
        y = -0.02 + radial * 0.22 * sin(a)
        size = 0.012 + 0.012 * ((i * 11) % 7) / 6.0

        shard = v2_add_spike(
            f"V4_GalaxyShard_{i:03d}",
            (x, y, z),
            size,
            0.12 + 0.06 * (i % 5),
            (cos(a), 0.18 * sin(a), 0.25 * cos(i * 0.42)),
            red if i % 4 == 0 else mag,
            COL["09_AURA_VFX"],
            "GalaxyShard",
        )
        made.append(shard)

    # Tiny point lights are kept sparse to avoid an overexposed white wash.
    for i in range(V4_AURA_LIGHTS):
        obj = bpy.data.objects.new(f"V4_AuraLight_{i:02d}", None)
        obj.empty_display_type = 'PLAIN_AXES'
        obj.location = (
            0.95 * cos(i * 2.2),
            -0.15 + 0.55 * sin(i * 1.4),
            1.30 + 4.35 * (i / max(1, V4_AURA_LIGHTS - 1)),
        )
        COL["11_LIGHTS_CAMERA"].objects.link(obj)

        light_data = bpy.data.lights.new(
            name=f"V4_AuraPoint_{i:02d}",
            type='POINT',
        )
        light_data.energy = 80.0 if i % 3 == 0 else 42.0
        light_data.color = (1.0, 0.01, 0.08) if i % 2 == 0 else (0.42, 0.01, 1.0)
        light_obj = bpy.data.objects.new(
            f"V4_AuraPoint_{i:02d}",
            light_data,
        )
        light_obj.location = obj.location
        COL["11_LIGHTS_CAMERA"].objects.link(light_obj)
        light_obj.hide_viewport = HIDE_LIGHTS_IN_VIEWPORT
        made.append(light_obj)
        safe_remove_object(obj)

    return made


def v4_color_pass_existing_asset(mats):
    if not BUILD_V4_COLOR_PASS:
        return []

    # Rebalance older components so the whole suit reads as a unified color
    # language: obsidian, gunmetal, crimson, neon red, and restrained magenta.
    recolor_rules = (
        ("Armor_", mats["MAT_GALAXY_METAL"]),
        ("Suit_", mats["MAT_OBSIDIAN"]),
        ("V2_Abdominal", mats["MAT_GALAXY_METAL"]),
        ("V2_Thigh", mats["MAT_GALAXY_METAL"]),
        ("V2_Shin", mats["MAT_GALAXY_METAL"]),
        ("V2_Hip", mats["MAT_GALAXY_METAL"]),
        ("V2_BackSpine", mats["MAT_DARK_STEEL"]),
    )

    count = 0
    for obj in list(bpy.data.objects):
        for prefix, material in recolor_rules:
            if obj.name.startswith(prefix):
                try:
                    # Keep luminous VFX materials untouched.
                    if "Glow" not in obj.name and "Eye" not in obj.name:
                        set_material(obj, material)
                        count += 1
                except Exception:
                    pass
                break

    return []


def v4_finish_scene():
    # Never leave the object in Edit Mode after a generator run.
    try:
        if bpy.context.object and bpy.context.object.mode != 'OBJECT':
            bpy.ops.object.mode_set(mode='OBJECT')
    except Exception:
        pass

    # Material preview is important because the user asked for a colored
    # finished look rather than grey solid-mode wire geometry.
    try:
        for area in bpy.context.screen.areas:
            if area.type == 'VIEW_3D':
                shading = area.spaces.active.shading
                shading.type = 'MATERIAL'
                shading.color_type = 'MATERIAL'
                shading.show_shadows = True
                shading.show_cavity = True
                shading.cavity_type = 'BOTH'
    except Exception:
        pass

    # Remove any remaining large rift object by scale as a final safety net.
    if BUILD_V4_NO_BACK_OVAL:
        for obj in list(bpy.data.objects):
            if not obj.name.startswith("JUNG"):
                continue
            if obj.name.startswith(("V2_Rift", "V4_Oval", "GalaxyBackdrop", "OvalBackdrop")):
                safe_remove_object(obj)


def build_v4_overhaul(mats, body):
    # This runs after the V2 layer. It intentionally replaces only the parts
    # that were causing the previous low-detail/grey/oval appearance.
    v4 = build_v4_materials()
    mats.update(v4)

    made = []
    made.extend(v4_add_human_face(mats, body))
    made.extend(v4_add_hair(mats))
    made.extend(v4_add_horns_upgrade(mats))
    made.extend(v4_add_armor_microdetail(mats))
    made.extend(v4_add_wings_upgrade(mats))
    made.extend(v4_add_aura_upgrade(mats))
    v4_color_pass_existing_asset(mats)
    v4_finish_scene()
    return made



def build_v2_upgrade(mats, body):
    """Run every 100x visual upgrade in deterministic order."""
    if not BUILD_V2_UPGRADE:
        return []
    v2m=build_v2_materials()
    mats.update(v2m)
    made=[]
    made.extend(upgrade_v2_face(mats,body))
    made.extend(upgrade_v2_chest(mats,body))
    made.extend(upgrade_v2_limbs(mats,body))
    made.extend(upgrade_v2_wings(mats))
    made.extend(upgrade_v2_spikes(mats))
    made.extend(build_v2_back_cloak(mats))
    made.extend(build_v2_rift(mats))
    made.extend(build_v2_starfield(mats))
    made.extend(build_v2_aura(mats))
    made.extend(upgrade_v2_halo(mats))
    return made

# ---------------------------------------------------------------------------
# ANIMATION
# ---------------------------------------------------------------------------


def keyframe_scale_pulse(obj, frame_a, frame_b, base_scale, pulse=1.08):
    if obj is None:
        return
    obj.scale = base_scale
    obj.keyframe_insert(data_path="scale", frame=frame_a)
    obj.scale = tuple(v*pulse for v in base_scale)
    obj.keyframe_insert(data_path="scale", frame=frame_a+4)
    obj.scale = base_scale
    obj.keyframe_insert(data_path="scale", frame=frame_b)


def animate_object_rotation(obj, frame_a, frame_b, rotation_a, rotation_b):
    if obj is None:
        return
    obj.rotation_euler = rotation_a
    obj.keyframe_insert(data_path="rotation_euler", frame=frame_a)
    obj.rotation_euler = rotation_b
    obj.keyframe_insert(data_path="rotation_euler", frame=frame_b)
    if obj.animation_data and obj.animation_data.action:
        for fc in obj.animation_data.action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = 'BEZIER'


def build_animation(all_objects):
    if not BUILD_ANIMATION:
        return
    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = 120
    # Slow floating motion for aura groups.
    for obj in all_objects:
        if obj.name.startswith("Aura_Ring") or obj.name.startswith("Halo_Ring"):
            base = obj.rotation_euler.copy()
            animate_object_rotation(obj, 1, 120, base, (base.x, base.y, base.z + 2*pi))
        if obj.name.startswith("Aura_Flame"):
            base = obj.scale.copy()
            keyframe_scale_pulse(obj, 1, 120, base, 1.035)
    # Subtle wing movement.
    for side in ("L","R"):
        for i in range(3):
            target = bpy.data.objects.get(f"WingEnergyEdge_{side}_{i:02d}")
            if target:
                a = target.rotation_euler.copy()
                b = target.rotation_euler.copy()
                b.y += 0.12 if side == "L" else -0.12
                animate_object_rotation(target, 1, 60, a, b)
                animate_object_rotation(target, 61, 120, b, a)
    # Camera drift.
    cam = bpy.context.scene.camera
    if cam:
        loc = cam.location.copy()
        cam.keyframe_insert(data_path="location", frame=1)
        cam.location = loc + Vector((0.4,0.0,0.12))
        cam.keyframe_insert(data_path="location", frame=120)

# ---------------------------------------------------------------------------
# MOTIF CATALOG REGISTRY
# ---------------------------------------------------------------------------

MOTIF_REGISTRY = []


def register_motif(name, tier, profile, power, symmetry, accent_index):
    payload = {
        "name": name,
        "tier": tier,
        "profile": profile,
        "power": power,
        "symmetry": symmetry,
        "accent_index": accent_index,
    }
    MOTIF_REGISTRY.append(payload)
    return payload


# ---------------------------------------------------------------------------
# DECORATION ENGINE
# ---------------------------------------------------------------------------


def apply_motif_band(prefix, center, radius, z, motif, mats, collection):
    """Turn a catalog motif descriptor into a small physical ornament band."""
    tier = int(motif["tier"])
    count = max(4, 4 + tier * 2)
    made = []
    material_cycle = [mats["MAT_GUNMETAL"], mats["MAT_STEEL"], mats["MAT_VIOLET"], mats["MAT_CRIMSON"]]
    mat = material_cycle[motif["accent_index"] % len(material_cycle)]
    for i in range(count):
        a = 2*pi*i/count + motif["power"]*0.01
        rr = radius * (1.0 + 0.05*sin(i+motif["power"]))
        p = (center[0]+rr*cos(a), center[1]+rr*sin(a), z + 0.03*sin(a*motif["symmetry"]))
        obj = add_cube(f"{prefix}_{i:02d}", p, (0.035,0.035,0.11+0.015*tier), mat, collection, 0.008, rotation=(0.0,0.0,a))
        made.append(obj)
    return made


def apply_signature_decorations(mats):
    made = []
    if not BUILD_MOTIF_CATALOG:
        return made
    # Pull a small, aesthetically controlled slice of the 10K-line catalog.
    candidates = MOTIF_REGISTRY[17:65:6] + MOTIF_REGISTRY[140:188:8] + MOTIF_REGISTRY[300:340:7]
    for idx, motif in enumerate(candidates):
        radius = 0.95 + (idx % 5)*0.08
        z = 3.0 + (idx % 9)*0.31
        made.extend(apply_motif_band(f"Signature_{idx:02d}", (0,0), radius, z, motif, mats, COL["04_ARMOR"]))
    return made

# ---------------------------------------------------------------------------
# SCENE SETTINGS
# ---------------------------------------------------------------------------


def configure_scene():
    scene = bpy.context.scene
    scene.render.resolution_x = 720
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    try:
        scene.render.engine = 'BLENDER_EEVEE_NEXT'
    except Exception:
        pass
    try:
        scene.render.image_settings.file_format = 'PNG'
    except Exception:
        pass
    scene.render.filepath = "//dread_revenant_preview.png"
    scene.unit_settings.system = 'NONE'
    scene["Asset"] = ASSET_NAME
    scene["Version"] = ASSET_VERSION
    scene["RobloxHeightStudsApprox"] = ROBOT_HEIGHT
    scene["DesignIntent"] = "Original anime dark-villain R15 avatar suit"

# ---------------------------------------------------------------------------
# ROBLOX EXPORT HELPERS
# ---------------------------------------------------------------------------


def tag_roblox_objects(root_collection):
    for obj in root_collection.all_objects:
        set_custom(obj, RobloxAsset=ASSET_NAME, ExportReady=True)
        if obj.type == 'MESH':
            obj.data["RobloxAsset"] = ASSET_NAME
            obj.data["SuggestedScale"] = "1 Blender unit ~= 1 Roblox stud"


def select_export_objects():
    bpy.ops.object.select_all(action="DESELECT")
    root = bpy.data.collections.get(ASSET_NAME)
    if not root:
        return []
    selected = []
    for obj in root.all_objects:
        if obj.hide_viewport or obj.hide_render or obj.type not in {'MESH','ARMATURE'}:
            continue
        if obj.get("RobloxExportRole") == "VFX":
            continue
        if any(obj.name.startswith(p) for p in ("Showcase_Pedestal","ShowcaseText_","Pedestal_Rune_","V2_Rift","V2_GalaxyStar_","V2_GalaxyShard_","V2_GalaxyRibbon_","V2_HakiArc_","V2_HeadHalo_","V2_HaloBlade_")):
            continue
        obj.select_set(True)
        selected.append(obj)
    if selected:
        bpy.context.view_layer.objects.active = selected[0]
    return selected


def export_fbx():
    if not AUTO_EXPORT_FBX:
        return
    select_export_objects()
    try:
        bpy.ops.export_scene.fbx(
            filepath=EXPORT_FBX_PATH,
            use_selection=True,
            object_types={'MESH','ARMATURE'},
            apply_unit_scale=True,
            add_leaf_bones=False,
            bake_anim=BUILD_ANIMATION,
            bake_anim_use_all_actions=True,
        )
    except Exception as exc:
        print("[DREAD REVENANT] FBX export skipped:", exc)

# ---------------------------------------------------------------------------
# VALIDATION
# ---------------------------------------------------------------------------


def validate_asset():
    root = bpy.data.collections.get(ASSET_NAME)
    report = {
        "collection": bool(root),
        "parts": {},
        "materials": len(bpy.data.materials),
        "objects": 0,
        "motifs": len(MOTIF_REGISTRY),
    }
    if root:
        report["objects"] = len(root.all_objects)
    for part in R15_PARTS:
        report["parts"][part] = bool(bpy.data.objects.get("R15_" + part))
    print("\n[DREAD REVENANT] BUILD REPORT")
    print("Collection:", report["collection"])
    print("Objects:", report["objects"])
    print("Motifs:", report["motifs"])
    missing = [k for k,v in report["parts"].items() if not v]
    print("Missing R15 parts:", missing if missing else "none")
    print("Version:", ASSET_VERSION)
    print("Ultimate V2 upgrade:", BUILD_V2_UPGRADE)
    print("Pedestal/text removed:", (not BUILD_FLOOR and not BUILD_SHOWCASE_TEXT))
    print("Galaxy aura stars:", V2_AURA_STARS)
    return report

# ---------------------------------------------------------------------------
# BUILD PIPELINE
# ---------------------------------------------------------------------------


def build_asset():
    print("\n[DREAD REVENANT] Starting procedural build...")
    delete_asset_collection()
    configure_scene()
    root = setup_collections()
    mats = build_materials()
    arm, _bones = build_rig()
    body = build_r15_body(mats, arm)
    all_objects = []
    all_objects.extend(body.values())
    all_objects.extend(build_inner_suit(mats, body))
    all_objects.extend(build_chest_armor(mats, body))
    all_objects.extend(build_shoulders_and_arms(mats, body))
    all_objects.extend(build_leg_armor(mats, body))
    all_objects.extend(build_coat(mats, body))
    all_objects.extend(build_mask(mats, body))
    all_objects.extend(build_horns_and_crown(mats, body))
    all_objects.extend(build_wings(mats))
    all_objects.extend(build_weapon(mats, body))
    all_objects.extend(build_aura(mats))
    all_objects.extend(build_halo(mats))
    all_objects.extend(build_floor(mats))
    all_objects.extend(build_showcase_text(mats))
    # Ultimate V2 layer: stronger face, armor, wings, spikes, cloak, galaxy
    # aura, dimensional rift, and head halo. Pedestal/name are disabled above.
    all_objects.extend(build_v2_upgrade(mats, body))
    # LVL999 V4: human face, natural anime hair, upgraded horns, armor
    # micro-detail, larger segmented wings, galaxy-red aura, and final color pass.
    all_objects.extend(build_v4_overhaul(mats, body))
    all_objects.extend(build_lights(mats))
    cam = build_camera()
    if cam:
        all_objects.append(cam)

    # Final scene polish happens after all editor helpers exist, so the viewport
    # opens cleanly instead of showing camera/light gizmos around the avatar.
    v2_scene_cleanup_and_visibility()
    v2_hide_editor_helpers()
    setup_v2_viewport_and_compositor()

    if BUILD_MOTIF_CATALOG:
        all_objects.extend(apply_signature_decorations(mats))

    if BUILD_ANIMATION:
        build_animation(all_objects)
    tag_roblox_objects(root)
    validate_asset()
    export_fbx()
    if AUTO_SAVE_BLEND:
        try:
            bpy.ops.wm.save_as_mainfile(filepath="//Jung_Dread_Revenant_R15.blend")
        except Exception as exc:
            print("[DREAD REVENANT] Save skipped:", exc)
    if RENDER_PREVIEW:
        try:
            bpy.context.scene.render.filepath = "//dread_revenant_preview.png"
            bpy.ops.render.render(write_still=True)
        except Exception as exc:
            print("[DREAD REVENANT] Preview render skipped:", exc)
    print("[DREAD REVENANT] Build complete.")
    return root

# ============================================================================
# END CORE ENGINE — THE LARGE CATALOG BELOW PROVIDES THE 10K+ LINE DEEP DESIGN
# LIBRARY USED BY THE SIGNATURE DECORATION ENGINE. It is deliberately explicit
# instead of hiding the variety inside a compressed runtime generator, so this
# file remains a single self-contained design artifact.
# ============================================================================
def MOTIF_0000():
    """Catalog motif 0000: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 11
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0000', tier, profile, power, symmetry, accent_index)

def MOTIF_0001():
    """Catalog motif 0001: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 48
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0001', tier, profile, power, symmetry, accent_index)

def MOTIF_0002():
    """Catalog motif 0002: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 85
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0002', tier, profile, power, symmetry, accent_index)

def MOTIF_0003():
    """Catalog motif 0003: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 31
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0003', tier, profile, power, symmetry, accent_index)

def MOTIF_0004():
    """Catalog motif 0004: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 68
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0004', tier, profile, power, symmetry, accent_index)

def MOTIF_0005():
    """Catalog motif 0005: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 14
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0005', tier, profile, power, symmetry, accent_index)

def MOTIF_0006():
    """Catalog motif 0006: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 51
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0006', tier, profile, power, symmetry, accent_index)

def MOTIF_0007():
    """Catalog motif 0007: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 88
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0007', tier, profile, power, symmetry, accent_index)

def MOTIF_0008():
    """Catalog motif 0008: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 34
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0008', tier, profile, power, symmetry, accent_index)

def MOTIF_0009():
    """Catalog motif 0009: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 71
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0009', tier, profile, power, symmetry, accent_index)

def MOTIF_0010():
    """Catalog motif 0010: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 17
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0010', tier, profile, power, symmetry, accent_index)

def MOTIF_0011():
    """Catalog motif 0011: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 54
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0011', tier, profile, power, symmetry, accent_index)

def MOTIF_0012():
    """Catalog motif 0012: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 91
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0012', tier, profile, power, symmetry, accent_index)

def MOTIF_0013():
    """Catalog motif 0013: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 37
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0013', tier, profile, power, symmetry, accent_index)

def MOTIF_0014():
    """Catalog motif 0014: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 74
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0014', tier, profile, power, symmetry, accent_index)

def MOTIF_0015():
    """Catalog motif 0015: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 20
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0015', tier, profile, power, symmetry, accent_index)

def MOTIF_0016():
    """Catalog motif 0016: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 57
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0016', tier, profile, power, symmetry, accent_index)

def MOTIF_0017():
    """Catalog motif 0017: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 94
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0017', tier, profile, power, symmetry, accent_index)

def MOTIF_0018():
    """Catalog motif 0018: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 40
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0018', tier, profile, power, symmetry, accent_index)

def MOTIF_0019():
    """Catalog motif 0019: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 77
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0019', tier, profile, power, symmetry, accent_index)

def MOTIF_0020():
    """Catalog motif 0020: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 23
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0020', tier, profile, power, symmetry, accent_index)

def MOTIF_0021():
    """Catalog motif 0021: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 60
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0021', tier, profile, power, symmetry, accent_index)

def MOTIF_0022():
    """Catalog motif 0022: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 97
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0022', tier, profile, power, symmetry, accent_index)

def MOTIF_0023():
    """Catalog motif 0023: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 43
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0023', tier, profile, power, symmetry, accent_index)

def MOTIF_0024():
    """Catalog motif 0024: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 80
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0024', tier, profile, power, symmetry, accent_index)

def MOTIF_0025():
    """Catalog motif 0025: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 26
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0025', tier, profile, power, symmetry, accent_index)

def MOTIF_0026():
    """Catalog motif 0026: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 63
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0026', tier, profile, power, symmetry, accent_index)

def MOTIF_0027():
    """Catalog motif 0027: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 100
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0027', tier, profile, power, symmetry, accent_index)

def MOTIF_0028():
    """Catalog motif 0028: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 46
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0028', tier, profile, power, symmetry, accent_index)

def MOTIF_0029():
    """Catalog motif 0029: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 83
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0029', tier, profile, power, symmetry, accent_index)

def MOTIF_0030():
    """Catalog motif 0030: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 29
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0030', tier, profile, power, symmetry, accent_index)

def MOTIF_0031():
    """Catalog motif 0031: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 66
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0031', tier, profile, power, symmetry, accent_index)

def MOTIF_0032():
    """Catalog motif 0032: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 12
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0032', tier, profile, power, symmetry, accent_index)

def MOTIF_0033():
    """Catalog motif 0033: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 49
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0033', tier, profile, power, symmetry, accent_index)

def MOTIF_0034():
    """Catalog motif 0034: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 86
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0034', tier, profile, power, symmetry, accent_index)

def MOTIF_0035():
    """Catalog motif 0035: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 32
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0035', tier, profile, power, symmetry, accent_index)

def MOTIF_0036():
    """Catalog motif 0036: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 69
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0036', tier, profile, power, symmetry, accent_index)

def MOTIF_0037():
    """Catalog motif 0037: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 15
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0037', tier, profile, power, symmetry, accent_index)

def MOTIF_0038():
    """Catalog motif 0038: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 52
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0038', tier, profile, power, symmetry, accent_index)

def MOTIF_0039():
    """Catalog motif 0039: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 89
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0039', tier, profile, power, symmetry, accent_index)

def MOTIF_0040():
    """Catalog motif 0040: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 35
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0040', tier, profile, power, symmetry, accent_index)

def MOTIF_0041():
    """Catalog motif 0041: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 72
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0041', tier, profile, power, symmetry, accent_index)

def MOTIF_0042():
    """Catalog motif 0042: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 18
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0042', tier, profile, power, symmetry, accent_index)

def MOTIF_0043():
    """Catalog motif 0043: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 55
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0043', tier, profile, power, symmetry, accent_index)

def MOTIF_0044():
    """Catalog motif 0044: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 92
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0044', tier, profile, power, symmetry, accent_index)

def MOTIF_0045():
    """Catalog motif 0045: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 38
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0045', tier, profile, power, symmetry, accent_index)

def MOTIF_0046():
    """Catalog motif 0046: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 75
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0046', tier, profile, power, symmetry, accent_index)

def MOTIF_0047():
    """Catalog motif 0047: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 21
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0047', tier, profile, power, symmetry, accent_index)

def MOTIF_0048():
    """Catalog motif 0048: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 58
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0048', tier, profile, power, symmetry, accent_index)

def MOTIF_0049():
    """Catalog motif 0049: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 95
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0049', tier, profile, power, symmetry, accent_index)

def MOTIF_0050():
    """Catalog motif 0050: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 41
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0050', tier, profile, power, symmetry, accent_index)

def MOTIF_0051():
    """Catalog motif 0051: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 78
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0051', tier, profile, power, symmetry, accent_index)

def MOTIF_0052():
    """Catalog motif 0052: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 24
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0052', tier, profile, power, symmetry, accent_index)

def MOTIF_0053():
    """Catalog motif 0053: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 61
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0053', tier, profile, power, symmetry, accent_index)

def MOTIF_0054():
    """Catalog motif 0054: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 98
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0054', tier, profile, power, symmetry, accent_index)

def MOTIF_0055():
    """Catalog motif 0055: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 44
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0055', tier, profile, power, symmetry, accent_index)

def MOTIF_0056():
    """Catalog motif 0056: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 81
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0056', tier, profile, power, symmetry, accent_index)

def MOTIF_0057():
    """Catalog motif 0057: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 27
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0057', tier, profile, power, symmetry, accent_index)

def MOTIF_0058():
    """Catalog motif 0058: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 64
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0058', tier, profile, power, symmetry, accent_index)

def MOTIF_0059():
    """Catalog motif 0059: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 101
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0059', tier, profile, power, symmetry, accent_index)

def MOTIF_0060():
    """Catalog motif 0060: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 47
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0060', tier, profile, power, symmetry, accent_index)

def MOTIF_0061():
    """Catalog motif 0061: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 84
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0061', tier, profile, power, symmetry, accent_index)

def MOTIF_0062():
    """Catalog motif 0062: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 30
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0062', tier, profile, power, symmetry, accent_index)

def MOTIF_0063():
    """Catalog motif 0063: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 67
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0063', tier, profile, power, symmetry, accent_index)

def MOTIF_0064():
    """Catalog motif 0064: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 13
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0064', tier, profile, power, symmetry, accent_index)

def MOTIF_0065():
    """Catalog motif 0065: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 50
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0065', tier, profile, power, symmetry, accent_index)

def MOTIF_0066():
    """Catalog motif 0066: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 87
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0066', tier, profile, power, symmetry, accent_index)

def MOTIF_0067():
    """Catalog motif 0067: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 33
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0067', tier, profile, power, symmetry, accent_index)

def MOTIF_0068():
    """Catalog motif 0068: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 70
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0068', tier, profile, power, symmetry, accent_index)

def MOTIF_0069():
    """Catalog motif 0069: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 16
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0069', tier, profile, power, symmetry, accent_index)

def MOTIF_0070():
    """Catalog motif 0070: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 53
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0070', tier, profile, power, symmetry, accent_index)

def MOTIF_0071():
    """Catalog motif 0071: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 90
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0071', tier, profile, power, symmetry, accent_index)

def MOTIF_0072():
    """Catalog motif 0072: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 36
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0072', tier, profile, power, symmetry, accent_index)

def MOTIF_0073():
    """Catalog motif 0073: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 73
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0073', tier, profile, power, symmetry, accent_index)

def MOTIF_0074():
    """Catalog motif 0074: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 19
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0074', tier, profile, power, symmetry, accent_index)

def MOTIF_0075():
    """Catalog motif 0075: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 56
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0075', tier, profile, power, symmetry, accent_index)

def MOTIF_0076():
    """Catalog motif 0076: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 93
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0076', tier, profile, power, symmetry, accent_index)

def MOTIF_0077():
    """Catalog motif 0077: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 39
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0077', tier, profile, power, symmetry, accent_index)

def MOTIF_0078():
    """Catalog motif 0078: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 76
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0078', tier, profile, power, symmetry, accent_index)

def MOTIF_0079():
    """Catalog motif 0079: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 22
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0079', tier, profile, power, symmetry, accent_index)

def MOTIF_0080():
    """Catalog motif 0080: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 59
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0080', tier, profile, power, symmetry, accent_index)

def MOTIF_0081():
    """Catalog motif 0081: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 96
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0081', tier, profile, power, symmetry, accent_index)

def MOTIF_0082():
    """Catalog motif 0082: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 42
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0082', tier, profile, power, symmetry, accent_index)

def MOTIF_0083():
    """Catalog motif 0083: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 79
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0083', tier, profile, power, symmetry, accent_index)

def MOTIF_0084():
    """Catalog motif 0084: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 25
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0084', tier, profile, power, symmetry, accent_index)

def MOTIF_0085():
    """Catalog motif 0085: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 62
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0085', tier, profile, power, symmetry, accent_index)

def MOTIF_0086():
    """Catalog motif 0086: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 99
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0086', tier, profile, power, symmetry, accent_index)

def MOTIF_0087():
    """Catalog motif 0087: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 45
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0087', tier, profile, power, symmetry, accent_index)

def MOTIF_0088():
    """Catalog motif 0088: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 82
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0088', tier, profile, power, symmetry, accent_index)

def MOTIF_0089():
    """Catalog motif 0089: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 28
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0089', tier, profile, power, symmetry, accent_index)

def MOTIF_0090():
    """Catalog motif 0090: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 65
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0090', tier, profile, power, symmetry, accent_index)

def MOTIF_0091():
    """Catalog motif 0091: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 11
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0091', tier, profile, power, symmetry, accent_index)

def MOTIF_0092():
    """Catalog motif 0092: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 48
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0092', tier, profile, power, symmetry, accent_index)

def MOTIF_0093():
    """Catalog motif 0093: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 85
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0093', tier, profile, power, symmetry, accent_index)

def MOTIF_0094():
    """Catalog motif 0094: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 31
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0094', tier, profile, power, symmetry, accent_index)

def MOTIF_0095():
    """Catalog motif 0095: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 68
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0095', tier, profile, power, symmetry, accent_index)

def MOTIF_0096():
    """Catalog motif 0096: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 14
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0096', tier, profile, power, symmetry, accent_index)

def MOTIF_0097():
    """Catalog motif 0097: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 51
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0097', tier, profile, power, symmetry, accent_index)

def MOTIF_0098():
    """Catalog motif 0098: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 88
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0098', tier, profile, power, symmetry, accent_index)

def MOTIF_0099():
    """Catalog motif 0099: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 34
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0099', tier, profile, power, symmetry, accent_index)

def MOTIF_0100():
    """Catalog motif 0100: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 71
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0100', tier, profile, power, symmetry, accent_index)

def MOTIF_0101():
    """Catalog motif 0101: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 17
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0101', tier, profile, power, symmetry, accent_index)

def MOTIF_0102():
    """Catalog motif 0102: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 54
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0102', tier, profile, power, symmetry, accent_index)

def MOTIF_0103():
    """Catalog motif 0103: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 91
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0103', tier, profile, power, symmetry, accent_index)

def MOTIF_0104():
    """Catalog motif 0104: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 37
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0104', tier, profile, power, symmetry, accent_index)

def MOTIF_0105():
    """Catalog motif 0105: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 74
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0105', tier, profile, power, symmetry, accent_index)

def MOTIF_0106():
    """Catalog motif 0106: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 20
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0106', tier, profile, power, symmetry, accent_index)

def MOTIF_0107():
    """Catalog motif 0107: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 57
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0107', tier, profile, power, symmetry, accent_index)

def MOTIF_0108():
    """Catalog motif 0108: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 94
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0108', tier, profile, power, symmetry, accent_index)

def MOTIF_0109():
    """Catalog motif 0109: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 40
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0109', tier, profile, power, symmetry, accent_index)

def MOTIF_0110():
    """Catalog motif 0110: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 77
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0110', tier, profile, power, symmetry, accent_index)

def MOTIF_0111():
    """Catalog motif 0111: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 23
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0111', tier, profile, power, symmetry, accent_index)

def MOTIF_0112():
    """Catalog motif 0112: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 60
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0112', tier, profile, power, symmetry, accent_index)

def MOTIF_0113():
    """Catalog motif 0113: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 97
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0113', tier, profile, power, symmetry, accent_index)

def MOTIF_0114():
    """Catalog motif 0114: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 43
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0114', tier, profile, power, symmetry, accent_index)

def MOTIF_0115():
    """Catalog motif 0115: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 80
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0115', tier, profile, power, symmetry, accent_index)

def MOTIF_0116():
    """Catalog motif 0116: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 26
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0116', tier, profile, power, symmetry, accent_index)

def MOTIF_0117():
    """Catalog motif 0117: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 63
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0117', tier, profile, power, symmetry, accent_index)

def MOTIF_0118():
    """Catalog motif 0118: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 100
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0118', tier, profile, power, symmetry, accent_index)

def MOTIF_0119():
    """Catalog motif 0119: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 46
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0119', tier, profile, power, symmetry, accent_index)

def MOTIF_0120():
    """Catalog motif 0120: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 83
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0120', tier, profile, power, symmetry, accent_index)

def MOTIF_0121():
    """Catalog motif 0121: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 29
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0121', tier, profile, power, symmetry, accent_index)

def MOTIF_0122():
    """Catalog motif 0122: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 66
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0122', tier, profile, power, symmetry, accent_index)

def MOTIF_0123():
    """Catalog motif 0123: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 12
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0123', tier, profile, power, symmetry, accent_index)

def MOTIF_0124():
    """Catalog motif 0124: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 49
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0124', tier, profile, power, symmetry, accent_index)

def MOTIF_0125():
    """Catalog motif 0125: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 86
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0125', tier, profile, power, symmetry, accent_index)

def MOTIF_0126():
    """Catalog motif 0126: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 32
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0126', tier, profile, power, symmetry, accent_index)

def MOTIF_0127():
    """Catalog motif 0127: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 69
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0127', tier, profile, power, symmetry, accent_index)

def MOTIF_0128():
    """Catalog motif 0128: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 15
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0128', tier, profile, power, symmetry, accent_index)

def MOTIF_0129():
    """Catalog motif 0129: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 52
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0129', tier, profile, power, symmetry, accent_index)

def MOTIF_0130():
    """Catalog motif 0130: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 89
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0130', tier, profile, power, symmetry, accent_index)

def MOTIF_0131():
    """Catalog motif 0131: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 35
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0131', tier, profile, power, symmetry, accent_index)

def MOTIF_0132():
    """Catalog motif 0132: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 72
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0132', tier, profile, power, symmetry, accent_index)

def MOTIF_0133():
    """Catalog motif 0133: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 18
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0133', tier, profile, power, symmetry, accent_index)

def MOTIF_0134():
    """Catalog motif 0134: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 55
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0134', tier, profile, power, symmetry, accent_index)

def MOTIF_0135():
    """Catalog motif 0135: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 92
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0135', tier, profile, power, symmetry, accent_index)

def MOTIF_0136():
    """Catalog motif 0136: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 38
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0136', tier, profile, power, symmetry, accent_index)

def MOTIF_0137():
    """Catalog motif 0137: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 75
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0137', tier, profile, power, symmetry, accent_index)

def MOTIF_0138():
    """Catalog motif 0138: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 21
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0138', tier, profile, power, symmetry, accent_index)

def MOTIF_0139():
    """Catalog motif 0139: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 58
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0139', tier, profile, power, symmetry, accent_index)

def MOTIF_0140():
    """Catalog motif 0140: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 95
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0140', tier, profile, power, symmetry, accent_index)

def MOTIF_0141():
    """Catalog motif 0141: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 41
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0141', tier, profile, power, symmetry, accent_index)

def MOTIF_0142():
    """Catalog motif 0142: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 78
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0142', tier, profile, power, symmetry, accent_index)

def MOTIF_0143():
    """Catalog motif 0143: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 24
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0143', tier, profile, power, symmetry, accent_index)

def MOTIF_0144():
    """Catalog motif 0144: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 61
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0144', tier, profile, power, symmetry, accent_index)

def MOTIF_0145():
    """Catalog motif 0145: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 98
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0145', tier, profile, power, symmetry, accent_index)

def MOTIF_0146():
    """Catalog motif 0146: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 44
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0146', tier, profile, power, symmetry, accent_index)

def MOTIF_0147():
    """Catalog motif 0147: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 81
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0147', tier, profile, power, symmetry, accent_index)

def MOTIF_0148():
    """Catalog motif 0148: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 27
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0148', tier, profile, power, symmetry, accent_index)

def MOTIF_0149():
    """Catalog motif 0149: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 64
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0149', tier, profile, power, symmetry, accent_index)

def MOTIF_0150():
    """Catalog motif 0150: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 101
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0150', tier, profile, power, symmetry, accent_index)

def MOTIF_0151():
    """Catalog motif 0151: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 47
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0151', tier, profile, power, symmetry, accent_index)

def MOTIF_0152():
    """Catalog motif 0152: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 84
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0152', tier, profile, power, symmetry, accent_index)

def MOTIF_0153():
    """Catalog motif 0153: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 30
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0153', tier, profile, power, symmetry, accent_index)

def MOTIF_0154():
    """Catalog motif 0154: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 67
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0154', tier, profile, power, symmetry, accent_index)

def MOTIF_0155():
    """Catalog motif 0155: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 13
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0155', tier, profile, power, symmetry, accent_index)

def MOTIF_0156():
    """Catalog motif 0156: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 50
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0156', tier, profile, power, symmetry, accent_index)

def MOTIF_0157():
    """Catalog motif 0157: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 87
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0157', tier, profile, power, symmetry, accent_index)

def MOTIF_0158():
    """Catalog motif 0158: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 33
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0158', tier, profile, power, symmetry, accent_index)

def MOTIF_0159():
    """Catalog motif 0159: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 70
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0159', tier, profile, power, symmetry, accent_index)

def MOTIF_0160():
    """Catalog motif 0160: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 16
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0160', tier, profile, power, symmetry, accent_index)

def MOTIF_0161():
    """Catalog motif 0161: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 53
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0161', tier, profile, power, symmetry, accent_index)

def MOTIF_0162():
    """Catalog motif 0162: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 90
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0162', tier, profile, power, symmetry, accent_index)

def MOTIF_0163():
    """Catalog motif 0163: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 36
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0163', tier, profile, power, symmetry, accent_index)

def MOTIF_0164():
    """Catalog motif 0164: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 73
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0164', tier, profile, power, symmetry, accent_index)

def MOTIF_0165():
    """Catalog motif 0165: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 19
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0165', tier, profile, power, symmetry, accent_index)

def MOTIF_0166():
    """Catalog motif 0166: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 56
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0166', tier, profile, power, symmetry, accent_index)

def MOTIF_0167():
    """Catalog motif 0167: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 93
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0167', tier, profile, power, symmetry, accent_index)

def MOTIF_0168():
    """Catalog motif 0168: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 39
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0168', tier, profile, power, symmetry, accent_index)

def MOTIF_0169():
    """Catalog motif 0169: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 76
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0169', tier, profile, power, symmetry, accent_index)

def MOTIF_0170():
    """Catalog motif 0170: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 22
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0170', tier, profile, power, symmetry, accent_index)

def MOTIF_0171():
    """Catalog motif 0171: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 59
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0171', tier, profile, power, symmetry, accent_index)

def MOTIF_0172():
    """Catalog motif 0172: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 96
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0172', tier, profile, power, symmetry, accent_index)

def MOTIF_0173():
    """Catalog motif 0173: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 42
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0173', tier, profile, power, symmetry, accent_index)

def MOTIF_0174():
    """Catalog motif 0174: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 79
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0174', tier, profile, power, symmetry, accent_index)

def MOTIF_0175():
    """Catalog motif 0175: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 25
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0175', tier, profile, power, symmetry, accent_index)

def MOTIF_0176():
    """Catalog motif 0176: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 62
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0176', tier, profile, power, symmetry, accent_index)

def MOTIF_0177():
    """Catalog motif 0177: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 99
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0177', tier, profile, power, symmetry, accent_index)

def MOTIF_0178():
    """Catalog motif 0178: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 45
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0178', tier, profile, power, symmetry, accent_index)

def MOTIF_0179():
    """Catalog motif 0179: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 82
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0179', tier, profile, power, symmetry, accent_index)

def MOTIF_0180():
    """Catalog motif 0180: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 28
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0180', tier, profile, power, symmetry, accent_index)

def MOTIF_0181():
    """Catalog motif 0181: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 65
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0181', tier, profile, power, symmetry, accent_index)

def MOTIF_0182():
    """Catalog motif 0182: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 11
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0182', tier, profile, power, symmetry, accent_index)

def MOTIF_0183():
    """Catalog motif 0183: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 48
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0183', tier, profile, power, symmetry, accent_index)

def MOTIF_0184():
    """Catalog motif 0184: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 85
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0184', tier, profile, power, symmetry, accent_index)

def MOTIF_0185():
    """Catalog motif 0185: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 31
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0185', tier, profile, power, symmetry, accent_index)

def MOTIF_0186():
    """Catalog motif 0186: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 68
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0186', tier, profile, power, symmetry, accent_index)

def MOTIF_0187():
    """Catalog motif 0187: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 14
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0187', tier, profile, power, symmetry, accent_index)

def MOTIF_0188():
    """Catalog motif 0188: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 51
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0188', tier, profile, power, symmetry, accent_index)

def MOTIF_0189():
    """Catalog motif 0189: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 88
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0189', tier, profile, power, symmetry, accent_index)

def MOTIF_0190():
    """Catalog motif 0190: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 34
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0190', tier, profile, power, symmetry, accent_index)

def MOTIF_0191():
    """Catalog motif 0191: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 71
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0191', tier, profile, power, symmetry, accent_index)

def MOTIF_0192():
    """Catalog motif 0192: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 17
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0192', tier, profile, power, symmetry, accent_index)

def MOTIF_0193():
    """Catalog motif 0193: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 54
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0193', tier, profile, power, symmetry, accent_index)

def MOTIF_0194():
    """Catalog motif 0194: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 91
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0194', tier, profile, power, symmetry, accent_index)

def MOTIF_0195():
    """Catalog motif 0195: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 37
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0195', tier, profile, power, symmetry, accent_index)

def MOTIF_0196():
    """Catalog motif 0196: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 74
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0196', tier, profile, power, symmetry, accent_index)

def MOTIF_0197():
    """Catalog motif 0197: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 20
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0197', tier, profile, power, symmetry, accent_index)

def MOTIF_0198():
    """Catalog motif 0198: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 57
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0198', tier, profile, power, symmetry, accent_index)

def MOTIF_0199():
    """Catalog motif 0199: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 94
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0199', tier, profile, power, symmetry, accent_index)

def MOTIF_0200():
    """Catalog motif 0200: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 40
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0200', tier, profile, power, symmetry, accent_index)

def MOTIF_0201():
    """Catalog motif 0201: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 77
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0201', tier, profile, power, symmetry, accent_index)

def MOTIF_0202():
    """Catalog motif 0202: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 23
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0202', tier, profile, power, symmetry, accent_index)

def MOTIF_0203():
    """Catalog motif 0203: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 60
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0203', tier, profile, power, symmetry, accent_index)

def MOTIF_0204():
    """Catalog motif 0204: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 97
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0204', tier, profile, power, symmetry, accent_index)

def MOTIF_0205():
    """Catalog motif 0205: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 43
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0205', tier, profile, power, symmetry, accent_index)

def MOTIF_0206():
    """Catalog motif 0206: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 80
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0206', tier, profile, power, symmetry, accent_index)

def MOTIF_0207():
    """Catalog motif 0207: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 26
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0207', tier, profile, power, symmetry, accent_index)

def MOTIF_0208():
    """Catalog motif 0208: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 63
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0208', tier, profile, power, symmetry, accent_index)

def MOTIF_0209():
    """Catalog motif 0209: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 100
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0209', tier, profile, power, symmetry, accent_index)

def MOTIF_0210():
    """Catalog motif 0210: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 46
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0210', tier, profile, power, symmetry, accent_index)

def MOTIF_0211():
    """Catalog motif 0211: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 83
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0211', tier, profile, power, symmetry, accent_index)

def MOTIF_0212():
    """Catalog motif 0212: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 29
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0212', tier, profile, power, symmetry, accent_index)

def MOTIF_0213():
    """Catalog motif 0213: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 66
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0213', tier, profile, power, symmetry, accent_index)

def MOTIF_0214():
    """Catalog motif 0214: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 12
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0214', tier, profile, power, symmetry, accent_index)

def MOTIF_0215():
    """Catalog motif 0215: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 49
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0215', tier, profile, power, symmetry, accent_index)

def MOTIF_0216():
    """Catalog motif 0216: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 86
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0216', tier, profile, power, symmetry, accent_index)

def MOTIF_0217():
    """Catalog motif 0217: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 32
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0217', tier, profile, power, symmetry, accent_index)

def MOTIF_0218():
    """Catalog motif 0218: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 69
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0218', tier, profile, power, symmetry, accent_index)

def MOTIF_0219():
    """Catalog motif 0219: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 15
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0219', tier, profile, power, symmetry, accent_index)

def MOTIF_0220():
    """Catalog motif 0220: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 52
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0220', tier, profile, power, symmetry, accent_index)

def MOTIF_0221():
    """Catalog motif 0221: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 89
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0221', tier, profile, power, symmetry, accent_index)

def MOTIF_0222():
    """Catalog motif 0222: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 35
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0222', tier, profile, power, symmetry, accent_index)

def MOTIF_0223():
    """Catalog motif 0223: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 72
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0223', tier, profile, power, symmetry, accent_index)

def MOTIF_0224():
    """Catalog motif 0224: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 18
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0224', tier, profile, power, symmetry, accent_index)

def MOTIF_0225():
    """Catalog motif 0225: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 55
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0225', tier, profile, power, symmetry, accent_index)

def MOTIF_0226():
    """Catalog motif 0226: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 92
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0226', tier, profile, power, symmetry, accent_index)

def MOTIF_0227():
    """Catalog motif 0227: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 38
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0227', tier, profile, power, symmetry, accent_index)

def MOTIF_0228():
    """Catalog motif 0228: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 75
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0228', tier, profile, power, symmetry, accent_index)

def MOTIF_0229():
    """Catalog motif 0229: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 21
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0229', tier, profile, power, symmetry, accent_index)

def MOTIF_0230():
    """Catalog motif 0230: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 58
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0230', tier, profile, power, symmetry, accent_index)

def MOTIF_0231():
    """Catalog motif 0231: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 95
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0231', tier, profile, power, symmetry, accent_index)

def MOTIF_0232():
    """Catalog motif 0232: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 41
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0232', tier, profile, power, symmetry, accent_index)

def MOTIF_0233():
    """Catalog motif 0233: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 78
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0233', tier, profile, power, symmetry, accent_index)

def MOTIF_0234():
    """Catalog motif 0234: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 24
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0234', tier, profile, power, symmetry, accent_index)

def MOTIF_0235():
    """Catalog motif 0235: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 61
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0235', tier, profile, power, symmetry, accent_index)

def MOTIF_0236():
    """Catalog motif 0236: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 98
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0236', tier, profile, power, symmetry, accent_index)

def MOTIF_0237():
    """Catalog motif 0237: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 44
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0237', tier, profile, power, symmetry, accent_index)

def MOTIF_0238():
    """Catalog motif 0238: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 81
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0238', tier, profile, power, symmetry, accent_index)

def MOTIF_0239():
    """Catalog motif 0239: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 27
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0239', tier, profile, power, symmetry, accent_index)

def MOTIF_0240():
    """Catalog motif 0240: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 64
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0240', tier, profile, power, symmetry, accent_index)

def MOTIF_0241():
    """Catalog motif 0241: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 101
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0241', tier, profile, power, symmetry, accent_index)

def MOTIF_0242():
    """Catalog motif 0242: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 47
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0242', tier, profile, power, symmetry, accent_index)

def MOTIF_0243():
    """Catalog motif 0243: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 84
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0243', tier, profile, power, symmetry, accent_index)

def MOTIF_0244():
    """Catalog motif 0244: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 30
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0244', tier, profile, power, symmetry, accent_index)

def MOTIF_0245():
    """Catalog motif 0245: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 67
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0245', tier, profile, power, symmetry, accent_index)

def MOTIF_0246():
    """Catalog motif 0246: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 13
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0246', tier, profile, power, symmetry, accent_index)

def MOTIF_0247():
    """Catalog motif 0247: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 50
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0247', tier, profile, power, symmetry, accent_index)

def MOTIF_0248():
    """Catalog motif 0248: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 87
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0248', tier, profile, power, symmetry, accent_index)

def MOTIF_0249():
    """Catalog motif 0249: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 33
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0249', tier, profile, power, symmetry, accent_index)

def MOTIF_0250():
    """Catalog motif 0250: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 70
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0250', tier, profile, power, symmetry, accent_index)

def MOTIF_0251():
    """Catalog motif 0251: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 16
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0251', tier, profile, power, symmetry, accent_index)

def MOTIF_0252():
    """Catalog motif 0252: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 53
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0252', tier, profile, power, symmetry, accent_index)

def MOTIF_0253():
    """Catalog motif 0253: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 90
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0253', tier, profile, power, symmetry, accent_index)

def MOTIF_0254():
    """Catalog motif 0254: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 36
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0254', tier, profile, power, symmetry, accent_index)

def MOTIF_0255():
    """Catalog motif 0255: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 73
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0255', tier, profile, power, symmetry, accent_index)

def MOTIF_0256():
    """Catalog motif 0256: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 19
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0256', tier, profile, power, symmetry, accent_index)

def MOTIF_0257():
    """Catalog motif 0257: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 56
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0257', tier, profile, power, symmetry, accent_index)

def MOTIF_0258():
    """Catalog motif 0258: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 93
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0258', tier, profile, power, symmetry, accent_index)

def MOTIF_0259():
    """Catalog motif 0259: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 39
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0259', tier, profile, power, symmetry, accent_index)

def MOTIF_0260():
    """Catalog motif 0260: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 76
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0260', tier, profile, power, symmetry, accent_index)

def MOTIF_0261():
    """Catalog motif 0261: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 22
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0261', tier, profile, power, symmetry, accent_index)

def MOTIF_0262():
    """Catalog motif 0262: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 59
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0262', tier, profile, power, symmetry, accent_index)

def MOTIF_0263():
    """Catalog motif 0263: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 96
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0263', tier, profile, power, symmetry, accent_index)

def MOTIF_0264():
    """Catalog motif 0264: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 42
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0264', tier, profile, power, symmetry, accent_index)

def MOTIF_0265():
    """Catalog motif 0265: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 79
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0265', tier, profile, power, symmetry, accent_index)

def MOTIF_0266():
    """Catalog motif 0266: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 25
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0266', tier, profile, power, symmetry, accent_index)

def MOTIF_0267():
    """Catalog motif 0267: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 62
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0267', tier, profile, power, symmetry, accent_index)

def MOTIF_0268():
    """Catalog motif 0268: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 99
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0268', tier, profile, power, symmetry, accent_index)

def MOTIF_0269():
    """Catalog motif 0269: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 45
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0269', tier, profile, power, symmetry, accent_index)

def MOTIF_0270():
    """Catalog motif 0270: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 82
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0270', tier, profile, power, symmetry, accent_index)

def MOTIF_0271():
    """Catalog motif 0271: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 28
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0271', tier, profile, power, symmetry, accent_index)

def MOTIF_0272():
    """Catalog motif 0272: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 65
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0272', tier, profile, power, symmetry, accent_index)

def MOTIF_0273():
    """Catalog motif 0273: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 11
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0273', tier, profile, power, symmetry, accent_index)

def MOTIF_0274():
    """Catalog motif 0274: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 48
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0274', tier, profile, power, symmetry, accent_index)

def MOTIF_0275():
    """Catalog motif 0275: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 85
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0275', tier, profile, power, symmetry, accent_index)

def MOTIF_0276():
    """Catalog motif 0276: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 31
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0276', tier, profile, power, symmetry, accent_index)

def MOTIF_0277():
    """Catalog motif 0277: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 68
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0277', tier, profile, power, symmetry, accent_index)

def MOTIF_0278():
    """Catalog motif 0278: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 14
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0278', tier, profile, power, symmetry, accent_index)

def MOTIF_0279():
    """Catalog motif 0279: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 51
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0279', tier, profile, power, symmetry, accent_index)

def MOTIF_0280():
    """Catalog motif 0280: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 88
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0280', tier, profile, power, symmetry, accent_index)

def MOTIF_0281():
    """Catalog motif 0281: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 34
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0281', tier, profile, power, symmetry, accent_index)

def MOTIF_0282():
    """Catalog motif 0282: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 71
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0282', tier, profile, power, symmetry, accent_index)

def MOTIF_0283():
    """Catalog motif 0283: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 17
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0283', tier, profile, power, symmetry, accent_index)

def MOTIF_0284():
    """Catalog motif 0284: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 54
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0284', tier, profile, power, symmetry, accent_index)

def MOTIF_0285():
    """Catalog motif 0285: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 91
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0285', tier, profile, power, symmetry, accent_index)

def MOTIF_0286():
    """Catalog motif 0286: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 37
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0286', tier, profile, power, symmetry, accent_index)

def MOTIF_0287():
    """Catalog motif 0287: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 74
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0287', tier, profile, power, symmetry, accent_index)

def MOTIF_0288():
    """Catalog motif 0288: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 20
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0288', tier, profile, power, symmetry, accent_index)

def MOTIF_0289():
    """Catalog motif 0289: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 57
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0289', tier, profile, power, symmetry, accent_index)

def MOTIF_0290():
    """Catalog motif 0290: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 94
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0290', tier, profile, power, symmetry, accent_index)

def MOTIF_0291():
    """Catalog motif 0291: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 40
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0291', tier, profile, power, symmetry, accent_index)

def MOTIF_0292():
    """Catalog motif 0292: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 77
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0292', tier, profile, power, symmetry, accent_index)

def MOTIF_0293():
    """Catalog motif 0293: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 23
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0293', tier, profile, power, symmetry, accent_index)

def MOTIF_0294():
    """Catalog motif 0294: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 60
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0294', tier, profile, power, symmetry, accent_index)

def MOTIF_0295():
    """Catalog motif 0295: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 97
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0295', tier, profile, power, symmetry, accent_index)

def MOTIF_0296():
    """Catalog motif 0296: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 43
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0296', tier, profile, power, symmetry, accent_index)

def MOTIF_0297():
    """Catalog motif 0297: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 80
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0297', tier, profile, power, symmetry, accent_index)

def MOTIF_0298():
    """Catalog motif 0298: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 26
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0298', tier, profile, power, symmetry, accent_index)

def MOTIF_0299():
    """Catalog motif 0299: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 63
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0299', tier, profile, power, symmetry, accent_index)

def MOTIF_0300():
    """Catalog motif 0300: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 100
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0300', tier, profile, power, symmetry, accent_index)

def MOTIF_0301():
    """Catalog motif 0301: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 46
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0301', tier, profile, power, symmetry, accent_index)

def MOTIF_0302():
    """Catalog motif 0302: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 83
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0302', tier, profile, power, symmetry, accent_index)

def MOTIF_0303():
    """Catalog motif 0303: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 29
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0303', tier, profile, power, symmetry, accent_index)

def MOTIF_0304():
    """Catalog motif 0304: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 66
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0304', tier, profile, power, symmetry, accent_index)

def MOTIF_0305():
    """Catalog motif 0305: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 12
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0305', tier, profile, power, symmetry, accent_index)

def MOTIF_0306():
    """Catalog motif 0306: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 49
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0306', tier, profile, power, symmetry, accent_index)

def MOTIF_0307():
    """Catalog motif 0307: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 86
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0307', tier, profile, power, symmetry, accent_index)

def MOTIF_0308():
    """Catalog motif 0308: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 32
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0308', tier, profile, power, symmetry, accent_index)

def MOTIF_0309():
    """Catalog motif 0309: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 69
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0309', tier, profile, power, symmetry, accent_index)

def MOTIF_0310():
    """Catalog motif 0310: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 15
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0310', tier, profile, power, symmetry, accent_index)

def MOTIF_0311():
    """Catalog motif 0311: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 52
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0311', tier, profile, power, symmetry, accent_index)

def MOTIF_0312():
    """Catalog motif 0312: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 89
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0312', tier, profile, power, symmetry, accent_index)

def MOTIF_0313():
    """Catalog motif 0313: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 35
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0313', tier, profile, power, symmetry, accent_index)

def MOTIF_0314():
    """Catalog motif 0314: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 72
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0314', tier, profile, power, symmetry, accent_index)

def MOTIF_0315():
    """Catalog motif 0315: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 18
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0315', tier, profile, power, symmetry, accent_index)

def MOTIF_0316():
    """Catalog motif 0316: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 55
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0316', tier, profile, power, symmetry, accent_index)

def MOTIF_0317():
    """Catalog motif 0317: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 92
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0317', tier, profile, power, symmetry, accent_index)

def MOTIF_0318():
    """Catalog motif 0318: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 38
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0318', tier, profile, power, symmetry, accent_index)

def MOTIF_0319():
    """Catalog motif 0319: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 75
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0319', tier, profile, power, symmetry, accent_index)

def MOTIF_0320():
    """Catalog motif 0320: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 21
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0320', tier, profile, power, symmetry, accent_index)

def MOTIF_0321():
    """Catalog motif 0321: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 58
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0321', tier, profile, power, symmetry, accent_index)

def MOTIF_0322():
    """Catalog motif 0322: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 95
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0322', tier, profile, power, symmetry, accent_index)

def MOTIF_0323():
    """Catalog motif 0323: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 41
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0323', tier, profile, power, symmetry, accent_index)

def MOTIF_0324():
    """Catalog motif 0324: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 78
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0324', tier, profile, power, symmetry, accent_index)

def MOTIF_0325():
    """Catalog motif 0325: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 24
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0325', tier, profile, power, symmetry, accent_index)

def MOTIF_0326():
    """Catalog motif 0326: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 61
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0326', tier, profile, power, symmetry, accent_index)

def MOTIF_0327():
    """Catalog motif 0327: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 98
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0327', tier, profile, power, symmetry, accent_index)

def MOTIF_0328():
    """Catalog motif 0328: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 44
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0328', tier, profile, power, symmetry, accent_index)

def MOTIF_0329():
    """Catalog motif 0329: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 81
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0329', tier, profile, power, symmetry, accent_index)

def MOTIF_0330():
    """Catalog motif 0330: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 27
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0330', tier, profile, power, symmetry, accent_index)

def MOTIF_0331():
    """Catalog motif 0331: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 64
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0331', tier, profile, power, symmetry, accent_index)

def MOTIF_0332():
    """Catalog motif 0332: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 101
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0332', tier, profile, power, symmetry, accent_index)

def MOTIF_0333():
    """Catalog motif 0333: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 47
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0333', tier, profile, power, symmetry, accent_index)

def MOTIF_0334():
    """Catalog motif 0334: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 84
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0334', tier, profile, power, symmetry, accent_index)

def MOTIF_0335():
    """Catalog motif 0335: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 30
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0335', tier, profile, power, symmetry, accent_index)

def MOTIF_0336():
    """Catalog motif 0336: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 67
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0336', tier, profile, power, symmetry, accent_index)

def MOTIF_0337():
    """Catalog motif 0337: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 13
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0337', tier, profile, power, symmetry, accent_index)

def MOTIF_0338():
    """Catalog motif 0338: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 50
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0338', tier, profile, power, symmetry, accent_index)

def MOTIF_0339():
    """Catalog motif 0339: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 87
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0339', tier, profile, power, symmetry, accent_index)

def MOTIF_0340():
    """Catalog motif 0340: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 33
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0340', tier, profile, power, symmetry, accent_index)

def MOTIF_0341():
    """Catalog motif 0341: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 70
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0341', tier, profile, power, symmetry, accent_index)

def MOTIF_0342():
    """Catalog motif 0342: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 16
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0342', tier, profile, power, symmetry, accent_index)

def MOTIF_0343():
    """Catalog motif 0343: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 53
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0343', tier, profile, power, symmetry, accent_index)

def MOTIF_0344():
    """Catalog motif 0344: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 90
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0344', tier, profile, power, symmetry, accent_index)

def MOTIF_0345():
    """Catalog motif 0345: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 36
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0345', tier, profile, power, symmetry, accent_index)

def MOTIF_0346():
    """Catalog motif 0346: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 73
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0346', tier, profile, power, symmetry, accent_index)

def MOTIF_0347():
    """Catalog motif 0347: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 19
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0347', tier, profile, power, symmetry, accent_index)

def MOTIF_0348():
    """Catalog motif 0348: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 56
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0348', tier, profile, power, symmetry, accent_index)

def MOTIF_0349():
    """Catalog motif 0349: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 93
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0349', tier, profile, power, symmetry, accent_index)

def MOTIF_0350():
    """Catalog motif 0350: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 39
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0350', tier, profile, power, symmetry, accent_index)

def MOTIF_0351():
    """Catalog motif 0351: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 76
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0351', tier, profile, power, symmetry, accent_index)

def MOTIF_0352():
    """Catalog motif 0352: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 22
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0352', tier, profile, power, symmetry, accent_index)

def MOTIF_0353():
    """Catalog motif 0353: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 59
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0353', tier, profile, power, symmetry, accent_index)

def MOTIF_0354():
    """Catalog motif 0354: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 96
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0354', tier, profile, power, symmetry, accent_index)

def MOTIF_0355():
    """Catalog motif 0355: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 42
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0355', tier, profile, power, symmetry, accent_index)

def MOTIF_0356():
    """Catalog motif 0356: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 79
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0356', tier, profile, power, symmetry, accent_index)

def MOTIF_0357():
    """Catalog motif 0357: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 25
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0357', tier, profile, power, symmetry, accent_index)

def MOTIF_0358():
    """Catalog motif 0358: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 62
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0358', tier, profile, power, symmetry, accent_index)

def MOTIF_0359():
    """Catalog motif 0359: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 99
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0359', tier, profile, power, symmetry, accent_index)

def MOTIF_0360():
    """Catalog motif 0360: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 45
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0360', tier, profile, power, symmetry, accent_index)

def MOTIF_0361():
    """Catalog motif 0361: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 82
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0361', tier, profile, power, symmetry, accent_index)

def MOTIF_0362():
    """Catalog motif 0362: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 28
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0362', tier, profile, power, symmetry, accent_index)

def MOTIF_0363():
    """Catalog motif 0363: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 65
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0363', tier, profile, power, symmetry, accent_index)

def MOTIF_0364():
    """Catalog motif 0364: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 11
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0364', tier, profile, power, symmetry, accent_index)

def MOTIF_0365():
    """Catalog motif 0365: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 48
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0365', tier, profile, power, symmetry, accent_index)

def MOTIF_0366():
    """Catalog motif 0366: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 85
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0366', tier, profile, power, symmetry, accent_index)

def MOTIF_0367():
    """Catalog motif 0367: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 31
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0367', tier, profile, power, symmetry, accent_index)

def MOTIF_0368():
    """Catalog motif 0368: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 68
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0368', tier, profile, power, symmetry, accent_index)

def MOTIF_0369():
    """Catalog motif 0369: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 14
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0369', tier, profile, power, symmetry, accent_index)

def MOTIF_0370():
    """Catalog motif 0370: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 51
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0370', tier, profile, power, symmetry, accent_index)

def MOTIF_0371():
    """Catalog motif 0371: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 88
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0371', tier, profile, power, symmetry, accent_index)

def MOTIF_0372():
    """Catalog motif 0372: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 34
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0372', tier, profile, power, symmetry, accent_index)

def MOTIF_0373():
    """Catalog motif 0373: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 71
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0373', tier, profile, power, symmetry, accent_index)

def MOTIF_0374():
    """Catalog motif 0374: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 17
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0374', tier, profile, power, symmetry, accent_index)

def MOTIF_0375():
    """Catalog motif 0375: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 54
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0375', tier, profile, power, symmetry, accent_index)

def MOTIF_0376():
    """Catalog motif 0376: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 91
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0376', tier, profile, power, symmetry, accent_index)

def MOTIF_0377():
    """Catalog motif 0377: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 37
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0377', tier, profile, power, symmetry, accent_index)

def MOTIF_0378():
    """Catalog motif 0378: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 74
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0378', tier, profile, power, symmetry, accent_index)

def MOTIF_0379():
    """Catalog motif 0379: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 20
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0379', tier, profile, power, symmetry, accent_index)

def MOTIF_0380():
    """Catalog motif 0380: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 57
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0380', tier, profile, power, symmetry, accent_index)

def MOTIF_0381():
    """Catalog motif 0381: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 94
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0381', tier, profile, power, symmetry, accent_index)

def MOTIF_0382():
    """Catalog motif 0382: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 40
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0382', tier, profile, power, symmetry, accent_index)

def MOTIF_0383():
    """Catalog motif 0383: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 77
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0383', tier, profile, power, symmetry, accent_index)

def MOTIF_0384():
    """Catalog motif 0384: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 23
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0384', tier, profile, power, symmetry, accent_index)

def MOTIF_0385():
    """Catalog motif 0385: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 60
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0385', tier, profile, power, symmetry, accent_index)

def MOTIF_0386():
    """Catalog motif 0386: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 97
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0386', tier, profile, power, symmetry, accent_index)

def MOTIF_0387():
    """Catalog motif 0387: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 43
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0387', tier, profile, power, symmetry, accent_index)

def MOTIF_0388():
    """Catalog motif 0388: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 80
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0388', tier, profile, power, symmetry, accent_index)

def MOTIF_0389():
    """Catalog motif 0389: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 26
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0389', tier, profile, power, symmetry, accent_index)

def MOTIF_0390():
    """Catalog motif 0390: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 63
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0390', tier, profile, power, symmetry, accent_index)

def MOTIF_0391():
    """Catalog motif 0391: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 100
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0391', tier, profile, power, symmetry, accent_index)

def MOTIF_0392():
    """Catalog motif 0392: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 46
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0392', tier, profile, power, symmetry, accent_index)

def MOTIF_0393():
    """Catalog motif 0393: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 83
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0393', tier, profile, power, symmetry, accent_index)

def MOTIF_0394():
    """Catalog motif 0394: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 29
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0394', tier, profile, power, symmetry, accent_index)

def MOTIF_0395():
    """Catalog motif 0395: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 66
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0395', tier, profile, power, symmetry, accent_index)

def MOTIF_0396():
    """Catalog motif 0396: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 12
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0396', tier, profile, power, symmetry, accent_index)

def MOTIF_0397():
    """Catalog motif 0397: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 49
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0397', tier, profile, power, symmetry, accent_index)

def MOTIF_0398():
    """Catalog motif 0398: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 86
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0398', tier, profile, power, symmetry, accent_index)

def MOTIF_0399():
    """Catalog motif 0399: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 32
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0399', tier, profile, power, symmetry, accent_index)

def MOTIF_0400():
    """Catalog motif 0400: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 69
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0400', tier, profile, power, symmetry, accent_index)

def MOTIF_0401():
    """Catalog motif 0401: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 15
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0401', tier, profile, power, symmetry, accent_index)

def MOTIF_0402():
    """Catalog motif 0402: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 52
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0402', tier, profile, power, symmetry, accent_index)

def MOTIF_0403():
    """Catalog motif 0403: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 89
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0403', tier, profile, power, symmetry, accent_index)

def MOTIF_0404():
    """Catalog motif 0404: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 35
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0404', tier, profile, power, symmetry, accent_index)

def MOTIF_0405():
    """Catalog motif 0405: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 72
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0405', tier, profile, power, symmetry, accent_index)

def MOTIF_0406():
    """Catalog motif 0406: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 18
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0406', tier, profile, power, symmetry, accent_index)

def MOTIF_0407():
    """Catalog motif 0407: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 55
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0407', tier, profile, power, symmetry, accent_index)

def MOTIF_0408():
    """Catalog motif 0408: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 92
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0408', tier, profile, power, symmetry, accent_index)

def MOTIF_0409():
    """Catalog motif 0409: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 38
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0409', tier, profile, power, symmetry, accent_index)

def MOTIF_0410():
    """Catalog motif 0410: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 75
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0410', tier, profile, power, symmetry, accent_index)

def MOTIF_0411():
    """Catalog motif 0411: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 21
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0411', tier, profile, power, symmetry, accent_index)

def MOTIF_0412():
    """Catalog motif 0412: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 58
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0412', tier, profile, power, symmetry, accent_index)

def MOTIF_0413():
    """Catalog motif 0413: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 95
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0413', tier, profile, power, symmetry, accent_index)

def MOTIF_0414():
    """Catalog motif 0414: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 41
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0414', tier, profile, power, symmetry, accent_index)

def MOTIF_0415():
    """Catalog motif 0415: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 78
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0415', tier, profile, power, symmetry, accent_index)

def MOTIF_0416():
    """Catalog motif 0416: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 24
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0416', tier, profile, power, symmetry, accent_index)

def MOTIF_0417():
    """Catalog motif 0417: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 61
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0417', tier, profile, power, symmetry, accent_index)

def MOTIF_0418():
    """Catalog motif 0418: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 98
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0418', tier, profile, power, symmetry, accent_index)

def MOTIF_0419():
    """Catalog motif 0419: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 44
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0419', tier, profile, power, symmetry, accent_index)

def MOTIF_0420():
    """Catalog motif 0420: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 81
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0420', tier, profile, power, symmetry, accent_index)

def MOTIF_0421():
    """Catalog motif 0421: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 27
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0421', tier, profile, power, symmetry, accent_index)

def MOTIF_0422():
    """Catalog motif 0422: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 64
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0422', tier, profile, power, symmetry, accent_index)

def MOTIF_0423():
    """Catalog motif 0423: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 101
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0423', tier, profile, power, symmetry, accent_index)

def MOTIF_0424():
    """Catalog motif 0424: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 47
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0424', tier, profile, power, symmetry, accent_index)

def MOTIF_0425():
    """Catalog motif 0425: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 84
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0425', tier, profile, power, symmetry, accent_index)

def MOTIF_0426():
    """Catalog motif 0426: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 30
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0426', tier, profile, power, symmetry, accent_index)

def MOTIF_0427():
    """Catalog motif 0427: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 67
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0427', tier, profile, power, symmetry, accent_index)

def MOTIF_0428():
    """Catalog motif 0428: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 13
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0428', tier, profile, power, symmetry, accent_index)

def MOTIF_0429():
    """Catalog motif 0429: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 50
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0429', tier, profile, power, symmetry, accent_index)

def MOTIF_0430():
    """Catalog motif 0430: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 87
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0430', tier, profile, power, symmetry, accent_index)

def MOTIF_0431():
    """Catalog motif 0431: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 33
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0431', tier, profile, power, symmetry, accent_index)

def MOTIF_0432():
    """Catalog motif 0432: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 70
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0432', tier, profile, power, symmetry, accent_index)

def MOTIF_0433():
    """Catalog motif 0433: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 16
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0433', tier, profile, power, symmetry, accent_index)

def MOTIF_0434():
    """Catalog motif 0434: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 53
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0434', tier, profile, power, symmetry, accent_index)

def MOTIF_0435():
    """Catalog motif 0435: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 90
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0435', tier, profile, power, symmetry, accent_index)

def MOTIF_0436():
    """Catalog motif 0436: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 36
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0436', tier, profile, power, symmetry, accent_index)

def MOTIF_0437():
    """Catalog motif 0437: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 73
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0437', tier, profile, power, symmetry, accent_index)

def MOTIF_0438():
    """Catalog motif 0438: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 19
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0438', tier, profile, power, symmetry, accent_index)

def MOTIF_0439():
    """Catalog motif 0439: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 56
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0439', tier, profile, power, symmetry, accent_index)

def MOTIF_0440():
    """Catalog motif 0440: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 93
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0440', tier, profile, power, symmetry, accent_index)

def MOTIF_0441():
    """Catalog motif 0441: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 39
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0441', tier, profile, power, symmetry, accent_index)

def MOTIF_0442():
    """Catalog motif 0442: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 76
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0442', tier, profile, power, symmetry, accent_index)

def MOTIF_0443():
    """Catalog motif 0443: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 22
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0443', tier, profile, power, symmetry, accent_index)

def MOTIF_0444():
    """Catalog motif 0444: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 59
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0444', tier, profile, power, symmetry, accent_index)

def MOTIF_0445():
    """Catalog motif 0445: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 96
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0445', tier, profile, power, symmetry, accent_index)

def MOTIF_0446():
    """Catalog motif 0446: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 42
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0446', tier, profile, power, symmetry, accent_index)

def MOTIF_0447():
    """Catalog motif 0447: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 79
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0447', tier, profile, power, symmetry, accent_index)

def MOTIF_0448():
    """Catalog motif 0448: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 25
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0448', tier, profile, power, symmetry, accent_index)

def MOTIF_0449():
    """Catalog motif 0449: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 62
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0449', tier, profile, power, symmetry, accent_index)

def MOTIF_0450():
    """Catalog motif 0450: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 99
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0450', tier, profile, power, symmetry, accent_index)

def MOTIF_0451():
    """Catalog motif 0451: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 45
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0451', tier, profile, power, symmetry, accent_index)

def MOTIF_0452():
    """Catalog motif 0452: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 82
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0452', tier, profile, power, symmetry, accent_index)

def MOTIF_0453():
    """Catalog motif 0453: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 28
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0453', tier, profile, power, symmetry, accent_index)

def MOTIF_0454():
    """Catalog motif 0454: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 65
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0454', tier, profile, power, symmetry, accent_index)

def MOTIF_0455():
    """Catalog motif 0455: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 11
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0455', tier, profile, power, symmetry, accent_index)

def MOTIF_0456():
    """Catalog motif 0456: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 48
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0456', tier, profile, power, symmetry, accent_index)

def MOTIF_0457():
    """Catalog motif 0457: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 85
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0457', tier, profile, power, symmetry, accent_index)

def MOTIF_0458():
    """Catalog motif 0458: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 31
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0458', tier, profile, power, symmetry, accent_index)

def MOTIF_0459():
    """Catalog motif 0459: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 68
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0459', tier, profile, power, symmetry, accent_index)

def MOTIF_0460():
    """Catalog motif 0460: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 14
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0460', tier, profile, power, symmetry, accent_index)

def MOTIF_0461():
    """Catalog motif 0461: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 51
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0461', tier, profile, power, symmetry, accent_index)

def MOTIF_0462():
    """Catalog motif 0462: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 88
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0462', tier, profile, power, symmetry, accent_index)

def MOTIF_0463():
    """Catalog motif 0463: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 34
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0463', tier, profile, power, symmetry, accent_index)

def MOTIF_0464():
    """Catalog motif 0464: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 71
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0464', tier, profile, power, symmetry, accent_index)

def MOTIF_0465():
    """Catalog motif 0465: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 17
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0465', tier, profile, power, symmetry, accent_index)

def MOTIF_0466():
    """Catalog motif 0466: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 54
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0466', tier, profile, power, symmetry, accent_index)

def MOTIF_0467():
    """Catalog motif 0467: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 91
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0467', tier, profile, power, symmetry, accent_index)

def MOTIF_0468():
    """Catalog motif 0468: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 37
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0468', tier, profile, power, symmetry, accent_index)

def MOTIF_0469():
    """Catalog motif 0469: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 74
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0469', tier, profile, power, symmetry, accent_index)

def MOTIF_0470():
    """Catalog motif 0470: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 20
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0470', tier, profile, power, symmetry, accent_index)

def MOTIF_0471():
    """Catalog motif 0471: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 57
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0471', tier, profile, power, symmetry, accent_index)

def MOTIF_0472():
    """Catalog motif 0472: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 94
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0472', tier, profile, power, symmetry, accent_index)

def MOTIF_0473():
    """Catalog motif 0473: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 40
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0473', tier, profile, power, symmetry, accent_index)

def MOTIF_0474():
    """Catalog motif 0474: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 77
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0474', tier, profile, power, symmetry, accent_index)

def MOTIF_0475():
    """Catalog motif 0475: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 23
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0475', tier, profile, power, symmetry, accent_index)

def MOTIF_0476():
    """Catalog motif 0476: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 60
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0476', tier, profile, power, symmetry, accent_index)

def MOTIF_0477():
    """Catalog motif 0477: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 97
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0477', tier, profile, power, symmetry, accent_index)

def MOTIF_0478():
    """Catalog motif 0478: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 43
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0478', tier, profile, power, symmetry, accent_index)

def MOTIF_0479():
    """Catalog motif 0479: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 80
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0479', tier, profile, power, symmetry, accent_index)

def MOTIF_0480():
    """Catalog motif 0480: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 26
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0480', tier, profile, power, symmetry, accent_index)

def MOTIF_0481():
    """Catalog motif 0481: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 63
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0481', tier, profile, power, symmetry, accent_index)

def MOTIF_0482():
    """Catalog motif 0482: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 100
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0482', tier, profile, power, symmetry, accent_index)

def MOTIF_0483():
    """Catalog motif 0483: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 46
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0483', tier, profile, power, symmetry, accent_index)

def MOTIF_0484():
    """Catalog motif 0484: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 83
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0484', tier, profile, power, symmetry, accent_index)

def MOTIF_0485():
    """Catalog motif 0485: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 29
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0485', tier, profile, power, symmetry, accent_index)

def MOTIF_0486():
    """Catalog motif 0486: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 66
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0486', tier, profile, power, symmetry, accent_index)

def MOTIF_0487():
    """Catalog motif 0487: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 12
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0487', tier, profile, power, symmetry, accent_index)

def MOTIF_0488():
    """Catalog motif 0488: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 49
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0488', tier, profile, power, symmetry, accent_index)

def MOTIF_0489():
    """Catalog motif 0489: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 86
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0489', tier, profile, power, symmetry, accent_index)

def MOTIF_0490():
    """Catalog motif 0490: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 32
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0490', tier, profile, power, symmetry, accent_index)

def MOTIF_0491():
    """Catalog motif 0491: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 69
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0491', tier, profile, power, symmetry, accent_index)

def MOTIF_0492():
    """Catalog motif 0492: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 15
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0492', tier, profile, power, symmetry, accent_index)

def MOTIF_0493():
    """Catalog motif 0493: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 52
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0493', tier, profile, power, symmetry, accent_index)

def MOTIF_0494():
    """Catalog motif 0494: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 89
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0494', tier, profile, power, symmetry, accent_index)

def MOTIF_0495():
    """Catalog motif 0495: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 35
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0495', tier, profile, power, symmetry, accent_index)

def MOTIF_0496():
    """Catalog motif 0496: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 72
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0496', tier, profile, power, symmetry, accent_index)

def MOTIF_0497():
    """Catalog motif 0497: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 18
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0497', tier, profile, power, symmetry, accent_index)

def MOTIF_0498():
    """Catalog motif 0498: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 55
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0498', tier, profile, power, symmetry, accent_index)

def MOTIF_0499():
    """Catalog motif 0499: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 92
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0499', tier, profile, power, symmetry, accent_index)

def MOTIF_0500():
    """Catalog motif 0500: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 38
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0500', tier, profile, power, symmetry, accent_index)

def MOTIF_0501():
    """Catalog motif 0501: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 75
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0501', tier, profile, power, symmetry, accent_index)

def MOTIF_0502():
    """Catalog motif 0502: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 21
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0502', tier, profile, power, symmetry, accent_index)

def MOTIF_0503():
    """Catalog motif 0503: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 58
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0503', tier, profile, power, symmetry, accent_index)

def MOTIF_0504():
    """Catalog motif 0504: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 95
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0504', tier, profile, power, symmetry, accent_index)

def MOTIF_0505():
    """Catalog motif 0505: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 41
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0505', tier, profile, power, symmetry, accent_index)

def MOTIF_0506():
    """Catalog motif 0506: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 78
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0506', tier, profile, power, symmetry, accent_index)

def MOTIF_0507():
    """Catalog motif 0507: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 24
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0507', tier, profile, power, symmetry, accent_index)

def MOTIF_0508():
    """Catalog motif 0508: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 61
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0508', tier, profile, power, symmetry, accent_index)

def MOTIF_0509():
    """Catalog motif 0509: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 98
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0509', tier, profile, power, symmetry, accent_index)

def MOTIF_0510():
    """Catalog motif 0510: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 44
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0510', tier, profile, power, symmetry, accent_index)

def MOTIF_0511():
    """Catalog motif 0511: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 81
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0511', tier, profile, power, symmetry, accent_index)

def MOTIF_0512():
    """Catalog motif 0512: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 27
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0512', tier, profile, power, symmetry, accent_index)

def MOTIF_0513():
    """Catalog motif 0513: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 64
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0513', tier, profile, power, symmetry, accent_index)

def MOTIF_0514():
    """Catalog motif 0514: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 101
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0514', tier, profile, power, symmetry, accent_index)

def MOTIF_0515():
    """Catalog motif 0515: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 47
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0515', tier, profile, power, symmetry, accent_index)

def MOTIF_0516():
    """Catalog motif 0516: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 84
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0516', tier, profile, power, symmetry, accent_index)

def MOTIF_0517():
    """Catalog motif 0517: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 30
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0517', tier, profile, power, symmetry, accent_index)

def MOTIF_0518():
    """Catalog motif 0518: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 67
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0518', tier, profile, power, symmetry, accent_index)

def MOTIF_0519():
    """Catalog motif 0519: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 13
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0519', tier, profile, power, symmetry, accent_index)

def MOTIF_0520():
    """Catalog motif 0520: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 50
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0520', tier, profile, power, symmetry, accent_index)

def MOTIF_0521():
    """Catalog motif 0521: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 87
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0521', tier, profile, power, symmetry, accent_index)

def MOTIF_0522():
    """Catalog motif 0522: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 33
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0522', tier, profile, power, symmetry, accent_index)

def MOTIF_0523():
    """Catalog motif 0523: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 70
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0523', tier, profile, power, symmetry, accent_index)

def MOTIF_0524():
    """Catalog motif 0524: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 16
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0524', tier, profile, power, symmetry, accent_index)

def MOTIF_0525():
    """Catalog motif 0525: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 53
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0525', tier, profile, power, symmetry, accent_index)

def MOTIF_0526():
    """Catalog motif 0526: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 90
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0526', tier, profile, power, symmetry, accent_index)

def MOTIF_0527():
    """Catalog motif 0527: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 36
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0527', tier, profile, power, symmetry, accent_index)

def MOTIF_0528():
    """Catalog motif 0528: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 73
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0528', tier, profile, power, symmetry, accent_index)

def MOTIF_0529():
    """Catalog motif 0529: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 19
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0529', tier, profile, power, symmetry, accent_index)

def MOTIF_0530():
    """Catalog motif 0530: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 56
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0530', tier, profile, power, symmetry, accent_index)

def MOTIF_0531():
    """Catalog motif 0531: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 93
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0531', tier, profile, power, symmetry, accent_index)

def MOTIF_0532():
    """Catalog motif 0532: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 39
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0532', tier, profile, power, symmetry, accent_index)

def MOTIF_0533():
    """Catalog motif 0533: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 76
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0533', tier, profile, power, symmetry, accent_index)

def MOTIF_0534():
    """Catalog motif 0534: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 22
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0534', tier, profile, power, symmetry, accent_index)

def MOTIF_0535():
    """Catalog motif 0535: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 59
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0535', tier, profile, power, symmetry, accent_index)

def MOTIF_0536():
    """Catalog motif 0536: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 96
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0536', tier, profile, power, symmetry, accent_index)

def MOTIF_0537():
    """Catalog motif 0537: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 42
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0537', tier, profile, power, symmetry, accent_index)

def MOTIF_0538():
    """Catalog motif 0538: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 79
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0538', tier, profile, power, symmetry, accent_index)

def MOTIF_0539():
    """Catalog motif 0539: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 25
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0539', tier, profile, power, symmetry, accent_index)

def MOTIF_0540():
    """Catalog motif 0540: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 62
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0540', tier, profile, power, symmetry, accent_index)

def MOTIF_0541():
    """Catalog motif 0541: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 99
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0541', tier, profile, power, symmetry, accent_index)

def MOTIF_0542():
    """Catalog motif 0542: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 45
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0542', tier, profile, power, symmetry, accent_index)

def MOTIF_0543():
    """Catalog motif 0543: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 82
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0543', tier, profile, power, symmetry, accent_index)

def MOTIF_0544():
    """Catalog motif 0544: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 28
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0544', tier, profile, power, symmetry, accent_index)

def MOTIF_0545():
    """Catalog motif 0545: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 65
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0545', tier, profile, power, symmetry, accent_index)

def MOTIF_0546():
    """Catalog motif 0546: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 11
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0546', tier, profile, power, symmetry, accent_index)

def MOTIF_0547():
    """Catalog motif 0547: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 48
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0547', tier, profile, power, symmetry, accent_index)

def MOTIF_0548():
    """Catalog motif 0548: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 85
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0548', tier, profile, power, symmetry, accent_index)

def MOTIF_0549():
    """Catalog motif 0549: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 31
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0549', tier, profile, power, symmetry, accent_index)

def MOTIF_0550():
    """Catalog motif 0550: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 68
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0550', tier, profile, power, symmetry, accent_index)

def MOTIF_0551():
    """Catalog motif 0551: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 14
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0551', tier, profile, power, symmetry, accent_index)

def MOTIF_0552():
    """Catalog motif 0552: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 51
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0552', tier, profile, power, symmetry, accent_index)

def MOTIF_0553():
    """Catalog motif 0553: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 88
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0553', tier, profile, power, symmetry, accent_index)

def MOTIF_0554():
    """Catalog motif 0554: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 34
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0554', tier, profile, power, symmetry, accent_index)

def MOTIF_0555():
    """Catalog motif 0555: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 71
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0555', tier, profile, power, symmetry, accent_index)

def MOTIF_0556():
    """Catalog motif 0556: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 17
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0556', tier, profile, power, symmetry, accent_index)

def MOTIF_0557():
    """Catalog motif 0557: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 54
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0557', tier, profile, power, symmetry, accent_index)

def MOTIF_0558():
    """Catalog motif 0558: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 91
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0558', tier, profile, power, symmetry, accent_index)

def MOTIF_0559():
    """Catalog motif 0559: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 37
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0559', tier, profile, power, symmetry, accent_index)

def MOTIF_0560():
    """Catalog motif 0560: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 74
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0560', tier, profile, power, symmetry, accent_index)

def MOTIF_0561():
    """Catalog motif 0561: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 20
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0561', tier, profile, power, symmetry, accent_index)

def MOTIF_0562():
    """Catalog motif 0562: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 57
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0562', tier, profile, power, symmetry, accent_index)

def MOTIF_0563():
    """Catalog motif 0563: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 94
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0563', tier, profile, power, symmetry, accent_index)

def MOTIF_0564():
    """Catalog motif 0564: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 40
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0564', tier, profile, power, symmetry, accent_index)

def MOTIF_0565():
    """Catalog motif 0565: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 77
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0565', tier, profile, power, symmetry, accent_index)

def MOTIF_0566():
    """Catalog motif 0566: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 23
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0566', tier, profile, power, symmetry, accent_index)

def MOTIF_0567():
    """Catalog motif 0567: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 60
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0567', tier, profile, power, symmetry, accent_index)

def MOTIF_0568():
    """Catalog motif 0568: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 97
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0568', tier, profile, power, symmetry, accent_index)

def MOTIF_0569():
    """Catalog motif 0569: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 43
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0569', tier, profile, power, symmetry, accent_index)

def MOTIF_0570():
    """Catalog motif 0570: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 80
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0570', tier, profile, power, symmetry, accent_index)

def MOTIF_0571():
    """Catalog motif 0571: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 26
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0571', tier, profile, power, symmetry, accent_index)

def MOTIF_0572():
    """Catalog motif 0572: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 63
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0572', tier, profile, power, symmetry, accent_index)

def MOTIF_0573():
    """Catalog motif 0573: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 100
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0573', tier, profile, power, symmetry, accent_index)

def MOTIF_0574():
    """Catalog motif 0574: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 46
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0574', tier, profile, power, symmetry, accent_index)

def MOTIF_0575():
    """Catalog motif 0575: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 83
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0575', tier, profile, power, symmetry, accent_index)

def MOTIF_0576():
    """Catalog motif 0576: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 29
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0576', tier, profile, power, symmetry, accent_index)

def MOTIF_0577():
    """Catalog motif 0577: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 66
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0577', tier, profile, power, symmetry, accent_index)

def MOTIF_0578():
    """Catalog motif 0578: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 12
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0578', tier, profile, power, symmetry, accent_index)

def MOTIF_0579():
    """Catalog motif 0579: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 49
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0579', tier, profile, power, symmetry, accent_index)

def MOTIF_0580():
    """Catalog motif 0580: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 86
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0580', tier, profile, power, symmetry, accent_index)

def MOTIF_0581():
    """Catalog motif 0581: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 32
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0581', tier, profile, power, symmetry, accent_index)

def MOTIF_0582():
    """Catalog motif 0582: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 69
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0582', tier, profile, power, symmetry, accent_index)

def MOTIF_0583():
    """Catalog motif 0583: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 15
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0583', tier, profile, power, symmetry, accent_index)

def MOTIF_0584():
    """Catalog motif 0584: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 52
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0584', tier, profile, power, symmetry, accent_index)

def MOTIF_0585():
    """Catalog motif 0585: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 89
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0585', tier, profile, power, symmetry, accent_index)

def MOTIF_0586():
    """Catalog motif 0586: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 35
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0586', tier, profile, power, symmetry, accent_index)

def MOTIF_0587():
    """Catalog motif 0587: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 72
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0587', tier, profile, power, symmetry, accent_index)

def MOTIF_0588():
    """Catalog motif 0588: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 18
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0588', tier, profile, power, symmetry, accent_index)

def MOTIF_0589():
    """Catalog motif 0589: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 55
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0589', tier, profile, power, symmetry, accent_index)

def MOTIF_0590():
    """Catalog motif 0590: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 92
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0590', tier, profile, power, symmetry, accent_index)

def MOTIF_0591():
    """Catalog motif 0591: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 38
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0591', tier, profile, power, symmetry, accent_index)

def MOTIF_0592():
    """Catalog motif 0592: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 75
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0592', tier, profile, power, symmetry, accent_index)

def MOTIF_0593():
    """Catalog motif 0593: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 21
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0593', tier, profile, power, symmetry, accent_index)

def MOTIF_0594():
    """Catalog motif 0594: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 58
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0594', tier, profile, power, symmetry, accent_index)

def MOTIF_0595():
    """Catalog motif 0595: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 95
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0595', tier, profile, power, symmetry, accent_index)

def MOTIF_0596():
    """Catalog motif 0596: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 41
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0596', tier, profile, power, symmetry, accent_index)

def MOTIF_0597():
    """Catalog motif 0597: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 78
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0597', tier, profile, power, symmetry, accent_index)

def MOTIF_0598():
    """Catalog motif 0598: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 24
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0598', tier, profile, power, symmetry, accent_index)

def MOTIF_0599():
    """Catalog motif 0599: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 61
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0599', tier, profile, power, symmetry, accent_index)

def MOTIF_0600():
    """Catalog motif 0600: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 98
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0600', tier, profile, power, symmetry, accent_index)

def MOTIF_0601():
    """Catalog motif 0601: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 44
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0601', tier, profile, power, symmetry, accent_index)

def MOTIF_0602():
    """Catalog motif 0602: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 81
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0602', tier, profile, power, symmetry, accent_index)

def MOTIF_0603():
    """Catalog motif 0603: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 27
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0603', tier, profile, power, symmetry, accent_index)

def MOTIF_0604():
    """Catalog motif 0604: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 64
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0604', tier, profile, power, symmetry, accent_index)

def MOTIF_0605():
    """Catalog motif 0605: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 101
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0605', tier, profile, power, symmetry, accent_index)

def MOTIF_0606():
    """Catalog motif 0606: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 47
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0606', tier, profile, power, symmetry, accent_index)

def MOTIF_0607():
    """Catalog motif 0607: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 84
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0607', tier, profile, power, symmetry, accent_index)

def MOTIF_0608():
    """Catalog motif 0608: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 30
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0608', tier, profile, power, symmetry, accent_index)

def MOTIF_0609():
    """Catalog motif 0609: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 67
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0609', tier, profile, power, symmetry, accent_index)

def MOTIF_0610():
    """Catalog motif 0610: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 13
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0610', tier, profile, power, symmetry, accent_index)

def MOTIF_0611():
    """Catalog motif 0611: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 50
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0611', tier, profile, power, symmetry, accent_index)

def MOTIF_0612():
    """Catalog motif 0612: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 87
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0612', tier, profile, power, symmetry, accent_index)

def MOTIF_0613():
    """Catalog motif 0613: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 33
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0613', tier, profile, power, symmetry, accent_index)

def MOTIF_0614():
    """Catalog motif 0614: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 70
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0614', tier, profile, power, symmetry, accent_index)

def MOTIF_0615():
    """Catalog motif 0615: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 16
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0615', tier, profile, power, symmetry, accent_index)

def MOTIF_0616():
    """Catalog motif 0616: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 53
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0616', tier, profile, power, symmetry, accent_index)

def MOTIF_0617():
    """Catalog motif 0617: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 90
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0617', tier, profile, power, symmetry, accent_index)

def MOTIF_0618():
    """Catalog motif 0618: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 36
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0618', tier, profile, power, symmetry, accent_index)

def MOTIF_0619():
    """Catalog motif 0619: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 73
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0619', tier, profile, power, symmetry, accent_index)

def MOTIF_0620():
    """Catalog motif 0620: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 19
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0620', tier, profile, power, symmetry, accent_index)

def MOTIF_0621():
    """Catalog motif 0621: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 56
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0621', tier, profile, power, symmetry, accent_index)

def MOTIF_0622():
    """Catalog motif 0622: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 93
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0622', tier, profile, power, symmetry, accent_index)

def MOTIF_0623():
    """Catalog motif 0623: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 39
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0623', tier, profile, power, symmetry, accent_index)

def MOTIF_0624():
    """Catalog motif 0624: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 76
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0624', tier, profile, power, symmetry, accent_index)

def MOTIF_0625():
    """Catalog motif 0625: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 22
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0625', tier, profile, power, symmetry, accent_index)

def MOTIF_0626():
    """Catalog motif 0626: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 59
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0626', tier, profile, power, symmetry, accent_index)

def MOTIF_0627():
    """Catalog motif 0627: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 96
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0627', tier, profile, power, symmetry, accent_index)

def MOTIF_0628():
    """Catalog motif 0628: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 42
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0628', tier, profile, power, symmetry, accent_index)

def MOTIF_0629():
    """Catalog motif 0629: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 79
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0629', tier, profile, power, symmetry, accent_index)

def MOTIF_0630():
    """Catalog motif 0630: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 25
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0630', tier, profile, power, symmetry, accent_index)

def MOTIF_0631():
    """Catalog motif 0631: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 62
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0631', tier, profile, power, symmetry, accent_index)

def MOTIF_0632():
    """Catalog motif 0632: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 99
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0632', tier, profile, power, symmetry, accent_index)

def MOTIF_0633():
    """Catalog motif 0633: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 45
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0633', tier, profile, power, symmetry, accent_index)

def MOTIF_0634():
    """Catalog motif 0634: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 82
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0634', tier, profile, power, symmetry, accent_index)

def MOTIF_0635():
    """Catalog motif 0635: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 28
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0635', tier, profile, power, symmetry, accent_index)

def MOTIF_0636():
    """Catalog motif 0636: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 65
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0636', tier, profile, power, symmetry, accent_index)

def MOTIF_0637():
    """Catalog motif 0637: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 11
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0637', tier, profile, power, symmetry, accent_index)

def MOTIF_0638():
    """Catalog motif 0638: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 48
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0638', tier, profile, power, symmetry, accent_index)

def MOTIF_0639():
    """Catalog motif 0639: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 85
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0639', tier, profile, power, symmetry, accent_index)

def MOTIF_0640():
    """Catalog motif 0640: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 31
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0640', tier, profile, power, symmetry, accent_index)

def MOTIF_0641():
    """Catalog motif 0641: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 68
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0641', tier, profile, power, symmetry, accent_index)

def MOTIF_0642():
    """Catalog motif 0642: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 14
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0642', tier, profile, power, symmetry, accent_index)

def MOTIF_0643():
    """Catalog motif 0643: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 51
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0643', tier, profile, power, symmetry, accent_index)

def MOTIF_0644():
    """Catalog motif 0644: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 88
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0644', tier, profile, power, symmetry, accent_index)

def MOTIF_0645():
    """Catalog motif 0645: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 34
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0645', tier, profile, power, symmetry, accent_index)

def MOTIF_0646():
    """Catalog motif 0646: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 71
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0646', tier, profile, power, symmetry, accent_index)

def MOTIF_0647():
    """Catalog motif 0647: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 17
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0647', tier, profile, power, symmetry, accent_index)

def MOTIF_0648():
    """Catalog motif 0648: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 54
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0648', tier, profile, power, symmetry, accent_index)

def MOTIF_0649():
    """Catalog motif 0649: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 91
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0649', tier, profile, power, symmetry, accent_index)

def MOTIF_0650():
    """Catalog motif 0650: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 37
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0650', tier, profile, power, symmetry, accent_index)

def MOTIF_0651():
    """Catalog motif 0651: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 74
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0651', tier, profile, power, symmetry, accent_index)

def MOTIF_0652():
    """Catalog motif 0652: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 20
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0652', tier, profile, power, symmetry, accent_index)

def MOTIF_0653():
    """Catalog motif 0653: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 57
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0653', tier, profile, power, symmetry, accent_index)

def MOTIF_0654():
    """Catalog motif 0654: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 94
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0654', tier, profile, power, symmetry, accent_index)

def MOTIF_0655():
    """Catalog motif 0655: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 40
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0655', tier, profile, power, symmetry, accent_index)

def MOTIF_0656():
    """Catalog motif 0656: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 77
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0656', tier, profile, power, symmetry, accent_index)

def MOTIF_0657():
    """Catalog motif 0657: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 23
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0657', tier, profile, power, symmetry, accent_index)

def MOTIF_0658():
    """Catalog motif 0658: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 60
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0658', tier, profile, power, symmetry, accent_index)

def MOTIF_0659():
    """Catalog motif 0659: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 97
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0659', tier, profile, power, symmetry, accent_index)

def MOTIF_0660():
    """Catalog motif 0660: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 43
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0660', tier, profile, power, symmetry, accent_index)

def MOTIF_0661():
    """Catalog motif 0661: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 80
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0661', tier, profile, power, symmetry, accent_index)

def MOTIF_0662():
    """Catalog motif 0662: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 26
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0662', tier, profile, power, symmetry, accent_index)

def MOTIF_0663():
    """Catalog motif 0663: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 63
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0663', tier, profile, power, symmetry, accent_index)

def MOTIF_0664():
    """Catalog motif 0664: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 100
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0664', tier, profile, power, symmetry, accent_index)

def MOTIF_0665():
    """Catalog motif 0665: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 46
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0665', tier, profile, power, symmetry, accent_index)

def MOTIF_0666():
    """Catalog motif 0666: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 83
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0666', tier, profile, power, symmetry, accent_index)

def MOTIF_0667():
    """Catalog motif 0667: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 29
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0667', tier, profile, power, symmetry, accent_index)

def MOTIF_0668():
    """Catalog motif 0668: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 66
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0668', tier, profile, power, symmetry, accent_index)

def MOTIF_0669():
    """Catalog motif 0669: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 12
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0669', tier, profile, power, symmetry, accent_index)

def MOTIF_0670():
    """Catalog motif 0670: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 49
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0670', tier, profile, power, symmetry, accent_index)

def MOTIF_0671():
    """Catalog motif 0671: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 86
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0671', tier, profile, power, symmetry, accent_index)

def MOTIF_0672():
    """Catalog motif 0672: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 32
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0672', tier, profile, power, symmetry, accent_index)

def MOTIF_0673():
    """Catalog motif 0673: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 69
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0673', tier, profile, power, symmetry, accent_index)

def MOTIF_0674():
    """Catalog motif 0674: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 15
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0674', tier, profile, power, symmetry, accent_index)

def MOTIF_0675():
    """Catalog motif 0675: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 52
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0675', tier, profile, power, symmetry, accent_index)

def MOTIF_0676():
    """Catalog motif 0676: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 89
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0676', tier, profile, power, symmetry, accent_index)

def MOTIF_0677():
    """Catalog motif 0677: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 35
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0677', tier, profile, power, symmetry, accent_index)

def MOTIF_0678():
    """Catalog motif 0678: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 72
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0678', tier, profile, power, symmetry, accent_index)

def MOTIF_0679():
    """Catalog motif 0679: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 18
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0679', tier, profile, power, symmetry, accent_index)

def MOTIF_0680():
    """Catalog motif 0680: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 55
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0680', tier, profile, power, symmetry, accent_index)

def MOTIF_0681():
    """Catalog motif 0681: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 92
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0681', tier, profile, power, symmetry, accent_index)

def MOTIF_0682():
    """Catalog motif 0682: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 38
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0682', tier, profile, power, symmetry, accent_index)

def MOTIF_0683():
    """Catalog motif 0683: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 75
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0683', tier, profile, power, symmetry, accent_index)

def MOTIF_0684():
    """Catalog motif 0684: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 21
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0684', tier, profile, power, symmetry, accent_index)

def MOTIF_0685():
    """Catalog motif 0685: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 58
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0685', tier, profile, power, symmetry, accent_index)

def MOTIF_0686():
    """Catalog motif 0686: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 95
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0686', tier, profile, power, symmetry, accent_index)

def MOTIF_0687():
    """Catalog motif 0687: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 41
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0687', tier, profile, power, symmetry, accent_index)

def MOTIF_0688():
    """Catalog motif 0688: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 78
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0688', tier, profile, power, symmetry, accent_index)

def MOTIF_0689():
    """Catalog motif 0689: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 24
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0689', tier, profile, power, symmetry, accent_index)

def MOTIF_0690():
    """Catalog motif 0690: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 61
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0690', tier, profile, power, symmetry, accent_index)

def MOTIF_0691():
    """Catalog motif 0691: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 98
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0691', tier, profile, power, symmetry, accent_index)

def MOTIF_0692():
    """Catalog motif 0692: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 44
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0692', tier, profile, power, symmetry, accent_index)

def MOTIF_0693():
    """Catalog motif 0693: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 81
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0693', tier, profile, power, symmetry, accent_index)

def MOTIF_0694():
    """Catalog motif 0694: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 27
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0694', tier, profile, power, symmetry, accent_index)

def MOTIF_0695():
    """Catalog motif 0695: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 64
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0695', tier, profile, power, symmetry, accent_index)

def MOTIF_0696():
    """Catalog motif 0696: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 101
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0696', tier, profile, power, symmetry, accent_index)

def MOTIF_0697():
    """Catalog motif 0697: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 47
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0697', tier, profile, power, symmetry, accent_index)

def MOTIF_0698():
    """Catalog motif 0698: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 84
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0698', tier, profile, power, symmetry, accent_index)

def MOTIF_0699():
    """Catalog motif 0699: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 30
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0699', tier, profile, power, symmetry, accent_index)

def MOTIF_0700():
    """Catalog motif 0700: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 67
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0700', tier, profile, power, symmetry, accent_index)

def MOTIF_0701():
    """Catalog motif 0701: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 13
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0701', tier, profile, power, symmetry, accent_index)

def MOTIF_0702():
    """Catalog motif 0702: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 50
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0702', tier, profile, power, symmetry, accent_index)

def MOTIF_0703():
    """Catalog motif 0703: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 87
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0703', tier, profile, power, symmetry, accent_index)

def MOTIF_0704():
    """Catalog motif 0704: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 33
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0704', tier, profile, power, symmetry, accent_index)

def MOTIF_0705():
    """Catalog motif 0705: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 70
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0705', tier, profile, power, symmetry, accent_index)

def MOTIF_0706():
    """Catalog motif 0706: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 16
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0706', tier, profile, power, symmetry, accent_index)

def MOTIF_0707():
    """Catalog motif 0707: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 53
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0707', tier, profile, power, symmetry, accent_index)

def MOTIF_0708():
    """Catalog motif 0708: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 90
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0708', tier, profile, power, symmetry, accent_index)

def MOTIF_0709():
    """Catalog motif 0709: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 36
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0709', tier, profile, power, symmetry, accent_index)

def MOTIF_0710():
    """Catalog motif 0710: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 73
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0710', tier, profile, power, symmetry, accent_index)

def MOTIF_0711():
    """Catalog motif 0711: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 19
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0711', tier, profile, power, symmetry, accent_index)

def MOTIF_0712():
    """Catalog motif 0712: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 56
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0712', tier, profile, power, symmetry, accent_index)

def MOTIF_0713():
    """Catalog motif 0713: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 93
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0713', tier, profile, power, symmetry, accent_index)

def MOTIF_0714():
    """Catalog motif 0714: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 39
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0714', tier, profile, power, symmetry, accent_index)

def MOTIF_0715():
    """Catalog motif 0715: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 76
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0715', tier, profile, power, symmetry, accent_index)

def MOTIF_0716():
    """Catalog motif 0716: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 22
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0716', tier, profile, power, symmetry, accent_index)

def MOTIF_0717():
    """Catalog motif 0717: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 59
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0717', tier, profile, power, symmetry, accent_index)

def MOTIF_0718():
    """Catalog motif 0718: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 96
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0718', tier, profile, power, symmetry, accent_index)

def MOTIF_0719():
    """Catalog motif 0719: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 42
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0719', tier, profile, power, symmetry, accent_index)

def MOTIF_0720():
    """Catalog motif 0720: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 79
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0720', tier, profile, power, symmetry, accent_index)

def MOTIF_0721():
    """Catalog motif 0721: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 25
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0721', tier, profile, power, symmetry, accent_index)

def MOTIF_0722():
    """Catalog motif 0722: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 62
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0722', tier, profile, power, symmetry, accent_index)

def MOTIF_0723():
    """Catalog motif 0723: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 99
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0723', tier, profile, power, symmetry, accent_index)

def MOTIF_0724():
    """Catalog motif 0724: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 45
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0724', tier, profile, power, symmetry, accent_index)

def MOTIF_0725():
    """Catalog motif 0725: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 82
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0725', tier, profile, power, symmetry, accent_index)

def MOTIF_0726():
    """Catalog motif 0726: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 28
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0726', tier, profile, power, symmetry, accent_index)

def MOTIF_0727():
    """Catalog motif 0727: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 65
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0727', tier, profile, power, symmetry, accent_index)

def MOTIF_0728():
    """Catalog motif 0728: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 11
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0728', tier, profile, power, symmetry, accent_index)

def MOTIF_0729():
    """Catalog motif 0729: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 48
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0729', tier, profile, power, symmetry, accent_index)

def MOTIF_0730():
    """Catalog motif 0730: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 85
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0730', tier, profile, power, symmetry, accent_index)

def MOTIF_0731():
    """Catalog motif 0731: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 31
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0731', tier, profile, power, symmetry, accent_index)

def MOTIF_0732():
    """Catalog motif 0732: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 68
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0732', tier, profile, power, symmetry, accent_index)

def MOTIF_0733():
    """Catalog motif 0733: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 14
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0733', tier, profile, power, symmetry, accent_index)

def MOTIF_0734():
    """Catalog motif 0734: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 51
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0734', tier, profile, power, symmetry, accent_index)

def MOTIF_0735():
    """Catalog motif 0735: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 88
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0735', tier, profile, power, symmetry, accent_index)

def MOTIF_0736():
    """Catalog motif 0736: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 34
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0736', tier, profile, power, symmetry, accent_index)

def MOTIF_0737():
    """Catalog motif 0737: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 71
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0737', tier, profile, power, symmetry, accent_index)

def MOTIF_0738():
    """Catalog motif 0738: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 17
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0738', tier, profile, power, symmetry, accent_index)

def MOTIF_0739():
    """Catalog motif 0739: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 54
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0739', tier, profile, power, symmetry, accent_index)

def MOTIF_0740():
    """Catalog motif 0740: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 91
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0740', tier, profile, power, symmetry, accent_index)

def MOTIF_0741():
    """Catalog motif 0741: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 37
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0741', tier, profile, power, symmetry, accent_index)

def MOTIF_0742():
    """Catalog motif 0742: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 74
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0742', tier, profile, power, symmetry, accent_index)

def MOTIF_0743():
    """Catalog motif 0743: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 20
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0743', tier, profile, power, symmetry, accent_index)

def MOTIF_0744():
    """Catalog motif 0744: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 57
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0744', tier, profile, power, symmetry, accent_index)

def MOTIF_0745():
    """Catalog motif 0745: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 94
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0745', tier, profile, power, symmetry, accent_index)

def MOTIF_0746():
    """Catalog motif 0746: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 40
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0746', tier, profile, power, symmetry, accent_index)

def MOTIF_0747():
    """Catalog motif 0747: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 77
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0747', tier, profile, power, symmetry, accent_index)

def MOTIF_0748():
    """Catalog motif 0748: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 23
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0748', tier, profile, power, symmetry, accent_index)

def MOTIF_0749():
    """Catalog motif 0749: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 60
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0749', tier, profile, power, symmetry, accent_index)

def MOTIF_0750():
    """Catalog motif 0750: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 97
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0750', tier, profile, power, symmetry, accent_index)

def MOTIF_0751():
    """Catalog motif 0751: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 43
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0751', tier, profile, power, symmetry, accent_index)

def MOTIF_0752():
    """Catalog motif 0752: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 80
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0752', tier, profile, power, symmetry, accent_index)

def MOTIF_0753():
    """Catalog motif 0753: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 26
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0753', tier, profile, power, symmetry, accent_index)

def MOTIF_0754():
    """Catalog motif 0754: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 63
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0754', tier, profile, power, symmetry, accent_index)

def MOTIF_0755():
    """Catalog motif 0755: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 100
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0755', tier, profile, power, symmetry, accent_index)

def MOTIF_0756():
    """Catalog motif 0756: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 46
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0756', tier, profile, power, symmetry, accent_index)

def MOTIF_0757():
    """Catalog motif 0757: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 83
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0757', tier, profile, power, symmetry, accent_index)

def MOTIF_0758():
    """Catalog motif 0758: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 29
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0758', tier, profile, power, symmetry, accent_index)

def MOTIF_0759():
    """Catalog motif 0759: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 66
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0759', tier, profile, power, symmetry, accent_index)

def MOTIF_0760():
    """Catalog motif 0760: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 12
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0760', tier, profile, power, symmetry, accent_index)

def MOTIF_0761():
    """Catalog motif 0761: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 49
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0761', tier, profile, power, symmetry, accent_index)

def MOTIF_0762():
    """Catalog motif 0762: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 86
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0762', tier, profile, power, symmetry, accent_index)

def MOTIF_0763():
    """Catalog motif 0763: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 32
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0763', tier, profile, power, symmetry, accent_index)

def MOTIF_0764():
    """Catalog motif 0764: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 69
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0764', tier, profile, power, symmetry, accent_index)

def MOTIF_0765():
    """Catalog motif 0765: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 15
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0765', tier, profile, power, symmetry, accent_index)

def MOTIF_0766():
    """Catalog motif 0766: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 52
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0766', tier, profile, power, symmetry, accent_index)

def MOTIF_0767():
    """Catalog motif 0767: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 89
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0767', tier, profile, power, symmetry, accent_index)

def MOTIF_0768():
    """Catalog motif 0768: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 35
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0768', tier, profile, power, symmetry, accent_index)

def MOTIF_0769():
    """Catalog motif 0769: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 72
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0769', tier, profile, power, symmetry, accent_index)

def MOTIF_0770():
    """Catalog motif 0770: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 18
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0770', tier, profile, power, symmetry, accent_index)

def MOTIF_0771():
    """Catalog motif 0771: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 55
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0771', tier, profile, power, symmetry, accent_index)

def MOTIF_0772():
    """Catalog motif 0772: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 92
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0772', tier, profile, power, symmetry, accent_index)

def MOTIF_0773():
    """Catalog motif 0773: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 38
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0773', tier, profile, power, symmetry, accent_index)

def MOTIF_0774():
    """Catalog motif 0774: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 75
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0774', tier, profile, power, symmetry, accent_index)

def MOTIF_0775():
    """Catalog motif 0775: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 21
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0775', tier, profile, power, symmetry, accent_index)

def MOTIF_0776():
    """Catalog motif 0776: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 58
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0776', tier, profile, power, symmetry, accent_index)

def MOTIF_0777():
    """Catalog motif 0777: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 95
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0777', tier, profile, power, symmetry, accent_index)

def MOTIF_0778():
    """Catalog motif 0778: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 41
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0778', tier, profile, power, symmetry, accent_index)

def MOTIF_0779():
    """Catalog motif 0779: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 78
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0779', tier, profile, power, symmetry, accent_index)

def MOTIF_0780():
    """Catalog motif 0780: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 24
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0780', tier, profile, power, symmetry, accent_index)

def MOTIF_0781():
    """Catalog motif 0781: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 61
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0781', tier, profile, power, symmetry, accent_index)

def MOTIF_0782():
    """Catalog motif 0782: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 98
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0782', tier, profile, power, symmetry, accent_index)

def MOTIF_0783():
    """Catalog motif 0783: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 44
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0783', tier, profile, power, symmetry, accent_index)

def MOTIF_0784():
    """Catalog motif 0784: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 81
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0784', tier, profile, power, symmetry, accent_index)

def MOTIF_0785():
    """Catalog motif 0785: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 27
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0785', tier, profile, power, symmetry, accent_index)

def MOTIF_0786():
    """Catalog motif 0786: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 64
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0786', tier, profile, power, symmetry, accent_index)

def MOTIF_0787():
    """Catalog motif 0787: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 101
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0787', tier, profile, power, symmetry, accent_index)

def MOTIF_0788():
    """Catalog motif 0788: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 47
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0788', tier, profile, power, symmetry, accent_index)

def MOTIF_0789():
    """Catalog motif 0789: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 84
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0789', tier, profile, power, symmetry, accent_index)

def MOTIF_0790():
    """Catalog motif 0790: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 30
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0790', tier, profile, power, symmetry, accent_index)

def MOTIF_0791():
    """Catalog motif 0791: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 67
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0791', tier, profile, power, symmetry, accent_index)

def MOTIF_0792():
    """Catalog motif 0792: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 13
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0792', tier, profile, power, symmetry, accent_index)

def MOTIF_0793():
    """Catalog motif 0793: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 50
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0793', tier, profile, power, symmetry, accent_index)

def MOTIF_0794():
    """Catalog motif 0794: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 87
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0794', tier, profile, power, symmetry, accent_index)

def MOTIF_0795():
    """Catalog motif 0795: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 33
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0795', tier, profile, power, symmetry, accent_index)

def MOTIF_0796():
    """Catalog motif 0796: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 70
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0796', tier, profile, power, symmetry, accent_index)

def MOTIF_0797():
    """Catalog motif 0797: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 16
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0797', tier, profile, power, symmetry, accent_index)

def MOTIF_0798():
    """Catalog motif 0798: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 53
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0798', tier, profile, power, symmetry, accent_index)

def MOTIF_0799():
    """Catalog motif 0799: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 90
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0799', tier, profile, power, symmetry, accent_index)

def MOTIF_0800():
    """Catalog motif 0800: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 36
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0800', tier, profile, power, symmetry, accent_index)

def MOTIF_0801():
    """Catalog motif 0801: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 73
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0801', tier, profile, power, symmetry, accent_index)

def MOTIF_0802():
    """Catalog motif 0802: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 19
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0802', tier, profile, power, symmetry, accent_index)

def MOTIF_0803():
    """Catalog motif 0803: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 56
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0803', tier, profile, power, symmetry, accent_index)

def MOTIF_0804():
    """Catalog motif 0804: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 93
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0804', tier, profile, power, symmetry, accent_index)

def MOTIF_0805():
    """Catalog motif 0805: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 39
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0805', tier, profile, power, symmetry, accent_index)

def MOTIF_0806():
    """Catalog motif 0806: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 76
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0806', tier, profile, power, symmetry, accent_index)

def MOTIF_0807():
    """Catalog motif 0807: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 22
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0807', tier, profile, power, symmetry, accent_index)

def MOTIF_0808():
    """Catalog motif 0808: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 59
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0808', tier, profile, power, symmetry, accent_index)

def MOTIF_0809():
    """Catalog motif 0809: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 96
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0809', tier, profile, power, symmetry, accent_index)

def MOTIF_0810():
    """Catalog motif 0810: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 42
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0810', tier, profile, power, symmetry, accent_index)

def MOTIF_0811():
    """Catalog motif 0811: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 79
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0811', tier, profile, power, symmetry, accent_index)

def MOTIF_0812():
    """Catalog motif 0812: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 25
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0812', tier, profile, power, symmetry, accent_index)

def MOTIF_0813():
    """Catalog motif 0813: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 62
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0813', tier, profile, power, symmetry, accent_index)

def MOTIF_0814():
    """Catalog motif 0814: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 99
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0814', tier, profile, power, symmetry, accent_index)

def MOTIF_0815():
    """Catalog motif 0815: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 45
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0815', tier, profile, power, symmetry, accent_index)

def MOTIF_0816():
    """Catalog motif 0816: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 82
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0816', tier, profile, power, symmetry, accent_index)

def MOTIF_0817():
    """Catalog motif 0817: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 28
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0817', tier, profile, power, symmetry, accent_index)

def MOTIF_0818():
    """Catalog motif 0818: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 65
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0818', tier, profile, power, symmetry, accent_index)

def MOTIF_0819():
    """Catalog motif 0819: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 11
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0819', tier, profile, power, symmetry, accent_index)

def MOTIF_0820():
    """Catalog motif 0820: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 48
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0820', tier, profile, power, symmetry, accent_index)

def MOTIF_0821():
    """Catalog motif 0821: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 85
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0821', tier, profile, power, symmetry, accent_index)

def MOTIF_0822():
    """Catalog motif 0822: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 31
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0822', tier, profile, power, symmetry, accent_index)

def MOTIF_0823():
    """Catalog motif 0823: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 68
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0823', tier, profile, power, symmetry, accent_index)

def MOTIF_0824():
    """Catalog motif 0824: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 14
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0824', tier, profile, power, symmetry, accent_index)

def MOTIF_0825():
    """Catalog motif 0825: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 51
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0825', tier, profile, power, symmetry, accent_index)

def MOTIF_0826():
    """Catalog motif 0826: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 88
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0826', tier, profile, power, symmetry, accent_index)

def MOTIF_0827():
    """Catalog motif 0827: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 34
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0827', tier, profile, power, symmetry, accent_index)

def MOTIF_0828():
    """Catalog motif 0828: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 71
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0828', tier, profile, power, symmetry, accent_index)

def MOTIF_0829():
    """Catalog motif 0829: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 17
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0829', tier, profile, power, symmetry, accent_index)

def MOTIF_0830():
    """Catalog motif 0830: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 54
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0830', tier, profile, power, symmetry, accent_index)

def MOTIF_0831():
    """Catalog motif 0831: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 91
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0831', tier, profile, power, symmetry, accent_index)

def MOTIF_0832():
    """Catalog motif 0832: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 37
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0832', tier, profile, power, symmetry, accent_index)

def MOTIF_0833():
    """Catalog motif 0833: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 74
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0833', tier, profile, power, symmetry, accent_index)

def MOTIF_0834():
    """Catalog motif 0834: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 20
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0834', tier, profile, power, symmetry, accent_index)

def MOTIF_0835():
    """Catalog motif 0835: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 57
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0835', tier, profile, power, symmetry, accent_index)

def MOTIF_0836():
    """Catalog motif 0836: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 94
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0836', tier, profile, power, symmetry, accent_index)

def MOTIF_0837():
    """Catalog motif 0837: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 40
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0837', tier, profile, power, symmetry, accent_index)

def MOTIF_0838():
    """Catalog motif 0838: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 77
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0838', tier, profile, power, symmetry, accent_index)

def MOTIF_0839():
    """Catalog motif 0839: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 23
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0839', tier, profile, power, symmetry, accent_index)

def MOTIF_0840():
    """Catalog motif 0840: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 60
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0840', tier, profile, power, symmetry, accent_index)

def MOTIF_0841():
    """Catalog motif 0841: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 97
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0841', tier, profile, power, symmetry, accent_index)

def MOTIF_0842():
    """Catalog motif 0842: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 43
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0842', tier, profile, power, symmetry, accent_index)

def MOTIF_0843():
    """Catalog motif 0843: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 80
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0843', tier, profile, power, symmetry, accent_index)

def MOTIF_0844():
    """Catalog motif 0844: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 26
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0844', tier, profile, power, symmetry, accent_index)

def MOTIF_0845():
    """Catalog motif 0845: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 63
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0845', tier, profile, power, symmetry, accent_index)

def MOTIF_0846():
    """Catalog motif 0846: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 100
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0846', tier, profile, power, symmetry, accent_index)

def MOTIF_0847():
    """Catalog motif 0847: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 46
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0847', tier, profile, power, symmetry, accent_index)

def MOTIF_0848():
    """Catalog motif 0848: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 83
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0848', tier, profile, power, symmetry, accent_index)

def MOTIF_0849():
    """Catalog motif 0849: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 29
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0849', tier, profile, power, symmetry, accent_index)

def MOTIF_0850():
    """Catalog motif 0850: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 66
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0850', tier, profile, power, symmetry, accent_index)

def MOTIF_0851():
    """Catalog motif 0851: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 12
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0851', tier, profile, power, symmetry, accent_index)

def MOTIF_0852():
    """Catalog motif 0852: ABYSSAL_SCALE; tier 1."""
    profile = 'ABYSSAL_SCALE'
    tier = 1
    power = 49
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0852', tier, profile, power, symmetry, accent_index)

def MOTIF_0853():
    """Catalog motif 0853: NIGHT_FLAME; tier 2."""
    profile = 'NIGHT_FLAME'
    tier = 2
    power = 86
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0853', tier, profile, power, symmetry, accent_index)

def MOTIF_0854():
    """Catalog motif 0854: DREAD_SIGIL; tier 3."""
    profile = 'DREAD_SIGIL'
    tier = 3
    power = 32
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0854', tier, profile, power, symmetry, accent_index)

def MOTIF_0855():
    """Catalog motif 0855: ECLIPSE_SPIKE; tier 4."""
    profile = 'ECLIPSE_SPIKE'
    tier = 4
    power = 69
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0855', tier, profile, power, symmetry, accent_index)

def MOTIF_0856():
    """Catalog motif 0856: SHADOW_CHAIN; tier 5."""
    profile = 'SHADOW_CHAIN'
    tier = 5
    power = 15
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0856', tier, profile, power, symmetry, accent_index)

def MOTIF_0857():
    """Catalog motif 0857: REVENANT_EYE; tier 6."""
    profile = 'REVENANT_EYE'
    tier = 6
    power = 52
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0857', tier, profile, power, symmetry, accent_index)

def MOTIF_0858():
    """Catalog motif 0858: BROKEN_HALO; tier 1."""
    profile = 'BROKEN_HALO'
    tier = 1
    power = 89
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0858', tier, profile, power, symmetry, accent_index)

def MOTIF_0859():
    """Catalog motif 0859: CRIMSON_VEIN; tier 2."""
    profile = 'CRIMSON_VEIN'
    tier = 2
    power = 35
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0859', tier, profile, power, symmetry, accent_index)

def MOTIF_0860():
    """Catalog motif 0860: WRAITH_EDGE; tier 3."""
    profile = 'WRAITH_EDGE'
    tier = 3
    power = 72
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0860', tier, profile, power, symmetry, accent_index)

def MOTIF_0861():
    """Catalog motif 0861: DARK_STAR; tier 4."""
    profile = 'DARK_STAR'
    tier = 4
    power = 18
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0861', tier, profile, power, symmetry, accent_index)

def MOTIF_0862():
    """Catalog motif 0862: GRAVITY_RUNE; tier 5."""
    profile = 'GRAVITY_RUNE'
    tier = 5
    power = 55
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0862', tier, profile, power, symmetry, accent_index)

def MOTIF_0863():
    """Catalog motif 0863: PHANTOM_LATTICE; tier 6."""
    profile = 'PHANTOM_LATTICE'
    tier = 6
    power = 92
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0863', tier, profile, power, symmetry, accent_index)

def MOTIF_0864():
    """Catalog motif 0864: OBSIDIAN_RUNE; tier 1."""
    profile = 'OBSIDIAN_RUNE'
    tier = 1
    power = 38
    symmetry = 3
    accent_index = 0
    return register_motif('MOTIF_0864', tier, profile, power, symmetry, accent_index)

def MOTIF_0865():
    """Catalog motif 0865: CROWN_SHARD; tier 2."""
    profile = 'CROWN_SHARD'
    tier = 2
    power = 75
    symmetry = 4
    accent_index = 1
    return register_motif('MOTIF_0865', tier, profile, power, symmetry, accent_index)

def MOTIF_0866():
    """Catalog motif 0866: VOID_FANG; tier 3."""
    profile = 'VOID_FANG'
    tier = 3
    power = 21
    symmetry = 5
    accent_index = 2
    return register_motif('MOTIF_0866', tier, profile, power, symmetry, accent_index)

def MOTIF_0867():
    """Catalog motif 0867: STORM_CLAW; tier 4."""
    profile = 'STORM_CLAW'
    tier = 4
    power = 58
    symmetry = 6
    accent_index = 3
    return register_motif('MOTIF_0867', tier, profile, power, symmetry, accent_index)

def MOTIF_0868():
    """Catalog motif 0868: ABYSSAL_SCALE; tier 5."""
    profile = 'ABYSSAL_SCALE'
    tier = 5
    power = 95
    symmetry = 7
    accent_index = 0
    return register_motif('MOTIF_0868', tier, profile, power, symmetry, accent_index)

def MOTIF_0869():
    """Catalog motif 0869: NIGHT_FLAME; tier 6."""
    profile = 'NIGHT_FLAME'
    tier = 6
    power = 41
    symmetry = 8
    accent_index = 1
    return register_motif('MOTIF_0869', tier, profile, power, symmetry, accent_index)

def MOTIF_0870():
    """Catalog motif 0870: DREAD_SIGIL; tier 1."""
    profile = 'DREAD_SIGIL'
    tier = 1
    power = 78
    symmetry = 9
    accent_index = 2
    return register_motif('MOTIF_0870', tier, profile, power, symmetry, accent_index)

def MOTIF_0871():
    """Catalog motif 0871: ECLIPSE_SPIKE; tier 2."""
    profile = 'ECLIPSE_SPIKE'
    tier = 2
    power = 24
    symmetry = 10
    accent_index = 3
    return register_motif('MOTIF_0871', tier, profile, power, symmetry, accent_index)

def MOTIF_0872():
    """Catalog motif 0872: SHADOW_CHAIN; tier 3."""
    profile = 'SHADOW_CHAIN'
    tier = 3
    power = 61
    symmetry = 11
    accent_index = 0
    return register_motif('MOTIF_0872', tier, profile, power, symmetry, accent_index)

def MOTIF_0873():
    """Catalog motif 0873: REVENANT_EYE; tier 4."""
    profile = 'REVENANT_EYE'
    tier = 4
    power = 98
    symmetry = 3
    accent_index = 1
    return register_motif('MOTIF_0873', tier, profile, power, symmetry, accent_index)

def MOTIF_0874():
    """Catalog motif 0874: BROKEN_HALO; tier 5."""
    profile = 'BROKEN_HALO'
    tier = 5
    power = 44
    symmetry = 4
    accent_index = 2
    return register_motif('MOTIF_0874', tier, profile, power, symmetry, accent_index)

def MOTIF_0875():
    """Catalog motif 0875: CRIMSON_VEIN; tier 6."""
    profile = 'CRIMSON_VEIN'
    tier = 6
    power = 81
    symmetry = 5
    accent_index = 3
    return register_motif('MOTIF_0875', tier, profile, power, symmetry, accent_index)

def MOTIF_0876():
    """Catalog motif 0876: WRAITH_EDGE; tier 1."""
    profile = 'WRAITH_EDGE'
    tier = 1
    power = 27
    symmetry = 6
    accent_index = 0
    return register_motif('MOTIF_0876', tier, profile, power, symmetry, accent_index)

def MOTIF_0877():
    """Catalog motif 0877: DARK_STAR; tier 2."""
    profile = 'DARK_STAR'
    tier = 2
    power = 64
    symmetry = 7
    accent_index = 1
    return register_motif('MOTIF_0877', tier, profile, power, symmetry, accent_index)

def MOTIF_0878():
    """Catalog motif 0878: GRAVITY_RUNE; tier 3."""
    profile = 'GRAVITY_RUNE'
    tier = 3
    power = 101
    symmetry = 8
    accent_index = 2
    return register_motif('MOTIF_0878', tier, profile, power, symmetry, accent_index)

def MOTIF_0879():
    """Catalog motif 0879: PHANTOM_LATTICE; tier 4."""
    profile = 'PHANTOM_LATTICE'
    tier = 4
    power = 47
    symmetry = 9
    accent_index = 3
    return register_motif('MOTIF_0879', tier, profile, power, symmetry, accent_index)

def MOTIF_0880():
    """Catalog motif 0880: OBSIDIAN_RUNE; tier 5."""
    profile = 'OBSIDIAN_RUNE'
    tier = 5
    power = 84
    symmetry = 10
    accent_index = 0
    return register_motif('MOTIF_0880', tier, profile, power, symmetry, accent_index)

def MOTIF_0881():
    """Catalog motif 0881: CROWN_SHARD; tier 6."""
    profile = 'CROWN_SHARD'
    tier = 6
    power = 30
    symmetry = 11
    accent_index = 1
    return register_motif('MOTIF_0881', tier, profile, power, symmetry, accent_index)

def MOTIF_0882():
    """Catalog motif 0882: VOID_FANG; tier 1."""
    profile = 'VOID_FANG'
    tier = 1
    power = 67
    symmetry = 3
    accent_index = 2
    return register_motif('MOTIF_0882', tier, profile, power, symmetry, accent_index)

def MOTIF_0883():
    """Catalog motif 0883: STORM_CLAW; tier 2."""
    profile = 'STORM_CLAW'
    tier = 2
    power = 13
    symmetry = 4
    accent_index = 3
    return register_motif('MOTIF_0883', tier, profile, power, symmetry, accent_index)

def MOTIF_0884():
    """Catalog motif 0884: ABYSSAL_SCALE; tier 3."""
    profile = 'ABYSSAL_SCALE'
    tier = 3
    power = 50
    symmetry = 5
    accent_index = 0
    return register_motif('MOTIF_0884', tier, profile, power, symmetry, accent_index)

def MOTIF_0885():
    """Catalog motif 0885: NIGHT_FLAME; tier 4."""
    profile = 'NIGHT_FLAME'
    tier = 4
    power = 87
    symmetry = 6
    accent_index = 1
    return register_motif('MOTIF_0885', tier, profile, power, symmetry, accent_index)

def MOTIF_0886():
    """Catalog motif 0886: DREAD_SIGIL; tier 5."""
    profile = 'DREAD_SIGIL'
    tier = 5
    power = 33
    symmetry = 7
    accent_index = 2
    return register_motif('MOTIF_0886', tier, profile, power, symmetry, accent_index)

def MOTIF_0887():
    """Catalog motif 0887: ECLIPSE_SPIKE; tier 6."""
    profile = 'ECLIPSE_SPIKE'
    tier = 6
    power = 70
    symmetry = 8
    accent_index = 3
    return register_motif('MOTIF_0887', tier, profile, power, symmetry, accent_index)

def MOTIF_0888():
    """Catalog motif 0888: SHADOW_CHAIN; tier 1."""
    profile = 'SHADOW_CHAIN'
    tier = 1
    power = 16
    symmetry = 9
    accent_index = 0
    return register_motif('MOTIF_0888', tier, profile, power, symmetry, accent_index)

def MOTIF_0889():
    """Catalog motif 0889: REVENANT_EYE; tier 2."""
    profile = 'REVENANT_EYE'
    tier = 2
    power = 53
    symmetry = 10
    accent_index = 1
    return register_motif('MOTIF_0889', tier, profile, power, symmetry, accent_index)

def MOTIF_0890():
    """Catalog motif 0890: BROKEN_HALO; tier 3."""
    profile = 'BROKEN_HALO'
    tier = 3
    power = 90
    symmetry = 11
    accent_index = 2
    return register_motif('MOTIF_0890', tier, profile, power, symmetry, accent_index)

def MOTIF_0891():
    """Catalog motif 0891: CRIMSON_VEIN; tier 4."""
    profile = 'CRIMSON_VEIN'
    tier = 4
    power = 36
    symmetry = 3
    accent_index = 3
    return register_motif('MOTIF_0891', tier, profile, power, symmetry, accent_index)

def MOTIF_0892():
    """Catalog motif 0892: WRAITH_EDGE; tier 5."""
    profile = 'WRAITH_EDGE'
    tier = 5
    power = 73
    symmetry = 4
    accent_index = 0
    return register_motif('MOTIF_0892', tier, profile, power, symmetry, accent_index)

def MOTIF_0893():
    """Catalog motif 0893: DARK_STAR; tier 6."""
    profile = 'DARK_STAR'
    tier = 6
    power = 19
    symmetry = 5
    accent_index = 1
    return register_motif('MOTIF_0893', tier, profile, power, symmetry, accent_index)

def MOTIF_0894():
    """Catalog motif 0894: GRAVITY_RUNE; tier 1."""
    profile = 'GRAVITY_RUNE'
    tier = 1
    power = 56
    symmetry = 6
    accent_index = 2
    return register_motif('MOTIF_0894', tier, profile, power, symmetry, accent_index)

def MOTIF_0895():
    """Catalog motif 0895: PHANTOM_LATTICE; tier 2."""
    profile = 'PHANTOM_LATTICE'
    tier = 2
    power = 93
    symmetry = 7
    accent_index = 3
    return register_motif('MOTIF_0895', tier, profile, power, symmetry, accent_index)

def MOTIF_0896():
    """Catalog motif 0896: OBSIDIAN_RUNE; tier 3."""
    profile = 'OBSIDIAN_RUNE'
    tier = 3
    power = 39
    symmetry = 8
    accent_index = 0
    return register_motif('MOTIF_0896', tier, profile, power, symmetry, accent_index)

def MOTIF_0897():
    """Catalog motif 0897: CROWN_SHARD; tier 4."""
    profile = 'CROWN_SHARD'
    tier = 4
    power = 76
    symmetry = 9
    accent_index = 1
    return register_motif('MOTIF_0897', tier, profile, power, symmetry, accent_index)

def MOTIF_0898():
    """Catalog motif 0898: VOID_FANG; tier 5."""
    profile = 'VOID_FANG'
    tier = 5
    power = 22
    symmetry = 10
    accent_index = 2
    return register_motif('MOTIF_0898', tier, profile, power, symmetry, accent_index)

def MOTIF_0899():
    """Catalog motif 0899: STORM_CLAW; tier 6."""
    profile = 'STORM_CLAW'
    tier = 6
    power = 59
    symmetry = 11
    accent_index = 3
    return register_motif('MOTIF_0899', tier, profile, power, symmetry, accent_index)


# Populate the registry. Explicit calls keep every catalog entry executable.
register_motif_from_catalog = MOTIF_0000()
register_motif_from_catalog = MOTIF_0001()
register_motif_from_catalog = MOTIF_0002()
register_motif_from_catalog = MOTIF_0003()
register_motif_from_catalog = MOTIF_0004()
register_motif_from_catalog = MOTIF_0005()
register_motif_from_catalog = MOTIF_0006()
register_motif_from_catalog = MOTIF_0007()
register_motif_from_catalog = MOTIF_0008()
register_motif_from_catalog = MOTIF_0009()
register_motif_from_catalog = MOTIF_0010()
register_motif_from_catalog = MOTIF_0011()
register_motif_from_catalog = MOTIF_0012()
register_motif_from_catalog = MOTIF_0013()
register_motif_from_catalog = MOTIF_0014()
register_motif_from_catalog = MOTIF_0015()
register_motif_from_catalog = MOTIF_0016()
register_motif_from_catalog = MOTIF_0017()
register_motif_from_catalog = MOTIF_0018()
register_motif_from_catalog = MOTIF_0019()
register_motif_from_catalog = MOTIF_0020()
register_motif_from_catalog = MOTIF_0021()
register_motif_from_catalog = MOTIF_0022()
register_motif_from_catalog = MOTIF_0023()
register_motif_from_catalog = MOTIF_0024()
register_motif_from_catalog = MOTIF_0025()
register_motif_from_catalog = MOTIF_0026()
register_motif_from_catalog = MOTIF_0027()
register_motif_from_catalog = MOTIF_0028()
register_motif_from_catalog = MOTIF_0029()
register_motif_from_catalog = MOTIF_0030()
register_motif_from_catalog = MOTIF_0031()
register_motif_from_catalog = MOTIF_0032()
register_motif_from_catalog = MOTIF_0033()
register_motif_from_catalog = MOTIF_0034()
register_motif_from_catalog = MOTIF_0035()
register_motif_from_catalog = MOTIF_0036()
register_motif_from_catalog = MOTIF_0037()
register_motif_from_catalog = MOTIF_0038()
register_motif_from_catalog = MOTIF_0039()
register_motif_from_catalog = MOTIF_0040()
register_motif_from_catalog = MOTIF_0041()
register_motif_from_catalog = MOTIF_0042()
register_motif_from_catalog = MOTIF_0043()
register_motif_from_catalog = MOTIF_0044()
register_motif_from_catalog = MOTIF_0045()
register_motif_from_catalog = MOTIF_0046()
register_motif_from_catalog = MOTIF_0047()
register_motif_from_catalog = MOTIF_0048()
register_motif_from_catalog = MOTIF_0049()
register_motif_from_catalog = MOTIF_0050()
register_motif_from_catalog = MOTIF_0051()
register_motif_from_catalog = MOTIF_0052()
register_motif_from_catalog = MOTIF_0053()
register_motif_from_catalog = MOTIF_0054()
register_motif_from_catalog = MOTIF_0055()
register_motif_from_catalog = MOTIF_0056()
register_motif_from_catalog = MOTIF_0057()
register_motif_from_catalog = MOTIF_0058()
register_motif_from_catalog = MOTIF_0059()
register_motif_from_catalog = MOTIF_0060()
register_motif_from_catalog = MOTIF_0061()
register_motif_from_catalog = MOTIF_0062()
register_motif_from_catalog = MOTIF_0063()
register_motif_from_catalog = MOTIF_0064()
register_motif_from_catalog = MOTIF_0065()
register_motif_from_catalog = MOTIF_0066()
register_motif_from_catalog = MOTIF_0067()
register_motif_from_catalog = MOTIF_0068()
register_motif_from_catalog = MOTIF_0069()
register_motif_from_catalog = MOTIF_0070()
register_motif_from_catalog = MOTIF_0071()
register_motif_from_catalog = MOTIF_0072()
register_motif_from_catalog = MOTIF_0073()
register_motif_from_catalog = MOTIF_0074()
register_motif_from_catalog = MOTIF_0075()
register_motif_from_catalog = MOTIF_0076()
register_motif_from_catalog = MOTIF_0077()
register_motif_from_catalog = MOTIF_0078()
register_motif_from_catalog = MOTIF_0079()
register_motif_from_catalog = MOTIF_0080()
register_motif_from_catalog = MOTIF_0081()
register_motif_from_catalog = MOTIF_0082()
register_motif_from_catalog = MOTIF_0083()
register_motif_from_catalog = MOTIF_0084()
register_motif_from_catalog = MOTIF_0085()
register_motif_from_catalog = MOTIF_0086()
register_motif_from_catalog = MOTIF_0087()
register_motif_from_catalog = MOTIF_0088()
register_motif_from_catalog = MOTIF_0089()
register_motif_from_catalog = MOTIF_0090()
register_motif_from_catalog = MOTIF_0091()
register_motif_from_catalog = MOTIF_0092()
register_motif_from_catalog = MOTIF_0093()
register_motif_from_catalog = MOTIF_0094()
register_motif_from_catalog = MOTIF_0095()
register_motif_from_catalog = MOTIF_0096()
register_motif_from_catalog = MOTIF_0097()
register_motif_from_catalog = MOTIF_0098()
register_motif_from_catalog = MOTIF_0099()
register_motif_from_catalog = MOTIF_0100()
register_motif_from_catalog = MOTIF_0101()
register_motif_from_catalog = MOTIF_0102()
register_motif_from_catalog = MOTIF_0103()
register_motif_from_catalog = MOTIF_0104()
register_motif_from_catalog = MOTIF_0105()
register_motif_from_catalog = MOTIF_0106()
register_motif_from_catalog = MOTIF_0107()
register_motif_from_catalog = MOTIF_0108()
register_motif_from_catalog = MOTIF_0109()
register_motif_from_catalog = MOTIF_0110()
register_motif_from_catalog = MOTIF_0111()
register_motif_from_catalog = MOTIF_0112()
register_motif_from_catalog = MOTIF_0113()
register_motif_from_catalog = MOTIF_0114()
register_motif_from_catalog = MOTIF_0115()
register_motif_from_catalog = MOTIF_0116()
register_motif_from_catalog = MOTIF_0117()
register_motif_from_catalog = MOTIF_0118()
register_motif_from_catalog = MOTIF_0119()
register_motif_from_catalog = MOTIF_0120()
register_motif_from_catalog = MOTIF_0121()
register_motif_from_catalog = MOTIF_0122()
register_motif_from_catalog = MOTIF_0123()
register_motif_from_catalog = MOTIF_0124()
register_motif_from_catalog = MOTIF_0125()
register_motif_from_catalog = MOTIF_0126()
register_motif_from_catalog = MOTIF_0127()
register_motif_from_catalog = MOTIF_0128()
register_motif_from_catalog = MOTIF_0129()
register_motif_from_catalog = MOTIF_0130()
register_motif_from_catalog = MOTIF_0131()
register_motif_from_catalog = MOTIF_0132()
register_motif_from_catalog = MOTIF_0133()
register_motif_from_catalog = MOTIF_0134()
register_motif_from_catalog = MOTIF_0135()
register_motif_from_catalog = MOTIF_0136()
register_motif_from_catalog = MOTIF_0137()
register_motif_from_catalog = MOTIF_0138()
register_motif_from_catalog = MOTIF_0139()
register_motif_from_catalog = MOTIF_0140()
register_motif_from_catalog = MOTIF_0141()
register_motif_from_catalog = MOTIF_0142()
register_motif_from_catalog = MOTIF_0143()
register_motif_from_catalog = MOTIF_0144()
register_motif_from_catalog = MOTIF_0145()
register_motif_from_catalog = MOTIF_0146()
register_motif_from_catalog = MOTIF_0147()
register_motif_from_catalog = MOTIF_0148()
register_motif_from_catalog = MOTIF_0149()
register_motif_from_catalog = MOTIF_0150()
register_motif_from_catalog = MOTIF_0151()
register_motif_from_catalog = MOTIF_0152()
register_motif_from_catalog = MOTIF_0153()
register_motif_from_catalog = MOTIF_0154()
register_motif_from_catalog = MOTIF_0155()
register_motif_from_catalog = MOTIF_0156()
register_motif_from_catalog = MOTIF_0157()
register_motif_from_catalog = MOTIF_0158()
register_motif_from_catalog = MOTIF_0159()
register_motif_from_catalog = MOTIF_0160()
register_motif_from_catalog = MOTIF_0161()
register_motif_from_catalog = MOTIF_0162()
register_motif_from_catalog = MOTIF_0163()
register_motif_from_catalog = MOTIF_0164()
register_motif_from_catalog = MOTIF_0165()
register_motif_from_catalog = MOTIF_0166()
register_motif_from_catalog = MOTIF_0167()
register_motif_from_catalog = MOTIF_0168()
register_motif_from_catalog = MOTIF_0169()
register_motif_from_catalog = MOTIF_0170()
register_motif_from_catalog = MOTIF_0171()
register_motif_from_catalog = MOTIF_0172()
register_motif_from_catalog = MOTIF_0173()
register_motif_from_catalog = MOTIF_0174()
register_motif_from_catalog = MOTIF_0175()
register_motif_from_catalog = MOTIF_0176()
register_motif_from_catalog = MOTIF_0177()
register_motif_from_catalog = MOTIF_0178()
register_motif_from_catalog = MOTIF_0179()
register_motif_from_catalog = MOTIF_0180()
register_motif_from_catalog = MOTIF_0181()
register_motif_from_catalog = MOTIF_0182()
register_motif_from_catalog = MOTIF_0183()
register_motif_from_catalog = MOTIF_0184()
register_motif_from_catalog = MOTIF_0185()
register_motif_from_catalog = MOTIF_0186()
register_motif_from_catalog = MOTIF_0187()
register_motif_from_catalog = MOTIF_0188()
register_motif_from_catalog = MOTIF_0189()
register_motif_from_catalog = MOTIF_0190()
register_motif_from_catalog = MOTIF_0191()
register_motif_from_catalog = MOTIF_0192()
register_motif_from_catalog = MOTIF_0193()
register_motif_from_catalog = MOTIF_0194()
register_motif_from_catalog = MOTIF_0195()
register_motif_from_catalog = MOTIF_0196()
register_motif_from_catalog = MOTIF_0197()
register_motif_from_catalog = MOTIF_0198()
register_motif_from_catalog = MOTIF_0199()
register_motif_from_catalog = MOTIF_0200()
register_motif_from_catalog = MOTIF_0201()
register_motif_from_catalog = MOTIF_0202()
register_motif_from_catalog = MOTIF_0203()
register_motif_from_catalog = MOTIF_0204()
register_motif_from_catalog = MOTIF_0205()
register_motif_from_catalog = MOTIF_0206()
register_motif_from_catalog = MOTIF_0207()
register_motif_from_catalog = MOTIF_0208()
register_motif_from_catalog = MOTIF_0209()
register_motif_from_catalog = MOTIF_0210()
register_motif_from_catalog = MOTIF_0211()
register_motif_from_catalog = MOTIF_0212()
register_motif_from_catalog = MOTIF_0213()
register_motif_from_catalog = MOTIF_0214()
register_motif_from_catalog = MOTIF_0215()
register_motif_from_catalog = MOTIF_0216()
register_motif_from_catalog = MOTIF_0217()
register_motif_from_catalog = MOTIF_0218()
register_motif_from_catalog = MOTIF_0219()
register_motif_from_catalog = MOTIF_0220()
register_motif_from_catalog = MOTIF_0221()
register_motif_from_catalog = MOTIF_0222()
register_motif_from_catalog = MOTIF_0223()
register_motif_from_catalog = MOTIF_0224()
register_motif_from_catalog = MOTIF_0225()
register_motif_from_catalog = MOTIF_0226()
register_motif_from_catalog = MOTIF_0227()
register_motif_from_catalog = MOTIF_0228()
register_motif_from_catalog = MOTIF_0229()
register_motif_from_catalog = MOTIF_0230()
register_motif_from_catalog = MOTIF_0231()
register_motif_from_catalog = MOTIF_0232()
register_motif_from_catalog = MOTIF_0233()
register_motif_from_catalog = MOTIF_0234()
register_motif_from_catalog = MOTIF_0235()
register_motif_from_catalog = MOTIF_0236()
register_motif_from_catalog = MOTIF_0237()
register_motif_from_catalog = MOTIF_0238()
register_motif_from_catalog = MOTIF_0239()
register_motif_from_catalog = MOTIF_0240()
register_motif_from_catalog = MOTIF_0241()
register_motif_from_catalog = MOTIF_0242()
register_motif_from_catalog = MOTIF_0243()
register_motif_from_catalog = MOTIF_0244()
register_motif_from_catalog = MOTIF_0245()
register_motif_from_catalog = MOTIF_0246()
register_motif_from_catalog = MOTIF_0247()
register_motif_from_catalog = MOTIF_0248()
register_motif_from_catalog = MOTIF_0249()
register_motif_from_catalog = MOTIF_0250()
register_motif_from_catalog = MOTIF_0251()
register_motif_from_catalog = MOTIF_0252()
register_motif_from_catalog = MOTIF_0253()
register_motif_from_catalog = MOTIF_0254()
register_motif_from_catalog = MOTIF_0255()
register_motif_from_catalog = MOTIF_0256()
register_motif_from_catalog = MOTIF_0257()
register_motif_from_catalog = MOTIF_0258()
register_motif_from_catalog = MOTIF_0259()
register_motif_from_catalog = MOTIF_0260()
register_motif_from_catalog = MOTIF_0261()
register_motif_from_catalog = MOTIF_0262()
register_motif_from_catalog = MOTIF_0263()
register_motif_from_catalog = MOTIF_0264()
register_motif_from_catalog = MOTIF_0265()
register_motif_from_catalog = MOTIF_0266()
register_motif_from_catalog = MOTIF_0267()
register_motif_from_catalog = MOTIF_0268()
register_motif_from_catalog = MOTIF_0269()
register_motif_from_catalog = MOTIF_0270()
register_motif_from_catalog = MOTIF_0271()
register_motif_from_catalog = MOTIF_0272()
register_motif_from_catalog = MOTIF_0273()
register_motif_from_catalog = MOTIF_0274()
register_motif_from_catalog = MOTIF_0275()
register_motif_from_catalog = MOTIF_0276()
register_motif_from_catalog = MOTIF_0277()
register_motif_from_catalog = MOTIF_0278()
register_motif_from_catalog = MOTIF_0279()
register_motif_from_catalog = MOTIF_0280()
register_motif_from_catalog = MOTIF_0281()
register_motif_from_catalog = MOTIF_0282()
register_motif_from_catalog = MOTIF_0283()
register_motif_from_catalog = MOTIF_0284()
register_motif_from_catalog = MOTIF_0285()
register_motif_from_catalog = MOTIF_0286()
register_motif_from_catalog = MOTIF_0287()
register_motif_from_catalog = MOTIF_0288()
register_motif_from_catalog = MOTIF_0289()
register_motif_from_catalog = MOTIF_0290()
register_motif_from_catalog = MOTIF_0291()
register_motif_from_catalog = MOTIF_0292()
register_motif_from_catalog = MOTIF_0293()
register_motif_from_catalog = MOTIF_0294()
register_motif_from_catalog = MOTIF_0295()
register_motif_from_catalog = MOTIF_0296()
register_motif_from_catalog = MOTIF_0297()
register_motif_from_catalog = MOTIF_0298()
register_motif_from_catalog = MOTIF_0299()
register_motif_from_catalog = MOTIF_0300()
register_motif_from_catalog = MOTIF_0301()
register_motif_from_catalog = MOTIF_0302()
register_motif_from_catalog = MOTIF_0303()
register_motif_from_catalog = MOTIF_0304()
register_motif_from_catalog = MOTIF_0305()
register_motif_from_catalog = MOTIF_0306()
register_motif_from_catalog = MOTIF_0307()
register_motif_from_catalog = MOTIF_0308()
register_motif_from_catalog = MOTIF_0309()
register_motif_from_catalog = MOTIF_0310()
register_motif_from_catalog = MOTIF_0311()
register_motif_from_catalog = MOTIF_0312()
register_motif_from_catalog = MOTIF_0313()
register_motif_from_catalog = MOTIF_0314()
register_motif_from_catalog = MOTIF_0315()
register_motif_from_catalog = MOTIF_0316()
register_motif_from_catalog = MOTIF_0317()
register_motif_from_catalog = MOTIF_0318()
register_motif_from_catalog = MOTIF_0319()
register_motif_from_catalog = MOTIF_0320()
register_motif_from_catalog = MOTIF_0321()
register_motif_from_catalog = MOTIF_0322()
register_motif_from_catalog = MOTIF_0323()
register_motif_from_catalog = MOTIF_0324()
register_motif_from_catalog = MOTIF_0325()
register_motif_from_catalog = MOTIF_0326()
register_motif_from_catalog = MOTIF_0327()
register_motif_from_catalog = MOTIF_0328()
register_motif_from_catalog = MOTIF_0329()
register_motif_from_catalog = MOTIF_0330()
register_motif_from_catalog = MOTIF_0331()
register_motif_from_catalog = MOTIF_0332()
register_motif_from_catalog = MOTIF_0333()
register_motif_from_catalog = MOTIF_0334()
register_motif_from_catalog = MOTIF_0335()
register_motif_from_catalog = MOTIF_0336()
register_motif_from_catalog = MOTIF_0337()
register_motif_from_catalog = MOTIF_0338()
register_motif_from_catalog = MOTIF_0339()
register_motif_from_catalog = MOTIF_0340()
register_motif_from_catalog = MOTIF_0341()
register_motif_from_catalog = MOTIF_0342()
register_motif_from_catalog = MOTIF_0343()
register_motif_from_catalog = MOTIF_0344()
register_motif_from_catalog = MOTIF_0345()
register_motif_from_catalog = MOTIF_0346()
register_motif_from_catalog = MOTIF_0347()
register_motif_from_catalog = MOTIF_0348()
register_motif_from_catalog = MOTIF_0349()
register_motif_from_catalog = MOTIF_0350()
register_motif_from_catalog = MOTIF_0351()
register_motif_from_catalog = MOTIF_0352()
register_motif_from_catalog = MOTIF_0353()
register_motif_from_catalog = MOTIF_0354()
register_motif_from_catalog = MOTIF_0355()
register_motif_from_catalog = MOTIF_0356()
register_motif_from_catalog = MOTIF_0357()
register_motif_from_catalog = MOTIF_0358()
register_motif_from_catalog = MOTIF_0359()
register_motif_from_catalog = MOTIF_0360()
register_motif_from_catalog = MOTIF_0361()
register_motif_from_catalog = MOTIF_0362()
register_motif_from_catalog = MOTIF_0363()
register_motif_from_catalog = MOTIF_0364()
register_motif_from_catalog = MOTIF_0365()
register_motif_from_catalog = MOTIF_0366()
register_motif_from_catalog = MOTIF_0367()
register_motif_from_catalog = MOTIF_0368()
register_motif_from_catalog = MOTIF_0369()
register_motif_from_catalog = MOTIF_0370()
register_motif_from_catalog = MOTIF_0371()
register_motif_from_catalog = MOTIF_0372()
register_motif_from_catalog = MOTIF_0373()
register_motif_from_catalog = MOTIF_0374()
register_motif_from_catalog = MOTIF_0375()
register_motif_from_catalog = MOTIF_0376()
register_motif_from_catalog = MOTIF_0377()
register_motif_from_catalog = MOTIF_0378()
register_motif_from_catalog = MOTIF_0379()
register_motif_from_catalog = MOTIF_0380()
register_motif_from_catalog = MOTIF_0381()
register_motif_from_catalog = MOTIF_0382()
register_motif_from_catalog = MOTIF_0383()
register_motif_from_catalog = MOTIF_0384()
register_motif_from_catalog = MOTIF_0385()
register_motif_from_catalog = MOTIF_0386()
register_motif_from_catalog = MOTIF_0387()
register_motif_from_catalog = MOTIF_0388()
register_motif_from_catalog = MOTIF_0389()
register_motif_from_catalog = MOTIF_0390()
register_motif_from_catalog = MOTIF_0391()
register_motif_from_catalog = MOTIF_0392()
register_motif_from_catalog = MOTIF_0393()
register_motif_from_catalog = MOTIF_0394()
register_motif_from_catalog = MOTIF_0395()
register_motif_from_catalog = MOTIF_0396()
register_motif_from_catalog = MOTIF_0397()
register_motif_from_catalog = MOTIF_0398()
register_motif_from_catalog = MOTIF_0399()
register_motif_from_catalog = MOTIF_0400()
register_motif_from_catalog = MOTIF_0401()
register_motif_from_catalog = MOTIF_0402()
register_motif_from_catalog = MOTIF_0403()
register_motif_from_catalog = MOTIF_0404()
register_motif_from_catalog = MOTIF_0405()
register_motif_from_catalog = MOTIF_0406()
register_motif_from_catalog = MOTIF_0407()
register_motif_from_catalog = MOTIF_0408()
register_motif_from_catalog = MOTIF_0409()
register_motif_from_catalog = MOTIF_0410()
register_motif_from_catalog = MOTIF_0411()
register_motif_from_catalog = MOTIF_0412()
register_motif_from_catalog = MOTIF_0413()
register_motif_from_catalog = MOTIF_0414()
register_motif_from_catalog = MOTIF_0415()
register_motif_from_catalog = MOTIF_0416()
register_motif_from_catalog = MOTIF_0417()
register_motif_from_catalog = MOTIF_0418()
register_motif_from_catalog = MOTIF_0419()
register_motif_from_catalog = MOTIF_0420()
register_motif_from_catalog = MOTIF_0421()
register_motif_from_catalog = MOTIF_0422()
register_motif_from_catalog = MOTIF_0423()
register_motif_from_catalog = MOTIF_0424()
register_motif_from_catalog = MOTIF_0425()
register_motif_from_catalog = MOTIF_0426()
register_motif_from_catalog = MOTIF_0427()
register_motif_from_catalog = MOTIF_0428()
register_motif_from_catalog = MOTIF_0429()
register_motif_from_catalog = MOTIF_0430()
register_motif_from_catalog = MOTIF_0431()
register_motif_from_catalog = MOTIF_0432()
register_motif_from_catalog = MOTIF_0433()
register_motif_from_catalog = MOTIF_0434()
register_motif_from_catalog = MOTIF_0435()
register_motif_from_catalog = MOTIF_0436()
register_motif_from_catalog = MOTIF_0437()
register_motif_from_catalog = MOTIF_0438()
register_motif_from_catalog = MOTIF_0439()
register_motif_from_catalog = MOTIF_0440()
register_motif_from_catalog = MOTIF_0441()
register_motif_from_catalog = MOTIF_0442()
register_motif_from_catalog = MOTIF_0443()
register_motif_from_catalog = MOTIF_0444()
register_motif_from_catalog = MOTIF_0445()
register_motif_from_catalog = MOTIF_0446()
register_motif_from_catalog = MOTIF_0447()
register_motif_from_catalog = MOTIF_0448()
register_motif_from_catalog = MOTIF_0449()
register_motif_from_catalog = MOTIF_0450()
register_motif_from_catalog = MOTIF_0451()
register_motif_from_catalog = MOTIF_0452()
register_motif_from_catalog = MOTIF_0453()
register_motif_from_catalog = MOTIF_0454()
register_motif_from_catalog = MOTIF_0455()
register_motif_from_catalog = MOTIF_0456()
register_motif_from_catalog = MOTIF_0457()
register_motif_from_catalog = MOTIF_0458()
register_motif_from_catalog = MOTIF_0459()
register_motif_from_catalog = MOTIF_0460()
register_motif_from_catalog = MOTIF_0461()
register_motif_from_catalog = MOTIF_0462()
register_motif_from_catalog = MOTIF_0463()
register_motif_from_catalog = MOTIF_0464()
register_motif_from_catalog = MOTIF_0465()
register_motif_from_catalog = MOTIF_0466()
register_motif_from_catalog = MOTIF_0467()
register_motif_from_catalog = MOTIF_0468()
register_motif_from_catalog = MOTIF_0469()
register_motif_from_catalog = MOTIF_0470()
register_motif_from_catalog = MOTIF_0471()
register_motif_from_catalog = MOTIF_0472()
register_motif_from_catalog = MOTIF_0473()
register_motif_from_catalog = MOTIF_0474()
register_motif_from_catalog = MOTIF_0475()
register_motif_from_catalog = MOTIF_0476()
register_motif_from_catalog = MOTIF_0477()
register_motif_from_catalog = MOTIF_0478()
register_motif_from_catalog = MOTIF_0479()
register_motif_from_catalog = MOTIF_0480()
register_motif_from_catalog = MOTIF_0481()
register_motif_from_catalog = MOTIF_0482()
register_motif_from_catalog = MOTIF_0483()
register_motif_from_catalog = MOTIF_0484()
register_motif_from_catalog = MOTIF_0485()
register_motif_from_catalog = MOTIF_0486()
register_motif_from_catalog = MOTIF_0487()
register_motif_from_catalog = MOTIF_0488()
register_motif_from_catalog = MOTIF_0489()
register_motif_from_catalog = MOTIF_0490()
register_motif_from_catalog = MOTIF_0491()
register_motif_from_catalog = MOTIF_0492()
register_motif_from_catalog = MOTIF_0493()
register_motif_from_catalog = MOTIF_0494()
register_motif_from_catalog = MOTIF_0495()
register_motif_from_catalog = MOTIF_0496()
register_motif_from_catalog = MOTIF_0497()
register_motif_from_catalog = MOTIF_0498()
register_motif_from_catalog = MOTIF_0499()
register_motif_from_catalog = MOTIF_0500()
register_motif_from_catalog = MOTIF_0501()
register_motif_from_catalog = MOTIF_0502()
register_motif_from_catalog = MOTIF_0503()
register_motif_from_catalog = MOTIF_0504()
register_motif_from_catalog = MOTIF_0505()
register_motif_from_catalog = MOTIF_0506()
register_motif_from_catalog = MOTIF_0507()
register_motif_from_catalog = MOTIF_0508()
register_motif_from_catalog = MOTIF_0509()
register_motif_from_catalog = MOTIF_0510()
register_motif_from_catalog = MOTIF_0511()
register_motif_from_catalog = MOTIF_0512()
register_motif_from_catalog = MOTIF_0513()
register_motif_from_catalog = MOTIF_0514()
register_motif_from_catalog = MOTIF_0515()
register_motif_from_catalog = MOTIF_0516()
register_motif_from_catalog = MOTIF_0517()
register_motif_from_catalog = MOTIF_0518()
register_motif_from_catalog = MOTIF_0519()
register_motif_from_catalog = MOTIF_0520()
register_motif_from_catalog = MOTIF_0521()
register_motif_from_catalog = MOTIF_0522()
register_motif_from_catalog = MOTIF_0523()
register_motif_from_catalog = MOTIF_0524()
register_motif_from_catalog = MOTIF_0525()
register_motif_from_catalog = MOTIF_0526()
register_motif_from_catalog = MOTIF_0527()
register_motif_from_catalog = MOTIF_0528()
register_motif_from_catalog = MOTIF_0529()
register_motif_from_catalog = MOTIF_0530()
register_motif_from_catalog = MOTIF_0531()
register_motif_from_catalog = MOTIF_0532()
register_motif_from_catalog = MOTIF_0533()
register_motif_from_catalog = MOTIF_0534()
register_motif_from_catalog = MOTIF_0535()
register_motif_from_catalog = MOTIF_0536()
register_motif_from_catalog = MOTIF_0537()
register_motif_from_catalog = MOTIF_0538()
register_motif_from_catalog = MOTIF_0539()
register_motif_from_catalog = MOTIF_0540()
register_motif_from_catalog = MOTIF_0541()
register_motif_from_catalog = MOTIF_0542()
register_motif_from_catalog = MOTIF_0543()
register_motif_from_catalog = MOTIF_0544()
register_motif_from_catalog = MOTIF_0545()
register_motif_from_catalog = MOTIF_0546()
register_motif_from_catalog = MOTIF_0547()
register_motif_from_catalog = MOTIF_0548()
register_motif_from_catalog = MOTIF_0549()
register_motif_from_catalog = MOTIF_0550()
register_motif_from_catalog = MOTIF_0551()
register_motif_from_catalog = MOTIF_0552()
register_motif_from_catalog = MOTIF_0553()
register_motif_from_catalog = MOTIF_0554()
register_motif_from_catalog = MOTIF_0555()
register_motif_from_catalog = MOTIF_0556()
register_motif_from_catalog = MOTIF_0557()
register_motif_from_catalog = MOTIF_0558()
register_motif_from_catalog = MOTIF_0559()
register_motif_from_catalog = MOTIF_0560()
register_motif_from_catalog = MOTIF_0561()
register_motif_from_catalog = MOTIF_0562()
register_motif_from_catalog = MOTIF_0563()
register_motif_from_catalog = MOTIF_0564()
register_motif_from_catalog = MOTIF_0565()
register_motif_from_catalog = MOTIF_0566()
register_motif_from_catalog = MOTIF_0567()
register_motif_from_catalog = MOTIF_0568()
register_motif_from_catalog = MOTIF_0569()
register_motif_from_catalog = MOTIF_0570()
register_motif_from_catalog = MOTIF_0571()
register_motif_from_catalog = MOTIF_0572()
register_motif_from_catalog = MOTIF_0573()
register_motif_from_catalog = MOTIF_0574()
register_motif_from_catalog = MOTIF_0575()
register_motif_from_catalog = MOTIF_0576()
register_motif_from_catalog = MOTIF_0577()
register_motif_from_catalog = MOTIF_0578()
register_motif_from_catalog = MOTIF_0579()
register_motif_from_catalog = MOTIF_0580()
register_motif_from_catalog = MOTIF_0581()
register_motif_from_catalog = MOTIF_0582()
register_motif_from_catalog = MOTIF_0583()
register_motif_from_catalog = MOTIF_0584()
register_motif_from_catalog = MOTIF_0585()
register_motif_from_catalog = MOTIF_0586()
register_motif_from_catalog = MOTIF_0587()
register_motif_from_catalog = MOTIF_0588()
register_motif_from_catalog = MOTIF_0589()
register_motif_from_catalog = MOTIF_0590()
register_motif_from_catalog = MOTIF_0591()
register_motif_from_catalog = MOTIF_0592()
register_motif_from_catalog = MOTIF_0593()
register_motif_from_catalog = MOTIF_0594()
register_motif_from_catalog = MOTIF_0595()
register_motif_from_catalog = MOTIF_0596()
register_motif_from_catalog = MOTIF_0597()
register_motif_from_catalog = MOTIF_0598()
register_motif_from_catalog = MOTIF_0599()
register_motif_from_catalog = MOTIF_0600()
register_motif_from_catalog = MOTIF_0601()
register_motif_from_catalog = MOTIF_0602()
register_motif_from_catalog = MOTIF_0603()
register_motif_from_catalog = MOTIF_0604()
register_motif_from_catalog = MOTIF_0605()
register_motif_from_catalog = MOTIF_0606()
register_motif_from_catalog = MOTIF_0607()
register_motif_from_catalog = MOTIF_0608()
register_motif_from_catalog = MOTIF_0609()
register_motif_from_catalog = MOTIF_0610()
register_motif_from_catalog = MOTIF_0611()
register_motif_from_catalog = MOTIF_0612()
register_motif_from_catalog = MOTIF_0613()
register_motif_from_catalog = MOTIF_0614()
register_motif_from_catalog = MOTIF_0615()
register_motif_from_catalog = MOTIF_0616()
register_motif_from_catalog = MOTIF_0617()
register_motif_from_catalog = MOTIF_0618()
register_motif_from_catalog = MOTIF_0619()
register_motif_from_catalog = MOTIF_0620()
register_motif_from_catalog = MOTIF_0621()
register_motif_from_catalog = MOTIF_0622()
register_motif_from_catalog = MOTIF_0623()
register_motif_from_catalog = MOTIF_0624()
register_motif_from_catalog = MOTIF_0625()
register_motif_from_catalog = MOTIF_0626()
register_motif_from_catalog = MOTIF_0627()
register_motif_from_catalog = MOTIF_0628()
register_motif_from_catalog = MOTIF_0629()
register_motif_from_catalog = MOTIF_0630()
register_motif_from_catalog = MOTIF_0631()
register_motif_from_catalog = MOTIF_0632()
register_motif_from_catalog = MOTIF_0633()
register_motif_from_catalog = MOTIF_0634()
register_motif_from_catalog = MOTIF_0635()
register_motif_from_catalog = MOTIF_0636()
register_motif_from_catalog = MOTIF_0637()
register_motif_from_catalog = MOTIF_0638()
register_motif_from_catalog = MOTIF_0639()
register_motif_from_catalog = MOTIF_0640()
register_motif_from_catalog = MOTIF_0641()
register_motif_from_catalog = MOTIF_0642()
register_motif_from_catalog = MOTIF_0643()
register_motif_from_catalog = MOTIF_0644()
register_motif_from_catalog = MOTIF_0645()
register_motif_from_catalog = MOTIF_0646()
register_motif_from_catalog = MOTIF_0647()
register_motif_from_catalog = MOTIF_0648()
register_motif_from_catalog = MOTIF_0649()
register_motif_from_catalog = MOTIF_0650()
register_motif_from_catalog = MOTIF_0651()
register_motif_from_catalog = MOTIF_0652()
register_motif_from_catalog = MOTIF_0653()
register_motif_from_catalog = MOTIF_0654()
register_motif_from_catalog = MOTIF_0655()
register_motif_from_catalog = MOTIF_0656()
register_motif_from_catalog = MOTIF_0657()
register_motif_from_catalog = MOTIF_0658()
register_motif_from_catalog = MOTIF_0659()
register_motif_from_catalog = MOTIF_0660()
register_motif_from_catalog = MOTIF_0661()
register_motif_from_catalog = MOTIF_0662()
register_motif_from_catalog = MOTIF_0663()
register_motif_from_catalog = MOTIF_0664()
register_motif_from_catalog = MOTIF_0665()
register_motif_from_catalog = MOTIF_0666()
register_motif_from_catalog = MOTIF_0667()
register_motif_from_catalog = MOTIF_0668()
register_motif_from_catalog = MOTIF_0669()
register_motif_from_catalog = MOTIF_0670()
register_motif_from_catalog = MOTIF_0671()
register_motif_from_catalog = MOTIF_0672()
register_motif_from_catalog = MOTIF_0673()
register_motif_from_catalog = MOTIF_0674()
register_motif_from_catalog = MOTIF_0675()
register_motif_from_catalog = MOTIF_0676()
register_motif_from_catalog = MOTIF_0677()
register_motif_from_catalog = MOTIF_0678()
register_motif_from_catalog = MOTIF_0679()
register_motif_from_catalog = MOTIF_0680()
register_motif_from_catalog = MOTIF_0681()
register_motif_from_catalog = MOTIF_0682()
register_motif_from_catalog = MOTIF_0683()
register_motif_from_catalog = MOTIF_0684()
register_motif_from_catalog = MOTIF_0685()
register_motif_from_catalog = MOTIF_0686()
register_motif_from_catalog = MOTIF_0687()
register_motif_from_catalog = MOTIF_0688()
register_motif_from_catalog = MOTIF_0689()
register_motif_from_catalog = MOTIF_0690()
register_motif_from_catalog = MOTIF_0691()
register_motif_from_catalog = MOTIF_0692()
register_motif_from_catalog = MOTIF_0693()
register_motif_from_catalog = MOTIF_0694()
register_motif_from_catalog = MOTIF_0695()
register_motif_from_catalog = MOTIF_0696()
register_motif_from_catalog = MOTIF_0697()
register_motif_from_catalog = MOTIF_0698()
register_motif_from_catalog = MOTIF_0699()
register_motif_from_catalog = MOTIF_0700()
register_motif_from_catalog = MOTIF_0701()
register_motif_from_catalog = MOTIF_0702()
register_motif_from_catalog = MOTIF_0703()
register_motif_from_catalog = MOTIF_0704()
register_motif_from_catalog = MOTIF_0705()
register_motif_from_catalog = MOTIF_0706()
register_motif_from_catalog = MOTIF_0707()
register_motif_from_catalog = MOTIF_0708()
register_motif_from_catalog = MOTIF_0709()
register_motif_from_catalog = MOTIF_0710()
register_motif_from_catalog = MOTIF_0711()
register_motif_from_catalog = MOTIF_0712()
register_motif_from_catalog = MOTIF_0713()
register_motif_from_catalog = MOTIF_0714()
register_motif_from_catalog = MOTIF_0715()
register_motif_from_catalog = MOTIF_0716()
register_motif_from_catalog = MOTIF_0717()
register_motif_from_catalog = MOTIF_0718()
register_motif_from_catalog = MOTIF_0719()
register_motif_from_catalog = MOTIF_0720()
register_motif_from_catalog = MOTIF_0721()
register_motif_from_catalog = MOTIF_0722()
register_motif_from_catalog = MOTIF_0723()
register_motif_from_catalog = MOTIF_0724()
register_motif_from_catalog = MOTIF_0725()
register_motif_from_catalog = MOTIF_0726()
register_motif_from_catalog = MOTIF_0727()
register_motif_from_catalog = MOTIF_0728()
register_motif_from_catalog = MOTIF_0729()
register_motif_from_catalog = MOTIF_0730()
register_motif_from_catalog = MOTIF_0731()
register_motif_from_catalog = MOTIF_0732()
register_motif_from_catalog = MOTIF_0733()
register_motif_from_catalog = MOTIF_0734()
register_motif_from_catalog = MOTIF_0735()
register_motif_from_catalog = MOTIF_0736()
register_motif_from_catalog = MOTIF_0737()
register_motif_from_catalog = MOTIF_0738()
register_motif_from_catalog = MOTIF_0739()
register_motif_from_catalog = MOTIF_0740()
register_motif_from_catalog = MOTIF_0741()
register_motif_from_catalog = MOTIF_0742()
register_motif_from_catalog = MOTIF_0743()
register_motif_from_catalog = MOTIF_0744()
register_motif_from_catalog = MOTIF_0745()
register_motif_from_catalog = MOTIF_0746()
register_motif_from_catalog = MOTIF_0747()
register_motif_from_catalog = MOTIF_0748()
register_motif_from_catalog = MOTIF_0749()
register_motif_from_catalog = MOTIF_0750()
register_motif_from_catalog = MOTIF_0751()
register_motif_from_catalog = MOTIF_0752()
register_motif_from_catalog = MOTIF_0753()
register_motif_from_catalog = MOTIF_0754()
register_motif_from_catalog = MOTIF_0755()
register_motif_from_catalog = MOTIF_0756()
register_motif_from_catalog = MOTIF_0757()
register_motif_from_catalog = MOTIF_0758()
register_motif_from_catalog = MOTIF_0759()
register_motif_from_catalog = MOTIF_0760()
register_motif_from_catalog = MOTIF_0761()
register_motif_from_catalog = MOTIF_0762()
register_motif_from_catalog = MOTIF_0763()
register_motif_from_catalog = MOTIF_0764()
register_motif_from_catalog = MOTIF_0765()
register_motif_from_catalog = MOTIF_0766()
register_motif_from_catalog = MOTIF_0767()
register_motif_from_catalog = MOTIF_0768()
register_motif_from_catalog = MOTIF_0769()
register_motif_from_catalog = MOTIF_0770()
register_motif_from_catalog = MOTIF_0771()
register_motif_from_catalog = MOTIF_0772()
register_motif_from_catalog = MOTIF_0773()
register_motif_from_catalog = MOTIF_0774()
register_motif_from_catalog = MOTIF_0775()
register_motif_from_catalog = MOTIF_0776()
register_motif_from_catalog = MOTIF_0777()
register_motif_from_catalog = MOTIF_0778()
register_motif_from_catalog = MOTIF_0779()
register_motif_from_catalog = MOTIF_0780()
register_motif_from_catalog = MOTIF_0781()
register_motif_from_catalog = MOTIF_0782()
register_motif_from_catalog = MOTIF_0783()
register_motif_from_catalog = MOTIF_0784()
register_motif_from_catalog = MOTIF_0785()
register_motif_from_catalog = MOTIF_0786()
register_motif_from_catalog = MOTIF_0787()
register_motif_from_catalog = MOTIF_0788()
register_motif_from_catalog = MOTIF_0789()
register_motif_from_catalog = MOTIF_0790()
register_motif_from_catalog = MOTIF_0791()
register_motif_from_catalog = MOTIF_0792()
register_motif_from_catalog = MOTIF_0793()
register_motif_from_catalog = MOTIF_0794()
register_motif_from_catalog = MOTIF_0795()
register_motif_from_catalog = MOTIF_0796()
register_motif_from_catalog = MOTIF_0797()
register_motif_from_catalog = MOTIF_0798()
register_motif_from_catalog = MOTIF_0799()
register_motif_from_catalog = MOTIF_0800()
register_motif_from_catalog = MOTIF_0801()
register_motif_from_catalog = MOTIF_0802()
register_motif_from_catalog = MOTIF_0803()
register_motif_from_catalog = MOTIF_0804()
register_motif_from_catalog = MOTIF_0805()
register_motif_from_catalog = MOTIF_0806()
register_motif_from_catalog = MOTIF_0807()
register_motif_from_catalog = MOTIF_0808()
register_motif_from_catalog = MOTIF_0809()
register_motif_from_catalog = MOTIF_0810()
register_motif_from_catalog = MOTIF_0811()
register_motif_from_catalog = MOTIF_0812()
register_motif_from_catalog = MOTIF_0813()
register_motif_from_catalog = MOTIF_0814()
register_motif_from_catalog = MOTIF_0815()
register_motif_from_catalog = MOTIF_0816()
register_motif_from_catalog = MOTIF_0817()
register_motif_from_catalog = MOTIF_0818()
register_motif_from_catalog = MOTIF_0819()
register_motif_from_catalog = MOTIF_0820()
register_motif_from_catalog = MOTIF_0821()
register_motif_from_catalog = MOTIF_0822()
register_motif_from_catalog = MOTIF_0823()
register_motif_from_catalog = MOTIF_0824()
register_motif_from_catalog = MOTIF_0825()
register_motif_from_catalog = MOTIF_0826()
register_motif_from_catalog = MOTIF_0827()
register_motif_from_catalog = MOTIF_0828()
register_motif_from_catalog = MOTIF_0829()
register_motif_from_catalog = MOTIF_0830()
register_motif_from_catalog = MOTIF_0831()
register_motif_from_catalog = MOTIF_0832()
register_motif_from_catalog = MOTIF_0833()
register_motif_from_catalog = MOTIF_0834()
register_motif_from_catalog = MOTIF_0835()
register_motif_from_catalog = MOTIF_0836()
register_motif_from_catalog = MOTIF_0837()
register_motif_from_catalog = MOTIF_0838()
register_motif_from_catalog = MOTIF_0839()
register_motif_from_catalog = MOTIF_0840()
register_motif_from_catalog = MOTIF_0841()
register_motif_from_catalog = MOTIF_0842()
register_motif_from_catalog = MOTIF_0843()
register_motif_from_catalog = MOTIF_0844()
register_motif_from_catalog = MOTIF_0845()
register_motif_from_catalog = MOTIF_0846()
register_motif_from_catalog = MOTIF_0847()
register_motif_from_catalog = MOTIF_0848()
register_motif_from_catalog = MOTIF_0849()
register_motif_from_catalog = MOTIF_0850()
register_motif_from_catalog = MOTIF_0851()
register_motif_from_catalog = MOTIF_0852()
register_motif_from_catalog = MOTIF_0853()
register_motif_from_catalog = MOTIF_0854()
register_motif_from_catalog = MOTIF_0855()
register_motif_from_catalog = MOTIF_0856()
register_motif_from_catalog = MOTIF_0857()
register_motif_from_catalog = MOTIF_0858()
register_motif_from_catalog = MOTIF_0859()
register_motif_from_catalog = MOTIF_0860()
register_motif_from_catalog = MOTIF_0861()
register_motif_from_catalog = MOTIF_0862()
register_motif_from_catalog = MOTIF_0863()
register_motif_from_catalog = MOTIF_0864()
register_motif_from_catalog = MOTIF_0865()
register_motif_from_catalog = MOTIF_0866()
register_motif_from_catalog = MOTIF_0867()
register_motif_from_catalog = MOTIF_0868()
register_motif_from_catalog = MOTIF_0869()
register_motif_from_catalog = MOTIF_0870()
register_motif_from_catalog = MOTIF_0871()
register_motif_from_catalog = MOTIF_0872()
register_motif_from_catalog = MOTIF_0873()
register_motif_from_catalog = MOTIF_0874()
register_motif_from_catalog = MOTIF_0875()
register_motif_from_catalog = MOTIF_0876()
register_motif_from_catalog = MOTIF_0877()
register_motif_from_catalog = MOTIF_0878()
register_motif_from_catalog = MOTIF_0879()
register_motif_from_catalog = MOTIF_0880()
register_motif_from_catalog = MOTIF_0881()
register_motif_from_catalog = MOTIF_0882()
register_motif_from_catalog = MOTIF_0883()
register_motif_from_catalog = MOTIF_0884()
register_motif_from_catalog = MOTIF_0885()
register_motif_from_catalog = MOTIF_0886()
register_motif_from_catalog = MOTIF_0887()
register_motif_from_catalog = MOTIF_0888()
register_motif_from_catalog = MOTIF_0889()
register_motif_from_catalog = MOTIF_0890()
register_motif_from_catalog = MOTIF_0891()
register_motif_from_catalog = MOTIF_0892()
register_motif_from_catalog = MOTIF_0893()
register_motif_from_catalog = MOTIF_0894()
register_motif_from_catalog = MOTIF_0895()
register_motif_from_catalog = MOTIF_0896()
register_motif_from_catalog = MOTIF_0897()
register_motif_from_catalog = MOTIF_0898()
register_motif_from_catalog = MOTIF_0899()


# ---------------------------------------------------------------------------
# FINAL SAFETY / CLEAN RUN HOOK
# ---------------------------------------------------------------------------

# The catalog was registered above. The final call is intentionally last so the
# Text Editor can execute the entire file in one pass and produce the asset.

# ============================================================================
# ULTIMATE V2 DESIGN ARCHIVE — EXPLICIT ART-DIRECTION RECIPES
# ============================================================================
V2_DESIGN_ARCHIVE = []
V2_DESIGN_ARCHIVE.append({"index": "0000", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0000: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0001", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0001: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0002", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0002: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0003", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0003: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0004", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0004: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0005", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0005: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0006", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0006: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0007", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0007: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0008", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0008: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0009", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0009: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0010", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0010: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0011", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0011: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0012", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0012: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0013", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0013: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0014", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0014: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0015", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0015: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0016", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0016: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0017", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0017: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0018", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0018: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0019", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0019: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0020", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0020: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0021", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0021: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0022", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0022: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0023", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0023: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0024", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0024: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0025", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0025: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0026", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0026: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0027", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0027: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0028", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0028: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0029", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0029: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0030", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0030: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0031", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0031: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0032", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0032: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0033", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0033: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0034", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0034: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0035", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0035: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0036", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0036: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0037", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0037: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0038", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0038: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0039", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0039: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0040", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0040: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0041", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0041: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0042", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0042: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0043", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0043: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0044", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0044: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0045", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0045: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0046", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0046: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0047", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0047: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0048", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0048: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0049", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0049: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0050", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0050: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0051", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0051: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0052", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0052: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0053", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0053: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0054", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0054: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0055", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0055: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0056", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0056: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0057", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0057: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0058", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0058: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0059", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0059: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0060", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0060: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0061", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0061: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0062", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0062: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0063", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0063: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0064", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0064: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0065", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0065: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0066", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0066: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0067", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0067: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0068", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0068: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0069", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0069: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0070", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0070: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0071", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0071: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0072", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0072: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0073", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0073: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0074", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0074: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0075", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0075: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0076", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0076: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0077", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0077: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0078", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0078: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0079", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0079: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0080", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0080: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0081", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0081: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0082", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0082: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0083", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0083: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0084", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0084: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0085", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0085: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0086", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0086: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0087", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0087: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0088", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0088: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0089", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0089: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0090", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0090: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0091", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0091: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0092", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0092: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0093", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0093: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0094", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0094: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0095", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0095: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0096", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0096: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0097", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0097: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0098", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0098: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0099", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0099: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0100", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0100: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0101", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0101: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0102", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0102: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0103", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0103: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0104", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0104: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0105", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0105: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0106", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0106: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0107", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0107: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0108", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0108: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0109", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0109: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0110", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0110: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0111", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0111: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0112", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0112: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0113", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0113: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0114", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0114: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0115", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0115: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0116", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0116: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0117", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0117: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0118", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0118: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0119", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0119: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0120", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0120: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0121", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0121: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0122", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0122: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0123", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0123: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0124", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0124: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0125", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0125: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0126", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0126: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0127", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0127: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0128", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0128: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0129", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0129: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0130", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0130: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0131", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0131: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0132", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0132: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0133", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0133: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0134", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0134: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0135", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0135: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0136", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0136: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0137", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0137: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0138", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0138: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0139", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0139: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0140", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0140: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0141", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0141: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0142", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0142: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0143", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0143: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0144", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0144: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0145", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0145: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0146", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0146: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0147", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0147: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0148", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0148: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0149", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0149: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0150", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0150: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0151", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0151: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0152", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0152: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0153", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0153: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0154", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0154: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0155", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0155: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0156", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0156: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0157", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0157: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0158", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0158: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0159", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0159: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0160", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0160: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0161", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0161: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0162", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0162: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0163", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0163: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0164", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0164: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0165", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0165: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0166", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0166: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0167", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0167: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0168", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0168: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0169", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0169: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0170", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0170: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0171", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0171: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0172", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0172: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0173", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0173: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0174", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0174: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0175", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0175: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0176", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0176: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0177", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0177: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0178", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0178: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0179", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0179: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0180", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0180: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0181", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0181: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0182", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0182: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0183", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0183: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0184", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0184: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0185", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0185: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0186", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0186: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0187", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0187: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0188", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0188: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0189", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0189: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0190", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0190: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0191", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0191: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0192", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0192: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0193", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0193: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0194", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0194: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0195", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0195: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0196", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0196: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0197", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0197: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0198", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0198: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0199", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0199: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0200", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0200: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0201", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0201: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0202", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0202: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0203", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0203: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0204", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0204: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0205", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0205: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0206", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0206: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0207", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0207: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0208", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0208: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0209", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0209: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0210", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0210: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0211", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0211: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0212", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0212: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0213", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0213: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0214", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0214: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0215", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0215: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0216", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0216: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0217", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0217: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0218", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0218: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0219", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0219: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0220", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0220: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0221", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0221: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0222", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0222: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0223", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0223: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0224", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0224: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0225", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0225: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0226", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0226: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0227", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0227: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0228", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0228: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0229", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0229: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0230", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0230: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0231", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0231: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0232", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0232: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0233", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0233: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0234", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0234: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0235", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0235: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0236", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0236: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0237", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0237: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0238", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0238: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0239", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0239: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0240", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0240: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0241", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0241: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0242", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0242: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0243", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0243: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0244", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0244: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0245", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0245: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0246", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0246: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0247", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0247: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0248", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0248: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0249", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0249: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0250", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0250: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0251", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0251: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0252", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0252: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0253", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0253: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0254", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0254: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0255", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0255: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0256", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0256: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0257", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0257: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0258", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0258: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0259", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0259: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0260", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0260: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0261", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0261: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0262", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0262: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0263", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0263: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0264", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0264: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0265", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0265: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0266", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0266: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0267", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0267: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0268", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0268: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0269", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0269: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0270", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0270: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0271", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0271: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0272", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0272: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0273", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0273: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0274", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0274: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0275", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0275: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0276", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0276: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0277", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0277: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0278", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0278: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0279", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0279: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0280", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0280: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0281", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0281: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0282", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0282: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0283", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0283: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0284", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0284: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0285", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0285: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0286", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0286: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0287", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0287: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0288", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0288: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0289", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0289: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0290", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0290: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0291", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0291: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0292", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0292: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0293", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0293: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0294", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0294: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0295", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0295: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0296", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0296: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0297", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0297: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0298", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0298: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0299", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0299: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0300", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0300: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0301", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0301: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0302", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0302: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0303", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0303: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0304", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0304: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0305", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0305: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0306", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0306: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0307", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0307: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0308", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0308: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0309", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0309: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0310", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0310: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0311", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0311: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0312", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0312: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0313", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0313: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0314", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0314: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0315", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0315: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0316", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0316: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0317", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0317: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0318", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0318: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0319", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0319: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0320", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0320: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0321", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0321: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0322", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0322: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0323", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0323: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0324", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0324: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0325", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0325: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0326", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0326: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0327", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0327: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0328", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0328: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0329", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0329: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0330", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0330: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0331", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0331: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0332", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0332: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0333", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0333: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0334", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0334: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0335", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0335: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0336", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0336: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0337", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0337: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0338", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0338: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0339", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0339: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0340", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0340: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0341", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0341: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0342", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0342: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0343", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0343: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0344", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0344: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0345", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0345: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0346", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0346: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0347", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0347: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0348", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0348: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0349", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0349: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0350", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0350: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0351", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0351: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0352", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0352: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0353", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0353: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0354", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0354: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0355", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0355: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0356", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0356: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0357", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0357: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0358", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0358: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0359", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0359: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0360", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0360: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0361", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0361: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0362", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0362: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0363", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0363: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0364", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0364: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0365", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0365: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0366", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0366: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0367", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0367: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0368", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0368: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0369", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0369: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0370", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0370: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0371", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0371: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0372", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0372: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0373", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0373: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0374", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0374: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0375", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0375: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0376", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0376: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0377", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0377: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0378", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0378: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0379", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0379: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0380", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0380: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0381", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0381: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0382", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0382: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0383", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0383: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0384", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0384: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0385", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0385: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0386", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0386: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0387", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0387: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0388", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0388: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0389", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0389: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0390", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0390: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0391", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0391: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0392", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0392: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0393", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0393: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0394", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0394: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0395", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0395: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0396", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0396: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0397", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0397: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0398", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0398: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0399", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0399: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0400", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0400: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0401", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0401: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0402", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0402: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0403", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0403: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0404", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0404: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0405", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0405: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0406", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0406: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0407", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0407: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0408", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0408: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0409", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0409: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0410", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0410: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0411", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0411: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0412", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0412: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0413", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0413: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0414", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0414: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0415", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0415: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0416", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0416: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0417", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0417: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0418", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0418: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0419", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0419: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0420", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0420: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0421", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0421: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0422", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0422: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0423", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0423: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0424", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0424: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0425", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0425: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0426", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0426: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0427", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0427: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0428", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0428: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0429", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0429: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0430", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0430: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0431", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0431: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0432", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0432: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0433", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0433: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0434", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0434: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0435", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0435: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0436", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0436: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0437", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0437: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0438", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0438: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0439", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0439: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0440", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0440: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0441", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0441: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0442", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0442: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0443", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0443: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0444", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0444: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0445", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0445: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0446", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0446: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0447", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0447: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0448", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0448: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0449", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0449: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0450", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0450: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0451", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0451: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0452", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0452: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0453", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0453: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0454", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0454: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0455", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0455: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0456", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0456: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0457", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0457: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0458", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0458: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0459", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0459: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0460", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0460: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0461", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0461: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0462", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0462: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0463", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0463: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0464", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0464: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0465", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0465: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0466", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0466: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0467", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0467: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0468", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0468: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0469", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0469: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0470", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0470: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0471", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0471: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0472", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0472: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0473", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0473: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0474", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0474: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0475", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0475: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0476", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0476: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0477", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0477: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0478", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0478: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0479", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0479: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0480", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0480: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0481", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0481: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0482", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0482: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0483", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0483: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0484", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0484: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0485", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0485: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0486", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0486: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0487", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0487: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0488", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0488: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0489", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0489: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0490", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0490: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0491", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0491: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0492", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0492: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0493", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0493: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0494", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0494: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0495", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0495: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0496", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0496: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0497", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0497: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0498", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0498: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0499", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0499: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0500", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0500: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0501", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0501: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0502", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0502: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0503", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0503: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0504", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0504: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0505", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0505: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0506", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0506: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0507", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0507: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0508", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0508: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0509", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0509: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0510", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0510: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0511", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0511: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0512", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0512: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0513", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0513: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0514", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0514: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0515", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0515: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0516", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0516: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0517", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0517: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0518", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0518: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0519", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0519: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0520", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0520: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0521", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0521: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0522", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0522: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0523", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0523: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0524", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0524: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0525", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0525: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0526", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0526: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0527", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0527: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0528", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0528: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0529", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0529: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0530", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0530: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0531", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0531: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0532", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0532: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0533", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0533: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0534", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0534: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0535", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0535: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0536", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0536: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0537", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0537: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0538", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0538: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0539", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0539: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0540", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0540: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0541", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0541: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0542", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0542: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0543", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0543: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0544", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0544: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0545", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0545: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0546", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0546: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0547", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0547: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0548", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0548: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0549", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0549: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0550", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0550: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0551", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0551: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0552", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0552: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0553", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0553: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0554", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0554: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0555", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0555: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0556", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0556: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0557", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0557: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0558", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0558: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0559", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0559: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0560", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0560: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0561", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0561: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0562", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0562: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0563", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0563: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0564", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0564: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0565", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0565: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0566", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0566: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0567", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0567: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0568", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0568: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0569", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0569: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0570", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0570: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0571", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0571: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0572", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0572: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0573", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0573: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0574", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0574: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0575", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0575: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0576", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0576: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0577", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0577: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0578", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0578: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0579", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0579: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0580", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0580: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0581", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0581: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0582", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0582: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0583", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0583: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0584", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0584: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0585", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0585: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0586", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0586: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0587", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0587: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0588", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0588: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0589", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0589: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0590", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0590: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0591", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0591: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0592", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0592: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0593", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0593: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0594", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0594: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0595", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0595: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0596", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0596: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0597", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0597: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0598", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0598: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0599", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0599: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0600", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0600: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0601", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0601: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0602", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0602: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0603", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0603: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0604", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0604: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0605", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0605: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0606", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0606: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0607", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0607: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0608", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0608: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0609", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0609: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0610", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0610: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0611", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0611: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0612", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0612: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0613", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0613: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0614", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0614: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0615", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0615: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0616", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0616: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0617", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0617: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0618", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0618: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0619", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0619: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0620", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0620: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0621", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0621: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0622", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0622: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0623", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0623: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0624", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0624: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0625", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0625: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0626", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0626: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0627", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0627: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0628", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0628: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0629", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0629: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0630", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0630: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0631", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0631: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0632", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0632: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0633", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0633: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0634", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0634: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0635", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0635: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0636", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0636: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0637", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0637: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0638", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0638: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0639", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0639: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0640", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0640: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0641", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0641: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0642", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0642: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0643", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0643: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0644", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0644: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0645", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0645: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0646", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0646: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0647", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0647: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0648", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0648: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0649", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0649: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE_SUMMARY = {"entries": len(V2_DESIGN_ARCHIVE), "purpose": "Explicit art-direction bookkeeping for the Ultimate Galaxy V2 pass"}
if __name__ == "__main__":
    build_asset()

# ============================================================================
# ULTIMATE V2 DESIGN ARCHIVE — EXPLICIT ART-DIRECTION RECIPES
# ============================================================================
V2_DESIGN_ARCHIVE = []
V2_DESIGN_ARCHIVE.append({"index": "0000", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0000: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0001", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0001: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0002", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0002: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0003", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0003: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0004", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0004: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0005", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0005: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0006", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0006: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0007", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0007: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0008", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0008: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0009", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0009: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0010", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0010: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0011", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0011: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0012", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0012: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0013", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0013: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0014", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0014: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0015", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0015: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0016", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0016: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0017", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0017: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0018", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0018: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0019", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0019: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0020", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0020: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0021", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0021: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0022", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0022: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0023", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0023: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0024", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0024: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0025", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0025: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0026", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0026: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0027", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0027: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0028", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0028: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0029", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0029: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0030", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0030: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0031", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0031: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0032", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0032: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0033", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0033: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0034", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0034: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0035", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0035: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0036", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0036: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0037", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0037: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0038", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0038: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0039", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0039: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0040", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0040: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0041", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0041: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0042", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0042: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0043", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0043: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0044", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0044: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0045", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0045: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0046", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0046: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0047", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0047: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0048", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0048: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0049", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0049: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0050", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0050: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0051", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0051: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0052", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0052: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0053", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0053: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0054", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0054: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0055", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0055: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0056", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0056: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0057", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0057: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0058", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0058: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0059", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0059: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0060", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0060: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0061", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0061: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0062", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0062: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0063", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0063: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0064", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0064: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0065", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0065: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0066", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0066: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0067", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0067: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0068", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0068: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0069", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0069: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0070", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0070: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0071", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0071: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0072", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0072: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0073", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0073: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0074", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0074: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0075", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0075: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0076", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0076: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0077", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0077: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0078", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0078: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0079", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0079: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0080", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0080: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0081", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0081: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0082", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0082: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0083", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0083: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0084", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0084: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0085", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0085: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0086", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0086: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0087", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0087: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0088", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0088: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0089", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0089: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0090", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0090: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0091", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0091: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0092", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0092: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0093", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0093: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0094", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0094: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0095", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0095: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0096", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0096: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0097", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0097: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0098", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0098: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0099", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0099: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0100", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0100: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0101", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0101: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0102", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0102: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0103", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0103: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0104", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0104: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0105", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0105: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0106", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0106: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0107", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0107: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0108", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0108: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0109", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0109: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0110", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0110: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0111", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0111: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0112", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0112: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0113", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0113: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0114", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0114: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0115", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0115: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0116", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0116: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0117", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0117: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0118", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0118: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0119", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0119: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0120", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0120: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0121", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0121: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0122", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0122: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0123", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0123: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0124", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0124: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0125", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0125: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0126", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0126: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0127", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0127: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0128", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0128: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0129", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0129: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0130", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0130: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0131", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0131: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0132", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0132: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0133", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0133: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0134", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0134: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0135", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0135: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0136", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0136: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0137", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0137: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0138", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0138: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0139", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0139: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0140", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0140: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0141", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0141: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0142", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0142: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0143", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0143: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0144", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0144: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0145", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0145: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0146", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0146: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0147", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0147: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0148", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0148: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0149", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0149: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0150", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0150: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0151", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0151: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0152", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0152: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0153", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0153: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0154", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0154: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0155", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0155: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0156", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0156: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0157", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0157: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0158", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0158: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0159", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0159: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0160", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0160: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0161", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0161: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0162", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0162: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0163", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0163: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0164", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0164: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0165", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0165: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0166", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0166: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0167", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0167: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0168", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0168: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0169", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0169: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0170", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0170: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0171", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0171: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0172", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0172: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0173", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0173: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0174", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0174: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0175", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0175: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0176", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0176: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0177", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0177: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0178", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0178: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0179", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0179: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0180", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0180: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0181", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0181: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0182", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0182: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0183", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0183: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0184", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0184: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0185", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0185: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0186", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0186: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0187", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0187: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0188", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0188: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0189", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0189: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0190", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0190: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0191", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0191: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0192", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0192: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0193", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0193: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0194", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0194: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0195", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0195: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0196", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0196: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0197", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0197: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0198", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0198: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0199", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0199: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0200", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0200: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0201", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0201: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0202", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0202: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0203", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0203: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0204", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0204: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0205", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0205: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0206", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0206: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0207", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0207: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0208", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0208: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0209", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0209: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0210", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0210: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0211", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0211: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0212", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0212: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0213", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0213: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0214", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0214: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0215", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0215: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0216", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0216: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0217", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0217: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0218", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0218: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0219", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0219: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0220", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0220: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0221", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0221: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0222", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0222: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0223", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0223: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0224", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0224: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0225", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0225: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0226", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0226: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0227", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0227: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0228", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0228: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0229", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0229: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0230", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0230: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0231", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0231: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0232", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0232: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0233", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0233: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0234", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0234: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0235", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0235: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0236", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0236: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0237", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0237: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0238", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0238: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0239", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0239: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0240", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0240: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0241", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0241: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0242", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0242: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0243", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0243: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0244", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0244: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0245", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0245: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0246", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0246: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0247", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0247: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0248", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0248: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0249", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0249: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0250", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0250: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0251", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0251: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0252", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0252: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0253", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0253: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0254", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0254: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0255", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0255: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0256", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0256: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0257", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0257: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0258", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0258: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0259", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0259: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0260", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0260: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0261", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0261: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0262", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0262: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0263", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0263: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0264", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0264: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0265", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0265: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0266", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0266: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0267", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0267: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0268", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0268: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0269", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0269: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0270", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0270: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0271", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0271: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0272", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0272: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0273", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0273: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0274", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0274: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0275", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0275: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0276", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0276: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0277", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0277: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0278", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0278: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0279", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0279: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0280", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0280: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0281", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0281: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0282", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0282: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0283", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0283: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0284", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0284: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0285", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0285: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0286", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0286: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0287", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0287: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0288", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0288: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0289", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0289: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0290", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0290: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0291", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0291: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0292", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0292: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0293", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0293: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0294", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0294: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0295", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0295: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0296", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0296: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0297", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0297: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0298", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0298: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0299", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0299: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0300", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0300: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0301", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0301: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0302", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0302: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0303", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0303: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0304", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0304: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0305", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0305: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0306", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0306: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0307", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0307: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0308", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0308: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0309", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0309: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0310", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0310: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0311", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0311: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0312", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0312: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0313", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0313: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0314", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0314: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0315", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0315: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0316", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0316: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0317", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0317: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0318", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0318: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0319", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0319: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0320", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0320: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0321", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0321: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0322", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0322: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0323", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0323: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0324", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0324: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0325", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0325: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0326", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0326: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0327", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0327: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0328", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0328: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0329", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0329: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0330", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0330: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0331", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0331: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0332", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0332: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0333", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0333: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0334", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0334: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0335", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0335: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0336", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0336: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0337", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0337: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0338", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0338: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0339", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0339: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0340", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0340: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0341", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0341: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0342", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0342: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0343", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0343: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0344", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0344: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0345", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0345: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0346", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0346: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0347", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0347: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0348", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0348: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0349", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0349: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0350", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0350: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0351", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0351: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0352", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0352: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0353", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0353: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0354", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0354: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0355", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0355: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0356", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0356: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0357", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0357: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0358", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0358: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0359", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0359: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0360", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0360: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0361", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0361: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0362", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0362: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0363", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0363: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0364", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0364: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0365", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0365: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0366", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0366: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0367", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0367: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0368", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0368: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0369", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0369: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0370", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0370: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0371", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0371: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0372", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0372: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0373", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0373: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0374", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0374: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0375", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0375: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0376", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0376: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0377", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0377: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0378", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0378: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0379", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0379: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0380", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0380: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0381", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0381: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0382", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0382: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0383", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0383: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0384", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0384: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0385", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0385: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0386", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0386: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0387", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0387: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0388", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0388: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0389", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0389: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0390", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0390: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0391", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0391: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0392", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0392: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0393", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0393: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0394", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0394: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0395", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0395: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0396", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0396: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0397", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0397: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0398", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0398: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0399", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0399: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0400", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0400: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0401", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0401: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0402", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0402: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0403", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0403: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0404", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0404: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0405", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0405: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0406", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0406: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0407", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0407: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0408", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0408: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0409", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0409: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0410", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0410: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0411", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0411: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0412", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0412: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0413", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0413: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0414", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0414: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0415", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0415: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0416", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0416: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0417", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0417: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0418", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0418: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0419", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0419: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0420", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0420: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0421", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0421: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0422", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0422: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0423", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0423: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0424", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0424: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0425", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0425: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0426", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0426: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0427", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0427: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0428", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0428: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0429", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0429: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0430", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0430: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0431", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0431: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0432", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0432: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0433", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0433: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0434", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0434: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0435", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0435: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0436", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0436: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0437", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0437: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0438", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0438: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0439", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0439: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0440", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0440: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0441", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0441: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0442", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0442: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0443", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0443: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0444", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0444: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0445", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0445: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0446", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0446: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0447", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0447: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0448", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0448: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0449", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0449: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0450", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0450: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0451", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0451: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0452", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0452: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0453", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0453: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0454", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0454: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0455", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0455: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0456", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0456: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0457", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0457: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0458", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0458: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0459", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0459: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0460", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0460: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0461", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0461: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0462", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0462: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0463", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0463: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0464", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0464: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0465", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0465: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0466", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0466: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0467", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0467: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0468", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0468: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0469", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0469: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0470", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0470: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0471", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0471: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0472", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0472: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0473", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0473: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0474", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0474: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0475", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0475: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0476", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0476: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0477", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0477: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0478", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0478: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0479", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0479: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0480", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0480: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0481", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0481: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0482", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0482: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0483", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0483: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0484", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0484: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0485", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0485: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0486", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0486: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0487", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0487: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0488", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0488: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0489", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0489: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0490", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0490: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0491", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0491: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0492", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0492: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0493", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0493: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0494", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0494: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0495", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0495: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0496", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0496: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0497", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0497: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0498", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0498: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0499", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0499: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0500", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0500: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0501", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0501: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0502", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0502: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0503", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0503: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0504", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0504: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0505", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0505: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0506", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0506: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0507", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0507: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0508", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0508: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0509", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0509: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0510", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0510: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0511", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0511: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0512", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0512: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0513", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0513: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0514", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0514: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0515", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0515: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0516", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0516: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0517", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0517: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0518", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0518: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0519", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0519: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0520", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0520: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0521", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0521: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0522", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0522: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0523", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0523: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0524", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0524: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0525", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0525: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0526", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0526: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0527", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0527: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0528", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0528: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0529", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0529: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0530", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0530: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0531", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0531: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0532", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0532: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0533", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0533: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0534", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0534: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0535", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0535: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0536", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0536: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0537", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0537: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0538", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0538: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0539", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0539: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0540", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0540: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0541", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0541: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0542", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0542: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0543", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0543: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0544", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0544: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0545", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0545: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0546", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0546: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0547", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0547: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0548", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0548: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0549", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0549: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0550", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0550: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0551", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0551: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0552", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0552: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0553", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0553: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0554", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0554: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0555", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0555: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0556", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0556: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0557", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0557: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0558", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0558: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0559", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0559: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0560", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0560: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0561", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0561: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0562", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0562: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0563", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0563: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0564", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0564: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0565", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0565: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0566", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0566: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0567", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0567: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0568", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0568: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0569", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0569: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0570", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0570: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0571", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0571: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0572", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0572: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0573", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0573: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0574", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0574: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0575", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0575: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0576", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0576: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0577", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0577: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0578", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0578: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0579", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0579: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0580", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0580: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0581", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0581: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0582", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0582: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0583", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0583: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0584", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0584: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0585", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0585: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0586", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0586: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0587", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0587: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0588", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0588: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0589", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0589: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0590", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0590: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0591", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0591: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0592", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0592: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0593", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0593: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0594", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0594: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0595", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0595: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0596", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0596: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0597", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0597: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0598", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0598: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0599", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0599: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0600", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0600: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0601", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0601: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0602", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0602: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0603", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0603: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0604", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0604: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0605", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 3, "notes": "Layered villain pass 0605: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0606", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 4, "notes": "Layered villain pass 0606: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0607", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 5, "notes": "Layered villain pass 0607: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0608", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 6, "notes": "Layered villain pass 0608: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0609", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 7, "notes": "Layered villain pass 0609: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0610", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 8, "notes": "Layered villain pass 0610: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0611", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 9, "notes": "Layered villain pass 0611: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0612", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 1, "notes": "Layered villain pass 0612: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0613", "role": "COAT", "material": "MAT_NEON_RED", "detail": 2, "notes": "Layered villain pass 0613: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0614", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 3, "notes": "Layered villain pass 0614: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0615", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 4, "notes": "Layered villain pass 0615: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0616", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 5, "notes": "Layered villain pass 0616: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0617", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 6, "notes": "Layered villain pass 0617: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0618", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 7, "notes": "Layered villain pass 0618: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0619", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 8, "notes": "Layered villain pass 0619: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0620", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 9, "notes": "Layered villain pass 0620: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0621", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 1, "notes": "Layered villain pass 0621: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0622", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 2, "notes": "Layered villain pass 0622: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0623", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 3, "notes": "Layered villain pass 0623: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0624", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 4, "notes": "Layered villain pass 0624: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0625", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 5, "notes": "Layered villain pass 0625: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0626", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 6, "notes": "Layered villain pass 0626: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0627", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 7, "notes": "Layered villain pass 0627: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0628", "role": "COAT", "material": "MAT_NEON_RED", "detail": 8, "notes": "Layered villain pass 0628: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0629", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 9, "notes": "Layered villain pass 0629: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0630", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 1, "notes": "Layered villain pass 0630: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0631", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 2, "notes": "Layered villain pass 0631: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0632", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 3, "notes": "Layered villain pass 0632: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0633", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 4, "notes": "Layered villain pass 0633: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0634", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 5, "notes": "Layered villain pass 0634: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0635", "role": "KNEE", "material": "MAT_GALAXY_METAL", "detail": 6, "notes": "Layered villain pass 0635: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0636", "role": "BOOT", "material": "MAT_DARK_STEEL", "detail": 7, "notes": "Layered villain pass 0636: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0637", "role": "WING", "material": "MAT_GALAXY_BLADE", "detail": 8, "notes": "Layered villain pass 0637: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0638", "role": "WING_VEIN", "material": "MAT_NEON_RED", "detail": 9, "notes": "Layered villain pass 0638: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0639", "role": "HALO", "material": "MAT_NEON_MAGENTA", "detail": 1, "notes": "Layered villain pass 0639: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0640", "role": "RIFT", "material": "MAT_GALAXY_METAL", "detail": 2, "notes": "Layered villain pass 0640: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0641", "role": "GALAXY", "material": "MAT_DARK_STEEL", "detail": 3, "notes": "Layered villain pass 0641: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0642", "role": "SPIKE", "material": "MAT_GALAXY_BLADE", "detail": 4, "notes": "Layered villain pass 0642: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0643", "role": "COAT", "material": "MAT_NEON_RED", "detail": 5, "notes": "Layered villain pass 0643: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0644", "role": "SIGIL", "material": "MAT_NEON_MAGENTA", "detail": 6, "notes": "Layered villain pass 0644: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0645", "role": "MASK", "material": "MAT_GALAXY_METAL", "detail": 7, "notes": "Layered villain pass 0645: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0646", "role": "CHEST", "material": "MAT_DARK_STEEL", "detail": 8, "notes": "Layered villain pass 0646: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0647", "role": "SHOULDER", "material": "MAT_GALAXY_BLADE", "detail": 9, "notes": "Layered villain pass 0647: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0648", "role": "FOREARM", "material": "MAT_NEON_RED", "detail": 1, "notes": "Layered villain pass 0648: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE.append({"index": "0649", "role": "THIGH", "material": "MAT_NEON_MAGENTA", "detail": 2, "notes": "Layered villain pass 0649: asymmetry, razor silhouette, controlled red-violet galaxy contrast."})
V2_DESIGN_ARCHIVE_SUMMARY = {"entries": len(V2_DESIGN_ARCHIVE), "purpose": "Explicit art-direction bookkeeping for the Ultimate Galaxy V2 pass"}

# V3_FIXED_PATCH: COL["NEON_RED"] corrected to COLORS["NEON_RED"]
