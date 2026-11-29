/**
 * Gablota mózgu: SYNAPSA jako schemat-bryła obok mózgu (poza jego kadrem, ujęcie „Synapsa”), z przejściem
 * neuroprzekaźnika przez szczelinę i obracającą się cząsteczką (kulki i wiązania, CPK) nad synapsą; cząsteczki
 * zmieniają się kolejno co ok. 6 s (acetylocholina → noradrenalina → adrenalina), nad każdą jej nazwa (etykieta).
 * Geometria kolbki i kolca: public/models/synapse_hero.glb z aktu 9 filmu (CC0 1.0, geometria własna na danych PDB;
 * docs/ASSET_REGISTRY.json); plik aktu 9 bez zmian. Pęcherzyki, cząsteczki w szczelinie i receptory: schemat w kodzie.
 * Cykl (ruch poglądowy, zwolniony; liczby czasu nie są danymi): pęcherzyk dochodzi do błony → opróżnia się →
 * cząsteczki przechodzą przez szczelinę → receptory po drugiej stronie rozbłyskują → cząsteczki znikają.
 */
import * as THREE from 'three';
import type { OrganStage } from '../core/OrganStage';
import { createBallStick } from '../../molecules/ballStick';
import type { Molecule } from '../../molecules/zmatrix';

/** Położenie synapsy w ramie gabloty: po stronie -X (przekrój zdejmuje +X, a kula wyboru musi zostać). */
export const SYN_ORIGIN = new THREE.Vector3(-0.55, 0, 0);
const S = 0.07;              // skala modelu synapsy (jednostki modelu → m gabloty)
const MOL_SCALE = 0.0042;    // Å → m gabloty (cząsteczka ok. 4–5 cm, wyraźnie „bez skali”)
const CYCLE = 2.6;           // s
const N_NT = 22;             // cząsteczek na jedno opróżnienie pęcherzyka (poglądowo)
const MOL_SEC = 6;           // s na jedną cząsteczkę w cyklu
const LABEL_H = 0.0105, LABEL_W = LABEL_H * 512 / 112; // m; etykieta nazwy (512×112 px)

export function buildSynapse(stage: OrganStage, syn: THREE.Object3D, mols: Molecule[], colors: { pre: string; post: string; nt: string; ntGlow: string }) {
  syn.updateMatrixWorld(true);
  const place = new THREE.Matrix4().makeTranslation(SYN_ORIGIN.x, SYN_ORIGIN.y, SYN_ORIGIN.z).multiply(new THREE.Matrix4().makeScale(S, S, S));
  const lam = (c: string) => new THREE.MeshLambertMaterial({ color: c, flatShading: false });
  // przekrój synapsy (jak w podręczniku): przednia połowa kolbki i kolca zdjęta płaszczyzną z = środek, wnętrze widać
  const half = [new THREE.Plane(new THREE.Vector3(0, 0, -1), SYN_ORIGIN.z)];
  const take = (name: string) => {
    const m = syn.getObjectByName(name) as THREE.Mesh | null;
    if (!m?.isMesh) return null;
    const g = m.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    return g.applyMatrix4(m.matrixWorld).applyMatrix4(place);
  };
  const mats: THREE.Material[] = [];
  const add = (name: string, color: string) => {
    const g = take(name); if (!g) return null;
    const mat = lam(color); mat.clippingPlanes = half; mat.side = THREE.DoubleSide; mats.push(mat);
    return stage.addSchematic(g, 'synapse', mat);
  };
  add('Presynaptic_Bouton', colors.pre);
  add('Postsynaptic_Dendritic_Spine', colors.post);

  // szczelina: płaszczyzna x = ±0,1275 jednostek modelu (kolbka kończy się na -0,1275, kolec zaczyna na +0,1275)
  const xPre = -0.13, xPost = 0.13;
  const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(place);

  // receptory po stronie postsynaptycznej: 9 krótkich walców na błonie kolca (schemat)
  const recGeo = new THREE.CylinderGeometry(0.018 * S, 0.018 * S, 0.05 * S, 8).rotateZ(Math.PI / 2);
  const recMat = new THREE.MeshLambertMaterial({ color: colors.post, emissive: new THREE.Color(colors.ntGlow), emissiveIntensity: 0 });
  mats.push(recMat);
  const RECS: THREE.Vector3[] = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, r = i === 0 ? 0 : 0.19; RECS.push(new THREE.Vector3(xPost + 0.02, Math.cos(a) * r, Math.sin(a) * r)); }
  const rec = new THREE.InstancedMesh(recGeo, recMat, RECS.length);
  const m4 = new THREE.Matrix4();
  RECS.forEach((p, i) => rec.setMatrixAt(i, m4.makeTranslation(at(p.x, p.y, p.z))));
  rec.renderOrder = 7; rec.frustumCulled = false; stage.scene.add(rec);

  // pęcherzyki w kolbce (6) i cząsteczki w szczelinie
  const VES = [[-0.31, 0.12, 0.08], [-0.29, -0.11, 0.1], [-0.27, 0.04, -0.12], [-0.33, -0.04, -0.06], [-0.26, 0.15, -0.04], [-0.27, -0.15, -0.04]]
    .map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const vesGeo = new THREE.IcosahedronGeometry(0.044 * S, 2), vesMat = lam(colors.pre === colors.post ? '#ffffff' : new THREE.Color(colors.pre).lerp(new THREE.Color('#ffffff'), 0.45).getStyle());
  mats.push(vesMat);
  const ves = new THREE.InstancedMesh(vesGeo, vesMat, VES.length);
  ves.renderOrder = 8; ves.frustumCulled = false; stage.scene.add(ves);
  const ntGeo = new THREE.IcosahedronGeometry(0.015 * S, 1), ntMat = new THREE.MeshBasicMaterial({ color: colors.nt });
  mats.push(ntMat);
  const nt = new THREE.InstancedMesh(ntGeo, ntMat, N_NT);
  nt.renderOrder = 9; nt.frustumCulled = false; stage.scene.add(nt); // instancje daleko od początku geometrii
  // tory cząsteczek: od miejsca otwarcia pęcherzyka do kolejnych receptorów, lekko rozproszone
  const seeds = Array.from({ length: N_NT }, (_, i) => ({
    y0: (((i * 37) % 11) / 10 - 0.5) * 0.12, z0: (((i * 53) % 13) / 12 - 0.5) * 0.12,
    rec: RECS[i % RECS.length], wob: ((i * 29) % 17) / 17, lag: ((i * 7) % 10) / 10 * 0.12,
  }));

  // cząsteczki nad szczeliną (obrót, kolejno), nazwa nad każdą (etykieta, nie twierdzenie); kula wyboru niewidoczna
  const molPos = at(0, 0.62, 0);
  const balls = mols.map((mol) => {
    const b = createBallStick(mol, MOL_SCALE, { detail: 1, segments: 8 });
    b.group.position.copy(molPos); b.group.visible = false; stage.scene.add(b.group);
    return b;
  });
  const labels = mols.map((mol) => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 112;
    const g = cv.getContext('2d')!;
    g.fillStyle = 'rgba(7,11,20,0.78)'; g.beginPath(); g.roundRect(4, 4, 504, 104, 26); g.fill();
    g.fillStyle = '#f4f6ff'; g.font = '600 58px system-ui, "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(mol.namePl, 256, 58);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, toneMapped: false, depthWrite: false }));
    sp.scale.set(LABEL_W, LABEL_H, 1); sp.renderOrder = 10; sp.visible = false;
    stage.scene.add(sp); mats.push(sp.material);
    // promień cząsteczki w kadrze (najdalszy atom + kulka): etykieta stoi tuż obok, nie na niej
    const r = Math.max(...mol.atoms.map((a) => a.p.length())) * MOL_SCALE + 0.4 * MOL_SCALE;
    return { sp, tex, r };
  });
  const pickMat = new THREE.MeshBasicMaterial({ visible: false }); mats.push(pickMat);
  stage.addSchematic(new THREE.SphereGeometry(0.027, 12, 8).translate(molPos.x, molPos.y, molPos.z), 'neurotransmitter', pickMat);
  let only: number[] | null = null; // podzbiór cząsteczek w cyklu (krok lekcji) albo wszystkie

  let t = 0;
  // etykieta zawsze cała w kadrze (każda szerokość ekranu i telefon): z lewej od cząsteczki, a gdy się nie mieści,
  // z prawej, a gdy i tam nie (telefon), pod cząsteczką, przesunięta do kadru; nie nad nią, bo tam leżą przyciski gabloty
  const camR = new THREE.Vector3(), camU = new THREE.Vector3(), ndc = new THREE.Vector3(), cand = new THREE.Vector3();
  const LIM = 0.96;
  const fits = (c: THREE.Vector3, cam: THREE.Camera) => {
    for (const [dx, dy] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      ndc.copy(c).addScaledVector(camR, dx * LABEL_W / 2).addScaledVector(camU, dy * LABEL_H / 2).project(cam);
      if (Math.abs(ndc.x) > LIM || Math.abs(ndc.y) > LIM) return false;
    }
    return true;
  };
  const placeLabel = (sp: THREE.Sprite, r: number, cam: THREE.Camera) => {
    camR.set(1, 0, 0).applyQuaternion(cam.quaternion); camU.set(0, 1, 0).applyQuaternion(cam.quaternion);
    const side = r + LABEL_W / 2 + 0.003;
    for (const k of [-1, 1]) { cand.copy(molPos).addScaledVector(camR, k * side); if (fits(cand, cam)) { sp.position.copy(cand); return; } }
    cand.copy(molPos).addScaledVector(camU, -(r + LABEL_H / 2 + 0.002));
    // pod cząsteczką: przesuń w poziomie do kadru (krok po kroku ku środkowi ekranu)
    ndc.copy(cand).project(cam);
    const dir = ndc.x > 0 ? -1 : 1;
    for (let i = 0; i < 20 && !fits(cand, cam); i++) cand.addScaledVector(camR, dir * 0.004);
    sp.position.copy(cand);
  };
  const q = new THREE.Quaternion(), sc = new THREE.Vector3(), tmp = new THREE.Vector3(), camPos = new THREE.Vector3();
  const ease = (x: number) => x * x * (3 - 2 * x);
  const center = at(0, 0.34, 0);

  return {
    /** ujęcie „Synapsa”: szczelina w środku kadru, cząsteczka nad nią */
    shot: { az: 0, el: 6, dist: 0.42, target: [center.x, center.y, center.z] as [number, number, number] },
    step(dt: number, run: boolean, camera: THREE.Camera) {
      // poziom szczegółu: daleko (inne ujęcia gabloty) nic nie liczymy i nie rysujemy
      camera.getWorldPosition(camPos);
      const near = camPos.distanceTo(center) < 0.9;
      ves.visible = nt.visible = rec.visible = near;
      if (run) t += dt;
      // która cząsteczka: kolejno co MOL_SEC (wszystkie albo podzbiór kroku lekcji); wejście nowej skalą w 0,35 s
      const list = only ?? mols.map((_, i) => i);
      const cur = stage.reducedMotion ? list[0] : list[Math.floor(t / MOL_SEC) % list.length]; // ograniczony ruch: bez cyklu
      const inT = list.length < 2 ? 1 : Math.min(1, (t % MOL_SEC) / 0.35);
      balls.forEach((b, i) => {
        b.group.visible = near && i === cur;
        if (i === cur) { b.group.rotation.y = run ? t * 0.45 : 0.6; b.group.scale.setScalar(Math.max(0.001, ease(run ? inT : 1))); }
      });
      labels.forEach((l, i) => { l.sp.visible = near && i === cur; if (l.sp.visible) placeLabel(l.sp, l.r, camera); });
      if (!near) return;
      const c = run ? (t % CYCLE) / CYCLE : 0.44; // stopklatka: cząsteczki w połowie szczeliny
      // pęcherzyk 0 dochodzi do błony (0–0,25), opróżnia się (0,25–0,32), odtwarza na miejscu (0,8–1)
      VES.forEach((p, i) => {
        let pos = p, k = 1;
        if (i === 0) {
          const dock = tmp.set(xPre - 0.045, 0, 0);
          if (c < 0.25) pos = p.clone().lerp(dock, ease(c / 0.25));
          else if (c < 0.32) { pos = dock.clone(); k = 1 - (c - 0.25) / 0.07; }
          else if (c < 0.8) k = 0;
          else k = ease((c - 0.8) / 0.2);
        }
        const w = at(pos.x, pos.y, pos.z);
        ves.setMatrixAt(i, m4.compose(w, q, sc.setScalar(Math.max(0.001, k))));
      });
      ves.instanceMatrix.needsUpdate = true;
      // cząsteczki: wypływ (0,26), przejście przez szczelinę (do ok. 0,62), przy receptorach i zanik (do 0,8)
      let hit = 0;
      seeds.forEach((s, i) => {
        const u = (c - 0.26 - s.lag) / 0.36;
        if (u < 0 || c > 0.8) { nt.setMatrixAt(i, m4.makeScale(0, 0, 0)); return; }
        const v = Math.min(1, u);
        const x = THREE.MathUtils.lerp(xPre, s.rec.x - 0.02, ease(v));
        const y = THREE.MathUtils.lerp(s.y0, s.rec.y, ease(v)) + Math.sin((v + s.wob) * 9) * 0.012 * (1 - v);
        const z = THREE.MathUtils.lerp(s.z0, s.rec.z, ease(v)) + Math.cos((v + s.wob) * 7) * 0.012 * (1 - v);
        const fade = c > 0.68 ? 1 - (c - 0.68) / 0.12 : 1;
        if (v >= 1) hit++;
        nt.setMatrixAt(i, m4.compose(at(x, y, z), q, sc.setScalar(Math.max(0.001, fade))));
      });
      nt.instanceMatrix.needsUpdate = true;
      recMat.emissiveIntensity = Math.min(1, hit / 8) * (c < 0.8 ? 1 : 0) * 0.9;
    },
    /** podzbiór cząsteczek w cyklu (indeksy w `mols`) albo null = wszystkie */
    setMolecules(list: number[] | null) { only = list && list.length ? list : null; },
    dispose() { balls.forEach((b) => b.dispose()); labels.forEach((l) => l.tex.dispose()); mats.forEach((m) => m.dispose()); vesGeo.dispose(); ntGeo.dispose(); recGeo.dispose(); },
  };
}
