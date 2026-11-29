/**
 * Gablota WĄTROBY (M8b-K3): wątroba HuBMAP (CC BY 4.0) w ramie ciała, płaty, żyła wrotna, tętnica wątrobowa,
 * żyły wątrobowe, pęcherzyk i drogi żółciowe; cząstki 3D (krwinki, krople składników, glukozy i żółci) po osiach naczyń;
 * miąższ „prześwituje” ditheringiem (bez warstw przezroczystych), gdy krok pokazuje drogi w środku.
 * Zrazik = SCHEMAT-BRYŁA w kodzie (sześciokąt, żyła środkowa w środku, triady w narożach, beleczki komórek promieniście):
 * krew od triad do żyły środkowej, glikogen rośnie w komórkach, żółć płynie w przeciwną stronę.
 * Scenariusz: docs/atlas_rezyser/M8_SCENARIUSZE_GABLOT.md §B. Tytuły kroków i quiz tylko z danych (lesson).
 */
import * as THREE from 'three';
import { BioClock, createBioFrame, FlowParticles, FlowPath, createErythrocyteGeometry, createDropletGeometry } from '../../biomotion';
import type { OrganStage } from '../core/OrganStage';
import type { OrganConfig, OrganContent, OrganStep } from '../core/types';
import type { AtlasMetric } from '../../atlas/types';
import { LIVER_NAME_PL, LIVER_PARTS, LIVER_SCHEMATIC, liverSceneKey } from './watroba.parts';

// barwy z tokenów palety (src/atlas/data/palette.json)
const TOK = { artery: '#D93240', vein: '#3E6FD8', veinLight: '#86A6EE', digest: '#B4B474', digestLight: '#D6D6B3', bone: '#D8D1C4' };
const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const LIVER = mix(TOK.artery, '#2a1814', 0.7);           // miąższ: ciemnobrunatny (artery + ciemny brąz), mat
const LIVER_L = mix(LIVER, TOK.digest, 0.18);            // płat lewy odróżniony odcieniem (nazwa w podpisie, nie tylko kolor)
const BILE = TOK.digestLight, GLUCOSE = mix(TOK.digest, '#ffffff', 0.45);
const LACTATE = '#EE8A6E';                              // mleczan: barwa układu mięśniowego (light), jak przepływ `lactate` w palecie
const PORTAL = mix(TOK.vein, TOK.digest, 0.25);          // żyła wrotna: krew żylna z jelit
/** Zrazik stoi obok wątroby (poza jej kadrem); przejście skali = przejazd kamery do ujęcia „Zrazik”. */
const LOB = new THREE.Vector3(0.5, 0, 0);
const R_HEX = 0.05, H_LOB = 0.03;

type Pt = { p: [number, number, number]; r: number };
interface PathsFile { size: [number, number, number]; anchors: { gallbladder: [number, number, number] | null }; paths: Record<string, Pt[]> }

/** `cori`: tylko wstawka filmu (akt 11, ShotChoreography), nie krok lekcji: krople mleczanu z mięśni napływają tętnicą i żyłą wrotną. */
type FlagKey = 'xray' | 'blood' | 'nutrients' | 'lobBlood' | 'glycogen' | 'bile' | 'bileMacro' | 'glucoseOut' | 'cori';
const F = (o: Partial<Record<FlagKey, boolean>>): Record<string, boolean> =>
  ({ xray: false, blood: false, nutrients: false, lobBlood: false, glycogen: false, bile: false, bileMacro: false, glucoseOut: false, cori: false, ...o });

/** Scenariusz Reżysera §B: 1 nowy ruch na krok, najwyżej 3 naraz. Podpisy = fakty partii 3b. */
const STEPS: OrganStep[] = [
  { id: 'najwiekszy_gruczol', facts: ['watroba.role.liver'], shot: 'przod', flags: F({ xray: true, blood: true }) },
  { id: 'najpierw_do_watroby', facts: ['watroba.funkcja.przetwarzanie_droga'], shot: 'wrotna', flags: F({ xray: true, blood: true, nutrients: true }) },
  { id: 'zrazik', facts: ['watroba.role.lobule'], shot: 'zrazik', flags: F({ lobBlood: true }) },
  { id: 'glikogen', facts: ['watroba.funkcja.glikogen'], shot: 'zrazik', flags: F({ lobBlood: true, glycogen: true }) },
  { id: 'zolc', facts: ['watroba.funkcja.zolc'], shot: 'zrazik', flags: F({ lobBlood: true, glycogen: true, bile: true }) },
  { id: 'droga_zolci', facts: ['watroba.role.gallbladder'], shot: 'dol', flags: F({ xray: true, blood: true, bileMacro: true }) },
  { id: 'sprint', facts: ['watroba.funkcja.oddawanie_skladnikow'], metrics: ['pokarmowy.metric.tempo_oddawania_glukozy_do_krwi'], shot: 'przod', sprint: true, exit: true,
    flags: F({ xray: true, blood: true, glucoseOut: true }) },
];

const num = (s: string | undefined) => { const m = s?.replace(',', '.').match(/(\d+(\.\d+)?)/); return m ? parseFloat(m[1]) : null; };
/** Krotność wyrzutu glukozy w sprincie z metryki planszy (np. 1× → 4–6×); bez faktu: bez zmiany. */
const fold = (m: AtlasMetric | null) => { const r = num(m?.rest), s = num(m?.sprint); return r && s ? Math.max(1, s / r) : 1; };

function flowPath(pts: THREE.Vector3[], rAt: (u: number) => number) {
  let curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  if (!Number.isFinite(curve.getLength())) curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  return new FlowPath(curve, { area: (u) => Math.PI * Math.max(0.001, rAt(u)) ** 2 });
}
function pathFromJson(raw: Pt[]) {
  const pp = raw.filter((q, i) => i === 0 || Math.hypot(q.p[0] - raw[i - 1].p[0], q.p[1] - raw[i - 1].p[1], q.p[2] - raw[i - 1].p[2]) > 0.002);
  const pts = pp.map((q) => new THREE.Vector3(...q.p));
  return flowPath(pts, (u) => { const i = Math.min(pp.length - 1, Math.floor(u * (pp.length - 1))); return pp[i].r; });
}

async function load(stage: OrganStage, base: string): Promise<OrganContent> {
  const [gltf, pj] = await Promise.all([
    stage.loader.loadAsync(`${base}watroba.glb`),
    fetch(`${base}paths.json`).then((r) => { if (!r.ok) throw new Error(`brak ${base}paths.json`); return r.json() as Promise<PathsFile>; }),
  ]);
  gltf.scene.updateMatrixWorld(true);
  const K = new Map<string, THREE.Mesh[]>();
  gltf.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const raw = /^part[:_]?/.test(m.name) ? m.name : m.parent?.name ?? '';
    const key = raw.replace(/^part[:_]?/, '').replace(/_\d+$/, '');
    K.set(key, [...(K.get(key) ?? []), m]);
  });

  const flags = F({ blood: true }) as Record<FlagKey, boolean>;
  let time = 0, glucoseFold = 1, glyc = 0;
  const clock = new BioClock(), frame = createBioFrame();

  // ---- grupy makro
  const grp = (key: string, color: string, doubleSide = false) =>
    stage.addGroup((K.get(key) ?? []).map((mesh) => ({ mesh, part: key, color })), { doubleSide });
  const lobes = [grp('right_lobe', LIVER), grp('left_lobe', LIVER_L)].filter((m) => !!m) as THREE.Mesh[];
  grp('portal_vein', PORTAL, true); grp('hepatic_artery', TOK.artery, true); grp('hepatic_veins', TOK.vein, true);
  grp('gallbladder', mix(TOK.digest, LIVER, 0.25), true); grp('bile_ducts', BILE, true);
  // miąższ „prześwituje” ditheringiem (1 z 3 pikseli zostaje): bez warstw przezroczystych (kontrakt §6)
  const uXray = { value: 0 };
  for (const g of lobes) {
    const mat = g.material as THREE.MeshStandardMaterial, prev = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh, r) => {
      prev.call(mat, sh, r);
      sh.uniforms.uXray = uXray;
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uXray;\nvoid main() {\n  if (uXray > .5 && mod(floor(gl_FragCoord.x) + 2. * floor(gl_FragCoord.y), 3.) > .5) discard;');
    };
    mat.customProgramCacheKey = () => 'watroba-miazsz-xray';
    mat.needsUpdate = true;
  }

  // ---- zrazik: schemat-bryła (matowy, płaski, jeden kolor na część)
  const lam = (c: string) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
  const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0) => { g.rotateY(ry); g.translate(x + LOB.x, y + LOB.y, z + LOB.z); return g; };
  const corner = (k: number) => { const a = (k / 6) * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * R_HEX, 0, Math.sin(a) * R_HEX); };
  stage.addSchematic(at(new THREE.CylinderGeometry(R_HEX * 1.04, R_HEX * 1.04, 0.003, 6), 0, -H_LOB / 2 - 0.002, 0), 'lobule', lam(mix(LIVER, TOK.bone, 0.35)));
  stage.addSchematic(at(new THREE.CylinderGeometry(0.0062, 0.0062, H_LOB * 1.25, 14), 0, 0, 0), 'central_vein', lam(TOK.vein));
  const PLATES = 12;
  const hepMat = lam(mix(LIVER, TOK.digest, 0.3));
  for (let k = 0; k < PLATES; k++) {
    const a = ((k + 0.5) / PLATES) * Math.PI * 2, len = R_HEX * 0.78, r0 = 0.009;
    stage.addSchematic(at(new THREE.BoxGeometry(len, H_LOB, 0.0042).translate(r0 + len / 2, 0, 0), 0, 0, 0, -a), 'hepatocytes', hepMat);
  }
  const triMat = { v: lam(PORTAL), a: lam(TOK.artery), b: lam(BILE) };
  for (let k = 0; k < 6; k++) {
    const c = corner(k), t = new THREE.Vector3(-c.z, 0, c.x).normalize();
    const put = (off: number, r: number, m: THREE.Material) => {
      const p = c.clone().addScaledVector(t, off);
      stage.addSchematic(at(new THREE.CylinderGeometry(r, r, H_LOB * 1.2, 10), p.x, 0, p.z), 'portal_triad', m);
    };
    put(-0.0045, 0.0034, triMat.v); put(0.0012, 0.0019, triMat.a); put(0.0055, 0.0017, triMat.b);
  }
  // granulki glikogenu: instancje w beleczkach (rosną w kroku „glikogen”)
  const GR = 72, granules = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.0016, 0), lam(GLUCOSE), GR);
  const gPos: THREE.Vector3[] = [];
  for (let i = 0; i < GR; i++) {
    const k = i % PLATES, a = ((k + 0.5) / PLATES) * Math.PI * 2, r = 0.014 + ((i * 7) % 11) / 11 * R_HEX * 0.62, y = (((i * 5) % 7) / 6 - 0.5) * H_LOB * 0.7;
    const side = i % 2 ? 1 : -1, off = 0.0033 * side; // na powierzchni beleczki (nie w jej środku)
    gPos.push(new THREE.Vector3(Math.cos(a) * r + Math.sin(a) * off, y, -Math.sin(a) * r + Math.cos(a) * off).add(LOB));
  }
  granules.renderOrder = 9; stage.scene.add(granules);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3();

  // ---- cząstki
  type Flow = { p: FlowParticles; base: number; on: () => boolean; scale?: () => number };
  const flows: Flow[] = [];
  const rbc = createErythrocyteGeometry(0.0013, 8, 12), drop = createDropletGeometry(0.0013, 1), tiny = createDropletGeometry(0.0009, 0);
  const lacDrop = createDropletGeometry(0.0021, 1); // mleczan (wstawka filmu): większa kropla, czytelna w kadrze „Żyła wrotna”
  const mat = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 });
  const frozen = () => stage.paused || stage.reducedMotion;
  const add = (path: FlowPath, count: number, geometry: THREE.BufferGeometry, material: THREE.Material, on: () => boolean, speed: number, spread: number, scale?: () => number) => {
    const p = new FlowParticles({ path, count, geometry, material, radiusSpread: spread, speedScale: () => speed, pulse: () => 1, frozen, nearFade: [0.05, 0.08] });
    p.mesh.renderOrder = 9; stage.scene.add(p.mesh); flows.push({ p, base: count, on, scale });
  };
  const P = pj.paths, has = (k: string) => (P[k]?.length ?? 0) >= 2;
  const mVein = mat(TOK.vein), mArt = mat(TOK.artery), mNut = mat(TOK.digest), mGlu = mat(GLUCOSE), mBile = mat(BILE), mPort = mat(PORTAL), mLac = mat(LACTATE);
  for (const k of ['portal_R', 'portal_L']) if (has(k)) {
    add(pathFromJson(P[k]), 90, rbc, mPort, () => flags.blood, 0.05, 0.003);
    add(pathFromJson(P[k]), 45, drop, mNut, () => flags.nutrients, 0.05, 0.003);
    add(pathFromJson(P[k]), 30, lacDrop, mLac, () => flags.cori, 0.05, 0.003);
  }
  for (const k of ['artery_R', 'artery_L']) if (has(k)) {
    add(pathFromJson(P[k]), 60, rbc, mArt, () => flags.blood, 0.07, 0.0015);
    add(pathFromJson(P[k]), 24, lacDrop, mLac, () => flags.cori, 0.07, 0.0012);
  }
  for (const k of Object.keys(P).filter((x) => x.startsWith('hv_'))) {
    add(pathFromJson(P[k]), 70, rbc, mVein, () => flags.blood, 0.05, 0.003);
    add(pathFromJson(P[k]), 40, drop, mGlu, () => flags.glucoseOut, 0.05, 0.003, () => glucoseFold / 6);
  }
  for (const k of Object.keys(P).filter((x) => x.startsWith('bile_'))) if (has(k)) add(pathFromJson(P[k]), 35, tiny, mBile, () => flags.bileMacro, 0.05, 0.0012);
  // zrazik: krew od triad (narożniki) przez naczynia zatokowe (szczeliny między beleczkami) do żyły środkowej; żółć odwrotnie
  for (let k = 0; k < PLATES; k++) {
    const a = (k / PLATES) * Math.PI * 2, dir = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    for (const y of [-0.007, 0.007]) {
      const outer = dir.clone().multiplyScalar(R_HEX * 0.98).add(LOB).setY(y), inner = dir.clone().multiplyScalar(0.0068).add(LOB).setY(y + 0.002);
      const mid = outer.clone().lerp(inner, 0.5);
      add(flowPath([outer, mid, inner], () => 0.0018), 5, rbc, mArt, () => flags.lobBlood, 0.18, 0.0006);
      // żółć: w beleczce obok szczeliny (kanalik żółciowy), od środka na obrzeże
      const ab = a + (Math.PI / PLATES), db = new THREE.Vector3(Math.cos(ab), 0, -Math.sin(ab));
      const side = new THREE.Vector3(Math.sin(ab), 0, Math.cos(ab)).multiplyScalar(0.0031); // kanalik żółciowy przy powierzchni beleczki
      const bi = db.clone().multiplyScalar(0.012).add(LOB).add(side).setY(y * 0.6 + 0.0035), bo = db.clone().multiplyScalar(R_HEX * 0.95).add(LOB).add(side).setY(y * 0.6 + 0.0035);
      add(flowPath([bi, bi.clone().lerp(bo, 0.5), bo], () => 0.001), 3, tiny, mBile, () => flags.bile, 0.16, 0.0003);
    }
  }

  const s = pj.size, D = Math.max(...s) * 4.3;
  const pv = P.portal_R?.[Math.floor((P.portal_R?.length ?? 1) / 2)]?.p ?? [0, -0.03, 0];
  const gb = pj.anchors.gallbladder ?? [0, -0.03, 0.04];

  return {
    shots: {
      przod: { az: 0, el: 6, dist: D * 1.22, target: [0, 0, 0] }, // margines wokół płatów (jak kadr serca S2)
      dol: { az: 15, el: -30, dist: D * 0.85, target: [gb[0] * 0.5, gb[1] * 0.5, gb[2] * 0.5] },
      wrotna: { az: 25, el: -15, dist: D * 0.8, target: [pv[0], pv[1], pv[2]] },
      zrazik: { az: 10, el: 32, dist: 0.5, target: [LOB.x, LOB.y, LOB.z] },
    },
    applyFlags(f) {
      Object.assign(flags, f);
      uXray.value = flags.xray ? 1 : 0;
      for (const fl of flows) fl.p.mesh.visible = fl.on();
      granules.visible = flags.glycogen || flags.bile;
      if (!flags.glycogen) glyc = 0;
    },
    setToggle(id, on) { if (id === 'xray') uXray.value = on ? 1 : 0; },
    setMoment(state, metric) {
      // tempo oddawania glukozy do krwi w sprincie: krotność z metryki planszy pokarmowej (gdy sprawdzona)
      glucoseFold = state === 'sprint' ? fold(metric('pokarmowy.metric.tempo_oddawania_glukozy_do_krwi')) : 1;
    },
    step(dt, run, camera) {
      if (run) time += dt;
      const { dt: simDt, seeked } = clock.update(time, 60, 12);
      frame.timeSec = time; frame.dtSec = run ? simDt : 0; frame.seeked = seeked; frame.playing = run; frame.beatPhase = clock.beatPhase; frame.heartRate = 60;
      // glikogen: granulki rosną (stopklatka przy reduced-motion: stan pełny)
      glyc = flags.glycogen ? (run ? Math.min(1, glyc + dt / 4) : 1) : glyc;
      if (granules.visible) {
        for (let i = 0; i < GR; i++) {
          const sc = Math.max(0.001, Math.min(1, glyc * 1.6 - (i % 9) / 14));
          _m.compose(gPos[i], _q, _s.set(sc, sc, sc)); granules.setMatrixAt(i, _m);
        }
        granules.instanceMatrix.needsUpdate = true;
      }
      for (const fl of flows) {
        if (!fl.p.mesh.visible) continue;
        fl.p.mesh.count = fl.scale ? Math.max(1, Math.round(fl.base * Math.min(1, fl.scale()))) : fl.base;
        fl.p.advance(frame);
        fl.p.write(camera);
      }
    },
  };
}

export const organ: OrganConfig = {
  id: 'watroba',
  namePl: 'Wątroba',
  system: 'pokarmowy',
  systemNamePl: 'Pokarmowy',
  exitLabelPl: 'Wróć do widoku pokarmowego ›',
  parts: LIVER_PARTS,
  partNamePl: LIVER_NAME_PL,
  schematicParts: LIVER_SCHEMATIC,
  sceneKeyOfPanelPart: liverSceneKey,
  shotButtons: [
    { id: 'przod', labelPl: 'Przód' }, { id: 'dol', labelPl: 'Od dołu' }, { id: 'wrotna', labelPl: 'Żyła wrotna' }, { id: 'zrazik', labelPl: 'Zrazik' },
  ],
  toggles: [{ id: 'xray', labelOn: 'Naczynia w środku: widać', labelOff: 'Naczynia w środku: ukryte', initial: false }],
  legend: [
    { swatch: 'dot', colors: [TOK.artery, TOK.vein], uiKey: 'legendBloodPl' },
    { swatch: 'dot', colors: [TOK.digest, GLUCOSE], textPl: 'krople w kolorze układu pokarmowego: składniki pokarmowe i glukoza' },
    { swatch: 'dot', colors: [BILE], textPl: 'jasne krople: żółć' },
    { swatch: 'schema', textPl: 'bryła w jednym kolorze: zrazik jako schemat, bez skali' },
  ],
  chips: () => ['krwinki powiększone', 'schemat · bez skali'],
  steps: STEPS,
  exploreFlags: F({ blood: true, lobBlood: true }),
  quizFlags: F({}),
  creditsPl: 'Model wątroby, pęcherzyka i dróg żółciowych: HuBMAP / NIH Visible Human (CC BY 4.0), HuBMAP CCF 3D Reference Object Library (Browne i in. 2020); zmiany: podział na płaty, bez przewodów trzustkowych. Zrazik: schemat własny.',
  load,
};
