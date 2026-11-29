/**
 * Gablota SERCA (M5 → konfiguracja M8a): prawdziwe serce HuBMAP (CC BY 4.0) na wspólnej scenie core/OrganStage.
 * Przekrój czołowy z zalaniem, krwinki 3D czekające przy zamkniętych zastawkach, skurcz i zastawki (kształty z geometrii,
 * „ruch poglądowy”), impuls jako fala w ścianach od węzła SA (węzły i pęczek = schemat-bryła).
 * Zasoby: public/atlas3d/_organs/serce/serce.glb (blender/biomotion/export_heart.py, poza Gitem) + paths.json.
 */
import * as THREE from 'three';
import {
  BioClock, createBioFrame, FlowParticles, FlowPath, createErythrocyteGeometry, heartCycle, createHeartWeights, PRESET_FILM_ACT3,
} from '../../biomotion';
import { attrToFloat, type OrganStage } from '../core/OrganStage';
import type { OrganConfig, OrganContent, OrganStep } from '../core/types';
import { HEART_PARTS, PART_NAME_PL, SCHEMATIC_PARTS, LEFT_PARTS, partOfNode, sceneKeyOfPanelPart, type HeartPart } from './serce.parts';

const TOK = { artery: '#D93240', arteryLight: '#F07A84', vein: '#3E6FD8' };
const MYO = '#992E38'; // ściana: artery + #4a2a2e 55/45 (karta Reżysera, klatka M1)
const CUT = '#B44E56'; // przekrój: artery + #8e6a6c
const VALVE = '#BAB4AA'; // context.bone −35% liniowo (Reżyser); kontrast 2,45:1 do przekroju
const SCHEMA = '#F07A84'; // materiał schematu: jednolity `light` układu krwionośnego
const CUT_C = -0.004; // przekrój czołowy (płaszczyzna z = −4 mm, widok od przodu)

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface PathJson { p: [number, number, number]; r: number; seg: 'in' | 'out' | 'valve_av' | 'valve_sl' }
interface PathsFile { valves: Record<string, { c: [number, number, number]; R: number }>; axis: { base: [number, number, number]; apex: [number, number, number] }; paths: Record<string, PathJson[]> }

const MORPH_SLOT: Record<string, number> = { Atrial_Systole: 0, Ventricular_Systole: 1, Valve_Open: 0 };
const F = (flow: boolean, flowFrozen: boolean, valves: boolean, contraction: boolean, impulse: boolean) => ({ flow, flowFrozen, valves, contraction, impulse });

/** Scenariusz Reżysera (M5_SCENARIUSZ_SERCA.md): 1 nowy ruch na krok, najwyżej 3 naraz, kamera tylko między krokami. */
const STEPS: OrganStep[] = [
  { id: 'dwie_drogi', facts: ['serce.funkcja.prawa_pluca_lewa_cialo'], shot: 'przekroj', flags: F(true, false, false, false, false) },
  { id: 'zastawki', facts: ['serce.funkcja.zastawki_kierunek'], shot: 'przekroj', flags: F(true, false, true, false, false) },
  { id: 'kolejnosc_skurczu', facts: ['serce.funkcja.kolejnosc_cyklu'], shot: 'przekroj', flags: F(true, false, true, true, false) },
  { id: 'automatyzm', facts: ['serce.funkcja.automatyzm', 'serce.funkcja.wezel_sa_rozrusznik'], shot: 'przedsionek', flags: F(true, true, true, true, true) },
  { id: 'sprint', facts: ['serce.funkcja.automatyzm_regulacja'], metrics: ['krwionosny.metric.tetno_hr', 'krwionosny.metric.objetosc_wyrzutowa', 'krwionosny.metric.rzut_serca'],
    shot: 'przekroj', sprint: true, flags: F(true, false, true, true, false) },
  { id: 'dokad_plynie', facts: [], metrics: ['krwionosny.metric.udzial_miesni_w_przeplywie_krwi'], shot: 'przekroj', sprint: true, exit: true,
    flags: F(true, false, true, true, false) },
];

/**
 * S5 pokazu: tony serca „lub-dub” z WebAudio (bez plików), w rytmie BioClock (tętno z faktu). Start dopiero po kliknięciu
 * przełącznika (gest użytkownika: zasada autoodtwarzania przeglądarek). Ton = krótki niski sinus + przefiltrowany szum.
 */
class HeartSound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  on = false;
  enable(on: boolean) {
    this.on = on;
    if (on && !this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      this.out.gain.value = 0.5;
      this.out.connect(this.ctx.destination);
    }
    if (this.ctx) void (on ? this.ctx.resume() : this.ctx.suspend());
  }
  private thump(at: number, freq: number, gain: number) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq * 1.6, at);
    o.frequency.exponentialRampToValueAtTime(freq, at + 0.05);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
    o.connect(g).connect(this.out!);
    o.start(at); o.stop(at + 0.2);
  }
  /** jedno uderzenie: ton I (zamknięcie zastawek przedsionkowo-komorowych), ton II po skurczu komór */
  beat(hr: number) {
    if (!this.on || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + 0.02;
    this.thump(t, 52, 0.9);
    this.thump(t + Math.min(0.34, 0.3 * (60 / hr) + 0.05), 70, 0.55);
  }
  dispose() { void this.ctx?.close(); this.ctx = null; }
}

const firstNumber = (s: string | undefined) => { const m = s?.replace(',', '.').match(/(\d+(\.\d+)?)/); return m ? parseFloat(m[1]) : null; };

async function load(stage: OrganStage, base: string): Promise<OrganContent> {
  const [gltf, pj] = await Promise.all([
    stage.loader.loadAsync(`${base}serce.glb`),
    fetch(`${base}paths.json`).then((r) => { if (!r.ok) throw new Error(`brak ${base}paths.json`); return r.json() as Promise<PathsFile>; }),
  ]);
  gltf.scene.updateMatrixWorld(true);
  const nodes: THREE.Mesh[] = [];
  gltf.scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) nodes.push(o as THREE.Mesh); });
  const nameOf = (m: THREE.Mesh) => (m.name || m.parent?.name || '').replace(/^VH_M_/, '');
  const leftPap = (n: string) => n.includes('anterolateral') || n.includes('posteromedial');
  const isLeft = (n: string, p: HeartPart | null) => (p !== null && LEFT_PARTS.has(p) && !p.endsWith('_valve')) || (p === 'papillary_muscles' && leftPap(n));
  const isRight = (n: string, p: HeartPart | null) => p === 'right_atrium' || p === 'right_ventricle' || (p === 'papillary_muscles' && !leftPap(n));
  const valve = (p: HeartPart | null) => p === 'mitral_valve' || p === 'tricuspid_valve' || p === 'aortic_valve' || p === 'pulmonary_valve';
  const vesselColor = (p: HeartPart | null) => (p === 'pulmonary_trunk' || p === 'venae_cavae' || p === 'cardiac_veins' ? TOK.vein : TOK.artery);

  // ---- stan
  const flags = { flow: true, flowFrozen: false, valves: true, contraction: true, impulse: false };
  let wallsTissue = true, heartRate = 60, density = 1, gateAV = 1, gateSL = 1, time = 0;
  const clock = new BioClock(), frame = createBioFrame(), weights = createHeartWeights();
  const sound = new HeartSound();
  let prevBeat = 0;
  const uImpulse = { value: 0 }, uImpT = { value: 0 }, uSA = { value: new THREE.Vector3() }, uAV = { value: new THREE.Vector3() };
  const impulse = {
    key: 'serce-impuls',
    uniforms: { uImpulse, uImpT, uSA, uAV },
    declarations: 'uniform float uImpulse, uImpT; uniform vec3 uSA, uAV;',
    // fala pobudzenia: przedsionki od węzła SA, komory od węzła AV po opóźnieniu (ID: 1-2 przedsionki, 3-5 komory i przegroda, 10 mięśnie brodawkowate)
    emissive: `if (uImpulse > .5) {
      bool atrium = pid > .5 && pid < 2.5;
      bool vent = (pid > 2.5 && pid < 5.5) || abs(pid - 10.) < .5;
      float r = -1.;
      if (atrium) r = uImpT * .16;
      if (vent && uImpT > .42) r = (uImpT - .42) * .30;
      float d = atrium ? distance(vObj, uSA) : distance(vObj, uAV);
      float w = .012;
      float ring = r > 0. ? 1. - smoothstep(0., w, abs(d - r)) : 0.;
      float core = r > 0. ? 1. - smoothstep(0., w * .35, abs(d - r)) : 0.;
      totalEmissiveRadiance += uLight * ring * .9 + vec3(1.) * core * .9;   // biały rdzeń = sygnał (karta)
    }`,
  };

  // ---- grupy
  const part = (m: THREE.Mesh) => partOfNode(nameOf(m));
  const of = (fn: (n: string, p: HeartPart | null) => boolean, color: (p: HeartPart | null) => string) =>
    nodes.filter((m) => fn(nameOf(m), part(m))).map((m) => ({ mesh: m, part: part(m), color: color(part(m)) }));
  const wall = (side: 'L' | 'R') => (wallsTissue ? MYO : side === 'L' ? TOK.artery : TOK.vein);
  const morphSlot = (name: string, k: number) => MORPH_SLOT[name] ?? k;
  const anatomy: THREE.Mesh[] = [];
  const L = stage.addGroup(of(isLeft, () => wall('L')), { nMorph: 2, morphSlot, shader: impulse });
  const R = stage.addGroup(of(isRight, () => wall('R')), { nMorph: 2, morphSlot, shader: impulse });
  const AV = stage.addGroup(of((_, p) => p === 'mitral_valve' || p === 'tricuspid_valve', () => VALVE), { nMorph: 1, morphSlot, doubleSide: true, shader: impulse });
  const SL = stage.addGroup(of((_, p) => p === 'aortic_valve' || p === 'pulmonary_valve', () => VALVE), { nMorph: 1, morphSlot, doubleSide: true, shader: impulse });
  const V = stage.addGroup(of((n, p) => !isLeft(n, p) && !isRight(n, p) && !valve(p), vesselColor), { doubleSide: true, shader: impulse });
  for (const g of [L, R, AV, SL, V]) if (g) anatomy.push(g);
  if (L) stage.capGroup(L, 1, CUT);
  if (R) stage.capGroup(R, 2, CUT);
  stage.setCut(true, new THREE.Vector3(0, 0, -1), CUT_C);

  // ---- schemat: węzły SA i AV oraz pęczek (położenie z opisu podręcznikowego)
  const ra = nodes.find((m) => nameOf(m) === 'right_cardiac_atrium'), septum = nodes.find((m) => nameOf(m) === 'interventricular_septum');
  const saPoint = new THREE.Vector3(), avPoint = new THREE.Vector3();
  const svc = pj.paths.right_svc_L ?? Object.values(pj.paths)[0];
  const junction = new THREE.Vector3(...svc[Math.max(0, svc.findIndex((q) => q.seg === 'valve_av') - 2)].p);
  const tri = new THREE.Vector3(...pj.valves.tricuspid_valve.c), mit = new THREE.Vector3(...pj.valves.mitral_valve.c);
  const avTarget = tri.clone().lerp(mit, 0.3).add(new THREE.Vector3(0, 0.008, 0));
  const nearest = (target: THREE.Vector3, out: THREE.Vector3) => {
    if (!ra) return out.copy(target);
    const P = attrToFloat(ra.geometry.attributes.position), v = new THREE.Vector3();
    let best = Infinity;
    for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(ra.matrixWorld); const d = v.distanceToSquared(target); if (d < best) { best = d; out.copy(v); } }
    return out;
  };
  nearest(junction, saPoint); nearest(avTarget, avPoint);
  uSA.value.copy(saPoint); uAV.value.copy(avPoint);
  const schemaMat = new THREE.MeshLambertMaterial({ color: SCHEMA, flatShading: true });
  stage.addSchematic(new THREE.SphereGeometry(0.0045, 12, 8), 'sinoatrial_node', schemaMat, stage.scene, saPoint);
  stage.addSchematic(new THREE.SphereGeometry(0.004, 12, 8), 'atrioventricular_node', schemaMat, stage.scene, avPoint);
  // pęczek przedsionkowo-komorowy: rura W PRZEGRODZIE ku koniuszkowi (schemat): środki przekrojów przegrody wzdłuż osi
  const baseP = new THREE.Vector3(...pj.axis.base), apex = new THREE.Vector3(...pj.axis.apex), ax = apex.clone().sub(baseP);
  const axLen = ax.length(); ax.normalize();
  const pts: THREE.Vector3[] = [avPoint.clone()];
  if (septum) {
    const P = attrToFloat(septum.geometry.attributes.position), v = new THREE.Vector3();
    const bins = Array.from({ length: 6 }, () => ({ s: new THREE.Vector3(), n: 0 }));
    for (let i = 0; i < P.length; i += 3) {
      v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(septum.matrixWorld);
      const t = v.clone().sub(baseP).dot(ax) / axLen;
      if (t < 0.2 || t > 0.8) continue;
      const b = bins[Math.min(5, Math.floor(((t - 0.2) / 0.6) * 6))]; b.s.add(v); b.n++;
    }
    for (const b of bins) if (b.n > 20) pts.push(b.s.divideScalar(b.n));
  }
  if (pts.length < 3) pts.push(avPoint.clone().lerp(apex, 0.4), avPoint.clone().lerp(apex, 0.7));
  const bundle = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.0016, 6), schemaMat);
  bundle.renderOrder = 7; stage.scene.add(bundle);

  // ---- krwinki: tory z promieniem z geometrii (v ~ 1/(π r²)), bramki zastawek, gęstość równa w obu połowach
  const flows: { p: FlowParticles; base: number }[] = [];
  const entries = Object.entries(pj.paths);
  const sideCount = (left: boolean) => entries.filter(([n]) => n.startsWith('left') === left).length;
  for (const [name, raw] of entries) {
    const pp = raw.filter((q, i) => i === 0 || Math.hypot(q.p[0] - raw[i - 1].p[0], q.p[1] - raw[i - 1].p[1], q.p[2] - raw[i - 1].p[2]) > 0.002);
    let curve = new THREE.CatmullRomCurve3(pp.map((q) => new THREE.Vector3(...q.p)), false, 'centripetal');
    if (!Number.isFinite(curve.getLength())) curve = new THREE.CatmullRomCurve3(curve.points, false, 'catmullrom', 0.5);
    const fr = [0]; let acc = 0;
    for (let i = 1; i < pp.length; i++) { acc += new THREE.Vector3(...pp[i].p).distanceTo(new THREE.Vector3(...pp[i - 1].p)); fr.push(acc); }
    const fracs = fr.map((x) => x / acc);
    const rAt = (u: number) => { let i = 1; while (i < fracs.length - 1 && fracs[i] < u) i++; const t = (u - fracs[i - 1]) / Math.max(1e-6, fracs[i] - fracs[i - 1]); return pp[i - 1].r + (pp[i].r - pp[i - 1].r) * Math.min(1, Math.max(0, t)); };
    const uAVv = fracs[pp.findIndex((q) => q.seg === 'valve_av')] ?? 0.4, uSLv = fracs[pp.findIndex((q) => q.seg === 'valve_sl')] ?? 0.6;
    const left = name.startsWith('left');
    const count = Math.round((stage.high ? 1500 : 750) / sideCount(left)); // Low 750 na stronę, „Pokaz” 2×; mnożnik gęstości (sprint) zmienia widoczną liczbę
    const p = new FlowParticles({
      path: new FlowPath(curve, { area: (u) => Math.PI * Math.max(0.004, rAt(u)) ** 2 }), count,
      geometry: stage.high ? createErythrocyteGeometry(0.0013, 26, 28) : createErythrocyteGeometry(0.0013, 10, 14),
      material: new THREE.MeshStandardMaterial({ color: left ? TOK.artery : TOK.vein, roughness: 0.5, clippingPlanes: stage.clippingPlanes }),
      radiusSpread: 0.006,
      speedScale: () => 0.16 * (heartRate / 60), // tempo przepływu rośnie z tętnem (poglądowo)
      pulse: () => 1,
      gate: (u) => (u < uAVv - 0.01 ? 0.25 + 0.75 * gateAV : u < uSLv - 0.01 ? (gateSL > 0.1 ? 1.6 : gateAV > 0.5 ? 0.6 : 0.04) : 0.35 + 1.1 * gateSL),
      frozen: () => flags.flowFrozen || stage.paused || stage.reducedMotion,
      nearFade: [0.05, 0.08],
    });
    p.mesh.renderOrder = 7;
    stage.scene.add(p.mesh);
    flows.push({ p, base: count });
  }

  // S2: pierwsze ujęcie z marginesem (serce z naczyniami ≤ 80% kadru, środek ramki w środku kadru)
  const fr = stage.frameObjects(anatomy, 0.8);
  const c = fr.target;
  const mid = saPoint.clone().lerp(avPoint, 0.5);
  const set = (m: THREE.Mesh | undefined, i: number, val: number) => { if (m?.morphTargetInfluences) m.morphTargetInfluences[i] = val; };

  return {
    shots: {
      przekroj: { az: 0, el: 4, dist: fr.dist, target: c },
      tyl: { az: 180, el: 4, dist: fr.dist, target: c },
      podstawa: { az: 0, el: 35, dist: fr.dist * 0.97, target: c },
      przedsionek: { az: -18, el: 8, dist: 0.32, target: [mid.x, mid.y, mid.z] },
    },
    dispose() { sound.dispose(); },
    applyFlags(f) {
      Object.assign(flags, f);
      for (const fl of flows) fl.p.mesh.visible = flags.flow;
      uImpulse.value = flags.impulse ? 1 : 0;
    },
    setToggle(id, on) {
      if (id === 'cut') stage.setCut(on);
      if (id === 'sound') sound.enable(on);
      if (id === 'walls' && on !== wallsTissue) {
        wallsTissue = on;
        if (L) stage.recolor(L, wall('L'));
        if (R) stage.recolor(R, wall('R'));
      }
    },
    setMoment(state, metric) {
      // tempo cyklu z faktu (tętno), gęstość krwinek ∝ objętość wyrzutowa (gdy fakt jest)
      const hr = metric('krwionosny.metric.tetno_hr'), sv = metric('krwionosny.metric.objetosc_wyrzutowa');
      const rest = firstNumber(hr?.rest) ?? 60, spr = firstNumber(hr?.sprint) ?? 150;
      const r = firstNumber(sv?.rest), s = firstNumber(sv?.sprint);
      heartRate = state === 'sprint' ? spr : rest;
      density = state === 'sprint' ? (r && s ? s / r : 1.4) : 1;
    },
    step(dt, run, camera) {
      if (run) time += dt;
      const { dt: simDt, seeked } = clock.update(time, heartRate, 12);
      frame.timeSec = time; frame.dtSec = run ? simDt : 0; frame.seeked = seeked; frame.playing = run; frame.beatPhase = clock.beatPhase; frame.heartRate = heartRate;
      const w = heartCycle(clock.beatPhase, 1, PRESET_FILM_ACT3, weights);
      const cont = flags.contraction ? 1 : 0;
      set(L, 0, w.atrial * cont); set(R, 0, w.atrial * cont);
      set(L, 1, w.ventricular * cont); set(R, 1, w.ventricular * cont);
      // zastawki B: otwarte w rozkurczu (p-k) i w wyrzucie (półksiężycowate); bez kroku „zastawki” stoją otwarte (p-k) / zamknięte (półksiężycowate)
      const avOpen = 1 - sm(0.1, 0.14, clock.beatPhase) + sm(0.5, 0.55, clock.beatPhase);
      const slOpen = sm(0.15, 0.19, clock.beatPhase) * (1 - sm(0.42, 0.46, clock.beatPhase));
      gateAV = flags.valves ? Math.min(1, Math.max(0, avOpen)) : 1;
      gateSL = flags.valves ? slOpen : 1;
      set(AV, 0, flags.valves ? gateAV : 1);
      set(SL, 0, flags.valves ? gateSL : 0);
      uImpT.value = clock.beatPhase;
      if (run && clock.beatPhase < prevBeat) sound.beat(heartRate); // nowy cykl
      prevBeat = clock.beatPhase;
      for (const fl of flows) {
        fl.p.mesh.count = Math.min(fl.base, Math.round(fl.base * Math.min(1, density / 1.4)));
        fl.p.advance(frame);
        fl.p.write(camera);
      }
    },
  };
}

export const organ: OrganConfig = {
  id: 'serce',
  namePl: 'Serce',
  system: 'krwionosny',
  systemNamePl: 'Krwionośny',
  exitLabelPl: 'Wróć do widoku krwionośnego ›',
  parts: HEART_PARTS,
  partNamePl: PART_NAME_PL,
  schematicParts: SCHEMATIC_PARTS,
  sceneKeyOfPanelPart,
  shotButtons: [
    { id: 'przekroj', labelPl: 'Przekrój' }, { id: 'tyl', labelPl: 'Tył' }, { id: 'podstawa', labelPl: 'Podstawa' }, { id: 'przedsionek', labelPl: 'Przedsionek' },
  ],
  toggles: [
    { id: 'cut', labelOn: 'Przekrój: włączony', labelOff: 'Przekrój: wyłączony', initial: true },
    { id: 'walls', labelOn: 'Ściany serca: mięsień', labelOff: 'Ściany serca: barwa krwi', initial: true },
    { id: 'sound', labelOn: 'Dźwięk serca: włączony', labelOff: 'Dźwięk serca: wyłączony', initial: false },
  ],
  legend: [
    { swatch: 'dot', colors: [TOK.artery, TOK.vein], uiKey: 'legendBloodPl' },
    { swatch: 'glow', textPl: 'jasny punkt: impuls, który uruchamia skurcz' },
    { swatch: 'schema', textPl: 'bryła w jednym kolorze: schemat, bez skali' },
  ],
  chips: (f) => ['krwinki powiększone', 'schemat · bez skali', ...(!f || f.contraction ? ['ruch poglądowy'] : [])],
  steps: STEPS,
  exploreFlags: F(true, false, true, true, false),
  quizFlags: F(true, true, true, true, false),
  filmLink: { actId: 3, labelPl: 'Zobacz w filmie: akt III ›' },
  creditsPl: 'Model serca: HuBMAP / NIH Visible Human (CC BY 4.0); węzły i pęczek: schemat własny.',
  load,
};
