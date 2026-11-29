# Gablota wątroby (M8b-K3): wątroba HuBMAP (CC BY 4.0) w ramie ciała (środek = 0, jak serce), płaty prawy i lewy,
# żyła wrotna, tętnica wątrobowa, żyły wątrobowe, pęcherzyk i drogi żółciowe (bez przewodów trzustkowych), AO w wierzchołkach,
# tory cząstek (krew, składniki, żółć) z osi naczyń. Geometria: wyłącznie HuBMAP VH_M_Liver, VH_M_Blood_Vasculature_Liver,
# VH_M_Gallbladder, VH_M_Biliary_Tree (CC BY 4.0, HuBMAP CCF; Browne i in. 2020). Zmiany: torebka podzielona na płaty
# (granica = więzadło sierpowate: płat lewy = segmenty boczne lewe), bez przewodów trzustkowych.
# Uruchomienie (przez slot): blender --background --factory-startup --python blender/biomotion/export_liver.py -- <wyjście> [--preview]
#   potem gltf-transform quantize + meshopt -> public/atlas3d/_organs/watroba/watroba.glb; watroba_paths.json -> paths.json
import bpy, bmesh, sys, os, math, json, time
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import organ_voxel as ov  # noqa: E402

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = ARGS[0] if ARGS else os.path.abspath("_assets")
PREVIEW = "--preview" in ARGS
os.makedirs(OUT, exist_ok=True)
RAW = os.environ.get("ATLAS_RAW", r"C:\Users\piryt\Desktop\Luźny Vibecoading\HIIt\atlas_raw")
HUB = os.path.join(RAW, "hubmap")
T0 = time.time()
LOG = {}
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def imp(name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(HUB, name))
    objs = [o for o in bpy.data.objects if o not in before]
    for o in objs:
        if o.parent:
            mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    out = {}
    for o in objs:
        if o.type != "MESH":
            bpy.data.objects.remove(o); continue
        o.data.transform(o.matrix_world); o.matrix_world = Matrix.Identity(4)
        o.name = o.name.split(".")[0].replace("VH_M_", "")
        out[o.name] = o
    return out


def verts(o):
    return [v.co.copy() for v in o.data.vertices]


def centroid(P):
    s = Vector((0, 0, 0))
    for p in P: s += p
    return s / max(1, len(P))


L = imp("VH_M_Liver.glb"); V = imp("VH_M_Blood_Vasculature_Liver.glb"); GB = imp("VH_M_Gallbladder.glb"); B = imp("VH_M_Biliary_Tree.glb")
for n in [n for n in B if "pancreatic" in n]:
    bpy.data.objects.remove(B.pop(n))
CAP = L["liver_capsule"]
P = verts(CAP)
lo = Vector((min(p.x for p in P), min(p.y for p in P), min(p.z for p in P))); hi = Vector((max(p.x for p in P), max(p.y for p in P), max(p.z for p in P)))
CEN = (lo + hi) / 2
LOG["body_center_m"] = list(CEN); LOG["size_m"] = list(hi - lo)


def join(objs, name):
    objs = [o for o in objs if o]
    if not objs: return None
    for o in bpy.data.objects: o.select_set(o in objs)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    objs[0].name = name
    return objs[0]


# --- płaty: każdy wierzchołek torebki dostaje płat najbliższego segmentu (płat lewy = segmenty boczne lewe II i III)
LEFT = ("left_anterolateral_segment", "left_posterolateral_segment")
seg_sources = [("left_lobe" if n in LEFT else "right_lobe", o) for n, o in L.items() if "segment" in n or n in ("caudate_lobe_of_liver", "quadrate_lobe_of_liver")]
labels = ov.nearest_label(CAP, seg_sources)
lobes = []
for key in ("right_lobe", "left_lobe"):
    me = CAP.data.copy(); bm = bmesh.new(); bm.from_mesh(me)
    kill = [f for f in bm.faces if [labels[v.index] for v in f.verts].count(key) < 2]
    bmesh.ops.delete(bm, geom=kill, context="FACES"); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new("part_" + key, me); scene.collection.objects.link(ob); lobes.append(ob)
for n in list(L):
    bpy.data.objects.remove(L.pop(n))

# --- naczynia i drogi żółciowe: jedna siatka na część
PV_N = ("hepatic_portal_vein", "portal_vein", "right_branch_of_portal_vein", "left_branch_of_portal_vein")
HV_N = ("right_hepatic_vein", "middle_hepatic_vein", "left_hepatic_vein")
lines = {}  # osie potrzebne do torów, liczone przed scaleniem


def axis_line(o, n=8):
    Q = verts(o); c = centroid(Q)
    cov = Matrix(((0, 0, 0), (0, 0, 0), (0, 0, 0)))
    for p in Q:
        d = p - c
        for i in range(3):
            for j in range(3): cov[i][j] += d[i] * d[j]
    ax = Vector((0.3, 0.2, 1)).normalized()
    for _ in range(60): ax = (cov @ ax).normalized()
    ts = [(p - c).dot(ax) for p in Q]; a, b = min(ts), max(ts)
    bins = [[] for _ in range(n)]
    for p, t in zip(Q, ts): bins[min(n - 1, int((t - a) / (b - a + 1e-9) * n))].append(p)
    out = []
    for bb in bins:
        if len(bb) >= 6:
            cc = centroid(bb); out.append((cc, sum((p - cc).length for p in bb) / len(bb)))
    return out


for src in (V, B, GB):
    for n, o in src.items():
        lines[n] = axis_line(o)
parts = [
    join([V[n] for n in PV_N if n in V], "part_portal_vein"),
    join([V[n] for n in V if "artery" in n or n == "celiac_trunk"], "part_hepatic_artery"),
    join([V[n] for n in HV_N if n in V], "part_hepatic_veins"),
    join(list(GB.values()), "part_gallbladder"),
    join(list(B.values()), "part_bile_ducts"),
]
ALL = lobes + [p for p in parts if p]


def to_gl(p):
    q = p - CEN
    return [round(q.x, 5), round(q.z, 5), round(-q.y, 5)]


def chain(names, start=None):
    """Łączy osie kolejnych naczyń w jeden tor; każdy odcinek odwrócony tak, by zaczynał się przy końcu poprzedniego."""
    pts = []
    for n in names:
        seg = lines.get(n) or []
        if not seg: continue
        ref = pts[-1][0] if pts else start
        if ref is not None and (seg[0][0] - ref).length > (seg[-1][0] - ref).length: seg = seg[::-1]
        pts += seg
    return pts


liver_c = CEN
paths = {
    # żyła wrotna: od jelit (dół) do wnęki, potem gałęzie prawa i lewa
    "portal_R": chain(["hepatic_portal_vein", "portal_vein", "right_branch_of_portal_vein"], start=Vector((CEN.x, CEN.y, lo.z - 0.1))),
    "portal_L": chain(["hepatic_portal_vein", "portal_vein", "left_branch_of_portal_vein"], start=Vector((CEN.x, CEN.y, lo.z - 0.1))),
    "artery_R": chain(["celiac_trunk", "common_hepatic_artery", "proper_hepatic_artery", "right_hepatic_artery"], start=Vector((0.03, 0, 0.33))),
    "artery_L": chain(["celiac_trunk", "common_hepatic_artery", "proper_hepatic_artery", "left_hepatic_artery"], start=Vector((0.03, 0, 0.33))),
    # żyły wątrobowe: z wnętrza wątroby w górę do żyły głównej dolnej
    **{"hv_%s" % n.split("_")[0]: (lambda s: s if s[0][0].z < s[-1][0].z else s[::-1])(lines[n]) for n in HV_N if lines.get(n)},
    # żółć: przewody wątrobowe -> wspólny wątrobowy -> pęcherzykowy -> pęcherzyk; pęcherzyk -> pęcherzykowy -> żółciowy wspólny -> brodawka
    "bile_to_gb_R": chain(["right_hepatic_duct", "common_hepatic_duct", "cystic_duct", "gallbladder"]),
    "bile_to_gb_L": chain(["left_hepatic_duct", "common_hepatic_duct", "cystic_duct", "gallbladder"]),
    "bile_to_duod": chain(["gallbladder", "cystic_duct", "common_bile_duct", "hepatopancreatic_ampulla"]),
}
paths = {k: [{"p": to_gl(p), "r": round(r, 5)} for p, r in v] for k, v in paths.items() if len(v) >= 2}
LOG["paths"] = {k: len(v) for k, v in paths.items()}

# --- AO (Cycles) i przesunięcie do środka
for o in ALL:
    o.data.transform(Matrix.Translation(-CEN))
try:
    scene.render.engine = 'CYCLES'; scene.cycles.samples = 16; scene.cycles.device = 'CPU'
    scene.render.bake.target = 'VERTEX_COLORS'
    scene.world = bpy.data.worlds.new("w")
    m = bpy.data.materials.new("bake"); m.use_nodes = True
    for o in ALL:
        o.data.materials.clear(); o.data.materials.append(m)
        o.data.color_attributes.new("AO", 'BYTE_COLOR', 'POINT'); o.data.color_attributes.active_color = o.data.color_attributes["AO"]
    scene.world.light_settings.distance = 0.02
    for o in bpy.data.objects: o.select_set(o in ALL)
    bpy.context.view_layer.objects.active = ALL[0]
    t = time.time(); bpy.ops.object.bake(type='AO'); LOG["ao_bake_s"] = round(time.time() - t, 1)
except Exception as e:
    LOG["ao_error"] = str(e)
for o in ALL:
    o["atl_source"] = "hubmap"; o["atl_license"] = "CC BY 4.0 HuBMAP CCF"
for o in bpy.data.objects: o.select_set(o in ALL)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "watroba_raw.glb"), export_format='GLB', use_selection=True, export_extras=True,
                          export_apply=False, export_vertex_color='ACTIVE', export_copyright="HuBMAP CCF 3D Reference Object Library, CC BY 4.0")
LOG["tris"] = {o.name: len(o.data.polygons) for o in ALL}
gb_c = to_gl(centroid([v.co for v in bpy.data.objects["part_gallbladder"].data.vertices]) + CEN) if "part_gallbladder" in bpy.data.objects else None
with open(os.path.join(OUT, "watroba_paths.json"), "w") as f:
    json.dump({"units": "m", "frame": "glTF Y-up, rama ciala HuBMAP, srodek watroby = 0; z = do przodu ciala", "size": [round(x, 4) for x in (hi - lo)],
               "anchors": {"gallbladder": gb_c}, "paths": paths}, f)
LOG["build_s"] = round(time.time() - T0, 1)
with open(os.path.join(OUT, "watroba_log.json"), "w") as f:
    json.dump(LOG, f, indent=1, default=str)

if PREVIEW:
    cols = {"part_right_lobe": (0.55, 0.3, 0.25, 1), "part_left_lobe": (0.62, 0.38, 0.3, 1), "part_portal_vein": (0.3, 0.4, 0.85, 1), "part_hepatic_artery": (0.85, 0.2, 0.25, 1),
            "part_hepatic_veins": (0.2, 0.3, 0.7, 1), "part_gallbladder": (0.6, 0.7, 0.3, 1), "part_bile_ducts": (0.7, 0.8, 0.4, 1)}
    for o in ALL: o.color = cols.get(o.name, (1, 1, 1, 1))
    for name, pl in paths.items():
        cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 0.0012
        sp = cu.splines.new("POLY"); sp.points.add(len(pl) - 1)
        for i, q in enumerate(pl):
            x, y, z = q["p"]; sp.points[i].co = (x, -z, y, 1)
        ob = bpy.data.objects.new(name, cu); scene.collection.objects.link(ob); ob.color = (1, 1, 0, 1)
    scene.render.engine = 'BLENDER_WORKBENCH'; scene.display.shading.color_type = 'OBJECT'
    scene.display.shading.show_xray = True; scene.display.shading.xray_alpha = 0.35
    scene.render.resolution_x = 900; scene.render.resolution_y = 700
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); scene.collection.objects.link(cam); scene.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = 0.26; cam.location = (0, -0.6, 0); cam.rotation_euler = (math.radians(90), 0, 0)
    scene.render.filepath = os.path.join(OUT, "watroba_preview.png"); bpy.ops.render.render(write_still=True)
print("LIVERDONE", json.dumps(LOG, default=str)[:1500])
