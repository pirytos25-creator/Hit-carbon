/**
 * Kontrakt wtyczki 3D wyróżnika układu (docs/atlas_wizualizacja/KONTRAKT_WYROZNIKA.md §4, uzgodnione: Wizualizator).
 *
 * Plik wtyczki: src/biomotion/signatures/<uklad>.ts (właściciel: agent układu), eksport `createSignature3D`.
 * Ładowanie: `loadSignature3D(uklad)` (index.ts) – jeden loader dla atlasu 3D, gabloty i filmu.
 * Budżet na poziomie Low (Intel UHD, 1440×900): ≤ 1 ms GPU na wyróżnik, bez półprzezroczystych nakładek
 * (półprzezroczystość tylko ditheringiem), kształty cząstek z ../particles/shapes.ts, ten sam ruch na każdym poziomie.
 */
import type * as THREE from 'three';
import type { QualityTier } from '../../types/biogenesis';
import type { AtlasSignature } from '../../atlas/types';
import type { LookProfileId } from '../look/profiles';
import type { BioTierParams } from '../quality/tiers';
import type { FlowPath } from '../particles/FlowPath';

/** Tor z flows3d.json gotowy dla cząstek (dane, nie strzałka). */
export interface SignaturePath {
  id: string;
  /** rodzaj toru z flows3d.json (artery, vein, nerve, …) */
  kind: string;
  /** tor w układzie sceny (three.js, metry); prędkość z przekroju przez FlowPath({ area }) */
  path: FlowPath;
  /** punkty toru w układzie sceny (gdy wtyczka potrzebuje własnej geometrii, np. rury strumienia) */
  points: THREE.Vector3[];
}

export interface Signature3DContext {
  /** te same dane co w 2D (plates/<uklad>.ts → signature) */
  signature: AtlasSignature;
  /** grupa wyróżnika w scenie odbiorcy (widok układu, gablota, akt filmu); wtyczka dodaje obiekty tylko tu */
  scene: THREE.Group;
  /**
   * F0 (M7_WPIECIE_DO_FILMU §4): rama ciała → rama sceny odbiorcy (np. płuca i serce filmu ×4,2). Odbiorca ustawia ją
   * jako macierz grupy `scene`, więc wtyczka buduje wszystko w RAMIE CIAŁA (Z-Anatomy w układzie three, metry):
   * `paths` są w ramie ciała, a siatki z `meshes()` mają `matrixWorld` świata (rama × ciało), więc przeliczenie
   * `inverse(scene.matrixWorld) × mesh.matrixWorld` daje ramę ciała bez wiedzy o `frame`. W atlasie 3D: jednostkowa.
   * Rozmiary na ekranie (np. min. px) licz z odległości w ramie świata albo uwzględnij skalę `frame`.
   */
  frame?: THREE.Matrix4;
  camera: THREE.Camera;
  /** tory z signature.flows (tylko istniejące w flows3d.json i w bieżącym widoku) */
  paths: SignaturePath[];
  /**
   * Siatki struktury po meshId z bindings.json (np. kości dla KONSTRUKCJI, skóra dla CIEPŁA); null = brak w tym widoku.
   * Każda siatka zawiera TYLKO trójkąty tej struktury (odbiorca wycina je ze scalonych plików po atrybucie `_id`
   * i przechowuje w pamięci podręcznej), a `matrixWorld` jest ustawione na układ świata odbiorcy. Siatki nie są w scenie:
   * wtyczka czyta z nich geometrię (własna kopia, własny materiał) i ich nie modyfikuje.
   */
  meshes: (meshId: string) => THREE.Mesh[] | null;
  /**
   * Krycie struktur odbiorcy (meshId z bindings.json), np. ściany naczyń w zbliżeniu, żeby było widać cząstki w środku.
   * alpha 0..1 = półprzezroczystość ditheringiem (Bayer, jak reszta atlasu), null = przywróć stan odbiorcy.
   * Opcjonalne: odbiorca bez tej funkcji (np. film) nie przyciemnia; wtyczka musi działać i bez niej.
   */
  setStructureAlpha?: (meshIds: readonly string[], alpha: number | null) => void;
  /**
   * Skala struktury odbiorcy wokół środka jej siatki (np. śledziona ×0,76 w sprincie); null = kształt odbiorcy.
   * Opcjonalne (film i gablota nie skalują). Wołaj przy zmianie wartości, nie co klatkę.
   */
  setStructureScale?: (meshIds: readonly string[], scale: number | null) => void;
  /** poziom jakości z QualityManager i parametry modułu dla niego (gęstość cząstek, przezroczystość, LOD) */
  quality: QualityTier;
  tier: BioTierParams;
  /** profil wyglądu: 'atlas' (bez mapowania tonów) albo 'film' (AgX) */
  look: LookProfileId;
  /** barwa tokenu palety gotowa dla profilu (w 'film' z kompensacją przed AgX, gdy potrzebna) */
  color: (tokenHex: string) => string;
  colors: { system: string; light: string };
  reducedMotion: boolean;
  /**
   * F0 (zasada 3.2 planu): licznik wyróżnika dla chipu HUD filmu w czasie wstawki (etykieta i wartość z metryki
   * checked_agent, z dopiskiem „W badaniu: …”). Odbiorca bez HUD (atlas, gablota) nie podaje tej funkcji.
   */
  /** F3: widok z WNĘTRZA naczynia (tunel filmu): promień światła naczynia w ramie ciała (m); wtyczki krążące z krwią
   *  rozkładają wtedy elementy po przekroju zamiast „koralika przy ścianie” od strony kamery. Brak = widok z zewnątrz. */
  vesselRadius?: number;
  filmHud?: (hud: { labelPl: string; value: string; protocolNote?: string } | null) => void; // = useBiogenesisStore.setSignatureHud (SimulationCore.SignatureHud, integrator 935aed0)
}

/** Klatka wyróżnika (co klatkę od odbiorcy). */
export interface Signature3DFrame {
  timeSec: number;
  /** przyrost czasu (0 przy pauzie) */
  dtSec: number;
  /** skok czasu (przewinięcie, start): ustaw stan deterministycznie */
  seeked: boolean;
  /** 0 = spoczynek, 1 = nazwany moment; przejście 0,9 s liczy odbiorca */
  state01: number;
  /** tryb „Co się zmieniło”: bez nowego ruchu, najwyżej licznik różnicy */
  changeView: boolean;
  /** pauza (Spacja) albo prefers-reduced-motion: stopklatka dla bieżącego state01 */
  paused: boolean;
  /** faza serca 0..1 (BioClock), dla wyróżników zależnych od rytmu */
  beatPhase: number;
}

export interface Signature3DHandle {
  update(frame: Signature3DFrame): void;
  /** zmiana widoku/ujęcia: tory i siatki mogą się zmienić (np. zbliżenie) */
  setPaths?(paths: SignaturePath[]): void;
  dispose(): void;
}

export type CreateSignature3D = (ctx: Signature3DContext) => Signature3DHandle;
