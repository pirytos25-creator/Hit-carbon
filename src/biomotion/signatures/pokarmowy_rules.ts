/**
 * Reguła wyróżnika MAGAZYN (układ pokarmowy i wątroba), wspólna dla 2D (src/atlas/signatures/pokarmowy.tsx)
 * i 3D (src/biomotion/signatures/pokarmowy.ts). Czysty TypeScript, bez three i Reacta (test: pokarmowy.selftest.mjs).
 * Specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W6.
 *
 * Jeden ruch w pętli: KROPLE GLUKOZY płyną z wątroby do krwi (żyły wątrobowe → żyła główna dolna).
 * Druga wielkość, bez osobnej pętli: JASNOŚĆ STRUMIENIA w żyle wrotnej (ile krwi wpływa do wątroby); zmienia się tylko
 * w przejściu momentu.
 *
 * Wielkości z faktów planszy (signature.variable.factIds, status checked_agent):
 *  - `pokarmowy.metric.tempo_oddawania_glukozy_do_krwi`: 1× → 4–6× spoczynku (14 min przy 87% VO₂max).
 *    Normalizacja: x = (r − 1) / (R − 1), r = tempo względem spoczynku, R = 5 (środek przedziału 4–6×);
 *    stopień = clamp(round(1 + 2x), 1, 3) → spoczynek 1, moment 3. Gęstość kropli = r / R (spoczynek 1/5 puli,
 *    moment cała pula: 5×), tempo pętli 2,6 / 1,6 / 1,0 s na odstęp kropli (kontrakt §2).
 *  - `pokarmowy.metric.przeplyw_krwi_przez_watrobe`: ok. 1,6 → ok. 0,4 L/min (w trakcie wysiłku od 5. min).
 *    Normalizacja: x = (q − 0,4) / (1,6 − 0,4); stopień = clamp(round(1 + 2x), 1, 3) → spoczynek 3, moment 1.
 *    Jasność strumienia ∝ przepływ: q / 1,6 = 1 → 0,25 (ok. 4× mniej).
 * W przejściu 0,9 s (state01 liczy rama) obie wielkości zmieniają się liniowo względem state01.
 */

/** Tory kropli glukozy: żyły wątrobowe w zbliżeniu (HuBMAP) i żyły wątrobowe → ż. główna dolna z przodu (Z-Anatomy). */
export const DROP_TRACKS = ['glucose_right', 'glucose_middle', 'glucose_left', 'hepatic_out'] as const;
/** Tory strumienia wrotnego (z przodu): ż. krezkowa górna → ż. wrotna, ż. śledzionowa → ż. wrotna. */
export const PORTAL_TRACKS = ['portal_smv', 'portal_splenic'] as const;

export const isDropTrack = (id: string) => (DROP_TRACKS as readonly string[]).includes(id);
export const isPortalTrack = (id: string) => (PORTAL_TRACKS as readonly string[]).includes(id);

/** Tempo oddawania glukozy względem spoczynku: fakt „1× → 4–6×”, środek przedziału. */
export const GLUCOSE_RATIO_REST = 1;
export const GLUCOSE_RATIO_MOMENT = 5;
/** Przepływ krwi przez wątrobę (L/min): fakt „ok. 1,6 → ok. 0,4”. */
export const LIVER_FLOW_REST = 1.6;
export const LIVER_FLOW_MOMENT = 0.4;

/** Okres pętli kropli (s na jeden odstęp między kroplami) dla stopni 1 / 2 / 3 (kontrakt §2). */
export const PERIOD_S = [2.6, 1.6, 1.0] as const;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Tempo oddawania glukozy (× spoczynku) dla state01. */
export function glucoseRatio(state01: number): number {
  return GLUCOSE_RATIO_REST + (GLUCOSE_RATIO_MOMENT - GLUCOSE_RATIO_REST) * clamp01(state01);
}
/** Stopień kropli 1..3 (ciągły; w punktach 0 i 1 równy stopniowi całkowitemu). */
export function dropDegree(state01: number): number {
  const x = (glucoseRatio(state01) - GLUCOSE_RATIO_REST) / (GLUCOSE_RATIO_MOMENT - GLUCOSE_RATIO_REST);
  return 1 + 2 * x;
}
/** Ułamek puli kropli widocznych: r / R (spoczynek 0,2, moment 1). */
export function dropDensity(state01: number): number {
  return glucoseRatio(state01) / GLUCOSE_RATIO_MOMENT;
}

/** Przepływ krwi przez wątrobę (L/min) dla state01. */
export function liverFlow(state01: number): number {
  return LIVER_FLOW_REST + (LIVER_FLOW_MOMENT - LIVER_FLOW_REST) * clamp01(state01);
}
/** Stopień strumienia wrotnego 1..3 (spoczynek 3, moment 1). */
export function portalDegree(state01: number): number {
  const x = (liverFlow(state01) - LIVER_FLOW_MOMENT) / (LIVER_FLOW_REST - LIVER_FLOW_MOMENT);
  return 1 + 2 * x;
}
/** Jasność strumienia wrotnego ∝ przepływ: 1 w spoczynku, 0,25 w momencie. */
export function portalBrightness(state01: number): number {
  return liverFlow(state01) / LIVER_FLOW_REST;
}

/** Stopień całkowity (opis, test): clamp(round(d), 1, 3). */
export const degreeStep = (d: number): 1 | 2 | 3 => Math.min(3, Math.max(1, Math.round(d))) as 1 | 2 | 3;

/** Wartość tabeli [stopień1, stopień2, stopień3] dla stopnia ciągłego. */
export function byDegree(table: readonly number[], degree: number): number {
  const x = Math.min(2, Math.max(0, degree - 1));
  const i = Math.min(1, Math.floor(x));
  return table[i] + (table[i + 1] - table[i]) * (x - i);
}

/** Rozproszenie puli bez skupisk (złoty podział): kropla i jest widoczna, gdy keep(i) < gęstość. */
export const keep = (i: number) => (i * 0.6180339887) % 1;
