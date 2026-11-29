/**
 * F5 akt 1 (M7_WPIECIE_DO_FILMU §2, typ T3): wyróżniki w stylu filmu na sportowcu MPFB2, bez wtyczek atlasu.
 *
 * 1. KONSTRUKCJA w ujęciu `act01-shot02-shoes-treadmill` (u 0,133–0,255): bieg w zwolnionym tempie ×4 (język filmu,
 *    bez chipu); przy każdym kontakcie stopy z taśmą fala obciążenia biegnie w górę nogi podporowej
 *    (stopa → podudzie → udo → miednica → lędźwie), raz na krok. Czas przejścia = kontakt ok. 0,25 s × 4 = 1 s,
 *    szczyt jasności w 42% (te same reguły co wtyczka kostny.ts: waveEnvelope). Licznik HUD z faktu kostnego.
 * 2. PRACA w ujęciu `act01-shot05-thigh-cutaway` (u 0,533–0,667): na odsłoniętym czworogłowym uda (noga z przekrojem)
 *    26 włókien w składzie 42 / 35 / 23 (I / IIa / IIx, fakt miesniowy.metric.sklad_wlokien...) w odcieniach
 *    układu mięśniowego; moment 0 → 1 w ujęciu: najpierw migocze typ I, potem I + IIa, na końcu I + IIa + połowa IIx
 *    (fakt rekrutowane_wlokna_miesniowe; „część” bez liczby = połowa, ilustracja). Licznik HUD: ATP „nawet ok. 1000×”.
 * Ruch tylko z czasu filmu (pauza = stopklatka). Koszt: 1 opaska + 26 rurek, materiały bez przezroczystości warstw.
 */
import * as THREE from 'three';
import { waveEnvelope } from '../biomotion/signatures/kostny';
import { compensateHexForAgX } from '../biomotion/look/agx';
import { createFactHudSwitch } from './filmFactHud';

const SHOT2: [number, number] = [0.133, 0.255];
const SHOT5: [number, number] = [0.533, 0.667];
const SLOW = 0.25;           // zwolnione tempo ×4
const WAVE_SEC = 1.0;        // 0,25 s kontaktu × 4
const RAMP_U = 0.008;        // płynne wejście i wyjście ze zwolnienia (ok. 0,7 s)

const smooth = THREE.MathUtils.smoothstep;
/** odcienie układu mięśniowego (palette.json: muscle #C8553D, light #EE8A6E) */
const FIBER_HEX = { I: '#9E3F2C', IIa: '#C8553D', IIx: '#EE8A6E' } as const;
type FiberType = keyof typeof FIBER_HEX;

/** Uniformy przekroju skóry sportowca (shaders/cutawayShader.ts, tryb kulisty). */
type CutUniforms = { uCutProgress: { value: number }; uCutCenter: { value: THREE.Vector3 } };

export function createAct1Signatures(root: THREE.Object3D, cut: CutUniforms) {
  const bone = (n: string) => root.getObjectByName(n) ?? null;
  const legs = { l: ['foot_l', 'calf_l', 'thigh_l'].map(bone), r: ['foot_r', 'calf_r', 'thigh_r'].map(bone) };
  const pelvis = bone('pelvis'), spine = bone('spine_01');
  const ok = [...legs.l, ...legs.r, pelvis].every(Boolean);

  // ---------------------------------------------------------------- KONSTRUKCJA: opaska światła biegnąca w górę nogi
  const bandMat = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(compensateHexForAgX('#FFF3DC')) }, uK: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying vec3 vN; varying vec3 vV;\nvoid main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uColor; uniform float uK; varying vec2 vUv; varying vec3 vN; varying vec3 vV;\nvoid main(){ float v = sin(3.14159 * vUv.y); float rim = 1. - abs(dot(vN, vV)); gl_FragColor = vec4(uColor * uK * v * v * (0.55 + 0.9 * rim), 1.); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
  });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 28, 1, true), bandMat);
  band.frustumCulled = false; band.visible = false; band.renderOrder = 20;
  root.add(band);
  const RADII = [0.05, 0.058, 0.085, 0.15, 0.13]; // kostka, kolano, biodro, miednica, lędźwie (m, nad skórą)
  const BAND_H = 0.085;
  const pts = [0, 1, 2, 3, 4].map(() => new THREE.Vector3());
  let waveT = -1, waveLeg: 'l' | 'r' = 'r', support: 'l' | 'r' | null = null;
  const tA = new THREE.Vector3(), tB = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();

  function placeBand(s: number) {
    const L = legs[waveLeg];
    L[0]!.getWorldPosition(pts[0]); L[1]!.getWorldPosition(pts[1]); L[2]!.getWorldPosition(pts[2]);
    pelvis!.getWorldPosition(pts[3]);
    if (spine) spine.getWorldPosition(pts[4]); else pts[4].copy(pts[3]).add(new THREE.Vector3(0, 0.12, 0));
    for (const p of pts) root.worldToLocal(p); // opaska jest dzieckiem korzenia sportowca
    const seg = [0, 1, 2, 3].map((i) => pts[i].distanceTo(pts[i + 1]));
    let d = s * seg.reduce((a, b) => a + b, 0), i = 0;
    while (i < 3 && d > seg[i]) { d -= seg[i]; i++; }
    const f = Math.min(1, d / Math.max(1e-6, seg[i]));
    tA.lerpVectors(pts[i], pts[i + 1], f);
    tB.subVectors(pts[i + 1], pts[i]).normalize();
    band.position.copy(tA);
    band.quaternion.copy(q.setFromUnitVectors(up, tB));
    const r = THREE.MathUtils.lerp(RADII[i], RADII[i + 1], f);
    band.scale.set(r, BAND_H, r);
  }

  // ---------------------------------------------------------------- PRACA: włókna na odsłoniętym czworogłowym
  const fibers: { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; type: FiberType; idx: number; phase: number; base: THREE.Color; dim: THREE.Color }[] = [];
  const fiberGroup = new THREE.Group();
  fiberGroup.visible = false;
  let fibersBuilt = false;
  function buildFibers() {
    fibersBuilt = true;
    // noga z odsłonięciem ujęcia 5 (środek przekroju w Act01GymAwakening: x ≈ -0,14 m, udo)
    const cutX = -0.14, wx = (o: THREE.Object3D | null) => (o ? o.getWorldPosition(new THREE.Vector3()).x : 0);
    const L = Math.abs(wx(legs.l[2]) - cutX) < Math.abs(wx(legs.r[2]) - cutX) ? legs.l : legs.r;
    const thigh = L[2], knee = L[1];
    const muscle = root.getObjectByName('Layer_Muscular_Body') as THREE.Mesh | null;
    if (!thigh || !knee) return;
    thigh.add(fiberGroup);
    const hip = thigh.getWorldPosition(new THREE.Vector3()), kn = knee.getWorldPosition(new THREE.Vector3());
    const axis = kn.clone().sub(hip).normalize();
    const fwd = new THREE.Vector3(0, 0, -1).projectOnPlane(axis).normalize(); // biegacz patrzy w -Z
    const side = new THREE.Vector3().crossVectors(axis, fwd).normalize();
    const ray = new THREE.Raycaster();
    // skład 42 / 35 / 23 na 26 włókien: 11 / 9 / 6, przemieszane deterministycznie
    const types: FiberType[] = [...Array(11).fill('I'), ...Array(9).fill('IIa'), ...Array(6).fill('IIx')];
    const order = types.map((t, i) => ({ t, k: Math.sin(i * 12.9898) * 43758.5453 % 1 })).sort((a, b) => a.k - b.k).map((x) => x.t);
    const N = order.length, count: Record<FiberType, number> = { I: 0, IIa: 0, IIx: 0 };
    for (let n = 0; n < N; n++) {
      const ang = THREE.MathUtils.degToRad(-62 + (124 * n) / (N - 1));
      const dir = fwd.clone().multiplyScalar(Math.cos(ang)).addScaledVector(side, Math.sin(ang));
      const curve: THREE.Vector3[] = [];
      for (const t of [0.18, 0.36, 0.54, 0.72, 0.86]) {
        const c = hip.clone().lerp(kn, t);
        let p: THREE.Vector3 | null = null;
        if (muscle) {
          ray.set(c.clone().addScaledVector(dir, 0.3), dir.clone().negate());
          const hit = ray.intersectObject(muscle, false)[0];
          if (hit && hit.distance < 0.3) p = hit.point.clone().addScaledVector(dir, 0.0012);
        }
        if (p) curve.push(thigh.worldToLocal(p));
      }
      if (curve.length < 3) continue; // bez trafienia w mięsień nie ma włókna (nie zgadujemy powierzchni)
      const type = order[n];
      const hex = compensateHexForAgX(FIBER_HEX[type]);
      const mat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0, roughness: 0.55 });
      // włókno tylko w odsłoniętym miejscu: ta sama kula co wycięcie skóry (skóra nie zasłania głębią, bo bywa przezroczysta)
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uCutProgress = cut.uCutProgress; sh.uniforms.uCutCenter = cut.uCutCenter;
        sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vFibW;\nvoid main() {')
          .replace('#include <project_vertex>', '#include <project_vertex>\n  vFibW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uCutProgress; uniform vec3 uCutCenter; varying vec3 vFibW;\nvoid main() {\n  if (length((vFibW - uCutCenter) * vec3(1.0, 0.72, 1.0)) > uCutProgress - 0.012) discard;');
      };
      mat.customProgramCacheKey = () => 'act1-fiber-cut';
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve), 24, 0.0022, 5, false), mat);
      mesh.renderOrder = 6;
      fiberGroup.add(mesh);
      fibers.push({ mesh, mat, type, idx: count[type]++, phase: (n * 0.618) % 1, base: mat.color.clone(), dim: mat.color.clone().multiplyScalar(0.45) });
    }
  }

  if (import.meta.env.DEV) (window as unknown as { __act1Sig?: unknown }).__act1Sig = { band, bandMat, fiberGroup, fibers }; // pomiar i zrzuty
  const hudBone = createFactHudSwitch('kostny.metric.szczyt_nacisku_podloza_na_stope');
  const hudAtp = createFactHudSwitch('miesniowy.metric.zapotrzebowanie_miesni_na_atp');
  let filmT = 0;
  const footY = [new THREE.Vector3(), new THREE.Vector3()];

  return {
    /** mnożnik tempa chodu i taśmy (zwolnione ×4 w ujęciu 2) */
    slowFactor(u: number) {
      const k = smooth(u, SHOT2[0], SHOT2[0] + RAMP_U) * (1 - smooth(u, SHOT2[1] - RAMP_U, SHOT2[1]));
      return THREE.MathUtils.lerp(1, SLOW, k);
    },
    /** wywołanie po aktualizacji szkieletu; dt = czas filmu (0 w pauzie) */
    update(u: number, dt: number) {
      if (!ok) return;
      filmT += dt;
      // KONSTRUKCJA
      const in2 = u >= SHOT2[0] && u <= SHOT2[1];
      hudBone.set(in2);
      if (in2) {
        legs.l[0]!.getWorldPosition(footY[0]); legs.r[0]!.getWorldPosition(footY[1]);
        const now: 'l' | 'r' = footY[0].y < footY[1].y ? 'l' : 'r';
        if (Math.abs(footY[0].y - footY[1].y) > 0.012 && now !== support) {
          if (support !== null && (waveT < 0 || waveT > 0.75)) { waveT = 0; waveLeg = now; } // kontakt stopy podporowej
          support = now;
        }
      } else { support = null; waveT = -1; }
      if (waveT >= 0) waveT += dt / WAVE_SEC;
      if (in2 && waveT >= 0 && waveT < 1) {
        band.visible = true;
        bandMat.uniforms.uK.value = 1.25 * waveEnvelope(waveT);
        placeBand(Math.min(1, waveT * 1.08));
      } else band.visible = false;

      // PRACA
      const in5 = u >= SHOT5[0] && u <= SHOT5[1];
      hudAtp.set(in5 && u > SHOT5[0] + 0.012);
      if (in5 && !fibersBuilt) buildFibers();
      fiberGroup.visible = in5 && fibers.length > 0;
      if (fiberGroup.visible) {
        const l = (u - SHOT5[0]) / (SHOT5[1] - SHOT5[0]);           // moment 0 → 1 w ujęciu
        const hz = THREE.MathUtils.lerp(1.1, 3.2, smooth(l, 0.1, 0.9)); // tempo migotania stopień 1 → 3 (ilustracja)
        const fadeOut = 1 - smooth(l, 0.93, 1);
        for (const f of fibers) {
          const active = f.type === 'I' ? true : f.type === 'IIa' ? l > 0.35 : l > 0.65 && f.idx % 2 === 0;
          const s = Math.max(0, Math.sin((filmT * hz + f.phase) * Math.PI * 2));
          f.mat.emissiveIntensity = active ? (0.15 + 1.6 * s ** 6) * fadeOut : 0;
          f.mat.color.copy(active ? f.base : f.dim); // nie pracuje: przygaszone (pełny kolor tylko pracujące)
        }
      }
    },
    dispose() {
      hudBone.dispose(); hudAtp.dispose();
      band.removeFromParent(); band.geometry.dispose(); bandMat.dispose();
      fiberGroup.removeFromParent();
      for (const f of fibers) { f.mesh.geometry.dispose(); f.mat.dispose(); }
    },
  };
}
