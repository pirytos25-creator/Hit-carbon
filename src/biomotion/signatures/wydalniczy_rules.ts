/**
 * Reguła wyróżnika FILTR (układ moczowy), wspólna dla 2D (src/atlas/signatures/wydalniczy.tsx) i 3D (./wydalniczy.ts).
 * Specyfikacja: docs/atlas_rezyser/M7_SPECYFIKACJE_WYROZNIKOW.md W7. Bez three.js (2D importuje ten plik).
 *
 * Test zmiennej: ILE KRWI WPŁYWA DO NEREK.
 *  - Fakt (checked_agent, facts/wydalniczy.json): `wydalniczy.metric.przeplyw_krwi_przez_nerki`
 *    spoczynek „100%”, sprint „ok. −30% (do −50%)” (zaraz po 4-min etapie; −51% 5 min po wysiłku maksymalnym).
 *  - Normalizacja: x = przepływ względem spoczynku, spoczynek 1,0, sprint 1 − 0,30 = 0,70 (pierwsza liczba z faktu).
 *    Stopień wg kontraktu §2: clamp(round(1 + 2·x), 1, 3) → spoczynek 3, sprint 2 (jak w specyfikacji).
 *  - Krwinki: GĘSTOŚĆ na torze ∝ x (widać 100% puli w spoczynku, 70% w sprincie), prędkość stała.
 *    Przepływ = gęstość × prędkość, więc spada dokładnie o tyle, ile mówi fakt (−30%), a nie o iloczyn dwóch zmian.
 *    Dlatego tempo pętli NIE zmienia się ze stopniem (wyjątek od tabeli 2,6/1,6/1,0 s, opisany w raporcie M7).
 *  - Prędkość krwinek jest poglądowa (tor aorta → wnęka nerki w RBC_TRAVEL_S), chip „ruch poglądowy”.
 *
 * Zbliżenie (nefron, schemat): przesącz z kanalika WRACA DO KRWI.
 *  - Fakt (checked_agent): `wydalniczy.role.tubule.rest` „Odzyskuje prawie całą wodę z przesączu”
 *    (StatPearls, Garza i Leslie 2025: 178,5 z 180 L na dobę, ok. 99%).
 *  - Widoczna proporcja: z każdych FILTRATE_CYCLE kropli jedna płynie dalej jako mocz, reszta zawraca do krwi
 *    (19 z 20 = 95%, zaokrąglone do tego, co da się zobaczyć; specyfikacja: „9–10 z 10”).
 *  - Proporcja jest ta sama w obu stanach (brak faktu o zmianie w 45 s); w obu stanach zmienia się tylko gęstość krwinek
 *    dopływających do kłębuszka (tor d_blood_in), czyli ta sama zmienna co na skali ciała.
 */
import FACTS from '../../atlas/data/facts/wydalniczy.json';

export const RBC_TRACKS = ['artery_kidney_R', 'artery_kidney_L', 'd_blood_in'] as const;
export const FILTRATE_TRACK = 'd_filtrate';
export const RETURN_TRACK = 'd_water_back';
export const URINE_TRACK = 'd_urine_down';

/** czas przejścia krwinki przez cały tor (s, poglądowy) */
export const RBC_TRAVEL_S = 2.4;
/** czas przejścia kropli przesączu: kanalik (d_filtrate) i dalej powrót albo cewka zbiorcza (s, poglądowy) */
export const FILTRATE_TRAVEL_S = 7.0;
export const ROUTE_TRAVEL_S = 1.6;
/** co która kropla płynie dalej jako mocz (pozostałe wracają do krwi) */
export const FILTRATE_CYCLE = 20;

const CHECKED = new Set(['checked_agent', 'checked_human']);
interface FactRow { id: string; value?: string; status?: string }
const rows = (FACTS as { facts: FactRow[] }).facts;
const fact = (id: string) => {
  const f = rows.find((r) => r.id === id);
  return f && CHECKED.has(f.status ?? '') ? f : null;
};
/** Pierwsza liczba z tekstu wartości (np. „ok. −30% (do −50%)” → 30). */
function firstNumber(v: string | undefined): number | null {
  const m = (v ?? '').match(/(\d+(?:,\d+)?)/);
  return m ? parseFloat(m[1].replace(',', '.')) : null;
}

export const FLOW_FACT_ID = 'wydalniczy.metric.przeplyw_krwi_przez_nerki';
const sprintDrop = firstNumber(fact(FLOW_FACT_ID)?.value); // 30 (procent spadku)
/** przepływ krwi przez nerki względem spoczynku: spoczynek 1,0, sprint 0,70 (z faktu); bez faktu: 1,0 (bez zmiany) */
export const FLOW_REST = 1;
export const FLOW_SPRINT = sprintDrop != null ? 1 - sprintDrop / 100 : 1;

/** x(state01): liniowo między spoczynkiem a sprintem (przejście 0,9 s liczy rama). */
export const flowAt = (state01: number) => FLOW_REST + (FLOW_SPRINT - FLOW_REST) * Math.min(1, Math.max(0, state01));
/** stopień 1..3 wg kontraktu §2 (do opisu i do testu; gęstość bierzemy wprost z x) */
export const degreeAt = (state01: number) => Math.min(3, Math.max(1, Math.round(1 + 2 * flowAt(state01))));
/** gęstość widocznych krwinek = udział puli (0..1) */
export const rbcDensity = (state01: number) => flowAt(state01);

/** Rozproszenie złotym podziałem: instancja i widoczna, gdy keep(i) < gęstość (bez skupisk przy zmianie gęstości). */
export const keep = (i: number) => (i * 0.6180339887) % 1;

/** Czy kropla o numerze i płynie dalej jako mocz (1 z FILTRATE_CYCLE). */
export const toUrine = (i: number) => i % FILTRATE_CYCLE === FILTRATE_CYCLE - 1;
