/**
 * KONTRAKT GABLOTY (M8a, docs/atlas_wizualizacja/KONTRAKT_GABLOTY.md): co narząd dostarcza wspólnej gablocie.
 * Wspólny kod (core/OrganStage.ts, OrganView.tsx) nie wie nic o konkretnym narządzie; wszystko, co narządowe,
 * jest w src/organs/config/<narzad>.ts (eksport `organ: OrganConfig`).
 */
import type * as THREE from 'three';
import type { AtlasMetric, AtlasState } from '../../atlas/types';
import type { OrganStage } from './OrganStage';

/** Ujęcie kamery gabloty (orbit wokół celu; az/el w stopniach, dist w metrach). */
export interface OrganShot { az: number; el: number; dist: number; target: [number, number, number] }

/** Krok filmu „Jak to działa”: tytuł z danych (lesson.steps[id]), podpis z faktów, ruchy przez flagi modułu. */
export interface OrganStep {
  /** ID kroku; tytuł z src/atlas/data/organs/<narzad>.json → lesson.steps[].id */
  id: string;
  /** ID faktów narządu (organ_function / organ_role) pokazywanych jako podpis kroku */
  facts: string[];
  /** ID metryk plansz (liczba-bohater), np. 'krwionosny.metric.tetno_hr'; tylko sprawdzone */
  metrics?: string[];
  /** ujęcie z OrganContent.shots */
  shot: string;
  /** flagi ruchu dla modułu (1 nowy ruch na krok, najwyżej 3 naraz: zasada Reżysera) */
  flags: Record<string, boolean>;
  /** moment wymuszony w tym kroku (np. sprint w kroku o wysiłku); bez pola = spoczynek */
  sprint?: boolean;
  /** ostatni krok: przycisk powrotu do widoku układu */
  exit?: boolean;
}

/** Przełącznik widoku pod sceną (np. „Przekrój wł./wył.”, „Ściany: mięsień / barwa krwi”). */
export interface OrganToggle { id: string; labelOn: string; labelOff: string; initial: boolean }

/** Pozycja legendy „Jak czytać”: tekst z pola `interface` danych narządu (klucz) albo stały opis znaku interfejsu. */
export interface OrganLegendItem { swatch: 'dot' | 'glow' | 'schema'; colors?: string[]; uiKey?: string; textPl?: string }

/** Treść sceny zbudowana przez moduł narządu (wywołuje ją OrganStage.load). */
export interface OrganContent {
  /** ujęcia: pierwsze to ujęcie główne (kadr i baza zoomu) */
  shots: Record<string, OrganShot>;
  /** flagi ruchu kroku albo trybu (zwiedzanie: config.exploreFlags, quiz: config.quizFlags) */
  applyFlags(flags: Record<string, boolean>): void;
  /** przełącznik widoku (id z config.toggles) */
  setToggle(id: string, on: boolean): void;
  /** moment z ramy (spoczynek / sprint) i metryki sprawdzone, np. tętno */
  setMoment(state: AtlasState, metric: (id: string) => AtlasMetric | null): void;
  /** klatka symulacji (dt = 0 przy pauzie / reduced-motion) */
  step(dt: number, run: boolean, camera: THREE.Camera): void;
  dispose?(): void;
}

export interface OrganConfig {
  /** klucz narządu jak w danych (src/atlas/data/organs/<id>.json) i w onOpenOrgan */
  id: string;
  namePl: string;
  /** plansza, z której gablota jest otwierana (pasek „Atlas › układ › narząd”, metryki) */
  system: string;
  systemNamePl: string;
  /** przycisk ostatniego kroku filmu, np. „Wróć do widoku krwionośnego ›” (odmiana nazwy układu) */
  exitLabelPl: string;
  /** klucze części sceny; partId w wierzchołkach = indeks + 1 (najwyżej 255) */
  parts: readonly string[];
  partNamePl: Record<string, string>;
  /** części będące SCHEMATEM (geometria własna, chip „schemat · bez skali”) */
  schematicParts: ReadonlySet<string>;
  /** klucz części z danych panelu (pole `part` faktu) → część sceny; lista, gdy fakt dotyczy grupy (np. pień mózgu → 3 części) */
  sceneKeyOfPanelPart(part: string): string | readonly string[] | null;
  /** ujęcia w pasku (klawisze 1–n) */
  shotButtons: { id: string; labelPl: string }[];
  toggles: OrganToggle[];
  legend: OrganLegendItem[];
  /** chipy na scenie (zależne od kroku: flagi kroku albo null w zwiedzaniu) */
  chips(stepFlags: Record<string, boolean> | null): string[];
  steps: OrganStep[];
  exploreFlags: Record<string, boolean>;
  quizFlags: Record<string, boolean>;
  /** ujęcie dla pytania quizu (ID pytania z lesson.quiz → ID ujęcia z OrganContent.shots); bez wpisu kamera zostaje */
  quizShots?: Record<string, string>;
  /** S6: most do filmu (akt i sekunda od początku aktu), przycisk „Zobacz w filmie” w pasku gabloty */
  filmLink?: { actId: number; offsetSec?: number; labelPl: string };
  /** stopka licencji modelu */
  creditsPl: string;
  /** folder zasobów: public/atlas3d/_organs/<id>/ */
  load(stage: OrganStage, base: string): Promise<OrganContent>;
}
