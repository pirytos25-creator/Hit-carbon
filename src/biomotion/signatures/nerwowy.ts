/**
 * Wtyczka 3D wyróżnika układu nerwowego: IMPULS (docs/atlas_rezyser/M6_SPECYFIKACJE_WYROZNIKOW.md W3,
 * kontrakt docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §4, src/biomotion/signatures/contract.ts).
 *
 * Pomysł (decyzja Dyrygenta (k), przepisany, bez kodu z AtlasClaude): fala impulsu to przesuwane świecenie po PRAWDZIWEJ
 * rurze nerwu Z-Anatomy. Przy starcie wtyczka:
 *  1. bierze trójkąty struktur leżących na torze (ctx.meshes: siatki samej struktury z gotowym matrixWorld, poza sceną –
 *     kontrakt Wizualizatora W-2; obsługiwany też starszy kształt { mesh, id } ze scaloną siatką pliku; siatek atlasu
 *     nie modyfikuje, robi własną kopię),
 *  2. rzutuje każdy wierzchołek na tor z flows3d (ctx.paths) i zapisuje atrybut aArc = metry wzdłuż toru (raz, nie co klatkę),
 *  3. rysuje kopię JEDNYM wywołaniem materiałem nieprzezroczystym, który odrzuca (discard) wszystko poza pakietami.
 * Bez siatek (np. inny odbiorca) wtyczka buduje własną rurę wzdłuż toru.
 *
 * Reguła (ta sama co w 2D, src/atlas/signatures/nerwowy.tsx):
 *  - częstotliwość z faktów checked: spoczynek „ok. 8–9 przy włączeniu” → 8,5 Hz, sprint „ok. 30” → 30 Hz;
 *  - odstęp pakietów na torze = 0,24 m · f_sprint / f (∝ 1/f), sprint: 6 pakietów na torze z tyłu (1,46 m);
 *  - prędkość pakietu stała i poglądowa 0,8 m/s (tor 1,2 m w 1,5 s, chip „ruch poglądowy”): NIE koduje prędkości przewodzenia;
 *  - przy zmianie state01 zmienia się tylko częstość wysyłania nowych pakietów; biegnące pakiety nie przyspieszają;
 *  - na końcu toru (m. piszczelowy przedni) krótki błysk końcowego odcinka nerwu: koniec tego samego ruchu.
 * Low: pakiet = kometa na rurze nerwu (biały rdzeń, bursztynowa smuga, fala zgrubienia; shader), bez sprite'a, najwyżej 6 pakietów. High/Cinematic: dodatkowo poświata
 * (sprite wypieczony w Blenderze), nieprzezroczysta (alphaTest) w profilu `atlas`, addytywna tylko w profilu `film`; do 20 pakietów.
 * prefers-reduced-motion i pauza: stopklatka bieżącego stanu (pakiety rozłożone co odstęp z bieżącej częstotliwości).
 */
import * as THREE from 'three';
import type { CreateSignature3D, Signature3DContext, Signature3DFrame, Signature3DHandle, SignaturePath } from './contract';
import FACTS from '../../atlas/data/facts/nerwowy.json';

// ---------------------------------------------------------------- reguła (wspólna z 2D)
const SPEED_M_S = 0.8;
const SPACING_SPRINT_M = 0.24;
const SIGMA_M = 0.025; // połowa długości białego rdzenia pakietu
const TAIL_M = 0.055; // smuga za pakietem wzdłuż nerwu (e-krotny spadek, widoczna ok. 13 cm); przy odstępie sprintu 0,24 m zostaje przerwa
const FRONT_M = 0.018; // ostry przód pakietu
const FLASH_SEC = 0.4;
const FLASH_LEN_M = 0.08; // końcowy odcinek nerwu, który błyska
const CHECKED = new Set(['checked_agent', 'checked_human', 'checked']);
const MAX_HEADS = 20;

interface FactRow { id: string; value?: string; status?: string }
const rows = (FACTS as { facts: FactRow[] }).facts;
const factValue = (id: string) => {
  const f = rows.find((x) => x.id === id);
  return f && CHECKED.has(f.status ?? '') ? f.value : undefined;
};
function firstNumber(v: string | undefined): number | null {
  const m = (v ?? '').match(/(\d+(?:,\d+)?)(?:\s*[–-]\s*(\d+(?:,\d+)?))?/);
  if (!m) return null;
  const a = parseFloat(m[1].replace(',', '.'));
  return (a + (m[2] ? parseFloat(m[2].replace(',', '.')) : a)) / 2;
}
const F_ID = 'nerwowy.metric.czestotliwosc_wyladowan_motoneuronu';
const F_SPRINT = firstNumber(factValue(F_ID)) ?? 30;
const F_REST = firstNumber(factValue(`${F_ID}.rest`)) ?? 8.5;
/** Odstęp pakietów (m) dla state01 (0 spoczynek, 1 sprint). */
export const impulseSpacingM = (state01: number) => (SPACING_SPRINT_M * F_SPRINT) / (F_REST + (F_SPRINT - F_REST) * state01);

/**
 * Struktury leżące na torach IMPULSU: [meshId, promień przynależności do toru (m), pogrubienie kopii (m), fala (m)].
 * Pogrubienie: kopia rury jest odsunięta od osi toru, więc pakiet jest „koralikiem” na nerwie, widocznym także tam,
 * gdzie rura ma na ekranie 2–3 px (całe ciało, 1440×900). Fala: w miejscu pakietu kopia pęcznieje jeszcze o tyle
 * (przesunięcie wierzchołków w shaderze), więc impuls widać jako przesuwającą się „bańkę” na nerwie (pokaz, decyzja (p)).
 */
const ON_TRACK: [string, number, number, number][] = [
  ['za:Precentral gyrus.l', 0.03, 0.001, 0.002],
  ['za:Medulla oblongata.l', 0.02, 0.001, 0.002],
  ['za:Medulla oblongata.r', 0.02, 0.001, 0.002],
  ['za:Spinal dura', 0.025, 0.0015, 0.003],
  ['za:Cauda equina', 0.02, 0.003, 0.003],
  ['za:Sciatic nerve.r', 0.018, 0.003, 0.004],
  ['za:Common fibular nerve.r', 0.015, 0.0035, 0.004],
  ['za:Deep fibular nerve.r', 0.015, 0.0035, 0.004],
];

// ---------------------------------------------------------------- rzut na tor
interface Poly { p: THREE.Vector3[]; cum: number[]; len: number }
function poly(points: THREE.Vector3[]): Poly {
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + points[i].distanceTo(points[i - 1]));
  return { p: points, cum, len: cum[cum.length - 1] };
}
const _ab = new THREE.Vector3(), _ap = new THREE.Vector3();
/** Najbliższy punkt toru: [długość wzdłuż toru, odległość]; `foot` dostaje najbliższy punkt na osi toru. */
function project(pl: Poly, q: THREE.Vector3, foot?: THREE.Vector3): [number, number] {
  let bs = 0, bd = Infinity;
  for (let i = 1; i < pl.p.length; i++) {
    const a = pl.p[i - 1];
    _ab.subVectors(pl.p[i], a);
    const l2 = _ab.lengthSq() || 1e-12;
    const t = Math.max(0, Math.min(1, _ap.subVectors(q, a).dot(_ab) / l2));
    const d = _ap.sub(_ab.multiplyScalar(t)).length();
    if (d < bd) { bd = d; bs = pl.cum[i - 1] + t * Math.sqrt(l2); foot?.copy(a).add(_ab); }
  }
  return [bs, bd];
}

type MeshRef = { mesh: THREE.Mesh; id: number };
/** ctx.meshes: siatki samej struktury (W-2, id = -1: bez filtra po _id) albo { mesh, id } (scalona siatka pliku + numer _id). */
function meshRefs(ctx: Signature3DContext, meshId: string): MeshRef[] {
  const r = ctx.meshes(meshId) as unknown as (MeshRef | THREE.Mesh)[] | null;
  if (!r) return [];
  return r.map((x) => ((x as MeshRef).mesh ? (x as MeshRef) : { mesh: x as THREE.Mesh, id: -1 }));
}

/** Kopia trójkątów struktur na torze z atrybutem aArc (świat → układ grupy wyróżnika). */
function buildOnTrack(ctx: Signature3DContext, pl: Poly): THREE.BufferGeometry | null {
  const pos: number[] = [], nor: number[] = [], arc: number[] = [], dir: number[] = [], bulge: number[] = [];
  const inv = new THREE.Matrix4().copy(ctx.scene.matrixWorld).invert();
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  const foot = new THREE.Vector3(), radial = new THREE.Vector3();
  for (const [meshId, maxD, inflate, wave] of ON_TRACK) {
    for (const { mesh, id } of meshRefs(ctx, meshId)) {
      const g = mesh.geometry;
      const P = g.getAttribute('position'), N = g.getAttribute('normal'), I = g.getAttribute('_id');
      const idx = g.getIndex();
      if (!P) continue;
      if (mesh.parent) mesh.updateWorldMatrix(true, false); // siatki z ctx.meshes są poza sceną z gotowym matrixWorld: nie nadpisywać
      const m = new THREE.Matrix4().multiplyMatrices(inv, mesh.matrixWorld);
      nm.getNormalMatrix(m);
      const cache = new Map<number, number[] | null>();
      const vert = (k: number) => {
        let c = cache.get(k);
        if (c !== undefined) return c;
        if (id >= 0 && I && Math.round(I.getX(k)) !== id) { cache.set(k, null); return null; }
        v.fromBufferAttribute(P, k).applyMatrix4(m);
        const [s, d] = project(pl, v, foot);
        if (d > maxD) { cache.set(k, null); return null; }
        if (d > 1e-5) radial.subVectors(v, foot).normalize(); else radial.set(0, 0, 0);
        v.addScaledVector(radial, inflate); // od osi toru na zewnątrz
        if (N) n.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); else n.set(0, 0, 1);
        c = [v.x, v.y, v.z, n.x, n.y, n.z, s, radial.x, radial.y, radial.z, wave];
        cache.set(k, c);
        return c;
      };
      const count = idx ? idx.count : P.count;
      for (let t = 0; t < count; t += 3) {
        const a = vert(idx ? idx.getX(t) : t), b = vert(idx ? idx.getX(t + 1) : t + 1), c = vert(idx ? idx.getX(t + 2) : t + 2);
        if (!a || !b || !c) continue;
        for (const w of [a, b, c]) { pos.push(w[0], w[1], w[2]); nor.push(w[3], w[4], w[5]); arc.push(w[6]); dir.push(w[7], w[8], w[9]); bulge.push(w[10]); }
      }
    }
  }
  if (!pos.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('aArc', new THREE.Float32BufferAttribute(arc, 1));
  geo.setAttribute('aDir', new THREE.Float32BufferAttribute(dir, 3));
  geo.setAttribute('aBulge', new THREE.Float32BufferAttribute(bulge, 1));
  return geo;
}

/** Rura wzdłuż toru (gdy odbiorca nie podał siatek). aArc z uv.x. */
function buildTube(path: SignaturePath, pl: Poly): THREE.BufferGeometry {
  const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.points, false, 'centripetal'), Math.max(48, Math.round(pl.len / 0.01)), 0.0055, 8, false);
  const uv = geo.getAttribute('uv');
  const a = new Float32Array(uv.count);
  for (let i = 0; i < uv.count; i++) a[i] = uv.getX(i) * pl.len;
  geo.setAttribute('aArc', new THREE.BufferAttribute(a, 1));
  geo.setAttribute('aDir', geo.getAttribute('normal').clone());
  geo.setAttribute('aBulge', new THREE.BufferAttribute(new Float32Array(uv.count).fill(0.004), 1));
  return geo;
}

/**
 * Pakiet jak kometa: ostry przód (FRONT_M), biały rdzeń (SIGMA_M) i bursztynowa smuga za nim (TAIL_M), wszystko
 * na kopii rury nerwu. Wierzchołki w pakiecie odsuwają się od osi toru o aBulge (fala zgrubienia). Ciemny obrys na
 * krawędzi pakietu daje kontrast z bursztynowym nerwem. Nieprzezroczyste, discard poza pakietem, jedno wywołanie.
 */
const PROFILE_GLSL = /* glsl */ `
  uniform float uHeads[${MAX_HEADS}]; uniform int uCount; uniform float uSigma, uTail, uFront, uEnd, uFlash, uFlashLen;
  // t: smuga i fala (0..1), c: biały rdzeń (0..1)
  void profile(float a, out float t, out float c){
    t = 0.; c = 0.;
    for (int i = 0; i < ${MAX_HEADS}; i++) {
      if (i >= uCount) break;
      float x = a - uHeads[i];
      float tt = x > 0. ? exp(-(x / uFront) * (x / uFront)) : exp(x / uTail);
      float cc = exp(-(x / uSigma) * (x / uSigma));
      t = max(t, tt); c = max(c, cc);
    }
    float f = uFlash * smoothstep(uEnd - uFlashLen, uEnd - uFlashLen * .25, a);
    t = max(t, f); c = max(c, f * .85);
  }`;

function pulseMaterial(core: THREE.Color, glow: THREE.Color) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uHeads: { value: new Float32Array(MAX_HEADS).fill(-10) },
      uCount: { value: 0 },
      uSigma: { value: SIGMA_M },
      uTail: { value: TAIL_M },
      uFront: { value: FRONT_M },
      uEnd: { value: 1 },
      uFlash: { value: 0 },
      uFlashLen: { value: FLASH_LEN_M },
      uCore: { value: core },
      uGlow: { value: glow },
    },
    vertexShader: /* glsl */ `
      attribute float aArc; attribute vec3 aDir; attribute float aBulge;
      varying float vArc; varying vec3 vN;
      ${PROFILE_GLSL}
      void main(){
        float t, c; profile(aArc, t, c);
        vArc = aArc;
        vN = normalize(normalMatrix * normal);
        vec3 p = position + aDir * aBulge * (.35 * t + .65 * c); // fala zgrubienia: najmocniej w rdzeniu pakietu
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uCore, uGlow;
      varying float vArc; varying vec3 vN;
      ${PROFILE_GLSL}
      void main(){
        float t, c; profile(vArc, t, c);              // dokładnie na pikselu (wierzchołki rury bywają rzadkie)
        if (t < .1) discard;                          // nieprzezroczyste: poza pakietem i smugą nic nie rysujemy
        vec3 tail = mix(uGlow, vec3(1., .96, .8), .45 * t) * mix(.78, 1.1, t); // smuga: od jasnożółtej ku bursztynowi, gaśnie ku tyłowi
        vec3 col = mix(tail, uCore, smoothstep(.3, .75, c));
        float face = abs(vN.z);
        col *= mix(.3, 1., smoothstep(.12, .42, face)); // ciemny obrys na krawędzi (kontrast z nerwem)
        gl_FragColor = vec4(col, 1.);
      }`,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

// ---------------------------------------------------------------- wtyczka
export const createSignature3D: CreateSignature3D = (ctx: Signature3DContext): Signature3DHandle => {
  const high = ctx.quality !== 'Low';
  const film = ctx.look === 'film';
  const core = new THREE.Color('#FFFDF6');
  const glow = new THREE.Color(ctx.color(ctx.colors.light));
  const root = new THREE.Group();
  root.name = 'signature:IMPULS';
  ctx.scene.add(root);

  let pl: Poly | null = null;
  let mesh: THREE.Mesh | null = null;
  let mat: THREE.ShaderMaterial | null = null;
  let sprites: THREE.Sprite[] = [];
  let spriteMat: THREE.SpriteMaterial | null = null;
  let tex: THREE.Texture | null = null;
  let live: number[] = [];
  let phase = 0;
  let flashAge = FLASH_SEC;
  let started = false;
  const cap = high ? MAX_HEADS : 6;

  const clear = () => {
    if (mesh) { root.remove(mesh); mesh.geometry.dispose(); }
    mat?.dispose();
    for (const s of sprites) root.remove(s);
    sprites = [];
    mesh = null; mat = null; pl = null;
  };

  const setPaths = (paths: SignaturePath[]) => {
    clear();
    const path = paths.find((p) => ctx.signature.flows.includes(p.id));
    if (!path) return;
    pl = poly(path.points);
    const geo = buildOnTrack(ctx, pl) ?? buildTube(path, pl);
    mat = pulseMaterial(core, glow);
    mat.uniforms.uEnd.value = pl.len;
    mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.name = 'impuls:rura';
    root.add(mesh);
    if (high) {
      if (!tex) {
        tex = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}atlas/nerwowy/signature/pulse.webp`);
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      spriteMat ??= new THREE.SpriteMaterial({
        map: tex,
        depthWrite: false,
        ...(film ? { transparent: true, blending: THREE.AdditiveBlending } : { transparent: false, alphaTest: 0.35 }),
      });
      for (let i = 0; i < cap; i++) {
        const s = new THREE.Sprite(spriteMat);
        s.scale.setScalar(0.05);
        s.visible = false;
        root.add(s);
        sprites.push(s);
      }
    }
    started = false;
  };

  /** Stan ustalony: pakiety rozłożone co odstęp bieżącej częstotliwości (start, przewinięcie, stopklatka). */
  const steady = (state01: number, timeSec: number) => {
    if (!pl) return;
    const sp = impulseSpacingM(state01);
    const off = (timeSec * SPEED_M_S) % sp;
    live = [];
    for (let s = off; s < pl.len && live.length < cap; s += sp) live.push(s);
    live.sort((a, b) => b - a); // najdalszy pierwszy
    phase = off / sp; // ułamek odstępu od ostatnio wysłanego pakietu
  };

  const _p = new THREE.Vector3();
  const write = () => {
    if (!mat || !pl) return;
    const heads = mat.uniforms.uHeads.value as Float32Array;
    heads.fill(-10);
    for (let i = 0; i < live.length && i < cap; i++) heads[i] = live[i];
    mat.uniforms.uCount.value = Math.min(live.length, cap);
    mat.uniforms.uFlash.value = Math.max(0, 1 - flashAge / FLASH_SEC);
    for (let i = 0; i < sprites.length; i++) {
      const s = sprites[i];
      if (i < live.length) {
        const pts = pl.p, cum = pl.cum, x = live[i];
        let k = 1;
        while (k < cum.length - 1 && cum[k] < x) k++;
        const t = (x - cum[k - 1]) / (cum[k] - cum[k - 1] || 1);
        _p.lerpVectors(pts[k - 1], pts[k], Math.max(0, Math.min(1, t)));
        s.position.copy(_p);
        s.visible = true;
      } else s.visible = false;
    }
  };

  setPaths(ctx.paths);

  return {
    update(f: Signature3DFrame) {
      if (!pl || !mat) return;
      if (!started || f.seeked) { steady(f.state01, f.timeSec); started = true; }
      if (f.paused || ctx.reducedMotion) { steady(f.state01, 0); flashAge = FLASH_SEC; write(); return; }
      const step = SPEED_M_S * f.dtSec;
      for (let i = 0; i < live.length; i++) live[i] += step;
      if (live.length && live[0] >= pl.len) flashAge = 0;
      live = live.filter((s) => s < pl!.len);
      phase += step / impulseSpacingM(f.state01);
      while (phase >= 1) {
        phase -= 1;
        if (live.length < cap) live.push(phase * impulseSpacingM(f.state01));
      }
      live.sort((a, b) => b - a);
      flashAge += f.dtSec;
      write();
    },
    setPaths,
    dispose() {
      clear();
      spriteMat?.dispose();
      tex?.dispose();
      ctx.scene.remove(root);
    },
  };
};

export default createSignature3D;
