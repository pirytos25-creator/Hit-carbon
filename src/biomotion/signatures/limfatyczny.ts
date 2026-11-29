/**
 * Wyróżnik PATROL (układ limfatyczny i odpornościowy), wtyczka 3D. Kontrakt: ./contract.ts (KONTRAKT_WYROZNIKA.md §4),
 * specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W8, reguła wspólna z 2D: ./limfatyczny_rules.ts.
 *
 * Jeden ruch w pętli: KOMÓRKI NK krążą z krwią po torze blood_trunk (aorta w dół, żyła główna dolna w górę).
 *  - Kształt: kulka z ciemniejszym jądrem (cieniowanie w shaderze: jądro tam, gdzie powierzchnia patrzy na kamerę),
 *    promień 8 mm, czyli powiększona ok. 1600× (komórka NK ma ok. 10 µm): chip „powiększone”.
 *  - „Koralik przy ścianie” (wniosek M6 pkt 4): komórka jedzie po stronie naczynia zwróconej do kamery, o promień
 *    naczynia od osi toru, więc nie znika w nieprzezroczystej ścianie aorty ani żyły głównej.
 *  - Test zmiennej: zmienia się tylko liczba widocznych komórek, 1× → ok. 2,8× (pula Low 100, High 400; widocznych
 *    1/2,8 puli w spoczynku). Nowe komórki pojawiają się miękko (skala instancji) w równych odstępach wzdłuż całego toru,
 *    bez wskazywania źródła (uczciwość: udział śledziony jest sporny). Tempo obiegu stałe (LOOP_S).
 *  - Śledziona (0,76 w każdym wymiarze w przejściu momentu): kontekst daje tylko kopie siatek (`meshes`), a oryginał
 *    rysuje gospodarz. Zmiana wielkości wymaga skali struktury po stronie gospodarza: zgłoszone Wizualizatorowi.
 * Pauza / prefers-reduced-motion / „Co się zmieniło”: stopklatka (stała chwila), gęstość dla bieżącego state01.
 *
 * Budżet Low (Intel UHD, 1440×900): 1 wywołanie rysowania, nieprzezroczyste (bez blendingu), ikosaedr poziomu 1
 * (80 trójkątów) × 100 instancji = 8 tys. trójkątów; High: poziom 2 (320 tr.) × 400 = 128 tys.
 */
import * as THREE from 'three';
import type { CreateSignature3D, Signature3DContext, Signature3DFrame, Signature3DHandle, SignaturePath } from './contract';
import { cellU, cellVisibility, keepThreshold, nkDensity, spleenScale } from './limfatyczny_rules';

const TRACK = 'blood_trunk';
const CELL_R = 0.008;
/** Promień dużych naczyń tułowia (aorta, żyła główna dolna; krzywe Z-Anatomy ok. 10–12 mm). */
const VESSEL_R = 0.011;

const VS = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;
const FS = /* glsl */ `
  uniform vec3 uBody;
  uniform vec3 uLight;
  uniform vec3 uNucleus;
  uniform float uSpec;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec3 n = normalize(vN);
    float facing = max(0.0, dot(n, vV));
    // jądro: ciemniejsza plama na środku tarczy widzianej z kamery (komórka półprzejrzysta w atlasie, tu bez blendingu)
    // jądro mniejsze niż połowa tarczy (w ujęciu całego ciała komórka ma kilka pikseli: ciało musi dominować)
    float nuc = 0.8 * smoothstep(0.88, 0.96, facing);
    vec3 L = normalize(vec3(-0.35, 0.55, 0.75));
    float lam = 0.6 + 0.4 * max(0.0, dot(n, L));
    vec3 body = mix(uBody, uLight, 0.25 + 0.45 * pow(1.0 - facing, 2.0)); // jaśniejszy brzeg (objętość)
    vec3 c = mix(body * lam, uNucleus * (0.75 + 0.25 * lam), nuc);
    float spec = uSpec * pow(max(0.0, dot(reflect(-L, n), vV)), 24.0);
    gl_FragColor = vec4(c + spec, 1.0);
  }`;

/** Stały rozrzut wokół osi dla komórki i (−1..1), deterministyczny. */
const lateral = (i: number) => Math.sin(i * 12.9898) * 0.5 + Math.sin(i * 4.1414) * 0.5;
/** Stały kąt i promień w przekroju (widok z wnętrza naczynia, ctx.vesselRadius): równomiernie po tarczy. */
const discAngle = (i: number) => i * 2.399963229728653;
const discRadius = (i: number) => Math.sqrt(((i * 0.7548776662466927) % 1) * 0.92 + 0.04);

export const createSignature3D: CreateSignature3D = (ctx: Signature3DContext): Signature3DHandle => {
  const low = ctx.quality === 'Low' || ctx.tier.vesselTransparency === 'dither';
  // w tunelu filmu (ctx.vesselRadius) pula ×¼: komórek NK musi być wyraźnie mniej niż krwinek; proporcja ×2,8 bez zmian
  const pool = (low ? 100 : 400) / (ctx.vesselRadius ? 4 : 1);
  const group = new THREE.Group();
  group.name = 'signature:PATROL';
  ctx.scene.add(group);

  // w tunelu filmu komórka zajmuje dużą część kadru: gładka kula (pula ×¼, więc koszt podobny); w atlasie bez zmian
  const geo = ctx.vesselRadius ? new THREE.SphereGeometry(CELL_R, 28, 20) : new THREE.IcosahedronGeometry(CELL_R, low ? 1 : 2);
  const mat = new THREE.ShaderMaterial({
    vertexShader: VS,
    fragmentShader: FS,
    uniforms: {
      uBody: { value: new THREE.Color(ctx.color(ctx.colors.system)) },
      uLight: { value: new THREE.Color(ctx.color(ctx.colors.light)) },
      uNucleus: { value: new THREE.Color(ctx.color('#1E4426')) },
      uSpec: { value: low ? 0.0 : 0.18 },
    },
  });
  const cells = new THREE.InstancedMesh(geo, mat, pool);
  cells.name = 'cells:NK';
  cells.frustumCulled = false;
  cells.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cells.renderOrder = 4;
  group.add(cells);

  let track: SignaturePath | null = null;
  const setTrack = (paths: SignaturePath[]) => {
    track = paths.find((p) => p.id === TRACK && p.points.length > 1) ?? null;
    cells.visible = !!track;
  };
  setTrack(ctx.paths);

  const keep = Float32Array.from({ length: pool }, (_, i) => keepThreshold(i));
  const lat = Float32Array.from({ length: pool }, (_, i) => lateral(i));
  const inside = ctx.vesselRadius ?? 0; // > 0: kamera w naczyniu (tunel filmu)
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3(), tan = new THREE.Vector3(), toCam = new THREE.Vector3(), side = new THREE.Vector3();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  const camPos = new THREE.Vector3();
  let t = 0;

  const draw = (state01: number) => {
    if (!track) return;
    const density = nkDensity(state01);
    ctx.camera.getWorldPosition(camPos);
    group.updateWorldMatrix(true, false);
    const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
    camPos.applyMatrix4(inv); // kamera w układzie grupy (tory są w tym układzie)
    for (let i = 0; i < pool; i++) {
      const vis = cellVisibility(keep[i], density);
      if (vis < 0.01) {
        sc.set(0, 0, 0);
        m.compose(pos.set(0, -100, 0), q, sc);
        cells.setMatrixAt(i, m);
        continue;
      }
      track.path.sample(cellU(i, pool, t), pos, tan);
      if (inside > 0) {
        // przekrój naczynia: stały punkt tarczy w płaszczyźnie prostopadłej do toru
        side.crossVectors(tan, up);
        if (side.lengthSq() < 1e-8) side.set(1, 0, 0);
        side.normalize();
        toCam.crossVectors(side, tan).normalize();
        const a = discAngle(i), r = discRadius(i) * inside;
        pos.addScaledVector(side, Math.cos(a) * r).addScaledVector(toCam, Math.sin(a) * r);
        sc.setScalar(vis);
        m.compose(pos, q, sc);
        cells.setMatrixAt(i, m);
        continue;
      }
      // strona naczynia zwrócona do kamery: składowa kierunku do kamery prostopadła do toru
      toCam.subVectors(camPos, pos);
      toCam.addScaledVector(tan, -toCam.dot(tan));
      if (toCam.lengthSq() < 1e-10) toCam.set(0, 0, 1);
      toCam.normalize();
      side.crossVectors(tan, toCam).normalize();
      pos.addScaledVector(toCam, VESSEL_R).addScaledVector(side, lat[i] * VESSEL_R * 0.6);
      sc.setScalar(vis);
      m.compose(pos, q, sc);
      cells.setMatrixAt(i, m);
    }
    cells.instanceMatrix.needsUpdate = true;
  };

  let lastSpleen = -1;
  return {
    update(f: Signature3DFrame) {
      const still = f.paused || ctx.reducedMotion || f.changeView;
      // śledziona ×0,76 w sprincie (fakt objętości ok. 44%), skala w gospodarzu 3D; wołanie tylko przy zmianie
      const sp = spleenScale(f.changeView ? 1 : f.state01);
      if (Math.abs(sp - lastSpleen) > 0.002) { lastSpleen = sp; ctx.setStructureScale?.(['za:Spleen'], sp); }
      if (f.seeked) t = f.timeSec;
      else if (!still) t += f.dtSec;
      draw(f.state01);
    },
    setPaths(paths: SignaturePath[]) {
      setTrack(paths);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      cells.dispose();
      ctx.scene.remove(group);
    },
  };
};

export default createSignature3D;
