/**
 * Wtyczka 3D wyróżnika układu hormonalnego: NADAWCA → ODBIORCA (docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W9,
 * kontrakt docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §4, ./contract.ts). Reguła wspólna z 2D: ./hormonalny_rules.ts.
 *
 * Znak: krople adrenaliny (spłaszczone kule z particles/shapes.ts, kolor układu, powiększone) płyną z krwią po torach flows3d:
 * nadnercze → żyła główna dolna → serce, serce → aorta → mięśnie nóg, aorta → pień trzewny → wątroba.
 *  - Kropla jest „koralikiem” przy ścianie naczynia (M6 pkt 4): odsunięta od osi toru o promień naczynia, zawsze PO STRONIE
 *    KAMERY (M7 pkt 2: cząstki nie prześwitują z tyłu ciała i nie znikają w nieprzezroczystej ścianie).
 *  - Odbiorca: kropla, która dopłynie do końca toru do wątroby, rozbłyskuje wątrobę (kopia siatki `za:Liver`, jasny wariant
 *    koloru układu); kropla u końca toru do mięśni rozbłyskuje na końcu toru. Rozbłysk na Low: dithering Bayera
 *    (bez półprzezroczystości), na High prawdziwa przezroczystość.
 * Zmienna: gęstość kropli (ile adrenaliny we krwi, stopień 1 → 3 z faktu 1× → ponad 12×, ograniczona; chip „ilustracja”)
 * i prędkość = prędkość krwi z ROZDZIAŁU. Ten sam ruch na każdym poziomie jakości; High ma tylko gładszą kroplę
 * i miękki rozbłysk. Low: ≤ 150 kropli (przy obecnych torach ok. 60), jedno wywołanie rysowania (InstancedMesh).
 * Pauza / prefers-reduced-motion: stopklatka (krople co odstęp bieżącego stanu, wątroba rozjaśniona do połowy).
 */
import * as THREE from 'three';
import type { CreateSignature3D, Signature3DContext, Signature3DFrame, Signature3DHandle, SignaturePath } from './contract';
import { createDropletGeometry } from '../particles/shapes';
import { GLOW_PEAK, GLOW_SEC, RECEIVER_TRACKS, dropSpacingM, dropSpeedMS, glowFor, isEndoTrack } from './hormonalny_rules';

const DROP_R = 0.0075; // promień kropli (m): na całym ciele przy 1440×900 ok. 6–8 px średnicy (powiększone)
const CAP_LOW = 150;
const CAP_HIGH = 500;

/**
 * Promień naczynia (m) w miejscu kropli: przybliżenie z rodzaju toru i położenia (three: y = wysokość, rama Z-Anatomy),
 * zgodne z promieniami krzywych Z-Anatomy (ż. główna dolna ok. 11 mm, aorta ok. 10 mm, t. udowa ok. 4,7 mm, t. wątrobowa ok. 3 mm).
 */
function vesselRadius(track: string, y: number, frac: number): number {
  if (track === RECEIVER_TRACKS.muscle) return y > 0.98 ? 0.0095 : 0.0055;
  if (track === RECEIVER_TRACKS.liver) return frac > 0.75 ? 0.003 : 0.0095;
  return frac < 0.08 ? 0.004 : 0.011; // nadnercze → (ż. nadnerczowa / nerkowa) → ż. główna dolna
}

interface Poly { id: string; p: THREE.Vector3[]; cum: number[]; len: number }
function poly(path: SignaturePath): Poly {
  const p = path.points;
  const cum = [0];
  for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + p[i].distanceTo(p[i - 1]));
  return { id: path.id, p, cum, len: cum[cum.length - 1] };
}
const _t = new THREE.Vector3();
/** Punkt i styczna toru w odległości s (m) od początku. */
function sample(pl: Poly, s: number, out: THREE.Vector3, tan: THREE.Vector3) {
  const { p, cum } = pl;
  let k = 1;
  while (k < cum.length - 1 && cum[k] < s) k++;
  const t = Math.max(0, Math.min(1, (s - cum[k - 1]) / (cum[k] - cum[k - 1] || 1)));
  out.lerpVectors(p[k - 1], p[k], t);
  tan.subVectors(p[k], p[k - 1]).normalize();
}

function bayerChunk() {
  return `float bayer4(vec2 p){ ivec2 q = ivec2(mod(p, 4.)); int i = q.x + q.y*4;
    float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return (m[i]+.5)/16.; }`;
}

/** Materiał rozbłysku odbiorcy: jasny wariant koloru układu, siła uGlow (0–1); Low dithering, High przezroczystość. */
function glowMaterial(color: THREE.Color, dither: boolean) {
  return new THREE.ShaderMaterial({
    transparent: !dither,
    depthWrite: dither,
    uniforms: { uColor: { value: color.clone() }, uGlow: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN;
      void main(){ vN = normalize(normalMatrix * normal);
        vec3 p = position + normal * 0.0015;           // tuż nad powierzchnią narządu
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uGlow; varying vec3 vN;
      ${bayerChunk()}
      void main(){
        float a = uGlow * (.55 + .45 * abs(vN.z));      // jaśniej na powierzchni zwróconej do kamery
        ${dither ? 'if (a <= bayer4(gl_FragCoord.xy)) discard; gl_FragColor = vec4(uColor, 1.);' : 'if (a < .01) discard; gl_FragColor = vec4(uColor, a);'}
      }`,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

// ---------------------------------------------------------------- wtyczka
export const createSignature3D: CreateSignature3D = (ctx: Signature3DContext): Signature3DHandle => {
  const low = ctx.quality === 'Low' || ctx.tier.vesselTransparency === 'dither';
  const cap = low ? CAP_LOW : CAP_HIGH;
  const root = new THREE.Group();
  root.name = 'signature:NADAWCA_ODBIORCA';
  ctx.scene.add(root);

  const sys = new THREE.Color(ctx.color(ctx.colors.system));
  const light = new THREE.Color(ctx.color(ctx.colors.light));
  const dropGeo = createDropletGeometry(DROP_R, low ? 1 : 2);
  const dropMat = new THREE.MeshLambertMaterial({ color: sys, emissive: sys.clone().multiplyScalar(0.45) });
  const drops = new THREE.InstancedMesh(dropGeo, dropMat, cap);
  drops.name = 'nadawca:krople';
  drops.frustumCulled = false;
  drops.count = 0;
  root.add(drops);

  // odbiorca: wątroba (kopie siatek struktury, poza sceną odbiorcy – kontrakt W-2)
  const liverMat = glowMaterial(light, low);
  const liverMeshes: THREE.Mesh[] = [];
  const inv = new THREE.Matrix4();
  const buildLiver = () => {
    for (const m of liverMeshes) { root.remove(m); m.geometry.dispose(); }
    liverMeshes.length = 0;
    root.updateWorldMatrix(true, false);
    inv.copy(root.matrixWorld).invert();
    for (const src of ctx.meshes('za:Liver') ?? []) {
      const geo = src.geometry.clone();
      if (!geo.getAttribute('normal')) geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, liverMat);
      m.matrixAutoUpdate = false;
      m.matrix.multiplyMatrices(inv, src.matrixWorld);
      m.name = 'odbiorca:watroba';
      root.add(m);
      liverMeshes.push(m);
    }
  };
  // odbiorca: mięśnie (rozbłysk na końcu toru do mięśni)
  const flashMat = glowMaterial(light, low);
  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(DROP_R * 2.2, 2), flashMat);
  flash.name = 'odbiorca:miesnie';
  flash.visible = false;
  root.add(flash);

  let polys: Poly[] = [];
  let live: number[][] = [];
  let phase: number[] = [];
  let liverAge = 10, flashAge = 10;
  let started = false;

  const setPaths = (paths: SignaturePath[]) => {
    polys = paths.filter((p) => isEndoTrack(p.id) && p.points.length > 1).map(poly);
    live = polys.map(() => []);
    phase = polys.map(() => 0.5);
    buildLiver();
    const mp = polys.find((p) => p.id === RECEIVER_TRACKS.muscle);
    if (mp) flash.position.copy(mp.p[mp.p.length - 1]);
    started = false;
  };

  /** Stan ustalony (start, przewinięcie, stopklatka): krople co odstęp bieżącego stanu. */
  const steady = (state01: number, off: number) => {
    const sp = dropSpacingM(state01);
    live = polys.map((pl) => {
      const out: number[] = [];
      for (let s = off * sp; s < pl.len; s += sp) out.push(s);
      return out;
    });
    phase = polys.map(() => off);
  };

  const camLocal = new THREE.Vector3();
  const pos = new THREE.Vector3(), tan = new THREE.Vector3(), side = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  const write = () => {
    // kamera w układzie grupy: kropla zawsze po stronie zwróconej do kamery
    ctx.camera.getWorldPosition(camLocal);
    root.updateWorldMatrix(true, false);
    root.worldToLocal(camLocal);
    const ortho = (ctx.camera as THREE.OrthographicCamera).isOrthographicCamera;
    const viewDir = new THREE.Vector3();
    if (ortho) ctx.camera.getWorldDirection(viewDir).negate().transformDirection(inv.copy(root.matrixWorld).invert());
    let n = 0;
    polys.forEach((pl, k) => {
      for (const s of live[k]) {
        if (n >= cap) break;
        sample(pl, s, pos, tan);
        if (ortho) side.copy(viewDir); else side.subVectors(camLocal, pos);
        side.addScaledVector(tan, -side.dot(tan));
        if (side.lengthSq() < 1e-12) side.set(0, 0, 1);
        side.normalize();
        pos.addScaledVector(side, vesselRadius(pl.id, pos.y, s / pl.len) + DROP_R * 0.8);
        q.setFromUnitVectors(_t.set(1, 0, 0), tan); // dłuższa oś kropli (x geometrii; spłaszczona jest oś y) wzdłuż toru
        m4.compose(pos, q, one);
        drops.setMatrixAt(n++, m4);
      }
    });
    drops.count = n;
    drops.instanceMatrix.needsUpdate = true;
    const lg = glowFor(liverAge) / GLOW_PEAK;
    liverMat.uniforms.uGlow.value = lg;
    for (const m of liverMeshes) m.visible = lg > 0.02; // bez rozbłysku wątroba nie kosztuje nic (brak wywołania rysowania)
    const fk = Math.min(1, flashAge / GLOW_SEC);
    flashMat.uniforms.uGlow.value = 1 - fk;
    flash.visible = fk < 1;
    flash.scale.setScalar(1 + 0.8 * fk);
  };

  setPaths(ctx.paths);

  return {
    update(f: Signature3DFrame) {
      if (!polys.length) return;
      if (!started || f.seeked) { steady(f.state01, 0.5); started = true; }
      if (f.paused || ctx.reducedMotion) {
        steady(f.state01, 0.5);
        liverAge = GLOW_SEC * 0.35; // wątroba rozjaśniona (ok. połowy szczytu)
        flashAge = GLOW_SEC;
        write();
        return;
      }
      const step = dropSpeedMS(f.state01) * f.dtSec;
      const sp = dropSpacingM(f.state01);
      polys.forEach((pl, k) => {
        const L = live[k];
        for (let i = 0; i < L.length; i++) L[i] += step;
        for (let i = L.length - 1; i >= 0; i--) {
          if (L[i] >= pl.len) {
            L.splice(i, 1);
            if (pl.id === RECEIVER_TRACKS.liver) liverAge = 0;
            if (pl.id === RECEIVER_TRACKS.muscle) flashAge = 0;
          }
        }
        phase[k] += step / sp;
        while (phase[k] >= 1) {
          phase[k] -= 1;
          L.push(phase[k] * sp);
        }
      });
      liverAge += f.dtSec;
      flashAge += f.dtSec;
      write();
    },
    setPaths,
    dispose() {
      for (const m of liverMeshes) m.geometry.dispose();
      dropGeo.dispose();
      dropMat.dispose();
      liverMat.dispose();
      flashMat.dispose();
      flash.geometry.dispose();
      drops.dispose();
      ctx.scene.remove(root);
    },
  };
};

export default createSignature3D;
