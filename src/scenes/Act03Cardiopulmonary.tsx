import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MODEL_PATHS } from '../core/AssetManager';
import { liveSimulationRef } from '../core/SimulationCore';
import { erythrocyteCameraTarget } from '../director/CameraSystem';
import { MoleculeSwarm } from './MolecularSimulation';
import { filmBioFrame } from '../director/CinematicDirector';
import { heartCycle, createHeartWeights, setMorph, PRESET_FILM_ACT3, type BioFrame } from '../biomotion';
import { BioFlowParticles } from '../biomotion/r3f/BioFlowParticles';

const _heart = createHeartWeights();
const _colOxy = new THREE.Color('#ef4444');
const _colDeoxy = new THREE.Color('#6b1d45');
const _heroOffset = new THREE.Vector3(0, 0.1, 0.14);
const CAPILLARY_RANGE: [number, number] = [0.66, 0.98];
const smooth = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/**
 * Względny przekrój CAŁEGO łożyska wzdłuż tunelu: tętniczka → naczynia włosowate.
 * Każde naczynie włosowate jest wąskie, ale jest ich bardzo wiele, więc łączny przekrój rośnie, a krew zwalnia
 * (wiedza podręcznikowa do potwierdzenia przez agenta faktów; wielkość ×3 jest POGLĄDOWA, bez liczby na ekranie).
 */
const tunnelBedArea = (u: number) => 1 + 2 * smooth(u, CAPILLARY_RANGE[0], CAPILLARY_RANGE[1]);
/** Tempo przepływu z rzutu serca, liczone co klatkę (w filmie liczone przy renderze, więc się „starzało”). */
const tunnelSpeed = (f: BioFrame) => 0.085 + (f.cardiacOutputLpm / 26) * 0.14;
const tunnelSqueeze = (u: number) => smooth(u, CAPILLARY_RANGE[0], CAPILLARY_RANGE[1]);
const tunnelOxygenation = (u: number, out: THREE.Color) => out.copy(_colDeoxy).lerp(_colOxy, smooth(u, 0.24, 0.62));
const tunnelHero = (pos: THREE.Vector3, _look: THREE.Vector3, tangent: THREE.Vector3) => {
  erythrocyteCameraTarget.active = true;
  erythrocyteCameraTarget.position.copy(pos).addScaledVector(tangent, -0.55).add(_heroOffset);
  erythrocyteCameraTarget.lookAt.copy(pos).addScaledVector(tangent, 1.35);
};
import { applyBioPbrSurface } from '../shaders/bioPbrTextures';
import { FilmSignature } from '../biomotion/r3f/FilmSignature';

/**
 * F1 (M7_WPIECIE_DO_FILMU): rama ciała Z-Anatomy → scena aktu 3. Płuca filmu: HuBMAP (H) przesunięte o ANCHOR_OFFSET (A)
 * i ×4,2 (gen_02_cardiopulmonary.py), grupa sceny ×2,1; atlas: ZA = T + s·H (atlas_lib.HUBMAP_ALIGN). W three (Y w górę):
 * scena = (8,82 / s) · ciało + 8,82 · Yup(A − T / s), s = 0,98636, T = (0,00248; −0,00142; 0,80971), A = (−0,015; 0,032; −0,478).
 */
/** zakres u wyróżnika OBJĘTOŚĆ: przelot kamery przez oskrzela na wejściu do s3 (narracja „strumieniem powietrza przez tchawicę
 *  i oskrzela”). Czytelny kadr dróg oddechowych wymaga osobnego ujęcia (decyzja Reżysera/Dyrygenta, zob. raport F1). */
const AIR_U: [number, number] = [0.38, 0.46]; // ujęcie act03-s3a-airways-volume
const LUNG_FRAME = new THREE.Matrix4().makeTranslation(-0.15447, -11.4565, -0.29494).multiply(new THREE.Matrix4().makeScale(8.942, 8.942, 8.942));

export const BLOODSTREAM_STAGE_OFFSET = new THREE.Vector3(0, -24, 0);

/** Matches blender/gen_06_bloodstream.py main_center(u) converted to Three.js Y-up space. */
export function sampleBloodstreamCenterline(u: number, out = new THREE.Vector3()): THREE.Vector3 {
  const x = -5.5 + u * 11.0;
  const y = Math.cos(u * Math.PI * 1.1) * 0.30 - 0.08 + BLOODSTREAM_STAGE_OFFSET.y;
  const z = -Math.sin(u * Math.PI * 1.25) * 0.85;
  return out.set(x, y, z);
}

/**
 * Akt III — Serce, płuca i immersyjny krwiobieg (Benchmark B):
 * 1. Pierwsza część: realny model serca i płuc HuBMAP z regionalnymi deformacjami Shape Keys
 *    (skurcz przedsionków, skurcz + skręt śrubowy komór, otwieranie zastawek, wdech płuc i przepony),
 *    fala przewodzenia SA->AV->Purkinje oraz bierna dyfuzja O2/CO2 w pęcherzykach płucnych.
 * 2. Druga część / Lot z erytrocytem: wnętrze organicznego tunelu naczyniowego śródbłonka
 *    z przepływem Poiseuille'a, pulsem tętna i odkształceniami kapilarnymi erytrocytów.
 */
export function Act03Cardiopulmonary() {
  const { scene: cardioScene } = useGLTF(MODEL_PATHS.cardiopulmonary);
  const { scene: tunnelScene } = useGLTF(MODEL_PATHS.bloodstream_tunnel);

  const clonedCardio = useMemo(() => {
    const c = cardioScene.clone(true);
    c.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material) {
        const mat = (obj.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
        if (obj.name.startsWith('Heart_Ventricles') || obj.name.startsWith('Heart_Atria')) {
          applyBioPbrSurface(mat, 'myocardium', 0.65, 4, 4);
          mat.color.multiplyScalar(0.76);
          mat.roughness = 0.40;
        }
        obj.material = mat;
      }
    });
    return c;
  }, [cardioScene]);

  const clonedTunnel = useMemo(() => {
    const c = tunnelScene.clone(true);
    c.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.material) {
        const mat = (obj.material as THREE.Material).clone() as THREE.MeshStandardMaterial;
        if (obj.name.startsWith('Endothelium_')) {
          applyBioPbrSurface(mat, 'endothelium', 0.9, 10, 4);
        }
        obj.material = mat;
      }
    });
    return c;
  }, [tunnelScene]);

  const parts = useMemo(() => {
    const getMesh = (name: string) => clonedCardio.getObjectByName(name) as THREE.Mesh | null;
    return {
      ventricles: getMesh('Heart_Ventricles'),
      atria: getMesh('Heart_Atria'),
      avValves: getMesh('Heart_Valves_AV'),
      slValves: getMesh('Heart_Valves_SL'),
      conduction: getMesh('Conduction_SA_AV_Purkinje'),
      coronary: getMesh('Great_Arteries_Coronary'),
      lungL: getMesh('Lungs_Parenchyma_L'),
      lungR: getMesh('Lungs_Parenchyma_R'),
      diaphragm: getMesh('Diaphragm_Dome'),
      alveoli: getMesh('Alveolar_Sacs_Mesh'),
      airways: getMesh('Trachea_Bronchial_Tree'),
    };
  }, [clonedCardio]);

  const bloodstreamCurve = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      pts.push(sampleBloodstreamCenterline(i / 24));
    }
    return new THREE.CatmullRomCurve3(pts, false);
  }, []);

  useEffect(() => {
    return () => {
      clonedCardio.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          const m = o.material;
          if (Array.isArray(m)) m.forEach((x) => x.dispose());
          else m?.dispose();
        }
      });
      clonedTunnel.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          const m = o.material;
          if (Array.isArray(m)) m.forEach((x) => x.dispose());
          else m?.dispose();
        }
      });
    };
  }, [clonedCardio, clonedTunnel]);

  useFrame(() => {
    const org = liveSimulationRef.organism;
    const bp = org.beatPhase;
    const brp = org.breathPhase;
    const u = liveSimulationRef.actProgress;

    // 1. Cykl serca ze wspólnego modułu (src/biomotion/tissue/heartCycle, preset 1:1 z dotychczasowymi formułami aktu).
    //    Faza bp jest całkowana (BioClock w CinematicDirector), więc nie skacze przy zmianie tętna.
    const svDrive = THREE.MathUtils.clamp(0.68 + (org.strokeVolumeMl - 70) / 120, 0.55, 1.0);
    const hc = heartCycle(bp, svDrive, PRESET_FILM_ACT3, _heart);
    setMorph(parts.atria, 'Atrial_Systole', hc.atrial);
    setMorph(parts.ventricles, 'Ventricular_Systole', hc.ventricular);
    setMorph(parts.ventricles, 'Apex_Helical_Twist', hc.twist);
    // AV valves open in ventricular filling diastole; Semilunar valves snap open in ejection!
    setMorph(parts.avValves, 'Valve_Open', hc.avOpen);
    setMorph(parts.slValves, 'Valve_Open', hc.slOpen);

    // Conduction system SA -> AV -> Purkinje depolarization wave
    if (parts.conduction) {
      const m = parts.conduction.material as THREE.MeshStandardMaterial;
      if (m) m.emissiveIntensity = 0.7 + hc.conduction * 3.0;
    }

    // Coronary perfusion subtle systolic/diastolic pulse
    if (parts.coronary) {
      const m = parts.coronary.material as THREE.MeshStandardMaterial;
      if (m) {
        const perf = 0.5 + 0.5 * Math.sin((bp - 0.45) * Math.PI * 2);
        m.emissiveIntensity = 0.08 + perf * 0.22;
      }
    }

    // 2. Lung bucket-handle / pump-handle expansion + diaphragm contraction via Morph Targets
    const bWave = 0.5 - 0.5 * Math.cos(brp * Math.PI * 2);
    const breathAmp = THREE.MathUtils.clamp(bWave * (0.35 + (org.ventilationLpm / 140) * 0.65), 0, 1);
    setMorph(parts.lungL, 'Lung_Inspiration', breathAmp);
    setMorph(parts.lungR, 'Lung_Inspiration', breathAmp);
    setMorph(parts.diaphragm, 'Diaphragm_Contract', breathAmp);
    setMorph(parts.alveoli, 'Lung_Inspiration', breathAmp);

    // Reveal unobstructed beating heart during Heart/Valve shots (u < 0.34), then bronchial/alveolar gas exchange (0.34..0.58)
    const setLungOpacity = (lung: THREE.Mesh | null, opacity: number) => {
      if (!lung) return;
      const mat = lung.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.transparent = opacity < 0.99;
        mat.opacity = opacity;
        mat.depthWrite = opacity >= 0.95;
      }
    };
    // F1: w zakresie wyróżnika OBJĘTOŚĆ ściany dróg oddechowych półprzezroczyste (jak AIRWAY_WALLS w atlasie), cząstki widać w środku
    {
      const airOn = u >= AIR_U[0] && u <= AIR_U[1];
      const m = parts.airways?.material as THREE.MeshStandardMaterial | undefined;
      if (m) { m.transparent = airOn; m.opacity = airOn ? 0.3 : 1; m.depthWrite = !airOn; }
    }
    if (u < 0.34 || (u >= AIR_U[0] && u < AIR_U[1])) { // F1: w ujęciu dróg oddechowych płuca przezroczyste
      setLungOpacity(parts.lungL, 0.14);
      setLungOpacity(parts.lungR, 0.12);
    } else if (u < 0.58) {
      setLungOpacity(parts.lungL, 0.55);
      setLungOpacity(parts.lungR, 0.18);
    } else {
      setLungOpacity(parts.lungL, 1.0);
      setLungOpacity(parts.lungR, 1.0);
    }
  });


  return (
    <group>
      {/* ZONE A (0,0,0): Real HuBMAP Heart & Lungs + Bronchial-to-Alveolar Gas Exchange */}
      <group>
        <pointLight position={[0.4, 1.4, 2.2]} intensity={2.4} color="#fff1f2" />
        <pointLight position={[-1.4, 0.5, 1.5]} intensity={1.5} color="#7dd3fc" />
        <pointLight position={[1.4, 0.2, 1.2]} intensity={1.8} color="#fda4af" />

        <group scale={2.1} position={[0, 0.0, 0]}>
          <primitive object={clonedCardio} />
        </group>
        {/* F1: OBJĘTOŚĆ (wyróżnik oddechowego) – powietrze w tchawicy i oskrzelach w tempie oddechu z faktu, przelot kamery w s3 */}
        <FilmSignature system="oddechowy" frame={LUNG_FRAME} state01={1} uRange={AIR_U} />

        {/* Passive thermal Brownian O2 & CO2 gas diffusion at offset Hero Alveolar Cluster (X = +2.48 after 2.1x scale) */}
        <MoleculeSwarm
          count={72}
          color="#67e8f9"
          emissive="#22d3ee"
          radius={0.014}
          bounds={[0.42, 0.42, 0.42]}
          origin={[2.45, 0.04, 0]}
          speed={0.45}
          flowDir={[0.35, -0.45, 0.15]}
          brownianJitter={0.055}
        />
        <MoleculeSwarm
          count={56}
          color="#a78bfa"
          emissive="#8b5cf6"
          radius={0.014}
          bounds={[0.42, 0.42, 0.42]}
          origin={[2.45, 0.04, 0]}
          speed={0.40}
          flowDir={[-0.25, 0.55, -0.1]}
          brownianJitter={0.055}
        />
      </group>

      {/* ZONE B (Y = -24): Benchmark B — Immersive Interior Endothelial Bloodstream Tunnel */}
      <group>
        <group position={BLOODSTREAM_STAGE_OFFSET}>
          <primitive object={clonedTunnel} />
        </group>

        {/* Interior lumen hemoglobin bounce lights positioned along tunnel centerline */}
        <pointLight position={[-3.2, BLOODSTREAM_STAGE_OFFSET.y + 0.1, 0.2]} intensity={4.5} color="#fb7185" distance={9} />
        <pointLight position={[0.0, BLOODSTREAM_STAGE_OFFSET.y + 0.1, -0.5]} intensity={5.2} color="#fda4af" distance={9} />
        <pointLight position={[3.2, BLOODSTREAM_STAGE_OFFSET.y - 0.1, 0.4]} intensity={4.5} color="#f43f5e" distance={8} />

        {/* Poiseuille-profile + Windkessel-pulsatile biconcave RBCs squeezing into narrow capillary bed */}
        {/* Krwinki ze wspólnego modułu: prędkość z przekroju łożyska (wolniej w naczyniach włosowatych), profil przyścienny,
            puls skurczowy, ściskanie w kapilarach, utlenowanie wzdłuż toru, krwinka-bohater dla kamery. */}
        <BioFlowParticles
          frame={filmBioFrame}
          curve={bloodstreamCurve}
          area={tunnelBedArea}
          baseCount={360}
          cellRadius={0.044}
          radiusSpread={0.42}
          speedScale={tunnelSpeed}
          squeeze={tunnelSqueeze}
          colorAt={tunnelOxygenation}
          onHero={tunnelHero}
        />

        {/* Plasma proteins / suspended O2 & metabolic stream flowing inside tunnel */}
        <MoleculeSwarm
          count={90}
          color="#fecdd3"
          emissive="#fb7185"
          radius={0.012}
          bounds={[9.5, 0.85, 0.85]}
          origin={[0, BLOODSTREAM_STAGE_OFFSET.y, 0]}
          speed={0.85}
          flowDir={[1.0, 0.0, 0.0]}
          brownianJitter={0.025}
        />
      </group>
    </group>
  );
}
