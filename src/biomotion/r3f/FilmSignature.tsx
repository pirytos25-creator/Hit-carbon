/**
 * F1 (M7_WPIECIE_DO_FILMU, typ T1): odbiornik wtyczki 3D wyróżnika w scenie aktu filmu.
 * Wtyczka (src/biomotion/signatures/<uklad>.ts) buduje w RAMIE CIAŁA (Z-Anatomy, three, metry); odbiornik ustawia
 * macierz grupy `frame` (rama ciała → rama sceny aktu, np. płuca ×4,2 w scenie ×2,1), podaje tory z
 * public/atlas3d/<uklad>/flows3d.json, profil wyglądu `film` (kompensacja przed AgX) i licznik HUD filmu.
 * Moment (`state01`) jest stały w ujęciu (zasada 3.1), czas z osi aktu (`liveSimulationRef`).
 * Kod plansz i wtyczki ładuje się leniwie (film nie dźwiga danych atlasu, gdy akt ich nie używa).
 */
import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { liveSimulationRef, useBiogenesisStore } from '../../core/SimulationCore';
import { tierParams } from '../quality/tiers';
import { compensateHexForAgX } from '../look/agx';
import { loadHeroHud } from './heroHud';
import { loadSignature3D, signaturePathFromPoints, type Signature3DHandle } from '../signatures';

interface Props {
  /** plansza atlasu z wyróżnikiem (np. 'oddechowy') */
  system: string;
  /** rama ciała → rama sceny aktu */
  frame: THREE.Matrix4;
  /** moment ujęcia (0 spoczynek, 1 wysiłek) */
  state01: number;
  /** zakres postępu aktu (u), w którym wyróżnik jest widoczny; poza nim ukryty i bez HUD */
  uRange: [number, number];
  /** „prześwietlenie”: ruch wyróżnika rysowany na wierzchu (gdy w kadrze zasłania go bohater ujęcia, np. serce) */
  xray?: boolean;
  /** tory w ramie SCENY aktu zamiast flows3d atlasu (np. linia środkowa tunelu w akcie 7 jako blood_trunk); id jak w planszy */
  tracks?: { id: string; kind: string; points: THREE.Vector3[] }[];
  /** widok z wnętrza naczynia: promień światła w ramie SCENY (przeliczany na ramę ciała); patrz contract.vesselRadius */
  vesselRadius?: number;
  /** siatki struktur z modelu FILMU (np. scalone regiony mózgu) dla ctx.meshes(meshId); brak = wtyczka bez siatek */
  meshes?: (meshId: string) => THREE.Mesh[] | null;
  /** jednorazowe przejście momentu w ujęciu: state01 narasta 0 → state01 w tym zakresie u aktu (np. kora „rozjaśnia się”) */
  state01Ramp?: [number, number];
}

const za = (p: readonly number[]) => new THREE.Vector3(p[0], p[2], -p[1]);

export function FilmSignature({ system, frame, state01, uRange, xray, tracks, vesselRadius, meshes, state01Ramp }: Props) {
  const { camera } = useThree();
  const group = useRef<THREE.Group>(null);
  const handle = useRef<Signature3DHandle | null>(null);
  const quality = useBiogenesisStore((s) => s.qualityTier);
  const last = useRef<number | null>(null);
  const heroHud = useRef<{ labelPl: string; value: string; protocolNote?: string } | null>(null);
  const hudShown = useRef<{ labelPl: string; value: string; protocolNote?: string } | null>(null);

  useEffect(() => {
    let alive = true;
    const g = group.current;
    if (!g) return;
    g.matrixAutoUpdate = false;
    g.matrix.copy(frame);
    g.updateWorldMatrix(true, true); // z rodzicami: wtyczka liczy siatki struktur względem matrixWorld grupy
    if (import.meta.env.DEV) (window as unknown as { __filmSig?: Record<string, THREE.Group> }).__filmSig = { ...((window as unknown as { __filmSig?: Record<string, THREE.Group> }).__filmSig ?? {}), [system]: g };
    (async () => {
      const [create, plates, flows] = await Promise.all([
        loadSignature3D(system),
        import('../../atlas/plates'),
        fetch(`${import.meta.env.BASE_URL}atlas3d/${system}/flows3d.json`).then((r) => (r.ok ? r.json() : { flows: [] })).catch(() => ({ flows: [] })),
      ]);
      const sys = plates.ATLAS_SYSTEMS.find((s) => s.id === system);
      const sig = sys?.content?.signature;
      // licznik HUD: metryka-bohater planszy (sprawdzona), gdy wtyczka sama nie woła filmHud
      heroHud.current = await loadHeroHud(system);
      if (!alive || !create || !sig) return;
      const { systemOfPlate } = await import('../../atlas/palette');
      const pal = systemOfPlate(sys!.id);
      const list = (flows.flows ?? []) as { id: string; kind: string; points: number[][] }[];
      const inv = new THREE.Matrix4().copy(frame).invert(); // tory sceny → rama ciała (grupa ma macierz frame)
      const paths = tracks
        ? tracks.filter((f) => sig.flows.includes(f.id) && f.points.length > 1).map((f) => signaturePathFromPoints(f.id, f.kind, f.points.map((p) => p.clone().applyMatrix4(inv))))
        : sig.flows.map((id) => list.find((f) => f.id === id)).filter((f): f is (typeof list)[number] => !!f && f.points.length > 1)
          .map((f) => signaturePathFromPoints(f.id, f.kind, f.points.map(za)));
      handle.current = create({
        signature: sig, scene: g, camera, paths, meshes: (id) => (meshes ? meshes(id) : null), quality, tier: tierParams(quality),
        look: 'film', color: (hex) => compensateHexForAgX(hex),
        colors: { system: pal?.color ?? '#e2e8f0', light: pal?.light ?? '#e2e8f0' },
        reducedMotion: typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        frame, vesselRadius: vesselRadius ? vesselRadius / new THREE.Vector3().setFromMatrixScale(frame).x : undefined, filmHud: (v) => useBiogenesisStore.getState().setSignatureHud(v),
      });
      if (xray) g.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        m.renderOrder = 50;
        for (const mat of ([] as THREE.Material[]).concat(m.material)) { mat.depthTest = false; mat.depthWrite = false; }
      });
    })().catch((e) => console.error(`[film] wyróżnik ${system}:`, e));
    return () => {
      alive = false;
      handle.current?.dispose();
      handle.current = null;
      useBiogenesisStore.getState().setSignatureHud(null);
    };
  }, [system, quality, camera, frame, tracks, vesselRadius, meshes]);

  useFrame((_, dt) => {
    const g = group.current, h = handle.current;
    if (!g) return;
    const u = liveSimulationRef.actProgress;
    const on = u >= uRange[0] && u <= uRange[1];
    g.visible = on;
    const hudWant = on ? heroHud.current : null;
    if (hudShown.current !== hudWant) { hudShown.current = hudWant; useBiogenesisStore.getState().setSignatureHud(hudWant); }
    if (!h || !on) return;
    const t = liveSimulationRef.masterTimeSec;
    const seeked = last.current === null || Math.abs(t - last.current) > 0.45;
    last.current = t;
    const playing = useBiogenesisStore.getState().isPlaying;
    const s01 = state01Ramp ? state01 * THREE.MathUtils.smoothstep(u, state01Ramp[0], state01Ramp[1]) : state01;
    h.update({ timeSec: t, dtSec: playing ? Math.min(dt, 0.1) : 0, seeked, state01: s01, changeView: false, paused: !playing, beatPhase: 0 });
  });

  return <group ref={group} />;
}
