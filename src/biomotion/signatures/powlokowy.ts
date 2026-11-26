/**
 * Wyróżnik CIEPŁO (skóra), wersja 3D. Kontrakt: KONTRAKT_WYROZNIKA.md §4 (signatures/contract.ts),
 * specyfikacja: docs/atlas_rezyser/M6_SPECYFIKACJE_WYROZNIKOW.md §W4 (te same reguły co 2D: src/atlas/signatures/powlokowy.tsx).
 *
 * Jeden ruch: STRUMIEŃ w ścianie żył skóry (vascularFlowShader w wersji minimalnej): nieprzezroczysta rura wzdłuż toru
 * żyły, w której płyną jasne pasy. Tempo pętli 2,6 / 1,6 / 1,0 s na odstęp pasów dla stopni 1 / 2 / 3, dłuższy pas
 * = więcej krwi. Stopnie: spoczynek 2, przejście do „Koniec treningu”: najpierw 1 (start pracy, zwężenie naczyń skóry),
 * potem wzrost do 3 (fakty: powlokowy.summary.sprint, role.vessels_sup / great_saphenous / cephalic .sprint; krok umowny,
 * chip „ilustracja”).
 * Krople potu: instancje nieprzezroczyste (Low: matowe, 150; High: połysk, 400) z public/atlas/powlokowy/signature/
 * drops.json; gęstość na m² czoło : dłoń = 14 : 1 z faktu metric.pot_czolo_i_dlon. Kropla powiększona (chip „powiększone”). Pojawiają się tylko przy zmianie
 * momentu (po wzroście przepływu), bez ruchu w pętli.
 * Poświata skóry: materiał planszy (bindings.json → look, uState) — wtyczka jej nie dubluje.
 *
 * Budżet Low (Intel UHD, 1440×900): ≤ 1 ms GPU. Bez półprzezroczystości, bez postprocesu: 3 rury (6 ścianek obwodu,
 * ok. 1 segment na 1 cm toru) + 1 InstancedMesh kropli (ikosaedr poziomu 0, 150 instancji) = 4 wywołania rysowania.
 */
import * as THREE from 'three';
import { createDropletGeometry } from '../particles/shapes';
import type { CreateSignature3D, Signature3DContext, Signature3DFrame, Signature3DHandle, SignaturePath } from './contract';

const BASE = import.meta.env.BASE_URL;
const PERIOD = [2.6, 1.6, 1.0];
const STORY = { dipEnd: 0.9, holdEnd: 1.5, riseEnd: 3.0 };
const SKIN_CTX = '#9AA4B5';
/** Odstęp pasów w żyle (m) i długość pasa przy stopniu 1 / 3 (ułamek odstępu). */
const SPACING = 0.12;
const BAND = [0.22, 0.46];
const TUBE_R = 0.0042;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };

/** Ten sam przebieg co 2D (powlokowy.tsx → heatState). */
function heatState(state01: number, tSinceUp: number | null): { degree: number; drops: number } {
  if (tSinceUp === null) return { degree: 2 + state01, drops: smooth((state01 - 0.5) / 0.5) };
  const t = tSinceUp;
  if (t < STORY.dipEnd) return { degree: 2 - smooth(t / STORY.dipEnd), drops: 0 };
  if (t < STORY.holdEnd) return { degree: 1, drops: 0 };
  const k = smooth((t - STORY.holdEnd) / (STORY.riseEnd - STORY.holdEnd));
  return { degree: 1 + 2 * k, drops: k };
}
function periodFor(degree: number): number {
  const d = Math.max(1, Math.min(3, degree));
  const i = Math.min(1, Math.floor(d - 1));
  return PERIOD[i] + (PERIOD[i + 1] - PERIOD[i]) * (d - 1 - i);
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
  uniform float uPhase;   // przesunięcie pasów (odstępy)
  uniform float uSpacing; // m
  uniform float uBand;    // długość pasa (ułamek odstępu)
  uniform vec3 uVein;
  uniform vec3 uCore;
  varying float vS;
  varying vec3 vN;
  void main() {
    float f = fract(vS / uSpacing - uPhase);
    // pas: miękki przód i tył (bez przezroczystości: tylko kolor)
    float band = smoothstep(0.0, 0.06, f) * (1.0 - smoothstep(uBand - 0.06, uBand, f));
    float lam = 0.55 + 0.45 * max(0.0, dot(normalize(vN), normalize(vec3(-0.35, 0.55, 0.75))));
    vec3 c = mix(uVein * lam, uCore * (0.75 + 0.25 * lam), band);
    gl_FragColor = vec4(c, 1.0);
  }`;

interface Drop { p: [number, number, number]; n: [number, number, number]; c: string }
let dropsCache: Promise<Drop[]> | null = null;
function loadDrops(): Promise<Drop[]> {
  dropsCache ??= fetch(`${BASE}atlas/powlokowy/signature/drops.json`)
    .then((r) => (r.ok ? r.json() : { drops: [] }))
    .then((d: { drops: Drop[] }) => d.drops)
    .catch(() => []);
  return dropsCache;
}
/** Z-Anatomy (metry, przód −Y, Z w górę) → three (x, z, −y), jak atlas3d/engine.ts `za`. */
const za = (p: readonly number[]) => new THREE.Vector3(p[0], p[2], -p[1]);

export const createSignature3D: CreateSignature3D = (ctx: Signature3DContext): Signature3DHandle => {
  const low = ctx.quality === 'Low';
  const group = new THREE.Group();
  group.name = 'signature:CIEPLO';
  ctx.scene.add(group);

  const veinHex = ctx.color('#3E6FD8'); // kolor żył z palety (profil wyglądu przez ctx.color)
  const streamMat = new THREE.ShaderMaterial({
    vertexShader: STREAM_VS,
    fragmentShader: STREAM_FS,
    uniforms: {
      uPhase: { value: 0 },
      uSpacing: { value: SPACING },
      uBand: { value: BAND[0] },
      uVein: { value: new THREE.Color(veinHex) },
      uCore: { value: new THREE.Color(ctx.color('#EEF3FF')) },
    },
  });

  let tubes: THREE.Mesh[] = [];
  const buildTubes = (paths: SignaturePath[]) => {
    for (const t of tubes) { group.remove(t); t.geometry.dispose(); }
    tubes = paths.filter((p) => p.points.length > 1).map((p) => {
      const curve = new THREE.CatmullRomCurve3(p.points, false, 'centripetal');
      const len = curve.getLength();
      const segs = Math.max(8, Math.round(len / (low ? 0.01 : 0.006)));
      const radial = low ? 6 : 10;
      const geo = new THREE.TubeGeometry(curve, segs, TUBE_R, radial, false);
      // aS: długość łuku (m) wzdłuż toru; uv.x Tube = u ∈ [0,1] → s = u·len
      const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
      const s = new Float32Array(uv.count);
      for (let i = 0; i < uv.count; i++) s[i] = uv.getX(i) * len;
      geo.setAttribute('aS', new THREE.BufferAttribute(s, 1));
      const m = new THREE.Mesh(geo, streamMat);
      m.name = `stream:${p.id}`;
      m.frustumCulled = true;
      group.add(m);
      return m;
    });
  };
  buildTubes(ctx.paths);

  // krople potu (instancje nieprzezroczyste)
  const maxDrops = low ? 150 : 400;
  // promień 8 mm: w kadrze całego ciała (ok. 2,6 mm na piksel przy 1440×900) kropla musi mieć kilka pikseli → chip „powiększone”
  const dropGeo = createDropletGeometry(0.008, low ? 0 : 1);
  const dropMat = low
    ? new THREE.MeshLambertMaterial({ color: ctx.color(SKIN_CTX) })
    : new THREE.MeshStandardMaterial({ color: ctx.color(SKIN_CTX), roughness: 0.18, metalness: 0.0 });
  const drops = new THREE.InstancedMesh(dropGeo, dropMat, maxDrops);
  drops.name = 'drops:pot';
  drops.count = 0;
  drops.visible = false;
  group.add(drops);
  let dropBase: THREE.Matrix4[] = [];
  void loadDrops().then((list) => {
    const up = new THREE.Vector3(0, 1, 0);
    dropBase = list.slice(0, maxDrops).map((d) => {
      const pos = za(d.p);
      const nrm = za(d.n).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(up, nrm); // spłaszczenie kropli wzdłuż normalnej skóry
      return new THREE.Matrix4().compose(pos, q, new THREE.Vector3(1, 1, 1));
    });
    drops.count = dropBase.length;
    lastDropK = -1; // wymuś zapis macierzy
  });

  // stan
  let phase = 0;
  let prev01 = 0;
  let upAt: number | null = null;
  let lastDropK = -1;
  const tmp = new THREE.Matrix4();
  const sc = new THREE.Matrix4();

  const setDrops = (k: number) => {
    const kk = Math.round(k * 50) / 50; // macierze tylko przy zmianie (przejście momentu), nie co klatkę
    if (kk === lastDropK) return;
    lastDropK = kk;
    drops.visible = kk > 0 && dropBase.length > 0;
    if (!drops.visible) return;
    for (let i = 0; i < dropBase.length; i++) {
      sc.makeScale(kk, kk, kk);
      tmp.copy(dropBase[i]).multiply(sc);
      drops.setMatrixAt(i, tmp);
    }
    drops.instanceMatrix.needsUpdate = true;
  };

  return {
    update(f: Signature3DFrame) {
      const still = f.paused || ctx.reducedMotion;
      if (f.seeked || still) upAt = null;
      else if (f.state01 > prev01 && prev01 < 0.05) upAt = f.timeSec;
      if (f.state01 < prev01) upAt = null;
      prev01 = f.state01;
      const t = upAt === null ? null : f.timeSec - upAt;
      const st = f.changeView ? { degree: 3, drops: 1 } : heatState(f.state01, t === null || t > STORY.riseEnd + 1 ? null : t);
      if (!still) phase = (phase + f.dtSec / periodFor(st.degree)) % 1;
      else phase = 0.5;
      const d01 = (Math.max(1, Math.min(3, st.degree)) - 1) / 2;
      streamMat.uniforms.uPhase.value = phase;
      streamMat.uniforms.uBand.value = BAND[0] + (BAND[1] - BAND[0]) * d01;
      setDrops(st.drops);
    },
    setPaths(paths: SignaturePath[]) { buildTubes(paths); },
    dispose() {
      for (const t of tubes) t.geometry.dispose();
      streamMat.dispose();
      dropGeo.dispose();
      dropMat.dispose();
      drops.dispose();
      ctx.scene.remove(group);
    },
  };
};

export default createSignature3D;
