# Nefron jako SCHEMAT-BRYŁA (M8b, decyzja użytkownika (g) i spór 2): rury 3D po krzywych, matowy materiał schematu,
# chip „schemat, bez skali” w aplikacji. Model własny (kod), bez zasobów zewnętrznych; licencja jak kod projektu.
# Kolejność odcinków według podręcznika: tętniczka doprowadzająca -> kłębuszek -> tętniczka odprowadzająca -> naczynia
# włosowate wokół kanalików; torebka kłębuszka -> kanalik kręty bliższy -> pętla -> kanalik kręty dalszy -> kanalik zbiorczy.
# Proporcje i długości „bez skali” (tylko topologia i kolejność są informacją).
# Układ współrzędnych: glTF (Y w górę: kora u góry, rdzeń w dół; Z do widza), jednostka m, wysokość schematu ok. 15 cm.
import bpy, bmesh, math
from mathutils import Vector

PART_IDS = {"glomerulus": 21, "bowman_capsule": 22, "tubules": 23, "collecting_duct": 24, "nephron_vessels": 25, "nephron_venule": 26}


def V(x, y, z=0.0):
    return Vector((x, y, z))


def b_of(p):  # glTF -> Blender (Z w górę)
    return Vector((p.x, -p.z, p.y))


def catmull(points, per=8):
    """Gładka krzywa przez punkty (Catmull-Rom), lista punktów."""
    P = [points[0]] + list(points) + [points[-1]]
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for s in range(per):
            t = s / per
            t2, t3 = t * t, t * t * t
            out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(points[-1])
    return out


def coil(base, turns, amp, ampz):
    """Kanalik kręty: oscylacja wokół łamanej bazowej (w płaszczyźnie i w głąb)."""
    pts = catmull(base, 16)
    L = [0.0]
    for i in range(1, len(pts)): L.append(L[-1] + (pts[i] - pts[i - 1]).length)
    out = []
    for i, p in enumerate(pts):
        a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]
        t = (b - a).normalized()
        n = Vector((-t.y, t.x, 0)).normalized()
        s = L[i] / L[-1]
        w = math.sin(math.pi * s) ** 0.5  # bez oscylacji na końcach (płynne połączenia)
        ph = 2 * math.pi * turns * s
        out.append(p + n * amp * w * math.sin(ph) + Vector((0, 0, ampz * w * math.cos(ph))))
    return out


def tube(name, pts, r, part, r_end=None):
    cu = bpy.data.curves.new(name, "CURVE"); cu.dimensions = "3D"
    cu.bevel_depth = r; cu.bevel_resolution = 3; cu.use_fill_caps = True; cu.resolution_u = 2
    sp = cu.splines.new("POLY"); sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        q = b_of(p); sp.points[i].co = (q.x, q.y, q.z, 1)
        if r_end is not None:
            sp.points[i].radius = 1 + (r_end / r - 1) * i / max(1, len(pts) - 1)
    ob = bpy.data.objects.new(name, cu); bpy.context.scene.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob)
    bpy.data.objects.remove(ob); bpy.data.curves.remove(cu)
    mo = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(mo)
    a = me.attributes.new("partId", "FLOAT", "POINT")
    for i in range(len(me.vertices)): a.data[i].value = PART_IDS[part]
    return mo


def capsule(name, center, r_out, thick, pole_v, pole_u):
    """Torebka kłębuszka: czasza o dwóch ścianach, otwór naczyniowy i moczowy, wycięcie od strony widza (schemat)."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=r_out, location=(0, 0, 0))
    o = bpy.context.active_object; o.name = name
    bm = bmesh.new(); bm.from_mesh(o.data)
    pv, pu = b_of(pole_v).normalized(), b_of(pole_u).normalized()
    kill = []
    for f in bm.faces:
        c = f.calc_center_median().normalized()
        if c.dot(pv) > math.cos(math.radians(34)) or c.dot(pu) > math.cos(math.radians(20)) or c.y < -0.35:  # Blender −Y = do widza
            kill.append(f)
    bmesh.ops.delete(bm, geom=kill, context="FACES")
    bm.to_mesh(o.data); bm.free()
    m = o.modifiers.new("solid", "SOLIDIFY"); m.thickness = thick; m.offset = -1
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=m.name)
    o.location = b_of(center); bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
    a = o.data.attributes.new("partId", "FLOAT", "POINT")
    for i in range(len(o.data.vertices)): a.data[i].value = PART_IDS["bowman_capsule"]
    return o


def build():
    """Buduje obiekty schematu nefronu; zwraca (obiekty, tory cząstek w glTF)."""
    G = V(-0.02, 0.035, 0)
    dv = V(-1, 0.55, 0).normalized()     # biegun naczyniowy
    du = V(0.55, -1, 0).normalized()     # biegun moczowy
    R_CAP = 0.0145
    objs = []
    # kłębuszek: kłębek naczyń włosowatych (krzywa Lissajous w kuli)
    glom = [G + V(math.sin(3 * t + 0.5), math.sin(4 * t), math.sin(5 * t + 1)) * 0.0082 for t in [i / 420 * 2 * math.pi for i in range(421)]]
    objs.append(tube("nephron_glomerulus", glom, 0.00105, "glomerulus"))
    objs.append(capsule("nephron_bowman", G, R_CAP, 0.0008, dv, du))
    # naczynia
    aff = catmull([V(-0.08, 0.052), V(-0.055, 0.05), V(-0.038, 0.044, 0.001), G + dv * 0.006 + V(0, -0.002)], 8)
    eff = catmull([G + dv * 0.006 + V(0, 0.003, 0.001), G + dv * 0.017 + V(0, 0.004, 0.003), G + V(0.004, R_CAP + 0.006, 0.006), V(0.006, 0.056, 0.0065)], 8)
    objs.append(tube("nephron_afferent", aff, 0.0019, "nephron_vessels"))
    objs.append(tube("nephron_efferent", eff, 0.0014, "nephron_vessels"))
    # kanaliki
    pct_base = [G + du * R_CAP, V(-0.004, 0.017), V(0.012, 0.024), V(0.017, 0.042), V(0.004, 0.05), V(0.012, 0.016), V(0.02, 0.006)]
    pct = coil(pct_base, 9, 0.0034, 0.0032)
    loop_d = catmull([V(0.02, 0.006), V(0.02, -0.02), V(0.02, -0.055)], 6)
    turn = [V(0.02 + 0.005 * (1 - math.cos(a)), -0.055 - 0.0055 * math.sin(a)) for a in [i / 10 * math.pi for i in range(1, 10)]]
    loop_a = catmull([V(0.03, -0.055), V(0.03, -0.02), V(0.03, 0.006)], 6)
    dct_base = [V(0.03, 0.006), V(0.024, 0.022), V(-0.004, 0.044, -0.004), V(0.01, 0.056), V(0.03, 0.052), V(0.047, 0.046)]
    dct = coil(dct_base, 5, 0.0026, 0.0024)
    tub = pct + loop_d[1:] + turn + loop_a + dct[1:]
    objs.append(tube("nephron_tubules", tub, 0.0021, "tubules"))
    cd = [V(0.05, 0.07), V(0.05, 0.046), V(0.05, 0.0), V(0.05, -0.05), V(0.05, -0.085)]
    objs.append(tube("nephron_collecting_duct", catmull(cd, 6), 0.0028, "collecting_duct", r_end=0.0036))
    # naczynia włosowate wokół kanalików: obok kanalika krętego bliższego i wzdłuż pętli, potem żyłka
    pt = [p + V(0.0, 0.0, 0.0062) for p in pct[::5]]
    vr = [V(0.0145, -0.01, 0.006), V(0.0145, -0.05, 0.006), V(0.025, -0.065, 0.006), V(0.0355, -0.05, 0.006), V(0.0355, 0.0, 0.006)]
    peri = catmull([eff[-1]] + pt + vr, 5)
    ven = catmull([peri[-1], V(0.033, 0.006, 0.008), V(0.005, 0.0, 0.009), V(-0.03, 0.004, 0.007), V(-0.08, 0.01, 0.004)], 8)
    objs.append(tube("nephron_peritubular", peri, 0.0011, "nephron_vessels"))
    objs.append(tube("nephron_venule", ven, 0.0017, "nephron_venule"))
    # jedna siatka na część, nazwa „part_<klucz>” (kontrakt gabloty)
    merged = []
    groups = {key: [o for o in objs if int(o.data.attributes["partId"].data[0].value) == PART_IDS[key]] for key in PART_IDS}
    for key, grp in groups.items():
        if not grp: continue
        for o in bpy.data.objects: o.select_set(o in grp)
        bpy.context.view_layer.objects.active = grp[0]
        if len(grp) > 1: bpy.ops.object.join()
        grp[0].name = "part_" + key; merged.append(grp[0])
    objs = merged
    for o in objs:
        o["atl_source"] = "schemat_wlasny"; o["atl_license"] = "schemat wlasny projektu (kod)"; o["schematic"] = True

    def P(pts, seg, r):
        return [{"p": [round(p.x, 5), round(p.y, 5), round(p.z, 5)], "r": r, "seg": seg} for p in pts]
    # krew: doprowadzająca -> kłębuszek (krwinki zostają w naczyniach) -> odprowadzająca -> włosowate -> żyłka
    blood = P(aff, "afferent", 0.0019) + P(glom[::6][:50], "glomerulus", 0.0011) + P(eff[1:], "efferent", 0.0014) + P(peri[1:], "peritubular", 0.0011) + P(ven[1:], "venule", 0.0017)
    # przesącz: z wnętrza kłębuszka przez przestrzeń torebki do kanalików i kanalika zbiorczego
    junction = cd[1]
    filt = P([G, G + du * 0.006, G + du * (R_CAP - 0.0015)], "capsule", 0.003) + P(tub, "tubule", 0.0018) + \
        P(catmull([junction, V(0.05, 0.0), V(0.05, -0.05), V(0.05, -0.085)], 6), "collecting", 0.0026)
    paths = {"blood": blood, "filtrate": filt}
    # resorpcja: krótkie przejścia z kanalika do naczynia włosowatego obok (część przesączu wraca do krwi)
    for k, i in enumerate(range(20, len(pct) - 20, max(1, (len(pct) - 40) // 6))):
        a = pct[i]
        b = min(peri, key=lambda q: (q - a).length)
        paths["reabsorb_%d" % k] = P([a, a.lerp(b, 0.5) + V(0, 0, 0.001), b], "reabsorb", 0.001)
    # filtracja: z naczyń kłębuszka do przestrzeni torebki (małe cząstki przechodzą)
    for k in range(6):
        a = glom[60 * k + 20]
        d = (a - G).normalized()
        paths["filter_%d" % k] = P([a, G + d * (R_CAP - 0.0022), G + du * (R_CAP - 0.0012)], "filter", 0.0012)
    anchors = {"glomerulus": list(G), "bowman_capsule": list(G + V(0, R_CAP + 0.002, 0)), "tubules": list(pct[len(pct) // 2]),
               "collecting_duct": [0.05, -0.03, 0.0], "loop": [0.025, -0.06, 0.0]}
    return objs, {"paths": paths, "parts": PART_IDS, "anchors": {k: [round(x, 5) for x in v] for k, v in anchors.items()},
                  "frame": "glTF Y-up; kora u gory, rdzen w dol; schemat bez skali"}
