/**
 * Gablota NERKI (M8b): nerka lewa HuBMAP (CC BY 4.0) w przekroju czołowym BEZ „labiryntu” (kolumny scalone z korą,
 * bryły domknięte w eksporcie), krwinki 3D w tętnicy i żyle nerkowej, krople moczu z brodawek przez kielichy
 * i miedniczkę do moczowodu, fala skurczu moczowodu; nefron jako SCHEMAT-BRYŁA (osobna scena obok nerki):
 * krew przez kłębuszek, filtracja do torebki, resorpcja do naczyń, mocz do kanalika zbiorczego.
 * Scenariusz: docs/atlas_rezyser/M8_SCENARIUSZE_GABLOT.md §A (1 nowy ruch na krok).
 * Zasoby: public/atlas3d/_organs/nerka/{nerka.glb, nefron.glb, paths.json} (blender/biomotion/export_kidney.py; GLB poza Gitem).
 * Tytuły kroków, quiz i cel lekcji tylko z danych (lesson w src/atlas/data/organs/nerka.json).
 */
import * as THREE from 'three';
import { BioClock, createBioFrame, FlowParticles, FlowPath, createErythrocyteGeometry, createDropletGeometry } from '../../biomotion';
import type { OrganStage } from '../core/OrganStage';
import type { OrganConfig, OrganContent, OrganStep } from '../core/types';
import type { AtlasMetric } from '../../atlas/types';
import { KIDNEY_NAME_PL, KIDNEY_PARTS, KIDNEY_SCHEMATIC, kidneySceneKey } from './nerka.parts';

// barwy z tokenów palety (src/atlas/data/palette.json)
const TOK = { artery: '#D93240', arteryLight: '#F07A84', vein: '#3E6FD8', urinary: '#276777', urinaryLight: '#88ABB4', bone: '#D8D1C4' };
const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const CORTEX = mix(TOK.artery, '#4a2a2e', 0.5);          // miąższ: jak ściana serca (artery + ciemny brąz), mat
const CORTEX_CUT = mix(CORTEX, '#b98a74', 0.38);         // przekrój kory: jaśniejszy, brązowawy (nie różowy)
const PYRAMID = mix(CORTEX, '#24121a', 0.42);            // rdzeń ciemniejszy od kory
const PYRAMID_CUT = mix(CORTEX, '#2a0f18', 0.45);        // rdzeń wyraźnie ciemniejszy od kory (kontrast przekroju)
const COLLECT = TOK.urinary, COLLECT_CUT = mix(TOK.urinary, TOK.urinaryLight, 0.45);
const NEPH = { tubules: TOK.urinaryLight, collecting_duct: TOK.urinary, glomerulus: TOK.arteryLight, bowman_capsule: TOK.bone, nephron_vessels: TOK.artery, nephron_venule: TOK.vein } as const;
/** Scena nefronu stoi obok nerki (poza kadrem nerki), przejście skali = przejazd kamery między ujęciami. */
// z = −3 cm: cały nefron za płaszczyzną przekroju nerki (z > cut.z jest obcinane także w siatkach wyboru)
const NEPH_OFF = new THREE.Vector3(0.42, 0, -0.03);

type Pt = { p: [number, number, number]; r: number; seg: string };
interface PathsFile {
  cut: { z: number };
  paths: Record<string, Pt[]>;
  nephron: { paths: Record<string, Pt[]>; anchors: Record<string, [number, number, number]> };
}

/** `recover`: tylko wstawka filmu (akt 11, ShotChoreography): przepływ krwi wraca od wartości sprintu do spoczynku. */
type FlagKey = 'blood' | 'nephronBlood' | 'filter' | 'reabsorb' | 'urine' | 'peristalsis' | 'quiz' | 'recover';
const F = (o: Partial<Record<FlagKey, boolean>>): Record<string, boolean> =>
  ({ blood: false, nephronBlood: false, filter: false, reabsorb: false, urine: false, peristalsis: false, quiz: false, recover: false, ...o });

/** Scenariusz Reżysera §A: 1 nowy ruch na krok, najwyżej 3 naraz. Podpisy = fakty partii 3b. */
const STEPS: OrganStep[] = [
  { id: 'czysci_krew', facts: ['nerka.role.kidney'], shot: 'przekroj', flags: F({ blood: true }) },
  { id: 'nefron', facts: ['nerka.role.nephron'], shot: 'nefron', flags: F({ nephronBlood: true }) },
  { id: 'filtracja', facts: ['nerka.funkcja.filtracja'], shot: 'nefron', flags: F({ nephronBlood: true, filter: true }) },
  { id: 'resorpcja', facts: ['nerka.funkcja.resorpcja'], shot: 'nefron', flags: F({ nephronBlood: true, filter: true, reabsorb: true }) },
  { id: 'mocz_miedniczka', facts: ['nerka.role.renal_pelvis'], shot: 'przekroj', flags: F({ blood: true, urine: true }) },
  { id: 'moczowod', facts: ['nerka.role.ureter'], shot: 'moczowod', flags: F({ blood: true, urine: true, peristalsis: true }) },
  { id: 'sprint', facts: ['nerka.funkcja.regulacja_wody'], metrics: ['wydalniczy.metric.przeplyw_krwi_przez_nerki'], shot: 'przekroj', sprint: true, exit: true,
    flags: F({ blood: true, urine: true }) },
];

const firstSigned = (s: string | undefined) => { const m = s?.replace(',', '.').replace('−', '-').match(/(-?\d+(\.\d+)?)/); return m ? parseFloat(m[1]) : null; };
/** Względny przepływ w sprincie z metryki planszy (liczby spoczynek/sprint albo zmiana w %); bez faktu: bez zmiany. */
function relFlow(m: AtlasMetric | null): number {
  if (!m) return 1;
  const r = firstSigned(m.rest), s = firstSigned(m.sprint);
  if (m.sprint?.includes('%') && s !== null) return Math.max(0.2, 1 + s / 100);
  return r && s ? Math.max(0.2, Math.min(3, s / r)) : 1;
}

function makePath(raw: Pt[], offset?: THREE.Vector3) {
  const pp = raw.filter((q, i) => i === 0 || Math.hypot(q.p[0] - raw[i - 1].p[0], q.p[1] - raw[i - 1].p[1], q.p[2] - raw[i - 1].p[2]) > 0.0008);
  const pts = pp.map((q) => new THREE.Vector3(...q.p).add(offset ?? new THREE.Vector3()));
  let curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  if (!Number.isFinite(curve.getLength())) curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  const fr = [0]; let acc = 0;
  for (let i = 1; i < pts.length; i++) { acc += pts[i].distanceTo(pts[i - 1]); fr.push(acc); }
  const fracs = fr.map((x) => x / Math.max(1e-9, acc));
  const rAt = (u: number) => { let i = 1; while (i < fracs.length - 1 && fracs[i] < u) i++; const t = (u - fracs[i - 1]) / Math.max(1e-6, fracs[i] - fracs[i - 1]); return pp[i - 1].r + (pp[i].r - pp[i - 1].r) * Math.min(1, Math.max(0, t)); };
  return { path: new FlowPath(curve, { area: (u) => Math.PI * Math.max(0.0012, rAt(u)) ** 2 }), length: acc, fracs, pp };
}

async function load(stage: OrganStage, base: string): Promise<OrganContent> {
  const [gltf, neph, pj] = await Promise.all([
    stage.loader.loadAsync(`${base}nerka.glb`),
    stage.loader.loadAsync(`${base}nefron.glb`),
    fetch(`${base}paths.json`).then((r) => { if (!r.ok) throw new Error(`brak ${base}paths.json`); return r.json() as Promise<PathsFile>; }),
  ]);
  const byPart = (root: THREE.Object3D) => {
    root.updateMatrixWorld(true);
    const m = new Map<string, THREE.Mesh[]>();
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const raw = /^part[:_]?/.test(mesh.name) ? mesh.name : mesh.parent?.name ?? '';
      const key = raw.replace(/^part[:_]?/, '').replace(/_\d+$/, '');
      m.set(key, [...(m.get(key) ?? []), mesh]);
    });
    return m;
  };
  const K = byPart(gltf.scene), N = byPart(neph.scene);

  // ---- stan
  const flags = F({ blood: true, urine: true }) as Record<FlagKey, boolean>;
  let time = 0, flowScale = 1, cutOn = true, sprintFlow = 1, recoverT = 0;
  const RECOVER_SEC = 12; // narastanie przepływu po wysiłku (wliczone ok. 3,6 s ukrytego montażu przed wstawką) (ilustracja tempa; wartości krańcowe z faktu)
  const uCapDim = { value: 0 };
  const clock = new BioClock(), frame = createBioFrame();
  const uPeri = { value: 0 }, uPeriT = { value: 0 }, uUreterTop = { value: 0 }, uUreterLen = { value: 0.05 };
  const ureterId = stage.partIndex('ureter');
  const peristalsis = {
    key: 'nerka-perystaltyka',
    uniforms: { uPeri, uPeriT, uUreterTop, uUreterLen },
    declarations: 'uniform float uPeri, uPeriT, uUreterTop, uUreterLen;',
    // fala skurczu: jasny pierścień przesuwa się w dół moczowodu (ruch poglądowy)
    emissive: `if (uPeri > .5 && abs(pid - ${ureterId.toFixed(1)}) < .5) {
      float yb = uUreterTop - uPeriT * uUreterLen;
      float ring = 1. - smoothstep(0., .005, abs(vObj.y - yb));
      totalEmissiveRadiance += uLight * ring * .8;
    }`,
  };

  // ---- grupy makro (każda szczelna razem: kora | piramidy z brodawkami | miedniczka z moczowodem)
  const grp = (keys: string[], color: (k: string) => string, opts: { doubleSide?: boolean } = {}) =>
    stage.addGroup(keys.flatMap((k) => (K.get(k) ?? []).map((mesh) => ({ mesh, part: k, color: color(k) }))), { ...opts, shader: peristalsis });
  const gCortex = grp(['cortex'], () => CORTEX);
  const gPyr = grp(['renal_pyramids', 'renal_papillae'], (k) => (k === 'renal_papillae' ? mix(PYRAMID, CORTEX, 0.3) : PYRAMID));
  const gCol = grp(['renal_pelvis', 'ureter'], () => COLLECT);
  grp(['renal_artery'], () => TOK.artery, { doubleSide: true });
  grp(['renal_vein'], () => TOK.vein, { doubleSide: true });
  // kolejność zalania: kora, potem układ zbiorczy, na końcu piramidy (brodawki wchodzą w kielichy)
  if (gCortex) stage.capGroup(gCortex, 1, CORTEX_CUT);
  if (gCol) stage.capGroup(gCol, 2, COLLECT_CUT);
  if (gPyr) stage.capGroup(gPyr, 3, PYRAMID_CUT);
  const cutN = new THREE.Vector3(0, 0, -1), cutC = pj.cut.z;
  stage.setCut(true, cutN, cutC);
  // moczowód: zakres wysokości (fala perystaltyki)
  const ur = K.get('ureter')?.[0];
  if (ur) { ur.geometry.computeBoundingBox(); const bb = ur.geometry.boundingBox!.clone().applyMatrix4(ur.matrixWorld); uUreterTop.value = bb.max.y; uUreterLen.value = bb.max.y - bb.min.y; }

  // ---- nefron: schemat-bryła obok nerki (matowy, płaski, jeden kolor na część); przesunięcie wpisane w geometrię,
  // bo siatka wyboru (addSchematic) nie ma rodzica i musi stać tam, gdzie siatka widoczna
  for (const [key, meshes] of N) {
    const color = (NEPH as Record<string, string>)[key];
    if (!color) continue;
    const mat = new THREE.MeshLambertMaterial({ color, flatShading: true, side: key === 'bowman_capsule' ? THREE.DoubleSide : THREE.FrontSide });
    if (key === 'bowman_capsule') {
      // w quizie torebka przyciemniona ditheringiem (zostaje 1 z 3 pikseli), żeby kłębuszek był dobrze widoczny
      mat.onBeforeCompile = (sh) => {
        sh.uniforms.uCapDim = uCapDim;
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uCapDim;\nvoid main() {\n  if (uCapDim > .5 && mod(floor(gl_FragCoord.x) + 2. * floor(gl_FragCoord.y), 3.) > .5) discard;');
      };
      mat.customProgramCacheKey = () => 'nerka-torebka-dither';
    } else {
      // ściany rurek „prześwitują” ditheringiem (co drugi piksel), żeby było widać cząstki płynące w środku; bez warstw przezroczystych
      mat.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'void main() {\n  if (mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.) > .5) discard;');
      };
      mat.customProgramCacheKey = () => 'nerka-nefron-dither';
    }
    for (const m of meshes) {
      const g = m.geometry.clone(); g.applyMatrix4(m.matrixWorld); g.translate(NEPH_OFF.x, NEPH_OFF.y, NEPH_OFF.z);
      stage.addSchematic(g, key, mat);
    }
  }

  // kłębuszek: niewidoczna kula wyboru w obrysie kłębka (siatka wyboru zostaje w scenie wyboru), żeby trafienie
  // w szczelinę między pętlami naczyń nie przechodziło na tylną ścianę torebki
  const gAnchor = pj.nephron.anchors.glomerulus ?? [-0.02, 0.035, 0];
  const glomPick = stage.addSchematic(new THREE.SphereGeometry(1, 16, 12), 'glomerulus', new THREE.MeshBasicMaterial(), stage.scene,
    new THREE.Vector3(...gAnchor).add(NEPH_OFF));
  glomPick.visible = false;
  // promień kuli wyboru: w zwiedzaniu obrys kłębka (torebka da się wskazać), w quizie cała torebka (trafienie = kłębuszek);
  // geometria wspólna z siatką wyboru, więc skalujemy geometrię
  let glomR = 1;
  const setGlomPickR = (r: number) => { glomPick.geometry.scale(r / glomR, r / glomR, r / glomR); glomR = r; };
  setGlomPickR(0.0092);

  // ---- cząstki
  type Flow = { p: FlowParticles; base: number; on: () => boolean; scale?: () => number };
  const flows: Flow[] = [];
  const rbc = createErythrocyteGeometry(0.0011, 8, 12);
  const drop = createDropletGeometry(0.0009, 1);
  const tiny = createDropletGeometry(0.0006, 0);
  const matOf = (c: string) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 });
  const mArt = matOf(TOK.artery), mVein = matOf(TOK.vein), mUrine = matOf(TOK.urinaryLight), mFilt = matOf(mix(TOK.urinaryLight, '#ffffff', 0.25));
  const frozen = () => stage.paused || stage.reducedMotion;
  const add = (raw: Pt[], count: number, geometry: THREE.BufferGeometry, material: THREE.Material, on: () => boolean, speed: number, spread: number, offset?: THREE.Vector3, scale?: () => number) => {
    if (!raw || raw.length < 2) return;
    const { path } = makePath(raw, offset);
    const p = new FlowParticles({ path, count, geometry, material, radiusSpread: spread, speedScale: () => speed * (scale ? scale() : 1), pulse: () => 1, frozen, nearFade: [0.05, 0.08] });
    p.mesh.renderOrder = 9; stage.scene.add(p.mesh);
    flows.push({ p, base: count, on, scale });
  };
  const P = pj.paths, NP = pj.nephron.paths;
  const bloodIn = Object.keys(P).filter((k) => k.startsWith('blood_in')), bloodOut = Object.keys(P).filter((k) => k.startsWith('blood_out'));
  const urine = Object.keys(P).filter((k) => k.startsWith('urine'));
  for (const k of bloodIn) add(P[k], Math.round(260 / bloodIn.length), rbc, mArt, () => flags.blood, 0.07, 0.0012, undefined, () => flowScale);
  for (const k of bloodOut) add(P[k], Math.round(220 / bloodOut.length), rbc, mVein, () => flags.blood, 0.06, 0.0012, undefined, () => flowScale);
  for (const k of urine) add(P[k], Math.round(140 / urine.length), drop, mUrine, () => flags.urine, 0.05, 0.0008);
  add(NP.blood, 160, rbc, mArt, () => flags.nephronBlood, 0.05, 0.0006, NEPH_OFF);
  for (const k of Object.keys(NP).filter((x) => x.startsWith('filter_'))) add(NP[k], 10, tiny, mFilt, () => flags.filter, 0.12, 0.0005, NEPH_OFF);
  add(NP.filtrate, 70, tiny, mFilt, () => flags.filter, 0.05, 0.0008, NEPH_OFF, () => (flags.reabsorb ? 0.6 : 1));
  for (const k of Object.keys(NP).filter((x) => x.startsWith('reabsorb_'))) add(NP[k], 6, tiny, mFilt, () => flags.reabsorb, 0.18, 0.0004, NEPH_OFF);

  const applyCut = () => stage.setCut(cutOn, cutN, cutC);
  let urTarget: [number, number, number] = [0, -0.06, 0];
  // zbliżenie na miedniczkę i kielichy (quiz „Wskaż miedniczkę”): środek obrysu miedniczki na płaszczyźnie przekroju
  let pelvisTarget: [number, number, number] = [-0.01, -0.005, pj.cut.z];
  const pel = K.get('renal_pelvis')?.[0];
  if (pel) { pel.geometry.computeBoundingBox(); const c = pel.geometry.boundingBox!.clone().applyMatrix4(pel.matrixWorld).getCenter(new THREE.Vector3()); pelvisTarget = [c.x, c.y, pj.cut.z]; }
  if (ur) { const bb = ur.geometry.boundingBox!.clone().applyMatrix4(ur.matrixWorld); const c = bb.getCenter(new THREE.Vector3()); urTarget = [c.x, c.y, c.z]; }

  return {
    shots: {
      przekroj: { az: 0, el: 4, dist: 0.62, target: [0, -0.008, 0] },
      tyl: { az: 180, el: 4, dist: 0.62, target: [0, -0.008, 0] },
      moczowod: { az: 12, el: 6, dist: 0.48, target: urTarget },
      miedniczka: { az: 0, el: 2, dist: 0.3, target: pelvisTarget },
      nefron: { az: 8, el: 6, dist: 0.74, target: [NEPH_OFF.x - 0.005, -0.005, NEPH_OFF.z] },
    },
    applyFlags(f) {
      if ((f as Record<string, boolean>).recover) recoverT = 0;
      Object.assign(flags, f);
      for (const fl of flows) fl.p.mesh.visible = fl.on();
      uPeri.value = flags.peristalsis ? 1 : 0;
      // quiz: przyciemniona torebka i kula wyboru kłębuszka na całą torebkę (ujęcia pytań: config.quizShots)
      uCapDim.value = flags.quiz ? 1 : 0;
      setGlomPickR(flags.quiz ? 0.0158 : 0.0092);
    },
    setToggle(id, on) {
      if (id === 'cut') { cutOn = on; applyCut(); }
    },
    setMoment(state, metric) {
      // przepływ krwi przez nerki w sprincie z metryki planszy moczowej (gdy sprawdzona); bez faktu bez zmiany
      sprintFlow = relFlow(metric('wydalniczy.metric.przeplyw_krwi_przez_nerki'));
      flowScale = state === 'sprint' ? sprintFlow : 1;
    },
    step(dt, run, camera) {
      if (run) time += dt;
      if (flags.recover) { recoverT += run ? dt : 0; const k = Math.min(1, recoverT / RECOVER_SEC); flowScale = sprintFlow + (1 - sprintFlow) * k * k * (3 - 2 * k); }
      const { dt: simDt, seeked } = clock.update(time, 60, 12);
      frame.timeSec = time; frame.dtSec = run ? simDt : 0; frame.seeked = seeked; frame.playing = run; frame.beatPhase = clock.beatPhase; frame.heartRate = 60;
      uPeriT.value = run ? (time % 2.4) / 2.4 : 0.5;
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
  id: 'nerka',
  namePl: 'Nerka',
  system: 'wydalniczy',
  systemNamePl: 'Moczowy',
  exitLabelPl: 'Wróć do widoku moczowego ›',
  parts: KIDNEY_PARTS,
  partNamePl: KIDNEY_NAME_PL,
  schematicParts: KIDNEY_SCHEMATIC,
  sceneKeyOfPanelPart: kidneySceneKey,
  shotButtons: [
    { id: 'przekroj', labelPl: 'Przekrój' }, { id: 'tyl', labelPl: 'Tył' }, { id: 'moczowod', labelPl: 'Moczowód' }, { id: 'nefron', labelPl: 'Nefron' },
  ],
  toggles: [{ id: 'cut', labelOn: 'Przekrój wł.', labelOff: 'Przekrój wył.', initial: true }],
  legend: [
    { swatch: 'dot', colors: [TOK.artery, TOK.vein], uiKey: 'legendBloodPl' },
    { swatch: 'dot', colors: [TOK.urinaryLight], textPl: 'drobne cząstki w kolorze nerki: przesącz, a potem mocz' },
    { swatch: 'schema', textPl: 'bryła w jednym kolorze: nefron jako schemat, bez skali' },
  ],
  chips: (f) => ['krwinki powiększone', 'schemat · bez skali', ...(!f || f.peristalsis ? ['ruch poglądowy'] : [])],
  steps: STEPS,
  exploreFlags: F({ blood: true, urine: true, nephronBlood: true, filter: true, reabsorb: true }),
  quizFlags: F({ quiz: true }),
  quizShots: { 'nerka.quiz.klebuszek': 'nefron', 'nerka.quiz.miedniczka': 'miedniczka' },
  creditsPl: 'Model nerki: HuBMAP / NIH Visible Human (CC BY 4.0), HuBMAP CCF 3D Reference Object Library (Browne i in. 2020); zmiany: bryły domknięte, kolumny scalone z korą, moczowód skrócony. Nefron: schemat własny.',
  load,
};
