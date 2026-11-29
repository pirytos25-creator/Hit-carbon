/**
 * Reguła wyróżnika PATROL (układ limfatyczny), wspólna dla 2D (src/atlas/signatures/limfatyczny.tsx) i 3D (./limfatyczny.ts).
 * Specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W8; kontrakt: KONTRAKT_WYROZNIKA.md §2, §5.
 *
 * Test zmiennej („ile komórek NK krąży we krwi”):
 *  - zmienia się TYLKO gęstość komórek NK na torze krwi blood_trunk: spoczynek 1×, nazwany moment NK_RATIO× (fakt
 *    limfatyczny.metric.komorki_nk_we_krwi „ok. 2,8×”, Nieman 1992: +176% = 2,76×, pomiar 3 min po wysiłku);
 *    pula P komórek, widocznych P / NK_RATIO w spoczynku i P w momencie; stopień (kontrakt §2) = clamp(round(1 + 2x), 1, 3),
 *    x = (krotność − 1) / (NK_RATIO − 1), czyli spoczynek stopień 1, moment stopień 3;
 *  - tempo obiegu jest STAŁE (LOOP_S) w obu stanach: przepływ krwi nie jest zmienną tego wyróżnika (ROZDZIAŁ go pokazuje);
 *  - śledziona: skala liniowa 1 → SPLEEN_SCALE_SPRINT (fakt limfatyczny.metric.objetosc_sledziony „ok. 44%”,
 *    44% objętości = 0,76 w każdym wymiarze) tylko w przejściu momentu, bez pętli. W 2D robią to rendery planszy
 *    (rama przenika obraz spoczynku i sprintu), w 3D wymaga gospodarza (zgłoszone Wizualizatorowi).
 *
 * Uczciwość (specyfikacja W8): wyróżnik NIE pokazuje, skąd komórki przychodzą. Komórki pojawiają się równomiernie wzdłuż
 * całego toru (rozproszenie złotym podziałem), a nie wypływają ze śledziony: udział śledziony jest sporny
 * (fakt metric.czy_sledziona_dostarcza_limfocytow_w_wysilku, contested_debate).
 */

/** Krotność komórek NK we krwi w nazwanym momencie (fakt „ok. 2,8×”; selftest sprawdza zgodność z plikiem faktów). */
export const NK_RATIO = 2.8;
/** Objętość śledziony po wysiłku (ułamek spoczynku; fakt „ok. 44%”) i wynikająca z niej skala liniowa. */
export const SPLEEN_VOLUME_SPRINT = 0.44;
export const SPLEEN_SCALE_SPRINT = Math.cbrt(SPLEEN_VOLUME_SPRINT); // 0,76
/** Okres obiegu komórki po torze blood_trunk (s): umowny i stały, nie koduje zmiennej. */
export const LOOP_S = 6;
/** Szerokość miękkiego pojawiania się komórki przy zmianie gęstości (ułamek progu), żeby nie „wyskakiwały”. */
export const FADE = 0.05;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

/** Krotność komórek NK względem spoczynku przy state01 (0 → 1, 1 → NK_RATIO; liniowo w przejściu 0,9 s ramy). */
export function nkRatio(state01: number): number {
  return 1 + (NK_RATIO - 1) * clamp(state01, 0, 1);
}

/** Ułamek puli widoczny przy state01: 1 / NK_RATIO w spoczynku, 1 w momencie. */
export function nkDensity(state01: number): number {
  return nkRatio(state01) / NK_RATIO;
}

/** Stopień 1–3 (kontrakt §2) z krotności. */
export function nkDegree(state01: number): 1 | 2 | 3 {
  const x = (nkRatio(state01) - 1) / (NK_RATIO - 1);
  return clamp(Math.round(1 + 2 * x), 1, 3) as 1 | 2 | 3;
}

/** Próg widoczności komórki i (0..1), rozproszony złotym podziałem: dowolny ułamek puli jest równomierny na torze. */
export function keepThreshold(i: number): number {
  return (i * 0.6180339887498949) % 1;
}

/** Widoczność komórki o progu `keep` przy gęstości `density` (0..1, miękko w oknie FADE). */
export function cellVisibility(keep: number, density: number): number {
  return smooth((density - keep) / FADE + 0.5);
}

/** Skala liniowa śledziony przy state01 (tylko przejście momentu). */
export function spleenScale(state01: number): number {
  return 1 + (SPLEEN_SCALE_SPRINT - 1) * clamp(state01, 0, 1);
}

/** Położenie komórki i na torze (0..1) w chwili t (s): równe odstępy w puli, stałe tempo LOOP_S. */
export function cellU(i: number, pool: number, timeSec: number): number {
  const u = i / pool + timeSec / LOOP_S;
  return u - Math.floor(u);
}
