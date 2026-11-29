/**
 * Wyróżnik MAGAZYN (układ pokarmowy i wątroba), wtyczka 3D. Kontrakt: ./contract.ts (KONTRAKT_WYROZNIKA.md §4),
 * specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W6, reguła (wspólna z 2D): ./pokarmowy_rules.ts.
 *
 * Jeden ruch w pętli: KROPLE GLUKOZY (powiększone, chip „powiększone”) płyną z wątroby do krwi po torach żył
 * wątrobowych: w zbliżeniu po trzech żyłach wątrobowych HuBMAP (glucose_right / _middle / _left), z przodu po żyłach
 * wątrobowych do żyły głównej dolnej (hepatic_out). Gęstość kropli = tempo oddawania glukozy (1× → 5×, środek 4–6×
 * z faktu), tempo pętli 2,6 → 1,0 s na odstęp kropli.
 * Bez pętli: STRUMIEŃ w ścianie żyły wrotnej (portal_smv, portal_splenic) zmienia tylko jasność, proporcjonalnie do
 * przepływu krwi przez wątrobę (1,6 → 0,4 L/min, ok. 4× ciemniej). Wzór pasów stoi (zmiana tylko w przejściu momentu).
 *
 * Widoczność (zasada M7 §0 pkt 2 i 4): kropla leży na ścianie naczynia po stronie kamery (oś toru + promień naczynia
 * w kierunku kamery), więc nie znika w nieprzezroczystej ścianie i nie prześwituje z tyłu.
 * Budżet Low (Intel UHD, 1440×900): ≤ 1 ms GPU. Low: 150 kropli (ikosaedr poziomu 0, matowe), High: 600 (poziom 1,
 * połysk). Strumień: 2 rury nieprzezroczyste (6 / 10 ścianek obwodu). Razem 3 wywołania rysowania, bez przezroczystości.
 * Pauza / prefers-reduced-motion: stopklatka (krople stoją, gęstość i jasność jak dla momentu).
 */
import * as THREE from 'three';
import { createDropletGeometry } from '../particles/shapes';
import type { CreateSignature3D, Signature3DContext, Signature3DFrame, Signature3DHandle, SignaturePath } from './contract';
import { PERIOD_S, byDegree, dropDegree, dropDensity, isDropTrack, isPortalTrack, keep, portalBrightness } from './pokarmowy_rules';

/** Promień kropli (m): ok. 6 mm średnicy, żeby była widoczna w kadrze tułowia (powiększenie, chip „powiększone”). */
const DROP_R = 0.0032;
const MIN_DROP_PX = 12;
const scl = new THREE.Vector3(1, 1, 1);
/** Odstęp kropli na torze przy pełnej gęstości (m). */
const SPACING = 0.011;
/** Odstęp pasów wzoru w żyle wrotnej (m) i długość pasa (ułamek odstępu). */
const PORTAL_SPACING = 0.03;
const PORTAL_BAND = 0.4;

/**
 * Promień naczynia (m) w punkcie toru (three: y = wysokość w układzie Z-Anatomy). Wartości z promieni krzywych
 * Z-Anatomy (bevel 0,5 mm × promień punktu): żż. wątrobowe 3,5 mm, ż. główna dolna ok. 9 mm (powyżej ujścia żył
 * wątrobowych, y > 1,243 m), ż. wrotna 2,75 mm, ż. krezkowa górna 1,5 mm (pogrubiona w renderze do min. 0,8 mm);
 * żyły wątrobowe HuBMAP (zbliżenie) ok. 5 mm.
 */
function vesselRadius(track: string, p: THREE.Vector3): number {
  if (track === 'hepatic_out') return p.y > 1.243 ? 0.0092 : 0.0035;
  if (track.startsWith('glucose_')) return 0.005;
  if (track === 'portal_smv') return p.y > 1.14 ? 0.0028 : 0.0016;
  return 0.0016; // portal_splenic: ż. śledzionowa
}

const STREAM_VS = /* glsl */ `
  attribute float aS;
  varying float vS;
  varying vec3 vN;
  void main() {
    vS = aS;
    vN = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const STREAM_FS = /* glsl */ `
  uniform float uSpacing, uBand, uBright;
  uniform vec3 uVein, uCore;
  varying float vS;
  varying vec3 vN;
  void main() {
    float f = fract(vS / uSpacing);
    float band = smoothstep(0.0, 0.08, f) * (1.0 - smoothstep(uBand - 0.08, uBand, f));
    float lam = 0.55 + 0.45 * max(0.0, dot(normalize(vN), normalize(vec3(-0.35, 0.55, 0.75))));
    // jasność ∝ przepływ: ściana i pasy ciemnieją razem (moment: ok. 4× ciemniej niż spoczynek)
    vec3 wall = uVein * lam * (0.3 + 0.7 * uBright);
    vec3 c = mix(wall, uCore * (0.75 + 0.25 * lam) * uBright, band);
    gl_FragColor = vec4(c, 1.0);
  }`;

interface DropTrack {
  id: string;
  samples: THREE.Vector3[]; // punkty co ok. 2 mm wzdłuż toru (interpolacja liniowa)
  radius: number[];
  slots: number; // kropel na torze przy pełnej gęstości
  first: number; // indeks pierwszej kropli w puli
  phase: number; // przesunięcie w odstępach (0..slots): kropla j jedzie dalej po torze, a nie wraca o odstęp
}

export const createSignature3D: CreateSignature3D = (ctx: Signature3DContext): Signature3DHandle => {
  const low = ctx.quality === 'Low';
  const pool = low ? 150 : 600;
  const group = new THREE.Group();
  group.name = 'signature:MAGAZYN';
  ctx.scene.add(group);

  // ---------------------------------------------------------------- krople glukozy
  const dropGeo = createDropletGeometry(DROP_R, low ? 0 : 1);
  const glucose = ctx.color('#D6D6B3'); // jasny wariant koloru układu (palette.json → digest.light), też kolor strzałki „glucose”
  const dropMat = low
    ? new THREE.MeshLambertMaterial({ color: glucose, emissive: new THREE.Color(glucose).multiplyScalar(0.7) }) // M9: jaśniej, widoczne na ujęciu całego ciała
    : new THREE.MeshStandardMaterial({ color: glucose, roughness: 0.22, metalness: 0, emissive: new THREE.Color(glucose).multiplyScalar(0.15) });
  const drops = new THREE.InstancedMesh(dropGeo, dropMat, pool);
  drops.name = 'drops:glukoza';
  drops.frustumCulled = false;
  drops.count = 0;
  drops.renderOrder = 4;
  group.add(drops);

  let tracks: DropTrack[] = [];
  const buildDrops = (paths: SignaturePath[]) => {
    const src = paths.filter((p) => isDropTrack(p.id) && p.points.length > 1);
    const lens = src.map((p) => new THREE.CatmullRomCurve3(p.points, false, 'centripetal'));
    const L = lens.map((c) => c.getLength());
    const total = L.reduce((a, b) => a + b, 0);
    // pula dzielona proporcjonalnie do długości torów; odstęp nie mniejszy niż SPACING
    const per = total > 0 ? Math.min(1 / SPACING, pool / total) : 0;
    let first = 0;
    tracks = src.map((p, i) => {
      const n = Math.max(2, Math.ceil(L[i] / 0.002));
      const samples = lens[i].getSpacedPoints(n);
      const slots = Math.max(1, Math.min(pool - first, Math.round(L[i] * per)));
      const t: DropTrack = { id: p.id, samples, radius: samples.map((q) => vesselRadius(p.id, q)), slots, first, phase: 0 };
      first += slots;
      return t;
    });
    drops.count = 0;
  };

  // ---------------------------------------------------------------- strumień w żyle wrotnej
  const veinHex = ctx.color('#3E6FD8');
  const streamMat = new THREE.ShaderMaterial({
    vertexShader: STREAM_VS,
    fragmentShader: STREAM_FS,
    uniforms: {
      uSpacing: { value: PORTAL_SPACING },
      uBand: { value: PORTAL_BAND },
      uBright: { value: 1 },
      uVein: { value: new THREE.Color(veinHex) },
      uCore: { value: new THREE.Color(ctx.color('#86A6EE')).lerp(new THREE.Color(1, 1, 1), 0.35) },
    },
  });
  let tubes: THREE.Mesh[] = [];
  const buildTubes = (paths: SignaturePath[]) => {
    for (const t of tubes) { group.remove(t); t.geometry.dispose(); }
    tubes = paths.filter((p) => isPortalTrack(p.id) && p.points.length > 1).map((p) => {
      const curve = new THREE.CatmullRomCurve3(p.points, false, 'centripetal');
      const len = curve.getLength();
      const segs = Math.max(16, Math.round(len / (low ? 0.008 : 0.005)));
      const radial = low ? 6 : 10;
      const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
      // promień zmienny wzdłuż toru (osłonka 15% szersza od naczynia: wzór leży na jego ścianie)
      const pos = geo.getAttribute('position') as THREE.BufferAttribute;
      const c = new THREE.Vector3(), v = new THREE.Vector3();
      for (let i = 0; i <= segs; i++) {
        curve.getPointAt(i / segs, c);
        const r = vesselRadius(p.id, c) * 1.15;
        for (let j = 0; j <= radial; j++) {
          const k = i * (radial + 1) + j;
          v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
          pos.setXYZ(k, v.x, v.y, v.z);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
      const s = new Float32Array(uv.count);
      for (let i = 0; i < uv.count; i++) s[i] = uv.getX(i) * len;
      geo.setAttribute('aS', new THREE.BufferAttribute(s, 1));
      const m = new THREE.Mesh(geo, streamMat);
      m.name = `stream:${p.id}`;
      m.renderOrder = 3;
      group.add(m);
      return m;
    });
  };

  const build = (paths: SignaturePath[]) => { buildDrops(paths); buildTubes(paths); };
  build(ctx.paths);

  // ---------------------------------------------------------------- klatka
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const one = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3(), toCam = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const camPos = new THREE.Vector3();
  let lastState = 0;

  const place = (state01: number) => {
    const density = dropDensity(state01);
    ctx.camera.getWorldPosition(camPos);
    const cam = ctx.camera as THREE.PerspectiveCamera;
    const fovHalf = ((cam.fov ?? 16) * Math.PI) / 360;
    const viewH = (typeof window !== 'undefined' ? window.innerHeight : 900) * 0.8; // wysokość obszaru 3D w px (przybliżenie)
    group.updateWorldMatrix(true, false);
    const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
    camPos.applyMatrix4(inv); // kamera w układzie grupy (tory są w układzie sceny odbiorcy)
    let k = 0;
    for (const t of tracks) {
      const n = t.samples.length - 1;
      for (let j = 0; j < t.slots; j++) {
        if (keep(t.first + j) >= density) continue;
        const u = ((j + t.phase) / t.slots) % 1;
        const x = u * n;
        const i0 = Math.min(n - 1, Math.floor(x));
        const f = x - i0;
        p.copy(t.samples[i0]).lerp(t.samples[i0 + 1], f);
        dir.copy(t.samples[i0 + 1]).sub(t.samples[i0]).normalize();
        // na ścianę po stronie kamery: składowa kierunku do kamery prostopadła do toru
        toCam.copy(camPos).sub(p);
        toCam.addScaledVector(dir, -toCam.dot(dir));
        if (toCam.lengthSq() < 1e-12) toCam.set(0, 0, 1);
        toCam.normalize();
        // M9: najmniejszy rozmiar kropli na ekranie ok. 7 px (jak migotanie w mięśniowym), żeby MAGAZYN był widoczny
        // na ujęciu całego ciała; w zbliżeniu skala 1 (prawdziwy rozmiar „powiększony” z chipu)
        const px = (2 * DROP_R * viewH) / (2 * Math.tan(fovHalf) * Math.max(0.05, camPos.distanceTo(p)));
        const sc = Math.min(6, Math.max(1, MIN_DROP_PX / Math.max(0.1, px)));
        const r = t.radius[i0] + DROP_R * 0.9 * sc;
        p.addScaledVector(toCam, r);
        q.setFromUnitVectors(up, dir); // kropla wydłużona wzdłuż przepływu
        scl.setScalar(sc);
        m4.compose(p, q, scl);
        drops.setMatrixAt(k++, m4);
      }
    }
    drops.count = k;
    drops.instanceMatrix.needsUpdate = true;
  };

  const handle: Signature3DHandle = {
    update(f: Signature3DFrame) {
      const still = f.paused || ctx.reducedMotion;
      const s01 = f.changeView ? Math.max(f.state01, 1) : f.state01;
      lastState = s01;
      const period = byDegree(PERIOD_S, dropDegree(s01));
      for (const t of tracks) {
        if (f.seeked) t.phase = (f.timeSec / period) % t.slots;
        else if (!still) t.phase = (t.phase + f.dtSec / period) % t.slots;
      }
      streamMat.uniforms.uBright.value = portalBrightness(s01);
      place(s01);
    },
    setPaths(paths) {
      build(paths);
      place(lastState);
    },
    dispose() {
      for (const t of tubes) t.geometry.dispose();
      streamMat.dispose();
      dropGeo.dispose();
      dropMat.dispose();
      drops.dispose();
      ctx.scene.remove(group);
    },
  };
  return handle;
};

export default createSignature3D;
