/**
 * F3 (M7_WPIECIE_DO_FILMU, T3): styl wyróżnika IMPULS bez wtyczki, na geometrii filmu (rura NeuralPathwayTube).
 * Pakiety: biały rdzeń i bursztynowa poświata (barwa nerwowego, palette.json nerve.color, kompensacja AgX).
 * Reguła ta sama co w atlasie (signatures/nerwowy.ts): odstęp = impulseSpacingM(state01) (∝ 1/częstotliwości z faktów),
 * prędkość stała i poglądowa 0,8 m/s (nie koduje prędkości przewodzenia). Skala sceny: 1 jednostka ≈ 1 m.
 * Pozycje liczone z czasu aktu (deterministyczne przy przewijaniu i pauzie). Widoczne tylko w zakresie u.
 */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { liveSimulationRef } from '../../core/SimulationCore';
import { compensateHexForAgX } from '../look/agx';
import { impulseSpacingM } from '../signatures/nerwowy';

const SPEED = 0.8;
const MAX_BEADS = 12;
const CORE = new THREE.Color('#FFFDF6');
const GLOW = new THREE.Color(compensateHexForAgX('#E8B23A')); // nerve.color: bursztyn poświaty (addytywnie)

interface Props {
  points: [number, number, number][];
  /** zakres postępu aktu, w którym pakiety biegną (z łagodnym wejściem i wyjściem) */
  uRange: [number, number];
  state01?: number;
  /** promień rdzenia pakietu (jednostki sceny); poświata 1,5×; rdzeń grubszy niż rura, żeby był widoczny */
  radius?: number;
  /** przesunięcie fazy (s), żeby sąsiednie rury nie biegły w takt */
  phaseSec?: number;
}

export function ImpulseBeads({ points, uRange, state01 = 1, radius = 0.03, phaseSec = 0 }: Props) {
  const group = useRef<THREE.Group>(null);
  const { curve, len, coreGeo, glowGeo, coreMat, glowMat } = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return {
      curve: c,
      len: c.getLength(),
      coreGeo: new THREE.SphereGeometry(radius, 14, 10),
      glowGeo: new THREE.SphereGeometry(radius * 1.5, 14, 10),
      coreMat: new THREE.MeshBasicMaterial({ color: CORE, transparent: true, depthWrite: false }),
      glowMat: new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }),
    };
  }, [points, radius]);
  const beads = useMemo(() => Array.from({ length: MAX_BEADS }, () => 0), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const u = liveSimulationRef.actProgress;
    const k = THREE.MathUtils.smoothstep(u, uRange[0], uRange[0] + 0.02) * (1 - THREE.MathUtils.smoothstep(u, uRange[1] - 0.02, uRange[1]));
    g.visible = k > 0.001;
    if (!g.visible) return;
    coreMat.opacity = k;
    glowMat.opacity = 0.45 * k;
    const sp = impulseSpacingM(state01);
    const head = ((liveSimulationRef.masterTimeSec + phaseSec) * SPEED) % sp;
    g.children.forEach((pair, i) => {
      const s = head + i * sp;
      pair.visible = s <= len;
      if (!pair.visible) return;
      curve.getPointAt(Math.min(1, s / len), tmp);
      pair.position.copy(tmp);
    });
  });

  return (
    <group ref={group} renderOrder={5}>
      {beads.map((_, i) => (
        <group key={i}>
          <mesh geometry={glowGeo} material={glowMat} />
          <mesh geometry={coreGeo} material={coreMat} />
        </group>
      ))}
    </group>
  );
}
