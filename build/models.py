# Modelos 3D de CAPITALIA generados con Blender (bpy). Uso: python build/models.py  -> site/assets/models.glb
import bpy, bmesh, math, os
from mathutils import Vector, Matrix

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site", "assets", "models.glb")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

MATS = {}
def mat(name, rgb, metal=0.0, rough=0.5):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough
    MATS[name] = m; return m

CHROME = mat("chrome", (0.9, 0.91, 0.95), 1, .22)
COPPER = mat("copper", (1.0, 0.55, 0.42), 1, .3)
CORAL = mat("coral", (1.0, 0.35, 0.21), 0, .45)
PAPER = mat("paper", (0.95, 0.94, 0.92), 0, .7)
INK = mat("ink", (0.03, 0.03, 0.1), .6, .35)
COBALT = mat("cobalt", (0.12, 0.2, 0.79), .3, .35)
STEEL = mat("steel", (0.25, 0.28, 0.4), 1, .3)

def link(obj):
    scene.collection.objects.link(obj); return obj

def activate(obj):
    for o in bpy.context.view_layer.objects: o.select_set(False)
    obj.select_set(True); bpy.context.view_layer.objects.active = obj

def apply_mods(obj):
    activate(obj)
    for m in list(obj.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

def smooth(obj, angle=35):
    activate(obj)
    try: bpy.ops.object.shade_auto_smooth(angle=math.radians(angle))
    except Exception:
        try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
        except Exception: bpy.ops.object.shade_smooth()

def join(objs, name):
    activate(objs[0])
    for o in objs: o.select_set(True)
    bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name; return o

def text_mesh(s, size, depth, z, m, bevel=.006, res=4, flip=False):
    cu = bpy.data.curves.new("t_" + s, "FONT"); cu.body = s; cu.size = size; cu.extrude = depth; cu.bevel_depth = bevel; cu.bevel_resolution = 1
    cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.resolution_u = res
    try: cu.font = bpy.data.fonts.load("<builtin>")
    except Exception: pass
    ob = link(bpy.data.objects.new("t_" + s, cu)); activate(ob); bpy.ops.object.convert(target="MESH")
    ob = bpy.context.view_layer.objects.active
    if flip: ob.rotation_euler = (0, math.pi, 0)
    ob.location = (0, 0, z); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.data.materials.clear(); ob.data.materials.append(m); return ob

def revolve(name, profile, seg, m, reed=0):
    """profile: lista (r, z) de dentro afuera; el radio exterior (r>=0.999) se estría si reed>0"""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rings = []
    for k in range(seg):
        a = k / seg * math.tau; row = []
        for (r, z) in profile:
            rr = r - (reed if (reed and r >= .999 and k % 2) else 0)
            row.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), z)))
        rings.append(row)
    for k in range(seg):
        A, B = rings[k], rings[(k + 1) % seg]
        for j in range(len(profile) - 1):
            if profile[j][0] == 0 and profile[j + 1][0] == 0: continue
            try: bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); me.materials.append(m)
    return link(bpy.data.objects.new(name, me))

PROFILE = [(0, .055), (.76, .055), (.79, .085), (.95, .085), (.999, .065), (.999, -.065), (.95, -.085), (.79, -.085), (.76, -.055), (0, -.055)]

# ---------- moneda de alta calidad (estriada, «C» acuñada en ambas caras) ----------
c = revolve("coin_hi", PROFILE, 240, CHROME, reed=.014)
f = text_mesh("C", 1.05, .018, .055 + .018, CHROME, res=8)
b = text_mesh("C", 1.05, .018, -.055 - .018, CHROME, res=8, flip=True)
ring = revolve("ring", [(.66, .055), (.68, .065), (.7, .055)], 160, CHROME)
ring2 = revolve("ring2", [(.66, -.055), (.68, -.065), (.7, -.055)], 160, CHROME)
coin_hi = join([c, f, b, ring, ring2], "coin_hi"); smooth(coin_hi, 40)
# ---------- moneda ligera para enjambres ----------
c = revolve("coin_lo", [(0, .055), (.78, .055), (.82, .08), (.999, .06), (.999, -.06), (.82, -.08), (.78, -.055), (0, -.055)], 48, CHROME)
f = text_mesh("C", 1.0, .02, .075, CHROME, bevel=0, res=2)
coin_lo = join([c, f], "coin_lo"); smooth(coin_lo, 40)

def box(name, size, loc, m, bevel=.03, seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.view_layer.objects.active; o.name = name
    o.scale = size; bpy.ops.object.transform_apply(scale=True)
    if bevel:
        bv = o.modifiers.new("bv", "BEVEL"); bv.width = bevel; bv.segments = seg; apply_mods(o)
    o.data.materials.append(m); return o

def cyl(name, r, d, loc, m, rot=(0, 0, 0), v=48, bevel=.01):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, vertices=v, location=loc, rotation=rot); o = bpy.context.view_layer.objects.active; o.name = name
    if bevel:
        bv = o.modifiers.new("bv", "BEVEL"); bv.width = bevel; bv.segments = 2; apply_mods(o)
    o.data.materials.append(m); return o

# ---------- casa (hipoteca) ----------
parts = [box("walls", (1.6, 1.3, 1.1), (0, 0, .55), PAPER, .02)]
me = bpy.data.meshes.new("roof"); bm = bmesh.new()
w, d, h, z0 = 1.0, .82, .78, 1.1
pts = [(-w, -d, z0), (w, -d, z0), (0, -d, z0 + h), (-w, d, z0), (w, d, z0), (0, d, z0 + h)]
vs = [bm.verts.new(p) for p in pts]
for fc in [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)]: bm.faces.new([vs[i] for i in fc])
bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
roof = link(bpy.data.objects.new("roof", me)); sol = roof.modifiers.new("s", "SOLIDIFY"); sol.thickness = .06
bv = roof.modifiers.new("bv", "BEVEL"); bv.width = .015; bv.segments = 2; apply_mods(roof); roof.data.materials.append(CORAL)
parts += [roof, box("chimney", (.22, .22, .5), (.45, .2, 1.65), CORAL, .015),
          box("door", (.34, .06, .62), (0, -.66, .31), INK, .02),
          cyl("knob", .03, .05, (.1, -.7, .32), CHROME, rot=(math.pi / 2, 0, 0), v=16, bevel=0)]
for x in (-.5, .5):
    parts += [box("win", (.32, .06, .3), (x, -.66, .68), COBALT, .015), box("sill", (.38, .1, .04), (x, -.68, .52), PAPER, .01)]
parts.append(box("base", (1.9, 1.6, .08), (0, 0, -.04), INK, .02))
house = join(parts, "house")

# ---------- caja fuerte (fondo de emergencia) ----------
parts = [box("body", (1.5, 1.4, 1.6), (0, 0, .8), COBALT, .09, 4), box("door", (1.2, .08, 1.3), (0, -.72, .8), STEEL, .05, 3)]
parts.append(cyl("dial", .27, .1, (0, -.8, .95), CHROME, rot=(math.pi / 2, 0, 0), v=64, bevel=.02))
parts.append(cyl("dial2", .17, .06, (0, -.87, .95), INK, rot=(math.pi / 2, 0, 0), v=48, bevel=.01))
for k in range(12):
    a = k / 12 * math.tau
    parts.append(box("tick", (.02, .03, .06), (math.cos(a) * .23, -.86, .95 + math.sin(a) * .23), INK, 0))
for k in range(3):
    a = k / 3 * math.tau + .3
    o = cyl("spoke", .025, .36, (math.cos(a) * .18 + .32, -.84, .45 + math.sin(a) * .18), CHROME, rot=(0, -a + math.pi / 2, 0), v=12, bevel=0)
    o.rotation_euler = (math.pi / 2, 0, 0); parts.append(o)
parts.append(cyl("hub", .06, .08, (.32, -.82, .45), CHROME, rot=(math.pi / 2, 0, 0), v=24))
for z in (.4, 1.2): parts.append(cyl("hinge", .05, .22, (-.62, -.74, z), CHROME, v=16))
for x in (-.55, .55):
    for y in (-.5, .5): parts.append(cyl("foot", .08, .1, (x, y, -.05), INK, v=16))
safe = join(parts, "safe")

# ---------- etiqueta de precio (inflación) ----------
me = bpy.data.meshes.new("tag"); bm = bmesh.new()
outline = [(-.55, -.9), (.55, -.9), (.55, .55), (0, 1.0), (-.55, .55)]
vs = [bm.verts.new((x, 0, y)) for x, y in outline]; face = bm.faces.new(vs)
ext = bmesh.ops.extrude_face_region(bm, geom=[face]); bmesh.ops.translate(bm, verts=[e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)], vec=(0, .08, 0))
bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
tag = link(bpy.data.objects.new("tagbody", me)); tag.location = (0, -.04, 0); activate(tag); bpy.ops.object.transform_apply(location=True)
bv = tag.modifiers.new("bv", "BEVEL"); bv.width = .03; bv.segments = 3; apply_mods(tag); tag.data.materials.append(CORAL)
hole = cyl("hole", .09, .4, (0, 0, .62), CORAL, rot=(math.pi / 2, 0, 0), v=32, bevel=0)
bo = tag.modifiers.new("b", "BOOLEAN"); bo.object = hole; bo.operation = "DIFFERENCE"; apply_mods(tag); bpy.data.objects.remove(hole)
eyelet = revolve("eyelet", [(.09, .05), (.13, .06), (.13, -.06), (.09, -.05)], 32, CHROME)
eyelet.rotation_euler = (math.pi / 2, 0, 0); eyelet.location = (0, 0, .62); activate(eyelet); bpy.ops.object.transform_apply(location=True, rotation=True)
pct = text_mesh("%", .8, .03, 0, PAPER, res=6); pct.rotation_euler = (math.pi / 2, 0, 0); pct.location = (0, -.07, -.1); activate(pct); bpy.ops.object.transform_apply(location=True, rotation=True)
bpy.ops.curve.primitive_bezier_curve_add(); st = bpy.context.view_layer.objects.active
sp = st.data.splines[0]; sp.bezier_points[0].co = (0, 0, .62); sp.bezier_points[0].handle_right = (.3, 0, 1.1); sp.bezier_points[0].handle_left = (-.1, 0, .5)
sp.bezier_points[1].co = (.5, 0, 1.6); sp.bezier_points[1].handle_left = (.2, 0, 1.4); sp.bezier_points[1].handle_right = (.7, 0, 1.8)
st.data.bevel_depth = .015; st.data.bevel_resolution = 2; activate(st); bpy.ops.object.convert(target="MESH"); st = bpy.context.view_layer.objects.active; st.data.materials.clear(); st.data.materials.append(PAPER)
tagj = join([tag, eyelet, pct, st], "tag"); smooth(tagj, 30)

# ---------- bola y cadena (deuda) ----------
bpy.ops.mesh.primitive_uv_sphere_add(radius=.6, segments=48, ring_count=24, location=(0, 0, .6)); ball = bpy.context.view_layer.objects.active; ball.data.materials.append(INK); smooth(ball, 60)
parts = [ball, cyl("lug", .12, .14, (0, 0, 1.22), STEEL, v=24)]
for k in range(6):
    bpy.ops.mesh.primitive_torus_add(major_radius=.16, minor_radius=.045, major_segments=32, minor_segments=12, location=(.22 * k + .12, 0, 1.35 + .05 * k))
    t = bpy.context.view_layer.objects.active; t.scale = (1.35, 1, 1); t.rotation_euler = (math.pi / 2 if k % 2 else 0, 0, 0)
    activate(t); bpy.ops.object.transform_apply(scale=True, rotation=True); t.data.materials.append(CHROME); parts.append(t)
bpy.ops.mesh.primitive_torus_add(major_radius=.28, minor_radius=.07, major_segments=40, minor_segments=14, location=(1.55, 0, 1.75), rotation=(0, math.pi / 2, 0))
cuff = bpy.context.view_layer.objects.active; cuff.data.materials.append(CHROME); parts.append(cuff)
chain = join(parts, "chain"); smooth(chain, 50)

# ---------- anzuelo (estafas) ----------
bpy.ops.curve.primitive_bezier_curve_add(); hk = bpy.context.view_layer.objects.active; s = hk.data.splines[0]
s.bezier_points.add(2); P = s.bezier_points
P[0].co = (0, 0, 2.2); P[0].handle_left = (0, 0, 2.4); P[0].handle_right = (0, 0, 1.8)
P[1].co = (0, 0, .6); P[1].handle_left = (0, 0, 1.0); P[1].handle_right = (0, 0, .1)
P[2].co = (.7, 0, .1); P[2].handle_left = (.35, 0, -.35); P[2].handle_right = (.95, 0, .35)
P[3].co = (.8, 0, .85); P[3].handle_left = (.85, 0, .5); P[3].handle_right = (.78, 0, 1.0)
hk.data.bevel_depth = .06; hk.data.bevel_resolution = 4; hk.data.resolution_u = 24; hk.data.use_fill_caps = True
activate(hk); bpy.ops.object.convert(target="MESH"); hk = bpy.context.view_layer.objects.active; hk.data.materials.clear(); hk.data.materials.append(CHROME)
bpy.ops.mesh.primitive_cone_add(radius1=.13, depth=.32, vertices=16, location=(.82, 0, 1.0)); tip = bpy.context.view_layer.objects.active; tip.data.materials.append(CHROME)
bpy.ops.mesh.primitive_cone_add(radius1=.06, depth=.22, vertices=12, location=(.72, 0, .78), rotation=(0, -2.5, 0)); barb = bpy.context.view_layer.objects.active; barb.data.materials.append(CHROME)
bpy.ops.mesh.primitive_torus_add(major_radius=.16, minor_radius=.045, location=(0, 0, 2.36), rotation=(math.pi / 2, 0, 0)); eye = bpy.context.view_layer.objects.active; eye.data.materials.append(CHROME)
hook = join([hk, tip, barb, eye], "hook"); smooth(hook, 50)

# centrar cada modelo en su base y separarlos
for i, o in enumerate([coin_hi, coin_lo, house, safe, tagj, chain, hook]):
    activate(o); bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS"); o.location = (i * 4, 0, 0)
for o in list(bpy.data.objects):
    if o.name not in ("coin_hi", "coin_lo", "house", "safe", "tag", "chain", "hook"): bpy.data.objects.remove(o)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format="GLB", export_apply=True, export_yup=True, export_texcoords=False, export_cameras=False, export_lights=False)
for o in bpy.data.objects: print(o.name, len(o.data.polygons), [round(v, 2) for v in o.dimensions])
print("GLB", os.path.getsize(OUT))
