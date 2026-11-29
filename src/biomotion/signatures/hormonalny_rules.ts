/**
 * Reguła wyróżnika NADAWCA → ODBIORCA (układ hormonalny), wspólna dla 2D (src/atlas/signatures/hormonalny.tsx)
 * i 3D (src/biomotion/signatures/hormonalny.ts). Czysty TypeScript, bez three i Reacta
 * (test: node src/biomotion/signatures/hormonalny.selftest.mjs). Specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W9.
 *
 * Znak: krople adrenaliny (powiększone) wypływają z rdzenia nadnerczy do żyły głównej dolnej i płyną z krwią do mięśni
 * i wątroby. Odbiorca (wątroba) rozjaśnia się, gdy kropla dopłynie (koniec tego samego ruchu).
 *
 * Zmienna (test zmiennej): ILE ADRENALINY JEST WE KRWI, czyli gęstość kropli na torach.
 *  - fakt `hormonalny.metric.adrenalina_we_krwi` (checked_agent): spoczynek „1×”, koniec 45 s pracy „ponad 12×”
 *    (pomiar przy ok. 87% VO₂max, w czasie wysiłku);
 *  - normalizacja (kontrakt §2): x = state01 (0 = 1×, 1 = ponad 12×), stopień = 1 + 2x, czyli 1 → 3. Gęstość jest
 *    OGRANICZONA do stopnia 3 (4× więcej kropli niż w spoczynku, a nie 12×): przy 12× krople zlałyby się w ciągłą linię.
 *    Liczbę „ponad 12×” pokazuje licznik z faktu; stąd chip „ilustracja” przy gęstości;
 *  - prędkość kropli = prędkość strumienia krwi z ROZDZIAŁU (ta sama umowna skala: fala 0,12 m na okres 2,6 / 1,6 / 1,0 s
 *    dla stopni 1 / 2 / 3, src/biomotion/signatures/krwionosny_rules.ts i krwionosny.ts WAVE_M). Hormon płynie z krwią,
 *    więc tak samo szybko jak krew (0,05 → 0,12 m/s), czyli wolniej niż impuls nerwowy (0,8 m/s, IMPULS). To lekcja
 *    wyróżnika, nie pomiar prędkości;
 *  - odbiorca: każda kropla, która dopłynie do końca toru do wątroby, rozbłyskuje wątrobę (zanik GLOW_SEC). Częstość
 *    rozbłysków wynika z gęstości, nie ma osobnej zmiennej. Fakt `glukoza_wypuszczana_do_krwi_glownie_z_watroby`
 *    (1× → 4–6×) mówi, co odbiorca z tym robi (podpis i licznik ramy), nie steruje ruchem.
 * Przy zmianie state01 zmienia się tylko częstość wysyłania nowych kropli i ich prędkość (prędkość krwi); nic innego.
 */

/** Tory wyróżnika (flows3d.json) i ich rola. */
export const SENDER_TRACKS = ['adrenalina_nadnercze_prawe', 'adrenalina_nadnercze_lewe'] as const;
export const RECEIVER_TRACKS = { liver: 'hormony_do_watroby', muscle: 'hormony_do_miesni' } as const;
export const ENDO_TRACKS = [...SENDER_TRACKS, RECEIVER_TRACKS.muscle, RECEIVER_TRACKS.liver] as const;
export const isEndoTrack = (id: string) => (ENDO_TRACKS as readonly string[]).includes(id);

/** Skala prędkości krwi z ROZDZIAŁU (kopia wartości z krwionosny_rules.ts i krwionosny.ts; zgodność sprawdza selftest). */
export const BLOOD_WAVE_M = 0.12;
export const BLOOD_PERIOD_S = [2.6, 1.6, 1.0] as const;
/** Odstęp kropli na torze (m) dla stopni 1 / 2 / 3: gęstość 1× / 2× / 4×. */
export const DROP_SPACING_M = [0.1, 0.05, 0.025] as const;
/** Zanik rozbłysku odbiorcy po dopłynięciu kropli (s) i jasność szczytowa warstwy (0–1). */
export const GLOW_SEC = 0.7;
export const GLOW_PEAK = 0.6;

/** Wartość tabeli [stopień1, stopień2, stopień3] dla stopnia ciągłego 1..3 (jak byDegree w ROZDZIALE). */
export function byDegree(table: readonly number[], degree: number): number {
  const x = Math.min(2, Math.max(0, degree - 1));
  const i = Math.min(1, Math.floor(x));
  return table[i] + (table[i + 1] - table[i]) * (x - i);
}

/** Stopień ciągły 1..3 dla state01 (0 = spoczynek „1×”, 1 = koniec 45 s pracy „ponad 12×”, ograniczony do 3). */
export const degreeAt = (state01: number) => 1 + 2 * Math.min(1, Math.max(0, state01));
/** Stopień całkowity (opis, test): clamp(round(1 + 2x), 1, 3). */
export const degreeStep = (state01: number) => Math.min(3, Math.max(1, Math.round(degreeAt(state01)))) as 1 | 2 | 3;
/** Odstęp kropli (m) dla state01. */
export const dropSpacingM = (state01: number) => byDegree(DROP_SPACING_M, degreeAt(state01));
/** Prędkość kropli = prędkość krwi z ROZDZIAŁU (m/s) dla state01. */
export const dropSpeedMS = (state01: number) => BLOOD_WAVE_M / byDegree(BLOOD_PERIOD_S, degreeAt(state01));

/** Jasność warstwy odbiorcy (0–GLOW_PEAK) dla wieku ostatniego rozbłysku (s). */
export const glowFor = (ageSec: number) => GLOW_PEAK * Math.max(0, 1 - ageSec / GLOW_SEC) ** 1.5;

/** Licznik: wartość faktu bez dopisków w nawiasie (np. „ponad 12×”). */
export const counterText = (value: string | undefined) => (value ?? '').split(' (')[0].trim();
