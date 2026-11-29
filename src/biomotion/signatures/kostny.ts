/**
 * Wtyczka 3D wyróżnika układu kostnego: KONSTRUKCJA (M6_SPECYFIKACJE_WYROZNIKOW.md W2, KONTRAKT_WYROZNIKA.md §4).
 *
 * Jeden ruch: fala rozjaśnienia biegnie wewnątrz kości nogi podporowej (stopa → podudzie → udo → miednica →
 * odcinek lędźwiowy) raz na krok biegu, w materiale kości (emisja + lekka „podpowierzchniowość”), bez strzałek.
 *
 * Reguła (te same liczby co w 2D, src/atlas/signatures/kostny.tsx):
 *  - czas przejścia fali = kontakt stopy ok. 0,24–0,27 s (fakt kostny.metric.kontakt_stopy_z_podlozem) → 0,25 s × 4
 *    (chip „zwolnione ×4”) = 1 s; przerwa 0,8 s umowna (nic nie koduje);
 *  - szczyt jasności w 42% przejścia: szczyt nacisku podłoża w 35–50% kontaktu (fakt
 *    kostny.metric.szczyt_nacisku_podloza_na_stope, measuredAt); jedna, stała jasność szczytu;
 *  - state01 = 0 (stanie): fala nie biegnie; „Co się zmieniło”, pauza i prefers-reduced-motion: stopklatka
 *    w szczycie, cała noga podporowa jasna.
 *
 * Poziomy (ten sam ruch, inna gęstość):
 *  - Low: kolejne zapalanie 5 grup kości bez gradientu; rysowana jest tylko grupa, w której jest fala
 *    (zakres rysowania geometrii posortowanej po grupach), materiał nieprzezroczysty, bez nakładek;
 *  - High i wyżej: ciągły gradient jasności wzdłuż toru load_path_r (parametr toru w atrybucie wierzchołka),
 *    lekkie rozjaśnienie owinięte światłem (namiastka SSS).
 * Kontrast (M6, uwaga Dyrygenta na pokaz): szczyt fali to jaśniejsza, ciepła biel z emisją, a nie sam bone.light,
 * który prawie nie różni się od kości kontekstowej; do tego delikatna poświata przy krawędziach kości (fresnel)
 * na obu poziomach. Koszt: kilka instrukcji w tym samym przebiegu.
 * Nakładka leży na powierzchni kości (polygonOffset) i odrzuca piksele, gdzie fali nie ma, więc poza falą
 * widać zwykły materiał kości odbiorcy.
 *
 * Założenie wobec odbiorcy (do potwierdzenia przez Wizualizatora): `ctx.meshes(meshId)` zwraca siatki z trójkątami
 * TEJ struktury (dla plików wspólnych: podzbiór trójkątów po atrybucie `_id`), w układzie świata odbiorcy.
 */
import * as THREE from 'three';
import type { CreateSignature3D, Signature3DFrame, SignaturePath } from './contract';

const CONTACT_SEC = 0.25;
const SLOWDOWN = 4;
const WAVE_SEC = CONTACT_SEC * SLOWDOWN;
const GAP_SEC = 0.8;
const PEAK_AT = 0.42;
const EMIT_BASE = 0.35; // emisja kości w sprincie (palette.json, emission.max dla poziomu 1)

/** Grupy kości nogi podporowej (prawej) w kolejności fali. */
const GROUPS: string[][] = [
  ['Calcaneus.r', 'Talus.r', 'Navicular bone.r', 'Cuboid bone.r', 'Medial cuneiform bone.r', 'Intermediate cuneiform bone.r',
    'Lateral cuneiform bone.r', 'First metatarsal bone.r', 'Second metatarsal bone.r', 'Third metatarsal bone.r',
    'Fourth metatarsal bone.r', 'Fifth metatarsal bone.r'],
  ['Tibia.r', 'Fibula.r', 'Medial meniscus.r', 'Lateral meniscus.r'],
  ['Femur.r'],
  ['Hip bone.r', 'Sacrum'],
  ['Vertebra L1', 'Vertebra L2', 'Vertebra L3', 'Vertebra L4', 'Vertebra L5', 'Intervertebral disc T12-L1',
    'Intervertebral disc L1-L2', 'Intervertebral disc L2-L3', 'Intervertebral disc L3-L4', 'Intervertebral disc L4-L5',
    'Intervertebral disc L5-S1'],
];

export function waveEnvelope(phase: number): number {
  if (phase <= 0 || phase >= 1) return 0;
  const s = phase < PEAK_AT ? phase / PEAK_AT : (1 - phase) / (1 - PEAK_AT);
  return Math.sin((Math.PI / 2) * s) ** 2;
}

/** Parametr toru 0..1 najbliższego punktu łamanej dla punktu p (wszystko w układzie sceny). */
function pathParam(p: THREE.Vector3, pts: THREE.Vector3[], cum: number[], total: number, tmp: THREE.Vector3, seg: THREE.Vector3): number {
  let best = Infinity, bestT = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    seg.subVectors(pts[i + 1], pts[i]);
    const l2 = seg.lengthSq() || 1e-12;
    const u = Math.max(0, Math.min(1, tmp.subVectors(p, pts[i]).dot(seg) / l2));
    const d = tmp.copy(pts[i]).addScaledVector(seg, u).distanceToSquared(p);
    if (d < best) { best = d; bestT = (cum[i] + u * Math.sqrt(l2)) / total; }
  }
  return bestT;
}

export const createSignature3D: CreateSignature3D = (ctx) => {
  const high = ctx.quality !== 'Low';
  const root = new THREE.Group();
  root.name = 'signature:KONSTRUKCJA';
  ctx.scene.add(root);

  // ---------------------------------------------------------------- tor (oś fali)
  let track: SignaturePath | undefined = ctx.paths.find((p) => p.id === 'load_path_r');
  const trackPts = (track?.points ?? []).map((v) => v.clone());
  const cum = [0];
  for (let i = 1; i < trackPts.length; i++) cum.push(cum[i - 1] + trackPts[i].distanceTo(trackPts[i - 1]));
  const total = cum[cum.length - 1] || 1;

  // ---------------------------------------------------------------- geometria: kości nogi, posortowane po grupach
  ctx.scene.updateWorldMatrix(true, false);
  const toLocal = new THREE.Matrix4().copy(ctx.scene.matrixWorld).invert();
  const pos: number[] = [], nor: number[] = [], grp: number[] = [], par: number[] = [];
  const ranges: { start: number; count: number; t0: number; t1: number }[] = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), tmp = new THREE.Vector3(), sg = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  GROUPS.forEach((names, g) => {
    const start = pos.length / 3;
    let t0 = 1, t1 = 0;
    for (const name of names) {
      for (const mesh of ctx.meshes(`za:${name}`) ?? []) {
        mesh.updateWorldMatrix(true, false);
        const M = new THREE.Matrix4().multiplyMatrices(toLocal, mesh.matrixWorld);
        nm.getNormalMatrix(M);
        const geo = mesh.geometry;
        const P = geo.getAttribute('position'), N = geo.getAttribute('normal'), I = geo.getIndex();
        const count = I ? I.count : P.count;
        for (let k = 0; k < count; k++) {
          const i = I ? I.getX(k) : k;
          v.fromBufferAttribute(P, i).applyMatrix4(M);
          if (N) n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); else n.set(0, 1, 0);
          pos.push(v.x, v.y, v.z);
          nor.push(n.x, n.y, n.z);
          grp.push(g);
          const t = trackPts.length > 1 ? pathParam(v, trackPts, cum, total, tmp, sg) : g / (GROUPS.length - 1);
          par.push(t);
          t0 = Math.min(t0, t); t1 = Math.max(t1, t);
        }
      }
    }
    ranges.push({ start, count: pos.length / 3 - start, t0, t1 });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geometry.setAttribute('aGroup', new THREE.Float32BufferAttribute(grp, 1));
  geometry.setAttribute('aT', new THREE.Float32BufferAttribute(par, 1));
  const groupCenter = ranges.map((r) => (r.count ? (r.t0 + r.t1) / 2 : -1));

  // ---------------------------------------------------------------- materiał: kość rozjaśniona falą
  const u = {
    uSys: { value: new THREE.Color(ctx.color(ctx.colors.system)) },
    uLight: { value: new THREE.Color(ctx.color(ctx.colors.light)) },
    // szczyt fali: bone.light rozjaśniony w stronę ciepłej bieli (odróżnia się od matowej kości kontekstowej)
    uPeak: { value: new THREE.Color(ctx.color(ctx.colors.light)).lerp(new THREE.Color('#FFF6E2'), 0.4) },
    uAmp: { value: 0 },
    uFront: { value: 0 },
    uWidth: { value: 0.14 },
    uK: { value: [0, 0, 0, 0, 0] },
    uHigh: { value: high ? 1 : 0 },
    uAll: { value: 0 },
  };
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.66, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  material.depthFunc = THREE.LessEqualDepth;
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGroup; attribute float aT; varying float vGroup; varying float vT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGroup = aGroup; vT = aT;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uSys; uniform vec3 uLight; uniform vec3 uPeak; uniform float uAmp, uFront, uWidth, uHigh, uAll; uniform float uK[5];
        varying float vGroup; varying float vT;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        float kLow = uK[int(vGroup + .5)];
        float d = (vT - uFront) / uWidth;
        float kHigh = exp(-d * d);
        float k = uAmp * mix(mix(kLow, kHigh, uHigh), 1., uAll);
        if (k < .03) discard; // poza falą zostaje materiał kości odbiorcy`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(uSys, uPeak, k);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float fres = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.);
        // poświata w kości: mocniejsza emisja w szczycie + jasna obwódka przy krawędziach (fresnel), oba poziomy
        totalEmissiveRadiance = diffuseColor.rgb * (${EMIT_BASE.toFixed(2)} + .35 * k) + uPeak * (fres * .55 * k) + uLight * (.18 * k * uHigh);`);
  };
  material.customProgramCacheKey = () => 'signature-konstrukcja';
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'konstrukcja:fala';
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.visible = false;
  root.add(mesh);

  // ---------------------------------------------------------------- klatka
  const setRange = (fromG: number, toG: number) => {
    const a = ranges[fromG], b = ranges[toG];
    geometry.setDrawRange(a.start, b.start + b.count - a.start);
  };
  return {
    update(frame: Signature3DFrame) {
      const amp = Math.max(0, Math.min(1, frame.state01));
      if (amp < 0.001 || !pos.length) { mesh.visible = false; return; }
      const still = frame.paused || frame.changeView || ctx.reducedMotion;
      if (still) {
        // stopklatka w szczycie: cała noga podporowa jasna
        u.uAll.value = 1;
        u.uAmp.value = amp;
        geometry.setDrawRange(0, Infinity);
        mesh.visible = true;
        return;
      }
      u.uAll.value = 0;
      const t = frame.timeSec % (WAVE_SEC + GAP_SEC);
      const phase = t / WAVE_SEC;
      const env = waveEnvelope(phase) * amp;
      if (env < 0.03) { mesh.visible = false; return; }
      const front = Math.min(1, phase);
      u.uAmp.value = env;
      u.uFront.value = front;
      if (high) {
        geometry.setDrawRange(0, Infinity);
      } else {
        // Low: zapala się grupa, w której jest czoło fali (bez gradientu); rysujemy tylko ją
        let g = 0, best = Infinity;
        groupCenter.forEach((c, i) => { if (c >= 0 && Math.abs(c - front) < best) { best = Math.abs(c - front); g = i; } });
        const k = u.uK.value;
        for (let i = 0; i < k.length; i++) k[i] = i === g ? 1 : 0;
        setRange(g, g);
      }
      mesh.visible = true;
    },
    setPaths(paths: SignaturePath[]) {
      // tor jest wpisany w geometrię przy tworzeniu; nowe ujęcie tego samego toru niczego nie zmienia
      track = paths.find((p) => p.id === 'load_path_r') ?? track;
    },
    dispose() {
      root.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
};

export default createSignature3D;
