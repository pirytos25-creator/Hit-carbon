/**
 * Wtyczka 3D wyróżnika mózgu: OBSZAR (docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W11,
 * kontrakt docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §4, src/biomotion/signatures/contract.ts).
 *
 * Dwa elementy, jeden ruch w pętli:
 *  1. Krople mleczanu (pętla): instancje kropli (createDropletGeometry) płyną torem blood_brain z flows3d.json:
 *     t. szyjna wewnętrzna → t. środkowa mózgu (M1, M2) → t. bruzdy środkowej, na końcu wnikają w korę ruchową (maleją do zera).
 *     W głębi (za płatem skroniowym, w szczelinie bocznej) zasłania je kora (zwykły test głębi, bez prześwitywania);
 *     na korze krople są odsunięte od toru na zewnątrz o promień, żeby nie ginęły w nieprzezroczystej korze (wniosek M6 nr 4).
 *  2. Rozjaśnienie obszarów (tylko w przejściu momentu, nie w pętli): kora ruchowa (zakręt przedśrodkowy, płacik
 *     okołośrodkowy) i móżdżek dostają jaśniejszą, nieprzezroczystą warstwę, która rozlewa się od miejsca dopływu krwi
 *     (koniec toru) i od szczytu móżdżku; front fali = state01 (przejście 0,9 s liczy odbiorca). W spoczynku warstwy nie ma.
 *
 * Reguła kropli (ta sama co w 2D, src/atlas/signatures/mozg.tsx):
 *  - gęstość ∝ udział mleczanu w energii mózgu z faktów checked: „ok. 8” → „do ok. 27” %, ok. 3,4 raza gęściej;
 *  - prędkość stała i poglądowa 0,07 m/s (chip „ruch poglądowy”); stała, bo przepływ krwi przez mózg przy ciężkim wysiłku
 *    wraca w stronę wyjściowego (fakt mozg.metric.przeplyw_krwi_przez_mozg);
 *  - przy zmianie state01 zmienia się tylko częstość nowych kropli; płynące nie przyspieszają.
 * Low: do 100 kropli (sprint ok. 78, spoczynek ok. 23), bez przezroczystości. High i wyżej: do 300 (sprint ok. 160).
 * prefers-reduced-motion i pauza: stopklatka (krople rozłożone co odstęp bieżącego momentu, obszary według state01).
 */
import * as THREE from 'three';
import type { CreateSignature3D, Signature3DContext, Signature3DFrame, Signature3DHandle, SignaturePath } from './contract';
import { createDropletGeometry } from '../particles/shapes';
import FACTS from '../../atlas/data/facts/mozg.json';

// ---------------------------------------------------------------- reguła (wspólna z 2D)
const CHECKED = new Set(['checked_agent', 'checked_human', 'checked']);
interface FactRow { id: string; value?: string; status?: string }
const rows = (FACTS as { facts: FactRow[] }).facts;
const factValue = (id: string) => {
  const f = rows.find((x) => x.id === id);
  return f && CHECKED.has(f.status ?? '') ? f.value : undefined;
};
const firstNumber = (v: string | undefined) => {
  const m = (v ?? '').match(/(\d+(?:,\d+)?)/);
  return m ? parseFloat(m[1].replace(',', '.')) : null;
};
const HERO_ID = 'mozg.metric.mleczan_z_krwi_jako_paliwo_mozgu';
const SHARE_SPRINT = firstNumber(factValue(HERO_ID)) ?? 27;
const SHARE_REST = firstNumber(factValue(`${HERO_ID}.rest`)) ?? 8;
export const lactateShare = (s01: number) => SHARE_REST + (SHARE_SPRINT - SHARE_REST) * s01;

const SPEED_M_S = 0.07;
/** Odstęp kropli (m) dla state01; `sprintSpacing` zależy od poziomu jakości (Low rzadziej). */
export const dropSpacingM = (s01: number, sprintSpacing: number) => (sprintSpacing * SHARE_SPRINT) / lactateShare(s01);
const DEEP_TO = 0.53; // ułamek toru, od którego tor biegnie po korze (plate_mozg.py: t. bruzdy środkowej podniesiona na powierzchnię)
const ENTER_FROM = 0.8; // od tego miejsca krople wnikają w korę

/** Siatki obszarów, które rozjaśniają się w przejściu (meshId z bindings.json), z grupą fali. */
const MOTOR = ['za:Precentral gyrus.l', 'za:Precentral gyrus.r', 'za:Paracentral gyrus and sulcus*.l', 'za:Paracentral gyrus and sulcus*.r'];
const CEREBELLUM = [
  ...['Anterior quadrangular lobule', 'Posterior quadrangular lobule', 'Superior semilunar lobule', 'Inferior semilunar lobule',
    'Gracile lobule', 'Biventral lobule', 'Tonsil of cerebellum', 'Flocculus', 'Wing of central lobule']
    .flatMap((n) => [`za:${n}.l`, `za:${n}.r`]),
  ...['Culmen', 'Declive', 'Folium of vermis', 'Tuber of vermis', 'Pyramis of vermis', 'Uvula of vermis', 'Nodule of vermis',
    'Lingula of cerebellum', 'Central lobule'].map((n) => `za:${n}`),
];

// ---------------------------------------------------------------- tor
interface Poly { p: THREE.Vector3[]; cum: number[]; len: number }
function poly(points: THREE.Vector3[]): Poly {
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + points[i].distanceTo(points[i - 1]));
  return { p: points, cum, len: cum[cum.length - 1] };
}
function pointAt(pl: Poly, s: number, out: THREE.Vector3) {
  const { p, cum } = pl;
  if (s <= 0) return out.copy(p[0]);
  if (s >= pl.len) return out.copy(p[p.length - 1]);
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
  return out.lerpVectors(p[lo], p[hi], (s - cum[lo]) / (cum[hi] - cum[lo] || 1));
}

// ---------------------------------------------------------------- rozjaśnienie obszarów
type MeshRef = { mesh: THREE.Mesh; id: number };
function meshRefs(ctx: Signature3DContext, meshId: string): MeshRef[] {
  const r = ctx.meshes(meshId) as unknown as (MeshRef | THREE.Mesh)[] | null;
  if (!r) return [];
  return r.map((x) => ((x as MeshRef).mesh ? (x as MeshRef) : { mesh: x as THREE.Mesh, id: -1 }));
}

/** Kopia trójkątów grupy w układzie grupy wyróżnika z atrybutem aD = odległość od ziarna fali / największa odległość (0..1). */
function glowGeometry(ctx: Signature3DContext, ids: string[], seed: THREE.Vector3 | 'top'): { pos: number[]; nor: number[]; d: number[] } {
  const inv = new THREE.Matrix4().copy(ctx.scene.matrixWorld).invert();
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  const pos: number[] = [], nor: number[] = [];
  for (const meshId of ids) {
    for (const { mesh, id } of meshRefs(ctx, meshId)) {
      const g = mesh.geometry;
      const P = g.getAttribute('position'), N = g.getAttribute('normal'), I = g.getAttribute('_id');
      const idx = g.getIndex();
      if (!P) continue;
      if (mesh.parent) mesh.updateWorldMatrix(true, false);
      const m = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
      nm.getNormalMatrix(m);
      const count = idx ? idx.count : P.count;
      for (let t = 0; t + 2 < count; t += 3) {
        const ks = [0, 1, 2].map((j) => (idx ? idx.getX(t + j) : t + j));
        if (id >= 0 && I && ks.some((k) => Math.round(I.getX(k)) !== id)) continue;
        for (const k of ks) {
          v.fromBufferAttribute(P, k).applyMatrix4(m);
          if (N) n.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); else n.set(0, 1, 0);
          pos.push(v.x, v.y, v.z);
          nor.push(n.x, n.y, n.z);
        }
      }
    }
  }
  const d: number[] = [];
  if (!pos.length) return { pos, nor, d };
  let s = seed as THREE.Vector3;
  if (seed === 'top') { // szczyt grupy (oś „w górę” sceny = +Y): móżdżek rozjaśnia się od góry, od strony kory
    let best = -Infinity;
    for (let i = 0; i < pos.length; i += 3) if (pos[i + 1] > best) { best = pos[i + 1]; s = new THREE.Vector3(pos[i], pos[i + 1], pos[i + 2]); }
  }
  let max = 1e-6;
  for (let i = 0; i < pos.length; i += 3) { const dd = s.distanceTo(v.set(pos[i], pos[i + 1], pos[i + 2])); d.push(dd); max = Math.max(max, dd); }
  for (let i = 0; i < d.length; i++) d[i] /= max;
  return { pos, nor, d };
}

function glowMaterial(base: THREE.Color, light: THREE.Color) {
  return new THREE.ShaderMaterial({
    uniforms: { uReveal: { value: 0 }, uBase: { value: base }, uLight: { value: light } },
    vertexShader: /* glsl */ `
      attribute float aD; varying float vD; varying vec3 vN; varying vec3 vV;
      void main(){ vD = aD; vN = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      uniform float uReveal; uniform vec3 uBase, uLight; varying float vD; varying vec3 vN; varying vec3 vV;
      void main(){
        if (vD > uReveal) discard;                     // nieprzezroczyste: poza frontem fali nic nie rysujemy
        vec3 n = normalize(vN);
        float lam = .82 + .3 * max(dot(n, normalize(vec3(-.35, .55, .75))), 0.);   // jaśniej niż kora pod spodem (rozjaśnienie)
        float rim = pow(1. - max(dot(n, normalize(vV)), 0.), 2.);
        float front = smoothstep(.1, 0., uReveal - vD) * step(uReveal, 1.);   // jasny brzeg fali, tylko w trakcie przejścia
        vec3 c = mix(uBase, uLight, .7 + .3 * rim) * lam;
        gl_FragColor = vec4(mix(c, vec3(1.), .55 * front), 1.);
      }`,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}

function dropMaterial(base: THREE.Color, light: THREE.Color) {
  return new THREE.ShaderMaterial({
    uniforms: { uBase: { value: base }, uLight: { value: light } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV;
      void main(){
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.);
        vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uBase, uLight; varying vec3 vN; varying vec3 vV;
      void main(){
        vec3 n = normalize(vN);
        float facing = max(dot(n, normalize(vV)), 0.);
        vec3 c = mix(uBase * .55, uLight, smoothstep(.15, .85, facing));          // ciemniejszy brzeg = objętość i kontrast na jasnej korze
        float spec = pow(max(dot(reflect(-normalize(vec3(-.4, .6, .7)), n), normalize(vV)), 0.), 24.);
        gl_FragColor = vec4(c + vec3(.9) * spec, 1.);
      }`,
  });
}

// ---------------------------------------------------------------- wtyczka
export const createSignature3D: CreateSignature3D = (ctx: Signature3DContext): Signature3DHandle => {
  const low = ctx.quality === 'Low';
  const cap = low ? 100 : 300;
  const sprintSpacing = low ? 0.0045 : 0.0022;
  const radius = low ? 0.0017 : 0.0014;
  const base = new THREE.Color(ctx.color(ctx.colors.system));
  const light = new THREE.Color(ctx.color(ctx.colors.light));
  const root = new THREE.Group();
  root.name = 'signature:OBSZAR';
  ctx.scene.add(root);

  // rozjaśnienie obszarów (budowane raz; siatek atlasu nie zmieniamy)
  let glow: THREE.Mesh | null = null;
  let glowMat: THREE.ShaderMaterial | null = null;
  const buildGlow = (end: THREE.Vector3 | null) => {
    if (glow) { root.remove(glow); glow.geometry.dispose(); glow = null; }
    // Low: tylko lewa półkula (strona kamery widoku `side`, ta sama co tor) i robak; pomiar M7: ok. 0,8 ms z obiema półkulami
    const pick = (ids: string[]) => (low ? ids.filter((x) => !x.endsWith('.r')) : ids);
    const a = glowGeometry(ctx, pick(MOTOR), end ?? 'top');
    const b = glowGeometry(ctx, pick(CEREBELLUM), 'top');
    const pos = [...a.pos, ...b.pos];
    if (!pos.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute([...a.nor, ...b.nor], 3));
    geo.setAttribute('aD', new THREE.Float32BufferAttribute([...a.d, ...b.d], 1));
    glowMat ??= glowMaterial(base, light);
    glow = new THREE.Mesh(geo, glowMat);
    glow.name = 'obszar:rozjasnienie';
    glow.frustumCulled = false;
    glow.visible = false;
    root.add(glow);
  };

  // krople
  const geo = createDropletGeometry(radius, low ? 1 : 2);
  const mat = dropMaterial(base, light);
  const drops = new THREE.InstancedMesh(geo, mat, cap);
  drops.name = 'obszar:krople';
  drops.frustumCulled = false;
  drops.count = 0;
  root.add(drops);

  let pl: Poly | null = null;
  let inner = new THREE.Vector3(); // punkt w głębi mózgu (początek t. środkowej): kierunek „na zewnątrz kory”
  let live: number[] = []; // położenia kropli (m wzdłuż toru)
  let phase = 0;
  let started = false;

  const setPaths = (paths: SignaturePath[]) => {
    const path = paths.find((p) => ctx.signature.flows.includes(p.id));
    pl = path && path.points.length > 1 ? poly(path.points) : null;
    if (pl) pointAt(pl, 0.4 * pl.len, inner);
    buildGlow(pl ? pl.p[pl.p.length - 1].clone() : null);
    started = false;
  };

  const steady = (s01: number, timeSec: number) => {
    if (!pl) { live = []; return; }
    const sp = dropSpacingM(s01, sprintSpacing);
    const off = (timeSec * SPEED_M_S) % sp;
    live = [];
    for (let s = off; s < pl.len && live.length < cap; s += sp) live.push(s);
    phase = off / sp;
  };

  const _p = new THREE.Vector3(), _o = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();
  const _m = new THREE.Matrix4();
  const write = (s01: number) => {
    if (glow && glowMat) {
      glow.visible = s01 > 0.002;
      glowMat.uniforms.uReveal.value = s01 * 1.12; // front przechodzi przez całą grupę w czasie przejścia, potem obszar zostaje jasny
    }
    if (!pl) { drops.count = 0; return; }
    let k = 0;
    for (const s of live) {
      if (k >= cap) break;
      const u = s / pl.len;
      pointAt(pl, s, _p);
      let sc = 1;
      if (u > DEEP_TO) _p.add(_o.subVectors(_p, inner).normalize().multiplyScalar(radius * 0.9)); // na korze: nad powierzchnią
      if (u > ENTER_FROM) sc = 1 - (u - ENTER_FROM) / (1 - ENTER_FROM);                          // wnika w korę
      if (sc <= 0.02) continue;
      _m.compose(_p, _q, _s.setScalar(sc));
      drops.setMatrixAt(k++, _m);
    }
    drops.count = k;
    drops.instanceMatrix.needsUpdate = true;
  };

  setPaths(ctx.paths);

  return {
    update(f: Signature3DFrame) {
      if (!started || f.seeked) { steady(f.state01, f.timeSec); started = true; }
      if (f.paused || ctx.reducedMotion) { steady(f.state01, 0); write(f.state01); return; }
      if (pl) {
        const step = SPEED_M_S * f.dtSec;
        for (let i = 0; i < live.length; i++) live[i] += step;
        live = live.filter((s) => s < pl!.len);
        phase += step / dropSpacingM(f.state01, sprintSpacing);
        while (phase >= 1) {
          phase -= 1;
          if (live.length < cap) live.push(phase * dropSpacingM(f.state01, sprintSpacing));
        }
      }
      write(f.state01);
    },
    setPaths,
    dispose() {
      if (glow) glow.geometry.dispose();
      glowMat?.dispose();
      geo.dispose();
      mat.dispose();
      ctx.scene.remove(root);
    },
  };
};

export default createSignature3D;
