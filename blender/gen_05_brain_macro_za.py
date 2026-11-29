"""
Mózg filmu (public/models/brain_macro.glb) z Z-Anatomy: kora Brainder + struktury podkorowe i pień
(decyzja użytkownika (m), 2026-11-26). Zastępuje dawną budowę z HuBMAP Allen_M_Brain v1.2 (licencja bez komercji).

Uruchomienie (bez pobierania czegokolwiek; Startup.blend NIE jest zapisywany):
  blender.exe --background --disable-autoexec atlas_raw/z_anatomy/extracted/Z-Anatomy/Startup.blend ^
      --python blender/gen_05_brain_macro_za.py

Licencja wyniku: CC BY-SA 4.0 (utwór zależny od Z-Anatomy, CC BY-SA 4.0; kora: Brain for Blender / Brainder,
A. M. Winkler, brainder.org, CC BY-SA 3.0; podstawa: BodyParts3D, DBCLS, CC BY-SA 2.1 JP).
Zmiany: wybór struktur, scalenie w regiony, decymacja, skalowanie do ramy filmu, schematyczne jądra
(jądro półleżące, VTA, miejsce sinawe, jądra szwu) jako elipsoidy w miejscach anatomicznych.

Zgodność z filmem (akty 2, 8, 10, 12): te same nazwy węzłów i materiałów co w poprzednim pliku, ta sama rama
(przód = -Y, góra = +Z w Blenderze; ramka ok. 1,52 x 1,87 x 1,63). Nazwy półkul zachowują POŁOŻENIE ze starego
pliku: Cortex_Hemisphere_R leży po stronie +X (to lewa półkula anatomiczna Z-Anatomy, „.l”), bo akt 8 przecina
właśnie półkulę +X (przekrój strzałkowy widziany z kamery po tej stronie).
"""
import os
import re
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
MODELS_DIR = os.path.join(ROOT_DIR, "public", "models")
for p in (SCRIPT_DIR, os.path.join(SCRIPT_DIR, "atlas")):
    if p not in sys.path:
        sys.path.insert(0, p)

import lib_bio_mesh as bio  # noqa: E402
import atlas_lib as al  # noqa: E402  (blokada NC: is_nc)

NERV = "7: Nervous system & Sense organs"
Z_MIN_BRAIN = 1.535  # poniżej: rdzeń kręgowy

# Rama starego pliku (zmierzona z brain_macro.glb sprzed przebudowy, współrzędne Blendera): środek i rozmiar ramki.
OLD_MIN = Vector((-0.7609, -0.9229, -0.8420))
OLD_MAX = Vector((0.7632, 0.9459, 0.7913))

SKIP = re.compile(
    r"eyeball|lacrimal|cornea|^iris|^lens|retina|sclera|cochlea|^vestibule|tympanic|auditory tube|vitreous|zonular|"
    r"tract|fasciculus|spinal|ganglion|ganglia|falx|tentorium|ventricle|aqueduct|choroid|"
    r"caudate|putamen|pallidus|lentiform|internal capsule|optic|stria|fossa|nucleus|auricle|"
    r"posterolateral|intermedio|central canal|olfactory|pituitary|hypophysis|pineal|nerve",
    re.I,
)
BUCKETS = [
    ("Motor_Cortex", r"^precentral gyrus$|^paracentral gyrus"),
    ("Hippocampus", r"^hippocampus$|parahippocampal"),
    ("Amygdala", r"^amygdaloid body$"),
    ("Thalamus", r"^thalamus$"),
    ("Hypothalamus", r"^hypothalamus$|^mamillary body$"),
    ("Cerebellum", r"quadrangular lobule|semilunar lobule|^biventral lobule|^gracile lobule|^flocculus|^culmen|^declive|"
                   r"^folium|^tuber of vermis|^pyramis|^uvula|^nodule|^lingula|^central lobule|^tonsil|^wing of central|"
                   r"^peduncle of flocculus"),
    ("Brainstem", r"^medulla oblongata$|^pons$|^olive$|^pyramid of medulla|^midbrain$|^base of peduncle$|colliculus$|"
                  r"^superior cerebellar peduncle$"),
    ("White_Matter_Tracts", r"^corpus callosum$|^fornix$|commissure$"),
    ("Prefrontal_Cortex", r"frontal|orbital|rectus|frontomarginal|frontopolar"),
]
CORTEX_COLS = {"Neo-cortex", "Telencephalon", "Limbic lobe", "Cerebrum", "Left cerebral hemisphere",
               "Right cerebal hemisphere", "Frontal lobe", "Parietal lobe", "Temporal lobe", "Occipital lobe",
               "Interlobular sulci", "Fornicate gyrus", "Occipitotemporal gyri", "Insula"}

# Budżety ścianek (2026-11-30, prośba użytkownika „wygładź”): przy 10 000 na półkulę zakręty kory były płaskimi
# płytkami; ok. 3× gęściej daje gładką korę przy ok. 125 tys. trójkątów całości (film pokazuje sam mózg, Low ≥ 50 FPS).
POLY_BUDGETS = {
    "Cortex_Hemisphere_L": 32000, "Cortex_Hemisphere_R": 32000, "Prefrontal_Cortex": 14000, "Motor_Cortex": 7000,
    "Cerebellum": 16000, "Brainstem": 7000, "White_Matter_Tracts": 5000, "Hippocampus": 3500, "Thalamus": 2500,
    "Amygdala": 1200, "Hypothalamus": 1500,
}

ATTRIBUTION = ("Kora mózgu: Brain for Blender, A. M. Winkler, brainder.org, CC BY-SA 3.0; w utworze zależnym CC BY-SA 4.0. "
               "Z-Anatomy (CC BY-SA 4.0), na podstawie BodyParts3D, DBCLS (CC BY-SA 2.1 JP). "
               "Zmiany: wybór i scalenie struktur, decymacja, skalowanie; jądra VTA, LC, szwu i półleżące schematyczne.")


def base_name(n):
    n = re.sub(r"\.\d{3}$", "", n).strip()
    return n[:-2] if n.endswith((".l", ".r")) else n


def bucket_of(o):
    b = base_name(o.name).lower()
    for key, pat in BUCKETS:
        if re.search(pat, b) and not (key == "Prefrontal_Cortex" and re.search(r"precentral|paracentral|subcentral", b)):
            return key
    if SKIP.search(b):
        return None
    if {c.name for c in o.users_collection} & CORTEX_COLS:
        return "Cortex"
    return None


def world_mesh(o, dg):
    """Kopia siatki (z modyfikatorami) w układzie świata; lustrzane kopie (skala ujemna) z odwróconymi ścianami."""
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=False, depsgraph=dg)
    me.transform(o.matrix_world)
    if o.matrix_world.determinant() < 0:
        me.flip_normals()
    return me


TARGET_NAMES = set(POLY_BUDGETS) | {"Nucleus_Accumbens", "VTA", "Locus_Coeruleus", "Raphe_Nuclei", "Brain_Macro_Root"}


def main():
    # nazwy węzłów wyniku muszą być dokładne (Blender dodałby „.001” przy kolizji z obiektem Z-Anatomy, np. „Hypothalamus”);
    # zmiana nazw tylko w pamięci, Startup.blend nie jest zapisywany
    for o in bpy.data.objects:
        if o.name in TARGET_NAMES:
            o.name = o.name + "_za_src"
    dg = bpy.context.evaluated_depsgraph_get()
    src_col = bpy.data.collections[NERV]
    cand = []
    for o in src_col.all_objects:
        if o.type != "MESH" or not o.data.polygons:
            continue
        zmax = max((o.matrix_world @ Vector(c)).z for c in o.bound_box)
        if zmax <= Z_MIN_BRAIN:
            continue
        cand.append(o)  # ucho wewnętrzne (NC) bywa wśród kandydatów; odpada w filtrze nazw, a wybrane sprawdza license_check niżej

    work = bio.ensure_collection("BIOGENESIS_Brain_ZA")
    picked = {}
    skipped = []
    for o in sorted(cand, key=lambda x: x.name):
        key = bucket_of(o)
        if key is None:
            skipped.append(o.name)
            continue
        if al.is_nc(o):
            raise al.LicenseError(f"struktura NC w mózgu filmu: {o.name}")
        zmin = min((o.matrix_world @ Vector(c)).z for c in o.bound_box)
        if zmin < Z_MIN_BRAIN - 0.01:  # sięga w dół do rdzenia/szyi (np. opony, długie drogi): poza mózgiem filmu
            skipped.append(o.name + f" (z_min {zmin:.3f})")
            print("BRAIN_ZA low", o.name, round(zmin, 3))
            continue
        me = world_mesh(o, dg)
        if key == "Cortex":
            cx = sum((v.co.x for v in me.vertices), 0.0) / max(1, len(me.vertices))
            key = "Cortex_Hemisphere_R" if cx > 0 else "Cortex_Hemisphere_L"  # położenie jak w starym pliku (+X = _R)
        ob = bpy.data.objects.new("za_" + o.name, me)
        work.objects.link(ob)
        picked.setdefault(key, []).append(ob)
    print("BRAIN_ZA picked", {k: len(v) for k, v in picked.items()})
    print("BRAIN_ZA skipped", len(skipped), skipped[:80])

    # rama: ramka całego mózgu Z-Anatomy -> ramka starego pliku (skala jednorodna, średnia z trzech osi)
    allv = [ob.matrix_world @ v.co for obs in picked.values() for ob in obs for v in ob.data.vertices]
    mn = Vector([min(v[i] for v in allv) for i in range(3)])
    mx = Vector([max(v[i] for v in allv) for i in range(3)])
    s = sum((OLD_MAX[i] - OLD_MIN[i]) / (mx[i] - mn[i]) for i in range(3)) / 3.0
    c_new, c_old = (mn + mx) / 2, (OLD_MIN + OLD_MAX) / 2
    M = Matrix.Translation(c_old) @ Matrix.Scale(s, 4) @ Matrix.Translation(-c_new)
    print("BRAIN_ZA frame: za_min", tuple(round(x, 4) for x in mn), "za_max", tuple(round(x, 4) for x in mx), "scale", round(s, 3))
    for obs in picked.values():
        for ob in obs:
            ob.data.transform(M)

    def to_frame(p):
        return M @ Vector(p)

    # punkty pomocnicze do jąder schematycznych (w układzie świata Z-Anatomy, przed M)
    def verts_of(name_re):
        out = []
        for o in cand:
            if re.search(name_re, o.name):
                me = world_mesh(o, dg)
                out += [v.co.copy() for v in me.vertices]
                bpy.data.meshes.remove(me)
        return out

    root = bio.create_empty("Brain_Macro_Root", (0.0, 0.0, 0.0), collection=work)
    root["source"] = ATTRIBUTION
    root["license"] = "CC BY-SA 4.0"

    mats = {
        "Cortex_Hemisphere_L": bio.make_pbr_material("Brain_Cortex_L", (0.76, 0.64, 0.62, 1.0), roughness=0.40, subsurface_weight=0.35),
        "Cortex_Hemisphere_R": bio.make_pbr_material("Brain_Cortex_R", (0.74, 0.62, 0.60, 1.0), roughness=0.38, subsurface_weight=0.35),
        "Prefrontal_Cortex": bio.make_pbr_material("Region_PFC", (0.34, 0.72, 0.86, 1.0), roughness=0.38, emission_color=(0.18, 0.78, 0.96, 1.0), emission_strength=0.22),
        "Motor_Cortex": bio.make_pbr_material("Region_MotorCortex", (0.86, 0.56, 0.34, 1.0), roughness=0.38, emission_color=(0.96, 0.56, 0.22, 1.0), emission_strength=0.22),
        "Hippocampus": bio.make_pbr_material("Region_Hippocampus", (0.96, 0.78, 0.28, 1.0), roughness=0.32, emission_color=(0.98, 0.80, 0.24, 1.0), emission_strength=0.45),
        "Amygdala": bio.make_pbr_material("Region_Amygdala", (0.92, 0.28, 0.44, 1.0), roughness=0.34, emission_color=(0.94, 0.26, 0.42, 1.0), emission_strength=0.42),
        "Thalamus": bio.make_pbr_material("Region_Thalamus", (0.64, 0.54, 0.76, 1.0), roughness=0.38, emission_color=(0.56, 0.44, 0.88, 1.0), emission_strength=0.24),
        "Hypothalamus": bio.make_pbr_material("Region_Hypothalamus", (0.24, 0.86, 0.60, 1.0), roughness=0.34, emission_color=(0.24, 0.88, 0.62, 1.0), emission_strength=0.42),
        "Cerebellum": bio.make_pbr_material("Region_Cerebellum", (0.68, 0.54, 0.58, 1.0), roughness=0.44, subsurface_weight=0.25),
        "Brainstem": bio.make_pbr_material("Region_Brainstem", (0.64, 0.66, 0.72, 1.0), roughness=0.44),
        "White_Matter_Tracts": bio.make_pbr_material("Brain_WhiteMatter", (0.92, 0.90, 0.86, 1.0), roughness=0.36),
    }
    for key, obs in picked.items():
        joined = bio.join_and_decimate(obs, key, mats[key], target_polys=POLY_BUDGETS[key], parent=root, collection=work, apply_world=False,
                                      weld=0.006)  # zszycie parceli kory po decymacji (jednostki ramy: ok. 0,6 mm anatomicznie)
        if joined and joined.data:
            joined.data.validate(verbose=False)
            print("BRAIN_ZA mesh", key, len(joined.data.polygons))

    # --- jądra schematyczne (rozmiary w jednostkach ramy jak w starym pliku) ---
    mm = s * 0.001  # 1 mm anatomiczny w jednostkach ramy
    sch = []

    # jądro półleżące: przednio-dolna część głowy jądra ogoniastego, przyśrodkowo-brzusznie
    for side, sgn in ((r"\.l$", 1), (r"\.r$", -1)):
        cv = verts_of(r"^Caudate nucleus" + side)
        ymin, ymax = min(v.y for v in cv), max(v.y for v in cv)
        head = [v for v in cv if v.y < ymin + 0.22 * (ymax - ymin)]
        head.sort(key=lambda v: v.z)
        low = head[: max(1, len(head) // 3)]
        c = sum(low, Vector()) / len(low) + Vector((sgn * 1.5e-3, 0.0, -3e-3))
        sch.append(("Nucleus_Accumbens", c, (5 * mm, 6 * mm, 4 * mm)))
    # VTA: grzbietowo od dołu międzykonarowego, przy linii pośrodkowej
    for side, sgn in ((r"\.l$", 1), (r"\.r$", -1)):
        fv = verts_of(r"^Interpeduncular fossa" + side)
        c = sum(fv, Vector()) / len(fv)
        sch.append(("VTA", Vector((sgn * 3e-3, c.y + 4e-3, c.z + 2e-3)), (3.5 * mm, 3.5 * mm, 3 * mm)))
    # miejsce sinawe: boczna część dna górnej (dziobowej) części komory czwartej
    v4 = verts_of(r"^Fourth ventricle")
    zs = sorted(v.z for v in v4)
    top = [v for v in v4 if v.z >= zs[int(len(zs) * 0.75)]]
    c4 = sum(top, Vector()) / len(top)
    for sgn in (1, -1):
        sch.append(("Locus_Coeruleus", Vector((sgn * 4e-3, c4.y - 2e-3, c4.z)), (2.6 * mm, 2.6 * mm, 4.2 * mm)))
    # jądra szwu: linia pośrodkowa nakrywki mostu i rdzenia przedłużonego
    pv = verts_of(r"^Pons\.(l|r)$")
    mv = verts_of(r"^Medulla oblongata\.(l|r)$")
    for vs, zf in ((pv, 0.5), (mv, 0.7)):
        ymin, ymax = min(v.y for v in vs), max(v.y for v in vs)
        zmin, zmax = min(v.z for v in vs), max(v.z for v in vs)
        sch.append(("Raphe_Nuclei", Vector((0.0, ymin + 0.62 * (ymax - ymin), zmin + zf * (zmax - zmin))), (2.6 * mm, 3 * mm, 5.5 * mm)))

    mat_s = {
        "Nucleus_Accumbens": bio.make_pbr_material("Region_NAcc", (0.96, 0.62, 0.18, 1.0), roughness=0.32, emission_color=(0.96, 0.64, 0.16, 1.0), emission_strength=0.45),
        "VTA": bio.make_pbr_material("Region_VTA", (0.98, 0.54, 0.16, 1.0), roughness=0.26, emission_color=(0.98, 0.52, 0.14, 1.0), emission_strength=0.9),
        "Locus_Coeruleus": bio.make_pbr_material("Region_LocusCoeruleus", (0.18, 0.88, 0.98, 1.0), roughness=0.26, emission_color=(0.18, 0.88, 0.98, 1.0), emission_strength=0.9),
        "Raphe_Nuclei": bio.make_pbr_material("Region_RapheNuclei", (0.42, 0.62, 0.98, 1.0), roughness=0.26, emission_color=(0.42, 0.62, 0.98, 1.0), emission_strength=0.85),
    }
    for name in mat_s:
        bm = bmesh.new()
        for n, c, r in sch:
            if n == name:
                bio.add_uv_sphere_to_bm(bm, tuple(to_frame(c)), r, u_seg=12, v_seg=8)
        ob = bio.finish_bmesh_object(name, bm, mat_s[name], parent=root, collection=work)
        ob["schematic"] = True
        print("BRAIN_ZA schematic", name, [tuple(round(x, 3) for x in to_frame(c)) for n, c, r in sch if n == name])

    out = os.path.join(MODELS_DIR, "brain_macro.glb")
    bio.export_hierarchy_glb(root, out, export_animations=False, apply_modifiers=True)
    print("BRAIN_ZA done", out)


main()
