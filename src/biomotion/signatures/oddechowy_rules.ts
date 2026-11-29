/**
 * Reguła wyróżnika OBJĘTOŚĆ (układ oddechowy), wspólna dla 2D (src/atlas/signatures/oddechowy.tsx)
 * i 3D (src/biomotion/signatures/oddechowy.ts). Czysty TypeScript, bez three i Reacta (test: oddechowy.selftest.mjs).
 * Specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W5.
 *
 * Zmienna (test zmiennej): JAK CZĘSTO I JAK GŁĘBOKO ODDYCHAMY.
 *   tempo cyklu  = częstość oddechów: okres = 60 s / częstość, CZAS RZECZYWISTY (bez zwolnienia, bez chipu „zwolnione”)
 *                  spoczynek 14 /min → 4,3 s (środek „ok. 12–16”, fakt `.rest`),
 *                  koniec 45 s pracy 36 /min → 1,7 s (`oddechowy.metric.czestosc_oddechow`, „ok. 36”);
 *   liczba cząstek na wdech ∝ objętość oddechowa: 0,5 L (`.rest`, „ok. 0,5”) → 2,5 L
 *                  (`oddechowy.metric.objetosc_oddechowa`, „ok. 2–3”, środek), czyli 5× więcej cząstek.
 *   Liczba-bohater (panel, z metryki): wentylacja minutowa ok. 6 → ok. 97 L/min.
 * Przy state01 między 0 a 1 (przejście 0,9 s liczy rama) częstość i objętość zmieniają się liniowo, a faza cyklu jest
 * całkowana (tempo zmienia się płynnie, bez skoku cząstek).
 * Kształt cyklu (umowny, nie z faktu): wdech zajmuje TI = 40% okresu, wydech 60%; łagodne zbocza (smoothstep).
 * Cząstka i ma stałe miejsce o_i ∈ [0, 1) na torze przy pełnym wdechu; jej położenie u = o_i − (1 − V), gdzie V ∈ [0, 1]
 * to „napełnienie” w cyklu. Przy wdechu fala cząstek wchodzi od krtani w głąb, przy wydechu wraca i znika nad krtanią.
 * W płucu (koniec toru) cząstki rozchodzą się w chmurę (promień rośnie od drogi oddechowej do płata).
 */

/** Częstość oddechów [spoczynek, moment] (/min). */
export const RATE_PER_MIN = [14, 36] as const;
/** Objętość oddechowa [spoczynek, moment] (L na oddech). */
export const TIDAL_L = [0.5, 2.5] as const;
/** Udział wdechu w cyklu (umowny kształt cyklu). */
export const TI = 0.4;
/** Początek „chmury” w płucu (ułamek długości toru) i promienie rozrzutu (m): w drogach oddechowych i w płacie. */
export const SPREAD_FROM_U = 0.72;
export const R_AIRWAY_M = 0.0045;
export const R_LUNG_M = 0.038;
/** Promień cząstki (m): powiększona, chip „powiększone” (cząsteczki powietrza są niewidoczne). */
export const PARTICLE_R_M = 0.0035;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};

/** Częstość oddechów dla state01 (liniowo między spoczynkiem a momentem). */
export const rateAt = (state01: number) => RATE_PER_MIN[0] + (RATE_PER_MIN[1] - RATE_PER_MIN[0]) * clamp01(state01);
/** Okres cyklu (s) = 60 / częstość. */
export const periodAt = (state01: number) => 60 / rateAt(state01);
/** Objętość oddechowa (L) dla state01. */
export const tidalAt = (state01: number) => TIDAL_L[0] + (TIDAL_L[1] - TIDAL_L[0]) * clamp01(state01);
/** Udział puli cząstek widocznych w jednym wdechu: objętość / objętość maksymalna (0,2 → 1). */
export const densityAt = (state01: number) => tidalAt(state01) / TIDAL_L[1];
/** Wentylacja wynikowa (L/min) = częstość × objętość (kontrola spójności z metryką, nie wyświetlana). */
export const ventilationAt = (state01: number) => rateAt(state01) * tidalAt(state01);

/** Napełnienie V ∈ [0, 1] w fazie cyklu φ ∈ [0, 1): wdech 0 → 1, wydech 1 → 0. */
export function fillAt(phase: number): number {
  const p = phase - Math.floor(phase);
  return p < TI ? smooth(p / TI) : 1 - smooth((p - TI) / (1 - TI));
}

/** Faza pełnego wdechu (stopklatka przy prefers-reduced-motion). */
export const FULL_INSPIRATION_PHASE = TI;

/** Położenie cząstki na torze (u < 0 albo u > 1 = niewidoczna) dla miejsca o ∈ [0, 1) i napełnienia V. */
export const particleU = (o: number, fill: number) => o - (1 - fill);

/** Promień rozrzutu (m) wokół osi toru w miejscu u: wąsko w drogach oddechowych, chmura w płucu. */
export const spreadAt = (u: number) => R_AIRWAY_M + (R_LUNG_M - R_AIRWAY_M) * smooth((u - SPREAD_FROM_U) / (1 - SPREAD_FROM_U));

/** Deterministyczne liczby cząstki i (złoty podział, bez skupisk; te same w 2D i 3D). */
export function particleSeed(i: number) {
  const g = 0.6180339887498949;
  const fr = (x: number) => x - Math.floor(x);
  return {
    /** miejsce na torze przy pełnym wdechu */
    o: fr(0.5 + i * g),
    /** próg gęstości: cząstka bierze udział, gdy keep < densityAt(state01) */
    keep: fr(i * 0.7548776662466927),
    /** tor: 0 = prawy, 1 = lewy (naprzemiennie) */
    side: i % 2,
    /** kierunek rozrzutu (kąty) i promień względny (równomiernie w kole/kuli) */
    a: fr(i * 0.5698402909980532) * Math.PI * 2,
    b: Math.acos(1 - 2 * fr(i * 0.3247179572447460 + 0.25)),
    r: Math.cbrt(fr(i * 0.4142135623730950 + 0.1)),
  };
}

/** Faza całkowana: nowa faza po dt przy danym state01 (płynna zmiana tempa). */
export const advancePhase = (phase: number, dtSec: number, state01: number) => (phase + dtSec / periodAt(state01)) % 1;
