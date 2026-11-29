# Wspólne narzędzia eksportu gablot nerki i wątroby (M8b): z otwartych powierzchni HuBMAP robi ZAMKNIĘTE bryły
# (warunek zalania przekroju przez stencil). Tylko numpy i openvdb wbudowane w Blendera 5.2, bez dodatkowych pakietów.
#
# Metoda „domknięcie przez woksele”:
#   1. powierzchnie zrzucone na siatkę wokseli (próbki na trójkątach),
#   2. ściana pogrubiona o r (domyka szczeliny < 2r: brakujące trójkąty, dziury w „płachtach”),
#   3. zalanie z zewnątrz (flood fill od brzegu siatki) - co nieosiągalne, jest wnętrzem bryły,
#   4. bryła zwężona o r (powrót do kształtu), wygładzenie pola, izopowierzchnia openvdb.
# Wynik: szczelna siatka, kształt z danych HuBMAP (odchyłka rzędu rozmiaru woksela; wklęsłości < r zaokrąglone).
import numpy as np
import bpy, bmesh
from mathutils import Vector, Matrix, kdtree

try:
    import openvdb as vdb
except ImportError:  # pragma: no cover
    vdb = None


def mesh_tris(o):
    """Trójkąty obiektu (współrzędne świata) jako tablica (n, 3, 3)."""
    me = o.data
    me.calc_loop_triangles()
    co = np.empty(len(me.vertices) * 3, np.float64); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
    M = np.array(o.matrix_world, np.float64)
    co = co @ M[:3, :3].T + M[:3, 3]
    tri = np.empty(len(me.loop_triangles) * 3, np.int64); me.loop_triangles.foreach_get("vertices", tri)
    return co[tri.reshape(-1, 3)]


class Grid:
    def __init__(self, lo, hi, h, margin):
        self.h = h
        self.o = np.asarray(lo, np.float64) - margin
        self.n = np.ceil((np.asarray(hi) - np.asarray(lo) + 2 * margin) / h).astype(int) + 1

    def zeros(self):
        return np.zeros(tuple(self.n), bool)

    def raster(self, tris, out=None):
        """Zaznacza woksele przecięte powierzchnią (próbki barycentryczne gęściej niż pół woksela)."""
        g = self.zeros() if out is None else out
        if len(tris) == 0:
            return g
        e = np.maximum.reduce([np.linalg.norm(tris[:, 1] - tris[:, 0], axis=1), np.linalg.norm(tris[:, 2] - tris[:, 1], axis=1),
                               np.linalg.norm(tris[:, 0] - tris[:, 2], axis=1)])
        need = np.maximum(1, np.ceil(e / (0.45 * self.h)).astype(int))
        for N in np.unique(need):
            T = tris[need == N]
            ij = np.array([(i, j) for i in range(N + 1) for j in range(N + 1 - i)], np.float64) / N
            a, b = ij[:, 0], ij[:, 1]
            c = 1 - a - b
            P = (T[:, None, 0] * a[None, :, None] + T[:, None, 1] * b[None, :, None] + T[:, None, 2] * c[None, :, None]).reshape(-1, 3)
            I = np.floor((P - self.o) / self.h).astype(int)
            ok = np.all((I >= 0) & (I < self.n), axis=1)
            I = I[ok]
            g[I[:, 0], I[:, 1], I[:, 2]] = True
        return g


def dilate(m, r):
    """Pogrubienie o r wokseli (sąsiedztwo 6, powtórzone r razy: ośmiościan)."""
    m = m.copy()
    for _ in range(r):
        d = m.copy()
        d[1:] |= m[:-1]; d[:-1] |= m[1:]
        d[:, 1:] |= m[:, :-1]; d[:, :-1] |= m[:, 1:]
        d[:, :, 1:] |= m[:, :, :-1]; d[:, :, :-1] |= m[:, :, 1:]
        m = d
    return m


def flood_outside(free):
    """Woksele wolne osiągalne od brzegu siatki (zalanie z zewnątrz)."""
    out = np.zeros_like(free)
    out[0, :, :] = free[0]; out[-1] = free[-1]; out[:, 0] = free[:, 0]; out[:, -1] = free[:, -1]; out[:, :, 0] = free[:, :, 0]; out[:, :, -1] = free[:, :, -1]
    last = -1
    for _ in range(2000):
        for _ in range(8):
            d = out.copy()
            d[1:] |= out[:-1]; d[:-1] |= out[1:]
            d[:, 1:] |= out[:, :-1]; d[:, :-1] |= out[:, 1:]
            d[:, :, 1:] |= out[:, :, :-1]; d[:, :, :-1] |= out[:, :, 1:]
            out = d & free
        s = int(out.sum())
        if s == last:
            break
        last = s
    return out


def close_solid(wall, r):
    """Domknięta bryła z powierzchni: pogrubienie r, zalanie z zewnątrz, zwężenie r."""
    wd = dilate(wall, r)
    outside = flood_outside(~wd)
    solid = ~outside
    return ~dilate(~solid, r)


def blur(f, passes=2):
    f = f.astype(np.float32)
    for _ in range(passes):
        for ax in range(3):
            a = np.swapaxes(f, 0, ax)
            b = a.copy()
            b[1:-1] = (a[:-2] + a[1:-1] * 2 + a[2:]) * 0.25
            f = np.swapaxes(b, 0, ax)
    return np.ascontiguousarray(f)


def solid_to_object(grid, solid, name, blur_passes=2):
    """Izopowierzchnia 0,5 wygładzonego pola (openvdb) -> obiekt Blendera (trójkąty, świat)."""
    f = blur(solid, blur_passes)
    g = vdb.FloatGrid()
    g.copyFromArray(np.ascontiguousarray(f, np.float32))  # widok po swapaxes nie jest ciągły: openvdb czytałby źle
    pts, tris, quads = g.convertToPolygons(0.5)
    pts = np.asarray(pts, np.float64) * grid.h + grid.o
    faces = [tuple(t) for t in np.asarray(tris)] + [tuple(q) for q in np.asarray(quads)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(pts.tolist(), [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(me); bm.free()
    return o


def decimate(o, ratio=None, target=None, smooth_iters=0):
    bpy.context.view_layer.objects.active = o
    if smooth_iters:
        m = o.modifiers.new("sm", "LAPLACIANSMOOTH"); m.iterations = smooth_iters; m.lambda_factor = 0.5; m.use_volume_preserve = True
        bpy.ops.object.modifier_apply(modifier=m.name)
    n = len(o.data.polygons)
    if target:
        ratio = min(1.0, target / max(1, n))
    if ratio and ratio < 1:
        m = o.modifiers.new("dec", "DECIMATE"); m.ratio = ratio; m.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=m.name)
    return o


def closed_stats(o):
    bm = bmesh.new(); bm.from_mesh(o.data)
    b = sum(1 for e in bm.edges if e.is_boundary); nm = sum(1 for e in bm.edges if not e.is_manifold)
    vol = bm.calc_volume(); bm.free()
    return {"tris": len(o.data.polygons), "boundary": b, "nonmanifold": nm, "vol_cm3": round(abs(vol) * 1e6, 2)}


def nearest_label(o, sources):
    """Dla każdego wierzchołka `o`: etykieta najbliższego źródła. sources: [(etykieta, obiekt), ...]."""
    allp, lab = [], []
    for L, s in sources:
        for v in s.data.vertices:
            allp.append(s.matrix_world @ v.co); lab.append(L)
    kd = kdtree.KDTree(len(allp))
    for i, p in enumerate(allp):
        kd.insert(p, i)
    kd.balance()
    return [lab[kd.find(o.matrix_world @ v.co)[1]] for v in o.data.vertices]
