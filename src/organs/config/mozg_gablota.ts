/**
 * Gablota MÓZGU (M8c): ten sam mózg co w widoku 3D planszy mózgu i nerwowej, czyli Z-Anatomy z korą Brainder
 * (decyzja k′; CC BY-SA). Scenariusz Reżysera: docs/atlas_rezyser/M8_SCENARIUSZE_GABLOT.md §C („decyzja sprint”):
 * 1 obrót na szynie · 2 płaty zapalają się kolejno · 3 kora ruchowa rozjaśnia się od góry (reszta przygaszona) ·
 * 4 przekrój pośrodkowy, impuls z kory przez pień do rdzenia (droga = SCHEMAT-rura) · 5 pętla korekty móżdżku · 6 wyjście.
 * Krok 7 (krople mleczanu) pominięty: opcja, a barwa kropli byłaby dwuznaczna (uwaga Reżysera).
 * Zasoby: public/atlas3d/_organs/mozg_gablota/mozg_gablota.glb (blender/biomotion/export_brain.py, poza Gitem) + paths.json.
 * Tytuły kroków, cel i quiz tylko z danych (lesson); podpisy = fakty partii 3b.
 */
import * as THREE from 'three';
import type { OrganStage } from '../core/OrganStage';
import type { OrganConfig, OrganContent, OrganStep } from '../core/types';
import { BRAIN_NAME_PL, BRAIN_PARTS, BRAIN_SCHEMATIC, brainSceneKey, type BrainPart } from './mozg_gablota.parts';
import { buildSynapse } from './mozg_synapsa';
import { NEUROTRANSMITTERS } from '../../molecules/neurotransmitters';

// barwy z tokenów palety (src/atlas/data/palette.json): odcienie `brain`, impuls i kora ruchowa w `nerve`, istota biała `context.bone`
const BRAIN = '#9B7BEA', BRAIN_L = '#C3AEF5', NERVE = '#E8B23A', NERVE_L = '#F6D27A', WHITE = '#D8D1C4', STEM = '#9AA4B5';
const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
const TISSUE = mix(BRAIN_L, WHITE, 0.55); // kora bez podziału na płaty
const LOBES = ['frontal_lobe', 'parietal_lobe', 'temporal_lobe', 'occipital_lobe'] as const; // kolejność opisu (krok 2)
const LOBE_COLOR: Partial<Record<BrainPart | 'cortex_other', string>> = {
  frontal_lobe: BRAIN, precentral_gyrus: NERVE, parietal_lobe: BRAIN_L, postcentral_gyrus: mix(NERVE_L, TISSUE, 0.45),
  temporal_lobe: mix(BRAIN, '#3E6FD8', 0.5), occipital_lobe: mix(BRAIN_L, WHITE, 0.3), cortex_other: TISSUE,
};
const OTHER_COLOR: Partial<Record<BrainPart, string>> = {
  cerebellum: mix(BRAIN, STEM, 0.55), thalamus: BRAIN_L, hypothalamus: mix(BRAIN_L, NERVE_L, 0.35),
  midbrain: STEM, pons: mix(STEM, WHITE, 0.25), medulla: mix(STEM, '#5b6478', 0.3), corpus_callosum: WHITE, spinal_cord: WHITE,
};

interface PathsFile { size: [number, number, number]; motorPath: [number, number, number][]; centers: Record<string, [number, number, number]> }

type Flag = 'lobes' | 'lobeSeq' | 'orbit' | 'motorSweep' | 'motorLit' | 'dim' | 'pathway' | 'wave' | 'loop' | 'cut' | 'catechol' | 'ach' | 'dopamine' | 'serotonin';
const F = (o: Partial<Record<Flag, boolean>>): Record<Flag, boolean> =>
  ({ lobes: false, lobeSeq: false, orbit: false, motorSweep: false, motorLit: false, dim: false, pathway: false, wave: false, loop: false, cut: false, catechol: false, ach: false, dopamine: false, serotonin: false, ...o });

const STEPS: OrganStep[] = [
  { id: 'kresomozgowie', facts: ['mozg_gablota.role.hemispheres', 'mozg_gablota.role.cerebrum'], shot: 'gora', flags: F({ orbit: true }) },
  { id: 'platy', facts: ['mozg_gablota.role.frontal_lobe', 'mozg_gablota.role.parietal_lobe', 'mozg_gablota.role.temporal_lobe', 'mozg_gablota.role.occipital_lobe'],
    shot: 'bok', flags: F({ lobeSeq: true }) },
  { id: 'kora_ruchowa', facts: ['mozg_gablota.role.precentral_gyrus', 'mozg_gablota.role.postcentral_gyrus'], shot: 'bok', sprint: true,
    flags: F({ lobes: true, dim: true, motorSweep: true }) },
  { id: 'droga_w_dol', facts: ['mozg_gablota.role.brainstem', 'mozg_gablota.role.midbrain', 'mozg_gablota.role.pons', 'mozg_gablota.role.medulla'],
    shot: 'przekroj', sprint: true, flags: F({ lobes: true, cut: true, motorLit: true, pathway: true, wave: true }) },
  { id: 'mozdzek', facts: ['mozg_gablota.role.cerebellum'], shot: 'przekroj', sprint: true,
    flags: F({ lobes: true, cut: true, motorLit: true, pathway: true, wave: true, loop: true }) },
  { id: 'do_nogi', facts: ['mozg_gablota.role.spinal_cord'], shot: 'przekroj', sprint: true,
    flags: F({ lobes: true, cut: true, pathway: true, wave: true }) },
  // acetylocholina (NEURO 3): fakty o złączu nerwowo-mięśniowym tylko tam, gdzie w 3D widać wyłącznie acetylocholinę
  { id: 'acetylocholina', facts: ['mozg_gablota.role.acetylcholine', 'mozg_gablota.role.acetylcholinesterase'],
    shot: 'synapsa', flags: F({ lobes: true, ach: true }) },
  // dopamina i serotonina (drobiazgi 2c): osobne kroki bez cyklu, żeby zdanie w belce zawsze opisywało cząsteczkę
  // widoczną w 3D; bez tytułów (belka wystarczy); nie wiążemy ich ze sprintem bez badań u ludzi
  { id: 'dopamina', facts: ['mozg_gablota.role.dopamine'], shot: 'synapsa', flags: F({ lobes: true, dopamine: true }) },
  { id: 'serotonina', facts: ['mozg_gablota.role.serotonin'], shot: 'synapsa', flags: F({ lobes: true, serotonin: true }) },
  // neuroprzekaźniki (etap 2): synapsa i cząsteczki noradrenaliny i adrenaliny; liczby to stężenia WE KRWI (osocze)
  // z planszy nerwowej (etykieta metryki mówi „w osoczu”), z dopiskiem badania; tytuł kroku z danych lekcji (integrator)
  { id: 'neuroprzekazniki', facts: [], metrics: ['nerwowy.metric.noradrenalina_w_osoczu', 'nerwowy.metric.adrenalina_w_osoczu'],
    shot: 'synapsa', sprint: true, exit: true, flags: F({ lobes: true, catechol: true }) },
];

async function load(stage: OrganStage, base: string): Promise<OrganContent> {
  const [gltf, pj, synGltf] = await Promise.all([
    stage.loader.loadAsync(`${base}mozg_gablota.glb`),
    fetch(`${base}paths.json`).then((r) => { if (!r.ok) throw new Error(`brak ${base}paths.json`); return r.json() as Promise<PathsFile>; }),
    // synapsa z aktu 9 filmu (CC0, geometria własna); brak pliku = gablota bez synapsy
    stage.loader.loadAsync(`${import.meta.env.BASE_URL}models/synapse_hero.glb`).catch(() => null),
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
  let toggleCut = false, toggleLobes = true, togglePath = false, time = 0, stepT = 0, orbitDone = 0, lobesLit = 4, lastLit = -1;
  const idx = (k: BrainPart) => BRAIN_PARTS.indexOf(k) + 1;
  const uGlowIds = { value: [0, 0, 0, 0] }, uGlow = { value: 0 }, uSweepId = { value: 0 }, uSweepY = { value: 1 }, uDim = { value: 0 };
  const ext = {
    key: 'mozg',
    uniforms: { uGlowIds, uGlow, uSweepId, uSweepY, uDim },
    declarations: 'uniform float uGlowIds[4]; uniform float uGlow, uSweepId, uSweepY, uDim;',
    // rozjaśnienie: części z uGlowIds (barwa `light` układu), pas kory ruchowej od góry do uSweepY, reszta przygaszona przy uDim
    emissive: `bool lit = false;
      for (int k = 0; k < 4; k++) { if (uGlowIds[k] > .5 && abs(pid - uGlowIds[k]) < .5) { totalEmissiveRadiance += uLight * uGlow * .55; lit = true; } }
      if (uSweepId > .5 && abs(pid - uSweepId) < .5) {
        float band = smoothstep(uSweepY - .012, uSweepY + .004, vObj.y);
        totalEmissiveRadiance += vec3(.95, .72, .25) * band * .55; lit = lit || band > .5;
      }
      if (uDim > .5 && !lit) diffuseColor.rgb *= .55;`,
  };

  // ---- części: każda osobną grupą (barwę płatów przełącza się bez przebudowy)
  const groups = new Map<string, THREE.Mesh>();
  const colorOf = (key: string, colored: boolean) => (key in LOBE_COLOR ? (colored ? LOBE_COLOR[key as keyof typeof LOBE_COLOR]! : TISSUE) : OTHER_COLOR[key as BrainPart] ?? TISSUE);
  const shownColor = new Map<string, string>();
  for (const [key, meshes] of byPart) {
    const part = (BRAIN_PARTS as readonly string[]).includes(key) ? key : null; // cortex_other: bez wyboru
    const g = stage.addGroup(meshes.map((mesh) => ({ mesh, part, color: colorOf(key, true) })), { doubleSide: true, shader: ext });
    if (g) { groups.set(key, g); shownColor.set(key, colorOf(key, true)); }
  }
  const paint = (key: string, color: string) => { const g = groups.get(key); if (g && shownColor.get(key) !== color) { stage.recolor(g, color); shownColor.set(key, color); } };

  // ---- rury-schematy z falą impulsu (biały rdzeń, poświata `nerve.light`): droga ruchowa i pętla móżdżku
  const tube = (pts: THREE.Vector3[], r: number, part: string) => {
    const uWave = { value: -1 }, uOn = { value: 0 };
    const mat = new THREE.MeshLambertMaterial({ color: NERVE, emissive: new THREE.Color(NERVE).multiplyScalar(0.25), flatShading: true });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uWave, uOn, uCore: { value: new THREE.Color('#ffffff') }, uGlowC: { value: new THREE.Color(NERVE_L) } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAlong;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = uv.x;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlong; uniform float uWave, uOn; uniform vec3 uCore, uGlowC;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float dd = abs(vAlong - uWave);
          totalEmissiveRadiance += uGlowC * uOn * (1. - smoothstep(0., .06, dd)) * 1.1 + uCore * uOn * (1. - smoothstep(0., .018, dd)) * 1.2;`);
    };
    mat.customProgramCacheKey = () => 'mozg-rura';
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), Math.max(40, pts.length * 24), r, 8, false);
    const mesh = stage.addSchematic(geo, part, mat);
    mesh.renderOrder = 8;
    return { mesh, uWave, uOn };
  };
  const motor = tube(pj.motorPath.map((p) => new THREE.Vector3(...p)), 0.0019, 'motor_pathway');
  // pętla korekty (krok 5): z rdzenia (czucie z ciała) do móżdżku i z móżdżku z powrotem do drogi ruchowej na wysokości śródmózgowia
  const c = pj.centers;
  const v = (k: string) => new THREE.Vector3(...(c[k] ?? [0, 0, 0]));
  const loopPts = [v('spinal_cord').lerp(v('medulla'), 0.6), v('medulla').lerp(v('cerebellum'), 0.55), v('cerebellum'), v('cerebellum').lerp(v('midbrain'), 0.5), v('midbrain')]
    .map((p) => p.setX(Math.min(p.x, -0.003))); // prawa strona (lewa zdjęta w przekroju)
  const loop = tube(loopPts, 0.0014, 'motor_pathway');

  const applyCut = () => stage.setCut(toggleCut || flags.cut, new THREE.Vector3(-1, 0, 0), 0.0008); // zdjęta lewa półkula (+X)
  const applyColors = () => {
    const colored = (key: string) => {
      if (flags.lobeSeq) { const i = LOBES.indexOf(key as (typeof LOBES)[number]); return i >= 0 ? i < lobesLit : false; }
      return toggleLobes || flags.lobes;
    };
    for (const key of groups.keys()) if (key in LOBE_COLOR) paint(key, colorOf(key, colored(key)));
  };
  applyCut();

  const s = pj.size, R = Math.max(s[0], s[1], s[2]);
  // S2: kadr z marginesem z ramki części (mózg z początkiem rdzenia ≤ 80% kadru)
  const fr = stage.frameObjects([...groups.values()], 0.8);
  const d = fr.dist;
  const ty = fr.target[1];
  void R;
  const stem = c.pons ?? [0, 0, 0];
  // synapsa z przejściem neuroprzekaźnika przez szczelinę i cząsteczkami kolejno (ujęcie „Synapsa”, schemat obok mózgu)
  const synapse = synGltf ? buildSynapse(stage, synGltf.scene, NEUROTRANSMITTERS, { pre: mix(NERVE_L, TISSUE, 0.45), post: mix(BRAIN, TISSUE, 0.35), nt: '#f4f6ff', ntGlow: '#cfe6ff' }) : null;

  return {
    shots: {
      bok: { az: 90, el: 8, dist: d, target: [0, ty, 0] },
      gora: { az: 30, el: 32, dist: d, target: [0, ty, 0] },
      przod: { az: 0, el: 6, dist: d, target: [0, ty, 0] },
      tyl: { az: 160, el: 14, dist: d, target: [0, ty, 0] },
      przekroj: { az: 90, el: 4, dist: d * 0.85, target: [stem[0], stem[1] + 0.025, stem[2]] },
      ...(synapse ? { synapsa: synapse.shot } : {}),
    },
    applyFlags(f) {
      Object.assign(flags, f);
      stepT = 0; orbitDone = 0; lastLit = -1;
      lobesLit = flags.lobeSeq ? 0 : 4;
      motor.mesh.visible = flags.pathway || togglePath;
      motor.uOn.value = flags.wave || togglePath ? 1 : 0;
      loop.mesh.visible = flags.loop;
      loop.uOn.value = flags.loop ? 1 : 0;
      uSweepId.value = flags.motorSweep || flags.motorLit ? idx('precentral_gyrus') : 0;
      uSweepY.value = flags.motorLit ? -1 : 1; // motorLit: cały pas od razu
      uDim.value = flags.dim ? 1 : 0;
      uGlowIds.value = [0, 0, 0, 0];
      applyCut();
      applyColors();
      // NEUROTRANSMITTERS: 0 acetylocholina, 1 noradrenalina, 2 adrenalina, 3 dopamina, 4 serotonina; przy ograniczonym ruchu cykl stoi na pierwszej z listy,
      // więc krok pokazuje na stałe swoją cząsteczkę (pierwsza z listy kroku)
      synapse?.setMolecules(flags.ach ? [0] : flags.catechol ? [1, 2] : flags.dopamine ? [3] : flags.serotonin ? [4] : null);
    },
    setToggle(id, on) {
      if (id === 'cut') { toggleCut = on; applyCut(); }
      if (id === 'lobes') { toggleLobes = on; applyColors(); }
      if (id === 'pathway') { togglePath = on; motor.mesh.visible = flags.pathway || on; motor.uOn.value = flags.wave || on ? 1 : 0; }
    },
    setMoment() { /* tempo ruchów nie zależy od momentu (fala jest poglądowa); moment pokazuje rama i metryki */ },
    step(dt, run, camera) {
      if (run) { time += dt; stepT += dt; }
      synapse?.step(dt, run, camera);
      // 1: obrót na szynie ok. 60° (jedyny ruch kroku), po dojechaniu do ujęcia
      if (flags.orbit && run && !stage.rail.moving && orbitDone < 60) { const a = Math.min(60 - orbitDone, dt * 15); stage.orbit(a, 0); orbitDone += a; }
      // 2: płaty zapalają się kolejno co 1,3 s (porządek opisu, nie fizjologia); błysk przy zapaleniu
      if (flags.lobeSeq) {
        lobesLit = run ? Math.min(4, Math.floor(stepT / 1.3) + 1) : 4;
        if (lobesLit !== lastLit) { lastLit = lobesLit; applyColors(); uGlowIds.value = [idx(LOBES[lobesLit - 1]), 0, 0, 0]; }
        uGlow.value = run ? Math.max(0, 1 - (stepT % 1.3) / 0.9) : 0;
      }
      // 3: pas kory ruchowej od góry do dołu w 1,6 s (bryła ma ok. ±0,12 m w osi Y od środka ramki)
      if (flags.motorSweep) uSweepY.value = run ? 0.13 - Math.min(1, stepT / 1.6) * 0.18 : -1;
      // 4–6: impuls w drodze ruchowej co 1,6 s (przejście 1,1 s, „ruch poglądowy · zwolnione”); 5: pętla korekty w przerwach
      const ph = (time % 1.6) / 1.1;
      motor.uWave.value = run ? (ph <= 1 ? ph : -1) : 0.55;
      const lp = ((time + 0.8) % 1.6) / 1.1;
      loop.uWave.value = run ? (lp <= 1 ? lp : -1) : 0.5;
    },
    dispose() { synapse?.dispose(); },
  };
}

export const organ: OrganConfig = {
  id: 'mozg_gablota',
  namePl: 'Mózg',
  system: 'mozg',
  systemNamePl: 'Mózg',
  exitLabelPl: 'Do widoku nerwowego ›',
  parts: BRAIN_PARTS,
  partNamePl: BRAIN_NAME_PL,
  schematicParts: BRAIN_SCHEMATIC,
  sceneKeyOfPanelPart: brainSceneKey,
  shotButtons: [
    { id: 'bok', labelPl: 'Bok' }, { id: 'gora', labelPl: 'Z góry' }, { id: 'tyl', labelPl: 'Tył' }, { id: 'przekroj', labelPl: 'Przekrój' },
    { id: 'synapsa', labelPl: 'Synapsa' },
  ],
  toggles: [
    { id: 'lobes', labelOn: 'Płaty: w kolorach', labelOff: 'Płaty: jednolite', initial: true },
    { id: 'cut', labelOn: 'Przekrój: włączony', labelOff: 'Przekrój: wyłączony', initial: false },
    { id: 'pathway', labelOn: 'Droga ruchowa: widoczna', labelOff: 'Droga ruchowa: ukryta', initial: false },
  ],
  legend: [ // „Jak czytać” wg scenariusza Reżysera (opisy znaków interfejsu)
    { swatch: 'glow', textPl: 'jasny punkt z bursztynową poświatą: rozkaz w drodze' },
    { swatch: 'dot', colors: [NERVE], textPl: 'rozjaśniony obszar kory: tu powstaje rozkaz ruchu' },
    { swatch: 'schema', textPl: 'bryła w jednym kolorze: droga jako schemat, bez skali' },
    { swatch: 'dot', colors: ['#f4f6ff'], textPl: 'jasna kropka w szczelinie synapsy: cząsteczka neuroprzekaźnika (powiększona)' },
    { swatch: 'dot', colors: ['#909090', '#FFFFFF', '#3050F8', '#FF0D0D'], textPl: 'kulki i pręciki: cząsteczka (C szary, H biały, N niebieski, O czerwony)' },
  ],
  chips: (f) => ['schemat · bez skali', ...(!f || f.wave ? ['ruch poglądowy · zwolnione'] : [])],
  steps: STEPS,
  // fakt o acetylocholinie wisi na części „cząsteczka”: w Zwiedzaj i quizie przy synapsie tylko acetylocholina
  exploreFlags: F({ lobes: true, ach: true }),
  quizFlags: F({ lobes: true, ach: true }),
  creditsPl: 'Model mózgu: Z-Anatomy (CC BY-SA 4.0), na bazie BodyParts3D © DBCLS (CC BY-SA 2.1 JP). Kora mózgu: Brain for Blender, A. M. Winkler, brainder.org, CC BY-SA 3.0; w utworze zależnym CC BY-SA 4.0. Droga ruchowa: schemat własny. Synapsa: model z filmu (CC0 1.0, na danych PDB), pęcherzyki i cząsteczka: schemat własny.',
  load,
};
