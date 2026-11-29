/**
 * Wyróżnik OBJĘTOŚĆ (układ oddechowy), wtyczka 3D. Kontrakt: ./contract.ts (KONTRAKT_WYROZNIKA.md §4),
 * specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W5, reguła: ./oddechowy_rules.ts (wspólna z 2D).
 *
 * Znak: cząstki powietrza (małe kule 3D w kolorze jasnym układu, chip „powiększone”) na torach air_trachea_r/l
 * (krtań → tchawica → oskrzele główne → płat dolny, osie siatek HuBMAP). Wdech: fala cząstek wchodzi w głąb i rozchodzi
 * się w płucach w chmurę; wydech: wraca i znika nad krtanią. Czas rzeczywisty: okres 4,3 s (14 /min) → 1,7 s (36 /min).
 * Zmienna (test zmiennej): częstość (tempo cyklu) i objętość oddechowa (liczba cząstek w jednym wdechu, 0,5 → 2,5 L = 5×).
 *
 * Widoczność: krtań, tchawica i oskrzela są u odbiorcy nieprzezroczyste, a płuca dithernowane. Wtyczka przyciemnia
 * ściany przewodów (AIRWAY_WALLS) ditheringiem przez ctx.setStructureAlpha (jak ROZDZIAŁ ściany naczyń), a cząstka jest
 * w shaderze przesuwana o VIEW_BIAS_M w stronę kamery; żebra i obojczyki leżące dalej z przodu nadal ją zasłaniają.
 * Cząstki świecą (emisja), żeby były jaśniejsze od ściany przewodu w tym samym kolorze układu. Na ujęciu całego ciała cząstka ma co najmniej MIN_PX pikseli średnicy
 * (powiększona bardziej, nadal chip „powiększone”), żeby ruch był widoczny bez zbliżenia (wniosek z M6).
 * Low: pula 300, MeshLambertMaterial, bez cieni i bez przezroczystości. High: pula 2000, MeshStandardMaterial.
 * Pauza / prefers-reduced-motion: stopklatka (reduced: pełny wdech).
 */
import * as THREE from 'three';
import type { CreateSignature3D, Signature3DFrame, Signature3DHandle, SignaturePath } from './contract';
import {
  FULL_INSPIRATION_PHASE, PARTICLE_R_M, advancePhase, densityAt, fillAt, particleSeed, particleU, spreadAt,
} from './oddechowy_rules';

const TRACKS = ['air_trachea_r', 'air_trachea_l'] as const;
const VIEW_BIAS_M = 0.012;
const MIN_PX = 7; // najmniejsza średnica cząstki na ekranie (px)
const ASSUMED_VIEW_PX = 900; // wysokość płótna przyjęta do oceny rozmiaru piksela (atlas 3D: ok. 1440×900)
const LUT_N = 160;
/** Ściany przewodów na torach (meshId z bindings.json): dithering u odbiorcy, żeby cząstki w środku było widać. */
export const AIRWAY_WALLS = [
  'hra:3d-vh-m-larynx.glb/VH_M_thyroid_cartilage', 'hra:3d-vh-m-larynx.glb/VH_M_cricoid_cartilage',
  'hra:3d-vh-m-trachea.glb/VH_M_trachea', 'hra:3d-vh-m-trachea.glb/VH_M_tracheal_cartilage', 'hra:3d-vh-m-trachea.glb/VH_M_carina',
  'hra:3d-vh-m-main-bronchus.glb/VH_M_right_main_bronchus', 'hra:3d-vh-m-main-bronchus.glb/VH_M_left_main_bronchus',
  'hra:3d-vh-m-main-bronchus.glb/VH_M_cartilage_of_the_main_bronchus_R', 'hra:3d-vh-m-main-bronchus.glb/VH_M_cartilage_of_the_main_bronchus_L',
  'hra:3d-vh-m-lung.glb/VH_M_right_intermediate_bronchus', 'hra:3d-vh-m-lung.glb/VH_M_right_lower_lobar_bronchus',
  'hra:3d-vh-m-lung.glb/VH_M_left_inferior_lobar_bronchus',
] as const;
const WALL_ALPHA = 0.35;

interface Track3D {
  id: string;
  lut: THREE.Vector3[]; // punkty równo co długość łuku
  tan: THREE.Vector3[];
}

function buildTrack(p: SignaturePath): Track3D {
  const curve = new THREE.CatmullRomCurve3(p.points, false, 'centripetal');
  const lut: THREE.Vector3[] = [], tan: THREE.Vector3[] = [];
  for (let i = 0; i < LUT_N; i++) {
    const u = i / (LUT_N - 1);
    lut.push(curve.getPointAt(u));
    tan.push(curve.getTangentAt(u).normalize());
  }
  return { id: p.id, lut, tan };
}

function biasMaterial(mat: THREE.Material) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uBias = { value: VIEW_BIAS_M };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uBias;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec3 toCam = isOrthographic ? vec3(0., 0., 1.) : normalize(-mvPosition.xyz);
        mvPosition.xyz += toCam * uBias;
        gl_Position = projectionMatrix * mvPosition;`
      );
  };
  mat.customProgramCacheKey = () => 'signature-oddechowy-bias';
  return mat;
}

export const createSignature3D: CreateSignature3D = (ctx) => {
  const low = ctx.quality === 'Low' || ctx.tier.vesselTransparency === 'dither';
  const pool = low ? 300 : 2000;
  const group = new THREE.Group();
  group.name = 'signature:OBJETOSC';
  ctx.scene.add(group);

  const color = new THREE.Color(ctx.color(ctx.colors.light));
  const geo = new THREE.IcosahedronGeometry(1, low ? 1 : 2);
  const mat = biasMaterial(
    low
      ? new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.85 })
      : new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.75, roughness: 0.45, metalness: 0 })
  );
  const mesh = new THREE.InstancedMesh(geo, mat, pool);
  mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = false;
  mesh.renderOrder = 3;
  mesh.count = 0;
  group.add(mesh);

  ctx.setStructureAlpha?.(AIRWAY_WALLS, WALL_ALPHA); // opcjonalne: odbiorca bez tej funkcji (film) nie przyciemnia
  const seeds = Array.from({ length: pool }, (_, i) => particleSeed(i));
  // kierunek rozrzutu w kuli (stały dla cząstki)
  const dirs = seeds.map((s) => new THREE.Vector3(Math.sin(s.b) * Math.cos(s.a), Math.cos(s.b), Math.sin(s.b) * Math.sin(s.a)));
  let tracks: Track3D[] = [];
  const setTracks = (paths: SignaturePath[]) => {
    tracks = TRACKS.map((id) => paths.find((p) => p.id === id && p.points.length > 1)).filter((p): p is SignaturePath => !!p).map(buildTrack);
  };
  setTracks(ctx.paths);

  let phase = FULL_INSPIRATION_PHASE;
  let lastState = 0;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const center = new THREE.Vector3();

  /** Promień cząstki (m): nie mniej niż MIN_PX pikseli średnicy z odległości kamery od środka dróg oddechowych. */
  function radius(): number {
    const cam = ctx.camera as THREE.PerspectiveCamera & THREE.OrthographicCamera;
    if (!tracks.length) return PARTICLE_R_M;
    center.copy(tracks[0].lut[Math.floor(LUT_N * 0.6)]);
    let pxM: number;
    if ((cam as THREE.OrthographicCamera).isOrthographicCamera) pxM = (cam.top - cam.bottom) / cam.zoom / ASSUMED_VIEW_PX;
    else pxM = (2 * center.distanceTo(cam.position) * Math.tan(THREE.MathUtils.degToRad(cam.fov ?? 35) / 2)) / ASSUMED_VIEW_PX;
    return Math.max(PARTICLE_R_M, (MIN_PX / 2) * pxM);
  }

  function place(state01: number, fillPhase: number) {
    if (!tracks.length) {
      mesh.count = 0;
      return;
    }
    const fill = fillAt(fillPhase);
    const dens = densityAt(state01);
    const r = radius();
    scl.setScalar(r);
    let k = 0;
    for (let i = 0; i < pool; i++) {
      const s = seeds[i];
      if (s.keep >= dens) continue;
      const u = particleU(s.o, fill);
      if (u < 0 || u > 1) continue;
      const t = tracks[s.side % tracks.length];
      const x = u * (LUT_N - 1);
      const i0 = Math.min(LUT_N - 2, Math.floor(x));
      pos.lerpVectors(t.lut[i0], t.lut[i0 + 1], x - i0);
      // rozrzut prostopadle do toru (w przewodzie) albo w kuli (w płucu); promień przewodu pomniejszony o promień cząstki
      const d = dirs[i];
      const along = d.dot(t.tan[i0]);
      const spread = Math.max(0, spreadAt(u) - (u < 0.7 ? r : 0)) * s.r;
      pos.x += (d.x - along * t.tan[i0].x * (u < 0.7 ? 1 : 0)) * spread;
      pos.y += (d.y - along * t.tan[i0].y * (u < 0.7 ? 1 : 0)) * spread;
      pos.z += (d.z - along * t.tan[i0].z * (u < 0.7 ? 1 : 0)) * spread;
      m.compose(pos, q, scl);
      mesh.setMatrixAt(k++, m);
    }
    mesh.count = k;
    mesh.instanceMatrix.needsUpdate = true;
  }

  const handle: Signature3DHandle = {
    update(frame: Signature3DFrame) {
      lastState = frame.state01;
      if (ctx.reducedMotion) phase = FULL_INSPIRATION_PHASE; // stopklatka: pełny wdech
      else if (frame.seeked) phase = advancePhase(0, frame.timeSec, frame.state01);
      else if (!frame.paused) phase = advancePhase(phase, frame.dtSec, frame.state01);
      place(frame.state01, phase);
    },
    setPaths(paths) {
      setTracks(paths);
      place(lastState, phase);
    },
    dispose() {
      ctx.setStructureAlpha?.(AIRWAY_WALLS, null);
      group.remove(mesh);
      mesh.dispose();
      geo.dispose();
      mat.dispose();
      ctx.scene.remove(group);
    },
  };
  return handle;
};

export default createSignature3D;
