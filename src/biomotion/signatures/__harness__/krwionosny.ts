/**
 * Stanowisko testowe wyróżnika ROZDZIAŁ 3D (tylko podgląd i pomiar; nie jest częścią aplikacji ani buildu).
 * Odbiorca wtyczek (atlas 3D, gablota, film) jeszcze jej nie ładuje, więc tu jest minimalny odbiorca zgodny z kontraktem:
 * ciało z danych widoku 3D atlasu (public/atlas3d/krwionosny, funkcje src/atlas3d/engine.ts bez zmian), tory z
 * public/atlas/krwionosny/flows3d.json, wtyczka przez loadSignature3D('krwionosny').
 *
 * Adres (serwer Vite): /src/biomotion/signatures/__harness__/krwionosny.html?q=low&s=0&close=0&change=0&reduced=0
 * Konsola: __krw.set({ s, close, change, paused }), __krw.go(s) (przejście 0,9 s), __krwBench(n) (pomiar jak __atlas3dBench).
 */
import * as THREE from 'three';
import { applyViews, attachLights, loadAtlasData, loadFiles, setUniform, shotFor, za, type LoadedFile } from '../../../atlas3d/engine';
import { loadSignature3D, signaturePathFromPoints, type Signature3DHandle } from '../index';
import { tierParams } from '../../quality/tiers';
import { KRWIONOSNY } from '../../../atlas/plates/krwionosny';
import { ROZDZIAL_WALLS } from '../krwionosny';
import type { QualityTier } from '../../../types/biogenesis';

const q = new URLSearchParams(location.search);
const quality: QualityTier = q.get('q') === 'high' ? 'High' : 'Low';
const low = quality === 'Low';
const reduced = q.get('reduced') === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const st = { s: +(q.get('s') ?? 0), target: +(q.get('s') ?? 0), close: q.get('close') === '1', change: q.get('change') === '1', paused: false };
const BASE = import.meta.env.BASE_URL;
const FOV = 16;
const hud = document.getElementById('hud')!;

const renderer = new THREE.WebGLRenderer({ antialias: !low, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
renderer.setClearColor('#070b14');
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.01, 120);
attachLights(camera, scene);
const sigGroup = new THREE.Group();
scene.add(sigGroup);

const data = await loadAtlasData(BASE, 'krwionosny');
const files: LoadedFile[] = await loadFiles(BASE, data);
for (const f of files) scene.add(f.root);
applyViews(files, new Set(['front']));
const flows = (await (await fetch(`${BASE}atlas/krwionosny/flows3d.json`)).json()) as { flows: { id: string; kind: string; points: number[][] }[] };
const sig = KRWIONOSNY.signature!;
const paths = flows.flows.filter((f) => sig.flows.includes(f.id)).map((f) => signaturePathFromPoints(f.id, f.kind, f.points.map(za)));

// ujęcie całego ciała (jak widok 3D: kamera planszy, margines 1,04) albo zbliżenie uda (prawa t. i ż. udowa)
const bodyShot = shotFor(data.manifest.views.front.camera, data.manifest.views.front.resolution as [number, number], FOV, camera.aspect, 1.04);
const thigh = paths.find((p) => p.id === 'artery_leg')!.points.reduce((b, p) => (Math.abs(p.y - 0.68) < Math.abs(b.y - 0.68) ? p : b));
function placeCamera() {
  const s = st.close ? { az: 62, el: 4, target: thigh.clone().add(new THREE.Vector3(0.004, 0, 0)), dist: 0.3 } : bodyShot;
  const a = (s.az * Math.PI) / 180, e = (s.el * Math.PI) / 180;
  camera.position.set(s.target.x + Math.sin(a) * Math.cos(e) * s.dist, s.target.y + Math.sin(e) * s.dist, s.target.z + Math.cos(a) * Math.cos(e) * s.dist);
  camera.lookAt(s.target);
  camera.updateMatrixWorld();
  // zbliżenie: ściany naczyń toru dithernowane przez odbiorcę (alfa struktury < 1), żeby było widać krwinki
  const walls = new Set([...ROZDZIAL_WALLS.artery_leg, ...ROZDZIAL_WALLS.vein_leg]);
  for (const f of files) {
    for (const [meshId, id] of f.byMesh) {
      if (!walls.has(meshId)) continue;
      const b = f.bind.get(id);
      const rest = b?.look?.rest ?? b?.look?.sprint, sprint = b?.look?.sprint ?? b?.look?.rest;
      if (rest && sprint) f.state.setLook(id, { ...rest, alpha: st.close ? (low ? 0.4 : 0.4) : rest.alpha }, { ...sprint, alpha: st.close ? 0.4 : sprint.alpha });
    }
    f.state.commit();
  }
}
placeCamera();

const create = await loadSignature3D('krwionosny');
const handle: Signature3DHandle = create!({
  signature: sig,
  scene: sigGroup,
  camera,
  paths,
  meshes: () => null,
  quality,
  tier: tierParams(quality),
  look: 'atlas',
  color: (hex) => hex,
  colors: { system: '#D93240', light: '#F07A84' },
  reducedMotion: reduced,
});

const chips = document.getElementById('chips')!;
function hudText() {
  hud.textContent = `ROZDZIAŁ 3D · ${quality} · ${st.target >= 0.5 ? 'Koniec 45 s pracy' : 'Spoczynek'}${st.change ? ' · Co się zmieniło' : ''}${st.close ? ' · zbliżenie uda' : ''}${reduced ? ' · stopklatka' : ''}`;
  chips.innerHTML = sig.chips.filter((c) => c !== 'powiększone' || st.close).map((c) => `<span>${c}</span>`).join('');
}
hudText();

let time = 0, last = performance.now(), seeked = true;
function frame(dt: number) {
  const step = 1 / 0.9;
  if (st.s !== st.target) st.s = st.target > st.s ? Math.min(st.target, st.s + dt * step) : Math.max(st.target, st.s - dt * step);
  const e = st.s < 0.5 ? 4 * st.s ** 3 : 1 - (-2 * st.s + 2) ** 3 / 2; // ease-in-out jak rama (0,9 s)
  const paused = st.paused || reduced;
  if (!paused) time += dt;
  setUniform(files, 'uState', e);
  handle.update({ timeSec: time, dtSec: paused ? 0 : dt, seeked, state01: e, changeView: st.change, paused, beatPhase: (time * 1.2) % 1 });
  seeked = false;
  renderer.render(scene, camera);
}
function loop(now: number) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  frame(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

addEventListener('keydown', (ev) => {
  if (ev.key === 's') { st.target = st.target > 0.5 ? 0 : 1; hudText(); }
  if (ev.key === ' ') { st.paused = !st.paused; ev.preventDefault(); }
});

const gl = renderer.getContext();
const px = new Uint8Array(4);
/**
 * Pomiar (jak __atlas3dBench: render + readPixels, czyli koniec pracy GPU), odporny na szum współdzielonej karty:
 * naprzemienne serie po `n` klatek, mediana. (1) cała klatka z wyróżnikiem i bez; (2) sam wyróżnik: scena z samą
 * grupą wyróżnika wobec pustej sceny (górna granica kosztu, bo bez zasłaniania przez ciało).
 */
const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
async function bench(n = 30, rounds = 9) {
  const timeIt = (fn: () => void) => {
    fn();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const t0 = performance.now();
    for (let i = 0; i < n; i++) { fn(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    return (performance.now() - t0) / n;
  };
  const sigScene = new THREE.Scene(), empty = new THREE.Scene();
  const W: number[] = [], WO: number[] = [], S: number[] = [], E: number[] = [];
  for (let r = 0; r < rounds; r++) {
    sigGroup.visible = false; WO.push(timeIt(() => frame(1 / 60)));
    sigGroup.visible = true; W.push(timeIt(() => frame(1 / 60)));
    sigScene.add(sigGroup); S.push(timeIt(() => renderer.render(sigScene, camera)));
    scene.add(sigGroup); E.push(timeIt(() => renderer.render(empty, camera)));
    await new Promise((res) => setTimeout(res, 30));
  }
  const info = gl.getExtension('WEBGL_debug_renderer_info') as { UNMASKED_RENDERER_WEBGL: number } | null;
  renderer.render(scene, camera);
  return {
    gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'nieznany',
    size: [innerWidth, innerHeight], quality, close: st.close, state01: st.s,
    msFrameWithout: +median(WO).toFixed(2), msFrameWith: +median(W).toFixed(2), fpsWith: +(1000 / median(W)).toFixed(1),
    msSignatureOnly: +(median(S) - median(E)).toFixed(3), msEmpty: +median(E).toFixed(2),
    spreadWith: [+Math.min(...W).toFixed(1), +Math.max(...W).toFixed(1)],
    tris: renderer.info.render.triangles, calls: renderer.info.render.calls,
  };
}
Object.assign(window, {
  __krwBench: bench,
  __krw: {
    set(o: Partial<typeof st>) { Object.assign(st, o); if (o.s !== undefined) st.target = o.s; placeCamera(); hudText(); },
    go(s: number) { st.target = s; hudText(); },
    ready: true,
  },
});
