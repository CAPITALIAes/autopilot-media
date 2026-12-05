# Librería 3D de CAPITALIA para Blender (Cycles): monedas de alta resolución, materiales con
# texturas procedurales, estudio fotográfico y objetos reales modelados (sin marcas ni logos).
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector, Euler, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, "tex")
FONT_DIR = "/usr/share/fonts/opentype/inter/"

# ------------------------------------------------------------------ nodos
class NT:
    """pequeño ayudante para construir árboles de nodos"""
    def __init__(self, m):
        self.nt = m.node_tree; self.n = self.nt.nodes; self.l = self.nt.links; self.x = -1600
    ATTRS = {"operation", "data_type", "interpolation_type", "feature", "distance", "blend_type", "noise_dimensions", "wave_type",
             "bands_direction", "gradient_type", "interpolation", "extension", "projection", "voronoi_dimensions", "inside",
             "only_local", "invert", "clamp_result", "samples"}
    def node(self, kind, **kw):
        nd = self.n.new(kind)
        for k, v in kw.items():
            if k in self.ATTRS: setattr(nd, k, v)
            else: self.set(nd, k, v)
        return nd
    def set(self, nd, k, v):
        sock = nd.inputs.get(k) if not isinstance(k, int) else nd.inputs[k]
        if sock is None:
            for s in nd.inputs:
                if s.identifier == k: sock = s; break
        if sock is None: raise KeyError(f"{nd.bl_idname}.{k}")
        if hasattr(v, "bl_idname") or hasattr(v, "is_output"): self.link(v, sock)
        else:
            try: sock.default_value = v
            except Exception: sock.default_value = (*v, 1) if len(v) == 3 else v
    def link(self, a, b):
        if hasattr(a, "outputs"): a = a.outputs[0]
        self.l.new(a, b)
    def out(self, nd, name):
        for s in nd.outputs:
            if s.name == name or s.identifier == name: return s
        raise KeyError(name)
    def math(self, op, a, b=0.0, clamp=False):
        nd = self.n.new("ShaderNodeMath"); nd.operation = op; nd.use_clamp = clamp
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)): nd.inputs[i].default_value = v
            else: self.link(v, nd.inputs[i])
        return nd.outputs[0]
    def vmath(self, op, a, b=(0, 0, 0)):
        nd = self.n.new("ShaderNodeVectorMath"); nd.operation = op
        for i, v in enumerate((a, b)):
            if isinstance(v, (tuple, list)): nd.inputs[i].default_value = v
            elif isinstance(v, (int, float)): nd.inputs[i].default_value = (v, v, v)
            else: self.link(v, nd.inputs[i])
        return nd
    def mixc(self, f, a, b, blend="MIX"):
        nd = self.n.new("ShaderNodeMix"); nd.data_type = "RGBA"; nd.blend_type = blend
        for ident, v in (("Factor_Float", f), ("A_Color", a), ("B_Color", b)):
            sock = [s for s in nd.inputs if s.identifier == ident][0]
            if isinstance(v, (int, float)): sock.default_value = v
            elif isinstance(v, (tuple, list)): sock.default_value = (*v[:3], 1)
            else: self.link(v, sock)
        return [s for s in nd.outputs if s.identifier == "Result_Color"][0]
    def ramp(self, f, a, b, lo, hi, interp="SMOOTHSTEP"):
        nd = self.n.new("ShaderNodeMapRange"); nd.interpolation_type = interp; nd.clamp = True
        self.link(f, nd.inputs["Value"]) if not isinstance(f, (int, float)) else None
        nd.inputs["From Min"].default_value = lo; nd.inputs["From Max"].default_value = hi
        nd.inputs["To Min"].default_value = a; nd.inputs["To Max"].default_value = b
        return nd.outputs["Result"]

def new_mat(name):
    m = bpy.data.materials.get(name)
    if m: bpy.data.materials.remove(m)
    m = bpy.data.materials.new(name); m.use_nodes = True
    return m, NT(m), m.node_tree.nodes.get("Principled BSDF")

def load_img(path, noncolor=True):
    im = bpy.data.images.load(path, check_existing=True)
    if noncolor: im.colorspace_settings.name = "Non-Color"
    return im

def scratches(t, scale=14.0, amount=1.0):
    """arañazos finos: bordes de Voronoi deformados por ruido, en coordenadas de objeto"""
    tc = t.node("ShaderNodeTexCoord")
    nz = t.node("ShaderNodeTexNoise", Scale=3.0, Detail=2.0); t.link(t.out(tc, "Object"), nz.inputs["Vector"])
    lines = []
    for s, stretch in ((scale, (1, 9, 1)), (scale * 2.3, (8, 1, 1)), (scale * .7, (1, 1, 1))):
        v = t.vmath("MULTIPLY", t.out(tc, "Object"), stretch)
        a = t.vmath("ADD", v.outputs[0], t.out(nz, "Color"))
        vo = t.node("ShaderNodeTexVoronoi", feature="DISTANCE_TO_EDGE", Scale=s); t.link(a.outputs[0], vo.inputs["Vector"])
        lines.append(t.ramp(t.out(vo, "Distance"), 1, 0, 0, .018))
    m = t.math("MAXIMUM", lines[0], lines[1]); m = t.math("MAXIMUM", m, t.math("MULTIPLY", lines[2], .5))
    # sólo en parches
    patch = t.node("ShaderNodeTexNoise", Scale=1.6, Detail=1.0); t.link(t.out(tc, "Object"), patch.inputs["Vector"])
    pm = t.ramp(t.out(patch, "Fac"), 0, 1, .45, .7)
    return t.math("MULTIPLY", t.math("MULTIPLY", m, pm), amount)

METALS = {  # F0 aproximado (lineal) y tinte de borde
    "silver": ((.80, .79, .76), (.95, .95, .93)),   # cuproníquel
    "gold": ((.86, .62, .26), (1.0, .86, .55)),     # oro nórdico / latón
    "copper": ((.93, .50, .36), (1.0, .72, .6)),    # acero cobreado
    "fine_gold": ((1.0, .71, .29), (1.0, .9, .6)),  # oro de lingote
    "chrome": ((.86, .87, .9), (1, 1, 1)),
    "steel": ((.56, .57, .58), (.8, .8, .82)),
    "brass": ((.82, .56, .22), (1, .86, .6)),
}

def coin_material(name, kind):
    """kind: bi (corona plateada + núcleo dorado), gold, cu"""
    m, t, b = new_mat(name)
    hm = load_img(os.path.join(TEX, {"bi": "bi", "gold": "gold", "cu": "cu"}[kind] + "_h.png"))
    tc = t.node("ShaderNodeTexCoord"); uv = t.out(tc, "UV")
    img = t.node("ShaderNodeTexImage", interpolation="Cubic", extension="EXTEND"); img.image = hm; t.link(uv, img.inputs["Vector"])
    H = t.out(img, "Color")
    Hs = t.math("ADD", H, 0)  # float
    d = t.vmath("SUBTRACT", uv, (.5, .5, 0)); r = t.math("MULTIPLY", t.vmath("LENGTH", d.outputs[0]).outputs["Value"], 2)
    oi = t.node("ShaderNodeObjectInfo"); rnd = t.out(oi, "Random")
    if kind == "bi":
        core = t.ramp(r, 1, 0, .612, .628)
        base = t.mixc(core, METALS["silver"][0], METALS["gold"][0]); edge = t.mixc(core, METALS["silver"][1], METALS["gold"][1])
    else:
        k = "gold" if kind == "gold" else "copper"; base = METALS[k][0]; edge = METALS[k][1]
    # pátina en huecos (oclusión) + variación por moneda
    ao = t.node("ShaderNodeAmbientOcclusion", Distance=.05, samples=8, only_local=True)
    patina = t.ramp(t.out(ao, "AO"), .55, 1, .2, 1)
    tint = t.mixc(t.math("MULTIPLY", rnd, .5), (1, 1, 1), (.88, .84, .78), "MULTIPLY")
    col = t.mixc(1.0, base, tint, "MULTIPLY")
    col = t.mixc(t.math("SUBTRACT", 1, patina), col, (.18, .14, .1), "MIX")
    t.link(col, b.inputs["Base Color"])
    if isinstance(edge, tuple): b.inputs["Specular Tint"].default_value = (*edge, 1)
    else: t.link(edge, b.inputs["Specular Tint"])
    b.inputs["Metallic"].default_value = 1
    sc = scratches(t, 9.0)
    relief = t.ramp(Hs, 0, 1, .22, .6)
    mic = t.node("ShaderNodeTexNoise", Scale=420.0, Detail=3.0); t.link(t.out(tc, "Object"), mic.inputs["Vector"])
    rough = t.math("ADD", t.ramp(relief, .07, .3, 0, 1), t.math("MULTIPLY", t.out(mic, "Fac"), .05))
    rough = t.math("ADD", rough, t.math("MULTIPLY", sc, .25))
    rough = t.math("ADD", rough, t.math("MULTIPLY", rnd, .06))
    t.link(rough, b.inputs["Roughness"])
    bp = t.node("ShaderNodeBump", Strength=.55, Distance=.012); t.link(Hs, bp.inputs["Height"])
    bp2 = t.node("ShaderNodeBump", Strength=.12, Distance=.002, invert=True); t.link(sc, bp2.inputs["Height"]); t.link(bp.outputs[0], bp2.inputs["Normal"])
    bp3 = t.node("ShaderNodeBump", Strength=.04, Distance=.001); t.link(t.out(mic, "Fac"), bp3.inputs["Height"]); t.link(bp2.outputs[0], bp3.inputs["Normal"])
    t.link(bp3.outputs[0], b.inputs["Normal"])
    return m

def metal(name, kind, rough=.18, aniso=0.0, scratch=.8, brushed=False):
    m, t, b = new_mat(name)
    base, edge = METALS[kind]
    tc = t.node("ShaderNodeTexCoord"); oi = t.node("ShaderNodeObjectInfo")
    b.inputs["Metallic"].default_value = 1; b.inputs["Specular Tint"].default_value = (*edge, 1)
    ao = t.node("ShaderNodeAmbientOcclusion", Distance=.08, samples=8, only_local=True)
    patina = t.ramp(t.out(ao, "AO"), .6, 1, .2, 1)
    col = t.mixc(t.math("SUBTRACT", 1, patina), base, tuple(c * .3 for c in base))
    t.link(col, b.inputs["Base Color"])
    sc = scratches(t, 6.0, scratch)
    nz = t.node("ShaderNodeTexNoise", Scale=60.0, Detail=4.0)
    if brushed:
        v = t.vmath("MULTIPLY", t.out(tc, "Object"), (1, 1, 1)); v.inputs[1].default_value = (1.0, 260.0, 1.0)
        t.link(v.outputs[0], nz.inputs["Vector"])
    else: t.link(t.out(tc, "Object"), nz.inputs["Vector"])
    r = t.math("ADD", rough, t.math("MULTIPLY", t.out(nz, "Fac"), .08))
    r = t.math("ADD", r, t.math("MULTIPLY", sc, .22))
    t.link(r, b.inputs["Roughness"])
    if aniso and "Anisotropic" in b.inputs: b.inputs["Anisotropic"].default_value = aniso
    bp = t.node("ShaderNodeBump", Strength=.1, Distance=.003, invert=True); t.link(sc, bp.inputs["Height"])
    bp2 = t.node("ShaderNodeBump", Strength=.06 if brushed else .02, Distance=.002); t.link(t.out(nz, "Fac"), bp2.inputs["Height"]); t.link(bp.outputs[0], bp2.inputs["Normal"])
    t.link(bp2.outputs[0], b.inputs["Normal"])
    return m

def plastic(name, rgb, rough=.3, coat=0.0, sss=0.0, noise=.04, metallic=0.0):
    m, t, b = new_mat(name)
    tc = t.node("ShaderNodeTexCoord")
    nz = t.node("ShaderNodeTexNoise", Scale=140.0, Detail=6.0); t.link(t.out(tc, "Object"), nz.inputs["Vector"])
    big = t.node("ShaderNodeTexNoise", Scale=4.0, Detail=2.0); t.link(t.out(tc, "Object"), big.inputs["Vector"])
    col = t.mixc(t.math("MULTIPLY", t.out(big, "Fac"), .25), rgb, tuple(c * .8 for c in rgb))
    t.link(col, b.inputs["Base Color"])
    t.link(t.math("ADD", rough, t.math("MULTIPLY", t.out(nz, "Fac"), noise * 2)), b.inputs["Roughness"])
    b.inputs["Metallic"].default_value = metallic
    if coat: b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .06
    if sss:
        b.inputs["Subsurface Weight"].default_value = sss; b.inputs["Subsurface Radius"].default_value = (.4, .2, .15)
        if "Subsurface Scale" in b.inputs: b.inputs["Subsurface Scale"].default_value = .05
    bp = t.node("ShaderNodeBump", Strength=.03, Distance=.002); t.link(t.out(nz, "Fac"), bp.inputs["Height"]); t.link(bp.outputs[0], b.inputs["Normal"])
    return m

def glass(name, tint=(.95, .97, 1.0), rough=0.0):
    m, t, b = new_mat(name)
    b.inputs["Base Color"].default_value = (*tint, 1); b.inputs["Transmission Weight"].default_value = 1
    b.inputs["Roughness"].default_value = rough; b.inputs["IOR"].default_value = 1.5
    return m

def image_mat(name, path, rough=.6, coat=0.0, bump=.0):
    m, t, b = new_mat(name)
    img = t.node("ShaderNodeTexImage"); img.image = load_img(path, False)
    tc = t.node("ShaderNodeTexCoord"); t.link(t.out(tc, "UV"), img.inputs["Vector"])
    t.link(t.out(img, "Color"), b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough
    if coat: b.inputs["Coat Weight"].default_value = coat
    nz = t.node("ShaderNodeTexNoise", Scale=900.0, Detail=4.0); t.link(t.out(tc, "Object"), nz.inputs["Vector"])
    bp = t.node("ShaderNodeBump", Strength=.08 + bump, Distance=.001); t.link(t.out(nz, "Fac"), bp.inputs["Height"]); t.link(bp.outputs[0], b.inputs["Normal"])
    return m

def emission(name, rgb, strength):
    m, t, b = new_mat(name); n = m.node_tree.nodes; n.clear()
    e = n.new("ShaderNodeEmission"); e.inputs[0].default_value = (*rgb, 1); e.inputs[1].default_value = strength
    o = n.new("ShaderNodeOutputMaterial"); m.node_tree.links.new(e.outputs[0], o.inputs[0]); return m

# ------------------------------------------------------------------ geometría
def link_obj(name, me):
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def activate(o):
    for x in bpy.context.view_layer.objects:
        if x: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o

def apply_mods(o):
    activate(o)
    for md in list(o.modifiers):
        try: bpy.ops.object.modifier_apply(modifier=md.name)
        except Exception as e: print("mod fail", md.name, e); o.modifiers.remove(md)

def smooth(o, angle=40):
    activate(o)
    try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    except Exception:
        try: bpy.ops.object.shade_auto_smooth(angle=math.radians(angle))
        except Exception: bpy.ops.object.shade_smooth()

def setmat(o, m):
    o.data.materials.clear(); o.data.materials.append(m); return o

_HMAPS = {}
def heightmap(kind):
    if kind in _HMAPS: return _HMAPS[kind]
    im = load_img(os.path.join(TEX, kind + "_h.png")); w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[:, :, 0]
    _HMAPS[kind] = a; return a

def sample(a, u, v):
    h, w = a.shape; x = np.clip(u * (w - 1), 0, w - 1.001); y = np.clip(v * (h - 1), 0, h - 1.001)
    x0 = x.astype(int); y0 = y.astype(int); fx = x - x0; fy = y - y0
    return (a[y0, x0] * (1 - fx) * (1 - fy) + a[y0, x0 + 1] * fx * (1 - fy) + a[y0 + 1, x0] * (1 - fx) * fy + a[y0 + 1, x0 + 1] * fx * fy)

def coin_mesh(name, kind, segs=1024, rings=200, thick=.17, relief=.026, reeds=0, groove=False):
    """moneda de radio 1: caras con relieve real (desplazamiento del mapa de altura), canto
    redondeado, estrías opcionales; UV planares (la cara inferior, reflejada para leerse bien)"""
    H = heightmap(kind); ht = thick / 2
    th = np.linspace(0, math.tau, segs, endpoint=False); ct, st = np.cos(th), np.sin(th)
    field = ht - .028
    # anillos de la cara (r de 0 a .93), más densos hacia fuera
    rs = .93 * (np.linspace(0, 1, rings + 1)[1:] ** .85)
    edge_prof = [(.945, ht - .004), (.962, ht), (.982, ht - .002), (.996, ht - .014), (1.0, ht - .03)]
    side = [(1.0, z) for z in np.linspace(ht - .045, -(ht - .045), 7)] if not groove else \
        [(1.0, ht - .045), (1.0, .02), (.985, .012), (.985, -.012), (1.0, -.02), (1.0, -(ht - .045))]
    rows = []  # (radios[segs], z[segs], zona)
    def reed(r):
        if not reeds: return r
        return r - .0075 * np.clip(np.cos(th * reeds) * 1.6, -1, 1) * .5 - .0075 * .5
    for sgn, zone in ((1, "top"), (-1, "bot")):
        R_ = []
        for r in rs:
            u = .5 + .5 * r * ct * sgn; v = .5 + .5 * r * st
            z = field + sample(H, u, v) * relief
            R_.append((np.full(segs, r), sgn * z, zone))
        for r, z in edge_prof: R_.append((np.full(segs, r), np.full(segs, sgn * z), zone))
        if sgn == 1: rows += R_
        else: bot = R_[::-1]
    for r, z in side: rows.append((reed(np.full(segs, r)), np.full(segs, z), "side"))
    rows += bot
    nv = 2 + len(rows) * segs
    V = np.zeros((nv, 3), np.float32); V[0] = (0, 0, field + sample(H, np.array([.5]), np.array([.5]))[0] * relief)
    V[1] = (0, 0, -V[0][2])
    for i, (r, z, _) in enumerate(rows):
        b = 2 + i * segs; V[b:b + segs, 0] = r * ct; V[b:b + segs, 1] = r * st; V[b:b + segs, 2] = z
    faces, zones = [], []
    for k in range(segs):
        faces.append((0, 2 + k, 2 + (k + 1) % segs)); zones.append("top")
    for i in range(len(rows) - 1):
        a = 2 + i * segs; c = a + segs
        zn = rows[i][2] if rows[i][2] == rows[i + 1][2] else "side"
        for k in range(segs):
            k2 = (k + 1) % segs; faces.append((a + k, c + k, c + k2, a + k2)); zones.append(zn)
    last = 2 + (len(rows) - 1) * segs
    for k in range(segs):
        faces.append((1, last + (k + 1) % segs, last + k)); zones.append("bot")
    me = bpy.data.meshes.new(name)
    me.vertices.add(nv); me.vertices.foreach_set("co", V.ravel())
    sizes = np.array([len(f) for f in faces]); flat = np.concatenate([np.array(f) for f in faces])
    me.loops.add(len(flat)); me.loops.foreach_set("vertex_index", flat)
    me.polygons.add(len(faces)); starts = np.concatenate([[0], np.cumsum(sizes)[:-1]])
    me.polygons.foreach_set("loop_start", starts); me.update(calc_edges=True)
    uvl = me.uv_layers.new(name="UVMap")
    zon = np.repeat(np.array([0 if z == "top" else 1 if z == "bot" else 2 for z in zones]), sizes)
    X = V[flat, 0]; Y = V[flat, 1]; rr = np.hypot(X, Y) + 1e-9
    sx = np.where(zon == 1, -1.0, 1.0)
    scale = np.where(zon == 2, 1.0 / rr, 1.0)  # canto: proyectar al borde exacto
    U = .5 + .5 * X * scale * sx; Vv = .5 + .5 * Y * scale
    uv = np.empty(len(flat) * 2, np.float32); uv[0::2] = U; uv[1::2] = Vv
    uvl.data.foreach_set("uv", uv)
    me.validate(); me.update()
    for p in me.polygons: p.use_smooth = True
    return me

def rbox(name, size, loc=(0, 0, 0), m=None, bevel=.05, seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        bv = o.modifiers.new("b", "BEVEL"); bv.width = min(bevel, min(size) * .45); bv.segments = seg; bv.harden_normals = False
    if m: o.data.materials.append(m)
    smooth(o, 35); return o

def cyl(name, r, d, loc, m=None, rot=(0, 0, 0), v=64, bevel=.01, seg=3):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, vertices=v, location=loc, rotation=rot); o = bpy.context.object; o.name = name
    if bevel:
        bv = o.modifiers.new("b", "BEVEL"); bv.width = bevel; bv.segments = seg
    if m: o.data.materials.append(m)
    smooth(o, 40); return o

def revolve(name, prof, segs=128, m=None, close_axis=True):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); rows = []
    for k in range(segs):
        a = k / segs * math.tau; rows.append([bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for r, z in prof])
    for k in range(segs):
        A, B = rows[k], rows[(k + 1) % segs]
        for j in range(len(prof) - 1):
            try: bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
            except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); o = link_obj(name, me)
    if m: o.data.materials.append(m)
    smooth(o, 50); return o

def text_obj(s, size, depth, m=None, font="InterDisplay-Bold.otf", bevel=.0, align="CENTER", spacing=1.0):
    cu = bpy.data.curves.new("t", "FONT"); cu.body = s; cu.size = size; cu.extrude = depth; cu.bevel_depth = bevel; cu.bevel_resolution = 2
    cu.align_x = align; cu.align_y = "CENTER"; cu.space_character = spacing; cu.resolution_u = 6
    try: cu.font = bpy.data.fonts.load(FONT_DIR + font, check_existing=True)
    except Exception: pass
    o = link_obj("t_" + s, cu); activate(o); bpy.ops.object.convert(target="MESH"); o = bpy.context.view_layer.objects.active
    if m: setmat(o, m)
    return o

def boolean(o, cutter, op="DIFFERENCE", keep=False):
    md = o.modifiers.new("bool", "BOOLEAN"); md.object = cutter; md.operation = op
    try: md.solver = "EXACT"
    except Exception: pass
    apply_mods(o)
    if not keep: bpy.data.objects.remove(cutter); bpy.context.view_layer.update()
    return o

def xform(o, loc=None, rot=None, scale=None, apply=True):
    if loc is not None: o.location = loc
    if rot is not None: o.rotation_euler = rot
    if scale is not None: o.scale = scale
    if apply: activate(o); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o

def join(objs, name):
    objs = [o for o in objs if o]
    activate(objs[0])
    for o in objs: o.select_set(True)
    bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; return o

def ground(o):
    bpy.context.view_layer.update()
    z = min((o.matrix_world @ Vector(c)).z for c in o.bound_box); o.location.z -= z; return o

# ------------------------------------------------------------------ estudio
def studio(sc, size=1.0, target=(0, 0, 0), warm=1.0):
    """estudio fotográfico: cajas de luz con caída suave (lo que reflejan los metales) + luces de área"""
    w = sc.world or bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; n = w.node_tree.nodes; n.clear()
    tc = n.new("ShaderNodeTexCoord"); sep = n.new("ShaderNodeSeparateXYZ"); w.node_tree.links.new(tc.outputs["Generated"], sep.inputs[0])
    mr = n.new("ShaderNodeMapRange"); mr.inputs["From Min"].default_value = -.3; mr.inputs["From Max"].default_value = .9
    w.node_tree.links.new(sep.outputs["Z"], mr.inputs["Value"])
    cr = n.new("ShaderNodeValToRGB"); cr.color_ramp.elements[0].color = (.006, .007, .018, 1); cr.color_ramp.elements[1].color = (.30, .32, .40, 1)
    w.node_tree.links.new(mr.outputs[0], cr.inputs[0])
    bg = n.new("ShaderNodeBackground"); bg.inputs[1].default_value = .55; w.node_tree.links.new(cr.outputs[0], bg.inputs[0])
    o = n.new("ShaderNodeOutputWorld"); w.node_tree.links.new(bg.outputs[0], o.inputs[0])
    T = Vector(target)
    def area(name, loc, energy, col, s, shape="RECTANGLE", sy=None):
        bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.object; L.name = name
        L.data.energy = energy; L.data.color = col; L.data.shape = shape; L.data.size = s; L.data.size_y = sy or s
        L.rotation_euler = (T - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        L.visible_glossy = False  # los reflejos los dan las cajas de luz
        return L
    k = size * size
    area("key", (4 * size, -6 * size, 7 * size), 2200 * k, (1, .97, .93), 4 * size, "RECTANGLE", 6 * size)
    area("fill", (-7 * size, -4 * size, 3 * size), 600 * k, (.82, .88, 1), 6 * size)
    area("rim", (2 * size, 7 * size, 5 * size), 1500 * k, (1, .9, .82), 3 * size, "RECTANGLE", 8 * size)
    area("kick", (-6 * size, 5 * size, 2 * size), 700 * k, (.6, .7, 1), 2 * size, "RECTANGLE", 6 * size)
    def softbox(loc, sx, sy, strength, col):
        bpy.ops.mesh.primitive_plane_add(size=1, location=loc); p = bpy.context.object; p.scale = (sx, sy, 1)
        p.rotation_euler = (T - Vector(loc)).to_track_quat("Z", "Y").to_euler()
        m = bpy.data.materials.new("softbox"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        tc = nt.nodes.new("ShaderNodeTexCoord"); gr = nt.nodes.new("ShaderNodeTexGradient"); gr.gradient_type = "QUADRATIC_SPHERE"
        mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Location"].default_value = (.5, .5, 0)
        mp.inputs["Scale"].default_value = (.95, .95, 1)
        nt.links.new(tc.outputs["Generated"], mp.inputs["Vector"])
        sub = nt.nodes.new("ShaderNodeVectorMath"); sub.operation = "SUBTRACT"; sub.inputs[1].default_value = (.5, .5, 0)
        nt.links.new(tc.outputs["Generated"], sub.inputs[0])
        mul = nt.nodes.new("ShaderNodeVectorMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = (1.7, 1.7, 0)
        nt.links.new(sub.outputs[0], mul.inputs[0]); nt.links.new(mul.outputs[0], gr.inputs[0])
        pw = nt.nodes.new("ShaderNodeMath"); pw.operation = "POWER"; pw.inputs[1].default_value = .6
        nt.links.new(gr.outputs["Fac"], pw.inputs[0])
        e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*col, 1)
        ms = nt.nodes.new("ShaderNodeMath"); ms.operation = "MULTIPLY"; ms.inputs[1].default_value = strength
        nt.links.new(pw.outputs[0], ms.inputs[0]); nt.links.new(ms.outputs[0], e.inputs[1])
        oo = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(e.outputs[0], oo.inputs[0]); p.data.materials.append(m)
        p.visible_camera = False; p.visible_shadow = False; p.visible_diffuse = False
        return p
    softbox((3 * size, -10 * size, 9 * size), 9 * size, 6 * size, 9.0, (1, .98, .95))       # caja principal
    softbox((-13 * size, -3 * size, 4 * size), 2.2 * size, 16 * size, 7.0, (.78, .85, 1))    # tira fría izquierda
    softbox((13 * size, 0, 4 * size), 2.2 * size, 16 * size, 6.0 * warm, (1, .78, .62))     # tira cálida derecha
    softbox((0, 12 * size, 8 * size), 14 * size, 3 * size, 5.0, (1, 1, 1))                 # contra superior
    softbox((0, 0, 16 * size), 10 * size, 10 * size, 2.5, (1, 1, 1))                       # cenital
    softbox((0, -14 * size, -2 * size), 16 * size, 2 * size, 3.0, (.9, .92, 1))             # rebote bajo
    softbox((-2 * size, -22 * size, 3 * size), 14 * size, 8 * size, 3.2, (1, 1, 1))         # gran caja detrás de cámara

def setup(samples=64):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception: pass
    sc.cycles.max_bounces = 8; sc.cycles.glossy_bounces = 6; sc.cycles.transmission_bounces = 10; sc.cycles.diffuse_bounces = 3
    sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
    sc.cycles.sample_clamp_indirect = 8
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "AgX"
    try: sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception: pass
    sc.render.image_settings.file_format = "WEBP"; sc.render.image_settings.color_mode = "RGBA"; sc.render.image_settings.quality = 84
    return sc
