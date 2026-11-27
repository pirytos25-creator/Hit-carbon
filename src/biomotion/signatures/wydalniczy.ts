/**
 * Wyróżnik FILTR (układ moczowy), wtyczka 3D. Kontrakt: ./contract.ts (KONTRAKT_WYROZNIKA.md §4),
 * specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W7, reguła i fakty: ./wydalniczy_rules.ts (wspólne z 2D).
 *
 * Widok ciała (tory artery_kidney_R/L): KRWINKI 3D (profil Evansa–Funga, promień 4 mm, czyli powiększone ok. 1000×,
 *   chip „powiększone”) płyną z aorty tętnicami nerkowymi do obu nerek. Prędkość stała i poglądowa (cały tor w
 *   RBC_TRAVEL_S, z pulsem serca BioClock), GĘSTOŚĆ = przepływ krwi przez nerki z faktu (spoczynek 100%, sprint 70%).
 * Zbliżenie (nefron, schemat w ramce „staging”): krwinki dopływają do kłębuszka (d_blood_in, ta sama gęstość),
 *   a KROPLE PRZESĄCZU (kropla z shapes.ts, urinary.light) płyną kanalikiem i prawie wszystkie wracają do krwi;
 *   1 z FILTRATE_CYCLE spływa kanalikiem zbiorczym dalej jako mocz.
 *
 * Widoczność (wnioski M6 §0, pkt 2 i 4): cząstki są przesunięte w stronę kamery o promień naczynia (jak „koralik”),
 * więc nie giną w nieprzezroczystej ścianie tętnicy, żyły nerkowej ani kanalika i nie prześwitują od tyłu.
 * Przesunięcie liczy się co klatkę z kierunku kamery (pozycja siatki instancji), bez przebudowy torów.
 *
 * Budżet: Low 160 krwinek w ciele (≤ 200) i ≤ 100 cząstek w zbliżeniu (Lambert, nieprzezroczyste, LOD krwinki z tierParams),
 * High ≤ 800 / ≤ 400 (Standard). Bez półprzezroczystości na żadnym poziomie.
 * Test zmiennej: przy zmianie state01 zmienia się tylko liczba widocznych krwinek (mesh.count). Pauza / reduced motion:
 * stopklatka (krwinki stoją, krople zatrzymane w drodze powrotnej).
 */
import * as THREE from 'three';
import type { CreateSignature3D, Signature3DFrame, Signature3DHandle, SignaturePath } from './contract';
import { FlowParticles } from '../particles/FlowParticles';
import { createDropletGeometry, createErythrocyteGeometry } from '../particles/shapes';
import { createBioFrame } from '../frame';
import {
  FILTRATE_CYCLE,
  FILTRATE_TRACK,
  FILTRATE_TRAVEL_S,
  RBC_TRACKS,
  RBC_TRAVEL_S,
  RETURN_TRACK,
  ROUTE_TRAVEL_S,
  URINE_TRACK,
  keep,
  rbcDensity,
  toUrine,
} from './wydalniczy_rules';

/** promień krwinki w ciele (m) i w schemacie nefronu (jednostki ramki „staging”: tętniczka ma promień ok. 0,036) */
const RBC_R_BODY = 0.004;
const RBC_R_NEPHRON = 0.022;
const DROP_R = 0.02;
/** przesunięcie w stronę kamery: ok. promień naczynia przed cząstką (aorta ok. 10 mm; kanalik zbiorczy ok. 0,066) */
const OFFSET_BODY = 0.012;
const OFFSET_NEPHRON = 0.09;
const SPREAD_BODY = 0.0022; // rozrzut od osi toru (≈ 0,7 promienia tętnicy nerkowej)
const SPREAD_NEPHRON = 0.014;
const STILL_T = 0.37; // stopklatka kropli (ułamek drogi)

const isNephron = (id: string) => id.startsWith('d_');

interface CellTrack {
  id: string;
  fp: FlowParticles;
  mat: THREE.Material;
  pool: number;
  center: THREE.Vector3;
  offset: number;
}
interface Route { pts: THREE.Vector3[]; cum: Float32Array; len: number; split: number }

function route(pts: THREE.Vector3[], split: number): Route {
  const cum = new Float32Array(pts.length);
  for (let i = 1; i < pts.length; i++) cum[i] = cum[i - 1] + pts[i].distanceTo(pts[i - 1]);
  return { pts, cum, len: cum[pts.length - 1], split };
}
function routeAt(r: Route, s: number, out: THREE.Vector3) {
  const x = Math.min(r.len, Math.max(0, s));
  let lo = 1, hi = r.pts.length - 1;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (r.cum[m] < x) lo = m + 1; else hi = m;
  }
  const a = r.pts[lo - 1], b = r.pts[lo];
  const seg = r.cum[lo] - r.cum[lo - 1] || 1;
  return out.copy(a).lerp(b, (x - r.cum[lo - 1]) / seg);
}
/** gęste próbki toru (krzywa jak w FlowPath), żeby krople jechały gładko */
function dense(points: THREE.Vector3[], step: number) {
  if (points.length < 2) return points.map((p) => p.clone());
  const c = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const n = Math.max(8, Math.ceil(c.getLength() / step));
  return c.getSpacedPoints(n);
}

export const createSignature3D: CreateSignature3D = (ctx) => {
  const low = ctx.quality === 'Low' || ctx.tier.vesselTransparency === 'dither';
  // Low: pula 80 na tor (160 krwinek w ciele) i krwinka uproszczona (6 × 10 = 120 trójkątów; w ujęciu ciała ma kilka pikseli),
  // bo pomiar M7 (Intel UHD) z LOD tierParams [10,14] i pulą 100 dawał ok. 1,4 ms GPU (budżet 1 ms)
  const POOL = { body: low ? 80 : 400, nephronCells: low ? 40 : 160, drops: low ? 60 : 240 };
  const group = new THREE.Group();
  group.name = 'signature:FILTR';
  ctx.scene.add(group);
  const bioFrame = createBioFrame();
  const geoBody = low ? createErythrocyteGeometry(RBC_R_BODY, 6, 10) : createErythrocyteGeometry(RBC_R_BODY, ...ctx.tier.erythrocyteLod);
  const geoNephron = createErythrocyteGeometry(RBC_R_NEPHRON, ...ctx.tier.erythrocyteLod);
  const geoDrop = createDropletGeometry(DROP_R, low ? 1 : 2);
  const rbcColor = ctx.color('#D93240');
  const dropColor = ctx.colors.light;
  const makeMat = (color: string) =>
    low ? new THREE.MeshLambertMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness: 0.45 });

  const cells: CellTrack[] = [];
  let drops: { mesh: THREE.InstancedMesh; mat: THREE.Material; ret: Route; uri: Route; center: THREE.Vector3 } | null = null;
  const keepCache = new Map<number, Float32Array>();
  const keepArr = (n: number) => {
    let k = keepCache.get(n);
    if (!k) keepCache.set(n, (k = Float32Array.from({ length: n }, (_, i) => keep(i))));
    return k;
  };

  function clear() {
    for (const c of cells.splice(0)) {
      group.remove(c.fp.mesh);
      c.fp.dispose();
      c.mat.dispose();
    }
    if (drops) {
      group.remove(drops.mesh);
      drops.mesh.dispose();
      drops.mat.dispose();
      drops = null;
    }
  }

  function build(paths: SignaturePath[]) {
    clear();
    const byId = new Map(paths.map((p) => [p.id, p]));
    for (const id of RBC_TRACKS) {
      const p = byId.get(id);
      if (!p || p.points.length < 2) continue;
      const neph = isNephron(id);
      const pool = neph ? POOL.nephronCells : POOL.body;
      const mat = makeMat(rbcColor);
      const fp = new FlowParticles({
        path: p.path,
        count: pool,
        geometry: neph ? geoNephron : geoBody,
        material: mat,
        radiusSpread: neph ? SPREAD_NEPHRON : SPREAD_BODY,
        speedScale: 1 / RBC_TRAVEL_S, // stała, poglądowa: cały tor w RBC_TRAVEL_S
        nearFade: neph ? [0.05, 0.15] : [0.01, 0.03],
      });
      group.add(fp.mesh);
      const center = p.points.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / p.points.length);
      cells.push({ id, fp, mat, pool, center, offset: neph ? OFFSET_NEPHRON : OFFSET_BODY });
    }
    const filt = byId.get(FILTRATE_TRACK), down = byId.get(URINE_TRACK), back = byId.get(RETURN_TRACK);
    if (filt && down && back) {
      const step = 0.01;
      const f = dense(filt.points, step), d = dense(down.points, step), b = dense(back.points, step);
      // powrót: koniec kanalika → w dół kanalika zbiorczego do miejsca wyjścia wody → naczynie (jak w 2D)
      let k = 0, best = Infinity;
      d.forEach((q, i) => {
        const dist = q.distanceToSquared(b[0]);
        if (dist < best) { best = dist; k = i; }
      });
      const split = route(f, 0).len;
      const ret = route([...f, ...d.slice(0, k + 1), ...b], split);
      const uri = route([...f, ...d], split);
      const mat = makeMat(dropColor);
      const mesh = new THREE.InstancedMesh(geoDrop, mat, POOL.drops);
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      group.add(mesh);
      const center = f.reduce((a, q) => a.add(q), new THREE.Vector3()).multiplyScalar(1 / f.length);
      drops = { mesh, mat, ret, uri, center };
    }
  }

  build(ctx.paths);
  let lastState = 0;
  const tmpM = new THREE.Matrix4();
  const tmpV = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const dObj = new THREE.Object3D();
  let dropTime = 0;

  /** kierunek od punktu do kamery (dla perspektywy i ortografii) */
  function towardCamera(p: THREE.Vector3, out: THREE.Vector3) {
    const cam = ctx.camera as THREE.Camera & { isOrthographicCamera?: boolean };
    if (cam.isOrthographicCamera) return cam.getWorldDirection(out).negate();
    return out.copy(cam.position).sub(p).normalize();
  }

  const handle: Signature3DHandle = {
    update(frame: Signature3DFrame) {
      const still = frame.paused || ctx.reducedMotion;
      lastState = frame.state01;
      const density = rbcDensity(frame.state01);
      bioFrame.timeSec = frame.timeSec;
      bioFrame.dtSec = still ? 0 : frame.dtSec;
      bioFrame.seeked = frame.seeked;
      bioFrame.beatPhase = frame.beatPhase;
      for (const c of cells) {
        c.fp.advance(bioFrame);
        c.fp.write(ctx.camera);
        // koralik: cała chmura przesunięta w stronę kamery o promień naczynia
        c.fp.mesh.position.copy(towardCamera(c.center, dir)).multiplyScalar(c.offset);
        // gęstość z faktu: widoczne instancje przesunięte na początek, rysowane tylko one (mesh.count)
        const kp = keepArr(c.pool);
        let k = 0;
        for (let i = 0; i < c.pool; i++) {
          if (kp[i] >= density) continue;
          if (k !== i) {
            c.fp.mesh.getMatrixAt(i, tmpM);
            c.fp.mesh.setMatrixAt(k, tmpM);
          }
          k++;
        }
        c.fp.mesh.count = Math.max(1, k);
        c.fp.mesh.instanceMatrix.needsUpdate = true;
      }
      if (drops) {
        if (frame.seeked) dropTime = frame.timeSec;
        else if (!still) dropTime += frame.dtSec;
        const total = FILTRATE_TRAVEL_S + ROUTE_TRAVEL_S;
        const fa = FILTRATE_TRAVEL_S / total;
        const n = drops.mesh.count;
        for (let i = 0; i < n; i++) {
          const r = toUrine(i) ? drops.uri : drops.ret;
          const t = ctx.reducedMotion ? STILL_T : dropTime / total;
          const f = (((t + i / n) % 1) + 1) % 1;
          const s = f < fa ? (f / fa) * r.split : r.split + ((f - fa) / (1 - fa)) * (r.len - r.split);
          routeAt(r, s, tmpV);
          dObj.position.copy(tmpV);
          dObj.rotation.set(0, (i * 2.39996) % 6.283, 0);
          dObj.updateMatrix();
          drops.mesh.setMatrixAt(i, dObj.matrix);
        }
        drops.mesh.instanceMatrix.needsUpdate = true;
        drops.mesh.position.copy(towardCamera(drops.center, dir)).multiplyScalar(OFFSET_NEPHRON);
      }
    },
    setPaths(paths) {
      build(paths);
      handle.update({ timeSec: 0, dtSec: 0, seeked: true, state01: lastState, changeView: false, paused: true, beatPhase: 0 });
    },
    dispose() {
      clear();
      geoBody.dispose();
      geoNephron.dispose();
      geoDrop.dispose();
      ctx.scene.remove(group);
    },
  };
  return handle;
};

/** do testu i raportu: stała cyklu kropli (ile wraca) */
export const FILTR_CYCLE = FILTRATE_CYCLE;

export default createSignature3D;
