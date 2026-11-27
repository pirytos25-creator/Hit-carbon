# Gablota nerki (M8b): nerka lewa HuBMAP (CC BY 4.0) z przekrojem BEZ „labiryntu”, tory krwi i moczu, AO w wierzchołkach.
# Geometria: wyłącznie HuBMAP VH_M_Kidney_L, VH_M_Ureter_L, VH_M_Blood_Vasculature_Kidney (CC BY 4.0, HuBMAP CCF;
# Browne i in. 2020). Zmiany: bryły domknięte przez woksele (organ_voxel.py), kolumny scalone z korą, moczowód skrócony,
# obrót do „pozycji podręcznikowej” (oś długa pionowo, płaszczyzna czołowa nerki do widza).
# Uruchomienie (przez slot): blender --background --factory-startup --python blender/biomotion/export_kidney.py -- <katalog wyjścia>
#   potem: gltf-transform quantize + meshopt -> nerka.glb (patrz docs/atlas_wizualizacja/M8b_RAPORT.md).
import bpy, bmesh, sys, os, math, json, time
import numpy as np
from mathutils import Vector, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import organ_voxel as ov  # noqa: E402
import nephron_schema as ns  # noqa: E402

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = ARGS[0] if ARGS else os.path.abspath("_assets")
PREVIEW = "--preview" in ARGS
os.makedirs(OUT, exist_ok=True)
RAW = os.environ.get("ATLAS_RAW", r"C:\Users\piryt\Desktop\Luźny Vibecoading\HIIt\atlas_raw")
HUB = os.path.join(RAW, "hubmap")
VOX = float(os.environ.get("KIDNEY_VOX", "0.0005"))  # 0,5 mm
T0 = time.time()
LOG = {"vox_m": VOX}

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


def pca_axes(P):
    c = centroid(P)
    cov = Matrix(((0, 0, 0), (0, 0, 0), (0, 0, 0)))
    for p in P:
        d = p - c
        for i in range(3):
            for j in range(3):
                cov[i][j] += d[i] * d[j]
    v = Vector((0, 0.3, 1)).normalized()
    for _ in range(80): v = (cov @ v).normalized()
    Mi = (cov + Matrix.Identity(3) * 1e-9).inverted()
    w = Vector((0.3, -0.5, 0.4)).normalized()
    for _ in range(80): w = (Mi @ w).normalized()
    return c, v, w


# ------------------------------------------------------------------ źródła
K = imp("VH_M_Kidney_L.glb")
U = imp("VH_M_Ureter_L.glb")
VA = imp("VH_M_Blood_Vasculature_Kidney.glb")
pelvis_c = centroid(verts(U["renal_pelvis_L"]))
hilum_c = centroid(verts(K["hilum_of_kidney_L"]))
# naczynia wybrane po bliskości wnęki (w pliku HuBMAP nazwy tętnic L/R są zamienione względem położenia)
def dist_to_hilum(o):
    return min((p - hilum_c).length for p in verts(o))
arts = sorted([o for n, o in VA.items() if "artery" in n], key=dist_to_hilum)
veins = sorted([o for n, o in VA.items() if "vein" in n], key=dist_to_hilum)
ART, VEIN = arts[0], veins[0]
LOG["vessels"] = {"artery": ART.name, "vein": VEIN.name, "uwaga": "wybór po bliskości wnęki nerki lewej"}
for o in arts[1:] + veins[1:]:
    bpy.data.objects.remove(o)

# ------------------------------------------------------------------ rama „podręcznikowa”
cortexP = verts(K["outer_cortex_of_kidney_L"])
_, MAJOR, MINOR = pca_axes(cortexP)
if MAJOR.z < 0: MAJOR = -MAJOR         # górny biegun do góry
if MINOR.y > 0: MINOR = -MINOR         # płaszczyzna czołowa nerki: normalna ku przodowi ciała (−Y Blendera)
MINOR = (MINOR - MAJOR * MINOR.dot(MAJOR)).normalized()
XK = MAJOR.cross(MINOR).normalized()
# Blender: X = XK, Y = −MINOR, Z = MAJOR  ->  glTF: Y = oś długa, Z = do widza
ROT = Matrix((XK, -MINOR, MAJOR))
kall = [p for o in K.values() for p in verts(o)]
loc = [ROT @ p for p in kall]
lo = Vector((min(p.x for p in loc), min(p.y for p in loc), min(p.z for p in loc)))
hi = Vector((max(p.x for p in loc), max(p.y for p in loc), max(p.z for p in loc)))
CEN_LOC = (lo + hi) / 2
XF = Matrix.Translation(-CEN_LOC) @ ROT.to_4x4()
LOG["frame"] = {"body_center_m": list(ROT.inverted() @ CEN_LOC), "major": list(MAJOR), "minor_anterior": list(MINOR)}
for o in list(K.values()) + list(U.values()) + [ART, VEIN]:
    o.data.transform(XF)
pelvis_c = XF @ pelvis_c
hilum_c = XF @ hilum_c
LOG["hilum_side_x"] = "minus" if hilum_c.x < 0 else "plus"

# moczowód: tylko odcinek do 5 cm poniżej dolnego bieguna (reszta to rura przez pół ciała)
kmin_z = (lo - CEN_LOC).z
bm = bmesh.new(); bm.from_mesh(U["ureter_L"].data)
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, kmin_z - 0.05), plane_no=(0, 0, -1), clear_outer=True)
bm.to_mesh(U["ureter_L"].data); bm.free()
# oś moczowodu: centra przekrojów poziomych (moczowód schodzi w dół)
_uz = sorted(verts(U["ureter_L"]), key=lambda p: p.z)
URETER_LINE = []
_zt = _uz[-1].z
for i in range(12):
    z1 = _zt - i * 0.005
    b = [p for p in _uz if z1 - 0.005 < p.z <= z1]
    if len(b) > 8:
        cc = centroid(b); URETER_LINE.append((cc, sum((p - cc).length for p in b) / len(b)))
# naczynia: do 4,5 cm od wnęki (aorta i żyła główna nie należą do gabloty)
for o in (ART, VEIN):
    bm = bmesh.new(); bm.from_mesh(o.data)
    far = [v for v in bm.verts if (v.co - hilum_c).length > 0.045]
    bmesh.ops.delete(bm, geom=far, context="VERTS")
    bm.to_mesh(o.data); bm.free()

# ------------------------------------------------------------------ bryły przez woksele
t = time.time()
par_src = [K[n] for n in K if any(k in n for k in ("cortex", "column", "capsule", "pyramid", "papilla"))]
pyr_src = [K[n] for n in K if "pyramid" in n or "papilla" in n]
col_src = [U[n] for n in U]  # miedniczka, kielichy, moczowód (odcinek)
allP = [p for o in par_src + col_src for p in verts(o)]
glo = Vector((min(p.x for p in allP), min(p.y for p in allP), min(p.z for p in allP)))
ghi = Vector((max(p.x for p in allP), max(p.y for p in allP), max(p.z for p in allP)))
G = ov.Grid(glo, ghi, VOX, 0.008)
LOG["grid"] = [int(x) for x in G.n]


def wall_of(objs):
    w = G.zeros()
    for o in objs:
        G.raster(ov.mesh_tris(o), w)
    return w


R_PAR = int(round(float(os.environ.get("KIDNEY_RPAR", "0.0025")) / VOX))  # 2,5 mm: domyka szczeliny między korą, kolumnami i piramidami; wnęka (ok. 2 cm) zostaje otwarta
R_PYR = int(round(0.0012 / VOX))
R_COL = int(round(0.0025 / VOX))
par = ov.close_solid(wall_of(par_src), R_PAR)
pyr = ov.close_solid(wall_of(pyr_src), R_PYR)
col = ov.close_solid(wall_of(col_src), R_COL)
HULL = ov.close_solid(wall_of(par_src), int(round(0.012 / VOX)))  # obrys nerki razem z zatoką (do torów)
pyr &= par                         # piramidy w miąższu
col &= ~ov.dilate(pyr, 1)         # kielichy obejmują brodawki: brodawka ma pierwszeństwo
LOG["voxel_s"] = round(time.time() - t, 1)

O_PAR = ov.decimate(ov.solid_to_object(G, par, "kidney_parenchyma"), target=60000, smooth_iters=4)
O_PYR = ov.decimate(ov.solid_to_object(G, pyr, "kidney_pyramids"), target=24000, smooth_iters=3)
O_COL = ov.decimate(ov.solid_to_object(G, col, "kidney_collecting"), target=20000, smooth_iters=3)
LOG["solids"] = {o.name: ov.closed_stats(o) for o in (O_PAR, O_PYR, O_COL)}
LOG["solids_note"] = "grupy: cortex | pyramids+papillae | pelvis+ureter (każda razem szczelna)"

# części do wyboru (partId) i ich źródła: brodawka vs piramida po najbliższym źródle; miedniczka vs moczowód tak samo
PART_IDS = {"cortex": 1, "renal_pyramids": 2, "renal_papillae": 3, "renal_pelvis": 4, "ureter": 5, "renal_artery": 6, "renal_vein": 7}
lab_pyr = ov.nearest_label(O_PYR, [("renal_papillae", K[n]) for n in K if "papilla" in n] + [("renal_pyramids", K[n]) for n in K if "pyramid" in n])
lab_col = ov.nearest_label(O_COL, [("renal_pelvis", U[n]) for n in U if "pelvis" in n or "calyx" in n] + [("ureter", U["ureter_L"])])


def split_by_label(o, labels, keys):
    """Dzieli szczelną bryłę na kawałki wg etykiet wierzchołków (twarz -> etykieta większości); razem dalej szczelne."""
    out = []
    for key in keys:
        me = o.data.copy(); bm = bmesh.new(); bm.from_mesh(me)
        bm.verts.ensure_lookup_table()
        kill = []
        for f in bm.faces:
            ls = [labels[v.index] for v in f.verts]
            if max(set(ls), key=ls.count) != key: kill.append(f)
        bmesh.ops.delete(bm, geom=kill, context="FACES")
        bm.to_mesh(me); bm.free()
        if len(me.polygons) == 0: continue
        ob = bpy.data.objects.new("part_" + key, me); scene.collection.objects.link(ob); out.append(ob)
    bpy.data.objects.remove(o)
    return out


O_PAR.name = "part_cortex"
PYR_PARTS = split_by_label(O_PYR, lab_pyr, ["renal_pyramids", "renal_papillae"])
COL_PARTS = split_by_label(O_COL, lab_col, ["renal_pelvis", "ureter"])
ART.name, VEIN.name = "part_renal_artery", "part_renal_vein"
for n in list(K) + list(U):
    bpy.data.objects.remove(K.pop(n) if n in K else U.pop(n))

# ------------------------------------------------------------------ płaszczyzna przekroju: czołowa, przez miedniczkę
CUT_Z = round(-pelvis_c.y, 5)  # glTF z = −(Blender y)
LOG["cut_z_gl"] = CUT_Z


def to_gl(p):
    return [round(p.x, 5), round(p.z, 5), round(-p.y, 5)]


# ------------------------------------------------------------------ tory (centra przekrojów z geometrii)
def tube_centerline(o, start_near, n=10):
    P = verts(o)
    c, ax, _ = pca_axes(P)
    ts = [(p - c).dot(ax) for p in P]
    lo_, hi_ = min(ts), max(ts)
    bins = [[] for _ in range(n)]
    for p, tt in zip(P, ts):
        bins[min(n - 1, int((tt - lo_) / (hi_ - lo_ + 1e-9) * n))].append(p)
    pts = []
    for b in bins:
        if len(b) < 6: continue
        cc = centroid(b); r = sum((p - cc).length for p in b) / len(b)
        pts.append((cc, r))
    if (pts[0][0] - start_near).length > (pts[-1][0] - start_near).length:
        pts = pts[::-1]
    return pts


art_line = tube_centerline(ART, hilum_c)
art_line = art_line[::-1]  # tube_centerline zaczyna przy wnęce; krew płynie od aorty do wnęki
vein_line = tube_centerline(VEIN, hilum_c)  # od wnęki do żyły głównej

# --- tory na powierzchni przekroju (z wokseli): krew wnęka -> kolumna -> kora, mocz brodawka -> kielich -> miedniczka
import collections
J0 = int(round((-CUT_Z - G.o[1]) / G.h))
S_PAR, S_PYR, S_COL = par[:, J0, :], pyr[:, J0, :], col[:, J0, :]
hull = HULL[:, J0, :]
NX, NZ = S_PAR.shape
def ij_of(p):
    return (int(round((p.x - G.o[0]) / G.h)), int(round((p.z - G.o[2]) / G.h)))
def p_of(i, k, lift=0.0006):
    # punkt na płaszczyźnie przekroju, minimalnie przed nią (cząstki rysowane na zalaniu; płaszczyzna tnie z > cut)
    return Vector((G.o[0] + i * G.h, -CUT_Z - lift, G.o[2] + k * G.h))
def bfs(starts, allowed, goal, cost=None):
    """Najkrótsza droga po pikselach przekroju (Dijkstra; cost[i,k] = koszt wejścia, domyślnie 1)."""
    import heapq
    best = {s: 0.0 for s in starts}; prev = {s: None for s in starts}
    h = [(0.0, s) for s in starts]
    while h:
        d0, c = heapq.heappop(h)
        if d0 > best.get(c, 1e18): continue
        if goal(c):
            out = []
            while c is not None: out.append(c); c = prev[c]
            return out[::-1]
        i, k = c
        for di, dk in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            n = (i + di, k + dk)
            if not (0 <= n[0] < NX and 0 <= n[1] < NZ) or not allowed[n]: continue
            nd = d0 + (1.4142 if di and dk else 1.0) * (1.0 if cost is None else float(cost[n]))
            if nd < best.get(n, 1e18):
                best[n] = nd; prev[n] = c; heapq.heappush(h, (nd, n))
    return None
def smooth2(path, w=6, step=6):
    pts = [Vector((i, k)) for i, k in path]
    sm = []
    for a in range(len(pts)):
        lo_, hi_ = max(0, a - w), min(len(pts), a + w + 1)
        sm.append(sum(pts[lo_:hi_], Vector((0, 0))) / (hi_ - lo_))
    return sm[::step] + [sm[-1]]
# odległość od brzegu nerki (w pikselach) -> cele w połowie grubości kory
outside2 = ~hull
dist = np.full(S_PAR.shape, 9999, np.int32); dq = collections.deque()
for i in range(NX):
    for k in range(NZ):
        if outside2[i, k]: dist[i, k] = 0; dq.append((i, k))
while dq:
    i, k = dq.popleft()
    for di, dk in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        n = (i + di, k + dk)
        if 0 <= n[0] < NX and 0 <= n[1] < NZ and dist[n] > dist[i, k] + 1:
            dist[n] = dist[i, k] + 1; dq.append(n)
cortex_mid = int(round(0.003 / VOX))
near_pyr = ov.dilate(S_PYR[:, None, :], 3)[:, 0, :]
blood_cost = np.where(S_PAR, 1.0, 2.5) + np.where(near_pyr, 3.0, 0.0) + np.where(dist < int(round(0.0055 / VOX)), 8.0, 0.0)
entry = ij_of(art_line[-1][0])
allowed_blood = hull & ~S_PYR & ~S_COL
# start: najbliższy dozwolony piksel do końca tętnicy
cand = [(abs(i - entry[0]) + abs(k - entry[1]), (i, k)) for i in range(NX) for k in range(NZ) if allowed_blood[i, k]]
start = min(cand)[1]
cx, cz = np.argwhere(S_PAR).mean(axis=0)
# koszt: zatoka (poza miąższem) droższa, brzeg piramidy droższy -> tor biegnie środkiem kolumn (jak tętnice międzypłatowe)
branches = []
for ang in (-70, -35, 0, 35, 70, 110, -110):
    a = math.radians(ang)
    d = Vector((math.cos(a), math.sin(a)))
    if (entry[0] - cx) > 0: d.x = -d.x   # gałęzie w stronę wypukłego brzegu (od wnęki)
    def goal(c, d=d):
        if dist[c] != cortex_mid or not S_PAR[c]: return False
        v = Vector((c[0] - cx, c[1] - cz)).normalized()
        return v.dot(d) > 0.97
    pth = bfs([start], allowed_blood, goal, cost=blood_cost)
    if pth and len(pth) > 10:
        branches.append(smooth2(pth))
blood_paths = {}
for bi, br in enumerate(branches):
    pts3 = [p_of(v.x, v.y) for v in br]
    blood_paths["blood_in_%d" % bi] = [{"p": to_gl(p), "r": round(r, 5), "seg": "artery"} for p, r in art_line] +         [{"p": to_gl(p), "r": 0.0012, "seg": "intrarenal"} for p in pts3]
    blood_paths["blood_out_%d" % bi] = [{"p": to_gl(p), "r": 0.0014, "seg": "intrarenal"} for p in pts3[::-1]] +         [{"p": to_gl(p), "r": round(r, 5), "seg": "vein"} for p, r in vein_line]
# mocz: od każdej brodawki przeciętej płaszczyzną (styk piramida-kielich) do ujścia moczowodu
ureter_top = ij_of(URETER_LINE[0][0])
allowed_urine = S_COL | ov.dilate(S_COL[:, None, :], 1)[:, 0, :]
tips = [(i, k) for i in range(NX) for k in range(NZ) if S_COL[i, k] and S_PYR[max(0, i - 2):i + 3, max(0, k - 2):k + 3].any()]
clusters = []
for t in tips:
    for c in clusters:
        if abs(c[0][0] - t[0]) + abs(c[0][1] - t[1]) < int(0.006 / VOX): c.append(t); break
    else: clusters.append([t])
urine_paths = {}
for ci, c in enumerate(clusters):
    pth = bfs([c[0]], allowed_urine | S_COL, lambda q: abs(q[0] - ureter_top[0]) + abs(q[1] - ureter_top[1]) < 4)
    if not pth or len(pth) < 8: continue
    pts3 = [p_of(v.x, v.y) for v in smooth2(pth, 4, 4)]
    urine_paths["urine_%d" % ci] = [{"p": to_gl(p), "r": 0.0012, "seg": "calyx"} for p in pts3] +         [{"p": to_gl(p), "r": round(r, 5), "seg": "ureter"} for p, r in URETER_LINE]
paths = {**blood_paths, **urine_paths}
# kotwica nefronu: koniec gałęzi krwi najbliżej wypukłego brzegu (kora)
if branches:
    br = branches[len(branches) // 2]
    NEPHRON_ANCHOR = to_gl(p_of(br[-1].x, br[-1].y))
else:
    NEPHRON_ANCHOR = None
if PREVIEW:  # maska przekroju z torami (diagnostyka)
    img = np.zeros((NZ, NX, 3), np.uint8)
    img[..., 1] = (S_PAR.T * 120); img[..., 0] = (S_PYR.T * 220); img[..., 2] = (S_COL.T * 220) + (hull.T * 40)
    for br in branches:
        for v in br: img[int(v.y), int(v.x)] = 255
    with open(os.path.join(OUT, "slice.ppm"), "wb") as f:
        f.write(b"P6 %d %d 255\n" % (NX, NZ)); f.write(img[::-1].tobytes())
LOG["blood_branches"] = len(branches); LOG["urine_paths"] = len(urine_paths)
LOG["paths"] = {k: len(v) for k, v in paths.items()}

# ------------------------------------------------------------------ AO do koloru wierzchołków (Cycles)
ALL = [O_PAR] + PYR_PARTS + COL_PARTS + [ART, VEIN]
try:
    scene.render.engine = 'CYCLES'; scene.cycles.samples = 16; scene.cycles.device = 'CPU'
    scene.render.bake.target = 'VERTEX_COLORS'
    w = bpy.data.worlds.new("w"); scene.world = w
    m = bpy.data.materials.new("bake"); m.use_nodes = True
    for o in ALL:
        o.data.materials.clear(); o.data.materials.append(m)
        if "AO" not in o.data.color_attributes:
            o.data.color_attributes.new("AO", 'BYTE_COLOR', 'POINT')
        o.data.color_attributes.active_color = o.data.color_attributes["AO"]
    scene.world.light_settings.distance = 0.015
    for o in bpy.data.objects: o.select_set(False)
    for o in ALL: o.select_set(True)
    bpy.context.view_layer.objects.active = ALL[0]
    t = time.time(); bpy.ops.object.bake(type='AO'); LOG["ao_bake_s"] = round(time.time() - t, 1)
except Exception as e:
    LOG["ao_error"] = str(e)

# ------------------------------------------------------------------ eksport
for o in ALL:
    o["atl_source"] = "hubmap"; o["atl_license"] = "CC BY 4.0 HuBMAP CCF"
for o in bpy.data.objects: o.select_set(o in ALL)
glb = os.path.join(OUT, "nerka_raw.glb")
kw = dict(filepath=glb, export_format='GLB', use_selection=True, export_extras=True, export_apply=False,
          export_attributes=True, export_copyright="HuBMAP CCF 3D Reference Object Library, CC BY 4.0")
for extra in ({"export_vertex_color": 'ACTIVE'}, {"export_colors": True}, {}):
    try:
        bpy.ops.export_scene.gltf(**kw, **extra); LOG["export_kw"] = list(extra); break
    except TypeError:
        continue
LOG["tris"] = sum(len(o.data.polygons) for o in ALL)

# ------------------------------------------------------------------ nefron: schemat-bryła (osobny plik, licencja kodu projektu)
NEPH, NEPH_INFO = ns.build()
for o in bpy.data.objects: o.select_set(o in NEPH)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, "nefron_raw.glb"), export_format='GLB', use_selection=True, export_extras=True,
                          export_apply=True, export_attributes=True)
LOG["nephron_tris"] = sum(len(o.data.polygons) for o in NEPH)
LOG["build_s"] = round(time.time() - T0, 1)
with open(os.path.join(OUT, "nerka_paths.json"), "w") as f:
    json.dump({"units": "m", "frame": "glTF Y-up; os dluga nerki = Y, plaszczyzna czolowa nerki = XY, z do widza; srodek = 0",
               "cut": {"z": CUT_Z}, "parts": PART_IDS, "paths": paths, "nephronAnchor": NEPHRON_ANCHOR, "nephron": NEPH_INFO}, f)

# ------------------------------------------------------------------ podgląd: przekrój wypełniony (bisekcja + zalanie), Workbench
if PREVIEW:
    cols = {"part_cortex": (0.62, 0.36, 0.32, 1), "part_renal_pyramids": (0.40, 0.16, 0.20, 1), "part_renal_papillae": (0.5, 0.2, 0.3, 1),
            "part_renal_pelvis": (0.93, 0.83, 0.45, 1), "part_ureter": (0.93, 0.83, 0.45, 1), "part_renal_artery": (0.85, 0.2, 0.25, 1), "part_renal_vein": (0.24, 0.43, 0.85, 1)}
    for o in ALL:
        o.color = cols[o.name]
        bm = bmesh.new(); bm.from_mesh(o.data)
        dz = 0.0006 if "pyram" in o.name or "papil" in o.name else 0.0003 if "pelvis" in o.name or "ureter" in o.name else 0  # podgląd: kolejność zalania jak stencil w aplikacji
        r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, -CUT_Z - dz, 0), plane_no=(0, -1, 0), clear_outer=True)
        edges = [e for e in r["geom_cut"] if isinstance(e, bmesh.types.BMEdge)]
        if "artery" not in o.name and "vein" not in o.name:
            try: bmesh.ops.holes_fill(bm, edges=edges, sides=0)
            except Exception: pass
        bm.to_mesh(o.data); bm.free()
    for name, pl in paths.items():
        cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 0.0006
        sp = cu.splines.new("POLY"); sp.points.add(len(pl) - 1)
        for i, q in enumerate(pl):
            x, y, z = q["p"]; sp.points[i].co = (x, -z - 0.001, y, 1)
        ob = bpy.data.objects.new(name, cu); scene.collection.objects.link(ob)
        ob.color = (1, 0.2, 0.2, 1) if name.startswith("blood_in") else (0.3, 0.5, 1, 1) if name.startswith("blood_out") else (0.2, 0.9, 0.9, 1)
    scene.render.engine = 'BLENDER_WORKBENCH'; scene.display.shading.color_type = 'OBJECT'; scene.display.shading.light = 'STUDIO'
    scene.display.shading.show_cavity = True
    scene.render.resolution_x = 900; scene.render.resolution_y = 1000
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); scene.collection.objects.link(cam); scene.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = 0.15
    cam.location = (0, -0.5, 0); cam.rotation_euler = (math.radians(90), 0, 0)
    for o in NEPH: o.hide_render = True
    scene.render.filepath = os.path.join(OUT, "nerka_preview.png"); bpy.ops.render.render(write_still=True)
    # podgląd nefronu (z lekkiego skosu, żeby było widać głębię)
    ncol = {21: (0.95, 0.45, 0.5, 1), 22: (0.75, 0.82, 0.86, 1), 23: (0.53, 0.67, 0.71, 1), 24: (0.35, 0.55, 0.62, 1), 25: (0.85, 0.35, 0.4, 1), 26: (0.4, 0.5, 0.9, 1)}
    for o in bpy.data.objects:
        o.hide_render = o not in NEPH
    for o in NEPH:
        o.color = ncol[int(o.data.attributes["partId"].data[0].value)]
    cam.data.ortho_scale = 0.17; cam.location = (0.11, -0.5, 0.0); cam.rotation_euler = (math.radians(90), 0, math.radians(12))
    cam.location = (-0.012 + 0.5 * math.sin(math.radians(12)), -0.5 * math.cos(math.radians(12)), -0.005)
    scene.render.filepath = os.path.join(OUT, "nefron_preview.png"); bpy.ops.render.render(write_still=True)

with open(os.path.join(OUT, "nerka_log.json"), "w") as f:
    json.dump(LOG, f, indent=1, default=str)
print("KIDNEYDONE", json.dumps(LOG, default=str)[:2000])
