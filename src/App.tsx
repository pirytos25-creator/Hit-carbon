import { useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { useBiogenesisStore, liveSimulationRef } from './core/SimulationCore';
import { QUALITY_PRESETS } from './core/QualityManager';
import { performanceMonitor } from './core/PerformanceMonitor';
import { assetManager } from './core/AssetManager';
import { narrationEngine } from './audio/NarrationEngine';
import { CinematicDirector } from './director/CinematicDirector';
import { SceneManager } from './scenes/SceneManager';
import { Labels3DOverlay } from './ui/Labels3DOverlay';
import { DiegeticHUD } from './ui/DiegeticHUD';
import { SignatureInsetLayer } from './ui/SignatureInsetLayer';
import { LongTimeAxis } from './ui/LongTimeAxis';
import { FilmModelCredits } from './ui/FilmModelCredits';
import { parseFilmLink } from './core/filmLink';
import { getActById } from './core/TimelineEngine';
import { ActId, ExperienceMode, QualityTier } from './types/biogenesis';

declare global {
  interface Window {
    __BIOGENESIS_DEBUG__?: {
      getState: () => ReturnType<typeof useBiogenesisStore.getState>;
      jumpToAct: (actId: ActId) => void;
      seekToTime: (timeSec: number) => void;
      setPlaying: (playing: boolean) => void;
      setPlaybackSpeed: (speed: number) => void;
      setMode: (mode: ExperienceMode) => void;
      setQuality: (tier: QualityTier) => void;
      getPerformanceMetrics: () => ReturnType<typeof performanceMonitor.getSnapshot>;
      getOrganism: () => typeof liveSimulationRef.organism;
      stepDeterministicDt: (
        dtSec: number,
        steps: number
      ) => {
        masterTimeSec: number;
        actId: ActId;
        stridePhase: number;
        beatPhase: number;
        breathPhase: number;
        heartRate: number;
        speedKmh: number;
      };
      getGpuInfo: () => {
        vendor: string | null;
        renderer: string | null;
        unmaskedVendor: string | null;
        unmaskedRenderer: string | null;
      };
    };
  }
}

let debugGlRef: THREE.WebGLRenderer | null = null;

export function App() {
  const qualityTier = useBiogenesisStore((s) => s.qualityTier);
  const preset = QUALITY_PRESETS[qualityTier];
  const playerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // ML5: skróty klawiszowe działają, gdy odtwarzacz ma fokus (WCAG 2.1.4); na starcie fokus jest w odtwarzaczu.
    playerRef.current?.focus({ preventScroll: true });
    performanceMonitor.setActiveQuality(useBiogenesisStore.getState().qualityTier);
    void narrationEngine.loadManifest();
    // M9 S6: głęboki link #film/aktN[/Ss] ustawia film na początku aktu (start po kliknięciu „Rozpocznij”)
    const link = parseFilmLink(window.location.hash);
    if (link) {
      const act = getActById(link.actId);
      useBiogenesisStore.getState().seekToTime(act.startTime + Math.max(0.2, link.offsetSec));
    } else {
      assetManager.preloadForAct(1);
    }

    window.__BIOGENESIS_DEBUG__ = {
      getState: () => useBiogenesisStore.getState(),
      jumpToAct: (actId: ActId) => {
        const st = useBiogenesisStore.getState();
        if (!st.started) st.startExperience('cinematic');
        st.jumpToAct(actId);
      },
      seekToTime: (timeSec: number) => {
        const st = useBiogenesisStore.getState();
        if (!st.started) st.startExperience('cinematic');
        st.seekToTime(timeSec);
      },
      setPlaying: (playing: boolean) => useBiogenesisStore.getState().setPlaying(playing),
      setPlaybackSpeed: (speed: number) => useBiogenesisStore.getState().setPlaybackSpeed(speed),
      setMode: (mode: ExperienceMode) => useBiogenesisStore.getState().setMode(mode),
      setQuality: (tier: QualityTier) => useBiogenesisStore.getState().setQualityTier(tier),
      getPerformanceMetrics: () => performanceMonitor.getSnapshot(),
      getOrganism: () => liveSimulationRef.organism,
      stepDeterministicDt: (dtSec: number, steps: number) => {
        const st = useBiogenesisStore.getState();
        if (!st.started) st.startExperience('cinematic');
        st.setPlaying(true);
        for (let i = 0; i < steps; i++) {
          st.tickSimulation(dtSec);
        }
        const o = liveSimulationRef.organism;
        return {
          masterTimeSec: liveSimulationRef.masterTimeSec,
          actId: liveSimulationRef.actId,
          stridePhase: o.stridePhase,
          beatPhase: o.beatPhase,
          breathPhase: o.breathPhase,
          heartRate: o.heartRate,
          speedKmh: o.speedKmh,
        };
      },
      getGpuInfo: () => {
        if (!debugGlRef) {
          return { vendor: null, renderer: null, unmaskedVendor: null, unmaskedRenderer: null };
        }
        const gl = debugGlRef.getContext();
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        return {
          vendor: gl.getParameter(gl.VENDOR),
          renderer: gl.getParameter(gl.RENDERER),
          unmaskedVendor: dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : null,
          unmaskedRenderer: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : null,
        };
      },
    };

    return () => {
      debugGlRef = null;
      delete window.__BIOGENESIS_DEBUG__;
    };
  }, []);

  return (
    <div
      ref={playerRef}
      id="film-player"
      tabIndex={-1}
      aria-label="Odtwarzacz filmu BIOGENESIS. Skróty: Spacja, strzałki, H, M, F."
      className="relative w-screen h-screen overflow-hidden bg-[#04070d] outline-none"
    >
      <Canvas
        shadows={preset.shadows}
        dpr={preset.dpr}
        camera={{ position: [2.4, 1.45, 2.5], fov: 46, near: 0.04, far: 120 }}
        gl={{
          antialias: preset.msaaSamples > 0,
          powerPreference: 'high-performance',
          toneMapping: THREE.AgXToneMapping,
          toneMappingExposure: 1.05,
        }}
        onCreated={({ gl }) => {
          debugGlRef = gl;
          const canvas = gl.domElement;
          canvas.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            useBiogenesisStore.getState().setWebglContextLost(true);
          });
          canvas.addEventListener('webglcontextrestored', () => {
            useBiogenesisStore.getState().setWebglContextLost(false);
          });
        }}
      >
        <CinematicDirector />
        <SceneManager />
        <Labels3DOverlay />
      </Canvas>

      <SignatureInsetLayer />
      <LongTimeAxis />
      <FilmModelCredits />
      <DiegeticHUD />
    </div>
  );
}

export default App;
