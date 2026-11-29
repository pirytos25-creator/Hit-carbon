/**
 * Wyróżnik PRACA (układ mięśniowy), wersja 3D. Kontrakt: KONTRAKT_WYROZNIKA.md §4 (signatures/contract.ts),
 * specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W10 (ta sama reguła co 2D: src/atlas/signatures/miesniowy.tsx).
 *
 * Jeden ruch: na powierzchni mięśni napędowych (30 mięśni, poziom pracy 1.0 w bindings.json) migoczą jednostki ruchowe.
 * Powierzchnia jest podzielona na wydłużone „komórki” (wzdłuż osi kończyny); każda komórka to jedna jednostka ruchowa
 * (powiększona, chip „ilustracja”: prawdziwe włókna mają ułamek milimetra). Typ komórki losowany w proporcji składu
 * 42 / 35 / 23 (fakt miesniowy.metric.sklad_wlokien_m_obszernego_bocznego_i_iia_iix).
 *
 * Test zmiennej („które typy włókien pracują”, fakt miesniowy.metric.rekrutowane_wlokna_miesniowe):
 *  - spoczynek (state01 = 0): migocze tylko część komórek typu I (ilustracja słowa „nieliczne”), tempo stopień 1 (2,6 s);
 *  - sprint (state01 = 1): I + IIa + połowa IIx („część IIx”, ok. 50% w cytacie faktu), tempo stopień 3 (1,0 s);
 *  - pośrednie state01: komórki IIa i IIx dołączają proporcjonalnie (jasność × state01), tempo liniowo.
 * Kolor nie jest jedynym nośnikiem: typ widać też po wielkości komórki (IIx większe, zasada rozmiaru, poglądowo).
 * „Co się zmieniło”: stopklatka, świecą tylko komórki włączone w sprincie (IIa i połowa IIx).
 * Pauza i prefers-reduced-motion: stopklatka (pracujące komórki zapalone równo).
 *
 * Budżet Low (Intel UHD, 1440×900): ≤ 1 ms GPU. Jedna siatka (kopia trójkątów mięśni napędowych), nieprzezroczysta,
 * leży na powierzchni mięśnia (polygonOffset) i odrzuca piksele poza zapaloną komórką (discard), więc poza błyskiem
 * widać zwykły materiał mięśnia odbiorcy. Low: komórki o ostrych brzegach; High: miękki brzeg i poświata obrzeża.
 */
import * as THREE from 'three';
import type { CreateSignature3D, Signature3DFrame } from './contract';

export const PERIOD_REST_SEC = 2.6; // stopień 1 (kontrakt §2), jak w 2D
export const PERIOD_SPRINT_SEC = 1.0; // stopień 3
export const SHARE = { I: 0.42, IIa: 0.35, IIx: 0.23 }; // fakt składu (Staron 2000)
export const REST_PART_I = 0.3; // ilustracja („nieliczne”), jak w renderze zbliżenia
export const SPRINT_PART_IIX = 0.5; // „część IIx” (ok. 50% w cytacie faktu), chip „ilustracja”

/** Mięśnie napędowe sprintu (bindings.json: role active, levels.sprint = 1), obie strony. */
const NAMES = [
  'Gluteus maximus muscle', 'Iliacus muscle', 'Psoas major', 'Rectus femoris muscle', 'Vastus lateralis muscle',
  'Vastus medialis muscle', 'Vastus intermedius muscle', 'Long head of biceps femoris', 'Short head of biceps femoris',
  'Semitendinosus muscle', 'Semimembranosus muscle', 'Lateral head of gastrocnemius', 'Medial head of gastrocnemius',
  'Soleus muscle', 'Tibialis anterior muscle',
];

export const createSignature3D: CreateSignature3D = (ctx) => {
  const high = ctx.quality !== 'Low';
  const root = new THREE.Group();
  root.name = 'signature:PRACA';
  ctx.scene.add(root);

  // ---------------------------------------------------------------- geometria: kopia trójkątów mięśni napędowych
  ctx.scene.updateWorldMatrix(true, false);
  const toLocal = new THREE.Matrix4().copy(ctx.scene.matrixWorld).invert();
  const pos: number[] = [], nor: number[] = [];
  const vs = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const ns = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  const stats: Record<string, number> = { r: 0, l: 0, flipped: 0 };
  for (const base of NAMES) {
    for (const side of ['r', 'l']) {
      for (const mesh of ctx.meshes(`za:${base}.${side}`) ?? []) {
        const M = new THREE.Matrix4().multiplyMatrices(toLocal, mesh.matrixWorld);
        nm.getNormalMatrix(M);
        const geo = mesh.geometry;
        const P = geo.getAttribute('position'), N = geo.getAttribute('normal'), I = geo.getIndex();
        const count = I ? I.count : P.count;
        stats[side] += Math.floor(count / 3);
        // Lewa połowa modelu Z-Anatomy ma trójkąty (i normalne) skierowane do środka mięśnia, więc nakładka z FrontSide
        // byłaby tam odrzucana (pomiar pikseli: 75 : 1). Zamiast DoubleSide (podwójna praca, +1,5 ms na Low) odwracamy
        // obieg całej siatki, gdy większość jej trójkątów patrzy do środka (względem środka siatki).
        const wp: THREE.Vector3[] = [];
        const ctr = new THREE.Vector3();
        for (let k = 0; k < count; k++) {
          const p = new THREE.Vector3().fromBufferAttribute(P, I ? I.getX(k) : k).applyMatrix4(M);
          wp.push(p);
          ctr.add(p);
        }
        ctr.multiplyScalar(1 / Math.max(1, count));
        let inward = 0;
        for (let k = 0; k + 2 < count; k += 3) {
          fn.crossVectors(e1.subVectors(wp[k + 1], wp[k]), e2.subVectors(wp[k + 2], wp[k]));
          e1.copy(wp[k]).add(wp[k + 1]).add(wp[k + 2]).multiplyScalar(1 / 3).sub(ctr);
          if (fn.dot(e1) < 0) inward++;
        }
        const flip = inward * 2 > count / 3;
        if (flip) stats.flipped++;
        const order = flip ? [0, 2, 1] : [0, 1, 2];
        for (let k = 0; k + 2 < count; k += 3) {
          for (let j = 0; j < 3; j++) {
            const i = I ? I.getX(k + j) : k + j;
            vs[j].copy(wp[k + j]);
            if (N) ns[j].fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); else ns[j].set(0, 1, 0);
          }
          for (const j of order) {
            pos.push(vs[j].x, vs[j].y, vs[j].z);
            nor.push(ns[j].x, ns[j].y, ns[j].z); // cieniowanie używa |n·z|, znak normalnej nie ma znaczenia
          }
        }
      }
    }
  }
  // diagnostyka dla pomiaru i punktu kontrolnego (liczba trójkątów nakładki na stronę ciała)
  (globalThis as { __pracaStats?: Record<string, number> }).__pracaStats = stats;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));

  // oś kończyny = „w górę” sceny (Y w three.js); komórki wydłużone wzdłuż niej jak pęczki włókien
  const u = {
    uSys: { value: new THREE.Color(ctx.color(ctx.colors.system)) },
    uLight: { value: new THREE.Color(ctx.color(ctx.colors.light)) },
    uTime: { value: 0 },
    uPeriod: { value: PERIOD_REST_SEC },
    uState: { value: 0 },
    uStill: { value: 0 },
    uChange: { value: 0 },
    uHigh: { value: high ? 1 : 0 },
    uCell: { value: new THREE.Vector3(0.011, 0.032, 0.011) },
  };
  // Materiał bez oświetlenia (MeshBasic): błysk jednostki to świecenie, a pełny PBR na nakładce z discard kosztował
  // ok. 14 ms na High (pomiar CDP, UHD). Lekkie cieniowanie z normalnej daje objętość bez świateł sceny.
  const material = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  material.depthFunc = THREE.LessEqualDepth;
  material.side = THREE.FrontSide; // obieg ustawiony w geometrii (wyżej), bez podwójnej pracy DoubleSide
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCellPos; varying float vShade;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCellPos = position;\nvShade = .55 + .45 * abs(normalize(normalMatrix * normal).z);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uSys; uniform vec3 uLight; uniform vec3 uCell;
        uniform float uTime, uPeriod, uState, uStill, uChange, uHigh;
        varying vec3 vCellPos; varying float vShade;
        float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
        float flash(float t, float period, float phase) {
          float x = fract(t / period + phase);
          return x < .35 ? pow(sin(3.14159265 * x / .35), 2.) : 0.;
        }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec3 q = vCellPos / uCell;
        vec3 cid = floor(q);
        float r1 = h31(cid), r2 = h31(cid + 17.3), r3 = h31(cid + 41.7);
        // typ komórki wg składu 42 / 35 / 23; 0 = I, 1 = IIa, 2 = IIx
        float ctype = r1 < ${SHARE.I.toFixed(2)} ? 0. : (r1 < ${(SHARE.I + SHARE.IIa).toFixed(2)} ? 1. : 2.);
        float restI = (ctype < .5 && r2 < ${REST_PART_I.toFixed(2)}) ? 1. : 0.;
        float sprintOn = ctype < 1.5 ? 1. : (r2 < ${SPRINT_PART_IIX.toFixed(2)} ? 1. : 0.);
        float gate = max(restI, sprintOn * uState);
        if (uChange > .5) gate = (ctype > .5 && sprintOn > .5) ? 1. : 0.; // tylko włókna włączone w sprincie
        float f = uStill > .5 ? .55 : flash(uTime, uPeriod, r3);
        float k = gate * f; // poza błyskiem nic nie rysujemy: widać mięsień odbiorcy
        // brzeg komórki: ostry (Low) albo miękki (High); IIx większe (zasada rozmiaru, poglądowo)
        vec3 w = abs(fract(q) - .5) * 2.;
        float edge = max(w.x, max(w.y * .6, w.z));
        float inset = ctype > 1.5 ? .92 : (ctype > .5 ? .84 : .74);
        float m = uHigh > .5 ? 1. - smoothstep(inset - .18, inset, edge) : step(edge, inset);
        k *= m;
        if (k < .12) discard; // poza błyskiem zostaje materiał mięśnia odbiorcy`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 typeCol = ctype < .5 ? uSys : (ctype < 1.5 ? uLight : mix(uLight, vec3(1.), .35));
        // jasny błysk ponad kolorem mięśnia: barwa typu rozjaśniona do bieli w szczycie
        diffuseColor.rgb = mix(typeCol, vec3(1., .93, .88), .15 + .35 * k) * (.75 + .5 * k) * vShade + uLight * (.2 * k * uHigh);`);
  };
  material.customProgramCacheKey = () => 'signature-praca';
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'praca:jednostki';
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.visible = pos.length > 0;
  root.add(mesh);

  let t = 0;
  return {
    update(frame: Signature3DFrame) {
      const s = Math.max(0, Math.min(1, frame.state01));
      const still = frame.paused || ctx.reducedMotion || frame.changeView;
      if (!frame.paused) t = frame.seeked ? frame.timeSec : t + frame.dtSec;
      u.uTime.value = t;
      u.uState.value = s;
      u.uPeriod.value = PERIOD_REST_SEC + (PERIOD_SPRINT_SEC - PERIOD_REST_SEC) * s;
      u.uStill.value = still ? 1 : 0;
      u.uChange.value = frame.changeView ? 1 : 0;
      mesh.visible = pos.length > 0;
    },
    dispose() {
      root.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
};

export default createSignature3D;
