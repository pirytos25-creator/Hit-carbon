import { QualityTier } from '../types/biogenesis';

export interface QualityPreset {
  tier: QualityTier;
  labelPl: string;
  dpr: [number, number];
  particleMultiplier: number; // scales InstancedMesh count (0.25 .. 1.6)
  shadows: boolean;
  postprocessing: boolean;
  bloom: boolean;
  dof: boolean;
  msaaSamples: number;
  envResolution: number;
}

export const QUALITY_PRESETS: Record<QualityTier, QualityPreset> = {
  Low: {
    tier: 'Low',
    labelPl: 'Niska (Oszczędna)',
    dpr: [0.75, 1.0],
    particleMultiplier: 0.3,
    shadows: false,
    postprocessing: false,
    bloom: false,
    dof: false,
    msaaSamples: 0,
    envResolution: 64,
  },
  Medium: {
    tier: 'Medium',
    labelPl: 'Średnia (Zrównoważona)',
    dpr: [0.9, 1.25],
    particleMultiplier: 0.6,
    shadows: true,
    postprocessing: true,
    bloom: true,
    dof: false,
    msaaSamples: 0,
    envResolution: 128,
  },
  High: {
    tier: 'High',
    labelPl: 'Wysoka (RTX 4050 · 60 FPS)',
    dpr: [1.0, 1.5],
    particleMultiplier: 1.0,
    shadows: true,
    postprocessing: true,
    bloom: true,
    dof: false,
    msaaSamples: 2,
    envResolution: 256,
  },
  Ultra: {
    tier: 'Ultra',
    labelPl: 'Ultra (Wysoka szczegółowość)',
    dpr: [1.0, 1.85],
    particleMultiplier: 1.35,
    shadows: true,
    postprocessing: true,
    bloom: true,
    dof: true,
    msaaSamples: 4,
    envResolution: 256,
  },
  Cinematic: {
    tier: 'Cinematic',
    labelPl: 'Kinowa (Priorytet jakości)',
    dpr: [1.25, 2.0],
    particleMultiplier: 1.6,
    shadows: true,
    postprocessing: true,
    bloom: true,
    dof: true,
    msaaSamples: 4,
    envResolution: 512,
  },
};

const TIER_ORDER: QualityTier[] = ['Low', 'Medium', 'High', 'Ultra', 'Cinematic'];

/**
 * Asymetryczna histereza adaptacyjnej jakości (zgodnie z wytycznymi wydajnościowymi).
 * Chroni przed migotaniem rozdzielczości na granicy klatek.
 */
export class AdaptiveQualityController {
  private windowFrames: number[] = [];
  private healthyWindows = 0;
  private warmupFrames = 0;

  public recordFrameMs(
    dtMs: number,
    currentTier: QualityTier,
    autoAdapt: boolean,
    onChangeTier: (tier: QualityTier) => void
  ) {
    if (!autoAdapt || currentTier === 'Cinematic') return;
    if (this.warmupFrames < 120) {
      this.warmupFrames += 1;
      return;
    }
    this.windowFrames.push(dtMs);
    if (this.windowFrames.length < 90) return;

    const sorted = [...this.windowFrames].sort((a, b) => a - b);
    const p75 = sorted[Math.floor(sorted.length * 0.75)];
    this.windowFrames.length = 0;

    const idx = TIER_ORDER.indexOf(currentTier);
    if (p75 > 36.0 && idx > 0) {
      this.healthyWindows = 0;
      onChangeTier(TIER_ORDER[idx - 1]);
    } else if (p75 < 16.5 && idx < TIER_ORDER.length - 2) {
      this.healthyWindows += 1;
      if (this.healthyWindows >= 5) {
        this.healthyWindows = 0;
        onChangeTier(TIER_ORDER[idx + 1]);
      }
    } else {
      this.healthyWindows = 0;
    }
  }
}

/**
 * ML5: poziom jakości na start. Słaby sprzęt (renderer programowy, zintegrowane GPU telefonów i starszych laptopów,
 * mało pamięci lub rdzeni, ekran dotykowy telefonu) zaczyna od 'Low'; adaptacja może potem podnieść poziom, gdy
 * klatki są szybkie (AdaptiveQualityController). Pozostałe: 'High' jak dotąd.
 */
export function detectInitialQualityTier(): QualityTier {
  try {
    const nav = navigator as Navigator & { deviceMemory?: number };
    if (window.matchMedia?.('(max-width: 767px) and (pointer: coarse)').matches) return 'Low';
    if ((nav.deviceMemory ?? 8) <= 4 || (nav.hardwareConcurrency ?? 8) <= 4) return 'Low';
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return 'Low';
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (/SwiftShader|llvmpipe|Software|Microsoft Basic Render|Mali|Adreno|PowerVR|Intel.*(HD|UHD) Graphics/i.test(renderer)) return 'Low';
    if (/Intel.*Iris/i.test(renderer)) return 'Medium';
    return 'High';
  } catch {
    return 'Medium';
  }
}
