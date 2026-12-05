# Renders fotorrealistas (Blender Cycles) para la web de CAPITALIA.
# Uso:  python build/render.py stills          -> site/assets/r/*.webp (gráficos esculturales y objetos)
#       python build/render.py still:<nombre>  -> uno solo
#       python build/render.py hero            -> site/assets/seq/f###.webp (120 fotogramas de la portada)
import bpy, math, os, sys, random, time
from mathutils import Vector, Euler, Quaternion
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib3d as L, objects as O

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, "..", "site", "assets")
MODE = sys.argv[-1]
SAMPLES = int(os.environ.get("SAMPLES", "64"))
R90 = math.pi / 2

def reset(samples=SAMPLES):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    O._M.clear(); O._COIN.clear(); L._HMAPS.clear()
    return L.setup(samples)

def cam(sc, loc, target, lens=50, dof=None, focus=None):
    bpy.ops.object.camera_add(location=loc); C = bpy.context.object; sc.camera = C
    C.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); C.data.lens = lens
    if dof:
        C.data.dof.use_dof = True; C.data.dof.aperture_fstop = dof
        if focus: C.data.dof.focus_object = focus
        else: C.data.dof.focus_distance = (Vector(target) - Vector(loc)).length
    return C

def render(sc, path, w, h):
    sc.render.resolution_x = w; sc.render.resolution_y = h; sc.render.resolution_percentage = 100
    sc.render.filepath = path; t = time.time(); bpy.ops.render.render(write_still=True); print("OK", path, round(time.time() - t), "s", flush=True)

def meshes():
    return [o for o in bpy.context.scene.objects if o.type == "MESH" and not o.hide_render and not o.is_shadow_catcher and o.visible_camera]

# ============================ STILLS ============================
def still(build, name, view=(-.45, -.88, .42), lens=55, w=1000, h=1000, fill=1.06, dof=None):
    sc = reset(); random.seed(7)
    build()
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in meshes() for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    ctr = (lo + hi) / 2; rad = (hi - lo).length / 2
    d = Vector(view).normalized(); fov = 2 * math.atan(18 / lens)
    loc = ctr + d * (rad / math.sin(fov / 2) * fill)
    L.studio(sc, max(1.0, rad / 2.2), tuple(ctr))
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, lo.z)); bpy.context.object.is_shadow_catcher = True
    cam(sc, tuple(loc), tuple(ctr), lens, dof)
    os.makedirs(os.path.join(SITE, "r"), exist_ok=True)
    render(sc, os.path.join(SITE, "r", name + ".webp"), w, h)

KINDS = ["bi", "gold", "cu"]
def stack(x, y, n, s, kinds, jitter=.012, z0=0.0):
    z = z0
    for q in range(n):
        k = kinds[q] if isinstance(kinds, list) else kinds
        t = O.COIN_T[k] * s
        O.coin(k, (x + random.uniform(-jitter, jitter), y + random.uniform(-jitter, jitter), z + t / 2), (random.uniform(-.015, .015), random.uniform(-.015, .015), random.uniform(0, 6.28)), s)
        z += t * 1.005
    return z

def ceramic_bar(x, y, w, d, h, mat, z0=0):
    return L.rbox("bar", (w, d, h), (x, y, z0 + h / 2), O.M(mat), .06, 6)

from mathutils import Matrix
def place(objs, s=1.0, rz=0.0, off=(0, 0, 0)):
    T = Matrix.Translation(Vector(off)) @ Matrix.Rotation(rz, 4, "Z") @ Matrix.Scale(s, 4)
    bpy.context.view_layer.update()
    for o in objs: o.matrix_world = T @ o.matrix_world.copy()
    return objs

def b_compuesto():
    n = 7
    for k in range(n):
        h = int(4 + math.pow(1.5, k) * 2.6); x = (k - (n - 1) / 2) * .6 - .4
        ap = int(h * (1 - k / (n * 1.5)))
        stack(x, 0, h, .28, ["gold" if q < ap else "bi" for q in range(h)])
    place(O.hourglass(), .95, .4, (2.3, 1.1, 0))
def b_inflacion():
    x = -2.6
    for k, kind in enumerate(["bi", "gold", "gold", "cu", "cu"]):
        s = .78 * math.pow(.78, k); x += s
        O.coin(kind, (x, 0, s), (R90, 0, math.radians(14)), s); x += s + .14
    place(O.notes_stack(), .62, -.5, (x + .4, .9, 0))
def b_hipoteca():
    n = 9
    for k in range(n):
        cap = .25 + k * .26; it = .9 - k * .09; x = (k - (n - 1) / 2) * .5
        ceramic_bar(x, 0, .36, .36, cap, "keycap"); ceramic_bar(x, 0, .36, .36, it, "ceramic", cap + .015)
    place(O.house(), .62, -.5, (3.0, -.35, 0))
    place(O.keys(), .5, .3, (2.3, -1.6, 0))
def b_emergencia():
    j = L.revolve("jar", [(0, 0), (.95, 0), (1.03, .05), (1.06, .2), (1.06, 2.2), (1.0, 2.32), (.86, 2.42), (.86, 2.55), (0, 2.55)], 160, O.M("glass"))
    so = j.modifiers.new("s", "SOLIDIFY"); so.thickness = .035; so.offset = -1; L.apply_mods(j); j.visible_shadow = False
    L.cyl("lid", .93, .2, (0, 0, 2.62), O.M("ceramic"), v=128, bevel=.05, seg=5)
    random.seed(4)
    for q in range(90):
        r = random.uniform(0, .72); a = random.uniform(0, 6.28); k = random.choice(KINDS)
        O.coin(k, (math.cos(a) * r, math.sin(a) * r, .12 + q * .018), (random.uniform(-.25, .25), random.uniform(-.25, .25), random.uniform(0, 6)), .27)
    place(O.piggy(False), .62, -.9, (2.1, .4, 0))
def b_presupuesto():
    parts = [(.5, "keycap", .5), (.3, "keycap_dark", .75), (.2, "ceramic", 1.0)]; a = math.pi / 2
    for p, m, h in parts:
        da = p * 2 * math.pi; mid = a + da / 2; segs = max(16, int(160 * p)); verts = []
        for i in range(segs + 1):
            t = a + da * i / segs; verts.append((math.cos(t) * 1.8, math.sin(t) * 1.8, 0))
        for i in range(segs, -1, -1):
            t = a + da * i / segs; verts.append((math.cos(t) * .85, math.sin(t) * .85, 0))
        me = bpy.data.meshes.new("slice"); me.from_pydata(verts, [], [list(range(len(verts)))]); o = L.link_obj("slice", me)
        sol = o.modifiers.new("s", "SOLIDIFY"); sol.thickness = -h; sol.offset = 1
        bv = o.modifiers.new("b", "BEVEL"); bv.width = .05; bv.segments = 6; bv.limit_method = "ANGLE"
        L.apply_mods(o); o.location = (math.cos(mid) * .08, math.sin(mid) * .08, h); L.setmat(o, O.M(m)); L.smooth(o, 30)
        a += da
    place(O.calculator(), .62, .35, (2.6, -.9, 0))
    stack(-2.3, -.6, 6, .3, "gold"); stack(-2.0, -1.2, 3, .3, "bi")
def b_deuda():
    n = 8
    for k in range(n):
        h = 2.2 * (1 - k / n) ** 1.3 + .08; x = (k - (n - 1) / 2) * .5 + .5
        ceramic_bar(x, 0, .36, .36, h, "ceramic")
    cd = O.card(); bpy.context.view_layer.update()
    R = Matrix.Translation(Vector((-2.3, -.5, .54))) @ Euler((math.radians(74), 0, math.radians(18))).to_matrix().to_4x4()
    for o in cd: o.matrix_world = R @ o.matrix_world.copy()

def b_obj(fn, s=1.0, rz=0.0, rx=0.0, lift=0.0):
    def f():
        objs = fn(); bpy.context.view_layer.update()
        for o in objs:
            mw = o.matrix_world.copy()
            o.matrix_world = Euler((rx, 0, rz)).to_matrix().to_4x4() @ mw
        bpy.context.view_layer.update()
        z = min((o.matrix_world @ Vector(c)).z for o in objs if o.type == "MESH" for c in o.bound_box)
        for o in objs: o.location.z -= z - lift
    return f

def coin_trio():
    O.coin("bi", (-.15, 0, 1.0), (math.radians(80), 0, math.radians(-22)), 1.0)
    O.coin("gold", (1.5, .9, .72), (math.radians(76), 0, math.radians(16)), .72)
    O.coin("cu", (.75, -1.0, .06), (0, 0, .5), .55)

OBJECTS = {
    "o-coin": (coin_trio, (-.25, -.95, .3), 60),
    "o-piggy": (b_obj(lambda: O.piggy(), rz=math.radians(-28)), (-.4, -.9, .32), 55),
    "o-gold": (b_obj(O.gold_bars, rz=math.radians(-30)), (-.45, -.85, .5), 55),
    "o-notes": (b_obj(O.notes_stack, rz=math.radians(-20)), (-.35, -.85, .7), 55),
    "o-card": (b_obj(O.card, rz=math.radians(-18), rx=math.radians(72)), (-.3, -.95, .25), 55),
    "o-calc": (b_obj(O.calculator, rz=math.radians(-20), rx=math.radians(12)), (-.3, -.8, .85), 55),
    "o-hourglass": (b_obj(O.hourglass, rz=.3), (-.4, -.9, .3), 55),
    "o-keys": (b_obj(O.keys, rz=math.radians(10)), (-.3, -.75, .9), 55),
    "o-lock": (b_obj(O.padlock, rz=math.radians(-25)), (-.35, -.9, .3), 55),
    "o-house": (b_obj(O.house, rz=math.radians(-28)), (-.5, -.85, .38), 55),
}
SCULPT = {"compuesto": b_compuesto, "inflacion": b_inflacion, "hipoteca": b_hipoteca, "emergencia": b_emergencia, "presupuesto": b_presupuesto, "deuda": b_deuda}
SCULPT_VIEW = {"presupuesto": (-.35, -.8, .8), "inflacion": (-.3, -.9, .3)}

def do_still(name):
    if name in SCULPT: still(SCULPT[name], name, SCULPT_VIEW.get(name, (-.45, -.88, .42)))
    else: fn, view, lens = OBJECTS[name]; still(fn, name, view, lens, fill=1.0)

# ============================ HERO SEQUENCE ============================
def hero():
    sc = reset(); random.seed(11)
    F = 120; sc.frame_start = 1; sc.frame_end = F
    L.studio(sc, 1.4, (0, 0, 0)); sc.view_settings.exposure = float(os.environ.get("EXPO", ".45"))
    C = cam(sc, (0, -15, 1.2), (0, 0, 0), 36)
    N = int(os.environ.get("COINS", "240"))
    coins = []
    for i in range(N):
        k = "bi" if i % 3 == 0 else "gold" if i % 3 == 1 else "cu"
        c = O.coin(k, (0, 0, 0), (0, 0, 0), .5 if k != "cu" else .44); c.rotation_mode = "QUATERNION"; coins.append(c)
    big = O.coin("bi", (0, 0, 0), (0, 0, 0), 1.6); big.rotation_mode = "XYZ"
    RINGS = [(3.0, Euler((math.radians(20), math.radians(12), 0))), (3.8, Euler((math.radians(-60), math.radians(-30), math.radians(15)))), (4.6, Euler((math.radians(65), math.radians(40), 0)))]
    face_cam = Euler((R90, 0, 0)).to_quaternion()
    def ring(i, phase):
        R, tilt = RINGS[i % 3]; k = i // 3; cnt = math.ceil(N / 3); a = k / cnt * math.tau + phase * (1 if i % 3 != 1 else -1)
        p = Vector((math.cos(a) * R, 0, math.sin(a) * R)); p.rotate(tilt)
        q = tilt.to_quaternion() @ Euler((0, -a, 0)).to_quaternion() @ Euler((0, 0, R90)).to_quaternion() @ face_cam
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
    bk(1, (0, 0, 0), 1.6, (R90, 0, math.radians(-25)))
    bk(14, (0, 0, 0), 1.6, (R90, 0, math.radians(20)))
    bk(42, (0, .5, 2.6), .8, (math.radians(30), 0, math.radians(200)))
    bk(78, (0, 0, 0), 1.1, (R90, 0, math.radians(340)))
    bk(84, (0, 0, 0), 1.1, (R90, 0, math.radians(370)))
    bk(114, (3.8, 0, 2.3), .55, (math.radians(75), 0, math.radians(500)))
    bk(120, (3.8, 0, 2.4), .55, (math.radians(75), 0, math.radians(520)))
    C.location = (0, -15, 1.2); C.keyframe_insert("location", frame=1)
    C.location = (1.5, -13.5, 3.2); C.keyframe_insert("location", frame=44)
    C.location = (-1, -12.5, 1.0); C.keyframe_insert("location", frame=80)
    C.location = (0, -14.5, 1.6); C.keyframe_insert("location", frame=120)
    tgt = bpy.data.objects.new("tgt", None); sc.collection.objects.link(tgt)
    tc = C.constraints.new("TRACK_TO"); tc.target = tgt; tc.track_axis = "TRACK_NEGATIVE_Z"; tc.up_axis = "UP_Y"
    C.data.dof.use_dof = True; C.data.dof.aperture_fstop = 4.5; C.data.dof.focus_object = big
    out = os.path.join(SITE, "seq"); os.makedirs(out, exist_ok=True)
    W, H = int(os.environ.get("W", "1280")), int(os.environ.get("H", "720"))
    only = os.environ.get("FRAMES"); outdir = os.environ.get("OUTDIR", out)
    frames = [int(x) for x in only.split(",")] if only else range(1, F + 1)
    for f in frames:
        path = os.path.join(outdir, "f%03d.webp" % f)
        if os.path.exists(path) and not only and os.environ.get("SKIP", "1") == "1": continue
        sc.frame_set(f); render(sc, path, W, H)

# ============================ INFLACIÓN: las monedas encogen con los años ============================
def infl():
    """Una fotografía por año (0–30): 100 € en monedas que encogen según su poder de compra al 3 %.
    Cada moneda encoge hacia su punto de apoyo, así sigue posada sobre la mesa con su sombra."""
    sc = reset(); random.seed(5)
    objs = []
    objs.append(O.coin("bi", (-.15, 0, 1.0), (math.radians(80), 0, math.radians(-22)), 1.0))
    objs.append(O.coin("gold", (1.5, .9, .72), (math.radians(76), 0, math.radians(16)), .72))
    objs.append(O.coin("cu", (.75, -1.0, .06), (0, 0, .5), .55))
    before = set(bpy.context.scene.objects)
    stack(-1.75, .55, 9, .62, "bi"); stack(2.55, -.25, 6, .55, "gold"); stack(-1.2, -1.05, 4, .5, "cu")
    groups = [[o] for o in objs]
    new = [o for o in bpy.context.scene.objects if o not in before]
    # cada pila encoge como un bloque desde su base
    for key in ((-1.75, .55), (2.55, -.25), (-1.2, -1.05)):
        groups.append([o for o in new if abs(o.location.x - key[0]) < .2 and abs(o.location.y - key[1]) < .2])
    bpy.context.view_layer.update()
    base = []
    for g in groups:
        pts = [o.matrix_world @ Vector(c) for o in g for c in o.bound_box]
        anchor = Vector((sum(p.x for p in pts) / len(pts), sum(p.y for p in pts) / len(pts), min(p.z for p in pts)))
        base.append((anchor, [(o, o.location.copy(), o.scale.copy()) for o in g]))
    pts = [o.matrix_world @ Vector(c) for o in meshes() for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    ctr = (lo + hi) / 2; rad = (hi - lo).length / 2; lens = 58
    d = Vector((-.22, -.95, .34)).normalized(); fov = 2 * math.atan(18 / lens)
    L.studio(sc, max(1.0, rad / 2.2), tuple(ctr))
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, lo.z)); bpy.context.object.is_shadow_catcher = True
    cam(sc, tuple(ctr + d * (rad / math.sin(fov / 2) * .98)), tuple(ctr + Vector((0, 0, -.25))), lens, dof=5.6)
    out = os.environ.get("OUTDIR", os.path.join(SITE, "infl")); os.makedirs(out, exist_ok=True)
    only = os.environ.get("FRAMES")
    years = [int(x) for x in only.split(",")] if only else range(0, 31)
    for y in years:
        s = math.pow(1 / math.pow(1.03, y), .85)
        for anchor, items in base:
            for o, loc, scl in items:
                o.location = anchor + (loc - anchor) * s; o.scale = scl * s
        path = os.path.join(out, "y%02d.webp" % y)
        if os.path.exists(path) and not only and os.environ.get("SKIP", "1") == "1": continue
        render(sc, path, int(os.environ.get("W", "1100")), int(os.environ.get("H", "900")))

if MODE == "infl": infl()
elif MODE == "stills":
    for nm in list(SCULPT) + list(OBJECTS): do_still(nm)
elif MODE.startswith("still:"):
    for nm in MODE.split(":")[1].split(","): do_still(nm)
elif MODE == "hero": hero()
