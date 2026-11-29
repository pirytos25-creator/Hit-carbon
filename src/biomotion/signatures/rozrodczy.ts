/**
 * Wtyczka 3D wyróżnika układu rozrodczego: DŁUGI CZAS (M7_SPECYFIKACJE_WYROZNIKOW.md W12, KONTRAKT_WYROZNIKA.md §4).
 *
 * Karta bez stanów: BEZ ruchu w pętli. Jedno rozjaśnienie jąder („chwilowa zmiana po treningu”: chwilowy wzrost
 * wolnego testosteronu, fakt rozrodczy.metric.wolny_testosteron_we_krwi_mezczyzni), potem stop. Bez skali: jasność nie
 * koduje wielkości (fakt nie podaje liczby). Oś czasu (zaraz po / 12 h / tygodnie) jest w 2D i w panelu, nie w scenie.
 *
 * Kiedy rozjaśnienie się odtwarza:
 *  - raz, 1,2 s po starcie wtyczki (widok 3D nie ma przycisku ▶ z wersji 2D; specyfikacja: „na żądanie”, więc tylko
 *    jeden raz przy wejściu, bez powtórek);
 *  - na żądanie: zdarzenie okna `atlas:signature-play` z `detail.plate === 'rozrodczy'` (wysyła je przycisk ▶ w 2D;
 *    rama może podpiąć własny przycisk w widoku 3D).
 * prefers-reduced-motion i pauza: bez rozjaśnienia (specyfikacja `reducedMotion`: tylko oś).
 *
 * Wszystkie poziomy jakości: ten sam ruch. Low: kopia siatek jąder i najądrzy (ok. 600 trójkątów), materiał
 * nieprzezroczysty (bez nakładek), rysowana tylko w czasie rozjaśnienia, na powierzchni narządu (polygonOffset).
 * High i wyżej: dodatkowo miękka otoczka (addytywna, tył siatki powiększonej o 18%), żeby zmiana była widoczna także
 * z daleka. Koszt poza rozjaśnieniem: 0 (obiekty niewidoczne).
 */
import * as THREE from 'three';
import type { CreateSignature3D, Signature3DFrame } from './contract';

export const PLAY_EVENT = 'atlas:signature-play';
export const GLOW_SEC = 2.4;
const AUTO_AT = 1.2;
/** Siatki struktur (meshId z bindings.json). Obie strony: w widoku bocznym prawe jądro leży za lewym. */
const MESH_IDS = ['za:Testis.l', 'za:Testis.r', 'za:Epididymis.l', 'za:Epididymis.r'];

/** Ta sama obwiednia co w 2D (src/atlas/signatures/rozrodczy.tsx): 0,5 s narastania, 0,6 s, 1,3 s gaśnięcia. */
export function glowEnvelope(t: number): number {
  if (t <= 0 || t >= GLOW_SEC) return 0;
  if (t < 0.5) return Math.sin((Math.PI / 2) * (t / 0.5)) ** 2;
  if (t < 1.1) return 1;
  return Math.cos((Math.PI / 2) * ((t - 1.1) / 1.3)) ** 2;
}

export const createSignature3D: CreateSignature3D = (ctx) => {
  const high = ctx.quality !== 'Low';
  const root = new THREE.Group();
  root.name = 'signature:DLUGI_CZAS';
  ctx.scene.add(root);

  // ---------------------------------------------------------------- geometria: kopia jąder i najądrzy w układzie grupy
  ctx.scene.updateWorldMatrix(true, false);
  const toLocal = new THREE.Matrix4().copy(ctx.scene.matrixWorld).invert();
  const pos: number[] = [], nor: number[] = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const id of MESH_IDS) {
    for (const mesh of ctx.meshes(id) ?? []) {
      mesh.updateWorldMatrix(true, false);
      const M = new THREE.Matrix4().multiplyMatrices(toLocal, mesh.matrixWorld);
      nm.getNormalMatrix(M);
      const geo = mesh.geometry;
      const P = geo.getAttribute('position'), N = geo.getAttribute('normal'), I = geo.getIndex();
      const count = I ? I.count : P.count;
      for (let k = 0; k < count; k++) {
        const i = I ? I.getX(k) : k;
        v.fromBufferAttribute(P, i).applyMatrix4(M);
        if (N) n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); else n.set(0, 1, 0);
        pos.push(v.x, v.y, v.z);
        nor.push(n.x, n.y, n.z);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geometry.computeBoundingSphere();

  // ---------------------------------------------------------------- materiały
  const sys = new THREE.Color(ctx.color(ctx.colors.system));
  const light = new THREE.Color(ctx.color(ctx.colors.light));
  /**
   * Na pokaz (decyzja Dyrygenta po M7): na Low, bez otoczki, szczyt rozjaśnienia idzie bliżej bieli i świeci mocniej,
   * żeby zmiana była wyraźna także z daleka. Ta sama siatka i jedno wywołanie rysowania: koszt bez zmian.
   */
  const LOW_WHITE_MIX = 0.45;
  const peak = high ? light.clone() : light.clone().lerp(new THREE.Color(1, 1, 1), LOW_WHITE_MIX);
  const emitPeak = high ? 0.9 : 1.5;
  const surface = new THREE.MeshStandardMaterial({
    color: sys.clone(), emissive: light.clone(), emissiveIntensity: 0, roughness: 0.55, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4,
  });
  const glowMesh = new THREE.Mesh(geometry, surface);
  glowMesh.name = 'dlugi_czas:jadra';
  glowMesh.renderOrder = 1;
  glowMesh.visible = false;
  root.add(glowMesh);

  let halo: THREE.Mesh | null = null;
  let haloMat: THREE.MeshBasicMaterial | null = null;
  if (high && pos.length) {
    // otoczka tylko na High+: tył powiększonej siatki, addytywnie (na Low żadnych półprzezroczystych nakładek)
    const c = geometry.boundingSphere?.center ?? new THREE.Vector3();
    haloMat = new THREE.MeshBasicMaterial({ color: light.clone(), transparent: true, opacity: 0, side: THREE.BackSide,
      blending: THREE.AdditiveBlending, depthWrite: false });
    halo = new THREE.Mesh(geometry, haloMat);
    halo.name = 'dlugi_czas:otoczka';
    halo.position.copy(c).multiplyScalar(1 - 1.18);
    halo.scale.setScalar(1.18);
    halo.visible = false;
    root.add(halo);
  }

  // ---------------------------------------------------------------- odtwarzanie: raz na start + na żądanie
  let startAt: number | null = null; // czas (frame.timeSec) startu bieżącego rozjaśnienia
  let firstTime: number | null = null;
  let autoDone = false;
  let lastTime = 0;
  const onPlay = (e: Event) => {
    const d = (e as CustomEvent<{ plate?: string }>).detail;
    if (!d || d.plate === 'rozrodczy') startAt = lastTime;
  };
  if (typeof window !== 'undefined') window.addEventListener(PLAY_EVENT, onPlay);

  const hide = () => {
    glowMesh.visible = false;
    if (halo) halo.visible = false;
  };

  return {
    update(frame: Signature3DFrame) {
      lastTime = frame.timeSec;
      if (!pos.length || ctx.reducedMotion) { hide(); return; }
      if (firstTime === null || frame.seeked) firstTime = frame.timeSec;
      if (!autoDone && frame.timeSec - firstTime >= AUTO_AT) { autoDone = true; startAt = frame.timeSec; }
      if (frame.paused || startAt === null) { hide(); return; }
      const env = glowEnvelope(frame.timeSec - startAt);
      if (env <= 0.001) {
        if (frame.timeSec - startAt >= GLOW_SEC) startAt = null; // koniec: stop, bez pętli
        hide();
        return;
      }
      surface.color.copy(sys).lerp(peak, env);
      surface.emissive.copy(peak);
      surface.emissiveIntensity = emitPeak * env;
      glowMesh.visible = true;
      if (halo && haloMat) {
        haloMat.opacity = 0.35 * env;
        halo.visible = true;
      }
    },
    dispose() {
      if (typeof window !== 'undefined') window.removeEventListener(PLAY_EVENT, onPlay);
      root.removeFromParent();
      geometry.dispose();
      surface.dispose();
      haloMat?.dispose();
    },
  };
};

export default createSignature3D;
