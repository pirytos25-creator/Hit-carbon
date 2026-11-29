/**
 * Wyróżnik ROZDZIAŁ (układ krwionośny), wtyczka 3D. Kontrakt: ./contract.ts (KONTRAKT_WYROZNIKA.md §4),
 * specyfikacja: docs/atlas_rezyser/M6_SPECYFIKACJE_WYROZNIKOW.md W1, reguła stopni: ./krwionosny_rules.ts.
 *
 * Skala ciała: STRUMIEŃ, czyli jasny wzór przesuwany w ścianie naczynia (rura-osłonka na torze, promień ok. naczynia).
 *   Low: nieprzezroczysta, wzór przez dithering Bayera (bez półprzezroczystych nakładek, ok. 7 tys. trójkątów).
 *   High: ten sam wzór z prawdziwą przezroczystością (miękkie zbocza).
 * Zbliżenie (kamera bliżej niż CLOSE_M od toru): strumień na tym torze gaśnie, a w jego miejscu płyną KRWINKI 3D
 *   (profil Evansa–Funga, średnica ok. 6,6 mm: powiększone ok. 900×, chip „powiększone”), na odcinku ±0,25 m wokół
 *   kamery. Low: pula 500, High: 4000, w torze najbliższym kamerze; gęstość widocznych 1× / 2× / 4× wg stopnia; prędkość z przekroju (v ~ 1/r²).
 *   Ściany naczyń z ROZDZIAL_WALLS (tory w zbliżeniu) wtyczka przyciemnia u odbiorcy przez ctx.setStructureAlpha
 *   (dithering Bayera, alfa WALL_ALPHA), raz przy wejściu w zbliżenie i z powrotem (null) przy wyjściu i dispose.
 *   Odbiorca bez tej funkcji (film, gablota) nie przyciemnia: wtyczka działa dalej, krwinki są wtedy tylko przed ścianą.
 * Zmienna (test zmiennej): stopień przepływu na torze → tempo i jasność wzoru (i gęstość krwinek). Nic więcej się
 * nie zmienia. Pauza / prefers-reduced-motion: stopklatka (faza stoi, stopień widać po jasności i długości pasa).
 */
import * as THREE from 'three';
import type { CreateSignature3D, Signature3DContext, Signature3DFrame, Signature3DHandle, SignaturePath } from './contract';
import { FlowPath } from '../particles/FlowPath';
import { FlowParticles } from '../particles/FlowParticles';
import { createErythrocyteGeometry } from '../particles/shapes';
import { createBioFrame } from '../frame';
import { CELL_DENSITY, DUTY, PERIOD_S, WHITE_MIX, byDegree, changedTrack, degreeAt, isRozdzialTrack } from './krwionosny_rules';

/** Długość fali wzoru (m) i odległość kamery od toru, przy której wyróżnik przechodzi w zbliżenie (m). */
const WAVE_M = 0.12;
const CLOSE_M = 0.45;
const CLOSE_SPAN_M = 0.25;
const CELL_RADIUS_M = 0.0033;
/** Krycie ściany naczynia w zbliżeniu (dithering odbiorcy): krwinki w środku widać, a ściana zostaje czytelna. */
const WALL_ALPHA = 0.4;

/** Siatki ścian naczyń (meshId z bindings.json) na torach: odbiorca dithernuje je w zbliżeniu, żeby krwinki były widać. */
export const ROZDZIAL_WALLS: Record<string, string[]> = {
  artery_leg: ['za:Femoral artery.r', 'za:Popliteal artery.r', 'za:Anterior tibial artery.r', 'za:External iliac artery.r'],
  vein_leg: ['za:Femoral vein.r', 'za:Popliteal vein.r', 'za:Anterior tibial veins.r', 'za:External iliac vein.r'],
  artery_gut: ['za:Superior mesenteric artery'],
  artery_head: ['za:Left common carotid artery'],
};

/**
 * Promień naczynia (m) wzdłuż toru: przybliżenie z wysokości (three: y = wysokość, rama Z-Anatomy, stopy na 0)
 * i rodzaju toru, zgodne z promieniami krzywych Z-Anatomy (aorta ok. 10 mm, t. udowa ok. 4,6 mm, piszczelowa ok. 2,5 mm).
 * Osłonka jest o 12% szersza od naczynia, żeby wzór leżał na jego ścianie.
 */
function vesselRadius(track: string, p: THREE.Vector3, distFromStart: number): number {
  const s = (a: number, b: number, x: number) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const h = p.y;
  let r: number;
  if (track === 'artery_leg' || track === 'vein_leg') {
    const big = track === 'vein_leg' ? 0.0115 : 0.0095;
    const iliac = track === 'vein_leg' ? 0.0068 : 0.0058;
    const thigh = track === 'vein_leg' ? 0.0056 : 0.0047;
    const leg = track === 'vein_leg' ? 0.003 : 0.0026;
    r = leg + (thigh - leg) * s(0.36, 0.46, h);
    r = r + (iliac - r) * s(0.8, 0.9, h);
    r = r + (big - r) * s(0.96, 1.04, h);
  } else if (track === 'artery_gut') {
    r = 0.0045 + (0.0095 - 0.0045) * (1 - s(0.012, 0.03, distFromStart));
  } else {
    r = 0.0042;
  }
  return r * 1.12;
}

function bayerChunk() {
  return `float bayer4(vec2 p){ ivec2 q = ivec2(mod(p, 4.)); int i = q.x + q.y*4;
    float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return (m[i]+.5)/16.; }`;
}

function streamMaterial(color: THREE.Color, dither: boolean) {
  return new THREE.ShaderMaterial({
    transparent: !dither,
    depthWrite: dither,
    uniforms: {
      uColor: { value: color.clone() },
      uPhase: { value: 0 },
      uLen: { value: 1 },
      uDuty: { value: DUTY[0] },
      uOn: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying float vFacing;
      void main(){
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        vec3 n = normalize(normalMatrix * normal);
        vFacing = abs(dot(n, normalize(-mv.xyz)));
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uPhase, uLen, uDuty, uOn;
      varying vec2 vUv; varying float vFacing;
      ${bayerChunk()}
      void main(){
        // s: położenie w fali (0..1), wzór płynie w stronę +u (kierunek toru: tętnice od serca, żyły do serca)
        float s = fract(vUv.x * uLen / ${WAVE_M.toFixed(3)} - uPhase);
        float band = s < uDuty ? pow(s / uDuty, 1.4) : 0.;     // czoło pasa najjaśniejsze, ogon gaśnie
        float a = band * uOn * (0.55 + 0.45 * vFacing);
        ${dither ? 'if (a <= bayer4(gl_FragCoord.xy)) discard; gl_FragColor = vec4(uColor, 1.);' : 'if (a < .01) discard; gl_FragColor = vec4(uColor, a);'}
      }`,
  });
}

/** Rura-osłonka o zmiennym promieniu (TubeGeometry z przeskalowanymi pierścieniami). */
function sheathGeometry(track: string, curve: THREE.Curve<THREE.Vector3>, len: number) {
  const segs = Math.max(32, Math.round(len / 0.008));
  const radial = 8;
  const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    curve.getPointAt(u, c);
    const r = vesselRadius(track, c, u * len);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

interface Track {
  id: string;
  kind: string;
  path: SignaturePath;
  curve: THREE.CatmullRomCurve3;
  len: number;
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  base: THREE.Color;
  phase: number;
  probe: THREE.Vector3[];
  cells: { fp: FlowParticles; mat: THREE.Material; geo: THREE.BufferGeometry; pool: number } | null;
}

export const createSignature3D: CreateSignature3D = (ctx) => {
  const low = ctx.quality === 'Low' || ctx.tier.vesselTransparency === 'dither';
  // pula krwinek na zbliżenie (spec.: Low ok. 500, High 3–5 tys.), w jednym torze najbliższym kamerze
  const pool = low ? 500 : 4000;
  const group = new THREE.Group();
  group.name = 'signature:ROZDZIAL';
  ctx.scene.add(group);
  const cellGeo = createErythrocyteGeometry(CELL_RADIUS_M, ...ctx.tier.erythrocyteLod);
  const tracks: Track[] = [];
  const bioFrame = createBioFrame();

  const tokenFor = (kind: string) => ctx.color(kind === 'vein' ? '#86A6EE' : '#F07A84'); // jasne warianty tętnic / żył
  const build = (paths: SignaturePath[]) => {
    for (const t of tracks.splice(0)) {
      group.remove(t.mesh);
      t.mesh.geometry.dispose();
      t.mat.dispose();
      dropCells(t);
    }
    for (const p of paths) {
      if (!isRozdzialTrack(p.id) || p.points.length < 2) continue;
      const curve = new THREE.CatmullRomCurve3(p.points, false, 'centripetal');
      const len = curve.getLength();
      const base = new THREE.Color(tokenFor(p.kind));
      const mat = streamMaterial(base, low);
      mat.uniforms.uLen.value = len;
      const mesh = new THREE.Mesh(sheathGeometry(p.id, curve, len), mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 3;
      group.add(mesh);
      const probe = Array.from({ length: 48 }, (_, i) => curve.getPointAt(i / 47));
      tracks.push({ id: p.id, kind: p.kind, path: p, curve, len, mesh, mat, base, phase: 0, probe, cells: null });
    }
  };

  function dropCells(t: Track) {
    if (!t.cells) return;
    group.remove(t.cells.fp.mesh);
    t.cells.fp.dispose();
    t.cells.mat.dispose();
    t.cells = null;
  }

  /** Krwinki na odcinku ±CLOSE_SPAN_M wokół miejsca toru najbliższego kamerze; prędkość z przekroju (v ~ 1/r²). */
  function makeCells(t: Track, nearestU: number) {
    const du = CLOSE_SPAN_M / t.len;
    const u0 = Math.max(0, nearestU - du), u1 = Math.min(1, nearestU + du);
    const pts = Array.from({ length: 24 }, (_, i) => t.curve.getPointAt(u0 + ((u1 - u0) * i) / 23));
    const sub = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const r = (u: number) => vesselRadius(t.id, sub.getPointAt(u), (u0 + (u1 - u0) * u) * t.len) / 1.12;
    const path = new FlowPath(sub, { samples: 256, area: (u) => r(u) * r(u) });
    const mat = low
      ? new THREE.MeshLambertMaterial({ color: t.kind === 'vein' ? ctx.color('#3E6FD8') : ctx.color('#D93240') })
      : new THREE.MeshStandardMaterial({ color: t.kind === 'vein' ? ctx.color('#3E6FD8') : ctx.color('#D93240'), roughness: 0.45 });
    const subLen = sub.getLength();
    const fp = new FlowParticles({
      path,
      count: pool,
      geometry: cellGeo,
      material: mat,
      radiusSpread: vesselRadius(t.id, t.curve.getPointAt(nearestU), nearestU * t.len) / 1.12 * 0.7,
      // tempo krwinek = tempo wzoru strumienia na tym torze (m/s → ułamek odcinka na sekundę)
      speedScale: () => WAVE_M / byDegree(PERIOD_S, degreeAt(t.id, curState)) / subLen,
      pulse: () => 1,
      nearFade: [0.02, 0.06],
    });
    group.add(fp.mesh);
    t.cells = { fp, mat, geo: cellGeo, pool };
  }

  build(ctx.paths);
  let lastState = 0;
  let curState = 0;
  // Gęstość 1×/2×/4×: instancja i jest widoczna, gdy keep[i] < gęstość (rozproszenie złotym podziałem, bez skupisk).
  const keep = Float32Array.from({ length: pool }, (_, i) => (i * 0.6180339887) % 1);
  const tmpM = new THREE.Matrix4();
  // Pole kontraktu §4 (opcjonalne, od b282cc3 Wizualizatora); typ lokalny, żeby wtyczka działała też ze starszym kontraktem.
  const setAlpha = (ctx as Signature3DContext & {
    setStructureAlpha?: (meshIds: readonly string[], alpha: number | null) => void;
  }).setStructureAlpha;
  let dimmedKey = '';
  let dimmed: string[] = [];
  /** Przyciemnia ściany torów w zbliżeniu; wywołanie tylko przy zmianie zbioru (nie co klatkę). */
  function dimWalls(ids: string[]) {
    const key = ids.join('|');
    if (!setAlpha || key === dimmedKey) return;
    if (dimmed.length) setAlpha(dimmed, null);
    if (ids.length) setAlpha(ids, WALL_ALPHA);
    dimmed = ids;
    dimmedKey = key;
  }

  const handle: Signature3DHandle = {
    update(frame: Signature3DFrame) {
      const still = frame.paused || ctx.reducedMotion;
      lastState = curState = frame.state01;
      const cam = ctx.camera.position;
      // Zbliżenie: krwinki tylko w JEDNYM torze, najbliższym kamerze. T. i ż. udowa w Z-Anatomy biegną na udzie prawie
      // w tym samym miejscu (żyła za tętnicą), więc krwinki obu torów mieszałyby się w jednej rurze. Inne tory w
      // promieniu zbliżenia gasną (bez strumienia i bez krwinek), żeby nie zasłaniały krwinek.
      let nearest: Track | null = null, nearestD = Infinity;
      const near = new Map<Track, number>();
      for (const t of tracks) {
        let best = Infinity, bi = 0;
        for (let i = 0; i < t.probe.length; i++) {
          const d = t.probe[i].distanceToSquared(cam);
          if (d < best) { best = d; bi = i; }
        }
        if (Math.sqrt(best) < CLOSE_M) near.set(t, bi);
        if (best < nearestD) { nearestD = best; nearest = t; }
      }
      dimWalls([...near.keys()].flatMap((t) => ROZDZIAL_WALLS[t.id] ?? []));
      for (const t of tracks) {
        const deg = degreeAt(t.id, frame.state01);
        // faza: całkowana (płynna zmiana tempa w przejściu 0,9 s); przewinięcie = deterministycznie z czasu
        if (frame.seeked) t.phase = (frame.timeSec / byDegree(PERIOD_S, deg)) % 1;
        else if (!still) t.phase = (t.phase + frame.dtSec / byDegree(PERIOD_S, deg)) % 1;
        const on = frame.changeView && !changedTrack(t.id) ? 0.2 : 1;
        const close = near.has(t);
        const withCells = close && t === nearest;
        t.mesh.visible = !close;
        t.mat.uniforms.uPhase.value = t.phase;
        t.mat.uniforms.uDuty.value = byDegree(DUTY, deg);
        t.mat.uniforms.uOn.value = on;
        (t.mat.uniforms.uColor.value as THREE.Color).copy(t.base).lerp(new THREE.Color(1, 1, 1), byDegree(WHITE_MIX, deg));
        if (withCells && !t.cells) makeCells(t, near.get(t)! / (t.probe.length - 1));
        if (!withCells && t.cells) dropCells(t);
        if (t.cells) {
          const fp = t.cells.fp;
          bioFrame.timeSec = frame.timeSec;
          bioFrame.dtSec = still ? 0 : frame.dtSec;
          bioFrame.seeked = frame.seeked;
          bioFrame.beatPhase = frame.beatPhase;
          fp.advance(bioFrame);
          fp.write(ctx.camera);
          // gęstość 1×/2×/4×: widoczne instancje przesunięte na początek, rysowane tylko one (mesh.count)
          const density = byDegree(CELL_DENSITY, deg) * on;
          let k = 0;
          for (let i = 0; i < t.cells.pool; i++) {
            if (keep[i] >= density) continue;
            if (k !== i) { fp.mesh.getMatrixAt(i, tmpM); fp.mesh.setMatrixAt(k, tmpM); }
            k++;
          }
          fp.mesh.count = Math.max(1, k);
        }
      }
    },
    setPaths(paths) {
      build(paths);
      handle.update({ timeSec: 0, dtSec: 0, seeked: true, state01: lastState, changeView: false, paused: true, beatPhase: 0 });
    },
    dispose() {
      dimWalls([]);
      build([]);
      cellGeo.dispose();
      ctx.scene.remove(group);
    },
  };
  return handle;
};

export default createSignature3D;
