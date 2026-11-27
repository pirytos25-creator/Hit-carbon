/**
 * Gablota MÓZGU (M8c): ten sam mózg co w widoku 3D planszy mózgu i nerwowej, czyli Z-Anatomy z korą Brainder
 * (decyzja k′; CC BY-SA). Płaty w odcieniach barwy układu, droga ruchowa jako SCHEMAT-rura z falą impulsu
 * (kora ruchowa → torebka wewnętrzna → konar → most → piramida → skrzyżowanie → rdzeń), rozjaśnienie części w krokach,
 * przekrój pośrodkowy (lewa półkula zdjęta, widać przyśrodkową powierzchnię prawej, międzymózgowie i pień).
 * Zasoby: public/atlas3d/_organs/mozg_gablota/mozg_gablota.glb (blender/biomotion/export_brain.py, poza Gitem) + paths.json.
 * Kroki filmu są robocze (do scenariusza Reżysera M8_SCENARIUSZ_mozg.md); tytuły i quiz tylko z danych (lesson).
 */
import * as THREE from 'three';
import { BioClock } from '../../biomotion';
import type { OrganStage } from '../core/OrganStage';
import type { OrganConfig, OrganContent, OrganStep } from '../core/types';
import { BRAIN_NAME_PL, BRAIN_PARTS, BRAIN_SCHEMATIC, brainSceneKey, type BrainPart } from './mozg_gablota.parts';

// barwy z tokenów palety (src/atlas/data/palette.json): odcienie `brain`, impuls i kora ruchowa w `nerve`, istota biała `context.bone`
const BRAIN = '#9B7BEA', BRAIN_L = '#C3AEF5', NERVE = '#E8B23A', NERVE_L = '#F6D27A', WHITE = '#D8D1C4', STEM = '#9AA4B5';
const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const TISSUE = mix(BRAIN_L, WHITE, 0.55); // kora bez podziału na płaty
const LOBE_COLOR: Partial<Record<BrainPart | 'cortex_other', string>> = {
  frontal_lobe: BRAIN, precentral_gyrus: NERVE, parietal_lobe: BRAIN_L, postcentral_gyrus: NERVE_L,
  temporal_lobe: mix(BRAIN, '#3E6FD8', 0.5), occipital_lobe: mix(BRAIN_L, WHITE, 0.3), cortex_other: TISSUE,
};
const OTHER_COLOR: Partial<Record<BrainPart, string>> = {
  cerebellum: mix(BRAIN, STEM, 0.55), thalamus: BRAIN_L, hypothalamus: mix(BRAIN_L, NERVE_L, 0.35),
  midbrain: STEM, pons: mix(STEM, WHITE, 0.25), medulla: mix(STEM, '#5b6478', 0.3), corpus_callosum: WHITE, spinal_cord: WHITE,
};

interface PathsFile { size: [number, number, number]; motorPath: [number, number, number][]; centers: Record<string, [number, number, number]> }

const F = (o: Partial<Record<'lobes' | 'pathway' | 'wave' | 'cut' | 'glowMotor' | 'glowCerebellum' | 'glowStem' | 'glowDien', boolean>>) =>
  ({ lobes: false, pathway: false, wave: false, cut: false, glowMotor: false, glowCerebellum: false, glowStem: false, glowDien: false, ...o });

/** Kroki ROBOCZE (do scenariusza Reżysera): 1 nowy ruch na krok, fakty partii 3b jako podpisy. */
const STEPS: OrganStep[] = [
  { id: 'kresomozgowie', facts: ['mozg_gablota.role.cerebrum', 'mozg_gablota.role.hemispheres'], shot: 'bok', flags: F({ lobes: true }) },
  { id: 'kora_ruchowa', facts: ['mozg_gablota.role.frontal_lobe', 'mozg_gablota.role.precentral_gyrus'], shot: 'bok', flags: F({ lobes: true, glowMotor: true }) },
  { id: 'droga_ruchowa', facts: ['mozg_gablota.role.spinal_cord'], shot: 'bok', flags: F({ pathway: true, wave: true, cut: true }) },
  { id: 'mozdzek', facts: ['mozg_gablota.role.cerebellum'], shot: 'bok', flags: F({ pathway: true, wave: true, cut: true, glowCerebellum: true }) },
  { id: 'pien_mozgu', facts: ['mozg_gablota.role.brainstem', 'mozg_gablota.role.medulla'], metrics: ['krwionosny.metric.tetno_hr'], shot: 'przekroj', sprint: true,
    flags: F({ cut: true, glowStem: true }) },
  { id: 'miedzymozgowie', facts: ['mozg_gablota.role.diencephalon', 'mozg_gablota.role.thalamus', 'mozg_gablota.role.hypothalamus'], shot: 'przekroj', exit: true,
    flags: F({ cut: true, glowDien: true }) },
];

const firstNumber = (s: string | undefined) => { const m = s?.replace(',', '.').match(/(\d+(\.\d+)?)/); return m ? parseFloat(m[1]) : null; };

async function load(stage: OrganStage, base: string): Promise<OrganContent> {
  const [gltf, pj] = await Promise.all([
    stage.loader.loadAsync(`${base}mozg_gablota.glb`),
    fetch(`${base}paths.json`).then((r) => { if (!r.ok) throw new Error(`brak ${base}paths.json`); return r.json() as Promise<PathsFile>; }),
  ]);
  gltf.scene.updateMatrixWorld(true);
  const byPart = new Map<string, THREE.Mesh[]>();
  gltf.scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    // węzły „part_<klucz>” (starsze „part:<klucz>”: GLTFLoader usuwa „:” w sanitizeNodeName)
    const raw = /^part[:_]?/.test(m.name) ? m.name : m.parent?.name ?? '';
    const key = raw.replace(/^part[:_]?/, '');
    byPart.set(key, [...(byPart.get(key) ?? []), m]);
  });

  // ---- stan
  const flags = F({ lobes: true });
  let toggleCut = false, toggleLobes = true, heartRate = 60, time = 0;
  const clock = new BioClock();
  const uGlowIds = { value: [0, 0, 0, 0] }, uGlow = { value: 0 };
  const glow = {
    key: 'mozg-glow',
    uniforms: { uGlowIds, uGlow },
    declarations: 'uniform float uGlowIds[4]; uniform float uGlow;',
    // rozjaśnienie części kroku (ID z uGlowIds) w barwie `light` układu, pulsujące
    emissive: `for (int k = 0; k < 4; k++) { if (uGlowIds[k] > .5 && abs(pid - uGlowIds[k]) < .5) totalEmissiveRadiance += uLight * uGlow * .55; }`,
  };

  // ---- części: każda osobną grupą (barwę płatów da się przełączyć bez przebudowy)
  const groups = new Map<string, THREE.Mesh>();
  const colorOf = (key: string, lobes: boolean) => (key in LOBE_COLOR ? (lobes ? LOBE_COLOR[key as keyof typeof LOBE_COLOR]! : TISSUE) : OTHER_COLOR[key as BrainPart] ?? TISSUE);
  for (const [key, meshes] of byPart) {
    const part = (BRAIN_PARTS as readonly string[]).includes(key) ? key : null; // cortex_other: bez wyboru
    const g = stage.addGroup(meshes.map((mesh) => ({ mesh, part, color: colorOf(key, true) })), { doubleSide: true, shader: glow });
    if (g) groups.set(key, g);
  }

  // ---- droga ruchowa: SCHEMAT-rura (barwa `nerve`) z falą impulsu (biały rdzeń, poświata `nerve.light`)
  const pts = pj.motorPath.map((p) => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const tubeGeo = new THREE.TubeGeometry(curve, 160, 0.0019, 8, false);
  const uWave = { value: -1 }, uOn = { value: 0 };
  const tubeMat = new THREE.MeshLambertMaterial({ color: NERVE, emissive: new THREE.Color(NERVE).multiplyScalar(0.25), flatShading: true });
  tubeMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uWave, uOn, uCore: { value: new THREE.Color('#ffffff') }, uGlowC: { value: new THREE.Color(NERVE_L) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAlong;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = uv.x;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlong; uniform float uWave, uOn; uniform vec3 uCore, uGlowC;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float dd = abs(vAlong - uWave);
        float ring = uOn * (1. - smoothstep(0., .06, dd));
        float core = uOn * (1. - smoothstep(0., .018, dd));
        totalEmissiveRadiance += uGlowC * ring * 1.1 + uCore * core * 1.2;`);
  };
  tubeMat.customProgramCacheKey = () => 'mozg-droga';
  const tube = stage.addSchematic(tubeGeo, 'motor_pathway', tubeMat);
  tube.renderOrder = 8;

  const applyCut = () => stage.setCut(toggleCut || flags.cut, new THREE.Vector3(-1, 0, 0), 0.0008); // zdjęta lewa półkula (+X)
  const applyLobes = () => { for (const [key, g] of groups) if (key in LOBE_COLOR) stage.recolor(g, colorOf(key, toggleLobes || flags.lobes)); };
  applyCut();

  const s = pj.size, R = Math.max(s[0], s[1], s[2]);
  const d = R * 4.3; // kadr: mózg z początkiem rdzenia przy FOV 16°
  const ty = s[1] * 0.12; // środek kadru nieco nad środkiem ramki (rdzeń kręgowy wydłuża ramkę w dół)
  const c = pj.centers;
  const mid = (k: string): [number, number, number] => c[k] ?? [0, 0, 0];
  const stem = mid('pons');

  return {
    shots: {
      bok: { az: 90, el: 8, dist: d, target: [0, ty, 0] },
      przod: { az: 0, el: 6, dist: d, target: [0, ty, 0] },
      skos: { az: 50, el: 18, dist: d * 1.05, target: [0, ty * 0.6, 0] },
      tyl: { az: 160, el: 14, dist: d, target: [0, ty, 0] },
      przekroj: { az: 90, el: 4, dist: d * 0.8, target: [stem[0], stem[1] + 0.02, stem[2]] },
    },
    applyFlags(f) {
      Object.assign(flags, f);
      tube.visible = flags.pathway;
      uOn.value = flags.wave ? 1 : 0;
      const idx = (k: BrainPart) => BRAIN_PARTS.indexOf(k) + 1;
      const ids = [
        ...(flags.glowMotor ? [idx('precentral_gyrus')] : []),
        ...(flags.glowCerebellum ? [idx('cerebellum')] : []),
        ...(flags.glowStem ? [idx('medulla'), idx('pons'), idx('midbrain')] : []),
        ...(flags.glowDien ? [idx('thalamus'), idx('hypothalamus')] : []),
      ].slice(0, 4);
      uGlowIds.value = [0, 1, 2, 3].map((i) => ids[i] ?? 0);
      applyCut();
      applyLobes();
    },
    setToggle(id, on) {
      if (id === 'cut') { toggleCut = on; applyCut(); }
      if (id === 'lobes') { toggleLobes = on; applyLobes(); }
      if (id === 'pathway') { if (on) { flags.pathway = true; flags.wave = true; } tube.visible = flags.pathway || on; uOn.value = flags.wave || on ? 1 : 0; }
    },
    setMoment(state, metric) {
      // rytm pulsu pnia (ośrodki krążenia i oddychania w rdzeniu przedłużonym) = tętno z faktu planszy krwionośnej
      const hr = metric('krwionosny.metric.tetno_hr');
      heartRate = state === 'sprint' ? firstNumber(hr?.sprint) ?? 150 : firstNumber(hr?.rest) ?? 60;
    },
    step(dt, run) {
      if (run) time += dt;
      clock.update(time, heartRate, 12);
      // fala: jedno pobudzenie co 1,6 s, przejście 1,1 s („ruch poglądowy · zwolnione”: prawdziwe przewodzenie trwa ułamek sekundy)
      const ph = (time % 1.6) / 1.1;
      uWave.value = run || !flags.wave ? (ph <= 1 ? ph : -1) : 0.55; // stopklatka: impuls w połowie drogi
      const beat = clock.beatPhase;
      uGlow.value = flags.glowStem ? 0.55 + 0.45 * Math.exp(-beat * 6) : 0.85;
    },
  };
}

export const organ: OrganConfig = {
  id: 'mozg_gablota',
  namePl: 'Mózg',
  system: 'mozg',
  systemNamePl: 'Mózg',
  exitLabelPl: 'Wróć do widoku mózgu ›',
  parts: BRAIN_PARTS,
  partNamePl: BRAIN_NAME_PL,
  schematicParts: BRAIN_SCHEMATIC,
  sceneKeyOfPanelPart: brainSceneKey,
  shotButtons: [
    { id: 'bok', labelPl: 'Bok' }, { id: 'przod', labelPl: 'Przód' }, { id: 'tyl', labelPl: 'Tył' }, { id: 'przekroj', labelPl: 'Przekrój' },
  ],
  toggles: [
    { id: 'lobes', labelOn: 'Płaty: barwy', labelOff: 'Płaty: tkanka', initial: true },
    { id: 'cut', labelOn: 'Przekrój wł.', labelOff: 'Przekrój wył.', initial: false },
    { id: 'pathway', labelOn: 'Droga ruchowa wł.', labelOff: 'Droga ruchowa wył.', initial: false },
  ],
  legend: [
    { swatch: 'dot', colors: [BRAIN, BRAIN_L, NERVE], textPl: 'barwy: płaty mózgu, kora ruchowa i czuciowa' },
    { swatch: 'glow', textPl: 'jasny punkt na rurze: impuls nerwowy' },
    { swatch: 'schema', textPl: 'rura w jednym kolorze: schemat drogi ruchowej, bez skali' },
  ],
  chips: (f) => ['schemat · bez skali', ...(!f || f.wave ? ['ruch poglądowy · zwolnione'] : [])],
  steps: STEPS,
  exploreFlags: F({ lobes: true }),
  quizFlags: F({ lobes: true }),
  creditsPl: 'Model mózgu: Z-Anatomy (CC BY-SA 4.0), na bazie BodyParts3D © DBCLS (CC BY-SA 2.1 JP). Kora mózgu: Brain for Blender, A. M. Winkler, brainder.org, CC BY-SA 3.0; w utworze zależnym CC BY-SA 4.0. Droga ruchowa: schemat własny.',
  load,
};
