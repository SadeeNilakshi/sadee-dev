# Prepare Sadeesha's Mini-Me for the web, from an imported COPY of the Meshy GLB.
#
# Run (after prepare_reference.py):
#   "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b --factory-startup \
#       --python scripts/mini-me/prepare_model.py -- 0.2 2048
# then copy <temp>/sadeesha-mini-me/sadeesha-mini-me.glb to public/models/sadeesha-mini-me/.
# Arguments: decimate ratio, texture size, optional x / y alignment nudge (image px).
# The original reference files are only read, never written.
#  1. decimate the 161k-triangle scan to a web budget
#  2. unwrap UVs (the Meshy export has none)
#  3. bake one colour texture: the reference image projected onto the front, and
#     region colours (cap, hair, gown, sari hem, feet) on the back and sides,
#     blended by surface direction
#  4. export a GLB with a simple PBR material using that texture
import bpy, os, sys, math
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", ".."))
REF = os.path.join(REPO, "reference")  # the ignored Meshy exports (read only)
import tempfile
WORK = os.path.join(tempfile.gettempdir(), "sadeesha-mini-me")  # prepare_reference.py writes here
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
RATIO = float(args[0]) if args else 0.2
TEX = int(args[1]) if len(args) > 1 else 2048
DX = float(args[2]) if len(args) > 2 else 0.0  # small alignment nudges (image px)
DY = float(args[3]) if len(args) > 3 else 0.0

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(REF, "Meshy_AI_Golden_Graduate_20261210_generate.glb"))
ob = [o for o in bpy.data.objects if o.type == "MESH"][0]
ob.name = "SadeeshaMiniMe"
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

# 1. decimate
mod = ob.modifiers.new("dec", "DECIMATE")
mod.ratio = RATIO
bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.object.shade_smooth()
me = ob.data
# Meshy scans can have triangles wound the wrong way round (in the face's dents); a
# double-sided material then shades them as if seen from behind. Make the winding
# consistent (outside); no vertex moves.
import bmesh
bm = bmesh.new(); bm.from_mesh(me)
before = [f.normal.copy() for f in bm.faces]
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
flipped = sum(1 for f, n in zip(bm.faces, before) if f.normal.dot(n) < 0)
bm.to_mesh(me); bm.free()
print("FLIPPED", flipped)
print("TRIS", sum(len(p.vertices) - 2 for p in me.polygons), "VERTS", len(me.vertices))

# 1b. face shading: Meshy's face has small dents that catch light as smudges. The
#     geometry is left exactly as it is; only the shading normals of the face are
#     taken from a smoothed duplicate, faded in by a soft face-only mask.
def smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)

vg = ob.vertex_groups.new(name="face")
for vtx in me.vertices:
    c = vtx.co
    # measured: neck 0.40-0.47, chin underside 0.48, eyes ~0.70, cap brim 0.90
    w = smoothstep(0.45, 0.50, c.z) * (1 - smoothstep(0.80, 0.85, c.z))  # chin .. brow
    w *= 1 - smoothstep(0.10, 0.14, abs(c.x))  # cheeks and jaw, not the hair beside them
    w *= 1 - smoothstep(-0.10, -0.03, c.y)  # front of the head only
    if w > 0.001:
        vg.add([vtx.index], w, "REPLACE")
# the same mask, wider, for the bake: the face always takes the reference colours
fm = me.color_attributes.new("facemask", "FLOAT_COLOR", "POINT")
for vtx in me.vertices:
    c = vtx.co
    w = smoothstep(0.40, 0.46, c.z) * (1 - smoothstep(0.86, 0.90, c.z))  # neck .. brim
    w *= 1 - smoothstep(0.14, 0.19, abs(c.x))
    w *= 1 - smoothstep(-0.05, 0.02, c.y)
    fm.data[vtx.index].color = (w, w, w, 1)

SMOOTH_FACE = "nosmooth" not in args  # shading-normal smoothing of the face (optional)
if SMOOTH_FACE:
    dup = ob.copy(); dup.data = ob.data.copy(); bpy.context.collection.objects.link(dup)
    sm = dup.modifiers.new("sm", "SMOOTH"); sm.factor = 0.9; sm.iterations = 25; sm.vertex_group = "face"
    bpy.context.view_layer.objects.active = dup
    bpy.ops.object.modifier_apply(modifier=sm.name)
    bpy.context.view_layer.objects.active = ob
    dt = ob.modifiers.new("dt", "DATA_TRANSFER")
    dt.object = dup
    dt.use_loop_data = True
    dt.data_types_loops = {"CUSTOM_NORMAL"}
    dt.loop_mapping = "NEAREST_POLYNOR"
    dt.vertex_group = "face"
    bpy.ops.object.modifier_apply(modifier=dt.name)
    bpy.data.objects.remove(dup, do_unlink=True)
    ob.vertex_groups.clear()
else:
    ob.vertex_groups.clear()

# bounds (Blender: Z up, front faces -Y)
xs = [v.co.x for v in me.vertices]
zs = [v.co.z for v in me.vertices]
xmin, xmax, zmin, zmax = min(xs), max(xs), min(zs), max(zs)

# 2. UVs
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(80), island_margin=0.012, area_weight=0.6)
bpy.ops.object.mode_set(mode="OBJECT")
# The face gets its own island, projected straight from the front: no seams across it
# and about four times the texels (Meshy's dented face otherwise splits into tiny
# islands whose edges show as specks at small sizes).
uv = me.uv_layers.active.data
FZ0, FZ1, FX = 0.38, 0.88, 0.26  # neck..brim, and out into the hair at the sides
for poly in me.polygons:
    c = poly.center
    # the whole front of the head and the neck: its edges then fall in the black hair
    # and the collar, where a seam can't show
    is_face = FZ0 <= c.z <= FZ1 and abs(c.x) <= FX and c.y < 0.0 and poly.normal.y < 0.55
    for li in poly.loop_indices:
        co = me.vertices[me.loops[li].vertex_index].co
        if is_face:
            uv[li].uv = (0.73 + (co.x + FX) / (2 * FX) * 0.26,
                         0.012 + (co.z - FZ0) / (2 * FX) * 0.26)
        else:
            uv[li].uv = (uv[li].uv[0] * 0.72, uv[li].uv[1] * 0.72)

# 3. bake source material
x0, x1, y0, y1, iw, ih = [float(v) for v in open(os.path.join(WORK, "bbox.txt")).read().split()]
x0 += DX; x1 += DX; y0 += DY; y1 += DY
a = (x1 - x0) / iw / (xmax - xmin)
b = x0 / iw - a * xmin
k = (y1 - y0) / (ih * (zmax - zmin))
d = 1 - y0 / ih - zmax * k

ref_img = bpy.data.images.load(os.path.join(WORK, "ref_bled.png"))
bake_img = bpy.data.images.new("minime_basecolor", TEX, TEX, alpha=False)

mat = bpy.data.materials.new("MiniMe")
mat.use_nodes = True
nt = mat.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
N = nt.nodes.new
L = nt.links.new

tc = N("ShaderNodeTexCoord")
sep = N("ShaderNodeSeparateXYZ"); L(tc.outputs["Object"], sep.inputs[0])

def lin(inp, mul, add):
    m = N("ShaderNodeMath"); m.operation = "MULTIPLY_ADD"
    L(inp, m.inputs[0]); m.inputs[1].default_value = mul; m.inputs[2].default_value = add
    return m.outputs[0]

u = lin(sep.outputs["X"], a, b)
v = lin(sep.outputs["Z"], k, d)
comb = N("ShaderNodeCombineXYZ"); L(u, comb.inputs[0]); L(v, comb.inputs[1])
proj = N("ShaderNodeTexImage"); proj.image = ref_img; proj.extension = "EXTEND"; proj.interpolation = "Cubic"
L(comb.outputs[0], proj.inputs[0])

# region colours for the back and sides, by height (0 = feet, 1 = top of cap)
hz = N("ShaderNodeMapRange"); L(sep.outputs["Z"], hz.inputs["Value"])
hz.inputs["From Min"].default_value = zmin; hz.inputs["From Max"].default_value = zmax
ramp = N("ShaderNodeValToRGB"); L(hz.outputs["Result"], ramp.inputs[0])
cr = ramp.color_ramp; cr.interpolation = "EASE"
def srgb(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c] + [1]
stops = [
    (0.00, "#6b4a35"),  # sandals / feet
    (0.035, "#e9b52b"),  # sari hem (yellow) below the gown
    (0.075, "#121116"),  # gown
    (0.55, "#121116"),
    (0.585, "#1c1512"),  # hair (warm black)
    (0.86, "#1c1512"),
    (0.875, "#0f0f12"),  # cap
    (1.00, "#0f0f12"),
]
cr.elements[0].position, cr.elements[0].color = stops[0][0], srgb(stops[0][1])
cr.elements[1].position, cr.elements[1].color = stops[-1][0], srgb(stops[-1][1])
for pos, col in stops[1:-1]:
    e = cr.elements.new(pos); e.color = srgb(col)

# front-facing (normal toward -Y) shows the projected reference; facing away shows the region colour
geo = N("ShaderNodeNewGeometry")
nsep = N("ShaderNodeSeparateXYZ"); L(geo.outputs["Normal"], nsep.inputs[0])
fac = N("ShaderNodeMapRange"); L(nsep.outputs["Y"], fac.inputs["Value"])
fac.inputs["From Min"].default_value = 0.18; fac.inputs["From Max"].default_value = 0.6
fac.interpolation_type = "SMOOTHSTEP"
attr = N("ShaderNodeAttribute"); attr.attribute_name = "facemask"
keep = N("ShaderNodeMath"); keep.operation = "SUBTRACT"; keep.inputs[0].default_value = 1.0
L(attr.outputs["Fac"], keep.inputs[1])
facm = N("ShaderNodeMath"); facm.operation = "MULTIPLY"
L(fac.outputs["Result"], facm.inputs[0]); L(keep.outputs[0], facm.inputs[1])
mix = N("ShaderNodeMix"); mix.data_type = "RGBA"
L(facm.outputs[0], mix.inputs["Factor"])
L(proj.outputs["Color"], mix.inputs[6]); L(ramp.outputs["Color"], mix.inputs[7])
emit = N("ShaderNodeEmission"); L(mix.outputs[2], emit.inputs["Color"])
out = N("ShaderNodeOutputMaterial"); L(emit.outputs[0], out.inputs["Surface"])
target = N("ShaderNodeTexImage"); target.image = bake_img
nt.nodes.active = target
me.materials.clear(); me.materials.append(mat)

sc = bpy.context.scene
sc.render.engine = "CYCLES"
sc.cycles.samples = 1
sc.cycles.device = "CPU"
sc.render.bake.margin = 48
bpy.ops.object.bake(type="EMIT")
bake_img.filepath_raw = os.path.join(WORK, "minime_basecolor.png")
bake_img.file_format = "PNG"
bake_img.save()

me.color_attributes.remove(me.color_attributes["facemask"])

# 4. final material: baked colour, soft fabric-like shading
for n in list(nt.nodes):
    nt.nodes.remove(n)
uvn = N("ShaderNodeUVMap")
tex = N("ShaderNodeTexImage"); tex.image = bake_img
L(uvn.outputs["UV"], tex.inputs["Vector"])
bsdf = N("ShaderNodeBsdfPrincipled")
bsdf.inputs["Roughness"].default_value = 0.78
bsdf.inputs["Metallic"].default_value = 0.0
L(tex.outputs["Color"], bsdf.inputs["Base Color"])
out = N("ShaderNodeOutputMaterial"); L(bsdf.outputs[0], out.inputs["Surface"])

bpy.ops.export_scene.gltf(
    filepath=os.path.join(WORK, "sadeesha-mini-me.glb"),
    export_format="GLB",
    use_selection=True,
    export_normals=True,
    export_texcoords=True,
    export_materials="EXPORT",
    export_image_format="WEBP",
    export_image_quality=88,
    export_yup=True,
    export_apply=True,
)
print("EXPORTED", os.path.getsize(os.path.join(WORK, "sadeesha-mini-me.glb")))
print("BOUNDS", xmin, xmax, zmin, zmax)
