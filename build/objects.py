# Objetos reales modelados en Blender para CAPITALIA (sin marcas ni logos).
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector, Euler, Quaternion
import lib3d as L

R90 = math.pi / 2
_M = {}
def M(name):
    if name in _M: return _M[name]
    f = {
        "ceramic": lambda: L.plastic("ceramic", (.88, .16, .1), .16, coat=1, sss=.03),
        "ink": lambda: L.plastic("ink", (.018, .02, .045), .32, coat=.4),
        "ink_soft": lambda: L.plastic("ink_soft", (.05, .055, .09), .5),
        "keycap": lambda: L.plastic("keycap", (.82, .83, .87), .38, noise=.03),
        "keycap_dark": lambda: L.plastic("keycap_dark", (.12, .13, .2), .4),
        "keycap_coral": lambda: L.plastic("keycap_coral", (.9, .2, .1), .35, coat=.5),
        "black_gloss": lambda: L.plastic("black_gloss", (.005, .005, .008), .05, coat=1),
        "fine_gold": lambda: L.metal("fine_gold", "fine_gold", .12, aniso=.4, scratch=.6, brushed=True),
        "gold": lambda: L.metal("gold", "gold", .2, scratch=.5),
        "chrome": lambda: L.metal("chrome", "chrome", .06, scratch=.5),
        "steel": lambda: L.metal("steel", "steel", .22, aniso=.5, scratch=.8, brushed=True),
        "brass": lambda: L.metal("brass", "brass", .18, aniso=.3, scratch=.9, brushed=True),
        "glass": lambda: L.glass("glass_clear"),
        "sand": lambda: L.plastic("sand", (.78, .58, .36), .85, noise=.2),
        "paper": lambda: L.plastic("paper_edge", (.84, .82, .75), .75, noise=.1),
        "kraft": lambda: L.plastic("kraft", (.86, .82, .72), .6),
        "wood": lambda: L.plastic("wood", (.11, .05, .03), .3, coat=.7),
        "lcd": lambda: L.plastic("lcd", (.36, .41, .33), .45),
        "card": lambda: L.plastic("card", (.02, .04, .3), .25, coat=1, metallic=.25),
        "plaster": lambda: L.plastic("plaster", (.86, .84, .8), .7, noise=.12),
        "terracotta": lambda: L.plastic("terracotta", (.62, .17, .09), .55, noise=.1),
        "window": lambda: L.plastic("window", (.02, .04, .12), .04, coat=1),
        "frame": lambda: L.plastic("frame", (.92, .92, .94), .35),
        "leather": lambda: L.plastic("leather", (.55, .12, .07), .55, noise=.2),
        "note50": lambda: L.image_mat("note50", os.path.join(L.TEX, "note50.png"), .55),
        "note20": lambda: L.image_mat("note20", os.path.join(L.TEX, "note20.png"), .55),
    }[name]
    _M[name] = f(); return _M[name]

_COIN = {}
def coin_data(kind, segs=1024, rings=200):
    key = (kind, segs, rings)
    if key in _COIN: return _COIN[key]
    kw = {"bi": dict(reeds=150, thick=.17), "gold": dict(thick=.16), "cu": dict(thick=.15, groove=True)}[kind]
    me = L.coin_mesh("coin_" + kind, kind, segs=segs, rings=rings, **kw)
    mname = "coin_" + kind
    m = bpy.data.materials.get(mname) or L.coin_material(mname, kind)
    me.materials.append(m); _COIN[key] = me; return me

def coin(kind, loc=(0, 0, 0), rot=(0, 0, 0), s=1.0, segs=1024, rings=200):
    o = L.link_obj("coin", coin_data(kind, segs, rings)); o.location = loc; o.rotation_euler = rot; o.scale = (s, s, s); return o

COIN_T = {"bi": .17, "gold": .16, "cu": .15}

# ------------------------------------------------------------------ hucha
def piggy(with_coin=True):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=96, ring_count=48, location=(0, 0, 1.05)); body = bpy.context.object
    body.scale = (1.25, .95, .9); L.xform(body); body.name = "pig_body"
    for x in (-.55, .55):
        for y in (-.42, .42):
            lg = L.cyl("leg", .25, .7, (x, y, .38), None, v=48, bevel=.08, seg=4); L.boolean(body, lg, "UNION")
    sn = L.cyl("snout", .36, .55, (1.2, 0, 1.02), None, rot=(0, R90, 0), v=64, bevel=.0); L.boolean(body, sn, "UNION")
    rm = body.modifiers.new("rm", "REMESH"); rm.mode = "VOXEL"; rm.voxel_size = .016
    sm = body.modifiers.new("sm", "CORRECTIVE_SMOOTH"); sm.iterations = 30; sm.factor = .8; sm.smooth_type = "LENGTH_WEIGHTED"
    try: sm.use_only_smooth = True
    except Exception: pass
    L.apply_mods(body)
    sm = body.modifiers.new("sm2", "SMOOTH"); sm.iterations = 6; sm.factor = .5; L.apply_mods(body)
    slot = L.rbox("slot", (.09, .6, .6), (0, 0, 1.95), None, .03)
    L.boolean(body, slot)
    L.smooth(body, 60); L.setmat(body, M("ceramic"))
    parts = [body]
    for y in (-.11, .11):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.065, segments=32, ring_count=16, location=(1.47, y, 1.02)); n = bpy.context.object
        n.scale = (.5, .9, 1.3); L.setmat(n, M("black_gloss")); L.smooth(n); parts.append(n)
    for y in (-.32, .32):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.075, segments=32, ring_count=16, location=(1.0, y, 1.42)); e = bpy.context.object
        L.setmat(e, M("black_gloss")); L.smooth(e); parts.append(e)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.3, segments=48, ring_count=24, location=(.5, y * 1.3, 1.86)); ear = bpy.context.object
        ear.scale = (.4, .7, 1.0); ear.rotation_euler = (math.copysign(.45, y), -.4, 0)
        bv = ear.modifiers.new("d", "SIMPLE_DEFORM"); bv.deform_method = "BEND"; bv.angle = .7
        L.apply_mods(ear); L.setmat(ear, M("ceramic")); L.smooth(ear); parts.append(ear)
    # cola en espiral
    bpy.ops.curve.primitive_bezier_curve_add(); tl = bpy.context.object; sp = tl.data.splines[0]
    pts = [(-1.15, 0, 1.15), (-1.4, .05, 1.26), (-1.46, -.12, 1.42), (-1.32, -.02, 1.48)]
    sp.bezier_points.add(len(pts) - 2)
    for bp_, p in zip(sp.bezier_points, pts): bp_.co = p; bp_.handle_left_type = bp_.handle_right_type = "AUTO"
    tl.data.bevel_depth = .04; tl.data.bevel_resolution = 4; tl.data.use_fill_caps = True; tl.data.resolution_u = 24
    L.activate(tl); bpy.ops.object.convert(target="MESH"); tl = bpy.context.view_layer.objects.active; L.setmat(tl, M("ceramic")); L.smooth(tl); parts.append(tl)
    if with_coin:
        parts.append(coin("bi", (0, 0, 2.08), (0, R90, 0), .34))
    return parts

# ------------------------------------------------------------------ lingotes
def gold_bar():
    bm = bmesh.new(); w, d, h, ins = .55, .27, .26, .075
    vs = [bm.verts.new(p) for p in [(-w, -d, 0), (w, -d, 0), (w, d, 0), (-w, d, 0), (-w + ins, -d + ins, h), (w - ins, -d + ins, h), (w - ins, d - ins, h), (-w + ins, d - ins, h)]]
    for f in [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]: bm.faces.new([vs[i] for i in f])
    me = bpy.data.meshes.new("bar"); bm.to_mesh(me); bm.free(); o = L.link_obj("bar", me)
    bv = o.modifiers.new("b", "BEVEL"); bv.width = .025; bv.segments = 5; L.apply_mods(o)
    for s, y, sz in (("999,9", .06, .1), ("1000 g", -.07, .075)):
        t = L.text_obj(s, sz, .03, None, "InterDisplay-SemiBold.otf"); L.xform(t, loc=(0, y, h - .012))
        L.boolean(o, t)
    sm = o.modifiers.new("ss", "SUBSURF"); sm.levels = 0; L.apply_mods(o)
    L.smooth(o, 30); L.setmat(o, M("fine_gold")); return o

def gold_bars():
    src = gold_bar(); me = src.data; out = [src]
    lay = [(-.3, -.0, 0, 0), (.3, -.0, 0, 0)]
    pos = [((0, -.58, 0), 0), ((0, 0, 0), 0), ((0, .58, 0), 0), ((0, -.29, .27), 0), ((0, .29, .27), 0), ((.05, 0, .54), .12)]
    src.location = pos[0][0]
    for p, rz in pos[1:]:
        o = L.link_obj("bar", me); o.location = p; o.rotation_euler = (0, 0, rz); out.append(o)
    return out

# ------------------------------------------------------------------ billetes
def note(kind="note50", loc=(0, 0, 0), rot=(0, 0, 0), bend=0.0, size=(1.56, .76)):
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; o.scale = (size[0], size[1], 1); L.xform(o)
    ss = o.modifiers.new("s", "SUBSURF"); ss.subdivision_type = "SIMPLE"; ss.levels = 5
    if bend:
        sd = o.modifiers.new("d", "SIMPLE_DEFORM"); sd.deform_method = "BEND"; sd.angle = bend; sd.deform_axis = "Y"
    so = o.modifiers.new("t", "SOLIDIFY"); so.thickness = .004
    L.apply_mods(o); L.setmat(o, M(kind)); o.location = loc; o.rotation_euler = rot; L.smooth(o, 60); return o

def notes_stack():
    out = []
    # bloque de billetes: canto de papel con capas
    m, t, b = L.new_mat("paper_layers")
    tc = t.node("ShaderNodeTexCoord"); wv = t.node("ShaderNodeTexWave", wave_type="BANDS", bands_direction="Z", Scale=60.0, Distortion=1.5, Detail=4.0)
    t.link(t.out(tc, "Object"), wv.inputs["Vector"])
    col = t.mixc(t.ramp(t.out(wv, "Fac"), 0, 1, .3, .7), (.62, .6, .55), (.9, .88, .82)); t.link(col, b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = .8
    bp = t.node("ShaderNodeBump", Strength=.3, Distance=.002); t.link(t.out(wv, "Fac"), bp.inputs["Height"]); t.link(bp.outputs[0], b.inputs["Normal"])
    blk = L.rbox("block", (1.555, .755, .2), (0, 0, .1), m, .006, 2); out.append(blk)
    out.append(note("note50", (0, 0, .2), bend=0))
    band = L.rbox("band", (.26, .775, .214), (0, 0, .107), M("kraft"), .004, 2); out.append(band)
    out.append(note("note50", (.08, .05, .215), (0, 0, .09), bend=.12))
    out.append(note("note20", (-.12, -.06, .235), (.02, 0, -.14), bend=-.2))
    out.append(note("note50", (.18, -.02, .27), (0, -.06, .26), bend=.35))
    return out

# ------------------------------------------------------------------ tarjeta
def card():
    out = []
    bpy.ops.mesh.primitive_cube_add(size=1); c = bpy.context.object; c.scale = (1.712, 1.08, .018); L.xform(c)
    bm = bmesh.new(); bm.from_mesh(c.data)
    vert = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > .01]
    bmesh.ops.bevel(bm, geom=vert, offset=.075, segments=12, affect="EDGES", profile=.5)
    bm.to_mesh(c.data); bm.free()
    bv = c.modifiers.new("b", "BEVEL"); bv.width = .004; bv.segments = 3; bv.limit_method = "ANGLE"; L.apply_mods(c)
    L.setmat(c, M("card")); L.smooth(c, 30); out.append(c)
    z = .009
    # chip
    out.append(L.rbox("chip", (.24, .18, .006), (-.5, .12, z), M("gold"), .02, 3))
    for i in range(3):
        for j in range(2):
            out.append(L.rbox("pad", (.1, .045, .004), (-.565 + j * .13, .175 - i * .055, z + .004), M("gold"), .008, 2))
    # números en relieve
    for s, sz, x, y, mat in (("1234  5678  9012  3456", .105, -.72, -.17, "chrome"), ("12/30", .07, .1, -.32, "chrome"), ("TITULAR CAPITALIA", .06, -.72, -.4, "chrome")):
        tt = L.text_obj(s, sz, .006, M(mat), "Inter-SemiBold.otf", bevel=.0015, align="LEFT"); L.xform(tt, loc=(x, y, z)); out.append(tt)
    tt = L.text_obj("CAPITALIA", .11, .0008, M("frame"), "InterDisplay-Bold.otf", align="LEFT"); L.xform(tt, loc=(-.72, .4, z)); out.append(tt)
    return out

# ------------------------------------------------------------------ calculadora
def calculator():
    out = []
    out.append(L.rbox("calc", (1.3, 2.0, .16), (0, 0, .08), M("ink"), .09, 6))
    out.append(L.rbox("plate", (1.18, 1.88, .02), (0, 0, .165), M("ink_soft"), .05, 4))
    out.append(L.rbox("lcdframe", (1.06, .46, .02), (0, .62, .18), M("ink"), .04, 3))
    out.append(L.rbox("lcd", (.98, .36, .02), (0, .62, .185), M("lcd"), .015, 2))
    out.append(L.rbox("solar", (.5, .12, .01), (.22, .9, .18), M("window"), .01, 2))
    t = L.text_obj("1.250,00", .2, .002, M("ink"), "InterDisplay-SemiBold.otf", align="RIGHT"); L.xform(t, loc=(.44, .6, .196)); out.append(t)
    rows = [["C", "±", "%", "÷"], ["7", "8", "9", "×"], ["4", "5", "6", "−"], ["1", "2", "3", "+"], ["0", "00", ",", "="]]
    for i, row in enumerate(rows):
        for j, k in enumerate(row):
            x = -.42 + j * .28; y = .23 - i * .22
            mat = "keycap_coral" if k == "=" else "keycap_dark" if k in "C±%÷×−+" else "keycap"
            out.append(L.rbox("key", (.23, .17, .07), (x, y, .2), M(mat), .035, 5))
            tc = "ink" if mat == "keycap" else "frame"
            tt = L.text_obj(k, .085, .001, M(tc), "Inter-SemiBold.otf"); L.xform(tt, loc=(x, y, .2355)); out.append(tt)
    return out

# ------------------------------------------------------------------ reloj de arena
def hourglass():
    out = []
    Z = np.array([0.0, .06, .18, .36, .56, .74, .88, .97, 1.0]); Rr = np.array([.4, .47, .53, .55, .49, .31, .12, .055, .05])
    def f(z):
        zz = z if z <= 1 else 2 - z
        return float(np.interp(zz, Z, Rr))
    zs = np.linspace(.04, 1.96, 121)
    prof = [(f(z), z) for z in zs]
    g = L.revolve("glass", [(.0, .04)] + prof + [(0, 1.96)], 128, M("glass"))
    so = g.modifiers.new("s", "SOLIDIFY"); so.thickness = .02; so.offset = -1; L.apply_mods(g); g.visible_shadow = False; out.append(g)
    for z in (0, 2.0):
        out.append(L.cyl("cap", .68, .1, (0, 0, z + (-.05 if z == 0 else .05)), M("wood"), v=96, bevel=.03, seg=4))
        out.append(L.cyl("ring", .5, .03, (0, 0, z + (.015 if z == 0 else -.015)), M("brass"), v=96, bevel=.01))
    for k in range(3):
        a = k / 3 * math.tau + .3
        pp = [(.0, 0), (.05, 0), (.05, .08), (.035, .14), (.06, .22)] + [(.04 + .008 * math.sin(i * .9), .3 + i * .1) for i in range(14)] + [(.06, 1.78), (.035, 1.86), (.05, 1.92), (.05, 2.0), (0, 2.0)]
        p = L.revolve("post", pp, 32, M("wood")); p.location = (math.cos(a) * .6, math.sin(a) * .6, 0); out.append(p)
    # arena: montón abajo, embudo arriba, hilo cayendo
    bot = []
    for z in np.linspace(.05, .62, 40):
        cone = (.62 - z) * 1.25; bot.append((max(0, min(f(z) - .03, cone)), z))
    out.append(L.revolve("sand_b", [(0, .05)] + bot + [(0, .62)], 96, M("sand")))
    top = []
    for z in np.linspace(1.03, 1.36, 30):
        top.append((max(0, f(z) - .03), z))
    surf = [(r, 1.36 - (1 - r / max(1e-3, top[-1][0])) ** 2 * .1) for r in np.linspace(top[-1][0], 0, 12)]
    out.append(L.revolve("sand_t", [(0, 1.0), (f(1.03) - .02, 1.03)] + top + surf, 96, M("sand")))
    out.append(L.cyl("stream", .012, .42, (0, 0, .8), M("sand"), v=12, bevel=0))
    return out

# ------------------------------------------------------------------ llaves
def key(mat="brass"):
    head = L.cyl("head", .3, .055, (-.55, 0, 0), None, v=96, bevel=0)
    blade = L.rbox("blade", (1.05, .17, .055), (.15, .0, 0), None, 0)
    sh = L.rbox("shoulder", (.12, .26, .055), (-.27, 0, 0), None, 0)
    L.boolean(head, blade, "UNION"); L.boolean(head, sh, "UNION")
    for i, dep in enumerate([.05, .09, .04, .1, .06, .08]):
        x = -.12 + i * .13
        c = L.rbox("cut", (.09, .09, .2), (x, -.085 - .045 + dep * .0 + .0, 0), None, 0); c.rotation_euler = (0, 0, math.radians(45)); c.scale = (1, 1, 1)
        c.location.y = -.085 - .064 + dep; L.boolean(head, c)
    tip = L.rbox("tip", (.2, .2, .2), (.75, .09, 0), None, 0); tip.rotation_euler = (0, 0, math.radians(30)); L.boolean(head, tip)
    groove = L.rbox("gr", (.9, .025, .02), (.2, .03, .028), None, 0); L.boolean(head, groove)
    hole = L.cyl("hole", .085, .3, (-.68, 0, 0), None, v=48, bevel=0); L.boolean(head, hole)
    L.activate(head); bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    bv = head.modifiers.new("b", "BEVEL"); bv.width = .008; bv.segments = 3; bv.limit_method = "ANGLE"; L.apply_mods(head)
    L.smooth(head, 30); L.setmat(head, M(mat)); return head

def keys():
    out = []
    def hole_of(loc, rz): return Vector(loc) + Vector((-.68 * math.cos(rz), -.68 * math.sin(rz), 0))
    rz1 = math.radians(-8); h1 = hole_of((0, 0, 0), rz1); c = h1 + Vector((-.3, 0, 0))
    k1 = key("brass"); k1.location = (0, 0, .03); k1.rotation_euler = (0, 0, rz1); out.append(k1)
    a2 = math.radians(48); h2 = c + Vector((.3 * math.cos(a2), .3 * math.sin(a2), 0)); rz2 = a2
    loc2 = h2 + Vector((.68 * math.cos(rz2), .68 * math.sin(rz2), 0))
    k2 = key("steel"); k2.location = (loc2.x, loc2.y, .09); k2.rotation_euler = (0, math.radians(-4), rz2); out.append(k2)
    bpy.ops.mesh.primitive_torus_add(major_radius=.3, minor_radius=.022, major_segments=128, minor_segments=16, location=(c.x, c.y, .06), rotation=(math.radians(6), math.radians(-5), 0))
    rg = bpy.context.object; L.setmat(rg, M("chrome")); L.smooth(rg); out.append(rg)
    a3 = math.radians(200); ht = c + Vector((.3 * math.cos(a3), .3 * math.sin(a3), 0))
    tag = L.rbox("tag", (.6, .32, .045), (ht.x - .26 * math.cos(math.radians(20)), ht.y - .26 * math.sin(math.radians(20)), .03), M("leather"), .14, 6)
    tag.rotation_euler = (0, 0, math.radians(20)); out.append(tag)
    return out

# ------------------------------------------------------------------ candado
def padlock():
    out = []
    body = L.rbox("body", (1.1, .46, .95), (0, 0, .475), None, .12, 6)
    kh = L.cyl("kh", .07, .4, (0, -.23, .52), None, rot=(R90, 0, 0), v=48, bevel=0)
    ks = L.rbox("ks", (.05, .4, .2), (0, -.23, .4), None, 0)
    L.boolean(kh, ks, "UNION"); L.boolean(body, kh); L.setmat(body, M("brass")); L.smooth(body, 35); out.append(body)
    bpy.ops.mesh.primitive_torus_add(major_radius=.088, minor_radius=.014, major_segments=64, minor_segments=12, location=(0, -.232, .52), rotation=(R90, 0, 0))
    kr = bpy.context.object; L.setmat(kr, M("steel")); L.smooth(kr); out.append(kr)
    bpy.ops.curve.primitive_bezier_curve_add(); s = bpy.context.object; sp = s.data.splines[0]; sp.bezier_points.add(2)
    P = sp.bezier_points
    pts = [(-.33, 0, .85), (0, 0, 1.55), (.33, 0, 1.05)]
    P[0].co = (-.33, 0, .85); P[0].handle_left = (-.33, 0, .7); P[0].handle_right = (-.33, 0, 1.25)
    P[1].co = (0, 0, 1.6); P[1].handle_left = (-.33, 0, 1.6); P[1].handle_right = (.33, 0, 1.6)
    P[2].co = (.33, 0, 1.0); P[2].handle_left = (.33, 0, 1.25); P[2].handle_right = (.33, 0, .9)
    s.data.bevel_depth = .075; s.data.bevel_resolution = 6; s.data.resolution_u = 32; s.data.use_fill_caps = True
    L.activate(s); bpy.ops.object.convert(target="MESH"); s = bpy.context.view_layer.objects.active; L.setmat(s, M("chrome")); L.smooth(s, 50); out.append(s)
    return out

# ------------------------------------------------------------------ casa
def house():
    out = []
    out.append(L.rbox("plinth", (2.3, 1.8, .12), (0, 0, .06), M("ink_soft"), .03, 3))
    walls = L.rbox("walls", (1.9, 1.4, 1.25), (0, 0, .745), None, .02, 2)
    for x in (-.5, .5):
        w = L.rbox("wcut", (.38, .3, .42), (x, -.7, .85), None, 0); L.boolean(walls, w)
    d = L.rbox("dcut", (.4, .3, .72), (0, -.7, .49), None, 0); L.boolean(walls, d)
    L.setmat(walls, M("plaster")); out.append(walls)
    bm = bmesh.new(); ap = 1.37 + .98 * math.tan(math.radians(36)); eave = 1.37 + .28 * math.tan(math.radians(36))
    poly = [(-.7, 1.36), (.7, 1.36), (.7, eave), (0, ap), (-.7, eave)]
    a = [bm.verts.new((-.95, y, z)) for y, z in poly]; b = [bm.verts.new((.95, y, z)) for y, z in poly]
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(5): bm.faces.new((a[i], a[(i + 1) % 5], b[(i + 1) % 5], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); me = bpy.data.meshes.new("gable"); bm.to_mesh(me); bm.free()
    g = L.link_obj("gable", me); L.setmat(g, M("plaster")); out.append(g)
    for x in (-.5, .5):
        out.append(L.rbox("glass", (.36, .04, .4), (x, -.62, .85), M("window"), .005, 1))
        for (sx, sz, ox, oz) in ((.42, .04, 0, .22), (.42, .04, 0, -.22), (.04, .46, -.2, 0), (.04, .46, .2, 0), (.42, .025, 0, 0), (.025, .46, 0, 0)):
            out.append(L.rbox("fr", (sx, .06, sz), (x + ox, -.66, .85 + oz), M("frame"), .008, 2))
        out.append(L.rbox("sill", (.5, .14, .05), (x, -.72, .61), M("frame"), .01, 2))
    out.append(L.rbox("door", (.38, .05, .7), (0, -.66, .48), M("ink"), .015, 2))
    for zz in (.62, .34): out.append(L.rbox("panel", (.26, .02, .2), (0, -.69, zz), M("ink_soft"), .01, 2))
    out.append(L.cyl("knob", .025, .05, (.12, -.7, .48), M("brass"), rot=(R90, 0, 0), v=24, bevel=.006))
    # tejado de tejas: dos faldones con hileras de tejas
    pitch = math.radians(36); half = 1.08; run = .98 / math.cos(pitch)
    for side in (-1, 1):
        slab = L.rbox("slab", (2.15, run + .08, .06), (0, 0, 0), M("terracotta"), .01, 2)
        slab.rotation_euler = (-side * pitch, 0, 0); slab.location = (0, side * (run / 2) * math.cos(pitch) * .98, 1.37 + (run / 2) * math.sin(pitch) - .02)
        out.append(slab)
        n = 12
        for i in range(n):
            t = (i + .5) / n
            bpy.ops.mesh.primitive_cylinder_add(radius=.05, depth=2.12, vertices=32, rotation=(0, R90, 0)); tile = bpy.context.object
            tile.scale = (1, 1, .5); L.xform(tile)
            dd = t * run; tile.location = (0, side * dd * math.cos(pitch), 1.37 + (run - dd) * math.sin(pitch) + .02)
            tile.location.z += .035; tile.rotation_euler = (-side * pitch, 0, 0); L.setmat(tile, M("terracotta")); L.smooth(tile); out.append(tile)
    out.append(L.cyl("ridge", .07, 2.2, (0, 0, 1.37 + run * math.sin(pitch) + .03), M("terracotta"), rot=(0, R90, 0), v=32, bevel=.01))
    out.append(L.rbox("chimney", (.24, .24, .6), (.55, .25, 2.0), M("plaster"), .015, 2))
    out.append(L.rbox("chtop", (.3, .3, .06), (.55, .25, 2.31), M("ink_soft"), .01, 2))
    return out
