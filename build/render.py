# Renders fotorrealistas (Blender Cycles) para la web de CAPITALIA.
# Uso: python build/render.py stills   -> site/assets/r/*.webp (objetos y gráficos esculturales, fondo transparente)
#      python build/render.py hero     -> site/assets/seq/f###.webp (secuencia de la portada, 120 fotogramas)
import bpy, math, os, sys, random
from mathutils import Vector, Euler, Quaternion, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, "..", "site", "assets")
MODE = sys.argv[-1]
SAMPLES = int(os.environ.get("SAMPLES", "48"))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception: pass
    sc.cycles.max_bounces = 6; sc.cycles.glossy_bounces = 4; sc.cycles.transmission_bounces = 6; sc.cycles.diffuse_bounces = 2
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in sc.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
    try: sc.view_settings.look = "AgX - Punchy"
    except Exception: pass
    sc.render.image_settings.file_format = "WEBP"; sc.render.image_settings.color_mode = "RGBA"; sc.render.image_settings.quality = 82
    # mundo: azul profundo para reflejos ambientales
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.02, 0.035, 0.2, 1); bg.inputs[1].default_value = .35
    bpy.ops.import_scene.gltf(filepath=os.path.join(SITE, "models.glb"))
    M = {o.name: o for o in bpy.data.objects}
    for o in M.values(): o.location = (0, 0, 0); o.hide_render = True; o.hide_viewport = True
    tune()
    return sc, M

def mat(name, rgb, metal=0, rough=.4, coat=0, trans=0, ior=1.45, emit=None):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Metallic"].default_value = metal; b.inputs["Roughness"].default_value = rough
    for k, v in (("Coat Weight", coat), ("Transmission Weight", trans), ("IOR", ior)):
        if k in b.inputs: b.inputs[k].default_value = v
    return m

def tune():
    mat("chrome", (.93, .94, .98), 1, .13)
    mat("copper", (1.0, .52, .38), 1, .2)
    mat("coral", (1.0, .11, .035), 0, .3, coat=1)
    mat("paper", (.92, .9, .86), 0, .5)
    mat("ink", (.015, .015, .05), .6, .25, coat=.5)
    mat("cobalt", (.05, .1, .75), .3, .25, coat=1)
    mat("steel", (.3, .34, .5), 1, .25)
    mat("white", (.92, .92, .95), 0, .22, coat=1)
    mat("mist", (.6, .65, .98), 0, .25, coat=1)
    mat("glass", (.95, .97, 1), 0, .02, trans=1, ior=1.45)

def studio(sc, size=1.0, target=(0, 0, 0)):
    def area(name, loc, energy, col, s):
        bpy.ops.object.light_add(type="AREA", location=loc); L = bpy.context.object; L.name = name
        L.data.energy = energy; L.data.color = col; L.data.size = s
        d = Vector(target) - Vector(loc); L.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        return L
    k = size * size
    area("key", (3 * size, -5 * size, 6 * size), 1600 * k, (1, .97, .94), 5 * size)
    area("cob", (-7 * size, -1 * size, 2 * size), 1300 * k, (.3, .42, 1), 4 * size)
    area("cor", (7 * size, 2 * size, 1 * size), 1100 * k, (1, .4, .25), 3 * size)
    area("top", (0, 1 * size, 9 * size), 600 * k, (1, 1, 1), 8 * size)
    area("fill", (0, -9 * size, 0), 250 * k, (.85, .88, 1), 6 * size)
    # paneles emisivos grandes: lo que el cromo refleja (invisibles a cámara)
    def panel(loc, sx, sy, strength, col):
        bpy.ops.mesh.primitive_plane_add(size=1, location=loc); p = bpy.context.object; p.scale = (sx, sy, 1)
        d = Vector(target) - Vector(loc); p.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
        m = bpy.data.materials.new("em"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = strength
        o = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(e.outputs[0], o.inputs[0]); p.data.materials.append(m)
        p.visible_camera = False; p.visible_shadow = False
    panel((0, -18 * size, 6 * size), 22 * size, 7 * size, 2.2, (1, 1, 1))
    panel((-12 * size, -4 * size, 3 * size), 3 * size, 14 * size, 3.0, (.55, .65, 1))
    panel((12 * size, -2 * size, 3 * size), 3 * size, 14 * size, 2.6, (1, .55, .4))
    panel((0, 0, 14 * size), 16 * size, 16 * size, 1.2, (1, 1, 1))

def cam(sc, loc, target, lens=50, dof=None):
    bpy.ops.object.camera_add(location=loc); C = bpy.context.object; sc.camera = C
    C.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); C.data.lens = lens
    if dof: C.data.dof.use_dof = True; C.data.dof.focus_distance = (Vector(target) - Vector(loc)).length; C.data.dof.aperture_fstop = dof
    return C

def inst(M, name, loc=(0, 0, 0), rot=(0, 0, 0), s=1.0, matname=None):
    src = M[name]; o = src.copy(); o.data = src.data; bpy.context.scene.collection.objects.link(o)
    o.hide_render = False; o.hide_viewport = False; o.rotation_mode = "XYZ"; o.location = loc; o.rotation_euler = rot; o.scale = (s, s, s)
    if matname:
        o.data = src.data.copy(); o.data.materials.clear(); o.data.materials.append(bpy.data.materials[matname])
    return o

HI = {"on": False}
def coin_lo_mat(M, matname):
    src = "coin_hi" if HI["on"] else "coin_lo"
    key = src + "_" + matname
    if key not in M:
        d = M[src].data.copy(); d.materials.clear(); d.materials.append(bpy.data.materials[matname]); M[key] = d
    return M[key]

def coin(M, loc, rot=(0, 0, 0), s=.5, matname="chrome"):
    o = bpy.data.objects.new("c", coin_lo_mat(M, matname)); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.rotation_euler = rot; o.scale = (s, s, s); return o

def rbox(name, size, loc, matname, bevel=.06):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.name = name; o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    bv = o.modifiers.new("b", "BEVEL"); bv.width = min(bevel, min(size) * .45); bv.segments = 4
    bpy.ops.object.shade_smooth(); o.data.materials.append(bpy.data.materials[matname]); return o

def floor_shadow(z=0, size=30):
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, z)); p = bpy.context.object; p.is_shadow_catcher = True; return p

def render(sc, path, w, h):
    sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100
    sc.render.filepath = path; bpy.ops.render.render(write_still=True); print("OK", path, flush=True)

def autocrop(path, size=900, pad=.07):
    """el recorte se hace después con build/crop.py"""
    return
    img = bpy.data.images.load(path); W, H = img.size; px = list(img.pixels)
    xs, ys = [], []
    for y in range(0, H, 2):
        row = y * W * 4
        for x in range(0, W, 2):
            if px[row + x * 4 + 3] > .04: xs.append(x); ys.append(y)
    bpy.data.images.remove(img)
    if not xs: return
    open(path + ".box", "w").write("%d %d %d %d %d %d" % (min(xs), min(ys), max(xs), max(ys), W, H))

# ============================ STILLS ============================
def still(build, name, camloc=(-4.5, -9, 4.2), target=(0, 0, 1.1), lens=55, w=900, h=900, shadow=True, fill=1.12):
    sc, M = reset(); HI["on"] = True
    build(M)
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in bpy.context.scene.objects if o.type == "MESH" and not o.hide_render for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    ctr = (lo + hi) / 2; rad = (hi - lo).length / 2
    d = (Vector(camloc) - Vector(target)).normalized()
    fov = 2 * math.atan(18 / lens)
    loc = ctr + d * (rad / math.sin(fov / 2) * fill)
    studio(sc, max(1.0, rad / 2.2), tuple(ctr))
    if shadow: floor_shadow(lo.z)
    cam(sc, tuple(loc), tuple(ctr), lens, dof=None)
    os.makedirs(os.path.join(SITE, "r"), exist_ok=True)
    path = os.path.join(SITE, "r", name + ".webp"); render(sc, path, w, h); autocrop(path)

def b_compuesto(M):
    n = 8
    for k in range(n):
        h = int(3 + math.pow(1.42, k) * 2.2); x = (k - (n - 1) / 2) * .6
        ap = int(h * (1 - k / (n * 1.6)))
        for q in range(h):
            coin(M, (x + random.uniform(-.01, .01), random.uniform(-.01, .01), .03 + q * .052), (0, 0, random.uniform(0, 6.28)), .27, "chrome" if q < ap else "copper")
def b_inflacion(M):
    x = -2.4
    for k in range(5):
        s = .75 * math.pow(.8, k); x += s
        inst(M, "coin_hi", (x, 0, s + .02), (math.radians(90), 0, math.radians(18)), s, None); x += s + .12
    o = inst(M, "tag", (x + .25, .3, 0), (0, 0, math.radians(-25)), .7)
    bpy.context.view_layer.update(); zmin = min((o.matrix_world @ Vector(c)).z for c in o.bound_box); o.location.z -= zmin
def b_hipoteca(M):
    n = 9
    for k in range(n):
        cap = .25 + k * .26; it = .9 - k * .09; x = (k - (n - 1) / 2) * .5
        rbox("c", (.36, .36, cap), (x, 0, cap / 2), "white", .05); rbox("i", (.36, .36, it), (x, 0, cap + it / 2 + .015), "coral", .05)
    house = inst(M, "house", (2.9, -.3, 0), (0, 0, math.radians(-30)), .7)
def b_emergencia(M):
    bpy.ops.mesh.primitive_cylinder_add(radius=1.05, depth=2.4, vertices=96, location=(0, 0, 1.2)); j = bpy.context.object
    sol = j.modifiers.new("s", "SOLIDIFY"); sol.thickness = .04; bpy.ops.object.shade_smooth(); j.data.materials.append(bpy.data.materials["glass"])
    bpy.ops.mesh.primitive_cylinder_add(radius=1.1, depth=.22, vertices=96, location=(0, 0, 2.52)); l = bpy.context.object; bv = l.modifiers.new("b", "BEVEL"); bv.width = .05; bv.segments = 4; bpy.ops.object.shade_smooth(); l.data.materials.append(bpy.data.materials["coral"])
    random.seed(4)
    for q in range(70):
        r = random.uniform(0, .72); a = random.uniform(0, 6.28)
        coin(M, (math.cos(a) * r, math.sin(a) * r, .1 + q * .02), (random.uniform(-.18, .18), random.uniform(-.18, .18), random.uniform(0, 6)), .26, "copper" if q % 7 == 0 else "chrome")
    inst(M, "safe", (1.7, .3, 0), (0, 0, math.radians(-30)), .45)
def b_presupuesto(M):
    parts = [(.5, "white", .5), (.3, "mist", .75), (.2, "coral", 1.0)]; a = math.pi / 2
    for p, m, h in parts:
        da = p * 2 * math.pi; mid = a + da / 2
        bpy.ops.curve.primitive_bezier_circle_add(radius=1)
        bpy.ops.object.delete()
        verts = []; segs = max(8, int(64 * p))
        for i in range(segs + 1):
            t = a + da * i / segs; verts.append((math.cos(t) * 1.8, math.sin(t) * 1.8, 0))
        for i in range(segs, -1, -1):
            t = a + da * i / segs; verts.append((math.cos(t) * .85, math.sin(t) * .85, 0))
        me = bpy.data.meshes.new("slice"); me.from_pydata(verts, [], [list(range(len(verts)))]); o = bpy.data.objects.new("slice", me); bpy.context.scene.collection.objects.link(o)
        bpy.context.view_layer.objects.active = o; o.select_set(True)
        sol = o.modifiers.new("s", "SOLIDIFY"); sol.thickness = -h; sol.offset = 1
        bv = o.modifiers.new("b", "BEVEL"); bv.width = .04; bv.segments = 4; bv.limit_method = "ANGLE"
        o.location = (math.cos(mid) * .08, math.sin(mid) * .08, h); o.rotation_euler = (0, 0, 0)
        o.data.materials.append(bpy.data.materials[m]); bpy.ops.object.shade_smooth()
        a += da
def b_deuda(M):
    n = 8
    for k in range(n):
        h = 2.2 * (1 - k / n) ** 1.3 + .08; x = (k - (n - 1) / 2) * .5 + .4
        rbox("d", (.36, .36, h), (x, 0, h / 2), "coral", .05)
    inst(M, "chain", (-2.3, -.2, 0), (0, 0, math.radians(15)), .9)

def b_obj(name, s=1.0, rot=(0, 0, 0), z=None):
    def f(M):
        o = inst(M, name, (0, 0, 0), rot, s)
        bpy.context.view_layer.update()
        zmin = min((o.matrix_world @ Vector(c)).z for c in o.bound_box); o.location.z -= zmin
    return f

def stills():
    random.seed(7)
    still(b_compuesto, "compuesto"); still(b_inflacion, "inflacion")
    still(b_hipoteca, "hipoteca"); still(b_emergencia, "emergencia")
    still(b_presupuesto, "presupuesto", (-3, -7, 7), (0, 0, .3)); still(b_deuda, "deuda")
    for nm, kw in [("house", {"s": 1.1, "rot": (0, 0, math.radians(-28))}), ("safe", {"s": 1.1, "rot": (0, 0, math.radians(-25))}), ("tag", {"s": 1.0, "rot": (math.radians(8), 0, math.radians(-25))}), ("chain", {"s": 1.0, "rot": (0, 0, math.radians(20))}), ("hook", {"s": .85, "rot": (0, 0, math.radians(-20))})]:
        still(b_obj(nm, **kw), "o-" + nm, (-3, -8, 3.2), (0, 0, 1.0), shadow=True, fill=1.0)
    still(b_obj("coin_hi", 1.0, (math.radians(90), 0, math.radians(-28))), "o-coin", (-2, -7, 1.6), (0, 0, 1.0), shadow=True, fill=1.0)

# ============================ HERO SEQUENCE ============================
def hero():
    sc, M = reset(); random.seed(11)
    F = 120; sc.frame_start = 1; sc.frame_end = F
    studio(sc, 1.3, (0, 0, 0))
    C = cam(sc, (0, -15, 1.2), (0, 0, 0), 36, dof=4)
    N = int(os.environ.get("COINS", "240"))
    coins = []
    for i in range(N):
        coins.append(coin(M, (0, 0, 0), (0, 0, 0), .5, "copper" if i % 8 == 0 else "chrome"))
    for c in coins: c.rotation_mode = "QUATERNION"
    big = inst(M, "coin_hi", (0, 0, 0)); big.rotation_mode = "XYZ"
    # formaciones (coords Blender: x derecha, y profundidad, z arriba)
    RINGS = [(3.0, Euler((math.radians(20), math.radians(12), 0))), (3.8, Euler((math.radians(-60), math.radians(-30), math.radians(15)))), (4.6, Euler((math.radians(65), math.radians(40), 0)))]
    face_cam = Euler((math.radians(90), 0, 0)).to_quaternion()
    def ring(i, phase):
        R, tilt = RINGS[i % 3]; k = i // 3; cnt = math.ceil(N / 3); a = k / cnt * math.tau + phase * (1 if i % 3 != 1 else -1)
        p = Vector((math.cos(a) * R, 0, math.sin(a) * R)); p.rotate(tilt)
        q = tilt.to_quaternion() @ Euler((0, -a, 0)).to_quaternion() @ Euler((0, 0, math.radians(90))).to_quaternion() @ face_cam
        return p, q
    def stacks(cols, weights, spacing, z0, ydepth):
        out = []; tot = sum(weights); k = 0
        for c, w in enumerate(weights):
            n = N - k if c == len(weights) - 1 else round(w / tot * N)
            for j in range(n):
                if k >= N: break
                row, col = divmod(c, cols)
                out.append((Vector(((col - (cols - 1) / 2) * spacing + random.uniform(-.02, .02), (row - .5) * ydepth, z0 + j * .088)), Euler((random.uniform(-.04, .04), random.uniform(-.04, .04), random.uniform(0, 6.28))).to_quaternion())); k += 1
        return out
    S1 = stacks(5, [14, 9, 18, 6, 11, 7, 16, 5, 12, 8], 1.35, -2.6, 1.8)
    SPH = []
    for i in range(N):
        y = 1 - (i + .5) / N * 2; r = math.sqrt(1 - y * y); a = i * 2.39996
        p = Vector((math.cos(a) * r, math.sin(a) * r, y)) * 3.2
        SPH.append((p, p.normalized().to_track_quat("Z", "Y")))
    S3 = stacks(10, [math.pow(1.38, k) for k in range(10)], .85, -2.8, 0)
    # fotogramas clave: anillos(1-14) -> pilas(38-46) -> esfera(72-84) -> columnas(110-120)
    delays = [random.uniform(0, 7) for _ in range(N)]
    for i, c in enumerate(coins):
        d = delays[i]
        def key(f, p, q):
            c.location = p; c.rotation_quaternion = q; c.keyframe_insert("location", frame=f); c.keyframe_insert("rotation_quaternion", frame=f)
        p, q = ring(i, 0); key(1, p, q)
        p, q = ring(i, .5); key(int(10 + d * .3), p, q)
        mid = (p + S1[i][0]) / 2 + Vector((random.uniform(-1, 1), -random.uniform(1, 3), random.uniform(-1, 1)))
        key(int(22 + d), mid, Euler((random.uniform(0, 6), random.uniform(0, 6), 0)).to_quaternion())
        key(int(36 + d * .5), *S1[i]); key(46, *S1[i])
        mid = (S1[i][0] + SPH[i][0]) / 2 + Vector((random.uniform(-1, 1), -random.uniform(1, 3), random.uniform(-1, 1)))
        key(int(56 + d), mid, Euler((random.uniform(0, 6), random.uniform(0, 6), 0)).to_quaternion())
        key(int(70 + d * .5), *SPH[i]); key(84, *SPH[i])
        mid = (SPH[i][0] + S3[i][0]) / 2 + Vector((random.uniform(-1, 1), -random.uniform(1, 3), random.uniform(-1, 1)))
        key(int(94 + d), mid, Euler((random.uniform(0, 6), random.uniform(0, 6), 0)).to_quaternion())
        key(int(108 + d * .3), *S3[i]); key(120, *S3[i])
    def bk(f, loc, s, rot):
        big.location = loc; big.scale = (s, s, s); big.rotation_euler = rot
        big.keyframe_insert("location", frame=f); big.keyframe_insert("scale", frame=f); big.keyframe_insert("rotation_euler", frame=f)
    bk(1, (0, 0, 0), 1.6, (math.radians(90), 0, math.radians(-25)))
    bk(14, (0, 0, 0), 1.6, (math.radians(90), 0, math.radians(20)))
    bk(42, (0, .5, 2.6), .8, (math.radians(30), 0, math.radians(200)))
    bk(78, (0, 0, 0), 1.1, (math.radians(90), 0, math.radians(340)))
    bk(84, (0, 0, 0), 1.1, (math.radians(90), 0, math.radians(370)))
    bk(114, (3.8, 0, 2.3), .55, (math.radians(75), 0, math.radians(500)))
    bk(120, (3.8, 0, 2.4), .55, (math.radians(75), 0, math.radians(520)))
    # cámara con ligero movimiento
    C.location = (0, -15, 1.2); C.keyframe_insert("location", frame=1)
    C.location = (1.5, -13.5, 3.2); C.keyframe_insert("location", frame=44)
    C.location = (-1, -12.5, 1.0); C.keyframe_insert("location", frame=80)
    C.location = (0, -14.5, 1.6); C.keyframe_insert("location", frame=120)
    tgt = bpy.data.objects.new("tgt", None); sc.collection.objects.link(tgt)
    tc = C.constraints.new("TRACK_TO"); tc.target = tgt; tc.track_axis = "TRACK_NEGATIVE_Z"; tc.up_axis = "UP_Y"
    C.data.dof.focus_object = big
    out = os.path.join(SITE, "seq"); os.makedirs(out, exist_ok=True)
    W, H = int(os.environ.get("W", "1280")), int(os.environ.get("H", "720"))
    only = os.environ.get("FRAMES")
    frames = [int(x) for x in only.split(",")] if only else range(1, F + 1)
    for f in frames:
        path = os.path.join(out, "f%03d.webp" % f)
        if os.path.exists(path) and not only: continue
        sc.frame_set(f); render(sc, path, W, H)

if MODE == "stills": stills()
elif MODE == "fix":
    random.seed(7)
    still(b_inflacion, "inflacion", (-3, -9, 2.2), (0, 0, .6))
    still(b_obj("coin_hi", 1.0, (math.radians(90), 0, math.radians(-28))), "o-coin", (-2, -7, 1.6), (0, 0, 1.0), shadow=True, fill=1.0)
elif MODE == "hero": hero()
elif MODE.startswith("still:"):
    nm = MODE.split(":")[1]; random.seed(7)
    still(globals()["b_" + nm], nm)
