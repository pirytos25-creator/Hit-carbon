/**
 * Reguła wyróżnika ROZDZIAŁ (układ krwionośny), wspólna dla 2D (src/atlas/signatures/krwionosny.tsx)
 * i 3D (src/biomotion/signatures/krwionosny.ts). Czysty TypeScript, bez three i Reacta (test: krwionosny.selftest.mjs).
 *
 * Zmienna: DOKĄD PŁYNIE KREW, czyli stopień przepływu na torze: 1 niski, 2 średni, 3 wysoki.
 * Kierunek stopni jest z faktów planszy (signature.variable.factIds, wszystkie checked_agent, wysiłek maksymalny):
 *   nogi  (artery_leg, vein_leg): 1 → 3   `metric.udzial_miesni_w_przeplywie_krwi` (.rest „poniżej 20” → „ok. 80” %),
 *                                         `role.femoral.sprint` („wielokrotnie większy przepływ do uda i łydki”)
 *   jelita (artery_gut):          2 → 1   `role.portal.sprint` („mniej krwi: naczynia trzewne się zwężają”)
 *   mózg  (artery_head):          2 → 2   `role.carotid.sprint` („przepływ do mózgu prawie stały”)
 * Krok między stopniami jest umowny (literatura nie podaje „prędkości strumienia”), stąd chip „ilustracja”.
 * Normalizacja (kontrakt §2): x = (stopień − 1) / 2, stopień = clamp(round(1 + 2x), 1, 3); w przejściu 0,9 s stopień
 * zmienia się płynnie (liniowo w state01), a parametry ruchu są interpolowane między stopniami.
 */
export type RozdzialTrack = 'artery_leg' | 'vein_leg' | 'artery_gut' | 'artery_head';

export const ROZDZIAL_DEGREES: Record<RozdzialTrack, readonly [rest: number, moment: number]> = {
  artery_leg: [1, 3],
  vein_leg: [1, 3],
  artery_gut: [2, 1],
  artery_head: [2, 2],
};

/** Okres wzoru (s na jedną długość fali) dla stopni 1 / 2 / 3: karta Reżysera §3.1. */
export const PERIOD_S = [2.6, 1.6, 1.0] as const;
/** Jasność wzoru: +0 / +15 / +30% (domieszka bieli do barwy toru). */
export const WHITE_MIX = [0, 0.15, 0.3] as const;
/** Gęstość krwinek w zbliżeniu: 1× / 2× / 4× (ułamek puli: 0,25 / 0,5 / 1). */
export const CELL_DENSITY = [0.25, 0.5, 1] as const;
/** Długość jasnego pasa (ułamek długości fali): dłuższy pas = więcej krwi (czytelne też w stopklatce). */
export const DUTY = [0.18, 0.3, 0.42] as const;

export const isRozdzialTrack = (id: string): id is RozdzialTrack => id in ROZDZIAL_DEGREES;

/** Stopień ciągły 1..3 na torze dla state01 (0 = spoczynek, 1 = moment). */
export function degreeAt(track: string, state01: number): number {
  const d = isRozdzialTrack(track) ? ROZDZIAL_DEGREES[track] : ([2, 2] as const);
  const s = Math.min(1, Math.max(0, state01));
  return d[0] + (d[1] - d[0]) * s;
}

/** Stopień całkowity (do opisu i testu): clamp(round(1 + 2x), 1, 3). */
export function degreeStep(track: string, state01: number): 1 | 2 | 3 {
  const x = (degreeAt(track, state01) - 1) / 2;
  return Math.min(3, Math.max(1, Math.round(1 + 2 * x))) as 1 | 2 | 3;
}

/** Wartość tabeli [stopień1, stopień2, stopień3] dla stopnia ciągłego. */
export function byDegree(table: readonly number[], degree: number): number {
  const x = Math.min(2, Math.max(0, degree - 1));
  const i = Math.min(1, Math.floor(x));
  return table[i] + (table[i + 1] - table[i]) * (x - i);
}

/** „Co się zmieniło”: tor bez zmiany stopnia (mózg) jest wygaszony, a zmienione (nogi ↑, jelita ↓) w pełnym kolorze. */
export function changedTrack(track: string): boolean {
  if (!isRozdzialTrack(track)) return false;
  const [a, b] = ROZDZIAL_DEGREES[track];
  return a !== b;
}
