"""
Gablota MÓZGU (M8c): model z Z-Anatomy (CC BY-SA 4.0; kora: Brain for Blender / Brainder, A. M. Winkler, CC BY-SA 3.0,
w utworze zależnym CC BY-SA 4.0). Ten sam mózg co w widoku 3D planszy „mózg” i „nerwowy” (bez podmiany osobnika).

Uruchomienie (bez pobierania; Startup.blend NIE jest zapisywany):
  blender --background --disable-autoexec atlas_raw/z_anatomy/extracted/Z-Anatomy/Startup.blend ^
      --python blender/biomotion/export_brain.py -- public/atlas3d/_organs/mozg_gablota
Wynik: mozg_gablota.glb (poza Gitem) + paths.json (w Gicie): droga ruchowa (schemat), środki części, ramka.

Części (klucze jak pole `part` faktów mozg_gablota.role.*): płaty czołowy, ciemieniowy, skroniowy, potyliczny; zakręt
przedśrodkowy i zaśrodkowy (osobno); móżdżek; śródmózgowie, most, rdzeń przedłużony; wzgórze, podwzgórze; ciało modzelowate;
początek rdzenia kręgowego. Kora bez faktu (zakręt obręczy, wyspa, bruzdy międzypłatowe) = „cortex_other”, bez wyboru.
Węzły glTF: „part_<klucz>”. Układ: środek ramki mózgu w (0,0,0), metry, Y w górę (eksport glTF, jak za() w atlasie).
"""
import json
import os
import re
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "atlas"))
import atlas_lib as al  # noqa: E402  (blokada NC)

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(ARGS[0] if ARGS else os.path.join(HERE, "..", "..", "public", "atlas3d", "_organs", "mozg_gablota"))
os.makedirs(OUT, exist_ok=True)
NERV = "7: Nervous system & Sense organs"
Z_MIN = 1.535      # poniżej: rdzeń kręgowy (poza wyjątkiem spinal_cord)
Z_CORD = 1.445     # dolna granica pokazywanego odcinka rdzenia kręgowego

CEREB = (r"quadrangular lobule|semilunar lobule|^biventral lobule|^gracile lobule|^flocculus|^culmen|^declive|^folium|"
         r"^tuber of vermis|^pyramis|^uvula|^nodule|^lingula|^central lobule|^tonsil|^wing of central|^peduncle of flocculus")
RULES = [  # (klucz części, wzorzec nazwy bez .l/.r) – pierwsze dopasowanie wygrywa
    ("precentral_gyrus", r"^precentral gyrus$"),
    ("postcentral_gyrus", r"^postcentral gyrus$"),
    ("cerebellum", CEREB),
    ("midbrain", r"^midbrain$|^base of peduncle$|colliculus$"),
    ("pons", r"^pons$"),
    ("medulla", r"^medulla oblongata$|^olive$|^pyramid of medulla"),
    ("thalamus", r"^thalamus$"),
    ("hypothalamus", r"^hypothalamus$|^mamillary body$"),
    ("corpus_callosum", r"^corpus callosum$"),
    ("spinal_cord", r"^white matter of spinal cord$"),
]
LOBES = {"Frontal lobe": "frontal_lobe", "Parietal lobe": "parietal_lobe", "Temporal lobe": "temporal_lobe", "Occipital lobe": "occipital_lobe"}
OTHER_CORTEX = {"Limbic lobe", "Insula", "Interlobular sulci", "Fornicate gyrus", "Neo-cortex"}
BUDGET = {  # trójkąty (obie półkule razem)
    "frontal_lobe": 32000, "parietal_lobe": 20000, "temporal_lobe": 20000, "occipital_lobe": 12000, "precentral_gyrus": 9000,
    "postcentral_gyrus": 9000, "cortex_other": 16000, "cerebellum": 26000, "midbrain": 6000, "pons": 6000, "medulla": 5000,
    "thalamus": 3000, "hypothalamus": 2000, "corpus_callosum": 3000, "spinal_cord": 2500,
}


def base(n):
    n = re.sub(r"\.\d{3}$", "", n).strip()
    return n[:-2] if n.endswith((".l", ".r")) else n


def ancestors():
    """kolekcja -> zbiór jej nazwy i nazw kolekcji nadrzędnych"""
    parent = {}
    for c in bpy.data.collections:
        for ch in c.children:
            parent.setdefault(ch.name, set()).add(c.name)
    memo = {}

    def up(name):
        if name in memo:
            return memo[name]
        res = {name}
        memo[name] = res
        for p in parent.get(name, ()):
            res |= up(p)
        return res
    return up


def part_of(o, up):
    b = base(o.name).lower()
    for key, pat in RULES:
        if re.search(pat, b):
            return key
    cols = set()
    for c in o.users_collection:
        cols |= up(c.name)
    for cname, key in LOBES.items():
        if cname in cols:
            return key
    if cols & OTHER_CORTEX:
        return "cortex_other"
    return None


def world_mesh(o, dg):
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=False, depsgraph=dg)
    me.transform(o.matrix_world)
    if o.matrix_world.determinant() < 0:
        me.flip_normals()  # prawa półkula = lustrzana kopia lewej (skala ujemna)
    return me


def clip_below(me, zmin):
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, zmin), plane_no=(0, 0, 1), clear_inner=True)
    bm.to_mesh(me)
    bm.free()


def main():
    up = ancestors()
    dg = bpy.context.evaluated_depsgraph_get()
    col = bpy.data.collections.new("GABLOTA_MOZG")
    bpy.context.scene.collection.children.link(col)
    by_part, src_by_name = {}, {}
    for o in bpy.data.collections[NERV].all_objects:
        if o.type != "MESH" or not o.data.polygons:
            continue
        zs = [(o.matrix_world @ Vector(c)).z for c in o.bound_box]
        key = part_of(o, up)
        if key is None:
            continue
        if key != "spinal_cord" and (max(zs) <= Z_MIN or min(zs) < Z_MIN - 0.01):
            continue
        if al.is_nc(o):
            raise al.LicenseError(f"struktura NC w gablocie mózgu: {o.name}")
        me = world_mesh(o, dg)
        if key == "spinal_cord":
            clip_below(me, Z_CORD)
        ob = bpy.data.objects.new("src_" + o.name, me)
        col.objects.link(ob)
        by_part.setdefault(key, []).append(ob)
        src_by_name[o.name] = ob
    print("BRAIN_GAB parts", {k: len(v) for k, v in by_part.items()})

    # środek ramki = (0,0,0)
    allv = [v.co for obs in by_part.values() for ob in obs for v in ob.data.vertices]
    mn = Vector([min(v[i] for v in allv) for i in range(3)])
    mx = Vector([max(v[i] for v in allv) for i in range(3)])
    ctr = (mn + mx) / 2
    T = Matrix.Translation(-ctr)
    for obs in by_part.values():
        for ob in obs:
            ob.data.transform(T)

    def to_three(p):  # Blender Z-up -> glTF/three Y-up (jak za() w atlasie)
        p = Vector(p) - ctr
        return [round(p.x, 5), round(p.z, 5), round(-p.y, 5)]

    def verts(name):
        ob = src_by_name.get(name)
        return [v.co + ctr for v in ob.data.vertices] if ob else []

    def cen(pts):
        return sum(pts, Vector()) / max(1, len(pts))

    # ---- droga ruchowa (schemat): kora ruchowa → torebka wewnętrzna → konar → most → piramida → skrzyżowanie → rdzeń
    path = []
    pre = verts("Precentral gyrus.l")
    if pre:
        zs = sorted(v.z for v in pre)
        top = [v for v in pre if v.z >= zs[int(len(zs) * 0.92)]]
        path.append(cen(top))
    ic = verts("Internal capsule.l") if "Internal capsule.l" in src_by_name else []
    if not ic:  # torebka wewnętrzna nie jest częścią sceny: punkty z oryginału
        o = bpy.data.objects.get("Internal capsule.l")
        if o:
            me = world_mesh(o, dg)
            ic = [v.co.copy() for v in me.vertices]
            bpy.data.meshes.remove(me)
    if ic and path:
        ys = sorted(v.y for v in ic)
        post = [v for v in ic if v.y >= ys[len(ys) // 2]]
        c_ic = cen(post)
        path.append(path[0].lerp(c_ic, 0.5) + Vector((0.004, 0, 0)))  # wieniec promienisty
        path.append(c_ic)
    for name, sel in (("Base of peduncle.l", None), ("Pons.l", "front"), ("Pyramid of medulla oblongata.l", None)):
        vs = verts(name)
        if not vs:
            continue
        if sel == "front":
            ys = sorted(v.y for v in vs)
            vs = [v for v in vs if v.y <= ys[len(ys) // 4]]
        path.append(cen(vs))
    pyr = verts("Pyramid of medulla oblongata.l")
    if pyr:
        zb = min(v.z for v in pyr)
        last = path[-1]
        path.append(Vector((-0.002, last.y + 0.002, zb + 0.002)))  # skrzyżowanie piramid (na drugą stronę)
    cord = verts("White matter of spinal cord") or []
    side = [v for v in cord if v.x < -0.002 and v.z < Z_CORD + 0.02]
    if side:
        c = cen(side)
        path.append(Vector((c.x, c.y + 0.002, Z_CORD + 0.003)))
    centers = {k: to_three(cen([v.co + ctr for ob in obs for v in ob.data.vertices])) for k, obs in by_part.items()}

    # ---- scalenie, decymacja, nazwy węzłów
    out_objs = []
    for key, obs in by_part.items():
        bpy.ops.object.select_all(action="DESELECT")
        for ob in obs:
            ob.select_set(True)
        bpy.context.view_layer.objects.active = obs[0]
        if len(obs) > 1:
            bpy.ops.object.join()
        j = bpy.context.view_layer.objects.active
        j.name = "part_" + key
        tris = sum(len(p.vertices) - 2 for p in j.data.polygons)
        if tris > BUDGET[key]:
            d = j.modifiers.new("dec", "DECIMATE")
            d.ratio = BUDGET[key] / tris
            bpy.ops.object.modifier_apply(modifier=d.name)
        for p in j.data.polygons:
            p.use_smooth = True
        out_objs.append(j)
        print("BRAIN_GAB mesh", key, sum(len(p.vertices) - 2 for p in j.data.polygons))

    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.context.view_layer.objects:
        try:
            o.select_set(False)
        except RuntimeError:
            pass
    for j in out_objs:
        j.select_set(True)
    bpy.context.view_layer.objects.active = out_objs[0]
    glb = os.path.join(OUT, "mozg_gablota.glb")
    bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=True, export_apply=True, export_yup=True,
                              export_materials="NONE", export_texcoords=False, export_normals=True, export_extras=False,
                              export_copyright="Z-Anatomy (CC BY-SA 4.0); kora: Brain for Blender, A. M. Winkler, brainder.org, CC BY-SA 3.0; utwór zależny CC BY-SA 4.0")
    size = mx - mn
    with open(os.path.join(OUT, "paths.json"), "w", encoding="utf-8") as f:
        json.dump({
            "schemaVersion": 1,
            "frame": "środek ramki mózgu Z-Anatomy w (0,0,0), metry, Y w górę; przód = -Z (jak za() w atlasie)",
            "size": [round(size.x, 4), round(size.z, 4), round(size.y, 4)],
            "motorPath": [to_three(p) for p in path],
            "centers": centers,
            "license": "Z-Anatomy CC BY-SA 4.0; kora Brainder CC BY-SA 3.0 (utwór zależny CC BY-SA 4.0); droga ruchowa: schemat własny",
        }, f, ensure_ascii=False, indent=1)
    print("BRAIN_GAB done", glb, os.path.getsize(glb), "path pts", len(path))


main()
